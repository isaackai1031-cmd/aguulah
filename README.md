# Агуулахын бүртгэлийн систем (суралцах төсөл)

Хүнсний жижиг агуулахын бараа, орлого, зарлага, үлдэгдлийг бүртгэх систем.
32 долоо хоногийн сургалтын төсөл: JavaScript/Node.js + Express, Python/FastAPI, MySQL.

## Хамрах хүрээ
- Бараа (SKU), хоёр агуулах, нийлүүлэгч
- Opening, орлого, зарлага баримт (draft → батлах → буцаах)
- Үлдэгдэл ба хөдөлгөөний тайлан, хэрэглэгч, эрх, аудит
- Гадуур: өртөг/FIFO, НӨАТ, barcode, cloud production

## Баримтууд
| Файл | Агуулга |
|------|---------|
| docs/baseline.md | L01 суурь оношилгоо |
| docs/environment.md | L02 орчин, хувилбар |
| docs/problem.md | L03 асуудал, оролцогч, процесс |
| docs/requirements.md | L04 user story, хүлээн авах нөхцөл |
| docs/reviews/G1.md, docs/reviews/G1-evidence.md | L07–L08 G1 review, нотолгоо |
| docs/erd.md, docs/data-dictionary.md, docs/state-rules.md | L09–L10 өгөгдлийн загвар, төлөв |
| docs/api-contract.md, docs/architecture.md | L11 API гэрээ, архитектур |
| docs/js-cases.md | L12 JS кейсүүд (`node frontend/stock-cases.js`) |
| docs/usability.md, docs/http-observations.md | L13–L14 UI ба HTTP туршилт |
| docs/design-review.md | L15 зохиомжийн walkthrough |
| docs/reviews/G2.md, docs/reviews/G2-evidence.md, docs/reviews/G2-review.md | L16 G2 review, API гэрээ v1 |
| docs/node-runtime.md | L17 Node.js runtime ба module (`cd backend && npm test`) |
| docs/request-flow.md | L18 Express route, middleware, алдааны хэлбэр (`cd backend && npm start`) |
| docs/db-setup.md | L19 MySQL, migration, pool, параметрт query |
| docs/crud-cases.md | L20 барааны CRUD, validation, давхар SKU |
| docs/test-plan.md | L21 unit, API, integration тест (`npm test`) |
| docs/ui-api.md | L22 UI ↔ API, хуудаслалт, CORS |
| docs/reproduction.md, docs/reviews/G3-evidence.md | L23 шинэ clone, BUG-07 regression, G3 нотолгоо |
| docs/lab-notes.md | Лаборатори бүрийн 3 өгүүлбэрийн дүгнэлт (L01–L23) |
| docs/ai-log.md | ХОУ ашигласан бүртгэл |

## Эхлүүлэх
1. `git clone https://github.com/isaackai1031-cmd/-N-Nyamka.git`
2. `docs/environment.md`-ийн хувилбаруудыг суулгана
3. Backend: `docs/db-setup.md` §1-ийн дагуу MySQL-ээ тохируулаад `cd backend && npm install && npm run migrate && npm test`, дараа нь `npm start` → http://localhost:3000/api/v1/products

## UI ажиллуулах (L22-оос API-тай)
1. Terminal 1: `cd backend && npm start` (API, 3000)
2. Terminal 2: `cd frontend && python -m http.server 8000`
3. Хөтөч дээр http://localhost:8000 нээнэ. (index.html-ийг шууд давхар дарж нээвэл fetch ажиллахгүй.)

## Хөгжүүлэгч
isaackai1031-cmd — III дамжаа
