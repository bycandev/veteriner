// VetCare API sunucusu - uygulamanın giriş noktası.
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { PORT } = require('./config');
require('./db'); // Veritabanını hazırla (tablolar + ilk veriler)
const { auth } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Sunucu durumu (giriş gerektirmez)
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Giriş işlemleri (login herkese açık, diğerleri kendi içinde korunur)
app.use('/api/auth', require('./routes/auth'));

// Aşağıdaki tüm rotalar giriş yapmış kullanıcı gerektirir
app.use('/api/dashboard', auth, require('./routes/dashboard'));
app.use('/api/owners', auth, require('./routes/owners'));
app.use('/api/animals', auth, require('./routes/animals'));
app.use('/api/veterinarians', auth, require('./routes/veterinarians'));
app.use('/api/appointments', auth, require('./routes/appointments'));
app.use('/api/examinations', auth, require('./routes/examinations'));
app.use('/api/vaccinations', auth, require('./routes/vaccinations'));
app.use('/api/payments', auth, require('./routes/payments'));
app.use('/api/reports', auth, require('./routes/reports'));
app.use('/api/users', auth, require('./routes/users'));

// Bilinmeyen API adresi
app.use('/api', (req, res) => res.status(404).json({ message: 'İstenen API adresi bulunamadı.' }));

// Frontend derlenmişse (npm run build) onu da bu sunucudan yayınla
const distDir = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Merkezi hata yakalayıcı: tüm hatalar burada anlaşılır mesajlara çevrilir
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const msg = String(err.message || '');
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Gönderilen veri okunamadı (geçersiz JSON).' });
  }
  if (msg.includes('UNIQUE constraint failed: animals.microchip_no')) {
    return res.status(409).json({ message: 'Bu mikroçip numarası başka bir hayvana kayıtlı.' });
  }
  if (msg.includes('UNIQUE constraint failed: users.username')) {
    return res.status(409).json({ message: 'Bu kullanıcı adı zaten kullanılıyor.' });
  }
  if (msg.includes('FOREIGN KEY constraint failed')) {
    return res.status(409).json({ message: 'Bu kayıt başka kayıtlarla ilişkili olduğu için işlem yapılamadı.' });
  }
  if (msg.includes('CHECK constraint failed')) {
    return res.status(400).json({ message: 'Girilen değerlerden biri geçerli değil.' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error('Sunucu hatası:', err);
  res.status(status).json({ message: status >= 500 ? 'Sunucuda beklenmeyen bir hata oluştu.' : msg });
});

app.listen(PORT, () => {
  console.log(`✔ VetCare API çalışıyor: http://localhost:${PORT}`);
  if (fs.existsSync(distDir)) console.log(`✔ Uygulama arayüzü: http://localhost:${PORT}`);
});
