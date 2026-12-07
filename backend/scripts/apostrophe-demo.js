// L19: Яагаад параметрт query хэрэгтэй вэ? O'Brien нэрээр хоёр аргыг харьцуулна.
// Зөвхөн SELECT хийнэ, өгөгдөл өөрчлөхгүй.   npm run demo:apostrophe
const { loadDbConfig } = require("../src/config");
const { createPool, explainDbError } = require("../src/db/pool");

async function main() {
  const pool = createPool(loadDbConfig());
  const name = "O'Brien";

  try {
    // 1. БУРУУ: текстийг шууд залгана. Үүссэн SQL:  ... WHERE name = 'O'Brien'
    //    MySQL-ийн хувьд текст 'O' дээр дуусаад, үлдсэн Brien' нь утгагүй код болно.
    const bad = `SELECT id FROM products WHERE name = '${name}'`;
    console.log("1. Залгасан SQL:", bad);
    try {
      await pool.query(bad);
      console.log("   → амжилттай (гэнэтийн үр дүн)");
    } catch (err) {
      console.log("   → АЛДАА:", err.code);
    }

    // 2. ЗӨВ: `?` placeholder. Утга SQL-ийн бүтцээс тусдаа явна.
    const [rows] = await pool.execute("SELECT id FROM products WHERE name = ?", [name]);
    console.log("2. Параметртэй: SELECT id FROM products WHERE name = ?  →", rows.length, "мөр, алдаагүй");

    // 3. Хортой оролт: залгасан бол бүх мөр гарна. Параметртэй бол зүгээр л тийм нэртэй бараа хайна.
    const evil = "x' OR '1'='1";
    const [all] = await pool.query(`SELECT id FROM products WHERE name = '${evil}'`);
    const [safe] = await pool.execute("SELECT id FROM products WHERE name = ?", [evil]);
    console.log(`3. Оролт: ${evil}`);
    console.log("   залгасан →", all.length, "мөр (БҮХ бараа задарлаа)");
    console.log("   параметртэй →", safe.length, "мөр");
  } catch (err) {
    console.error("[db error]", explainDbError(err));
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
