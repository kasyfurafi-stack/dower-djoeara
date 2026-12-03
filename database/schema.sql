CREATE DATABASE IF NOT EXISTS mie_djoeara_baru CHARACTER SET utf8mb4;
USE mie_djoeara_baru;
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(50) UNIQUE NOT NULL, name VARCHAR(100) NOT NULL,
 password_hash VARCHAR(100) NOT NULL, role ENUM('admin','kasir') NOT NULL, is_active TINYINT(1) DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE categories(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) UNIQUE NOT NULL);
CREATE TABLE products(id INT AUTO_INCREMENT PRIMARY KEY, category_id INT NOT NULL, name VARCHAR(120) NOT NULL, description TEXT,
 price DECIMAL(12,2) NOT NULL CHECK(price>=0), is_available TINYINT(1) DEFAULT 1, image_url VARCHAR(1000) NULL, stock INT NOT NULL DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(category_id) REFERENCES categories(id));
CREATE TABLE transactions(id INT AUTO_INCREMENT PRIMARY KEY, invoice_no VARCHAR(30) UNIQUE, idempotency_key VARCHAR(64) UNIQUE NOT NULL,
 user_id INT NOT NULL, cashier_name VARCHAR(80) NULL, total DECIMAL(12,2) NOT NULL, payment_method ENUM('tunai','qris') NOT NULL,
 paid_amount DECIMAL(12,2) NOT NULL, change_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
 status ENUM('lunas','batal') NOT NULL DEFAULT 'lunas', void_reason VARCHAR(255), voided_by INT, voided_at DATETIME,
 created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(voided_by) REFERENCES users(id));
CREATE TABLE transaction_items(id INT AUTO_INCREMENT PRIMARY KEY, transaction_id INT NOT NULL, product_id INT NOT NULL,
 product_name VARCHAR(120) NOT NULL, unit_price DECIMAL(12,2) NOT NULL, qty INT NOT NULL CHECK(qty>0), subtotal DECIMAL(12,2) NOT NULL, note VARCHAR(255) NULL,
 FOREIGN KEY(transaction_id) REFERENCES transactions(id), FOREIGN KEY(product_id) REFERENCES products(id));
-- Kategori contoh (menu & harga diisi admin lewat aplikasi)
INSERT INTO categories(name) VALUES('Makanan'),('Minuman');
