// Yardımcı fonksiyonlar: hata üretme, doğrulama ve tarih işlemleri.

/** Belirli bir HTTP durum koduyla hata nesnesi oluşturur. */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/** Koşul sağlanmazsa 400 (Hatalı İstek) hatası fırlatır. */
function check(condition, message) {
  if (!condition) throw httpError(400, message);
}

/** Boş metinleri null'a çevirir, metinlerin başındaki/sonundaki boşlukları siler. */
function clean(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') {
    const t = value.trim();
    return t === '' ? null : t;
  }
  return value;
}

/** Geçerli pozitif tam sayı id'ye çevirir, değilse null döner. */
function toId(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const pad = (n) => String(n).padStart(2, '0');

/** Date nesnesini YYYY-AA-GG biçimine çevirir (yerel saat). */
function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function today() {
  return toISO(new Date());
}

function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + days));
}

/** İki tarih arasındaki gün farkı (b - a). */
function diffDays(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** Haftanın başlangıcı (Pazartesi). */
function weekStart(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const day = (new Date(y, m - 1, d).getDay() + 6) % 7; // Pazartesi = 0
  return addDays(iso, -day);
}

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s()-]{10,20}$/;

/** Aşı kaydına "yaklaşan / gecikmiş" bilgisini ekler. */
function withDueState(v, t = today()) {
  if (v.status !== 'Uygulandı' || !v.next_date) {
    return { ...v, due_state: null, days_left: null };
  }
  const days = diffDays(t, v.next_date);
  let state = 'scheduled';
  if (days < 0) state = 'overdue';
  else if (days <= 30) state = 'upcoming';
  return { ...v, due_state: state, days_left: days };
}

/** Sorgu parametrelerinden tarih aralığı okur ve doğrular. */
function dateRange(query) {
  const start = clean(query.start);
  const end = clean(query.end);
  if (start) check(isDate(start), 'Başlangıç tarihi geçersiz.');
  if (end) check(isDate(end), 'Bitiş tarihi geçersiz.');
  if (start && end) check(start <= end, 'Başlangıç tarihi bitiş tarihinden sonra olamaz.');
  return { start, end };
}

module.exports = {
  httpError, check, clean, toId, toISO, today, addDays, diffDays, weekStart,
  isDate, isTime, EMAIL_RE, PHONE_RE, withDueState, dateRange,
};
