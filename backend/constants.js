// Uygulama genelinde kullanılan sabit listeler.
// Veritabanındaki CHECK kısıtlamaları da bu değerlerle aynıdır.
module.exports = {
  GENDERS: ['Erkek', 'Dişi', 'Bilinmiyor'],
  APPOINTMENT_STATUSES: ['Bekliyor', 'Onaylandı', 'Tamamlandı', 'İptal edildi'],
  VACCINATION_STATUSES: ['Uygulandı', 'Tamamlandı', 'İptal edildi'],
  PAYMENT_METHODS: ['Nakit', 'Kredi Kartı', 'Banka Kartı', 'Havale/EFT'],
  PAYMENT_STATUSES: ['Ödendi', 'Bekliyor', 'İptal edildi'],
  ROLES: ['admin', 'personel'],
  MONTHS_TR: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
};
