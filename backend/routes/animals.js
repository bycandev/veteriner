// Hayvan kayıtları: listeleme, detay (tüm geçmişiyle), ekleme, düzenleme, silme.
const router = require('express').Router();
const { db, getOr404 } = require('../db');
const { check, clean, toId, isDate, today, httpError, withDueState } = require('../utils');
const { GENDERS } = require('../constants');

const SELECT = `
  SELECT a.*, o.full_name AS owner_name, o.phone AS owner_phone
  FROM animals a JOIN owners o ON o.id = a.owner_id`;

function parse(b = {}, id = null) {
  const a = {
    owner_id: toId(b.owner_id),
    name: clean(b.name),
    species: clean(b.species),
    breed: clean(b.breed),
    gender: clean(b.gender) || 'Bilinmiyor',
    birth_date: clean(b.birth_date),
    color: clean(b.color),
    microchip_no: clean(b.microchip_no),
    notes: clean(b.notes),
    registered_at: clean(b.registered_at) || today(),
  };
  check(a.name, 'Hayvan adı zorunludur.');
  check(a.name.length <= 50, 'Hayvan adı en fazla 50 karakter olabilir.');
  check(a.species, 'Hayvan türü zorunludur.');
  check(GENDERS.includes(a.gender), 'Geçersiz cinsiyet değeri.');
  check(a.owner_id, 'Hayvan sahibi seçilmelidir.');
  check(db.prepare('SELECT id FROM owners WHERE id = ?').get(a.owner_id), 'Seçilen hayvan sahibi bulunamadı.');
  if (a.birth_date) {
    check(isDate(a.birth_date), 'Doğum tarihi geçersiz.');
    check(a.birth_date <= today(), 'Doğum tarihi bugünden ileri bir tarih olamaz.');
  }
  check(isDate(a.registered_at), 'Kayıt tarihi geçersiz.');
  if (a.microchip_no) {
    check(/^[0-9A-Za-z]{9,20}$/.test(a.microchip_no), 'Mikroçip numarası 9-20 karakterlik harf/rakamdan oluşmalıdır.');
    const dup = db.prepare('SELECT id FROM animals WHERE microchip_no = ? AND id != ?').get(a.microchip_no, id || 0);
    if (dup) throw httpError(409, 'Bu mikroçip numarası başka bir hayvana kayıtlı.');
  }
  return a;
}

const FIELDS = ['owner_id', 'name', 'species', 'breed', 'gender', 'birth_date', 'color', 'microchip_no', 'notes', 'registered_at'];

router.get('/', (req, res) => {
  const ownerId = toId(req.query.owner_id);
  const rows = ownerId
    ? db.prepare(`${SELECT} WHERE a.owner_id = ? ORDER BY a.id DESC`).all(ownerId)
    : db.prepare(`${SELECT} ORDER BY a.id DESC`).all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const id = toId(req.params.id);
  const animal = db.prepare(`${SELECT} WHERE a.id = ?`).get(id);
  if (!animal) throw httpError(404, 'Hayvan kaydı bulunamadı.');

  const owner = db.prepare('SELECT * FROM owners WHERE id = ?').get(animal.owner_id);
  const appointments = db.prepare(`
    SELECT ap.*, v.full_name AS vet_name FROM appointments ap
    LEFT JOIN veterinarians v ON v.id = ap.veterinarian_id
    WHERE ap.animal_id = ? ORDER BY ap.date DESC, ap.time DESC`).all(id);
  const examinations = db.prepare(`
    SELECT e.*, v.full_name AS vet_name FROM examinations e
    LEFT JOIN veterinarians v ON v.id = e.veterinarian_id
    WHERE e.animal_id = ? ORDER BY e.exam_date DESC, e.id DESC`).all(id);
  const vaccinations = db.prepare(`
    SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY applied_date DESC, id DESC`).all(id);
  const payments = db.prepare(`
    SELECT * FROM payments WHERE animal_id = ? ORDER BY payment_date DESC, id DESC`).all(id);

  res.json({
    ...animal,
    owner,
    appointments,
    examinations,
    vaccinations: vaccinations.map((v) => withDueState(v)),
    payments,
  });
});

router.post('/', (req, res) => {
  const a = parse(req.body);
  const r = db.prepare(`INSERT INTO animals (${FIELDS.join(', ')}) VALUES (${FIELDS.map(() => '?').join(', ')})`)
    .run(...FIELDS.map((f) => a[f]));
  res.status(201).json(db.prepare(`${SELECT} WHERE a.id = ?`).get(r.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('animals', id, 'Hayvan kaydı');
  const a = parse(req.body, id);
  db.prepare(`UPDATE animals SET ${FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`)
    .run(...FIELDS.map((f) => a[f]), id);
  res.json(db.prepare(`${SELECT} WHERE a.id = ?`).get(id));
});

router.delete('/:id', (req, res) => {
  const id = toId(req.params.id);
  getOr404('animals', id, 'Hayvan kaydı');
  // Randevu, muayene ve aşı kayıtları ON DELETE CASCADE ile birlikte silinir;
  // ödeme kayıtları korunur (animal_id NULL olur).
  db.prepare('DELETE FROM animals WHERE id = ?').run(id);
  res.json({ message: 'Hayvan kaydı ve bağlı sağlık kayıtları silindi.' });
});

module.exports = router;
