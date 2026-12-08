// Randevu oluşturma / düzenleme formu.
import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Button, Field, ChipSelect, PickerField } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { APPOINTMENT_STATUSES, APPOINTMENT_REASONS } from '../constants';
import { isoToTR, trToISO, todayISO, isTime } from '../utils/format';

export default function AppointmentFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const db = useSQLiteContext();
  const [f, setF] = useState({
    animal_id: route.params?.animalId || '', date: isoToTR(todayISO()), time: '09:00', reason: '', vet_name: '', status: 'Bekliyor',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const { data: animals } = useFocusLoad(() => db.getAllAsync(`
    SELECT a.id, a.name, a.species, o.full_name AS owner_name FROM animals a
    JOIN owners o ON o.id = a.owner_id ORDER BY a.name`), [db]);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Randevuyu Düzenle' : 'Yeni Randevu' });
    if (!id) return;
    db.getFirstAsync('SELECT * FROM appointments WHERE id = ?', id).then((a) => {
      if (a) setF({ animal_id: a.animal_id, date: isoToTR(a.date), time: a.time, reason: a.reason, vet_name: a.vet_name || '', status: a.status });
    });
  }, [id, db, navigation]);

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); };

  const save = async () => {
    const e = {};
    const dateISO = trToISO(f.date);
    if (!f.animal_id) e.animal_id = 'Hayvan seçilmelidir.';
    if (!dateISO) e.date = 'Tarihi GG.AA.YYYY biçiminde girin.';
    if (!isTime(f.time)) e.time = 'Saati SS:DD biçiminde girin (ör. 14:30).';
    if (!f.reason.trim()) e.reason = 'Randevu nedeni zorunludur.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      // Aynı veterinerin aynı tarih ve saatte başka aktif randevusu var mı?
      if (f.vet_name.trim() && f.status !== 'İptal edildi') {
        const conflict = await db.getFirstAsync(`SELECT id FROM appointments WHERE vet_name = ? AND date = ? AND time = ?
          AND status != 'İptal edildi' AND id != ?`, f.vet_name.trim(), dateISO, f.time.trim(), id || 0);
        if (conflict) {
          setSaving(false);
          setErrors({ time: 'Bu veterinerin bu tarih ve saatte başka bir randevusu var.' });
          return;
        }
      }
      const values = [Number(f.animal_id), dateISO, f.time.trim(), f.reason.trim(), f.vet_name.trim() || null, f.status];
      if (id) await db.runAsync('UPDATE appointments SET animal_id=?, date=?, time=?, reason=?, vet_name=?, status=? WHERE id=?', ...values, id);
      else await db.runAsync('INSERT INTO appointments (animal_id, date, time, reason, vet_name, status) VALUES (?, ?, ?, ?, ?, ?)', ...values);
      navigation.goBack();
    } catch (err) {
      setSaving(false);
      Alert.alert('Kaydedilemedi', err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <PickerField label="Hayvan" required value={f.animal_id} onChange={set('animal_id')} error={errors.animal_id}
          options={(animals || []).map((a) => ({ value: a.id, label: `${a.name} (${a.species})`, sub: a.owner_name }))} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Tarih" required value={f.date} onChangeText={set('date')} error={errors.date}
            placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10} />
          <Field style={{ flex: 1 }} label="Saat" required value={f.time} onChangeText={set('time')} error={errors.time}
            placeholder="SS:DD" keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
        <Field label="Randevu Nedeni" required value={f.reason} onChangeText={set('reason')} error={errors.reason} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -6, marginBottom: 14 }}>
          {APPOINTMENT_REASONS.map((r) => (
            <Text key={r} onPress={() => set('reason')(r)} style={{ color: colors.primary, fontWeight: '600', paddingVertical: 3, marginRight: 8 }}>
              + {r}
            </Text>
          ))}
        </View>
        <Field label="Veteriner" value={f.vet_name} onChangeText={set('vet_name')} placeholder="Ör. Dr. Ayşe Yılmaz" />
        <ChipSelect label="Durum" required options={APPOINTMENT_STATUSES} value={f.status} onChange={set('status')} />
        <Button title={id ? 'Değişiklikleri Kaydet' : 'Randevu Oluştur'} icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
