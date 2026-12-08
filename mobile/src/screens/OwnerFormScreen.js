// Hayvan sahibi ekleme / düzenleme formu.
import { useEffect, useState } from 'react';
import { ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Field } from '../components/ui';
import { EMAIL_RE, PHONE_RE } from '../utils/format';

export default function OwnerFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const db = useSQLiteContext();
  const [f, setF] = useState({ full_name: '', phone: '', email: '', address: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Sahibi Düzenle' : 'Yeni Hayvan Sahibi' });
    if (!id) return;
    db.getFirstAsync('SELECT * FROM owners WHERE id = ?', id).then((o) => {
      if (o) setF({ full_name: o.full_name, phone: o.phone, email: o.email || '', address: o.address || '' });
    });
  }, [id, db, navigation]);

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); };

  const save = async () => {
    const e = {};
    if (f.full_name.trim().length < 3) e.full_name = 'Ad soyad en az 3 karakter olmalıdır.';
    if (!PHONE_RE.test(f.phone.trim())) e.phone = 'Geçerli bir telefon numarası girin (ör. 0532 123 45 67).';
    if (f.email.trim() && !EMAIL_RE.test(f.email.trim())) e.email = 'Geçerli bir e-posta adresi girin.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const values = [f.full_name.trim(), f.phone.trim(), f.email.trim() || null, f.address.trim() || null];
    setSaving(true);
    try {
      if (id) await db.runAsync('UPDATE owners SET full_name=?, phone=?, email=?, address=? WHERE id=?', ...values, id);
      else await db.runAsync('INSERT INTO owners (full_name, phone, email, address) VALUES (?, ?, ?, ?)', ...values);
      navigation.goBack();
    } catch (err) {
      setSaving(false);
      Alert.alert('Kaydedilemedi', err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Field label="Ad Soyad" required value={f.full_name} onChangeText={set('full_name')} error={errors.full_name} autoCapitalize="words" />
        <Field label="Telefon" required value={f.phone} onChangeText={set('phone')} error={errors.phone}
          keyboardType="phone-pad" placeholder="0532 123 45 67" />
        <Field label="E-posta" value={f.email} onChangeText={set('email')} error={errors.email}
          keyboardType="email-address" autoCapitalize="none" placeholder="ornek@mail.com" />
        <Field label="Adres" value={f.address} onChangeText={set('address')} multiline />
        <Button title={id ? 'Değişiklikleri Kaydet' : 'Kaydet'} icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
