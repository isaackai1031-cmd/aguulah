// L21: Тестийн DB-г бэлдэх, цэвэрлэх туслах функцууд.
// test/ хавтаст БИШ энд байгаа шалтгаан: `node --test` нь test/ доторх БҮХ .js файлыг тест гэж ажиллуулдаг.
//
// АЮУЛГҮЙ БАЙДАЛ: DB-ийн нэр `_test`-ээр төгсөхгүй бол ажиллахаас ТАТГАЛЗАНА.
// Ингэснээр .env буруу тохируулсан ч warehouse_dev (бодит өгөгдөл) хэзээ ч цэвэрлэгдэхгүй.
const fs = require("node:fs/promises");
const path = require("node:path");
const mysql = require("mysql2/promise");
const { loadDbConfig } = require("../src/config");
const { migrate } = require("../scripts/migrate");

const SEED_FILE = path.join(__dirname, "..", "db", "migrations", "002_seed.sql");

// Хүүхэд хүснэгтээс эхэлж цэвэрлэнэ (FK-ийн дараалал).
const TABLES = [
  "stock_movements", "document_lines", "documents",
  "stock_balances", "suppliers", "warehouses", "products",
];

function testDbConfig(env = process.env) {
  const db = loadDbConfig({ ...env, DB_NAME: env.DB_TEST_NAME || "warehouse_test" });
  if (!db.database.endsWith("_test")) {
    throw new Error(`Тестийн DB-ийн нэр "_test"-ээр төгсөх ёстой (одоо: "${db.database}")`);
  }
  return db;
}

// MySQL асаалттай, тохиргоо зөв эсэх. Үгүй бол DB тестийг алгасна (шалтгааныг хэвлэнэ).
async function checkTestDb() {
  try {
    const db = testDbConfig();
    const conn = await mysql.createConnection(db);
    await conn.end();
    return { ok: true, db };
  } catch (err) {
    return { ok: false, reason: `${err.code || ""} ${err.message}`.trim() };
  }
}

// Schema-г шинэчилнэ (migrate), бүх өгөгдлийг устгаж seed-ийг дахин оруулна.
// Тест бүрийн ӨМНӨ дуудна → тест бүр ижил 5 бараа, id 1–5-аас эхэлнэ.
async function resetTestDb(db) {
  await migrate(db, () => {}); // шинэ migration байвал ажиллуулна, хэвлэхгүй
  const conn = await mysql.createConnection({ ...db, charset: "utf8mb4", multipleStatements: true });
  try {
    // TRUNCATE нь AUTO_INCREMENT-ийг 1 болгоно. FK шалгалтыг түр унтраахгүй бол
    // эцэг хүснэгтийг (products) TRUNCATE хийх боломжгүй.
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of TABLES) {
      await conn.query(`TRUNCATE TABLE ${table}`); // хүснэгтийн нэр нь дээрх тогтмол жагсаалтаас
    }
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");
    await conn.query(await fs.readFile(SEED_FILE, "utf8"));
  } finally {
    await conn.end();
  }
}

module.exports = { testDbConfig, checkTestDb, resetTestDb };
