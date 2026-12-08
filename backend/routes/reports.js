// Raporlar: tarih aralığına göre hayvan, randevu, aşı, muayene ve gelir raporları.
const router = require('express').Router();
const { db } = require('../db');
const { today, httpError, dateRange, withDueState } = require('../utils');

const groupCount = (rows, key) => {
  const map = {};
  rows.forEach((r) => { const k = r[key] || 'Belirtilmemiş'; map[k] = (map[k] || 0) + 1; });
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
};

const groupSum = (rows, key) => {
  const map = {};
  rows.forEach((r) => { const k = r[key] || 'Belirtilmemiş'; map[k] = (map[k] || 0) + r.amount; });
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value, format: 'money' }));
};

const REPORTS = {
  animals(start, end) {
    const rows = db.prepare(`
      SELECT a.*, o.full_name AS owner_name, o.phone AS owner_phone
      FROM animals a JOIN owners o ON o.id = a.owner_id
      WHERE a.registered_at BETWEEN ? AND ? ORDER BY a.registered_at DESC, a.id DESC`).all(start, end);
    return {
      title: 'Hayvan Kayıt Raporu',
      rows,
      summary: [
        { label: 'Yeni kayıt sayısı', value: rows.length },
        { label: 'Toplam kayıtlı hayvan', value: db.prepare('SELECT COUNT(*) AS c FROM animals').get().c },
        { label: 'Farklı tür sayısı', value: new Set(rows.map((r) => r.species)).size },
      ],
      breakdowns: [
        { title: 'Türe göre', items: groupCount(rows, 'species') },
        { title: 'Cinsiyete göre', items: groupCount(rows, 'gender') },
      ],
    };
  },

  appointments(start, end) {
    const rows = db.prepare(`
      SELECT ap.*, a.name AS animal_name, o.full_name AS owner_name, v.full_name AS vet_name
      FROM appointments ap JOIN animals a ON a.id = ap.animal_id JOIN owners o ON o.id = a.owner_id
      LEFT JOIN veterinarians v ON v.id = ap.veterinarian_id
      WHERE ap.date BETWEEN ? AND ? ORDER BY ap.date DESC, ap.time DESC`).all(start, end);
    const by = (s) => rows.filter((r) => r.status === s).length;
    return {
      title: 'Randevu Raporu',
      rows,
      summary: [
        { label: 'Toplam randevu', value: rows.length },
        { label: 'Tamamlanan', value: by('Tamamlandı') },
        { label: 'Bekleyen / Onaylı', value: by('Bekliyor') + by('Onaylandı') },
        { label: 'İptal edilen', value: by('İptal edildi') },
      ],
      breakdowns: [
        { title: 'Duruma göre', items: groupCount(rows, 'status') },
        { title: 'Veterinere göre', items: groupCount(rows, 'vet_name') },
      ],
    };
  },

  vaccinations(start, end) {
    const t = today();
    const rows = db.prepare(`
      SELECT va.*, a.name AS animal_name, o.full_name AS owner_name, o.phone AS owner_phone
      FROM vaccinations va JOIN animals a ON a.id = va.animal_id JOIN owners o ON o.id = a.owner_id
      WHERE va.applied_date BETWEEN ? AND ? OR (va.next_date BETWEEN ? AND ?)
      ORDER BY va.applied_date DESC`).all(start, end, start, end).map((v) => withDueState(v, t));
    return {
      title: 'Aşı Takip Raporu',
      rows,
      summary: [
        { label: 'Bu aralıkta uygulanan', value: rows.filter((r) => r.applied_date >= start && r.applied_date <= end).length },
        { label: 'Bu aralıkta zamanı gelen', value: rows.filter((r) => r.next_date && r.next_date >= start && r.next_date <= end).length },
        { label: 'Gecikmiş (takipte)', value: rows.filter((r) => r.due_state === 'overdue').length },
        { label: 'Yaklaşan (30 gün)', value: rows.filter((r) => r.due_state === 'upcoming').length },
      ],
      breakdowns: [
        { title: 'Aşı türüne göre', items: groupCount(rows, 'vaccine_name') },
        { title: 'Duruma göre', items: groupCount(rows, 'status') },
      ],
    };
  },

  examinations(start, end) {
    const rows = db.prepare(`
      SELECT e.*, a.name AS animal_name, a.species, o.full_name AS owner_name, v.full_name AS vet_name
      FROM examinations e JOIN animals a ON a.id = e.animal_id JOIN owners o ON o.id = a.owner_id
      LEFT JOIN veterinarians v ON v.id = e.veterinarian_id
      WHERE e.exam_date BETWEEN ? AND ? ORDER BY e.exam_date DESC, e.id DESC`).all(start, end);
    return {
      title: 'Muayene Raporu',
      rows,
      summary: [
        { label: 'Toplam muayene', value: rows.length },
        { label: 'Muayene edilen hayvan', value: new Set(rows.map((r) => r.animal_id)).size },
        { label: 'İlaç yazılan muayene', value: rows.filter((r) => r.medication).length },
      ],
      breakdowns: [
        { title: 'Veterinere göre', items: groupCount(rows, 'vet_name') },
        { title: 'Türe göre', items: groupCount(rows, 'species') },
        { title: 'Teşhise göre', items: groupCount(rows, 'diagnosis').slice(0, 8) },
      ],
    };
  },

  income(start, end) {
    const rows = db.prepare(`
      SELECT p.*, o.full_name AS owner_name, a.name AS animal_name
      FROM payments p JOIN owners o ON o.id = p.owner_id LEFT JOIN animals a ON a.id = p.animal_id
      WHERE p.payment_date BETWEEN ? AND ? ORDER BY p.payment_date DESC, p.id DESC`).all(start, end);
    const paid = rows.filter((r) => r.status === 'Ödendi');
    const sum = (list) => Math.round(list.reduce((s, r) => s + r.amount, 0) * 100) / 100;
    const days = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1);
    return {
      title: 'Gelir Raporu',
      rows,
      summary: [
        { label: 'Tahsil edilen gelir', value: sum(paid), format: 'money' },
        { label: 'Bekleyen ödemeler', value: sum(rows.filter((r) => r.status === 'Bekliyor')), format: 'money' },
        { label: 'İşlem sayısı', value: paid.length },
        { label: 'Günlük ortalama', value: Math.round((sum(paid) / days) * 100) / 100, format: 'money' },
      ],
      breakdowns: [
        { title: 'İşlem türüne göre', items: groupSum(paid, 'transaction_type') },
        { title: 'Ödeme yöntemine göre', items: groupSum(paid, 'payment_method') },
      ],
    };
  },
};

router.get('/:type', (req, res) => {
  const build = REPORTS[req.params.type];
  if (!build) throw httpError(404, 'Böyle bir rapor türü yok.');
  const t = today();
  const range = dateRange(req.query);
  const start = range.start || `${t.slice(0, 8)}01`;
  const end = range.end || t;
  if (start > end) throw httpError(400, 'Başlangıç tarihi bitiş tarihinden sonra olamaz.');
  res.json({ type: req.params.type, start, end, ...build(start, end) });
});

module.exports = router;
