// Aşı kaydı formu. Aynı aşının yeni dozu girilince önceki dozun takibi kapanır.
import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Button, Field, ChipSelect, PickerField } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { VACCINATION_STATUSES, VACCINES } from '../constants';
import { isoToTR, trToISO, todayISO, addDays, addMonths } from '../utils/format';

export default function VaccineFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const db = useSQLiteContext();
  const [f, setF] = useState({
    animal_id: route.params?.animalId || '', vaccine_name: '', applied: isoToTR(todayISO()), next: '', status: 'Uygulandı', description: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const { data: animals } = useFocusLoad(() => db.getAllAsync(`
    SELECT a.id, a.name, a.species, o.full_name AS owner_name FROM animals a
    JOIN owners o ON o.id = a.owner_id ORDER BY a.name`), [db]);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Aşıyı Düzenle' : 'Yeni Aşı Kaydı' });
    if (!id) return;
    db.getFirstAsync('SELECT * FROM vaccinations WHERE id = ?', id).then((v) => {
      if (v) setF({ animal_id: v.animal_id, vaccine_name: v.vaccine_name, applied: isoToTR(v.applied_date),
        next: isoToTR(v.next_date), status: v.status, description: v.description || '' });
    });
  }, [id, db, navigation]);

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); };

  /** "Sonraki aşı" için hızlı seçim: uygulama tarihine ekler */
  const quickNext = (fn) => {
    const base = trToISO(f.applied) || todayISO();
    set('next')(isoToTR(fn(base)));
  };

  const save = async () => {
    const e = {};
    const appliedISO = trToISO(f.applied);
    const nextISO = f.next.trim() ? trToISO(f.next) : null;
    if (!f.animal_id) e.animal_id = 'Hayvan seçilmelidir.';
    if (!f.vaccine_name.trim()) e.vaccine_name = 'Aşı adı zorunludur.';
    if (!appliedISO) e.applied = 'Tarihi GG.AA.YYYY biçiminde girin.';
    else if (appliedISO > todayISO()) e.applied = 'Uygulama tarihi ileri bir tarih olamaz.';
    if (f.next.trim() && !nextISO) e.next = 'Tarihi GG.AA.YYYY biçiminde girin.';
    else if (nextISO && appliedISO && nextISO <= appliedISO) e.next = 'Sonraki tarih, uygulama tarihinden sonra olmalıdır.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const values = [Number(f.animal_id), f.vaccine_name.trim(), appliedISO, nextISO, f.status, f.description.trim() || null];
    setSaving(true);
    try {
      if (id) {
        await db.runAsync(`UPDATE vaccinations SET animal_id=?, vaccine_name=?, applied_date=?, next_date=?, status=?, description=?
          WHERE id=?`, ...values, id);
      } else {
        await db.withTransactionAsync(async () => {
          if (f.status === 'Uygulandı') {
            await db.runAsync(`UPDATE vaccinations SET status = 'Tamamlandı'
              WHERE animal_id = ? AND vaccine_name = ? AND status = 'Uygulandı' AND applied_date <= ?`,
            Number(f.animal_id), f.vaccine_name.trim(), appliedISO);
          }
          await db.runAsync(`INSERT INTO vaccinations (animal_id, vaccine_name, applied_date, next_date, status, description)
            VALUES (?, ?, ?, ?, ?, ?)`, ...values);
        });
      }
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
          disabled={!!route.params?.animalId}
          options={(animals || []).map((a) => ({ value: a.id, label: `${a.name} (${a.species})`, sub: a.owner_name }))} />
        <Field label="Aşı Adı" required value={f.vaccine_name} onChangeText={set('vaccine_name')} error={errors.vaccine_name} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: -6, marginBottom: 14 }}>
          {VACCINES.map((v) => (
            <Text key={v} onPress={() => set('vaccine_name')(v)} style={{ color: colors.primary, fontWeight: '600', paddingVertical: 3, marginRight: 12 }}>
              + {v}
            </Text>
          ))}
        </View>
        <Field label="Uygulama Tarihi" required value={f.applied} onChangeText={set('applied')} error={errors.applied}
          placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Field label="Sonraki Aşı Tarihi" value={f.next} onChangeText={set('next')} error={errors.next}
          placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 14 }}>
          {[['+21 gün', (b) => addDays(b, 21)], ['+1 ay', (b) => addMonths(b, 1)], ['+6 ay', (b) => addMonths(b, 6)], ['+1 yıl', (b) => addMonths(b, 12)]]
            .map(([label, fn]) => (
              <Button key={label} title={label} variant="light" small onPress={() => quickNext(fn)} />
            ))}
        </View>
        <ChipSelect label="Aşı Durumu" required options={VACCINATION_STATUSES} value={f.status} onChange={set('status')} />
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: -8, marginBottom: 14 }}>
          "Uygulandı" seçili aşılar sonraki tarihe göre takip edilir ve hatırlatılır.
        </Text>
        <Field label="Açıklama" value={f.description} onChangeText={set('description')} multiline />
        <Button title={id ? 'Değişiklikleri Kaydet' : 'Kaydet'} icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
