-- L19: Сургалтын DB ба ХЯЗГААРЛАГДМАЛ хэрэглэгч үүсгэнэ.
-- Ажиллуулах (root эрхээр). Энэ файлыг ЗАСАХГҮЙ:
--   mysql -u root -p < db/00_setup.sql
-- Дараа нь нууц үгээ terminal-аас тохируулна (docs/db-setup.md §1, 4-р алхам):
--   mysql -u root -p -e "ALTER USER 'warehouse_app'@'localhost' IDENTIFIED BY 'миний_нууц_үг';"
--
-- L23 засвар: өмнө нь энэ файлд нууц үгээ бичээд, дараа нь буцааж 'change_me' болгох заавартай байсан.
-- Буцааж засахаа мартвал нууц үг GitHub руу орно. Мөн IF NOT EXISTS тул хэрэглэгч аль хэдийн байвал
-- нууц үг огт солигддоггүй байв. ALTER USER хоёр асуудлыг хоёуланг нь шийднэ.
-- Апп нь root-оор биш, энэ хэрэглэгчээр холбогдоно.

CREATE DATABASE IF NOT EXISTS warehouse_dev  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS warehouse_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'warehouse_app'@'localhost' IDENTIFIED BY 'change_me';

-- Хөгжүүлэлтийн DB: өгөгдөл унших/бичих + migration-д хүснэгт үүсгэх эрх.
-- DROP, GRANT, бусад DB-д хандах эрх БАЙХГҮЙ.
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON warehouse_dev.* TO 'warehouse_app'@'localhost';

-- Тестийн DB: тест бүрийн өмнө цэвэрлэнэ (L21), тиймээс бүх эрхтэй. Гэхдээ зөвхөн энэ DB-д.
GRANT ALL PRIVILEGES ON warehouse_test.* TO 'warehouse_app'@'localhost';

FLUSH PRIVILEGES;
