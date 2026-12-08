// Ödemeler ve gelir özetleri (günlük / haftalık / aylık).
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, isDate, today, addDays, weekStart, httpError, dateRange } = require('../utils');
const { PAYMENT_METHODS, PAYMENT_STATUSES, MONTHS_TR } = require('../constants');

const SELECT = `
  SELECT p.*, o.full_name AS owner_name, a.name AS animal_name
  FROM payments p
  JOIN owners o ON o.id = p.owner_id
  LEFT JOIN animals a ON a.id = p.animal_id`;

const FIELDS = ['owner_id', 'animal_id', 'transaction_type', 'amount', 'payment_date', 'payment_method', 'status', 'notes'];

function parse(b = {}) {
  const p = {
    owner_id: toId(b.owner_id),
    animal_id: toId(b.animal_id),
    transaction_type: clean(b.transaction_type),
    amount: Number(String(b.amount ?? '').replace(',', '.')),
    payment_date: clean(b.payment_date) || today(),
    payment_method: clean(b.payment_method) || 'Nakit',
    status: clean(b.status) || 'Ödendi',
    notes: clean(b.notes),
  };
  check(p.owner_id, 'Hayvan sahibi seçilmelidir.');
  check(db.prepare('SELECT id FROM owners WHERE id = ?').get(p.owner_id), 'Seçilen hayvan sahibi bulunamadı.');
  if (p.animal_id) {
    const animal = db.prepare('SELECT owner_id FROM animals WHERE id = ?').get(p.animal_id);
    check(animal, 'Seçilen hayvan bulunamadı.');
    check(animal.owner_id === p.owner_id, 'Seçilen hayvan bu sahibe ait değil.');
  }
  check(p.transaction_type, 'İşlem türü zorunludur.');
  check(Number.isFinite(p.amount) && p.amount > 0, 'Tutar 0\'dan büyük bir sayı olmalıdır.');
  check(p.amount <= 10000000, 'Tutar çok yüksek.');
  p.amount = Math.round(p.amount * 100) / 100;
  check(isDate(p.payment_date), 'Geçerli bir ödeme tarihi girin.');
  check(PAYMENT_METHODS.includes(p.payment_method), 'Geçersiz ödeme yöntemi.');
  check(PAYMENT_STATUSES.includes(p.status), 'Geçersiz ödeme durumu.');
  return p;
}

const sumPaid = (start, end) => db.prepare(`
  SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM payments
  WHERE status = 'Ödendi' AND payment_date BETWEEN ? AND ?`).get(start, end);

/** Gelir özeti: bugün, bu hafta, bu ay + grafik serileri. */
router.get('/summary', (req, res) => {
  const t = today();
  const ws = weekStart(t);
  const ms = `${t.slice(0, 8)}01`;

  // Son 30 gün (günlük)
  const d30 = addDays(t, -29);
  const dayMap = Object.fromEntries(db.prepare(`
    SELECT payment_date AS d, SUM(amount) AS total FROM payments
    WHERE status = 'Ödendi' AND payment_date BETWEEN ? AND ? GROUP BY payment_date`)
    .all(d30, t).map((r) => [r.d, r.total]));
  const daily_series = Array.from({ length: 30 }, (_, i) => {
    const d = addDays(d30, i);
    return { date: d, label: `${d.slice(8, 10)}.${d.slice(5, 7)}`, total: dayMap[d] || 0 };
  });

  // Son 8 hafta (haftalık)
  const weekly_series = Array.from({ length: 8 }, (_, i) => {
    const s = addDays(ws, -7 * (7 - i));
    const e = addDays(s, 6) > t ? t : addDays(s, 6);
    return { start: s, label: `${s.slice(8, 10)}.${s.slice(5, 7)}`, total: sumPaid(s, e).total };
  });

  // Son 12 ay (aylık)
  let [y, m] = t.split('-').map(Number);
  const months = [];
  for (let i = 11; i >= 0; i--) {
    let mm = m - i;
    let yy = y;
    while (mm <= 0) { mm += 12; yy -= 1; }
    months.push(`${yy}-${String(mm).padStart(2, '0')}`);
  }
  const monthMap = Object.fromEntries(db.prepare(`
    SELECT substr(payment_date, 1, 7) AS ym, SUM(amount) AS total FROM payments
    WHERE status = 'Ödendi' AND payment_date >= ? GROUP BY ym`)
    .all(`${months[0]}-01`).map((r) => [r.ym, r.total]));
  const monthly_series = months.map((ym) => ({
    month: ym,
    label: `${MONTHS_TR[Number(ym.slice(5)) - 1]} ${ym.slice(2, 4)}`,
    total: monthMap[ym] || 0,
  }));

  const pending = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
    FROM payments WHERE status = 'Bekliyor'`).get();

  res.json({
    today: { ...sumPaid(t, t), date: t },
    week: { ...sumPaid(ws, t), start: ws },
    month: { ...sumPaid(ms, t), start: ms },
    pending,
    daily_series,
    weekly_series,
    monthly_series,
  });
});

router.get('/', (req, res) => {
  const { start, end } = dateRange(req.query);
  const where = [];
  const params = [];
  if (start) { where.push('p.payment_date >= ?'); params.push(start); }
  if (end) { where.push('p.payment_date <= ?'); params.push(end); }
  const status = clean(req.query.status);
  if (status) { where.push('p.status = ?'); params.push(status); }
  const ownerId = toId(req.query.owner_id);
  if (ownerId) { where.push('p.owner_id = ?'); params.push(ownerId); }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.payment_date DESC, p.id DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`${SELECT} WHERE p.id = ?`).get(toId(req.params.id));
  if (!row) throw httpError(404, 'Ödeme kaydı bulunamadı.');
  res.json(row);
});

router.post('/', (req, res) => {
  const p = parse(req.body);
  const r = db.prepare(`INSERT INTO payments (${FIELDS.join(', ')}) VALUES (${FIELDS.map(() => '?').join(', ')})`)
    .run(...FIELDS.map((f) => p[f]));
  res.status(201).json(db.prepare(`${SELECT} WHERE p.id = ?`).get(r.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('payments', id, 'Ödeme kaydı');
  const p = parse(req.body);
  db.prepare(`UPDATE payments SET ${FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`)
    .run(...FIELDS.map((f) => p[f]), id);
  res.json(db.prepare(`${SELECT} WHERE p.id = ?`).get(id));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('payments', id, 'Ödeme kaydı');
  db.prepare('DELETE FROM payments WHERE id = ?').run(id);
  res.json({ message: 'Ödeme kaydı silindi.' });
});

module.exports = router;
