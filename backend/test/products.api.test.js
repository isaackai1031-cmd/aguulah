// L18: HTTP түвшний шалгалт. Жинхэнэ серверийг түр port дээр асааж, fetch-ээр хүсэлт илгээнэ.
// Нэмэлт сан (supertest гэх мэт) хэрэггүй: Node 20+ нь fetch-тэй.
// Repository нь түр санах ойнх тул MySQL хэрэггүй, хурдан. MySQL дээрх тест: products.db.test.js.
//
// L21 засвар: өмнө нь бүх тест НЭГ сервер (нэг жагсаалт)-ийг хуваалцдаг байсан. Тэгэхээр
// "?active=false → [4]" тест нь өмнөх "deactivate 4" тест ажилласан үед л pass болдог байв
// (дангаар нь ажиллуулахад fail). Одоо тест БҮР шинэ app, шинэ seed-тэй эхэлнэ.
const { test, describe, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { createProductRepository } = require("../src/repositories/product-memory");

let server;
let base;

beforeEach(async () => {
  // listen(0): үйлдлийн систем сул port-ыг өөрөө сонгоно → 3000 завгүй байсан ч тест ажиллана.
  server = createApp({ productRepo: createProductRepository() }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}/api/v1`;
});

afterEach(() => server.close()); // хаахгүй бол `npm test` дуусахгүй өлгөгдөнө

const postJson = (path, data) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

const sendJson = (method, path, data) =>
  fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });

// Алдааны хариу бүр ижил 4 талбартай эсэх.
function assertErrorShape(body, code) {
  assert.deepEqual(Object.keys(body).sort(), ["code", "details", "message", "request_id"]);
  assert.equal(body.code, code);
  assert.match(body.request_id, /^req-/);
}

describe("L18 хүлээн авах шалгуур: 3 request", () => {
  test("1. GET хэвийн: /products/1 → 200, P01", async () => {
    const res = await fetch(`${base}/products/1`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      id: 1, sku: "P01", name: "Дэвтэр", unit: "ширхэг", is_active: true,
    });
  });

  test("2. буруу id: /products/abc → 422 VALIDATION_ERROR", async () => {
    const res = await fetch(`${base}/products/abc`);
    assert.equal(res.status, 422);
    const body = await res.json();
    assertErrorShape(body, "VALIDATION_ERROR");
    assert.ok(body.details.id);
  });

  test("3. олдоогүй id: /products/999 → 404 PRODUCT_NOT_FOUND (P04)", async () => {
    const res = await fetch(`${base}/products/999`);
    assert.equal(res.status, 404);
    assertErrorShape(await res.json(), "PRODUCT_NOT_FOUND");
  });
});

describe("health ба request ID", () => {
  test("GET /health → 200 { status: ok }", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).status, "ok");
  });

  test("request ID өгөөгүй бол сервер үүсгэж header-т буцаана", async () => {
    const res = await fetch(`${base}/health`);
    assert.match(res.headers.get("x-request-id"), /^req-/);
  });

  test("клиентийн өгсөн X-Request-Id хариу болон алдааны body-д хэвээр", async () => {
    const res = await fetch(`${base}/products/999`, { headers: { "X-Request-Id": "demo-42" } });
    assert.equal(res.headers.get("x-request-id"), "demo-42");
    assert.equal((await res.json()).request_id, "demo-42");
  });

  test("байхгүй зам → 404 ROUTE_NOT_FOUND (HTML биш, JSON)", async () => {
    const res = await fetch(`${base}/nope`);
    assert.equal(res.status, 404);
    assertErrorShape(await res.json(), "ROUTE_NOT_FOUND");
  });
});

describe("query filter", () => {
  test("GET /products → 5 бараа", async () => {
    const res = await fetch(`${base}/products`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).length, 5);
  });

  test("?q=дэв → Дэвтэр (том жижиг үсэг ялгахгүй)", async () => {
    const res = await fetch(`${base}/products?q=${encodeURIComponent("дэв")}`);
    assert.deepEqual((await res.json()).map((p) => p.sku), ["P01"]);
  });

  test("?q=байхгүй → 200 ба [] (404 биш)", async () => {
    const res = await fetch(`${base}/products?q=zzz`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });

  test("?active=yes → 422", async () => {
    const res = await fetch(`${base}/products?active=yes`);
    assert.equal(res.status, 422);
    assertErrorShape(await res.json(), "VALIDATION_ERROR");
  });
});

describe("JSON body (POST /products)", () => {
  test("зөв оролт → 201, id 6, SKU том үсгээр (P01)", async () => {
    const res = await postJson("/products", { sku: "p06", name: "Харандаа" });
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), {
      id: 6, sku: "P06", name: "Харандаа", unit: "ширхэг", is_active: true,
    });
  });

  test("давхар SKU → 409 SKU_DUPLICATE (P02)", async () => {
    const res = await postJson("/products", { sku: "P01", name: "Өөр нэр" });
    assert.equal(res.status, 409);
    assertErrorShape(await res.json(), "SKU_DUPLICATE");
  });

  test("хоосон нэр → 422, details.name (P03)", async () => {
    const res = await postJson("/products", { sku: "P07", name: "   " });
    assert.equal(res.status, 422);
    const body = await res.json();
    assertErrorShape(body, "VALIDATION_ERROR");
    assert.ok(body.details.name);
  });

  test("эвдэрхий JSON → 400 INVALID_JSON", async () => {
    const res = await fetch(`${base}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{ sku: ",
    });
    assert.equal(res.status, 400);
    assertErrorShape(await res.json(), "INVALID_JSON");
  });

  test("Content-Type байхгүй → body уншигдахгүй → 422 (500 биш)", async () => {
    const res = await fetch(`${base}/products`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ sku: "P08", name: "Цавуу" }),
    });
    assert.equal(res.status, 422);
  });
});

// L20: засах ба идэвхгүй болгох (түр санах ойн repository дээр).
// MySQL дээрх ижил шалгалт: test/products.db.test.js (L21).
describe("L20: PATCH ба deactivate", () => {
  test("PATCH нэр, нэгж → 200, SKU хэвээр (AC-02.1)", async () => {
    const res = await sendJson("PATCH", "/products/2", { name: "Хар үзэг", unit: "хайрцаг" });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      id: 2, sku: "P02", name: "Хар үзэг", unit: "хайрцаг", is_active: true,
    });
  });

  test("PATCH өөр барааны SKU → 409 (AC-02.3)", async () => {
    const res = await sendJson("PATCH", "/products/2", { sku: "p01" });
    assert.equal(res.status, 409);
    assertErrorShape(await res.json(), "SKU_DUPLICATE");
  });

  test("PATCH өөрийнхөө SKU-г дахин өгвөл → 200 (өөртэйгөө давхардахгүй)", async () => {
    const res = await sendJson("PATCH", "/products/2", { sku: "P02" });
    assert.equal(res.status, 200);
  });

  test("PATCH {} ба мэдэхгүй талбар → 422", async () => {
    assert.equal((await sendJson("PATCH", "/products/2", {})).status, 422);
    const res = await sendJson("PATCH", "/products/2", { is_active: false });
    assert.equal(res.status, 422);
    assert.ok((await res.json()).details.is_active);
  });

  test("PATCH байхгүй id → 404, буруу id → 422", async () => {
    assert.equal((await sendJson("PATCH", "/products/999", { name: "x" })).status, 404);
    assert.equal((await sendJson("PATCH", "/products/abc", { name: "x" })).status, 422);
  });

  test("deactivate → 200, is_active false; дахин дарсан ч 200", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await sendJson("POST", "/products/4/deactivate");
      assert.equal(res.status, 200);
      assert.equal((await res.json()).is_active, false);
    }
  });

  test("идэвхгүй бараа ?active=true жагсаалтад орохгүй, ?active=false-д орно", async () => {
    await sendJson("POST", "/products/4/deactivate"); // L21: өмнөх тестэд найдахгүй, өөрөө бэлдэнэ
    const active = await (await fetch(`${base}/products?active=true`)).json();
    const inactive = await (await fetch(`${base}/products?active=false`)).json();
    assert.ok(!active.some((p) => p.id === 4));
    assert.deepEqual(inactive.map((p) => p.id), [4]);
  });

  test("deactivate байхгүй id → 404", async () => {
    assert.equal((await sendJson("POST", "/products/999/deactivate")).status, 404);
  });
});

// L22: хуудаслалт ба CORS (UI өөр port-оос дуудна).
describe("L22: хуудаслалт", () => {
  test("?limit=2 → 2 бараа, X-Total-Count: 5", async () => {
    const res = await fetch(`${base}/products?limit=2`);
    assert.equal(res.headers.get("x-total-count"), "5");
    assert.deepEqual((await res.json()).map((p) => p.id), [1, 2]);
  });

  test("1, 2, 3-р хуудас давхардалгүй, нийлээд бүх 5 бараа", async () => {
    const ids = [];
    for (const page of [1, 2, 3]) {
      const res = await fetch(`${base}/products?limit=2&page=${page}`);
      ids.push(...(await res.json()).map((p) => p.id));
    }
    assert.deepEqual(ids, [1, 2, 3, 4, 5]);
  });

  test("хайлттай хуудаслалт: total нь шүүсний дараах тоо", async () => {
    const res = await fetch(`${base}/products?q=${encodeURIComponent("в")}&limit=1`);
    assert.equal(res.headers.get("x-total-count"), "2"); // Дэвтэр, Хавтас
    assert.equal((await res.json()).length, 1);
  });

  test("хуудас хэтэрвэл → 200 ба [] (404 биш)", async () => {
    const res = await fetch(`${base}/products?page=99`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });

  test("page=0, limit=abc, limit=101 → 422", async () => {
    for (const qs of ["page=0", "limit=abc", "limit=101", "page=1.5"]) {
      const res = await fetch(`${base}/products?${qs}`);
      assert.equal(res.status, 422, qs);
    }
  });
});

describe("L22: CORS", () => {
  const UI = "http://localhost:8000";

  test("зөвшөөрсөн origin → Allow-Origin ба X-Total-Count-ийг нээнэ", async () => {
    const res = await fetch(`${base}/products`, { headers: { Origin: UI } });
    assert.equal(res.headers.get("access-control-allow-origin"), UI);
    assert.match(res.headers.get("access-control-expose-headers"), /X-Total-Count/);
  });

  test("зөвшөөрөөгүй origin → Allow-Origin header байхгүй (сервер хариулна, браузер хаана)", async () => {
    const res = await fetch(`${base}/products`, { headers: { Origin: "http://evil.example" } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });

  test("API хариу браузерт cache-лэгдэхгүй (Cache-Control: no-store)", async () => {
    const res = await fetch(`${base}/products`, { headers: { Origin: UI } });
    assert.equal(res.headers.get("cache-control"), "no-store");
  });

  test("preflight OPTIONS → 204, PATCH ба Content-Type зөвшөөрнө", async () => {
    const res = await fetch(`${base}/products/1`, {
      method: "OPTIONS",
      headers: {
        Origin: UI,
        "Access-Control-Request-Method": "PATCH",
        "Access-Control-Request-Headers": "content-type",
      },
    });
    assert.equal(res.status, 204);
    assert.match(res.headers.get("access-control-allow-methods"), /PATCH/);
    assert.match(res.headers.get("access-control-allow-headers"), /Content-Type/);
  });
});
