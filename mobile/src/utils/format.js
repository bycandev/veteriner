// Tarih, metin ve arama yardımcıları.
// Veritabanında tarihler YYYY-AA-GG, ekranda GG.AA.YYYY biçimindedir.
const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + days));
}

export function addMonths(iso, months) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1 + months, d));
}

/** b - a (gün) */
export function diffDays(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** 2026-12-06 → 06.12.2026 */
export const isoToTR = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');

/** 06.12.2026 → 2026-12-06 (geçersizse null) */
export function trToISO(text) {
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec((text || '').trim());
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return toISO(dt);
}

export const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test((t || '').trim());

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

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

const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');
export const matches = (q, ...fields) => !q.trim() || fields.some((f) => norm(f).includes(norm(q.trim())));

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toLocaleUpperCase('tr-TR');

/** Aşının takip durumunu hesaplar: gecikmiş / yaklaşan (30 gün) / takipte */
export function dueState(v, t = todayISO()) {
  if (v.status !== 'Uygulandı' || !v.next_date) return { state: null, days: null };
  const days = diffDays(t, v.next_date);
  if (days < 0) return { state: 'overdue', days };
  if (days <= 30) return { state: 'upcoming', days };
  return { state: 'scheduled', days };
}

/** Yapay zekâ yanıtındaki Markdown işaretlerini sade metne çevirir. */
export function cleanMarkdown(text = '') {
  return text
    .replace(/\r/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/^\s*[*-]\s+/gm, '• ')
    .replace(/`/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^\+?[0-9\s()-]{10,20}$/;
