// Catch-all function so /api/auth/login, /api/products, dst. tetap
// diteruskan ke Express dengan path aslinya (bukan ditulis ulang).
module.exports = require('../backend/server');
