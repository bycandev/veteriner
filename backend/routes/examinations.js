// Muayene ve tedavi kayıtları.
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, isDate, today, httpError, dateRange } = require('../utils');

const SELECT = `
  SELECT e.*, a.name AS animal_name, a.species, o.id AS owner_id, o.full_name AS owner_name,
         v.full_name AS vet_name
  FROM examinations e
  JOIN animals a ON a.id = e.animal_id
  JOIN owners o ON o.id = a.owner_id
  LEFT JOIN veterinarians v ON v.id = e.veterinarian_id`;

const FIELDS = ['animal_id', 'veterinarian_id', 'exam_date', 'complaint', 'diagnosis', 'treatment', 'medication', 'notes'];

function parse(b = {}) {
  const e = {
    animal_id: toId(b.animal_id),
    veterinarian_id: toId(b.veterinarian_id),
    exam_date: clean(b.exam_date) || today(),
    complaint: clean(b.complaint),
    diagnosis: clean(b.diagnosis),
    treatment: clean(b.treatment),
    medication: clean(b.medication),
    notes: clean(b.notes),
  };
  check(e.animal_id, 'Hayvan seçilmelidir.');
  check(db.prepare('SELECT id FROM animals WHERE id = ?').get(e.animal_id), 'Seçilen hayvan bulunamadı.');
  if (e.veterinarian_id) {
    check(db.prepare('SELECT id FROM veterinarians WHERE id = ?').get(e.veterinarian_id), 'Seçilen veteriner bulunamadı.');
  }
  check(isDate(e.exam_date), 'Geçerli bir muayene tarihi girin.');
  check(e.exam_date <= today(), 'Muayene tarihi bugünden ileri olamaz.');
  check(e.complaint, 'Şikâyet alanı zorunludur.');
  return e;
}

router.get('/', (req, res) => {
  const { start, end } = dateRange(req.query);
  const where = [];
  const params = [];
  if (start) { where.push('e.exam_date >= ?'); params.push(start); }
  if (end) { where.push('e.exam_date <= ?'); params.push(end); }
  const animalId = toId(req.query.animal_id);
  if (animalId) { where.push('e.animal_id = ?'); params.push(animalId); }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.exam_date DESC, e.id DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`${SELECT} WHERE e.id = ?`).get(toId(req.params.id));
  if (!row) throw httpError(404, 'Muayene kaydı bulunamadı.');
  res.json(row);
});

router.post('/', (req, res) => {
  const e = parse(req.body);
  const r = db.prepare(`INSERT INTO examinations (${FIELDS.join(', ')}) VALUES (${FIELDS.map(() => '?').join(', ')})`)
    .run(...FIELDS.map((f) => e[f]));
  res.status(201).json(db.prepare(`${SELECT} WHERE e.id = ?`).get(r.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('examinations', id, 'Muayene kaydı');
  const e = parse(req.body);
  db.prepare(`UPDATE examinations SET ${FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`)
    .run(...FIELDS.map((f) => e[f]), id);
  res.json(db.prepare(`${SELECT} WHERE e.id = ?`).get(id));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('examinations', id, 'Muayene kaydı');
  db.prepare('DELETE FROM examinations WHERE id = ?').run(id);
  res.json({ message: 'Muayene kaydı silindi.' });
});

module.exports = router;
