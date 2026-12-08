// Veteriner hekimler: listeleme, ekleme, düzenleme, silme.
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, today, EMAIL_RE, PHONE_RE } = require('../utils');

function parse(b = {}) {
  const v = {
    full_name: clean(b.full_name),
    specialty: clean(b.specialty),
    phone: clean(b.phone),
    email: clean(b.email),
  };
  check(v.full_name && v.full_name.length >= 3, 'Ad soyad en az 3 karakter olmalıdır.');
  check(!v.phone || PHONE_RE.test(v.phone), 'Geçerli bir telefon numarası girin.');
  check(!v.email || EMAIL_RE.test(v.email), 'Geçerli bir e-posta adresi girin.');
  return v;
}

router.get('/', (req, res) => {
  const t = today();
  res.json(db.prepare(`
    SELECT v.*,
      (SELECT COUNT(*) FROM appointments ap WHERE ap.veterinarian_id = v.id
         AND ap.date = ? AND ap.status != 'İptal edildi') AS today_appointments,
      (SELECT COUNT(*) FROM examinations e WHERE e.veterinarian_id = v.id) AS exam_count
    FROM veterinarians v ORDER BY v.full_name`).all(t));
});

router.post('/', (req, res) => {
  const v = parse(req.body);
  const r = db.prepare('INSERT INTO veterinarians (full_name, specialty, phone, email) VALUES (?, ?, ?, ?)')
    .run(v.full_name, v.specialty, v.phone, v.email);
  res.status(201).json(getOr404('veterinarians', Number(r.lastInsertRowid), 'Veteriner'));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('veterinarians', id, 'Veteriner');
  const v = parse(req.body);
  db.prepare('UPDATE veterinarians SET full_name = ?, specialty = ?, phone = ?, email = ? WHERE id = ?')
    .run(v.full_name, v.specialty, v.phone, v.email, id);
  res.json(getOr404('veterinarians', id, 'Veteriner'));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('veterinarians', id, 'Veteriner');
  // Bu veterinere bağlı randevu/muayene kayıtları korunur, veteriner alanı boşaltılır.
  db.prepare('DELETE FROM veterinarians WHERE id = ?').run(id);
  res.json({ message: 'Veteriner silindi.' });
});

module.exports = router;
