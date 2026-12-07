-- L19: 00 файлын fixture (data-dictionary.md "Seed").
INSERT INTO products (sku, name, unit) VALUES
  ('P01', 'Дэвтэр', 'ширхэг'),
  ('P02', 'Үзэг',   'ширхэг'),
  ('P03', 'Хавтас', 'ширхэг'),
  ('P04', 'Маркер', 'ширхэг'),
  ('P05', 'Цаас',   'боодол');

INSERT INTO warehouses (code, name) VALUES
  ('A', 'Төв агуулах'),
  ('B', 'Салбар агуулах');

INSERT INTO suppliers (code, name) VALUES
  ('SUP01', 'Номин ХХК');
