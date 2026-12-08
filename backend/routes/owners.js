// Hayvan sahipleri: listeleme, detay, ekleme, düzenleme, silme.
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, isDate, today, httpError, EMAIL_RE, PHONE_RE } = require('../utils');

function parse(b = {}) {
  const o = {
    full_name: clean(b.full_name),
    phone: clean(b.phone),
    email: clean(b.email),
    address: clean(b.address),
    registered_at: clean(b.registered_at) || today(),
  };
  check(o.full_name && o.full_name.length >= 3, 'Ad soyad en az 3 karakter olmalıdır.');
  check(o.full_name.length <= 100, 'Ad soyad en fazla 100 karakter olabilir.');
  check(o.phone, 'Telefon numarası zorunludur.');
  check(PHONE_RE.test(o.phone), 'Geçerli bir telefon numarası girin (ör. 0532 123 45 67).');
  check(!o.email || EMAIL_RE.test(o.email), 'Geçerli bir e-posta adresi girin.');
  check(isDate(o.registered_at), 'Kayıt tarihi geçersiz.');
  return o;
}

const LIST_SQL = `
  SELECT o.*,
    (SELECT COUNT(*) FROM animals a WHERE a.owner_id = o.id) AS animal_count,
    (SELECT COALESCE(SUM(amount), 0) FROM payments p WHERE p.owner_id = o.id AND p.status = 'Ödendi') AS total_paid
  FROM owners o`;

router.get('/', (req, res) => {
  res.json(db.prepare(`${LIST_SQL} ORDER BY o.id DESC`).all());
});

router.get('/:id', (req, res) => {
  const id = toId(req.params.id);
  const owner = db.prepare(`${LIST_SQL} WHERE o.id = ?`).get(id);
  if (!owner) throw httpError(404, 'Hayvan sahibi bulunamadı.');
  const animals = db.prepare('SELECT * FROM animals WHERE owner_id = ? ORDER BY name').all(id);
  const payments = db.prepare(`
    SELECT p.*, a.name AS animal_name FROM payments p
    LEFT JOIN animals a ON a.id = p.animal_id
    WHERE p.owner_id = ? ORDER BY p.payment_date DESC, p.id DESC`).all(id);
  const pending = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS t FROM payments
    WHERE owner_id = ? AND status = 'Bekliyor'`).get(id).t;
  res.json({ ...owner, total_pending: pending, animals, payments });
});

router.post('/', (req, res) => {
  const o = parse(req.body);
  const r = db.prepare(`INSERT INTO owners (full_name, phone, email, address, registered_at)
    VALUES (?, ?, ?, ?, ?)`).run(o.full_name, o.phone, o.email, o.address, o.registered_at);
  res.status(201).json(getOr404('owners', Number(r.lastInsertRowid), 'Hayvan sahibi'));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('owners', id, 'Hayvan sahibi');
  const o = parse(req.body);
  db.prepare(`UPDATE owners SET full_name = ?, phone = ?, email = ?, address = ?, registered_at = ?
    WHERE id = ?`).run(o.full_name, o.phone, o.email, o.address, o.registered_at, id);
  res.json(getOr404('owners', id, 'Hayvan sahibi'));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('owners', id, 'Hayvan sahibi');
  const animals = db.prepare('SELECT COUNT(*) AS c FROM animals WHERE owner_id = ?').get(id).c;
  if (animals > 0) {
    throw httpError(409, `Bu kişiye kayıtlı ${animals} hayvan var. Önce hayvan kayıtlarını silin.`);
  }
  const payments = db.prepare('SELECT COUNT(*) AS c FROM payments WHERE owner_id = ?').get(id).c;
  if (payments > 0) {
    throw httpError(409, `Bu kişiye ait ${payments} ödeme kaydı var. Önce ödeme kayıtlarını silin.`);
  }
  db.prepare('DELETE FROM owners WHERE id = ?').run(id);
  res.json({ message: 'Hayvan sahibi silindi.' });
});

module.exports = router;
