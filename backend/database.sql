CREATE DATABASE IF NOT EXISTS nure_store
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nure_store;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(500) NOT NULL DEFAULT '',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(190) NOT NULL UNIQUE,
  subcategory VARCHAR(120) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  cost_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock_qty INT UNSIGNED NOT NULL DEFAULT 0,
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  status ENUM('active', 'draft', 'archived') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_products_category (category_id),
  INDEX idx_products_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_sizes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  size VARCHAR(30) NOT NULL,
  CONSTRAINT fk_sizes_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uq_product_size (product_id, size)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_colours (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  hex_value CHAR(7) NOT NULL,
  CONSTRAINT fk_colours_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  UNIQUE KEY uq_product_colour (product_id, name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL UNIQUE,
  email VARCHAR(190) NULL,
  address VARCHAR(500) NOT NULL DEFAULT '',
  city VARCHAR(100) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  shipping DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL,
  status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(40) NOT NULL DEFAULT 'cash_on_delivery',
  payment_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  amount_paid DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_reference VARCHAR(120) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  product_name VARCHAR(180) NOT NULL,
  size VARCHAR(30) NOT NULL,
  colour_name VARCHAR(80) NOT NULL,
  colour_hex CHAR(7) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  line_total DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  INDEX idx_items_order (order_id),
  INDEX idx_items_product (product_id)
) ENGINE=InnoDB;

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

INSERT INTO categories (id, name, description, image_url) VALUES
  (1, 'Abayas', 'Fluid layers, clean lines and quiet detail.', '/images/abaya-olive.png'),
  (2, 'Hijabs', 'Soft drape and beautiful, breathable texture.', '/images/hijab-rose.png'),
  (3, 'Modest Dresses', 'Considered silhouettes for every invitation.', '/images/dress-taupe.png'),
  (4, 'Prayer Wear', 'Serene sets created for comfort and coverage.', '/images/prayer-ivory.png'),
  (5, 'Kids Modest Wear', 'Gentle, joyful pieces made for little moments.', '/images/kids-ivory.png')
ON DUPLICATE KEY UPDATE description = VALUES(description), image_url = VALUES(image_url);

INSERT INTO products (id, category_id, name, slug, subcategory, description, price, stock_qty, image_url, status) VALUES
  (1, 1, 'Layla Embroidered Abaya', 'layla-embroidered-abaya', 'Embroidered', 'Fluid nida with tonal embroidery and an easy, graceful drape.', 18500, 48, '/images/abaya-olive.png', 'active'),
  (2, 1, 'Mariam Open Abaya', 'mariam-open-abaya', 'Open Front', 'A softly tailored open layer for effortless everyday styling.', 16500, 36, '/images/abaya-olive.png', 'active'),
  (3, 1, 'Huda Everyday Abaya', 'huda-everyday-abaya', 'Everyday', 'Minimal, fluid and made for beautifully uncomplicated days.', 13500, 28, '/images/abaya-olive.png', 'active'),
  (4, 1, 'Zahra Occasion Abaya', 'zahra-occasion-abaya', 'Occasion', 'An elegant occasion layer finished with delicate tonal detail.', 22500, 22, '/images/abaya-olive.png', 'active'),
  (5, 2, 'Sana Modal Hijab', 'sana-modal-hijab', 'Modal', 'Cloud-soft modal with a weightless drape and a matte finish.', 3200, 54, '/images/hijab-rose.png', 'active'),
  (6, 2, 'Mina Chiffon Hijab', 'mina-chiffon-hijab', 'Chiffon', 'Airy chiffon that layers beautifully from day to evening.', 2900, 42, '/images/hijab-rose.png', 'active'),
  (7, 2, 'Rania Jersey Hijab', 'rania-jersey-hijab', 'Jersey', 'Stretch jersey designed to stay softly and comfortably in place.', 3400, 38, '/images/hijab-rose.png', 'active'),
  (8, 2, 'Aya Silk Hijab', 'aya-silk-hijab', 'Silk', 'A softly luminous silk blend for elevated moments.', 4900, 24, '/images/hijab-rose.png', 'active'),
  (9, 3, 'Areeba Pleated Dress', 'areeba-pleated-dress', 'Pleated', 'Fine pleats and a fluid skirt create an elegant, easy silhouette.', 14900, 31, '/images/dress-taupe.png', 'active'),
  (10, 3, 'Inaya Day Dress', 'inaya-day-dress', 'Everyday', 'A softly gathered everyday dress with thoughtful coverage.', 11900, 35, '/images/dress-taupe.png', 'active'),
  (11, 3, 'Maha Evening Dress', 'maha-evening-dress', 'Occasion', 'Refined drape and delicate finishing for special evenings.', 19800, 18, '/images/dress-taupe.png', 'active'),
  (12, 3, 'Safiya Work Dress', 'safiya-work-dress', 'Workwear', 'Clean tailoring and soft movement for the modern working day.', 13200, 27, '/images/dress-taupe.png', 'active'),
  (13, 4, 'Noor Prayer Set', 'noor-prayer-set', 'Two Piece', 'A breathable two-piece set with full, comfortable coverage.', 8900, 44, '/images/prayer-ivory.png', 'active'),
  (14, 4, 'Hana One-Piece Jilbab', 'hana-one-piece-jilbab', 'One Piece', 'A simple one-piece silhouette designed for peaceful ease.', 7600, 33, '/images/prayer-ivory.png', 'active'),
  (15, 4, 'Safa Travel Prayer Set', 'safa-travel-prayer-set', 'Travel Sets', 'Lightweight, foldable prayer wear for journeys near and far.', 6900, 29, '/images/prayer-ivory.png', 'active'),
  (16, 4, 'Little Noor Prayer Set', 'little-noor-prayer-set', 'Girls', 'A gentle prayer set thoughtfully sized for growing girls.', 5200, 26, '/images/prayer-ivory.png', 'active'),
  (17, 5, 'Mira Embroidered Dress', 'mira-embroidered-dress', 'Dresses', 'A playful flowing dress with delicate botanical embroidery.', 7900, 25, '/images/kids-ivory.png', 'active'),
  (18, 5, 'Lina Little Abaya', 'lina-little-abaya', 'Abayas', 'A comfortable mini abaya with an easy everyday fit.', 7200, 32, '/images/kids-ivory.png', 'active'),
  (19, 5, 'Amani Girls Prayer Set', 'amani-girls-prayer-set', 'Prayer Sets', 'Soft, breathable prayer wear for peaceful little moments.', 5600, 28, '/images/kids-ivory.png', 'active'),
  (20, 5, 'Yara Occasion Dress', 'yara-occasion-dress', 'Occasion', 'A special dress with a twirl-ready skirt and tonal detail.', 9400, 16, '/images/kids-ivory.png', 'active')
ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name), subcategory = VALUES(subcategory), description = VALUES(description), price = VALUES(price), image_url = VALUES(image_url);

INSERT IGNORE INTO product_sizes (product_id, size)
SELECT id, sizes.size FROM products
CROSS JOIN (SELECT 'XS' size UNION ALL SELECT 'S' UNION ALL SELECT 'M' UNION ALL SELECT 'L' UNION ALL SELECT 'XL' UNION ALL SELECT 'XXL') sizes
WHERE category_id <> 5;

INSERT IGNORE INTO product_sizes (product_id, size)
SELECT id, sizes.size FROM products
CROSS JOIN (SELECT '2Y' size UNION ALL SELECT '4Y' UNION ALL SELECT '6Y' UNION ALL SELECT '8Y' UNION ALL SELECT '10Y' UNION ALL SELECT '12Y') sizes
WHERE category_id = 5;

INSERT IGNORE INTO product_colours (product_id, name, hex_value)
SELECT id, colours.name, colours.hex_value FROM products
CROSS JOIN (
  SELECT 'Olive' name, '#4b4c2c' hex_value UNION ALL
  SELECT 'Black', '#171713' UNION ALL
  SELECT 'Rose', '#a45f5e' UNION ALL
  SELECT 'Taupe', '#9a8877' UNION ALL
  SELECT 'Ivory', '#e9e1d5'
) colours;

INSERT INTO customers (id, full_name, phone, email, address, city) VALUES
  (1, 'Ayesha Khan', '03001234567', 'ayesha@example.com', 'DHA Phase 5', 'Karachi'),
  (2, 'Sana Malik', '03111234567', 'sana@example.com', 'Gulberg III', 'Lahore'),
  (3, 'Fatima Raza', '03221234567', 'fatima@example.com', 'F-10 Markaz', 'Islamabad'),
  (4, 'Iqra Ahmed', '03331234567', 'iqra@example.com', 'University Road', 'Peshawar'),
  (5, 'Maria Bashir', '03441234567', 'maria@example.com', 'Cantt', 'Rawalpindi')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), email = VALUES(email), address = VALUES(address), city = VALUES(city);

INSERT INTO orders (id, order_number, customer_id, subtotal, shipping, total, status, created_at) VALUES
  (1, 'NUR-10001', 1, 18500, 0, 18500, 'delivered', DATE_SUB(NOW(), INTERVAL 24 DAY)),
  (2, 'NUR-10002', 2, 16500, 0, 16500, 'shipped', DATE_SUB(NOW(), INTERVAL 17 DAY)),
  (3, 'NUR-10003', 3, 13500, 0, 13500, 'processing', DATE_SUB(NOW(), INTERVAL 10 DAY)),
  (4, 'NUR-10004', 4, 22500, 0, 22500, 'pending', DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (5, 'NUR-10005', 5, 21700, 0, 21700, 'delivered', DATE_SUB(NOW(), INTERVAL 1 DAY))
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT IGNORE INTO order_items (id, order_id, product_id, product_name, size, colour_name, colour_hex, quantity, unit_price, line_total) VALUES
  (1, 1, 1, 'Layla Embroidered Abaya', 'M', 'Olive', '#4b4c2c', 1, 18500, 18500),
  (2, 2, 2, 'Mariam Open Abaya', 'L', 'Black', '#171713', 1, 16500, 16500),
  (3, 3, 3, 'Huda Everyday Abaya', 'M', 'Taupe', '#9a8877', 1, 13500, 13500),
  (4, 4, 4, 'Zahra Occasion Abaya', 'XL', 'Rose', '#a45f5e', 1, 22500, 22500),
  (5, 5, 1, 'Layla Embroidered Abaya', 'S', 'Olive', '#4b4c2c', 1, 18500, 18500),
  (6, 5, 5, 'Sana Modal Hijab', 'M', 'Rose', '#a45f5e', 1, 3200, 3200);

INSERT INTO admin_users (username, password_hash, display_name, is_active)
VALUES ('admin', '$2y$10$qT59cn2v4C7foT0rXWu9X.pnKZCgJJqn1YdDozWPXmD9WghaqCYMK', 'NURÉ Admin', 1)
ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), is_active = VALUES(is_active);

UPDATE products SET cost_price = CASE id
  WHEN 1 THEN 10000 WHEN 2 THEN 9000 WHEN 3 THEN 7200 WHEN 4 THEN 12500
  WHEN 5 THEN 1400 WHEN 6 THEN 1250 WHEN 7 THEN 1500 WHEN 8 THEN 2400
  WHEN 9 THEN 7800 WHEN 10 THEN 6200 WHEN 11 THEN 10500 WHEN 12 THEN 6900
  WHEN 13 THEN 4600 WHEN 14 THEN 3900 WHEN 15 THEN 3500 WHEN 16 THEN 2700
  WHEN 17 THEN 4100 WHEN 18 THEN 3700 WHEN 19 THEN 2800 WHEN 20 THEN 4900
  ELSE ROUND(price * 0.60)
END WHERE cost_price = 0;

UPDATE order_items oi
LEFT JOIN products p ON p.id = oi.product_id
SET oi.unit_cost = COALESCE(NULLIF(p.cost_price, 0), ROUND(oi.unit_price * 0.60))
WHERE oi.unit_cost = 0;

UPDATE orders
SET payment_status = CASE WHEN status = 'delivered' THEN 'paid' ELSE 'pending' END,
    amount_paid = CASE WHEN status = 'delivered' THEN total ELSE 0 END
WHERE payment_status = 'pending' AND amount_paid = 0;

INSERT INTO payments (order_id, method, status, amount, reference, paid_at)
SELECT id, payment_method, payment_status, amount_paid, payment_reference,
       CASE WHEN payment_status = 'paid' THEN updated_at ELSE NULL END
FROM orders
ON DUPLICATE KEY UPDATE method = VALUES(method), status = VALUES(status), amount = VALUES(amount), reference = VALUES(reference), paid_at = VALUES(paid_at);
