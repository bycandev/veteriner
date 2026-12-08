// SQLite veritabanı bağlantısı, tabloların oluşturulması ve ilk verilerin eklenmesi.
// Node.js'in yerleşik "node:sqlite" modülü kullanılır (ek paket gerekmez).
// Veriler backend/data/vetcare.db dosyasında saklanır; uygulama kapansa da kaybolmaz.
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const { DB_FILE, SEED_DEMO } = require('./config');
const { httpError, today, addDays } = require('./utils');

const db = new DatabaseSync(DB_FILE);

// Yabancı anahtar (Foreign Key) kontrollerini aç ve yazma performansını iyileştir.
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

// ---------------------------------------------------------------------------
// TABLOLAR
// ---------------------------------------------------------------------------
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  full_name     TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'personel' CHECK (role IN ('admin', 'personel')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS veterinarians (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name  TEXT NOT NULL,
  specialty  TEXT,
  phone      TEXT,
  email      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS owners (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  phone         TEXT NOT NULL,
  email         TEXT,
  address       TEXT,
  registered_at TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS animals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id      INTEGER NOT NULL REFERENCES owners(id) ON DELETE RESTRICT,
  name          TEXT NOT NULL,
  species       TEXT NOT NULL,
  breed         TEXT,
  gender        TEXT NOT NULL DEFAULT 'Bilinmiyor' CHECK (gender IN ('Erkek', 'Dişi', 'Bilinmiyor')),
  birth_date    TEXT,
  color         TEXT,
  microchip_no  TEXT UNIQUE,
  notes         TEXT,
  registered_at TEXT NOT NULL DEFAULT (date('now', 'localtime')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id       INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  veterinarian_id INTEGER REFERENCES veterinarians(id) ON DELETE SET NULL,
  date            TEXT NOT NULL,
  time            TEXT NOT NULL,
  reason          TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'Bekliyor'
                  CHECK (status IN ('Bekliyor', 'Onaylandı', 'Tamamlandı', 'İptal edildi')),
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS examinations (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id       INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  veterinarian_id INTEGER REFERENCES veterinarians(id) ON DELETE SET NULL,
  exam_date       TEXT NOT NULL,
  complaint       TEXT NOT NULL,
  diagnosis       TEXT,
  treatment       TEXT,
  medication      TEXT,
  notes           TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS vaccinations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id    INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL,
  applied_date TEXT NOT NULL,
  next_date    TEXT,
  status       TEXT NOT NULL DEFAULT 'Uygulandı'
               CHECK (status IN ('Uygulandı', 'Tamamlandı', 'İptal edildi')),
  description  TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS payments (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id         INTEGER NOT NULL REFERENCES owners(id) ON DELETE RESTRICT,
  animal_id        INTEGER REFERENCES animals(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL,
  amount           REAL NOT NULL CHECK (amount > 0),
  payment_date     TEXT NOT NULL,
  payment_method   TEXT NOT NULL CHECK (payment_method IN ('Nakit', 'Kredi Kartı', 'Banka Kartı', 'Havale/EFT')),
  status           TEXT NOT NULL DEFAULT 'Ödendi' CHECK (status IN ('Ödendi', 'Bekliyor', 'İptal edildi')),
  notes            TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_animals_owner        ON animals(owner_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date    ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_animal  ON appointments(animal_id);
CREATE INDEX IF NOT EXISTS idx_examinations_animal  ON examinations(animal_id);
CREATE INDEX IF NOT EXISTS idx_examinations_date    ON examinations(exam_date);
CREATE INDEX IF NOT EXISTS idx_vaccinations_animal  ON vaccinations(animal_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_next    ON vaccinations(next_date);
CREATE INDEX IF NOT EXISTS idx_payments_date        ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_owner       ON payments(owner_id);
`);

// ---------------------------------------------------------------------------
// YARDIMCI FONKSİYONLAR
// ---------------------------------------------------------------------------

/** Birden çok işlemi tek seferde (hepsi ya da hiçbiri) çalıştırır. */
function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const TABLES = ['users', 'veterinarians', 'owners', 'animals', 'appointments', 'examinations', 'vaccinations', 'payments'];

/** Kaydı id ile getirir; bulunamazsa 404 hatası fırlatır. */
function getOr404(table, id, label) {
  if (!TABLES.includes(table)) throw new Error('Geçersiz tablo adı');
  const row = id ? db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) : undefined;
  if (!row) throw httpError(404, `${label} bulunamadı.`);
  return row;
}

// ---------------------------------------------------------------------------
// İLK KURULUM VERİLERİ
// ---------------------------------------------------------------------------
function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount > 0) return; // Daha önce kurulmuş

  transaction(() => {
    // Varsayılan yönetici hesabı (ilk girişten sonra şifreyi değiştirin)
    db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
      .run('admin', bcrypt.hashSync('admin123', 10), 'Klinik Yöneticisi', 'admin');

    if (!SEED_DEMO) return;
    seedDemoData();
  });
  console.log('✔ Veritabanı ilk kez oluşturuldu ve başlangıç verileri eklendi.');
}

function seedDemoData() {
  const t = today();
  const d = (n) => addDays(t, n);

  const insVet = db.prepare('INSERT INTO veterinarians (full_name, specialty, phone, email) VALUES (?, ?, ?, ?)');
  const vets = [
    ['Dr. Ayşe Yılmaz', 'Dahiliye', '0532 111 22 33', 'ayse.yilmaz@example.com'],
    ['Dr. Mehmet Kaya', 'Cerrahi', '0533 222 33 44', 'mehmet.kaya@example.com'],
    ['Dr. Zeynep Demir', 'Koruyucu Hekimlik ve Aşılama', '0534 333 44 55', 'zeynep.demir@example.com'],
  ].map((v) => Number(insVet.run(...v).lastInsertRowid));

  const insOwner = db.prepare('INSERT INTO owners (full_name, phone, email, address, registered_at) VALUES (?, ?, ?, ?, ?)');
  const owners = [
    ['Ali Çelik', '0541 123 45 67', 'ali.celik@example.com', 'Atatürk Cad. No:12 Çankaya / Ankara', d(-90)],
    ['Elif Şahin', '0542 234 56 78', 'elif.sahin@example.com', 'Bağdat Cad. No:45 Kadıköy / İstanbul', d(-75)],
    ['Murat Öztürk', '0543 345 67 89', null, 'Cumhuriyet Mah. 5. Sok. No:3 Bornova / İzmir', d(-60)],
    ['Selin Arslan', '0544 456 78 90', 'selin.arslan@example.com', 'Gazi Bulvarı No:8 Konak / İzmir', d(-40)],
    ['Burak Koç', '0545 567 89 01', 'burak.koc@example.com', 'İstiklal Cad. No:101 Beyoğlu / İstanbul', d(-20)],
    ['Deniz Aydın', '0546 678 90 12', null, 'Kızılay Mah. No:22 Çankaya / Ankara', d(-3)],
  ].map((o) => Number(insOwner.run(...o).lastInsertRowid));

  const insAnimal = db.prepare(`INSERT INTO animals
    (owner_id, name, species, breed, gender, birth_date, color, microchip_no, notes, registered_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const animals = [
    [owners[0], 'Pamuk', 'Kedi', 'Van Kedisi', 'Dişi', '2021-04-12', 'Beyaz', '900164000123451', 'Tavuk alerjisi var.', d(-90)],
    [owners[0], 'Karabaş', 'Köpek', 'Kangal', 'Erkek', '2019-08-03', 'Krem', '900164000123452', null, d(-88)],
    [owners[1], 'Minnoş', 'Kedi', 'British Shorthair', 'Dişi', '2022-11-20', 'Gri', '900164000123453', 'Kısırlaştırıldı.', d(-75)],
    [owners[2], 'Rocky', 'Köpek', 'Golden Retriever', 'Erkek', '2020-02-14', 'Sarı', '900164000123454', 'Kalça displazisi takibi.', d(-60)],
    [owners[2], 'Maviş', 'Kuş', 'Muhabbet Kuşu', 'Erkek', '2023-05-01', 'Mavi', null, null, d(-58)],
    [owners[3], 'Tarçın', 'Kedi', 'Tekir', 'Erkek', '2023-09-09', 'Kahverengi Tekir', '900164000123455', null, d(-40)],
    [owners[4], 'Zeytin', 'Köpek', 'Pug', 'Dişi', '2022-01-30', 'Siyah', '900164000123456', 'Solunum sıkıntısına dikkat.', d(-20)],
    [owners[4], 'Fıstık', 'Tavşan', 'Hollanda Lop', 'Dişi', '2024-03-15', 'Beyaz-Kahve', null, null, d(-18)],
    [owners[5], 'Duman', 'Kedi', 'Scottish Fold', 'Erkek', '2024-06-01', 'Duman Grisi', '900164000123457', null, d(-3)],
  ].map((a) => Number(insAnimal.run(...a).lastInsertRowid));

  const insAppt = db.prepare(`INSERT INTO appointments
    (animal_id, veterinarian_id, date, time, reason, status) VALUES (?, ?, ?, ?, ?, ?)`);
  [
    [animals[0], vets[0], d(-14), '10:00', 'Genel kontrol', 'Tamamlandı'],
    [animals[3], vets[1], d(-10), '14:30', 'Topallama şikâyeti', 'Tamamlandı'],
    [animals[2], vets[2], d(-7), '11:00', 'Karma aşı', 'Tamamlandı'],
    [animals[6], vets[0], d(-5), '09:30', 'Öksürük', 'İptal edildi'],
    [animals[1], vets[2], t, '09:30', 'Kuduz aşısı', 'Onaylandı'],
    [animals[5], vets[0], t, '11:00', 'İştahsızlık', 'Bekliyor'],
    [animals[8], vets[0], t, '15:00', 'İlk muayene ve çip kontrolü', 'Onaylandı'],
    [animals[3], vets[1], d(1), '10:30', 'Kontrol muayenesi', 'Onaylandı'],
    [animals[7], vets[0], d(2), '13:00', 'Diş kontrolü', 'Bekliyor'],
    [animals[4], vets[0], d(4), '16:00', 'Tüy dökülmesi', 'Bekliyor'],
    [animals[6], vets[2], d(6), '10:00', 'Karma aşı rapeli', 'Bekliyor'],
  ].forEach((a) => insAppt.run(...a));

  const insExam = db.prepare(`INSERT INTO examinations
    (animal_id, veterinarian_id, exam_date, complaint, diagnosis, treatment, medication, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  [
    [animals[0], vets[0], d(-14), 'Rutin kontrol', 'Sağlıklı', 'Genel muayene yapıldı', null, 'Kilo: 4.2 kg'],
    [animals[3], vets[1], d(-10), 'Arka bacakta topallama', 'Hafif kalça displazisi', 'Dinlenme ve fizik tedavi önerildi', 'Karprofen 75 mg', 'Kontrol 3 hafta sonra'],
    [animals[2], vets[2], d(-7), 'Aşı uygulaması', 'Sağlıklı', 'Karma aşı yapıldı', null, null],
    [animals[6], vets[0], d(-25), 'Hırıltılı solunum', 'Brakisefalik sendrom', 'Kilo kontrolü önerildi', 'Prednizolon 5 mg', 'Sıcak havada egzersiz yapılmamalı'],
    [animals[1], vets[0], d(-30), 'Kulak kaşıntısı', 'Otitis externa', 'Kulak temizliği yapıldı', 'Otomax kulak damlası', '10 gün boyunca günde 2 kez'],
    [animals[5], vets[0], d(-2), 'Kusma', 'Gastrit', 'Diyet mama önerildi', 'Metoklopramid', null],
  ].forEach((e) => insExam.run(...e));

  const insVac = db.prepare(`INSERT INTO vaccinations
    (animal_id, vaccine_name, applied_date, next_date, status, description) VALUES (?, ?, ?, ?, ?, ?)`);
  [
    [animals[0], 'Karma (FVRCP)', d(-350), d(15), 'Uygulandı', 'Yıllık rapel'],
    [animals[1], 'Kuduz', d(-370), d(-5), 'Uygulandı', 'Yıllık kuduz aşısı'],
    [animals[2], 'Karma (FVRCP)', d(-7), d(358), 'Uygulandı', null],
    [animals[3], 'Karma (DHPPi)', d(-340), d(25), 'Uygulandı', null],
    [animals[3], 'Leptospiroz', d(-200), d(-12), 'Uygulandı', 'Rapel gecikti, sahibi arandı'],
    [animals[5], 'Lösemi (FeLV)', d(-25), d(3), 'Uygulandı', 'İkinci doz'],
    [animals[6], 'Karma (DHPPi)', d(-359), d(6), 'Uygulandı', null],
    [animals[6], 'Bronşin (KC)', d(-400), d(-35), 'Tamamlandı', 'Sahibi devam etmek istemedi'],
  ].forEach((v) => insVac.run(...v));

  const insPay = db.prepare(`INSERT INTO payments
    (owner_id, animal_id, transaction_type, amount, payment_date, payment_method, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  [
    [owners[0], animals[0], 'Muayene', 750, d(-14), 'Kredi Kartı', 'Ödendi', null],
    [owners[2], animals[3], 'Muayene', 900, d(-10), 'Nakit', 'Ödendi', null],
    [owners[2], animals[3], 'İlaç', 420, d(-10), 'Nakit', 'Ödendi', null],
    [owners[1], animals[2], 'Aşı', 650, d(-7), 'Banka Kartı', 'Ödendi', null],
    [owners[4], animals[6], 'Muayene', 750, d(-25), 'Havale/EFT', 'Ödendi', null],
    [owners[0], animals[1], 'Tedavi', 1200, d(-30), 'Kredi Kartı', 'Ödendi', null],
    [owners[3], animals[5], 'Muayene', 750, d(-2), 'Nakit', 'Ödendi', null],
    [owners[3], animals[5], 'İlaç', 310, d(-2), 'Nakit', 'Ödendi', null],
    [owners[3], animals[5], 'Aşı', 600, d(-25), 'Kredi Kartı', 'Ödendi', null],
    [owners[4], animals[7], 'Bakım/Tıraş', 450, d(-4), 'Kredi Kartı', 'Ödendi', null],
    [owners[1], animals[2], 'Laboratuvar', 980, d(-1), 'Kredi Kartı', 'Ödendi', null],
    [owners[5], animals[8], 'Mikroçip', 500, t, 'Nakit', 'Ödendi', null],
    [owners[0], animals[1], 'Aşı', 700, t, 'Kredi Kartı', 'Ödendi', null],
    [owners[2], animals[4], 'Muayene', 600, d(-6), 'Nakit', 'Bekliyor', 'Ay sonunda ödenecek'],
    [owners[4], animals[6], 'Ameliyat', 4500, d(-45), 'Havale/EFT', 'Ödendi', 'Yumuşak damak operasyonu'],
    [owners[0], animals[0], 'Laboratuvar', 850, d(-60), 'Kredi Kartı', 'Ödendi', null],
  ].forEach((p) => insPay.run(...p));
}

seed();

module.exports = { db, transaction, getOr404 };
