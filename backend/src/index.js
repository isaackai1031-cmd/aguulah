// Entry point: тохиргоог уншаад серверийг асаана.
// L18: Express сервер асаадаг болов.
// L19: Түр санах ойн оронд MySQL repository ашиглана. Асахаасаа өмнө DB-тэй холбогдож шалгана.
const { loadConfig } = require("./config");
const { createApp } = require("./app");
const { createPool, explainDbError } = require("./db/pool");
const { createProductRepository } = require("./repositories/product-mysql");

async function main() {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error("[config error]", err.message);
    process.exitCode = 1; // process.exit()-ээс зөөлөн: үлдсэн ажлыг дуусгаад гарна
    return;
  }

  const pool = createPool(config.db);

  // Pool нь холболтыг "хэрэгтэй үед" нээдэг. Буруу нууц үгтэй бол эхний хүсэлт дээр л мэднэ.
  // Тиймээс эхлэхдээ SELECT 1 хийж, алдаатай бол шууд зогсоно (сервер "хагас ажиллахгүй").
  try {
    await pool.query("SELECT 1");
  } catch (err) {
    console.error("[db error]", explainDbError(err));
    await pool.end();
    process.exitCode = 1;
    return;
  }

  const app = createApp({
    productRepo: createProductRepository(pool),
    corsOrigins: config.corsOrigins, // L22
  });
  const server = app.listen(config.port, () => {
    console.log(`Node ${process.version} | ${config.nodeEnv} | DB ${config.db.database}`);
    console.log(`Сервер аслаа: http://localhost:${config.port}/api/v1/health`);
  });

  // Port завгүй (EADDRINUSE) гэх мэт асаах үеийн алдаа.
  server.on("error", (err) => {
    console.error("[server error]", err.message);
    process.exitCode = 1;
    pool.end();
  });

  // Ctrl+C: шинэ хүсэлт авахаа больж, pool-ын холболтуудыг хаагаад гарна.
  process.once("SIGINT", () => {
    console.log("\nУнтарч байна…");
    server.close(() => pool.end());
  });
}

// Шууд ажиллуулсан үед л main() дуудна. require() хийсэн тестэд ажиллахгүй.
if (require.main === module) {
  main();
}

module.exports = { main };
