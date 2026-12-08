// Formlarda ve listelerde kullanılan sabit seçenekler.
export const SPECIES = ['Kedi', 'Köpek', 'Kuş', 'Tavşan', 'Hamster', 'Balık', 'Sürüngen', 'At', 'Diğer'];
export const GENDERS = ['Erkek', 'Dişi', 'Bilinmiyor'];
export const APPOINTMENT_STATUSES = ['Bekliyor', 'Onaylandı', 'Tamamlandı', 'İptal edildi'];
export const APPOINTMENT_REASONS = ['Genel muayene', 'Kontrol muayenesi', 'Aşı', 'Tedavi', 'Ameliyat', 'Diş kontrolü', 'Bakım / Tıraş', 'Laboratuvar tetkiki'];
export const VACCINATION_STATUSES = ['Uygulandı', 'Tamamlandı', 'İptal edildi'];
export const VACCINES = ['Kuduz', 'Karma (DHPPi)', 'Karma (FVRCP)', 'Lösemi (FeLV)', 'Leptospiroz', 'Bronşin (KC)', 'Corona', 'Lyme', 'İç parazit', 'Dış parazit'];
export const PAYMENT_METHODS = ['Nakit', 'Kredi Kartı', 'Banka Kartı', 'Havale/EFT'];
export const PAYMENT_STATUSES = ['Ödendi', 'Bekliyor', 'İptal edildi'];
export const TRANSACTION_TYPES = ['Muayene', 'Aşı', 'Tedavi', 'Ameliyat', 'İlaç', 'Laboratuvar', 'Mikroçip', 'Bakım/Tıraş', 'Konaklama', 'Diğer'];

// Durum → rozet rengi
export const STATUS_VARIANT = {
  Bekliyor: 'warning',
  Onaylandı: 'info',
  Tamamlandı: 'success',
  'İptal edildi': 'danger',
  Uygulandı: 'success',
  Ödendi: 'success',
};

export const CHART_COLORS = ['#16a34a', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#ec4899', '#64748b'];
