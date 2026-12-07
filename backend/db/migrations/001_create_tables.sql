-- L19: Анхны schema. docs/data-dictionary.md-ийн 7 хүснэгт.
-- Migration файлыг нэг удаа ажиллуулсны дараа ӨӨРЧЛӨХГҮЙ. Засвар хэрэгтэй бол 003_... шинэ файл нэмнэ.

CREATE TABLE products (
  id          INT          NOT NULL AUTO_INCREMENT,
  sku         VARCHAR(30)  NOT NULL,
  name        VARCHAR(150) NOT NULL,
  unit        VARCHAR(10)  NOT NULL DEFAULT 'ширхэг',
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_sku (sku)                       -- AC-01.2: давхар SKU → 409
);

CREATE TABLE warehouses (
  id    INT          NOT NULL AUTO_INCREMENT,
  code  VARCHAR(10)  NOT NULL,
  name  VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_warehouses_code (code)
);

CREATE TABLE suppliers (
  id     INT          NOT NULL AUTO_INCREMENT,
  code   VARCHAR(20)  NOT NULL,
  name   VARCHAR(150) NOT NULL,
  phone  VARCHAR(20)  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_suppliers_code (code)
);

CREATE TABLE stock_balances (
  id            INT      NOT NULL AUTO_INCREMENT,
  warehouse_id  INT      NOT NULL,
  product_id    INT      NOT NULL,
  quantity      INT      NOT NULL DEFAULT 0,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_balance_wh_product (warehouse_id, product_id),
  CONSTRAINT fk_balance_wh      FOREIGN KEY (warehouse_id) REFERENCES warehouses (id),
  CONSTRAINT fk_balance_product FOREIGN KEY (product_id)   REFERENCES products (id),
  CONSTRAINT ck_balance_qty     CHECK (quantity >= 0)
);

CREATE TABLE documents (
  id              INT          NOT NULL AUTO_INCREMENT,
  doc_no          VARCHAR(30)  NOT NULL,
  type            ENUM('opening','receipt','issue','reversal') NOT NULL,
  status          ENUM('draft','posted','cancelled') NOT NULL DEFAULT 'draft',
  warehouse_id    INT          NOT NULL,
  supplier_id     INT          NULL,
  reversal_of_id  INT          NULL,
  note            VARCHAR(255) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  posted_at       DATETIME     NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_documents_doc_no (doc_no),
  UNIQUE KEY uq_documents_reversal (reversal_of_id),    -- AC-07.2: нэг баримтыг нэг л удаа буцаана
  CONSTRAINT fk_doc_wh       FOREIGN KEY (warehouse_id)   REFERENCES warehouses (id),
  CONSTRAINT fk_doc_supplier FOREIGN KEY (supplier_id)    REFERENCES suppliers (id),
  CONSTRAINT fk_doc_reversal FOREIGN KEY (reversal_of_id) REFERENCES documents (id)
);

CREATE TABLE document_lines (
  id           INT NOT NULL AUTO_INCREMENT,
  document_id  INT NOT NULL,
  product_id   INT NOT NULL,
  quantity     INT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_line_doc_product (document_id, product_id),
  CONSTRAINT fk_line_doc     FOREIGN KEY (document_id) REFERENCES documents (id),
  CONSTRAINT fk_line_product FOREIGN KEY (product_id)  REFERENCES products (id),
  CONSTRAINT ck_line_qty     CHECK (quantity > 0)          -- AC-03.2, 03.3
);

CREATE TABLE stock_movements (
  id                INT      NOT NULL AUTO_INCREMENT,
  document_id       INT      NOT NULL,
  document_line_id  INT      NOT NULL,
  warehouse_id      INT      NOT NULL,
  product_id        INT      NOT NULL,
  quantity_change   INT      NOT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_mov_doc     FOREIGN KEY (document_id)      REFERENCES documents (id),
  CONSTRAINT fk_mov_line    FOREIGN KEY (document_line_id) REFERENCES document_lines (id),
  CONSTRAINT fk_mov_wh      FOREIGN KEY (warehouse_id)     REFERENCES warehouses (id),
  CONSTRAINT fk_mov_product FOREIGN KEY (product_id)       REFERENCES products (id),
  CONSTRAINT ck_mov_nonzero CHECK (quantity_change <> 0)
);
