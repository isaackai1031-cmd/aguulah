const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadConfig } = require("../src/config");

// L19: DB_USER, DB_NAME заавал болсон тул бүх тестэд өгнө.
const DB = { DB_USER: "u", DB_NAME: "warehouse_dev" };

test("PORT өгөөгүй → 3000, NODE_ENV → development", () => {
  const c = loadConfig({ ...DB });
  assert.equal(c.port, 3000);
  assert.equal(c.nodeEnv, "development");
});

test("PORT текст '8080' → тоо 8080", () => {
  assert.equal(loadConfig({ ...DB, PORT: "8080" }).port, 8080);
});

test("PORT 'abc', '0', '70000', '80.5' → алдаа", () => {
  for (const PORT of ["abc", "0", "70000", "80.5"]) {
    assert.throws(() => loadConfig({ ...DB, PORT }), /PORT буруу/, PORT);
  }
});

test("L19: DB анхдагч утга: host 127.0.0.1, port 3306, нууц үг хоосон", () => {
  assert.deepEqual(loadConfig({ ...DB }).db, {
    host: "127.0.0.1", port: 3306, user: "u", password: "", database: "warehouse_dev",
  });
});

test("L19: DB_USER эсвэл DB_NAME байхгүй → ойлгомжтой алдаа", () => {
  assert.throws(() => loadConfig({ DB_NAME: "x" }), /DB_USER тохируулаагүй/);
  assert.throws(() => loadConfig({ DB_USER: "u" }), /DB_NAME тохируулаагүй/);
});

test("L19: DB_PORT 'abc' → алдаа", () => {
  assert.throws(() => loadConfig({ ...DB, DB_PORT: "abc" }), /DB_PORT буруу/);
});

test("L22: CORS_ORIGIN таслалаар → массив, анхдагч нь 8000 port", () => {
  assert.deepEqual(loadConfig({ ...DB }).corsOrigins, ["http://localhost:8000", "http://127.0.0.1:8000"]);
  assert.deepEqual(loadConfig({ ...DB, CORS_ORIGIN: "http://a.mn, http://b.mn:5500" }).corsOrigins,
    ["http://a.mn", "http://b.mn:5500"]);
});

test("L22: CORS_ORIGIN төгсгөлд / эсвэл протоколгүй → алдаа", () => {
  assert.throws(() => loadConfig({ ...DB, CORS_ORIGIN: "http://localhost:8000/" }), /CORS_ORIGIN буруу/);
  assert.throws(() => loadConfig({ ...DB, CORS_ORIGIN: "localhost:8000" }), /CORS_ORIGIN буруу/);
});
