// L19: Барааны MySQL repository. product-memory.js-тэй ЯГ ИЖИЛ функцуудтай.
// Тиймээс service, route өөрчлөгдөхгүй: app.js-д аль repository өгөхийг л сольсон.
//
// ДҮРЭМ: хэрэглэгчийн утгыг SQL текст рүү ХЭЗЭЭ Ч залгахгүй.
//   Буруу:  `SELECT ... WHERE sku = '${sku}'`  → O'Brien нэр query-г эвдэнэ, SQL injection
//   Зөв:    "SELECT ... WHERE sku = ?", [sku]  → утгыг mysql2 тусад нь илгээнэ
// pool.execute() нь prepared statement: SQL-ийн бүтэц ба утга тусдаа явна.
//
// L20: update, deactivate нэмэв. UNIQUE зөрчлийг DuplicateError болгоно.
const { DuplicateError } = require("../errors");

const COLUMNS = "id, sku, name, unit, is_active";

// PATCH-аар өөрчилж болох багана. Баганын НЭРИЙГ хэрэглэгчийн оролтоос SQL рүү
// шууд залгахгүй: зөвхөн энэ жагсаалтад байгаа нэрийг ашиглана.
const UPDATABLE = ["sku", "name", "unit"];

// MySQL BOOLEAN нь үнэндээ TINYINT (0/1). API гэрээнд true/false гэж бичсэн тул хөрвүүлнэ.
function toProduct(row) {
  return { ...row, is_active: row.is_active === 1 };
}

// L23: "100%" → "100!%", "P_1" → "P!_1", "a!b" → "a!!b".
// `!`-ийг escape тэмдэгт болгосон: `\` нь JS, SQL хоёуланд нь өөрийн утгатай тул андуурагдана.
function escapeLike(text) {
  return text.replace(/[!%_]/g, (ch) => `!${ch}`);
}

// MySQL-ийн давхардлын алдаа (errno 1062). Бусад алдааг өөрчлөхгүй.
function rethrowDuplicate(err, sku) {
  if (err.code === "ER_DUP_ENTRY" && err.message.includes("uq_products_sku")) {
    throw new DuplicateError("sku", sku);
  }
  throw err;
}

function createProductRepository(pool) {
  const repo = {
    // L22: хуудаслалт. limit, offset өгвөл тухайн хуудсыг, total-д НИЙТ тоог буцаана.
    // Буцаах: { items: [...], total: 7 }
    async findAll({ q, isActive, limit, offset = 0 } = {}) {
      const where = [];
      const params = [];

      if (isActive !== undefined) {
        where.push("is_active = ?");
        params.push(isActive);
      }
      if (q) {
        // L23 (BUG-07): LIKE-д `%` = дурын текст, `_` = дурын нэг тэмдэгт. Хэрэглэгч "_" гэж
        // хайхад БҮХ бараа гарч байсан. `?` нь injection-оос хамгаалдаг ч LIKE-ийн тусгай
        // тэмдэгтийг хамгаалдаггүй. Тиймээс тэдгээрийн өмнө `!` тавьж "энгийн тэмдэгт" болгоно.
        where.push("(sku LIKE ? ESCAPE '!' OR name LIKE ? ESCAPE '!')");
        const pattern = `%${escapeLike(q)}%`;
        params.push(pattern, pattern);
      }

      // WHERE-ийн БҮТЦИЙГ бид өөрсдөө угсарч байгаа (хэрэглэгчийн текст биш), утгууд нь `?`.
      const whereSql = where.length ? ` WHERE ${where.join(" AND ")}` : "";

      // ORDER BY id заавал: дараалал тогтвортой биш бол 1, 2-р хуудсанд ижил мөр давхардаж,
      // зарим мөр аль ч хуудсанд гарахгүй байж болно.
      let sql = `SELECT ${COLUMNS} FROM products${whereSql} ORDER BY id`;
      const pageParams = [...params];
      if (limit !== undefined) {
        sql += " LIMIT ? OFFSET ?";
        pageParams.push(limit, offset);
      }

      const [rows] = await pool.execute(sql, pageParams);
      // Нийт тоог ИЖИЛ шүүлтүүрээр (LIMIT-гүй) тоолно → UI "нийт 7, 2 хуудас" гэж харуулна.
      const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM products${whereSql}`, params);
      return { items: rows.map(toProduct), total };
    },

    async findById(id) {
      const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM products WHERE id = ?`, [id]);
      return rows.length ? toProduct(rows[0]) : null;
    },

    async insert({ sku, name, unit }) {
      let result;
      try {
        [result] = await pool.execute(
          "INSERT INTO products (sku, name, unit) VALUES (?, ?, ?)",
          [sku, name, unit],
        );
      } catch (err) {
        rethrowDuplicate(err, sku);
      }
      // INSERT-ийн хариунд шинэ мөрийн id ирнэ. DB-ийн DEFAULT (is_active) зөв орсныг
      // батлахын тулд дахин уншина.
      return repo.findById(result.insertId);
    },

    // fields: { sku?, name?, unit? }. Бараа байхгүй бол null.
    async update(id, fields) {
      const columns = UPDATABLE.filter((c) => fields[c] !== undefined);
      const setSql = columns.map((c) => `${c} = ?`).join(", "); // "name = ?, unit = ?"
      const params = [...columns.map((c) => fields[c]), id];

      let result;
      try {
        [result] = await pool.execute(`UPDATE products SET ${setSql} WHERE id = ?`, params);
      } catch (err) {
        rethrowDuplicate(err, fields.sku);
      }
      // affectedRows: WHERE-д таарсан мөрийн тоо. 0 бол ийм id байхгүй.
      if (result.affectedRows === 0) return null;
      return repo.findById(id);
    },

    async deactivate(id) {
      const [result] = await pool.execute("UPDATE products SET is_active = FALSE WHERE id = ?", [id]);
      if (result.affectedRows === 0) return null;
      return repo.findById(id);
    },
  };
  return repo;
}

module.exports = { createProductRepository, escapeLike };
