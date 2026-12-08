// Tarih, para ve metin biçimlendirme yardımcıları.
const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function addDaysISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + days));
}

/** 2026-12-06 → 06.12.2026 */
export function formatDate(iso) {
  if (!iso) return '-';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
export const formatMoney = (n) => money.format(Number(n) || 0);

export function shortMoney(n) {
  const v = Number(n) || 0;
  const num = (x, d) => x.toLocaleString('tr-TR', { maximumFractionDigits: d });
  if (v >= 1000000) return `₺${num(v / 1000000, 1)} Mn`;
  if (v >= 1000) return `₺${num(v / 1000, v >= 10000 ? 0 : 1)} B`;
  return `₺${num(v, 0)}`;
}

/** Doğum tarihinden yaş metni üretir: "3 yaş" veya "5 aylık". */
export function calcAge(birth) {
  if (!birth) return '-';
  const [y, m, d] = birth.split('-').map(Number);
  const now = new Date();
  let months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  if (now.getDate() < d) months -= 1;
  if (months < 0) return '-';
  if (months < 1) return 'Yeni doğan';
  if (months < 12) return `${months} aylık`;
  return `${Math.floor(months / 12)} yaş`;
}

/** Türkçe karakterlere duyarlı küçük harfe çevirme. */
export const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

/** Arama metni alanlardan herhangi birinde geçiyor mu? */
export const matches = (q, ...fields) => !q.trim() || fields.some((f) => norm(f).includes(norm(q.trim())));

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toLocaleUpperCase('tr-TR');

export const PHONE_RE = /^\+?[0-9\s()-]{10,20}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
