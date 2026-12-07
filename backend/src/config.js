// L17: Тохиргоог нэг газраас уншина. Нууц утгыг кодод бичихгүй, .env-ийг commit хийхгүй.
// process.env-ийн утга үргэлж ТЕКСТ байдаг тул тоо болгож шалгана.
// L19: DB-ийн тохиргоо нэмэв. backend/.env файлаас уншина (.env.example-ийг үз).
const path = require("node:path");

// .env-ийг backend/ хавтаснаас уншина (аль хавтаснаас ажиллуулсан нь хамаагүй).
// Аль хэдийн тохируулсан орчны хувьсагчийг дарахгүй (жишээ нь `PORT=8080 npm start`).
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

function readPort(raw, name = "PORT", fallback = 3000) {
  if (raw === undefined || raw === "") return fallback;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} буруу байна: "${raw}"`);
  }
  return port;
}

function required(env, name) {
  const value = env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} тохируулаагүй байна (backend/.env-ийг шалга)`);
  }
  return value;
}

function loadDbConfig(env = process.env) {
  return {
    host: env.DB_HOST || "127.0.0.1",
    port: readPort(env.DB_PORT, "DB_PORT", 3306),
    user: required(env, "DB_USER"),
    password: env.DB_PASSWORD || "", // хоосон нууц үг байж болно (локал суулгац)
    database: required(env, "DB_NAME"),
  };
}

// L22: "http://localhost:8000,http://127.0.0.1:8000" → массив
function readOrigins(raw) {
  const list = (raw || "http://localhost:8000,http://127.0.0.1:8000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const origin of list) {
    // Origin нь зам, төгсгөлийн / агуулахгүй: "http://localhost:8000/" бол браузерынхтай таарахгүй
    if (!/^https?:\/\/[^/]+$/.test(origin)) {
      throw new Error(`CORS_ORIGIN буруу: "${origin}" (жишээ: http://localhost:8000, төгсгөлд / байхгүй)`);
    }
  }
  return list;
}

function loadConfig(env = process.env) {
  return {
    port: readPort(env.PORT),
    nodeEnv: env.NODE_ENV || "development",
    db: loadDbConfig(env),
    corsOrigins: readOrigins(env.CORS_ORIGIN),
  };
}

module.exports = { loadConfig, loadDbConfig, readPort, readOrigins };
