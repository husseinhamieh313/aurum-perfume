-- The shop's tables, for TiDB Cloud or any MySQL. `npm run move-data` runs this file for you.
-- Text is compared without regard to capitals, as it was in XAMPP; TiDB would otherwise tell them apart.

CREATE TABLE IF NOT EXISTS users (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  name     VARCHAR(120) NOT NULL,
  email    VARCHAR(180) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role     ENUM('admin','user') DEFAULT 'user',
  joined   DATE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS brands (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  country     VARCHAR(80),
  founded     VARCHAR(10),
  logo        LONGTEXT,
  website     TEXT,
  description TEXT
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  brand_id      INT,
  name          VARCHAR(180) NOT NULL,
  category      ENUM('men','women','unisex') DEFAULT 'men',
  price_tester  DECIMAL(10,2) DEFAULT 0,
  price_50      DECIMAL(10,2) DEFAULT 0,
  price_100     DECIMAL(10,2) DEFAULT 0,
  stock         INT DEFAULT 0,
  description   TEXT,
  notes         TEXT,
  images        LONGTEXT,
  detail_blocks LONGTEXT,
  scent_profile TEXT,
  created       DATE,
  FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id       VARCHAR(20) PRIMARY KEY,
  customer VARCHAR(180),
  email    VARCHAR(180),
  items    LONGTEXT,
  total    DECIMAL(10,2),
  payment  VARCHAR(60),
  status   VARCHAR(30) DEFAULT 'Confirmed',
  address  TEXT,
  created  DATE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  name    VARCHAR(120),
  email   VARCHAR(180),
  subject VARCHAR(255),
  message TEXT,
  is_read TINYINT(1) DEFAULT 0,
  created DATE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  setting_key   VARCHAR(80) PRIMARY KEY,
  setting_value TEXT
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  user_id     INT,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(180),
  rating      TINYINT NOT NULL,
  title       VARCHAR(180),
  body        TEXT,
  is_approved TINYINT(1) DEFAULT 1,
  created     DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product (product_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(180),
  rating      TINYINT NOT NULL,
  title       VARCHAR(180),
  body        TEXT NOT NULL,
  is_approved TINYINT(1) DEFAULT 1,
  created     DATETIME DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
  ('payment_card_enabled', '1'), ('payment_card_soon', '0'),
  ('payment_wish_enabled', '1'), ('payment_wish_soon', '0'),
  ('payment_cod_enabled',  '1'), ('payment_cod_soon',  '0');
