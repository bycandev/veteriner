// Formlarda kullanılan sabit seçenekler
export const SPECIES = ['Kedi', 'Köpek', 'Kuş', 'Tavşan', 'Hamster', 'Balık', 'Diğer'];
export const GENDERS = ['Erkek', 'Dişi', 'Bilinmiyor'];
export const APPOINTMENT_STATUSES = ['Bekliyor', 'Onaylandı', 'Tamamlandı', 'İptal edildi'];
export const APPOINTMENT_REASONS = ['Genel muayene', 'Kontrol', 'Aşı', 'Tedavi', 'Ameliyat', 'Bakım / Tıraş'];
export const VACCINATION_STATUSES = ['Uygulandı', 'Tamamlandı', 'İptal edildi'];
export const VACCINES = ['Kuduz', 'Karma (DHPPi)', 'Karma (FVRCP)', 'Lösemi (FeLV)', 'Leptospiroz', 'Bronşin (KC)', 'İç parazit', 'Dış parazit'];

// Durum → renk (rozetler için)
export const STATUS_COLOR = {
  Bekliyor: 'amber',
  Onaylandı: 'blue',
  Tamamlandı: 'green',
  'İptal edildi': 'red',
  Uygulandı: 'green',
};

export const DEFAULT_MODEL = 'gemini-flash-latest';
