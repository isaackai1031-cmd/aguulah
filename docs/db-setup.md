# MySQL холболт ба параметрт query (L19)

## 1. Анх удаа тохируулах (нэг л удаа)
| # | Хаана | Команд | Юу болох |
|---|-------|--------|----------|
| 1 | | `mysql --version` | 8.x гарна |
| 2 | | (алгасна, L23-д хассан, §10-ыг үз) | |
| 3 | `backend/` | `mysql -u root -p < db/00_setup.sql` | `warehouse_dev`, `warehouse_test` DB, `warehouse_app` хэрэглэгч үүснэ. Файлыг **засахгүй** |
| 4 | | `mysql -u root -p -e "ALTER USER 'warehouse_app'@'localhost' IDENTIFIED BY 'миний_нууц_үг';"` | Нууц үг тохирно. Repo-ийн файл өөрчлөгдөхгүй |
| 5 | `backend/` | `copy .env.example .env` (Windows) / `cp .env.example .env` | |
| 6 | `backend/.env` | `DB_PASSWORD=`-д 4-р алхмын нууц үгийг бичнэ | |
| 7 | `backend/` | `npm install` | `mysql2`, `dotenv` суулгана |
| 8 | `backend/` | `npm run migrate` | Хүснэгт 7 + seed 5 бараа |
| 9 | `backend/` | `npm start` | `DB warehouse_dev`, `Сервер аслаа` |

## 2. Шинэ файлууд
| Файл | Үүрэг |
|------|-------|
| `db/00_setup.sql` | DB ба хязгаарлагдмал хэрэглэгч (root-оор нэг удаа) |
| `db/migrations/001_create_tables.sql` | data-dictionary.md-ийн 7 хүснэгт: PK, UNIQUE, FK, CHECK |
| `db/migrations/002_seed.sql` | P01–P05, агуулах A/B, SUP01 |
| `scripts/migrate.js` | Migration-ыг дугаарын дарааллаар ажиллуулж `schema_migrations`-д бүртгэнэ |
| `src/db/pool.js` | Connection pool + алдааны тайлбар |
| `src/repositories/product-mysql.js` | `product-memory.js`-тэй ижил 4 функц, SQL-ээр |
| `.env.example` | Тохиргооны загвар (нууц үггүй). Жинхэнэ `.env` commit хийгдэхгүй |
| `scripts/apostrophe-demo.js` | Залгасан ба параметрт query-г харьцуулна |

`src/app.js`, `src/services/`, `src/routes/` **өөрчлөгдөөгүй**. `index.js` нь `product-memory`-ийн оронд `product-mysql`-ийг өгдөг болсон, тэгээд л болоо. L18-д repository-ийн функцийг `async` болгосон нь энд ашигтай болов.

## 3. Хязгаарлагдмал хэрэглэгч
Апп root-оор холбогдвол кодын нэг алдаа (эсвэл injection) бүх DB-г устгаж чадна. `warehouse_app`-ийн эрх (`SHOW GRANTS`-ийн бодит гаралт):
```
GRANT USAGE ON *.* TO `warehouse_app`@`localhost`
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, REFERENCES, INDEX, ALTER ON `warehouse_dev`.* TO `warehouse_app`@`localhost`
GRANT ALL PRIVILEGES ON `warehouse_test`.* TO `warehouse_app`@`localhost`
```
Шалгалт:
| Оролдлого | Гарсан |
|-----------|--------|
| `DROP TABLE warehouse_dev.suppliers` | `ERROR 1142: DROP command denied` ✓ |
| `SELECT * FROM mysql.user` | `ERROR 1142: SELECT command denied` ✓ |

## 4. Migration
- Файлын нэр дугаартай (`001_`, `002_`) тул дараалал тодорхой.
- `schema_migrations` хүснэгт аль файл ажилласныг санана. Хоёр дахь удаа ажиллуулахад:
```
  = 001_create_tables.sql (өмнө ажилласан)
  = 002_seed.sql (өмнө ажилласан)
warehouse_dev: 0 шинэ migration ажиллав.
```
- Ажилласан migration-ыг **засахгүй**. Өөрчлөлт хэрэгтэй бол `003_...sql` нэмнэ. Учир нь бусдын компьютер дээр 001 аль хэдийн ажилласан, засвар тэнд хэзээ ч хүрэхгүй.

## 5. Pool
`src/db/pool.js` 5 хүртэлх холболтыг нээж хадгална. Хүсэлт ирэхэд нэгийг зээлж, дуусахад буцаана. Бүгд завгүй бол хүлээнэ (`waitForConnections: true`).
- Pool-ийг `index.js`-д **нэг удаа** үүсгэж repository-д дамжуулна (L17 node-runtime §3: module нэг удаа ачаалагдана).
- `pool.query("SELECT 1")`-ийг асахдаа хийдэг. Pool холболтыг шаардлагатай үед л нээдэг тул үүнгүйгээр буруу нууц үгийг эхний хүсэлт ирэх хүртэл мэдэхгүй.
- Ctrl+C дарахад `server.close()` → `pool.end()`. Дуусаагүй холболт үлдээхгүй.

## 6. Параметрт query (`npm run demo:apostrophe`, бодит гаралт)
```
1. Залгасан SQL: SELECT id FROM products WHERE name = 'O'Brien'
   → АЛДАА: ER_PARSE_ERROR
2. Параметртэй: SELECT id FROM products WHERE name = ?  → 0 мөр, алдаагүй
3. Оролт: x' OR '1'='1
   залгасан → 5 мөр (БҮХ бараа задарлаа)
   параметртэй → 0 мөр
```
- 1: `'` нь SQL-ийн текстийг хаадаг тул `Brien'` нь код болж query эвдэрнэ.
- 3: ижил шалтгаанаар хэрэглэгч SQL-ийн нөхцөлийг өөрчилж чадна (SQL injection).
- `?` placeholder ашиглахад утга SQL-ийн бүтцээс **тусдаа** илгээгддэг. MySQL түүнийг үргэлж "зүгээр л текст" гэж үзнэ.
- `product-mysql.js` дахь бүх query `pool.execute(sql, [утгууд])` хэлбэртэй. `WHERE`-ийн бүтцийг (`is_active = ?`) кодоор угсардаг ч утга нь үргэлж `?`.

## 7. Хүлээн авах шалгуур (бодит үр дүн)
| Шалгуур | Хэрхэн шалгасан | Гарсан | ✓ |
|---------|-----------------|--------|---|
| Restart-ийн дараа бараа хэвээр | POST → Ctrl+C → `npm start` → `GET /products/6` | `{"id":6,"sku":"P06","name":"O'Brien тэмдэглэлийн дэвтэр",…}` | ✓ |
| Apostrophe-той нэр ажиллана | `POST {"sku":"p06","name":"O'Brien тэмдэглэлийн дэвтэр"}` | 201, хайлт `?q=O'Brien` → 1 мөр | ✓ |
| Credential repo-д байхгүй | `git status --ignored` | `.env` нь `!!` (ignored), `.env.example`-д нууц үг хоосон | ✓ |

## 8. Алдаа гарвал (бодит мессеж)
| Тохиргооны алдаа | Сервер хэвлэсэн | exit |
|------------------|-----------------|------|
| Нууц үг буруу | `[db error] Access denied: .env-ийн DB_USER, DB_PASSWORD, хэрэглэгчийн host … ба эрхийг шалга` | 1 |
| `DB_PORT=3999` (MySQL тэнд байхгүй) | `[db error] Connection refused: MySQL service асаалттай эсэх, DB_HOST, DB_PORT-ийг шалга` | 1 |
| `DB_NAME=nope` | `[db error] DB олдсонгүй: db/00_setup.sql-ийг root-оор ажиллуулсан эсэх, DB_NAME-ийг шалга` | 1 |
| Migration ажиллуулаагүй | `[db error] Хүснэгт олдсонгүй: npm run migrate …` (эхний хүсэлт дээр) | |

**Олсон зүйл:** `DB_NAME=nope` эхлээд `Access denied … to database 'nope'` гэж гарсан. Хязгаарлагдмал хэрэглэгч байхгүй DB-г "байхгүй" биш "эрх алга" (`ER_DBACCESS_DENIED_ERROR`) гэж хүлээн авдаг. Энэ кодыг `explainDbError`-д нэмсэн.

## 9. Дараагийн алхам (L20)
- `PATCH /products/:id`, идэвхгүй болгох
- Давхар SKU-г урьдчилсан SELECT-ээр биш, DB-ийн UNIQUE алдаагаар (409) барих

## 10. L23-ийн засвар: нууц үг тохируулах алхам
Шинэ clone-оос README-ээр ажиллуулахад (reproduction.md §1) хоёр асуудал илэрсэн:
1. Хуучин 2-р алхмын дараа `git status` нь `M backend/db/00_setup.sql` гэж харуулсан. 4-р алхмыг (буцааж `change_me` болгох) мартвал **жинхэнэ нууц үг commit хийгдэнэ**.
2. `CREATE USER IF NOT EXISTS` нь хэрэглэгч аль хэдийн байвал нууц үгийг **огт солихгүй**. Setup-ийг шинэ нууц үгтэй дахин ажиллуулахад `.env`-тэй таарахгүй болж `Access denied` гарсан.

Засвар: файлыг засахгүй, нууц үгийг `ALTER USER`-ээр тохируулна. `ALTER USER` нь хэрэглэгч аль хэдийн байсан ч нууц үгийг солино.
