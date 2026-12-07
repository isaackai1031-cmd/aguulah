// L21: Тестийн DB-г гараар цэвэрлэх.   npm run db:reset-test
// Зөвхөн нэр нь _test-ээр төгссөн DB дээр ажиллана (testing/db-helper.js).
const { testDbConfig, resetTestDb } = require("../testing/db-helper");
const { explainDbError } = require("../src/db/pool");

async function main() {
  try {
    const db = testDbConfig();
    await resetTestDb(db);
    console.log(`${db.database}: цэвэрлэж seed-ийг дахин оруулав.`);
  } catch (err) {
    console.error("[reset error]", err.code ? explainDbError(err) : err.message);
    process.exitCode = 1;
  }
}

main();
