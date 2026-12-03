USE mie_djoeara;
-- Jalankan satu kali pada database lama sebelum menjalankan versi aplikasi ini.
ALTER TABLE transactions ADD COLUMN cashier_name VARCHAR(80) NULL AFTER user_id;
ALTER TABLE transaction_items ADD COLUMN note VARCHAR(255) NULL AFTER subtotal;
