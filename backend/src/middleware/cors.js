// L22: CORS (Cross-Origin Resource Sharing).
//
// Асуудал: UI нь http://localhost:8000 (python http.server), API нь http://localhost:3000.
// Port өөр бол браузер үүнийг "өөр origin" гэж үзнэ. Сервер зөвшөөрөл өгөөгүй бол
// браузер хариуг JavaScript-д ӨГӨХГҮЙ (сервер хариулсан ч гэсэн).
//
// АНХААР: CORS бол нэвтрэлт (authentication) биш. Энэ нь зөвхөн БРАУЗЕРТ "энэ хуудас миний
// хариуг уншиж болно" гэж хэлдэг. curl, Postman CORS-ийг огт тоодоггүй.
//
// allowedOrigins: [".../8000"] гэх мэт. Жагсаалтад байхгүй origin-д header нэмэхгүй.
function cors(allowedOrigins) {
  return function corsMiddleware(req, res, next) {
    const origin = req.get("Origin");

    if (origin && allowedOrigins.includes(origin)) {
      res.set("Access-Control-Allow-Origin", origin);
      // Браузер JS нь эдгээр header-ийг уншиж болно (анхдагчаар зөвхөн цөөн header нээлттэй)
      res.set("Access-Control-Expose-Headers", "X-Total-Count, X-Request-Id");
    }
    // Хариу Origin-оос хамаарч өөр байна гэж cache-д хэлнэ
    res.vary("Origin");

    // Preflight: POST/PATCH + Content-Type: application/json илгээхээс ӨМНӨ браузер
    // OPTIONS хүсэлтээр "болох уу?" гэж асуудаг. Body-гүй 204-өөр хариулна.
    if (req.method === "OPTIONS") {
      if (origin && allowedOrigins.includes(origin)) {
        res.set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
        res.set("Access-Control-Allow-Headers", "Content-Type, X-Request-Id");
        res.set("Access-Control-Max-Age", "600"); // 10 минут дахин асуухгүй
      }
      return res.sendStatus(204);
    }

    next();
  };
}

module.exports = { cors };
