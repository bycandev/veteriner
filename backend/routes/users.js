// Sistem kullanıcıları yönetimi (sadece yönetici).
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db, getOr404 } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { check, clean, toId, httpError } = require('../utils');
const { ROLES } = require('../constants');

router.use(requireAdmin);

const COLS = 'id, username, full_name, role, created_at';

router.get('/', (req, res) => {
  res.json(db.prepare(`SELECT ${COLS} FROM users ORDER BY id`).all());
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const u = {
    username: clean(b.username)?.toLowerCase(),
    full_name: clean(b.full_name),
    password: b.password ? String(b.password) : '',
    role: clean(b.role) || 'personel',
  };
  check(u.full_name && u.full_name.length >= 3, 'Ad soyad en az 3 karakter olmalıdır.');
  check(u.username && /^[a-z0-9._]{3,30}$/.test(u.username),
    'Kullanıcı adı 3-30 karakter olmalı; sadece küçük harf, rakam, nokta ve alt çizgi içerebilir.');
  check(u.password.length >= 6, 'Şifre en az 6 karakter olmalıdır.');
  check(ROLES.includes(u.role), 'Geçersiz kullanıcı rolü.');
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(u.username);
  if (exists) throw httpError(409, 'Bu kullanıcı adı zaten kullanılıyor.');

  const r = db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
    .run(u.username, bcrypt.hashSync(u.password, 10), u.full_name, u.role);
  res.status(201).json(db.prepare(`SELECT ${COLS} FROM users WHERE id = ?`).get(r.lastInsertRowid));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  const user = getOr404('users', id, 'Kullanıcı');
  if (user.id === req.user.id) throw httpError(400, 'Kendi hesabınızı silemezsiniz.');
  if (user.role === 'admin') {
    const admins = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c;
    if (admins <= 1) throw httpError(400, 'Sistemde en az bir yönetici kalmalıdır.');
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ message: 'Kullanıcı silindi.' });
});

module.exports = router;
