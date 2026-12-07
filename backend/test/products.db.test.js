// L21: Integration тест. Жинхэнэ MySQL (warehouse_test) дээр API → service → repository → DB.
// Тест бүрийн өмнө DB-г цэвэрлэж seed оруулна → дарааллаас хамаарахгүй, хэдэн ч удаа ажиллуулж болно.
//
// MySQL асаагүй эсвэл .env тохируулаагүй бол энэ файлын тестүүд SKIP болно (fail биш).
// Шалтгааныг дэлгэцэнд хэвлэнэ. Ингэснээр DB-гүй компьютер дээр unit тест ажилласаар байна.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { createPool } = require("../src/db/pool");
const { createProductRepository } = require("../src/repositories/product-mysql");
const { checkTestDb, resetTestDb } = require("../testing/db-helper");

describe("MySQL integration (warehouse_test)", async () => {
  const status = await checkTestDb();
  if (!status.ok) {
    test(`ALGASAV: test DB-д холбогдож чадсангүй → ${status.reason}`, { skip: true }, () => {});
    return;
  }

  let pool;
  let server;
  let base;

  before(async () => {
    pool = createPool(status.db);
    server = createApp({ productRepo: createProductRepository(pool) }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    base = `http://localhost:${server.address().port}/api/v1`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });

  beforeEach(() => resetTestDb(status.db));

  const send = (method, path, data) =>
    fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });

  // DB-ээс шууд уншиж шалгах (API-гийн хариунд найдахгүй, үнэхээр хадгалагдсан эсэх).
  async function dbRow(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  // ---------- Хэвийн кейс ----------
  test("I1. GET /products → seed-ийн 5 бараа, id дарааллаар", async () => {
    const res = await send("GET", "/products");
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).map((p) => p.sku), ["P01", "P02", "P03", "P04", "P05"]);
  });

  test("I2. POST → 201, DB-д мөр үүсэв, is_active нь boolean true", async () => {
    const res = await send("POST", "/products", { sku: "p06", name: "Харандаа" });
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), {
      id: 6, sku: "P06", name: "Харандаа", unit: "ширхэг", is_active: true,
    });
    const rows = await dbRow("SELECT name FROM products WHERE sku = ?", ["P06"]);
    assert.deepEqual(rows, [{ name: "Харандаа" }]);
  });

  test("I3. PATCH → 200, DB-д өөрчлөлт хадгалагдав (AC-02.1)", async () => {
    const res = await send("PATCH", "/products/2", { name: "Хар үзэг" });
    assert.equal(res.status, 200);
    const rows = await dbRow("SELECT name, unit FROM products WHERE id = ?", [2]);
    assert.deepEqual(rows, [{ name: "Хар үзэг", unit: "ширхэг" }]);
  });

  test("I4. deactivate → 200, DB-д is_active = 0, мөр устаагүй", async () => {
    const res = await send("POST", "/products/3/deactivate");
    assert.equal(res.status, 200);
    assert.deepEqual(await dbRow("SELECT is_active FROM products WHERE id = ?", [3]), [{ is_active: 0 }]);
  });

  test("I5. apostrophe-той нэр хадгалагдаж, хайлтаар олдоно (L19)", async () => {
    await send("POST", "/products", { sku: "P07", name: "O'Brien дэвтэр" });
    const res = await send("GET", `/products?q=${encodeURIComponent("O'Brien")}`);
    assert.deepEqual((await res.json()).map((p) => p.name), ["O'Brien дэвтэр"]);
  });

  // ---------- Алдаатай кейс ----------
  test("E1. давхар SKU POST → 409, DB-д нэг л мөр (P02)", async () => {
    const res = await send("POST", "/products", { sku: "P01", name: "Давхар" });
    assert.equal(res.status, 409);
    assert.equal((await res.json()).code, "SKU_DUPLICATE");
    assert.deepEqual(await dbRow("SELECT COUNT(*) AS n FROM products WHERE sku = ?", ["P01"]), [{ n: 1 }]);
  });

  test("E2. PATCH өөр барааны SKU → 409, P02 өөрчлөгдөөгүй (AC-02.3)", async () => {
    const res = await send("PATCH", "/products/2", { sku: "P01" });
    assert.equal(res.status, 409);
    assert.deepEqual(await dbRow("SELECT sku FROM products WHERE id = ?", [2]), [{ sku: "P02" }]);
  });

  test("E3. хоосон нэр POST → 422, DB-д мөр нэмэгдээгүй (P03)", async () => {
    const res = await send("POST", "/products", { sku: "P08", name: "  " });
    assert.equal(res.status, 422);
    assert.deepEqual(await dbRow("SELECT COUNT(*) AS n FROM products"), [{ n: 5 }]);
  });

  test("E4. байхгүй id: GET, PATCH, deactivate → 404 (P04)", async () => {
    assert.equal((await send("GET", "/products/999")).status, 404);
    assert.equal((await send("PATCH", "/products/999", { name: "x" })).status, 404);
    assert.equal((await send("POST", "/products/999/deactivate")).status, 404);
  });

  test("E5. ижил SKU-тэй 5 POST нэгэн зэрэг → 1×201, 4×409, DB-д 1 мөр", async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => send("POST", "/products", { sku: "P20", name: "Зэрэг" })),
    );
    const codes = results.map((r) => r.status).sort();
    assert.deepEqual(codes, [201, 409, 409, 409, 409]);
    assert.deepEqual(await dbRow("SELECT COUNT(*) AS n FROM products WHERE sku = ?", ["P20"]), [{ n: 1 }]);
  });

  test("I6. (L22) 7 бараа, limit 3 → 3 хуудас давхардалгүй, X-Total-Count 7", async () => {
    await send("POST", "/products", { sku: "P06", name: "Харандаа" });
    await send("POST", "/products", { sku: "P07", name: "Баллуур" });
    const ids = [];
    for (const page of [1, 2, 3]) {
      const res = await send("GET", `/products?limit=3&page=${page}`);
      assert.equal(res.headers.get("x-total-count"), "7");
      ids.push(...(await res.json()).map((p) => p.id));
    }
    assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7]);
  });

  // ---------- L23 regression: BUG-07 (docs/reproduction.md) ----------
  // MySQL-ийн LIKE-д `%` = "дурын текст", `_` = "дурын нэг тэмдэгт". Хэрэглэгчийн хайлтын
  // текстэд эдгээр тэмдэгт байвал энгийн тэмдэгт гэж хайх ёстой.
  test("BUG-07a. ?q=_ → [] (аль ч барааны нэр, SKU-д '_' байхгүй)", async () => {
    const res = await send("GET", "/products?q=_");
    assert.deepEqual(await res.json(), []);
    assert.equal(res.headers.get("x-total-count"), "0");
  });

  test("BUG-07b. ?q=% → зөвхөн '%' агуулсан бараа", async () => {
    await send("POST", "/products", { sku: "P30", name: "100% хөвөн даавуу" });
    const res = await send("GET", `/products?q=${encodeURIComponent("%")}`);
    assert.deepEqual((await res.json()).map((p) => p.sku), ["P30"]);
  });

  test("BUG-07c. ?q=P_1 → [] ('_' нь P01-ийн '0'-тэй таарахгүй)", async () => {
    const res = await send("GET", "/products?q=P_1");
    assert.deepEqual(await res.json(), []);
  });

  // ---------- Тусгаарлалт ----------
  test("R1. өмнөх тестүүдийн өөрчлөлт үлдээгүй: 5 бараа, бүгд идэвхтэй, P02 нэр хэвээр", async () => {
    const products = await (await send("GET", "/products")).json();
    assert.equal(products.length, 5);
    assert.ok(products.every((p) => p.is_active));
    assert.equal(products[1].name, "Үзэг");
  });
});
