// Randevular: listeleme (tarih/durum filtreli), ekleme, düzenleme, durum değiştirme, silme.
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, isDate, isTime, httpError, dateRange } = require('../utils');
const { APPOINTMENT_STATUSES } = require('../constants');

const SELECT = `
  SELECT ap.*, a.name AS animal_name, a.species, o.id AS owner_id, o.full_name AS owner_name,
         o.phone AS owner_phone, v.full_name AS vet_name
  FROM appointments ap
  JOIN animals a ON a.id = ap.animal_id
  JOIN owners o ON o.id = a.owner_id
  LEFT JOIN veterinarians v ON v.id = ap.veterinarian_id`;

function parse(b = {}) {
  const ap = {
    animal_id: toId(b.animal_id),
    veterinarian_id: toId(b.veterinarian_id),
    date: clean(b.date),
    time: clean(b.time),
    reason: clean(b.reason),
    status: clean(b.status) || 'Bekliyor',
    notes: clean(b.notes),
  };
  check(ap.animal_id, 'Hayvan seçilmelidir.');
  check(db.prepare('SELECT id FROM animals WHERE id = ?').get(ap.animal_id), 'Seçilen hayvan bulunamadı.');
  if (ap.veterinarian_id) {
    check(db.prepare('SELECT id FROM veterinarians WHERE id = ?').get(ap.veterinarian_id), 'Seçilen veteriner bulunamadı.');
  }
  check(ap.date && isDate(ap.date), 'Geçerli bir randevu tarihi girin.');
  check(ap.time && isTime(ap.time), 'Geçerli bir randevu saati girin (SS:DD).');
  check(ap.reason, 'Randevu nedeni zorunludur.');
  check(APPOINTMENT_STATUSES.includes(ap.status), 'Geçersiz randevu durumu.');
  return ap;
}

/** Aynı veterinerin aynı tarih ve saatte başka aktif randevusu var mı? */
function checkConflict(ap, id = 0) {
  if (!ap.veterinarian_id || ap.status === 'İptal edildi') return;
  const conflict = db.prepare(`SELECT id FROM appointments
    WHERE veterinarian_id = ? AND date = ? AND time = ? AND status != 'İptal edildi' AND id != ?`)
    .get(ap.veterinarian_id, ap.date, ap.time, id);
  if (conflict) throw httpError(409, 'Seçilen veterinerin bu tarih ve saatte başka bir randevusu var.');
}

router.get('/', (req, res) => {
  const { start, end } = dateRange(req.query);
  const where = [];
  const params = [];
  if (start) { where.push('ap.date >= ?'); params.push(start); }
  if (end) { where.push('ap.date <= ?'); params.push(end); }
  const status = clean(req.query.status);
  if (status) { where.push('ap.status = ?'); params.push(status); }
  const vetId = toId(req.query.veterinarian_id);
  if (vetId) { where.push('ap.veterinarian_id = ?'); params.push(vetId); }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ap.date DESC, ap.time DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`${SELECT} WHERE ap.id = ?`).get(toId(req.params.id));
  if (!row) throw httpError(404, 'Randevu bulunamadı.');
  res.json(row);
});

router.post('/', (req, res) => {
  const ap = parse(req.body);
  checkConflict(ap);
  const r = db.prepare(`INSERT INTO appointments (animal_id, veterinarian_id, date, time, reason, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(ap.animal_id, ap.veterinarian_id, ap.date, ap.time, ap.reason, ap.status, ap.notes);
  res.status(201).json(db.prepare(`${SELECT} WHERE ap.id = ?`).get(r.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('appointments', id, 'Randevu');
  const ap = parse(req.body);
  checkConflict(ap, id);
  db.prepare(`UPDATE appointments SET animal_id = ?, veterinarian_id = ?, date = ?, time = ?, reason = ?,
    status = ?, notes = ? WHERE id = ?`)
    .run(ap.animal_id, ap.veterinarian_id, ap.date, ap.time, ap.reason, ap.status, ap.notes, id);
  res.json(db.prepare(`${SELECT} WHERE ap.id = ?`).get(id));
});

router.patch('/:id/status', (req, res) => {
  const id = toId(req.params.id);
  const current = getOr404('appointments', id, 'Randevu');
  const status = clean(req.body?.status);
  check(APPOINTMENT_STATUSES.includes(status), 'Geçersiz randevu durumu.');
  checkConflict({ ...current, status }, id);
  db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
  res.json(db.prepare(`${SELECT} WHERE ap.id = ?`).get(id));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('appointments', id, 'Randevu');
  db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
  res.json({ message: 'Randevu silindi.' });
});

module.exports = router;
