// Muayene kaydı formu + yapay zekâ ön değerlendirmesi.
import { useEffect, useState } from 'react';
import { ScrollView, View, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Field, PickerField, AIBox } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { isoToTR, trToISO, todayISO, calcAge, cleanMarkdown } from '../utils/format';
import { askGemini, SYSTEM_PRE_ASSESSMENT } from '../services/gemini';

export default function ExamFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const db = useSQLiteContext();
  const [f, setF] = useState({
    animal_id: route.params?.animalId || '', exam_date: isoToTR(todayISO()), vet_name: '',
    complaint: '', diagnosis: '', treatment: '', medication: '', notes: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [ai, setAi] = useState({ text: '', loading: false, error: '' });

  const { data: animals } = useFocusLoad(() => db.getAllAsync(`
    SELECT a.*, o.full_name AS owner_name FROM animals a JOIN owners o ON o.id = a.owner_id ORDER BY a.name`), [db]);

  useEffect(() => {
    navigation.setOptions({ title: id ? 'Muayeneyi Düzenle' : 'Yeni Muayene' });
    if (!id) return;
    db.getFirstAsync('SELECT * FROM examinations WHERE id = ?', id).then((e) => {
      if (!e) return;
      const s = (v) => v || '';
      setF({ animal_id: e.animal_id, exam_date: isoToTR(e.exam_date), vet_name: s(e.vet_name), complaint: e.complaint,
        diagnosis: s(e.diagnosis), treatment: s(e.treatment), medication: s(e.medication), notes: s(e.notes) });
    });
  }, [id, db, navigation]);

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); };

  /** Yapay zekâdan şikâyete göre ön değerlendirme ister */
  const preAssess = async () => {
    const animal = (animals || []).find((a) => String(a.id) === String(f.animal_id));
    if (!animal || !f.complaint.trim()) {
      setErrors({ animal_id: !animal ? 'Önce hayvanı seçin.' : null, complaint: !f.complaint.trim() ? 'Önce şikâyeti yazın.' : null });
      return;
    }
    setAi({ text: '', loading: true, error: '' });
    try {
      const prompt = `Tür: ${animal.species}${animal.breed ? ` (${animal.breed})` : ''}\nCinsiyet: ${animal.gender}\n` +
        `Yaş: ${calcAge(animal.birth_date)}\n${animal.notes ? `Bilinen notlar: ${animal.notes}\n` : ''}Şikâyet: ${f.complaint.trim()}`;
      const text = await askGemini({ system: SYSTEM_PRE_ASSESSMENT, history: [{ role: 'user', text: prompt }] });
      setAi({ text: cleanMarkdown(text), loading: false, error: '' });
    } catch (e) {
      setAi({ text: '', loading: false, error: e.message });
    }
  };

  const save = async () => {
    const e = {};
    const dateISO = trToISO(f.exam_date);
    if (!f.animal_id) e.animal_id = 'Hayvan seçilmelidir.';
    if (!dateISO) e.exam_date = 'Tarihi GG.AA.YYYY biçiminde girin.';
    else if (dateISO > todayISO()) e.exam_date = 'Muayene tarihi ileri bir tarih olamaz.';
    if (!f.complaint.trim()) e.complaint = 'Şikâyet zorunludur.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const n = (v) => v.trim() || null;
    const values = [Number(f.animal_id), dateISO, n(f.vet_name), f.complaint.trim(), n(f.diagnosis), n(f.treatment), n(f.medication), n(f.notes)];
    setSaving(true);
    try {
      if (id) {
        await db.runAsync(`UPDATE examinations SET animal_id=?, exam_date=?, vet_name=?, complaint=?, diagnosis=?, treatment=?,
          medication=?, notes=? WHERE id=?`, ...values, id);
      } else {
        await db.runAsync(`INSERT INTO examinations (animal_id, exam_date, vet_name, complaint, diagnosis, treatment, medication, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, ...values);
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
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Muayene Tarihi" required value={f.exam_date} onChangeText={set('exam_date')}
            error={errors.exam_date} placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10} />
          <Field style={{ flex: 1 }} label="Veteriner" value={f.vet_name} onChangeText={set('vet_name')} placeholder="Dr. ..." />
        </View>
        <Field label="Şikâyet" required value={f.complaint} onChangeText={set('complaint')} error={errors.complaint}
          multiline placeholder="Ör. 2 gündür kusma ve iştahsızlık" />

        <Button title="Yapay Zekâ Ön Değerlendirme" icon="sparkles" variant="ai" small onPress={preAssess} loading={ai.loading} />
        <AIBox title="Ön Değerlendirme" {...ai} />
        {ai.text ? (
          <Button title="Notlara Ekle" icon="add" variant="light" small style={{ marginTop: 8 }}
            onPress={() => set('notes')(`${f.notes ? `${f.notes}\n\n` : ''}[AI ön değerlendirme]\n${ai.text}`)} />
        ) : null}

        <View style={{ height: 16 }} />
        <Field label="Teşhis" value={f.diagnosis} onChangeText={set('diagnosis')} multiline />
        <Field label="Uygulanan Tedavi" value={f.treatment} onChangeText={set('treatment')} multiline />
        <Field label="Kullanılan İlaç" value={f.medication} onChangeText={set('medication')} placeholder="İlaç adı, doz" />
        <Field label="Muayene Notları" value={f.notes} onChangeText={set('notes')} multiline />
        <Button title={id ? 'Değişiklikleri Kaydet' : 'Kaydet'} icon="checkmark" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
