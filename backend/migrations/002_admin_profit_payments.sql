USE nure_store;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS cost_price DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER price;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(40) NOT NULL DEFAULT 'cash_on_delivery' AFTER status,
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30) NOT NULL DEFAULT 'pending' AFTER payment_method,
  ADD COLUMN IF NOT EXISTS amount_paid DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER payment_status,
  ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(120) NOT NULL DEFAULT '' AFTER amount_paid;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER unit_price;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  method VARCHAR(40) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  reference VARCHAR(120) NOT NULL DEFAULT '',
  paid_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  UNIQUE KEY uq_payment_order (order_id),
  INDEX idx_payment_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO admin_users (username, password_hash, display_name, is_active)
VALUES ('admin', '$2y$10$qT59cn2v4C7foT0rXWu9X.pnKZCgJJqn1YdDozWPXmD9WghaqCYMK', 'NURÉ Admin', 1)
ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), is_active = VALUES(is_active);

INSERT INTO products (id, category_id, name, slug, subcategory, description, price, cost_price, stock_qty, image_url, status)
VALUES (1, 1, 'Layla Embroidered Abaya', 'layla-embroidered-abaya', 'Embroidered', 'Fluid nida with tonal embroidery and an easy, graceful drape.', 18500, 10000, 48, '/images/abaya-olive.png', 'active')
ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name), description = VALUES(description), price = VALUES(price), image_url = VALUES(image_url), status = VALUES(status);

INSERT IGNORE INTO product_sizes (product_id, size) VALUES
  (1, 'XS'), (1, 'S'), (1, 'M'), (1, 'L'), (1, 'XL'), (1, 'XXL');

INSERT IGNORE INTO product_colours (product_id, name, hex_value) VALUES
  (1, 'Olive', '#4b4c2c'), (1, 'Black', '#171713'), (1, 'Rose', '#a45f5e'), (1, 'Taupe', '#9a8877'), (1, 'Ivory', '#e9e1d5');

UPDATE products SET cost_price = CASE id
  WHEN 1 THEN 10000 WHEN 2 THEN 9000 WHEN 3 THEN 7200 WHEN 4 THEN 12500
  WHEN 5 THEN 1400 WHEN 6 THEN 1250 WHEN 7 THEN 1500 WHEN 8 THEN 2400
  WHEN 9 THEN 7800 WHEN 10 THEN 6200 WHEN 11 THEN 10500 WHEN 12 THEN 6900
  WHEN 13 THEN 4600 WHEN 14 THEN 3900 WHEN 15 THEN 3500 WHEN 16 THEN 2700
  WHEN 17 THEN 4100 WHEN 18 THEN 3700 WHEN 19 THEN 2800 WHEN 20 THEN 4900
  ELSE ROUND(price * 0.60)
END
WHERE cost_price = 0;

UPDATE order_items oi
LEFT JOIN products p ON p.id = oi.product_id
SET oi.product_id = CASE WHEN oi.product_name = 'Layla Embroidered Abaya' THEN 1 ELSE oi.product_id END,
    oi.unit_cost = CASE
      WHEN oi.product_name = 'Layla Embroidered Abaya' THEN 10000
      WHEN p.cost_price IS NOT NULL AND p.cost_price > 0 THEN p.cost_price
      ELSE ROUND(oi.unit_price * 0.60)
    END
WHERE oi.unit_cost = 0 OR oi.product_id IS NULL;

UPDATE orders
SET payment_status = CASE WHEN status = 'delivered' THEN 'paid' ELSE 'pending' END,
    amount_paid = CASE WHEN status = 'delivered' THEN total ELSE 0 END
WHERE payment_status = 'pending' AND amount_paid = 0;

INSERT INTO payments (order_id, method, status, amount, reference, paid_at)
SELECT id, payment_method, payment_status, amount_paid, payment_reference,
       CASE WHEN payment_status = 'paid' THEN updated_at ELSE NULL END
FROM orders
ON DUPLICATE KEY UPDATE method = VALUES(method), status = VALUES(status), amount = VALUES(amount), reference = VALUES(reference), paid_at = VALUES(paid_at);
