-- Akun default untuk Sistem Kasir Mie Djoeara (password sudah di-hash bcrypt).
-- Password default:
--   admin : hanyaowner12
--   kasir : kasirdjoeara34
-- SEGERA ganti password setelah login pertama (atau buat akun baru & nonaktifkan ini).

INSERT INTO users(username,name,password_hash,role,is_active) VALUES
('owner mie djoeara','Pemilik Mie Djoeara','$2a$10$IquWOYrcu1JPfVWzcwAzKebQsoVCRLxmFf6MXZO/1huwYKazma/Si','admin',1),
('kasir mie djoeara','Kasir Mie Djoeara','$2a$10$dlI4F3TTJQGAtxPrRPNzF.nPVGB7hmVzDhLHXw.nq/zJg5V12QCSm','kasir',1)
ON DUPLICATE KEY UPDATE
  name=VALUES(name),
  password_hash=VALUES(password_hash),
  role=VALUES(role),
  is_active=1;
