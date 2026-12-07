// L18: Барааны ТҮР САНАХ ОЙН repository. Сервер унтрахад өгөгдөл алга болно.
// L19-ээс апп нь product-mysql.js-ийг ашигладаг. Энэ файл нь DB-гүйгээр route-ийг хурдан
// шалгах тестэд (test/products.api.test.js) үлдсэн. Хоёулаа ИЖИЛ функцтэй байх ёстой.
//
// L20: update, deactivate нэмэв. MySQL-ийн UNIQUE-ийг дуурайж DuplicateError шиднэ.
const { DuplicateError } = require("../errors");

// Seed: db/migrations/002_seed.sql-тэй ижил.
const SEED = [
  { id: 1, sku: "P01", name: "Дэвтэр", unit: "ширхэг", is_active: true },
  { id: 2, sku: "P02", name: "Үзэг", unit: "ширхэг", is_active: true },
  { id: 3, sku: "P03", name: "Хавтас", unit: "ширхэг", is_active: true },
  { id: 4, sku: "P04", name: "Маркер", unit: "ширхэг", is_active: true },
  { id: 5, sku: "P05", name: "Цаас", unit: "боодол", is_active: true },
];

function createProductRepository(seed = SEED) {
  // Хуулбар авна: тест бүр өөрийн цэвэр жагсаалттай эхэлнэ, SEED өөрчлөгдөхгүй.
  let rows = seed.map((p) => ({ ...p }));
  let nextId = rows.reduce((max, p) => Math.max(max, p.id), 0) + 1;

  // UNIQUE (sku): өөр мөрд ижил SKU байвал алдаа. exceptId: засаж буй мөр өөрөө тооцогдохгүй.
  function assertUniqueSku(sku, exceptId) {
    if (rows.some((p) => p.sku === sku && p.id !== exceptId)) {
      throw new DuplicateError("sku", sku);
    }
  }

  return {
    // filter: { q?, isActive?, limit?, offset? }. Буцаах: { items, total } (L22)
    async findAll({ q, isActive, limit, offset = 0 } = {}) {
      let result = rows;
      if (isActive !== undefined) {
        result = result.filter((p) => p.is_active === isActive);
      }
      if (q) {
        const needle = q.toLowerCase();
        result = result.filter(
          (p) => p.sku.toLowerCase().includes(needle) || p.name.toLowerCase().includes(needle),
        );
      }
      result = [...result].sort((a, b) => a.id - b.id); // MySQL-ийн ORDER BY id-тэй адил
      const page = limit === undefined ? result.slice(offset) : result.slice(offset, offset + limit);
      return { items: page.map((p) => ({ ...p })), total: result.length }; // дотоод объектыг гадагш шууд өгөхгүй
    },

    async findById(id) {
      const found = rows.find((p) => p.id === id);
      return found ? { ...found } : null;
    },

    async insert({ sku, name, unit }) {
      assertUniqueSku(sku);
      const row = { id: nextId++, sku, name, unit, is_active: true };
      rows.push(row);
      return { ...row };
    },

    async update(id, fields) {
      const row = rows.find((p) => p.id === id);
      if (!row) return null;
      if (fields.sku !== undefined) assertUniqueSku(fields.sku, id);
      Object.assign(row, fields);
      return { ...row };
    },

    async deactivate(id) {
      const row = rows.find((p) => p.id === id);
      if (!row) return null;
      row.is_active = false;
      return { ...row };
    },
  };
}

module.exports = { createProductRepository };
