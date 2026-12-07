# L02: Хөгжүүлэлтийн орчин

## Хувилбарууд
| Технологи | Хувилбар | Тайлбар |
|-----------|----------|---------|
| Node.js | v20.11.0 | LTS |
| npm | 10.2.4 | Node-той хамт |
| Python | 3.11.5 | |
| pip | 23.2.1 | |
| MySQL | 8.4 | |
| Git | 2.43.0 | |

Шалгах команд: `node -v`, `npm -v`, `python --version`, `pip --version`, `mysql --version`, `git --version`

## Эхлүүлэх дараалал
1. `git clone https://github.com/isaackai1031-cmd/-N-Nyamka.git`
2. Дээрх хувилбаруудыг суулгаж, командуудаар шалгана
3. README.md-г уншина

## Node.js суулгах
```bash
nvm install 20.11.0
nvm use 20.11.0
node --version
```

## Backend (L17-оос)
`backend/package.json`-ийн `engines`: Node >= 20.11. Хамаарлын яг хувилбар `backend/package-lock.json`-д түгжигдсэн.

| Команд (`backend/` дотор) | Юу хийх |
|---------------------------|---------|
| `npm install` | lockfile-ийн дагуу суулгана |
| `npm test` | Тест ажиллуулна |
| `npm start` | Програмыг асаана |

Тохиргоо `process.env`-ээс уншигдана (`src/config.js`). Дэлгэрэнгүй: docs/node-runtime.md.

## MySQL (L19-өөс)
Тусдаа сургалтын DB (`warehouse_dev`, `warehouse_test`) ба хязгаарлагдмал хэрэглэгч `warehouse_app`. Root-оор холбогдохгүй.
Тохиргоо `backend/.env`-д (`.env.example`-ээс хуулна, commit хийхгүй). Алхам: docs/db-setup.md §1.

## Анхааруулга
`.env`, нууц үг, token, database dump-ийг commit хийхгүй.
