# VetCare — Veteriner Klinik Yönetim Sistemi

Veteriner kliniklerinin günlük işlemlerini (hayvan ve sahip kayıtları, randevular, muayeneler, aşılar, ödemeler ve raporlar) dijital ortamda yönetmesi için geliştirilmiş bir web uygulaması.

| Katman      | Teknoloji                                                         |
|-------------|-------------------------------------------------------------------|
| Arayüz      | React 19 + Vite, React Router, Recharts (grafikler), Lucide (ikonlar) |
| Sunucu      | Node.js + Express (REST API)                                      |
| Veritabanı  | SQLite (Node.js'in yerleşik `node:sqlite` modülü)                 |
| Güvenlik    | bcrypt ile şifre saklama, JWT ile oturum yönetimi                 |

---

## 0. Projeyi GitHub'dan indirme (yeni bilgisayarda)

Bilgisayarda **Git** ve **Node.js 22.13+** kurulu olmalı. Sonra:

```powershell
git clone <REPO_ADRESI>
cd <repo-klasoru>
npm run install:all
npm run dev
```

> `node_modules`, `frontend/dist` ve `backend/data` (veritabanı) depoya yüklenmez; kurulum ve ilk çalıştırmada otomatik oluşur.
> Mobil uygulama (`mobile/` klasörü, Expo) için ayrıca: `cd mobile`, `npm install`, `npx expo start`. Ayrıntılar `mobile/README.md` dosyasında.

## 1. Gereksinimler

- **Node.js 22.13 veya üzeri** (önerilen: güncel LTS sürümü). Kontrol etmek için:

```powershell
node -v
```

## 2. Kurulum (sadece ilk seferde)

Proje klasöründe (`veteriner`) bir terminal açıp şunu çalıştırın:

```powershell
npm run install:all
```

Bu komut ana klasörün, `backend` ve `frontend` klasörlerinin paketlerini kurar.

## 3. Çalıştırma

### Geliştirme modu (önerilen)

```powershell
npm run dev
```

- Arayüz: **http://localhost:5173**
- API: http://localhost:5000/api

Kodda değişiklik yaptığınızda sayfa otomatik yenilenir. Durdurmak için terminalde `Ctrl + C`.

### Tek sunucu modu (derlenmiş)

```powershell
npm run build
```

```powershell
npm start
```

Uygulama **http://localhost:5000** adresinden açılır.

## 4. İlk giriş

| Kullanıcı adı | Şifre      |
|---------------|------------|
| `admin`       | `admin123` |

> **Önemli:** İlk girişten sonra sağ üstteki kullanıcı menüsünden **Şifre Değiştir** ile şifrenizi değiştirin.
> 5 hatalı denemeden sonra hesap 5 dakika kilitlenir.

İlk çalıştırmada örnek veriler (3 veteriner, 6 sahip, 9 hayvan, randevular, aşılar, ödemeler) otomatik eklenir. Boş bir veritabanıyla başlamak isterseniz `backend/data` klasörünü silip sunucuyu şu şekilde başlatın:

```powershell
$env:SEED_DEMO = "false"; npm run dev
```

## 5. Modüller ve kullanım

| Menü | Ne yapar? |
|------|-----------|
| **Ana Sayfa** | Toplam hayvan/sahip sayısı, bugünkü randevular, yaklaşan aşılar, tamamlanan muayeneler, günlük gelir, son 7 günlük gelir grafiği, tür dağılımı, son eklenen hayvanlar ve yaklaşan randevular. Kartlara tıklayınca ilgili modüle gider. |
| **Hayvanlar** | Hayvan ekleme, düzenleme, silme, arama ve türe göre filtreleme. Hayvan adına tıklayınca **detay sayfası** açılır: bilgiler, sahibi, muayene geçmişi (zaman çizelgesi), aşılar, randevular ve ödemeler. Detay sayfasından doğrudan muayene/aşı/randevu/ödeme eklenebilir. |
| **Hayvan Sahipleri** | Sahip ekleme/düzenleme/silme. Detay sayfasında sahibin tüm hayvanları ve ödeme geçmişi görünür. Bir sahibe birden fazla hayvan eklenebilir. Hayvanı veya ödemesi olan sahip silinemez (veri bütünlüğü). |
| **Randevular** | Bugün / Yaklaşan / Geçmiş / Tümü / Tarih aralığı sekmeleri, duruma göre filtre. Durum tablodan doğrudan değiştirilebilir (Bekliyor, Onaylandı, Tamamlandı, İptal edildi). Aynı veterinere aynı saatte ikinci randevu verilemez. |
| **Muayene & Tedavi** | Şikâyet, teşhis, tedavi, ilaç ve notlarla muayene kaydı. Veteriner ve tarih aralığı filtresi, detay görüntüleme. |
| **Aşı Takibi** | **Yaklaşan (30 gün)** ve **Tarihi Geçmiş** aşılar ayrı sekmelerde. Aynı aşının yeni dozu girildiğinde önceki dozun takibi otomatik kapanır (Tamamlandı). |
| **Ödemeler & Gelir** | Bugün / bu hafta / bu ay gelir kartları, bekleyen ödemeler, **günlük-haftalık-aylık** gelir grafikleri ve ödeme listesi. |
| **Raporlar** | Hayvan kayıt, randevu, aşı takip, muayene ve gelir raporları. Tarih aralığı + hazır aralıklar (Bugün, Son 7 gün, Bu ay...). **Yazdır** (PDF olarak da kaydedilebilir) ve **Excel (CSV)** dışa aktarma. |
| **Veterinerler** | Veteriner hekim ekleme/düzenleme/silme. |
| **Kullanıcılar** | (Sadece yönetici) Sisteme giriş yapacak personel hesaplarını ekleme/silme. |

## 6. Test

Sunucu çalışırken ikinci bir terminalde:

```powershell
npm test
```

Bu betik (`backend/test-api.js`) giriş güvenliğini, tüm modüllerin ekleme/güncelleme/silme işlemlerini, doğrulama kurallarını ve tablo ilişkilerini test eder; kendi eklediği test kayıtlarını sonunda siler.

## 7. Proje yapısı

```
veteriner/
├── package.json              # Tek komutla kurulum/çalıştırma betikleri
├── backend/
│   ├── server.js             # Express sunucusu, rotalar, hata yakalama
│   ├── db.js                 # SQLite bağlantısı, tablolar, ilk veriler
│   ├── config.js             # Port, veritabanı yolu, JWT anahtarı
│   ├── utils.js / constants.js
│   ├── middleware/auth.js    # Oturum (JWT) ve yönetici kontrolü
│   ├── routes/               # auth, users, owners, animals, veterinarians,
│   │                         # appointments, examinations, vaccinations,
│   │                         # payments, dashboard, reports
│   ├── test-api.js           # Uçtan uca API testi
│   └── data/vetcare.db       # Veritabanı dosyası (otomatik oluşur)
└── frontend/
    ├── vite.config.js        # /api isteklerini backend'e yönlendirir
    └── src/
        ├── App.jsx           # Sayfa yönlendirmeleri
        ├── api.js            # API istek fonksiyonu
        ├── forms.js          # Tüm formların alan tanımları
        ├── context/          # Oturum ve bildirim yönetimi
        ├── components/       # Menü, üst bar, modal, form, kartlar
        ├── hooks/            # useFetch, useCrud
        ├── pages/            # Her ekran için bir sayfa
        └── styles.css        # Tasarım (yeşil-beyaz-gri, responsive)
```

## 8. Veritabanı şeması

```
users ─────────────── (sisteme giriş yapanlar)
veterinarians ─┬──< appointments >──┐
               └──< examinations >──┤
owners ──< animals ─────────────────┤
   │          ├──< vaccinations     │
   └──< payments >── (animal_id, isteğe bağlı)
```

| Tablo | İlişkiler |
|-------|-----------|
| `owners` | 1 sahip → N hayvan, N ödeme |
| `animals` | `owner_id → owners.id` (sahibi silinemez, RESTRICT) |
| `appointments` | `animal_id → animals.id` (CASCADE), `veterinarian_id → veterinarians.id` (SET NULL) |
| `examinations` | `animal_id` (CASCADE), `veterinarian_id` (SET NULL) |
| `vaccinations` | `animal_id` (CASCADE) |
| `payments` | `owner_id` (RESTRICT), `animal_id` (SET NULL — hayvan silinse de ödeme kaydı korunur) |

Veriler `backend/data/vetcare.db` dosyasında tutulur; uygulama kapatılıp açıldığında kaybolmaz. **Yedek almak için** sunucu kapalıyken bu klasörü kopyalamanız yeterlidir.

## 9. Sık karşılaşılan sorunlar

| Sorun | Çözüm |
|-------|-------|
| `node` komutu bulunamadı | Node.js kurulumundan sonra terminali kapatıp yeniden açın. |
| "Sunucuya bağlanılamadı" | Backend çalışmıyor; `npm run dev` ile başlatın. |
| `EADDRINUSE: 5000` | 5000 portu kullanımda. Diğer sunucuyu kapatın veya `$env:PORT=5001` ile başka port kullanın (bu durumda `frontend/vite.config.js` içindeki proxy adresini de değiştirin). |
| Şifreyi unuttum | `backend/data` klasörünü silerseniz veritabanı sıfırlanır ve varsayılan yönetici yeniden oluşur (**tüm veriler silinir**). |
