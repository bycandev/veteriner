// Ana sayfa (yönetim paneli) istatistikleri - tamamı veritabanındaki gerçek verilerden hesaplanır.
const router = require('express').Router();
const { db } = require('../db');
const { today, addDays, withDueState } = require('../utils');

const count = (sql, ...params) => db.prepare(sql).get(...params).c;

router.get('/', (req, res) => {
  const t = today();
  const in30 = addDays(t, 30);
  const monthStart = `${t.slice(0, 8)}01`;

  const stats = {
    total_animals: count('SELECT COUNT(*) AS c FROM animals'),
    total_owners: count('SELECT COUNT(*) AS c FROM owners'),
    total_veterinarians: count('SELECT COUNT(*) AS c FROM veterinarians'),
    today_appointments: count("SELECT COUNT(*) AS c FROM appointments WHERE date = ? AND status != 'İptal edildi'", t),
    pending_appointments: count("SELECT COUNT(*) AS c FROM appointments WHERE date >= ? AND status = 'Bekliyor'", t),
    upcoming_vaccinations: count("SELECT COUNT(*) AS c FROM vaccinations WHERE status = 'Uygulandı' AND next_date BETWEEN ? AND ?", t, in30),
    overdue_vaccinations: count("SELECT COUNT(*) AS c FROM vaccinations WHERE status = 'Uygulandı' AND next_date < ?", t),
    completed_examinations: count('SELECT COUNT(*) AS c FROM examinations'),
    month_examinations: count('SELECT COUNT(*) AS c FROM examinations WHERE exam_date >= ?', monthStart),
    completed_appointments: count("SELECT COUNT(*) AS c FROM appointments WHERE status = 'Tamamlandı'"),
    daily_income: db.prepare("SELECT COALESCE(SUM(amount), 0) AS c FROM payments WHERE status = 'Ödendi' AND payment_date = ?").get(t).c,
    monthly_income: db.prepare("SELECT COALESCE(SUM(amount), 0) AS c FROM payments WHERE status = 'Ödendi' AND payment_date BETWEEN ? AND ?").get(monthStart, t).c,
  };

  const recent_animals = db.prepare(`
    SELECT a.id, a.name, a.species, a.breed, a.gender, a.registered_at, o.full_name AS owner_name
    FROM animals a JOIN owners o ON o.id = a.owner_id
    ORDER BY a.registered_at DESC, a.id DESC LIMIT 5`).all();

  const apptSelect = `
    SELECT ap.id, ap.date, ap.time, ap.reason, ap.status, a.id AS animal_id, a.name AS animal_name,
           a.species, o.full_name AS owner_name, v.full_name AS vet_name
    FROM appointments ap
    JOIN animals a ON a.id = ap.animal_id
    JOIN owners o ON o.id = a.owner_id
    LEFT JOIN veterinarians v ON v.id = ap.veterinarian_id`;

  const today_appointment_list = db.prepare(`${apptSelect}
    WHERE ap.date = ? AND ap.status != 'İptal edildi' ORDER BY ap.time`).all(t);

  const upcoming_appointments = db.prepare(`${apptSelect}
    WHERE ap.date > ? AND ap.status IN ('Bekliyor', 'Onaylandı')
    ORDER BY ap.date, ap.time LIMIT 6`).all(t);

  const upcoming_vaccination_list = db.prepare(`
    SELECT va.*, a.name AS animal_name, o.full_name AS owner_name, o.phone AS owner_phone
    FROM vaccinations va JOIN animals a ON a.id = va.animal_id JOIN owners o ON o.id = a.owner_id
    WHERE va.status = 'Uygulandı' AND va.next_date <= ?
    ORDER BY va.next_date LIMIT 6`).all(in30).map((v) => withDueState(v, t));

  // Son 7 günün geliri (grafik)
  const start7 = addDays(t, -6);
  const incomeMap = Object.fromEntries(db.prepare(`
    SELECT payment_date AS d, SUM(amount) AS total FROM payments
    WHERE status = 'Ödendi' AND payment_date BETWEEN ? AND ? GROUP BY payment_date`)
    .all(start7, t).map((r) => [r.d, r.total]));
  const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const income_last7 = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start7, i);
    const [y, m, dd] = d.split('-').map(Number);
    return { date: d, label: `${DAYS[new Date(y, m - 1, dd).getDay()]} ${String(dd).padStart(2, '0')}`, total: incomeMap[d] || 0 };
  });

  const species_distribution = db.prepare(`
    SELECT species, COUNT(*) AS count FROM animals GROUP BY species ORDER BY count DESC`).all();

  const appointment_status = db.prepare(`
    SELECT status, COUNT(*) AS count FROM appointments GROUP BY status`).all();

  res.json({
    date: t,
    stats,
    recent_animals,
    today_appointment_list,
    upcoming_appointments,
    upcoming_vaccination_list,
    income_last7,
    species_distribution,
    appointment_status,
  });
});

module.exports = router;
