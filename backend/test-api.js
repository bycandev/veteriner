// API ve veritabanı işlemlerini uçtan uca test eden betik.
// Kullanım: önce sunucuyu başlatın (npm run dev), sonra başka bir terminalde: npm test
// Betik kendi eklediği test kayıtlarını en sonda siler.
const BASE = process.env.API_URL || 'http://localhost:5000/api';
const USER = process.env.TEST_USER || 'admin';
const PASS = process.env.TEST_PASS || 'admin123';

let token = '';
let passed = 0;
let failed = 0;

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* boş yanıt */ }
  return { status: res.status, data };
}

function expect(name, condition, detail = '') {
  if (condition) { passed++; console.log(`  ✔ ${name}`); }
  else { failed++; console.log(`  ✘ ${name} ${detail}`); }
}

const today = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();

async function main() {
  console.log(`\nVetCare API testi → ${BASE}\n`);

  console.log('1) Giriş ve güvenlik');
  let r = await call('GET', '/animals');
  expect('Giriş yapmadan veri alınamıyor (401)', r.status === 401);
  r = await call('POST', '/auth/login', { username: USER, password: 'yanlis-sifre' });
  expect('Hatalı şifre reddediliyor (401)', r.status === 401, JSON.stringify(r.data));
  r = await call('POST', '/auth/login', { username: USER, password: PASS });
  expect('Doğru bilgilerle giriş yapılıyor', r.status === 200 && r.data?.token, JSON.stringify(r.data));
  token = r.data?.token;
  if (!token) throw new Error('Giriş yapılamadı, test durduruldu.');
  r = await call('GET', '/auth/me');
  expect('Oturum bilgisi okunuyor', r.status === 200 && r.data.user.username === USER);

  console.log('\n2) Hayvan sahibi');
  r = await call('POST', '/owners', { full_name: 'A', phone: '123' });
  expect('Geçersiz veri reddediliyor (400)', r.status === 400);
  r = await call('POST', '/owners', { full_name: 'Test Sahibi', phone: '0500 000 00 00', email: 'test@example.com', address: 'Test adresi' });
  expect('Sahip eklendi', r.status === 201 && r.data.id, JSON.stringify(r.data));
  const ownerId = r.data.id;
  r = await call('PUT', `/owners/${ownerId}`, { full_name: 'Test Sahibi Güncel', phone: '0500 000 00 01' });
  expect('Sahip güncellendi', r.status === 200 && r.data.full_name === 'Test Sahibi Güncel');

  console.log('\n3) Hayvan');
  r = await call('POST', '/animals', { name: 'Testcan', species: 'Kedi', gender: 'Erkek', owner_id: ownerId, birth_date: '2022-01-01', microchip_no: 'TEST000000001' });
  expect('Hayvan eklendi', r.status === 201 && r.data.id, JSON.stringify(r.data));
  const animalId = r.data.id;
  r = await call('POST', '/animals', { name: 'Kopya', species: 'Kedi', owner_id: ownerId, microchip_no: 'TEST000000001' });
  expect('Aynı mikroçip numarası reddediliyor (409)', r.status === 409);
  r = await call('PUT', `/animals/${animalId}`, { name: 'Testcan', species: 'Kedi', breed: 'Tekir', gender: 'Erkek', owner_id: ownerId, microchip_no: 'TEST000000001' });
  expect('Hayvan güncellendi', r.status === 200 && r.data.breed === 'Tekir');

  console.log('\n4) Veteriner');
  r = await call('POST', '/veterinarians', { full_name: 'Dr. Test Hekim', specialty: 'Dahiliye' });
  expect('Veteriner eklendi', r.status === 201);
  const vetId = r.data.id;

  console.log('\n5) Randevu');
  r = await call('POST', '/appointments', { animal_id: animalId, veterinarian_id: vetId, date: today, time: '23:30', reason: 'Test randevusu' });
  expect('Randevu eklendi', r.status === 201 && r.data.status === 'Bekliyor', JSON.stringify(r.data));
  const apptId = r.data.id;
  r = await call('POST', '/appointments', { animal_id: animalId, veterinarian_id: vetId, date: today, time: '23:30', reason: 'Çakışan' });
  expect('Çakışan randevu reddediliyor (409)', r.status === 409);
  r = await call('PATCH', `/appointments/${apptId}/status`, { status: 'Tamamlandı' });
  expect('Randevu durumu değişti', r.status === 200 && r.data.status === 'Tamamlandı');

  console.log('\n6) Muayene');
  r = await call('POST', '/examinations', { animal_id: animalId, veterinarian_id: vetId, exam_date: today, complaint: 'Test şikâyeti', diagnosis: 'Test teşhisi', medication: 'Test ilacı' });
  expect('Muayene eklendi', r.status === 201);
  const examId = r.data.id;

  console.log('\n7) Aşı');
  r = await call('POST', '/vaccinations', { animal_id: animalId, vaccine_name: 'Test Aşısı', applied_date: today, next_date: '2000-01-01' });
  expect('Geçmiş "sonraki tarih" reddediliyor (400)', r.status === 400);
  const next = new Date(); next.setDate(next.getDate() + 10);
  const nextISO = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  r = await call('POST', '/vaccinations', { animal_id: animalId, vaccine_name: 'Test Aşısı', applied_date: today, next_date: nextISO });
  expect('Aşı eklendi ve "yaklaşan" olarak işaretlendi', r.status === 201 && r.data.due_state === 'upcoming', JSON.stringify(r.data));
  r = await call('GET', '/vaccinations?filter=upcoming');
  expect('Yaklaşan aşılar listesinde görünüyor', r.status === 200 && r.data.some((v) => v.animal_id === animalId));

  console.log('\n8) Ödeme');
  r = await call('POST', '/payments', { owner_id: ownerId, animal_id: animalId, transaction_type: 'Muayene', amount: -5, payment_method: 'Nakit' });
  expect('Negatif tutar reddediliyor (400)', r.status === 400);
  const before = (await call('GET', '/payments/summary')).data.today.total;
  r = await call('POST', '/payments', { owner_id: ownerId, animal_id: animalId, transaction_type: 'Muayene', amount: '250,50', payment_date: today, payment_method: 'Nakit' });
  expect('Ödeme eklendi', r.status === 201 && r.data.amount === 250.5, JSON.stringify(r.data));
  const after = (await call('GET', '/payments/summary')).data.today.total;
  expect('Günlük gelir özeti güncellendi', Math.abs(after - before - 250.5) < 0.001, `${before} → ${after}`);

  console.log('\n9) İlişkiler, panel ve raporlar');
  r = await call('GET', `/animals/${animalId}`);
  expect('Hayvan detayında tüm geçmiş var', r.data.examinations.length === 1 && r.data.vaccinations.length === 1 && r.data.appointments.length === 1 && r.data.payments.length === 1);
  r = await call('DELETE', `/owners/${ownerId}`);
  expect('Hayvanı olan sahip silinemiyor (409)', r.status === 409);
  r = await call('GET', '/dashboard');
  expect('Panel istatistikleri geliyor', r.status === 200 && typeof r.data.stats.total_animals === 'number');
  for (const type of ['animals', 'appointments', 'vaccinations', 'examinations', 'income']) {
    r = await call('GET', `/reports/${type}?start=${today}&end=${today}`);
    expect(`Rapor: ${type}`, r.status === 200 && Array.isArray(r.data.rows));
  }

  console.log('\n10) Temizlik (test kayıtları siliniyor)');
  const pays = (await call('GET', `/payments?owner_id=${ownerId}`)).data;
  for (const p of pays) await call('DELETE', `/payments/${p.id}`);
  r = await call('DELETE', `/examinations/${examId}`);
  expect('Muayene silindi', r.status === 200);
  r = await call('DELETE', `/animals/${animalId}`);
  expect('Hayvan silindi (randevu ve aşılarıyla birlikte)', r.status === 200);
  r = await call('GET', `/appointments/${apptId}`);
  expect('Bağlı randevu da silindi (CASCADE)', r.status === 404);
  r = await call('DELETE', `/owners/${ownerId}`);
  expect('Sahip silindi', r.status === 200);
  r = await call('DELETE', `/veterinarians/${vetId}`);
  expect('Veteriner silindi', r.status === 200);

  console.log(`\nSonuç: ${passed} başarılı, ${failed} başarısız\n`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('\nTest çalıştırılamadı:', err.message);
  console.error('Sunucunun çalıştığından emin olun (npm run dev).');
  process.exit(1);
});
