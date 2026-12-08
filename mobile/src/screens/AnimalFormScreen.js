// Hayvan ekleme / düzenleme formu.
import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Button, Field, ChipSelect, PickerField } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { SPECIES, GENDERS } from '../constants';
import { isoToTR, trToISO, todayISO } from '../utils/format';

const EMPTY = { name: '', species: 'Kedi', breed: '', gender: 'Bilinmiyor', birth: '', color: '', microchip_no: '', notes: '', owner_id: '' };

export default function AnimalFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const db = useSQLiteContext();
  const [f, setF] = useState({ ...EMPTY, owner_id: route.params?.ownerId || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Sahip listesi her odaklanmada yenilenir (yeni sahip eklenip dönülürse görünsün)
  const { data: owners } = useFocusLoad(() => db.getAllAsync('SELECT id, full_name, phone FROM owners ORDER BY full_name'), [db]);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Hayvanı Düzenle' : 'Yeni Hayvan' });
    if (!id) return;
    db.getFirstAsync('SELECT * FROM animals WHERE id = ?', id).then((a) => {
      if (a) setF({ ...a, birth: isoToTR(a.birth_date), breed: a.breed || '', color: a.color || '', microchip_no: a.microchip_no || '', notes: a.notes || '' });
    });
  }, [id, db, navigation]);

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); };

  const save = async () => {
    const e = {};
    const birthISO = f.birth.trim() ? trToISO(f.birth) : null;
    if (!f.name.trim()) e.name = 'Hayvan adı zorunludur.';
    if (!f.species.trim()) e.species = 'Tür zorunludur.';
    if (!f.owner_id) e.owner_id = 'Hayvan sahibi seçilmelidir.';
    if (f.birth.trim() && !birthISO) e.birth = 'Tarihi GG.AA.YYYY biçiminde girin.';
    else if (birthISO && birthISO > todayISO()) e.birth = 'Doğum tarihi ileri bir tarih olamaz.';
    if (f.microchip_no.trim() && !/^[0-9A-Za-z]{9,20}$/.test(f.microchip_no.trim())) e.microchip_no = '9-20 karakter harf/rakam olmalıdır.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const values = [Number(f.owner_id), f.name.trim(), f.species.trim(), f.breed.trim() || null, f.gender, birthISO,
      f.color.trim() || null, f.microchip_no.trim() || null, f.notes.trim() || null];
    setSaving(true);
    try {
      if (id) {
        await db.runAsync(`UPDATE animals SET owner_id=?, name=?, species=?, breed=?, gender=?, birth_date=?, color=?,
          microchip_no=?, notes=? WHERE id=?`, ...values, id);
      } else {
        await db.runAsync(`INSERT INTO animals (owner_id, name, species, breed, gender, birth_date, color, microchip_no, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, ...values);
      }
      navigation.goBack();
    } catch (err) {
      setSaving(false);
      if (/UNIQUE/i.test(err.message)) setErrors({ microchip_no: 'Bu mikroçip numarası başka bir hayvana kayıtlı.' });
      else Alert.alert('Kaydedilemedi', err.message);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Field label="Hayvan Adı" required value={f.name} onChangeText={set('name')} error={errors.name} placeholder="Ör. Pamuk" />
        <ChipSelect label="Tür" required options={SPECIES} value={f.species} onChange={set('species')} error={errors.species} />
        <Field label="Irk" value={f.breed} onChangeText={set('breed')} placeholder="Ör. Tekir" />
        <ChipSelect label="Cinsiyet" required options={GENDERS} value={f.gender} onChange={set('gender')} />
        <Field label="Doğum Tarihi" value={f.birth} onChangeText={set('birth')} error={errors.birth}
          placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Field label="Renk" value={f.color} onChangeText={set('color')} />
        <Field label="Mikroçip Numarası" value={f.microchip_no} onChangeText={set('microchip_no')} error={errors.microchip_no}
          placeholder="15 haneli numara" autoCapitalize="characters" />
        <PickerField label="Hayvan Sahibi" required value={f.owner_id} onChange={set('owner_id')} error={errors.owner_id}
          options={(owners || []).map((o) => ({ value: o.id, label: o.full_name, sub: o.phone }))} />
        <Text style={{ color: colors.primary, fontWeight: '700', marginTop: -6, marginBottom: 14 }}
          onPress={() => navigation.navigate('OwnerForm')}>+ Yeni hayvan sahibi ekle</Text>
        <Field label="Özel Notlar" value={f.notes} onChangeText={set('notes')} multiline placeholder="Alerjiler, kronik hastalıklar..." />
        <View style={{ marginTop: 6 }}>
          <Button title={id ? 'Değişiklikleri Kaydet' : 'Kaydet'} icon="checkmark" onPress={save} loading={saving} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
