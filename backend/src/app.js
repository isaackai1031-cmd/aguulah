// L18: Express app-ийг УГСАРНА. Сервер асаахгүй (listen нь index.js-д).
// Ингэж салгасны ашиг: тест нь app-ийг өөрийн түр port дээр асааж шалгана.
//
// MIDDLEWARE-ИЙН ДАРААЛАЛ ЧУХАЛ. Хүсэлт дээрээс доош нэг нэгээр дамжина:
//   0. cors           → (L22) өөр port-оос ирсэн браузерын хүсэлтийг зөвшөөрөх, OPTIONS-д хариулах
//   1. requestId      → хүсэлтэд дугаар өгнө (доорх бүгд req.id-г хэрэглэнэ)
//   2. express.json   → JSON body-г уншиж req.body болгоно (route-ийн ӨМНӨ байх ёстой)
//   3. route-ууд      → таарсан нь хариу буцаана
//   4. routeNotFound  → аль нь ч таараагүй бол 404
//   5. errorHandler   → дээрх аль нэгээс шидэгдсэн алдааг JSON болгоно (ХАМГИЙН СҮҮЛД)
const express = require("express");
const { cors } = require("./middleware/cors");
const { requestId } = require("./middleware/request-id");
const { routeNotFound, errorHandler } = require("./middleware/error-handler");
const { createHealthRouter } = require("./routes/health");
const { createProductsRouter } = require("./routes/products");
const { createProductService } = require("./services/product-service");
const { createProductRepository } = require("./repositories/product-memory");

// productRepo-г гаднаас өгч болно (тест, L19-ийн MySQL). Өгөөгүй бол түр санах ойнх.
// corsOrigins: UI ажиллах хаягууд (L22, .env-ийн CORS_ORIGIN).
function createApp({
  productRepo = createProductRepository(),
  corsOrigins = ["http://localhost:8000", "http://127.0.0.1:8000"],
} = {}) {
  const app = express();
  const productService = createProductService(productRepo);

  app.use(cors(corsOrigins));
  // L22: Барааны жагсаалт байнга өөрчлөгддөг тул браузер хуучин хариуг cache-аас ашиглахгүй.
  // (Олсон алдаа: CORS тохиргоо сольсны дараа браузер cache-ийн ХУУЧИН CORS header-ийг ашигласаар
  // хуудас ажилласаар байв. docs/ui-api.md §6)
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(requestId);
  app.use(express.json());

  app.use("/api/v1/health", createHealthRouter());
  app.use("/api/v1/products", createProductsRouter(productService));

  app.use(routeNotFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
