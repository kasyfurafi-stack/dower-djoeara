USE mie_djoeara;
-- Jalankan sekali pada database mie_djoeara yang sudah pernah dibuat.
ALTER TABLE products ADD COLUMN image_url VARCHAR(1000) NULL AFTER is_available;
ALTER TABLE products ADD COLUMN stock INT NOT NULL DEFAULT 0 AFTER image_url;
