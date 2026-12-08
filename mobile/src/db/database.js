// Telefondaki SQLite veritabanı: tablolar, ilişkiler ve ilk örnek veriler.
// Veriler telefonda "vetcare.db" dosyasında saklanır; uygulama kapansa da kaybolmaz.
import { todayISO, addDays } from '../utils/format';

export const DB_NAME = 'vetcare.db';
const SCHEMA_VERSION = 1;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS owners (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name  TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT,
  address    TEXT,
  created_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS animals (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id     INTEGER NOT NULL REFERENCES owners(id) ON DELETE RESTRICT,
  name         TEXT NOT NULL,
  species      TEXT NOT NULL,
  breed        TEXT,
  gender       TEXT NOT NULL DEFAULT 'Bilinmiyor',
  birth_date   TEXT,
  color        TEXT,
  microchip_no TEXT UNIQUE,
  notes        TEXT,
  created_at   TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  time      TEXT NOT NULL,
  reason    TEXT NOT NULL,
  vet_name  TEXT,
  status    TEXT NOT NULL DEFAULT 'Bekliyor'
);

CREATE TABLE IF NOT EXISTS examinations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id  INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  exam_date  TEXT NOT NULL,
  vet_name   TEXT,
  complaint  TEXT NOT NULL,
  diagnosis  TEXT,
  treatment  TEXT,
  medication TEXT,
  notes      TEXT
);

CREATE TABLE IF NOT EXISTS vaccinations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id    INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  vaccine_name TEXT NOT NULL,
  applied_date TEXT NOT NULL,
  next_date    TEXT,
  status       TEXT NOT NULL DEFAULT 'Uygulandı',
  description  TEXT
);

CREATE INDEX IF NOT EXISTS idx_animals_owner ON animals(owner_id);
CREATE INDEX IF NOT EXISTS idx_appt_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_vacc_next ON vaccinations(next_date);
`;

/** SQLiteProvider açılırken çağrılır: tabloları kurar, ilk açılışta örnek veri ekler. */
export async function migrateDb(db) {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync('PRAGMA user_version');
  if ((row?.user_version ?? 0) >= SCHEMA_VERSION) return;
  await db.execAsync(SCHEMA);
  await seedDemoData(db);
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

/** Tüm verileri silip örnek verileri yeniden yükler (Ayarlar ekranı). */
export async function resetDb(db) {
  await db.execAsync(`
    DROP TABLE IF EXISTS vaccinations;
    DROP TABLE IF EXISTS examinations;
    DROP TABLE IF EXISTS appointments;
    DROP TABLE IF EXISTS animals;
    DROP TABLE IF EXISTS owners;
    PRAGMA user_version = 0;
  `);
  await migrateDb(db);
}

async function seedDemoData(db) {
  const t = todayISO();
  const d = (n) => addDays(t, n);
  const ins = async (sql, ...params) => (await db.runAsync(sql, ...params)).lastInsertRowId;

  const ownerSql = 'INSERT INTO owners (full_name, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?)';
  const o1 = await ins(ownerSql, 'Ali Çelik', '0541 123 45 67', 'ali.celik@example.com', 'Çankaya / Ankara', d(-90));
  const o2 = await ins(ownerSql, 'Elif Şahin', '0542 234 56 78', 'elif.sahin@example.com', 'Kadıköy / İstanbul', d(-60));
  const o3 = await ins(ownerSql, 'Murat Öztürk', '0543 345 67 89', null, 'Bornova / İzmir', d(-30));
  const o4 = await ins(ownerSql, 'Selin Arslan', '0544 456 78 90', null, 'Konak / İzmir', d(-5));

  const animalSql = `INSERT INTO animals (owner_id, name, species, breed, gender, birth_date, color, microchip_no, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  const pamuk = await ins(animalSql, o1, 'Pamuk', 'Kedi', 'Van Kedisi', 'Dişi', '2021-04-12', 'Beyaz', '900164000123451', 'Tavuk alerjisi var.', d(-90));
  const karabas = await ins(animalSql, o1, 'Karabaş', 'Köpek', 'Kangal', 'Erkek', '2019-08-03', 'Krem', '900164000123452', null, d(-88));
  const minnos = await ins(animalSql, o2, 'Minnoş', 'Kedi', 'British Shorthair', 'Dişi', '2022-11-20', 'Gri', '900164000123453', 'Kısırlaştırıldı.', d(-60));
  const rocky = await ins(animalSql, o3, 'Rocky', 'Köpek', 'Golden Retriever', 'Erkek', '2020-02-14', 'Sarı', '900164000123454', 'Kalça displazisi takibi.', d(-30));
  const mavis = await ins(animalSql, o3, 'Maviş', 'Kuş', 'Muhabbet Kuşu', 'Erkek', '2023-05-01', 'Mavi', null, null, d(-28));
  const tarcin = await ins(animalSql, o4, 'Tarçın', 'Kedi', 'Tekir', 'Erkek', '2023-09-09', 'Kahverengi', '900164000123455', null, d(-5));

  const apptSql = 'INSERT INTO appointments (animal_id, date, time, reason, vet_name, status) VALUES (?, ?, ?, ?, ?, ?)';
  await ins(apptSql, pamuk, d(-14), '10:00', 'Genel muayene', 'Dr. Ayşe Yılmaz', 'Tamamlandı');
  await ins(apptSql, rocky, d(-10), '14:30', 'Topallama şikâyeti', 'Dr. Mehmet Kaya', 'Tamamlandı');
  await ins(apptSql, karabas, t, '09:30', 'Kuduz aşısı', 'Dr. Zeynep Demir', 'Onaylandı');
  await ins(apptSql, tarcin, t, '11:00', 'İştahsızlık', 'Dr. Ayşe Yılmaz', 'Bekliyor');
  await ins(apptSql, rocky, d(1), '10:30', 'Kontrol', 'Dr. Mehmet Kaya', 'Onaylandı');
  await ins(apptSql, mavis, d(3), '16:00', 'Tüy dökülmesi', 'Dr. Ayşe Yılmaz', 'Bekliyor');

  const examSql = `INSERT INTO examinations (animal_id, exam_date, vet_name, complaint, diagnosis, treatment, medication, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
  await ins(examSql, pamuk, d(-14), 'Dr. Ayşe Yılmaz', 'Rutin kontrol', 'Sağlıklı', 'Genel muayene yapıldı', null, 'Kilo: 4.2 kg');
  await ins(examSql, rocky, d(-10), 'Dr. Mehmet Kaya', 'Arka bacakta topallama', 'Hafif kalça displazisi', 'Dinlenme ve fizik tedavi', 'Karprofen 75 mg', 'Kontrol 3 hafta sonra');
  await ins(examSql, karabas, d(-30), 'Dr. Ayşe Yılmaz', 'Kulak kaşıntısı', 'Dış kulak iltihabı', 'Kulak temizliği', 'Kulak damlası', '10 gün, günde 2 kez');
  await ins(examSql, tarcin, d(-2), 'Dr. Ayşe Yılmaz', 'Kusma', 'Gastrit', 'Diyet mama önerildi', 'Metoklopramid', null);

  const vaccSql = `INSERT INTO vaccinations (animal_id, vaccine_name, applied_date, next_date, status, description)
    VALUES (?, ?, ?, ?, ?, ?)`;
  await ins(vaccSql, pamuk, 'Karma (FVRCP)', d(-350), d(15), 'Uygulandı', 'Yıllık rapel');
  await ins(vaccSql, karabas, 'Kuduz', d(-370), d(-5), 'Uygulandı', 'Yıllık kuduz aşısı');
  await ins(vaccSql, minnos, 'Karma (FVRCP)', d(-7), d(358), 'Uygulandı', null);
  await ins(vaccSql, rocky, 'Leptospiroz', d(-200), d(-12), 'Uygulandı', 'Rapel gecikti');
  await ins(vaccSql, tarcin, 'Lösemi (FeLV)', d(-25), d(3), 'Uygulandı', 'İkinci doz');
}
