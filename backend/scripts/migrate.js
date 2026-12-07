// L19: db/migrations/ доторх .sql файлуудыг ДУГААРЫН ДАРААЛЛААР ажиллуулна.
// Аль файлыг ажиллуулснаа `schema_migrations` хүснэгтэд бичнэ → дахин ажиллуулахад алгасна.
//
//   npm run migrate        → warehouse_dev (DB_NAME)
//   npm run migrate:test   → warehouse_test (DB_TEST_NAME)
const fs = require("node:fs/promises");
const path = require("node:path");
const mysql = require("mysql2/promise");
const { loadDbConfig } = require("../src/config");
const { explainDbError } = require("../src/db/pool");

const MIGRATIONS_DIR = path.join(__dirname, "..", "db", "migrations");

async function migrate(db, log = console.log) {
  // multipleStatements: нэг .sql файлд олон query байгаа тул. Зөвхөн энэ script-д асаана,
  // апп-ын pool-д АСААХГҮЙ (injection-ий эрсдэл нэмэгдэнэ).
  const conn = await mysql.createConnection({ ...db, charset: "utf8mb4", multipleStatements: true });
  try {
    await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version     VARCHAR(100) NOT NULL PRIMARY KEY,
      applied_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);

    const [doneRows] = await conn.query("SELECT version FROM schema_migrations");
    const done = new Set(doneRows.map((r) => r.version));

    const files = (await fs.readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
    let applied = 0;
    for (const file of files) {
      if (done.has(file)) {
        log(`  = ${file} (өмнө ажилласан)`);
        continue;
      }
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      await conn.query(sql);
      await conn.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
      log(`  + ${file}`);
      applied++;
    }
    log(`${db.database}: ${applied} шинэ migration ажиллав.`);
  } finally {
    await conn.end();
  }
}

async function main() {
  const useTest = process.argv.includes("--test");
  const db = loadDbConfig();
  if (useTest) db.database = process.env.DB_TEST_NAME || "warehouse_test";

  try {
    await migrate(db);
  } catch (err) {
    console.error("[migrate error]", explainDbError(err));
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { migrate };
