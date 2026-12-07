// L22: Node API-тай ярилцах ганц газар. app.js нь fetch-ийг шууд дуудахгүй, эдгээр функцийг дуудна.
// Ингэснээр хаяг солигдох, алдааны хэлбэр өөрчлөгдөхөд энэ файлыг л засна.

// Backend-ийн хаяг. `npm start` (backend) 3000 port дээр асдаг.
const API_BASE = "http://localhost:3000/api/v1";

// Бүх хүсэлт ижил хэлбэрээр хариулна:
//   амжилттай: { ok: true, status, data, headers }
//   алдаа:     { ok: false, kind, status, error: { code, message, details } }
// kind: "network" | "http" | "parse" | "abort"   (L14-ийн алдааны ангиллыг хэвээр ашигласан)
async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const options = { method, signal, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json"; // үгүй бол сервер body-г уншихгүй (L18)
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE + path, options);
  } catch (err) {
    // AbortController-оор цуцалсан: алдаа биш, шинэ хүсэлт түүнийг сольсон
    if (err.name === "AbortError") return { ok: false, kind: "abort" };
    // Сервер унтарсан, port буруу, ЭСВЭЛ CORS татгалзсан. Гурвуулаа ижилхэн "TypeError: Failed to fetch".
    // Аль нь болохыг браузерын Console, Network таб л хэлнэ.
    return {
      ok: false,
      kind: "network",
      error: { message: "Сервертэй холбогдож чадсангүй. Backend асаалттай эсэх, port, CORS-ийг шалгана уу." },
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Body нь JSON биш (жишээ нь өөр сервер HTML буцаасан)
    return {
      ok: false,
      kind: "parse",
      status: response.status,
      error: { message: `Серверийн хариу JSON биш байна (HTTP ${response.status}).` },
    };
  }

  // 4xx/5xx дээр fetch reject ХИЙХГҮЙ (L14). Тиймээс response.ok-ийг өөрсдөө шалгана.
  if (!response.ok) {
    return {
      ok: false,
      kind: "http",
      status: response.status,
      // Манай API алдааг үргэлж { code, message, details, request_id } хэлбэрээр өгдөг (L18)
      error: {
        code: data.code,
        message: data.message || `HTTP ${response.status}`,
        details: data.details || {},
        requestId: data.request_id,
      },
    };
  }

  return { ok: true, status: response.status, data, headers: response.headers };
}

// GET /products?q=&page=&limit=  → { ok, items, total }
async function listProducts({ q, page, limit, signal }) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) params.set("q", q); // URLSearchParams нь кирилл, &, % зэргийг зөв encode хийнэ
  const result = await apiRequest(`/products?${params}`, { signal });
  if (!result.ok) return result;
  return { ok: true, items: result.data, total: Number(result.headers.get("X-Total-Count")) };
}

// POST /products  → { ok, data } эсвэл { ok: false, status: 409/422, error }
function createProduct(product) {
  return apiRequest("/products", { method: "POST", body: product });
}
