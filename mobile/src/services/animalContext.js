// Bir hayvanın kayıtlarını yapay zekâya gönderilecek düz metne çevirir.
// Gizlilik: sahibin adı, telefonu, adresi gibi kişisel bilgiler GÖNDERİLMEZ.
import { calcAge, isoToTR, dueState } from '../utils/format';

export async function buildAnimalContext(db, animalId) {
  const a = await db.getFirstAsync('SELECT * FROM animals WHERE id = ?', animalId);
  if (!a) return '';
  const exams = await db.getAllAsync(
    'SELECT * FROM examinations WHERE animal_id = ? ORDER BY exam_date DESC LIMIT 10', animalId);
  const vaccs = await db.getAllAsync(
    'SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY applied_date DESC LIMIT 15', animalId);

  const lines = [
    `HASTA: ${a.name} — ${a.species}${a.breed ? ` (${a.breed})` : ''}, ${a.gender}, yaş: ${calcAge(a.birth_date)}`,
    a.notes ? `Özel notlar: ${a.notes}` : null,
    '',
    'MUAYENE GEÇMİŞİ:',
    ...(exams.length ? exams.map((e) =>
      `- ${isoToTR(e.exam_date)}: Şikâyet: ${e.complaint}; Teşhis: ${e.diagnosis || '-'}; Tedavi: ${e.treatment || '-'}; İlaç: ${e.medication || '-'}`)
      : ['- Kayıt yok']),
    '',
    'AŞI KAYITLARI:',
    ...(vaccs.length ? vaccs.map((v) => {
      const due = dueState(v);
      const tag = due.state === 'overdue' ? ` (GECİKMİŞ: ${-due.days} gün)` : due.state === 'upcoming' ? ` (${due.days} gün kaldı)` : '';
      return `- ${v.vaccine_name}: uygulama ${isoToTR(v.applied_date)}, sonraki ${v.next_date ? isoToTR(v.next_date) : '-'}, durum ${v.status}${tag}`;
    }) : ['- Kayıt yok']),
  ];
  return lines.filter((l) => l !== null).join('\n');
}
