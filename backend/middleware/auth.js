// Oturum kontrolü: İsteğin "Authorization: Bearer <token>" başlığındaki
// JWT anahtarını doğrular. Geçerliyse kullanıcı bilgisi req.user içine yazılır.
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { db } = require('../db');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Oturum bulunamadı. Lütfen giriş yapın.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    // Kullanıcı silinmişse oturumu geçersiz say
    const user = db.prepare('SELECT id, username, full_name, role FROM users WHERE id = ?').get(payload.id);
    if (!user) {
      return res.status(401).json({ message: 'Kullanıcı hesabı bulunamadı. Lütfen tekrar giriş yapın.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Bu işlem için yönetici yetkisi gerekir.' });
  }
  next();
}

module.exports = { auth, requireAdmin };
