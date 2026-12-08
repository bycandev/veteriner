// Uygulama ayarları.
// JWT (oturum anahtarı) için gizli anahtar ilk çalıştırmada rastgele üretilir
// ve data klasörüne kaydedilir; böylece sunucu yeniden başlasa da oturumlar geçerli kalır.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const SECRET_FILE = path.join(DATA_DIR, '.jwt_secret');

function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (fs.existsSync(SECRET_FILE)) return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, secret, 'utf8');
  return secret;
}

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  DATA_DIR,
  DB_FILE: path.join(DATA_DIR, 'vetcare.db'),
  JWT_SECRET: loadSecret(),
  JWT_EXPIRES_IN: '8h',
  // İlk kurulumda örnek (demo) veriler eklensin mi? Kapatmak için: SEED_DEMO=false
  SEED_DEMO: process.env.SEED_DEMO !== 'false',
};
