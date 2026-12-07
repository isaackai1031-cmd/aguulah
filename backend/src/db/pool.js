// L19: MySQL connection POOL.
// Pool гэж юу вэ: хэдэн холболтыг урьдчилан нээж хадгалаад, хүсэлт бүр түр зээлж аваад буцааж өгнө.
// Хүсэлт бүрд шинэ холболт нээх нь удаан бөгөөд MySQL-ийн холболтын хязгаарт хүрнэ.
const mysql = require("mysql2/promise");

function createPool(db) {
  return mysql.createPool({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.database,
    charset: "utf8mb4",     // кирилл үсэг зөв хадгалагдана
    connectionLimit: 5,     // нэгэн зэрэг хамгийн ихдээ 5 холболт
    waitForConnections: true, // 5 бүгд завгүй бол алдаа өгөхгүй, дараалалд хүлээнэ
  });
}

// Холболтын алдааг хүн ойлгох тайлбартай болгоно (03 файлын "Алдаа гарвал шалгах чиглэл").
function explainDbError(err) {
  if (err.code === "ER_ACCESS_DENIED_ERROR") {
    return "Access denied: .env-ийн DB_USER, DB_PASSWORD, хэрэглэгчийн host ('warehouse_app'@'localhost') ба эрхийг шалга";
  }
  if (err.code === "ECONNREFUSED") {
    return "Connection refused: MySQL service асаалттай эсэх, DB_HOST, DB_PORT-ийг шалга";
  }
  // Хязгаарлагдмал хэрэглэгч байхгүй DB-г "байхгүй" биш "эрхгүй" гэж хүлээн авдаг.
  if (err.code === "ER_BAD_DB_ERROR" || err.code === "ER_DBACCESS_DENIED_ERROR") {
    return "DB олдсонгүй: db/00_setup.sql-ийг root-оор ажиллуулсан эсэх, DB_NAME-ийг шалга";
  }
  if (err.code === "ER_NO_SUCH_TABLE") {
    return "Хүснэгт олдсонгүй: `npm run migrate` ажиллуулсан эсэхийг шалга";
  }
  return err.message;
}

module.exports = { createPool, explainDbError };
