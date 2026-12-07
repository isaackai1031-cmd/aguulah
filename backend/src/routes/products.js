// L18: Барааны ROUTE. Зөвхөн HTTP-ийн ажил: оролтыг унших, service дуудах, status + JSON буцаах.
// Дүрэм шийдэхгүй (service), өгөгдөл хадгалахгүй (repository).
//
// Оролт ГУРВАН газраас ирдэг. Гурвуулаа ТЕКСТ байдаг тул шалгаж хөрвүүлнэ:
//   req.params  → замын хэсэг      /products/:id        "аль нэгийг нь"
//   req.query   → ?-ийн дараах     /products?q=дэв      "яаж шүүх вэ"
//   req.body    → JSON body        POST-ийн өгөгдөл     "юу үүсгэх вэ"
//
// L20: PATCH /:id, POST /:id/deactivate нэмэв.
// L22: GET /-д page, limit нэмэв. Нийт тоо X-Total-Count header-т.
const express = require("express");
const { validation } = require("../errors");

// "7" → 7. "abc", "1.5", "0", "-1", "7x" → 422.
function parseId(raw) {
  if (!/^[1-9][0-9]*$/.test(raw)) {
    throw validation({ id: "эерэг бүхэл тоо байх ёстой" });
  }
  return Number(raw);
}

const MAX_LIMIT = 100; // нэг хүсэлтээр DB-ээс хэт олон мөр татуулахгүй

// "2" → 2. Өгөөгүй бол fallback. "0", "-1", "abc", "1.5" → 422.
function parsePositiveInt(raw, name, fallback) {
  if (raw === undefined) return fallback;
  if (typeof raw !== "string" || !/^[1-9][0-9]*$/.test(raw)) {
    throw validation({ [name]: "эерэг бүхэл тоо байх ёстой" });
  }
  return Number(raw);
}

// ?q=дэв&active=true&page=2&limit=5 → { q: "дэв", isActive: true, page: 2, limit: 5 }
function parseListQuery(query) {
  const filter = {};

  filter.page = parsePositiveInt(query.page, "page", 1);
  filter.limit = parsePositiveInt(query.limit, "limit", 20);
  if (filter.limit > MAX_LIMIT) throw validation({ limit: `${MAX_LIMIT}-аас ихгүй` });

  if (query.q !== undefined) {
    if (typeof query.q !== "string") throw validation({ q: "нэг л утга өгнө" }); // ?q=a&q=b → массив
    const q = query.q.trim();
    if (q !== "") filter.q = q;
  }

  if (query.active !== undefined) {
    if (query.active === "true") filter.isActive = true;
    else if (query.active === "false") filter.isActive = false;
    else throw validation({ active: "true эсвэл false" });
  }

  return filter;
}

function createProductsRouter(service) {
  const router = express.Router();

  // GET /api/v1/products?q=...&active=true|false&page=1&limit=20
  router.get("/", async (req, res) => {
    const { items, total } = await service.list(parseListQuery(req.query));
    // Body нь өмнөх шигээ массив хэвээр (гэрээ эвдэхгүй). Нийт тоог header-т.
    res.set("X-Total-Count", String(total));
    res.json(items); // олдоогүй бол [] ба 200 (404 биш)
  });

  // GET /api/v1/products/:id
  router.get("/:id", async (req, res) => {
    const product = await service.getById(parseId(req.params.id));
    res.json(product);
  });

  // POST /api/v1/products   body: { sku, name, unit? }
  router.post("/", async (req, res) => {
    // Content-Type: application/json байхгүй бол express.json() body-г уншихгүй → req.body нь undefined.
    const created = await service.create(req.body);
    res.status(201).json(created);
  });

  // PATCH /api/v1/products/:id   body: { sku?, name?, unit? }  (өгсөн талбарыг л өөрчилнө)
  router.patch("/:id", async (req, res) => {
    const updated = await service.update(parseId(req.params.id), req.body);
    res.json(updated);
  });

  // POST /api/v1/products/:id/deactivate   (устгахгүй, is_active = false)
  router.post("/:id/deactivate", async (req, res) => {
    const product = await service.deactivate(parseId(req.params.id));
    res.json(product);
  });

  // Анхаар: энд try/catch байхгүй. Express 5 нь async handler-ээс шидэгдсэн алдааг
  // өөрөө барьж error handler middleware руу дамжуулдаг. (Express 4-д next(err) гэж гараар дуудах ёстой байсан.)
  return router;
}

module.exports = { createProductsRouter, parseId, parseListQuery };
