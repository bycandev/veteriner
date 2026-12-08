// Tüm modüllerin form alanı tanımları. FormModal bileşeni bu tanımlardan formu otomatik oluşturur.
import {
  SPECIES, GENDERS, APPOINTMENT_STATUSES, APPOINTMENT_REASONS, VACCINATION_STATUSES, VACCINES,
  PAYMENT_METHODS, PAYMENT_STATUSES, TRANSACTION_TYPES,
} from './constants';
import { todayISO, PHONE_RE, EMAIL_RE } from './utils/format';

const opts = (list) => list.map((x) => ({ value: x, label: x }));
const notFuture = (label) => (v) => (v > todayISO() ? `${label} bugünden ileri olamaz.` : null);
const phone = (v) => (PHONE_RE.test(v.trim()) ? null : 'Geçerli bir telefon numarası girin (ör. 0532 123 45 67).');
const email = (v) => (EMAIL_RE.test(v.trim()) ? null : 'Geçerli bir e-posta adresi girin.');

const animalOptions = (animals) => animals.map((a) => ({
  value: a.id,
  label: `${a.name} (${a.species})${a.owner_name ? ` — ${a.owner_name}` : ''}`,
}));
const vetOptions = (vets) => vets.map((v) => ({ value: v.id, label: v.full_name }));

export const ownerFields = () => [
  { name: 'full_name', label: 'Ad Soyad', required: true,
    validate: (v) => (v.trim().length < 3 ? 'Ad soyad en az 3 karakter olmalıdır.' : null) },
  { name: 'phone', label: 'Telefon', required: true, placeholder: '0532 123 45 67', validate: phone },
  { name: 'email', label: 'E-posta', type: 'email', placeholder: 'ornek@mail.com', validate: email },
  { name: 'registered_at', label: 'Kayıt Tarihi', type: 'date', required: true, default: todayISO() },
  { name: 'address', label: 'Adres', type: 'textarea', full: true },
];

export const animalFields = (owners) => [
  { name: 'name', label: 'Hayvan Adı', required: true },
  { name: 'species', label: 'Tür', type: 'datalist', required: true, options: SPECIES, placeholder: 'Kedi, Köpek, Kuş...' },
  { name: 'breed', label: 'Irk' },
  { name: 'gender', label: 'Cinsiyet', type: 'select', required: true, options: opts(GENDERS), default: 'Bilinmiyor' },
  { name: 'birth_date', label: 'Doğum Tarihi', type: 'date', validate: notFuture('Doğum tarihi') },
  { name: 'color', label: 'Renk' },
  { name: 'microchip_no', label: 'Mikroçip Numarası', placeholder: '15 haneli numara',
    validate: (v) => (/^[0-9A-Za-z]{9,20}$/.test(v.trim()) ? null : 'Mikroçip numarası 9-20 karakterlik harf/rakam olmalıdır.') },
  { name: 'registered_at', label: 'Kayıt Tarihi', type: 'date', required: true, default: todayISO() },
  { name: 'owner_id', label: 'Hayvan Sahibi', type: 'select', required: true, full: true,
    options: owners.map((o) => ({ value: o.id, label: `${o.full_name} — ${o.phone}` })) },
  { name: 'notes', label: 'Özel Notlar', type: 'textarea', full: true, placeholder: 'Alerjiler, kronik hastalıklar, davranış notları...' },
];

export const vetFields = () => [
  { name: 'full_name', label: 'Ad Soyad', required: true, placeholder: 'Dr. Ad Soyad',
    validate: (v) => (v.trim().length < 3 ? 'Ad soyad en az 3 karakter olmalıdır.' : null) },
  { name: 'specialty', label: 'Uzmanlık Alanı', placeholder: 'Dahiliye, Cerrahi...' },
  { name: 'phone', label: 'Telefon', validate: phone },
  { name: 'email', label: 'E-posta', type: 'email', validate: email },
];

export const appointmentFields = (animals, vets) => [
  { name: 'animal_id', label: 'Hayvan', type: 'select', required: true, full: true, options: animalOptions(animals),
    hint: 'Hayvan sahibi bilgisi seçilen hayvandan otomatik alınır.' },
  { name: 'veterinarian_id', label: 'Veteriner', type: 'select', options: vetOptions(vets) },
  { name: 'status', label: 'Durum', type: 'select', required: true, options: opts(APPOINTMENT_STATUSES), default: 'Bekliyor' },
  { name: 'date', label: 'Tarih', type: 'date', required: true, default: todayISO() },
  { name: 'time', label: 'Saat', type: 'time', required: true, default: '09:00' },
  { name: 'reason', label: 'Randevu Nedeni', type: 'datalist', required: true, full: true, options: APPOINTMENT_REASONS },
  { name: 'notes', label: 'Notlar', type: 'textarea', full: true },
];

export const examinationFields = (animals, vets) => [
  { name: 'animal_id', label: 'Hayvan', type: 'select', required: true, full: true, options: animalOptions(animals) },
  { name: 'veterinarian_id', label: 'Veteriner', type: 'select', options: vetOptions(vets) },
  { name: 'exam_date', label: 'Muayene Tarihi', type: 'date', required: true, default: todayISO(), validate: notFuture('Muayene tarihi') },
  { name: 'complaint', label: 'Şikâyet', type: 'textarea', required: true, full: true, rows: 2 },
  { name: 'diagnosis', label: 'Teşhis', type: 'textarea', full: true, rows: 2 },
  { name: 'treatment', label: 'Uygulanan Tedavi', type: 'textarea', full: true, rows: 2 },
  { name: 'medication', label: 'Kullanılan İlaç', full: true, placeholder: 'İlaç adı, doz ve kullanım şekli' },
  { name: 'notes', label: 'Muayene Notları', type: 'textarea', full: true, rows: 2 },
];

export const vaccinationFields = (animals) => [
  { name: 'animal_id', label: 'Hayvan', type: 'select', required: true, full: true, options: animalOptions(animals) },
  { name: 'vaccine_name', label: 'Aşı Adı', type: 'datalist', required: true, options: VACCINES },
  { name: 'status', label: 'Aşı Durumu', type: 'select', required: true, options: opts(VACCINATION_STATUSES), default: 'Uygulandı',
    hint: '"Uygulandı" seçili aşılar sonraki tarihe göre takip edilir.' },
  { name: 'applied_date', label: 'Uygulama Tarihi', type: 'date', required: true, default: todayISO(), validate: notFuture('Uygulama tarihi') },
  { name: 'next_date', label: 'Sonraki Aşı Tarihi', type: 'date',
    validate: (v, all) => (all.applied_date && v <= all.applied_date ? 'Sonraki tarih, uygulama tarihinden sonra olmalıdır.' : null) },
  { name: 'description', label: 'Açıklama', type: 'textarea', full: true },
];

export const paymentFields = (owners, animals) => [
  { name: 'owner_id', label: 'Hayvan Sahibi', type: 'select', required: true,
    options: owners.map((o) => ({ value: o.id, label: o.full_name })),
    onChange: () => ({ animal_id: '' }) },
  { name: 'animal_id', label: 'Hayvan', type: 'select', placeholder: 'Seçiniz (isteğe bağlı)',
    options: (vals) => animals.filter((a) => String(a.owner_id) === String(vals.owner_id))
      .map((a) => ({ value: a.id, label: `${a.name} (${a.species})` })) },
  { name: 'transaction_type', label: 'İşlem Türü', type: 'datalist', required: true, options: TRANSACTION_TYPES },
  { name: 'amount', label: 'Tutar (₺)', type: 'number', required: true, step: '0.01', min: '0',
    validate: (v) => (Number(v) > 0 ? null : 'Tutar 0\'dan büyük olmalıdır.') },
  { name: 'payment_date', label: 'Ödeme Tarihi', type: 'date', required: true, default: todayISO() },
  { name: 'payment_method', label: 'Ödeme Yöntemi', type: 'select', required: true, options: opts(PAYMENT_METHODS), default: 'Nakit' },
  { name: 'status', label: 'Ödeme Durumu', type: 'select', required: true, options: opts(PAYMENT_STATUSES), default: 'Ödendi' },
  { name: 'notes', label: 'Not', type: 'textarea', full: true, rows: 2 },
];

export const userFields = () => [
  { name: 'full_name', label: 'Ad Soyad', required: true, full: true,
    validate: (v) => (v.trim().length < 3 ? 'Ad soyad en az 3 karakter olmalıdır.' : null) },
  { name: 'username', label: 'Kullanıcı Adı', required: true,
    validate: (v) => (/^[a-z0-9._]{3,30}$/.test(v.trim()) ? null : 'Küçük harf, rakam, nokta veya alt çizgi (3-30 karakter).') },
  { name: 'role', label: 'Rol', type: 'select', required: true, default: 'personel',
    options: [{ value: 'personel', label: 'Personel' }, { value: 'admin', label: 'Yönetici' }] },
  { name: 'password', label: 'Şifre', type: 'password', required: true,
    validate: (v) => (v.length < 6 ? 'Şifre en az 6 karakter olmalıdır.' : null) },
  { name: 'password2', label: 'Şifre (Tekrar)', type: 'password', required: true,
    validate: (v, all) => (v !== all.password ? 'Şifreler eşleşmiyor.' : null) },
];
