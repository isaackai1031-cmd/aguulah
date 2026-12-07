# G3 evidence index (L17–L24)

03 файлын G3 зайлшгүй шалгах зүйл ба нотолгоо. **SHA, PR дугаарыг GitHub дээр оруулсныхаа дараа бөглөнө.**

## Зайлшгүй шалгах зүйл
| Шалгуур | Нотолгоо (баримт) | Хэрхэн шалгах | SHA / PR |
|---------|-------------------|---------------|----------|
| Параметрт SQL | `backend/src/repositories/product-mysql.js` (бүх query `?`), db-setup.md §6 | `npm run demo:apostrophe` | |
| Credential-гүй repo | `.env.example` (нууц үг хоосон), `.gitignore`-д `.env`, db-setup.md §10 | `git status --ignored` | |
| CRUD restart-ийн дараа хадгалагдсан | db-setup.md §7, ui-api.md §4 (#6, #7) | POST → Ctrl+C → `npm start` → GET | |
| 6-аас доошгүй тест, тусдаа test DB | test-plan.md: 84 тест, `warehouse_test`, `products.db.test.js` (15) | `npm test` | |
| Route-service-repository урсгал | request-flow.md §1–2, reproduction.md §4 | Нэг хүсэлтийг аман тайлбарлах | |

## Хичээл бүрийн нотолгоо
| Хичээл | Баримт | Гол үр дүн | SHA / PR |
|--------|--------|------------|----------|
| L17 Node runtime, module | node-runtime.md | 23 тест, event loop, require cache | |
| L18 Express route, middleware | request-flow.md | 3 request: 200 / 422 / 404 | |
| L19 MySQL, параметрт query | db-setup.md | Migration, хязгаарлагдмал хэрэглэгч, O'Brien | |
| L20 CRUD, validation | crud-cases.md | 201 / 409 / 422 / 404, 5 зэрэг POST → 1 мөр | |
| L21 Unit, integration тест | test-plan.md | 3 түвшин, давтан ажиллуулахад ижил | |
| L22 UI ↔ API | ui-api.md, img/l22-*.png | Refresh, restart-ийн дараа үлдэнэ, 2-р хуудас давхардалгүй | |
| L23 Нэгтгэл | reproduction.md, debug-log BUG-05–07 | Шинэ clone, BUG-07 regression | |

## Олсон ба зассан алдаа (debug-log.md)
| # | Хичээл | Товч | Тест |
|---|--------|------|------|
| BUG-04 | L17 | `node --test test/` Node 22-д ажиллахгүй | |
| BUG-05 | L21 | Тест өмнөх тестийн төлөвөөс хамаарсан | `--test-name-pattern`-аар дангаар нь |
| BUG-06 | L22 | Браузерын cache хуучин CORS header ашигласан | `Cache-Control: no-store` тест |
| BUG-07 | L23 | LIKE `%`, `_` → бүх бараа | `BUG-07a/b/c` (regression) |

## Peer review
- **Миний repo-г ажиллуулсан:** ________ → reproduction.md §1
- **Миний шалгасан repo:** ________
- **Олсон асуудал:** ________

## L24-т бэлдэх (аман хамгаалалт)
- [ ] Нэг хүсэлтийг (`GET /products/999` эсвэл `POST /products`) route-оос SQL хүртэл мөрдөж тайлбарлах (request-flow.md §1)
- [ ] Багшийн өгөх шинэ SKU давхцах кейсэд: DB-ийн UNIQUE → `DuplicateError` → 409 (crud-cases.md §4)
- [ ] BUG-07: placeholder байхад яагаад алдаа гарсан бэ (reproduction.md §4)
- [ ] Бие даалт: transaction-ийн all-or-nothing санаа, мөнгө шилжүүлэхтэй харьцуулах
