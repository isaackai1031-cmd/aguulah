// L17: Агуулахын цэвэр дүрмүүд (HTTP, DB мэдэхгүй).
// L12-ын frontend/stock.js-ийн calcBalance-ийг сервер талд module болгон авчирлаа.
// Браузер require() мэддэггүй тул frontend өөрийн хуулбартай хэвээр үлдэнэ (L51-д нэгтгэнэ).

const PLUS = ["opening", "receipt"];
const MINUS = ["issue"];

// Эерэг бүхэл тоо эсэх. typeof шалгалт: "5" гэх мэт текстийг хүлээн авахгүй.
function isPositiveInt(n) {
  return typeof n === "number" && Number.isInteger(n) && n > 0;
}

// movements: [{ type: "opening" | "receipt" | "issue", qty }]
// Буцаах: { ok: true, value } эсвэл { ok: false, error }
function calcBalance(movements) {
  if (!Array.isArray(movements)) {
    return { ok: false, error: "movements массив биш байна" };
  }
  let balance = 0;
  for (let i = 0; i < movements.length; i++) {
    const m = movements[i];
    if (!isPositiveInt(m.qty)) {
      return { ok: false, error: `${i}-р мөр: qty эерэг бүхэл тоо байх ёстой (${JSON.stringify(m.qty)})` };
    }
    if (PLUS.includes(m.type)) {
      balance += m.qty;
    } else if (MINUS.includes(m.type)) {
      if (m.qty > balance) {
        return { ok: false, error: `${i}-р мөр: үлдэгдэл ${balance} байхад ${m.qty} зарлагадах боломжгүй` };
      }
      balance -= m.qty;
    } else {
      return { ok: false, error: `${i}-р мөр: type "${m.type}" буруу` };
    }
  }
  return { ok: true, value: balance };
}

// api-contract §3-ын талбарын дүрэм. L20-ийн POST /products-д 422 гаргахад ашиглана.
// Давхар SKU (409)-г энд шалгахгүй: энэ нь DB-ийн төлөвөөс хамаардаг тул service/repository-ийн ажил.
const SKU_RE = /^[A-Z0-9-]{2,30}$/;

// L20: Талбар бүрийн шалгалтыг тусад нь гаргав. Нэмэх (POST) ба засах (PATCH) хоёулаа ашиглана.
// Буцаах: { value } эсвэл { error }
const FIELD_RULES = {
  sku(raw) {
    const sku = typeof raw === "string" ? raw.trim().toUpperCase() : "";
    if (sku === "") return { error: "заавал" };
    if (!SKU_RE.test(sku)) return { error: "2–30 тэмдэгт: A-Z, 0-9, зураас" };
    return { value: sku };
  },
  name(raw) {
    const name = typeof raw === "string" ? raw.trim() : "";
    if (name === "") return { error: "хоосон байж болохгүй" };
    if (name.length > 150) return { error: "150 тэмдэгтээс ихгүй" };
    return { value: name };
  },
  unit(raw) {
    const unit = typeof raw === "string" ? raw.trim() : "";
    if (unit.length < 1 || unit.length > 10) return { error: "1–10 тэмдэгт" };
    return { value: unit };
  },
};

// POST: sku, name заавал; unit өгөөгүй бол "ширхэг".
function normalizeProduct(input) {
  const src = input ?? {};
  const errors = {};
  const value = {};

  for (const field of ["sku", "name", "unit"]) {
    if (field === "unit" && src.unit === undefined) {
      value.unit = "ширхэг";
      continue;
    }
    const r = FIELD_RULES[field](src[field]);
    if (r.error) errors[field] = r.error;
    else value[field] = r.value;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

// L20 PATCH: ӨГСӨН талбаруудыг л шалгана. Дор хаяж нэг талбар байх ёстой.
// Мэдэхгүй талбар (id, is_active, price гэх мэт) → алдаа: чимээгүй алгасвал
// хэрэглэгч "хадгалагдсан" гэж андуурна.
function normalizeProductPatch(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: { body: "JSON объект байх ёстой" } };
  }
  const errors = {};
  const value = {};

  for (const [field, raw] of Object.entries(input)) {
    if (!FIELD_RULES[field]) {
      errors[field] = "өөрчлөх боломжгүй талбар (sku, name, unit л болно)";
      continue;
    }
    const r = FIELD_RULES[field](raw);
    if (r.error) errors[field] = r.error;
    else value[field] = r.value;
  }

  if (Object.keys(errors).length === 0 && Object.keys(value).length === 0) {
    errors.body = "өөрчлөх талбар алга (sku, name, unit)";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

module.exports = { calcBalance, normalizeProduct, normalizeProductPatch, isPositiveInt };
