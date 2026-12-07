// L18: Барааны SERVICE. Бизнес дүрэм энд байна (architecture.md).
// req/res гэж мэдэхгүй, SQL бичихгүй. Зөвхөн "зөвшөөрөх үү, үгүй юу" гэдгийг шийднэ.
// L20: засах, идэвхгүй болгох нэмэв. Давхар SKU-г урьдчилсан SELECT-ээр биш DB-ийн UNIQUE-ээр барина.
const { normalizeProduct, normalizeProductPatch } = require("../domain/stock");
const { DuplicateError, notFound, conflict, validation } = require("../errors");

// Шалгах дараалал (бүх үйлдэлд ижил):
//   1. Оролт өөрөө буруу юу?               → 422 (DB-г харах шаардлагагүй)
//   2. Бараа байна уу?                     → 404
//   3. Одоогийн төлөвтэй зөрчилдөх үү?     → 409
function createProductService(repo) {
  const productNotFound = (id) => notFound("PRODUCT_NOT_FOUND", `${id} id-тай бараа олдсонгүй`);

  // DB-ийн UNIQUE алдааг бизнесийн 409 болгоно. Бусад алдааг хэвээр дамжуулна (→ 500).
  async function catchDuplicate(work) {
    try {
      return await work();
    } catch (err) {
      if (err instanceof DuplicateError && err.field === "sku") {
        throw conflict("SKU_DUPLICATE", `${err.value} SKU аль хэдийн бүртгэлтэй`, { sku: err.value });
      }
      throw err;
    }
  }

  return {
    // L22: { items, total }. page/limit-ийг offset болгоно (2-р хуудас, 5 мөр → offset 5).
    async list({ page = 1, limit = 20, ...filter } = {}) {
      return repo.findAll({ ...filter, limit, offset: (page - 1) * limit });
    },

    async getById(id) {
      const product = await repo.findById(id);
      if (!product) throw productNotFound(id); // AC-02.2, P04
      return product;
    },

    // POST → 201 (P01) / 422 (P03) / 409 (P02)
    async create(input) {
      const checked = normalizeProduct(input);
      if (!checked.ok) throw validation(checked.errors);

      // ӨМНӨ (L18): findBySku → байвал 409 → insert. Хоёр хүсэлт зэрэг ирвэл хоёулаа
      // "байхгүй" гэж хараад хоёулаа insert хийх боломжтой байсан.
      // ОДОО: шууд insert. Давхар бол DB-ийн UNIQUE (uq_products_sku) татгалзана → 409.
      return catchDuplicate(() => repo.insert(checked.value));
    },

    // PATCH → 200 (AC-02.1) / 422 / 404 / 409 (AC-02.3)
    async update(id, input) {
      const checked = normalizeProductPatch(input);
      if (!checked.ok) throw validation(checked.errors);

      const updated = await catchDuplicate(() => repo.update(id, checked.value));
      if (!updated) throw productNotFound(id);
      return updated;
    },

    // Устгахгүй, is_active = false (data-dictionary "Шийдвэр 4": хуучин баримт эвдрэхгүй).
    // Аль хэдийн идэвхгүй бол дахин дарсан ч 200 (үр дүн ижил тул алдаа биш).
    async deactivate(id) {
      const updated = await repo.deactivate(id);
      if (!updated) throw productNotFound(id);
      return updated;
    },
  };
}

module.exports = { createProductService };
