// Aşı takibi: yaklaşan ve gecikmiş aşılar ayrı ayrı listelenebilir.
const router = require('express').Router();
const { db, getOr404, transaction } = require('../db');
const { check, clean, toId, isDate, today, addDays, httpError, withDueState, dateRange } = require('../utils');
const { VACCINATION_STATUSES } = require('../constants');

const SELECT = `
  SELECT va.*, a.name AS animal_name, a.species, o.id AS owner_id, o.full_name AS owner_name,
         o.phone AS owner_phone
  FROM vaccinations va
  JOIN animals a ON a.id = va.animal_id
  JOIN owners o ON o.id = a.owner_id`;

const FIELDS = ['animal_id', 'vaccine_name', 'applied_date', 'next_date', 'status', 'description'];

function parse(b = {}) {
  const v = {
    animal_id: toId(b.animal_id),
    vaccine_name: clean(b.vaccine_name),
    applied_date: clean(b.applied_date) || today(),
    next_date: clean(b.next_date),
    status: clean(b.status) || 'Uygulandı',
    description: clean(b.description),
  };
  check(v.animal_id, 'Hayvan seçilmelidir.');
  check(db.prepare('SELECT id FROM animals WHERE id = ?').get(v.animal_id), 'Seçilen hayvan bulunamadı.');
  check(v.vaccine_name, 'Aşı adı zorunludur.');
  check(isDate(v.applied_date), 'Geçerli bir uygulama tarihi girin.');
  check(v.applied_date <= today(), 'Uygulama tarihi bugünden ileri olamaz.');
  if (v.next_date) {
    check(isDate(v.next_date), 'Sonraki aşı tarihi geçersiz.');
    check(v.next_date > v.applied_date, 'Sonraki aşı tarihi, uygulama tarihinden sonra olmalıdır.');
  }
  check(VACCINATION_STATUSES.includes(v.status), 'Geçersiz aşı durumu.');
  return v;
}

/**
 * filter=upcoming  → takibi süren ve sonraki tarihi önümüzdeki N gün içinde olanlar
 * filter=overdue   → takibi süren ve sonraki tarihi geçmiş olanlar
 */
router.get('/', (req, res) => {
  const t = today();
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const filter = clean(req.query.filter);
  const where = [];
  const params = [];
  if (filter === 'upcoming') {
    where.push("va.status = 'Uygulandı' AND va.next_date BETWEEN ? AND ?");
    params.push(t, addDays(t, days));
  } else if (filter === 'overdue') {
    where.push("va.status = 'Uygulandı' AND va.next_date < ?");
    params.push(t);
  }
  const { start, end } = dateRange(req.query);
  if (start) { where.push('va.applied_date >= ?'); params.push(start); }
  if (end) { where.push('va.applied_date <= ?'); params.push(end); }
  const order = filter ? 'va.next_date ASC' : 'va.applied_date DESC, va.id DESC';
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}`;
  res.json(db.prepare(sql).all(...params).map((v) => withDueState(v, t)));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`${SELECT} WHERE va.id = ?`).get(toId(req.params.id));
  if (!row) throw httpError(404, 'Aşı kaydı bulunamadı.');
  res.json(withDueState(row));
});

router.post('/', (req, res) => {
  const v = parse(req.body);
  const newId = transaction(() => {
    // Aynı aşının yeni dozu yapıldıysa, önceki dozun takibi kapatılır (Tamamlandı).
    if (v.status === 'Uygulandı') {
      db.prepare(`UPDATE vaccinations SET status = 'Tamamlandı'
        WHERE animal_id = ? AND vaccine_name = ? AND status = 'Uygulandı' AND applied_date <= ?`)
        .run(v.animal_id, v.vaccine_name, v.applied_date);
    }
    const r = db.prepare(`INSERT INTO vaccinations (${FIELDS.join(', ')}) VALUES (${FIELDS.map(() => '?').join(', ')})`)
      .run(...FIELDS.map((f) => v[f]));
    return r.lastInsertRowid;
  });
  res.status(201).json(withDueState(db.prepare(`${SELECT} WHERE va.id = ?`).get(newId)));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('vaccinations', id, 'Aşı kaydı');
  const v = parse(req.body);
  db.prepare(`UPDATE vaccinations SET ${FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`)
    .run(...FIELDS.map((f) => v[f]), id);
  res.json(withDueState(db.prepare(`${SELECT} WHERE va.id = ?`).get(id)));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('vaccinations', id, 'Aşı kaydı');
  db.prepare('DELETE FROM vaccinations WHERE id = ?').run(id);
  res.json({ message: 'Aşı kaydı silindi.' });
});

module.exports = router;
