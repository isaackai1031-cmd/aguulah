// L13–L14: Төлөв (state) → дүрслэл (render) → үйл явдал (event) гурвыг салгасан.
// L22: products.json-ийн оронд Node API (api.js). Хайлт, хуудаслалтыг СЕРВЕР хийнэ.

// ---------- 1. ТӨЛӨВ: үнэн өгөгдөл энд л байна ----------
const PAGE_SIZE = 5; // 5 бараа/хуудас: seed 5 + нэмсэн бараа → 2-р хуудас шууд харагдана

const state = {
  products: [],     // ОДООГИЙН хуудасны бараа (серверээс)
  total: 0,         // хайлтад таарсан НИЙТ тоо (X-Total-Count)
  page: 1,
  query: "",        // хайлтын текст
  status: "idle",   // idle | loading | success | empty | error
  message: "",      // хэрэглэгчид харуулах тайлбар
  saving: false,    // POST явж байх үед "Нэмэх" товчийг идэвхгүй болгоно
};

function lastPage() {
  return Math.max(1, Math.ceil(state.total / PAGE_SIZE));
}

// ---------- 2. ӨГӨГДӨЛ ӨӨРЧЛӨХ ФУНКЦУУД (DOM-гүй) ----------

// Хурдан анхан шалгалт: хэрэглэгч серверийг хүлээлгүй алдаагаа харна.
// ЭНЭ БОЛ ХАМГААЛАЛТ БИШ: давхар SKU гэх мэт эцсийн шийдвэрийг сервер гаргана (architecture.md).
function validateProduct(input) {
  const errors = {};
  const sku = input.sku.trim().toUpperCase();
  const name = input.name.trim();
  if (sku === "") errors.sku = "SKU оруулна уу.";
  else if (!/^[A-Z0-9-]{2,30}$/.test(sku)) errors.sku = "SKU нь 2–30 тэмдэгт: үсэг, тоо, зураас.";
  if (name === "") errors.name = "Нэр хоосон байж болохгүй.";
  return { errors, value: { sku, name, unit: input.unit } };
}

// Серверийн алдааг талбар руу хуваарилна.
//   422: details = { sku: "...", name: "..." }  → талбар бүрийн доор
//   409: SKU_DUPLICATE                          → SKU талбарын доор
function serverFieldErrors(error) {
  if (error.code === "SKU_DUPLICATE") return { sku: error.message };
  const errors = {};
  for (const field of ["sku", "name", "unit"]) {
    if (error.details?.[field]) errors[field] = `Сервер: ${error.details[field]}`;
  }
  return errors;
}

// Хайлт хурдан бичихэд өмнөх хүсэлт хараахан ирээгүй байж болно. "дэ" хүсэлтийн хариу
// "дэв"-ийнхээс ХОЖИМ ирвэл хуучин үр дүн харагдана. Тиймээс өмнөхийг нь цуцална.
let currentRequest = null;

async function loadProducts() {
  if (currentRequest) currentRequest.abort();
  const controller = new AbortController();
  currentRequest = controller;

  state.status = "loading";
  state.message = "Ачаалж байна…";
  render();

  const result = await listProducts({
    q: state.query.trim(),
    page: state.page,
    limit: PAGE_SIZE,
    signal: controller.signal,
  });

  if (result.kind === "abort") return; // шинэ хүсэлт энийг сольсон, юу ч хийхгүй
  currentRequest = null;

  if (!result.ok) {
    state.status = "error";
    state.message = result.error.message;
    console.log(`[${result.kind} error]`, result.status ?? "", result.error);
    return render();
  }

  state.products = result.items;
  state.total = result.total;

  // Хуудас хэтэрсэн (жишээ нь хайлтаар цөөрсөн) бол сүүлийн хуудас руу буцна
  if (state.products.length === 0 && state.total > 0 && state.page > lastPage()) {
    state.page = lastPage();
    return loadProducts();
  }

  if (state.total === 0) {
    state.status = "empty";
    state.message = state.query ? `"${state.query}" хайлтад тохирох бараа алга.` : "Бараа бүртгэгдээгүй байна.";
  } else {
    state.status = "success";
    state.message = state.query
      ? `"${state.query}" хайлтаар ${state.total} бараа олдлоо.`
      : `Нийт ${state.total} бараа.`;
  }
  render();
}

// ---------- 3. ДҮРСЛЭЛ: state-ээс DOM зурна, state-ийг өөрчлөхгүй ----------
const el = {
  rows: document.getElementById("product-rows"),
  table: document.getElementById("product-table"),
  status: document.getElementById("status"),
  form: document.getElementById("product-form"),
  submitBtn: document.getElementById("submit-btn"),
  sku: document.getElementById("sku"),
  name: document.getElementById("name"),
  unit: document.getElementById("unit"),
  skuError: document.getElementById("sku-error"),
  nameError: document.getElementById("name-error"),
  search: document.getElementById("search"),
  reloadBtn: document.getElementById("reload-btn"),
  prevBtn: document.getElementById("prev-btn"),
  nextBtn: document.getElementById("next-btn"),
  pageInfo: document.getElementById("page-info"),
};

function render() {
  el.rows.replaceChildren(
    ...state.products.map((p) => {
      const tr = document.createElement("tr");
      for (const value of [p.sku, p.name, p.unit, p.is_active ? "Идэвхтэй" : "Идэвхгүй"]) {
        const td = document.createElement("td");
        td.textContent = value; // textContent: HTML тарилгаас (XSS) хамгаална
        tr.append(td);
      }
      return tr;
    })
  );

  el.table.hidden = state.products.length === 0;
  el.status.textContent = state.message;
  el.status.dataset.state = state.status;

  const loading = state.status === "loading";
  el.reloadBtn.disabled = loading;
  el.prevBtn.disabled = loading || state.page <= 1;
  el.nextBtn.disabled = loading || state.page >= lastPage();
  el.pageInfo.textContent = state.total > 0 ? `Хуудас ${state.page} / ${lastPage()}` : "";

  el.submitBtn.disabled = state.saving;
  el.submitBtn.textContent = state.saving ? "Хадгалж байна…" : "Нэмэх";
}

function showFieldErrors(errors) {
  for (const [field, input, out] of [["sku", el.sku, el.skuError], ["name", el.name, el.nameError]]) {
    out.textContent = errors[field] || "";
    input.setAttribute("aria-invalid", errors[field] ? "true" : "false");
  }
  // Эхний алдаатай талбар руу keyboard focus шилжүүлнэ
  if (errors.sku) el.sku.focus();
  else if (errors.name) el.name.focus();
}

// ---------- 4. ҮЙЛ ЯВДАЛ: listener-ийг НЭГ л удаа холбоно ----------
el.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.saving) return; // давхар дарахаас сэргийлнэ

  const { errors, value } = validateProduct({
    sku: el.sku.value, name: el.name.value, unit: el.unit.value,
  });
  showFieldErrors(errors);
  if (Object.keys(errors).length > 0) return; // алдаатай бол сервер рүү явуулахгүй

  state.saving = true;
  render();
  const result = await createProduct(value);
  state.saving = false;

  if (!result.ok) {
    if (result.kind === "http" && (result.status === 409 || result.status === 422)) {
      showFieldErrors(serverFieldErrors(result.error));
      render();
      return;
    }
    state.status = "error";
    state.message = `Хадгалж чадсангүй: ${result.error.message}`;
    render();
    return;
  }

  el.form.reset();
  showFieldErrors({});
  el.sku.focus();

  // Шинэ бараа хамгийн сүүлд (ORDER BY id) орох тул хайлтыг цэвэрлээд сүүлийн хуудсыг харуулна.
  state.query = "";
  el.search.value = "";
  state.total += 1;
  state.page = lastPage();
  await loadProducts();
  state.message = `${result.data.sku} нэмэгдлээ. ${state.message}`;
  render();
});

// Үсэг бүрд хүсэлт явуулахгүй: бичиж дуусаад 300ms болсны дараа нэг л удаа (debounce).
let searchTimer;
el.search.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = el.search.value;
    state.page = 1; // шинэ хайлт → эхний хуудас
    loadProducts();
  }, 300);
});

el.prevBtn.addEventListener("click", () => {
  state.page -= 1;
  loadProducts();
});

el.nextBtn.addEventListener("click", () => {
  state.page += 1;
  loadProducts();
});

el.reloadBtn.addEventListener("click", () => loadProducts());

// Эхлэх үед эхний хуудсыг ачаална
loadProducts();
