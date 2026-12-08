// Hayvan detayı: bilgiler, sahibi, muayene geçmişi, aşılar, randevular ve yapay zekâ sağlık özeti.
import { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Linking } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { Card, Button, Badge, DueBadge, Empty, SectionHeader, IconButton, AIBox } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { calcAge, isoToTR, dueState, cleanMarkdown } from '../utils/format';
import { askGemini, SYSTEM_SUMMARY } from '../services/gemini';
import { buildAnimalContext } from '../services/animalContext';

export default function AnimalDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const db = useSQLiteContext();
  const [ai, setAi] = useState({ text: '', loading: false, error: '' });

  const { data, reload } = useFocusLoad(async () => {
    const animal = await db.getFirstAsync('SELECT * FROM animals WHERE id = ?', id);
    if (!animal) return { animal: null };
    return {
      animal,
      owner: await db.getFirstAsync('SELECT * FROM owners WHERE id = ?', animal.owner_id),
      exams: await db.getAllAsync('SELECT * FROM examinations WHERE animal_id = ? ORDER BY exam_date DESC, id DESC', id),
      vaccs: await db.getAllAsync('SELECT * FROM vaccinations WHERE animal_id = ? ORDER BY applied_date DESC, id DESC', id),
      appts: await db.getAllAsync('SELECT * FROM appointments WHERE animal_id = ? ORDER BY date DESC, time DESC', id),
    };
  }, [db, id]);

  if (!data) return null;
  if (!data.animal) return <Empty text="Bu hayvan kaydı bulunamadı (silinmiş olabilir)." />;
  const { animal, owner, exams, vaccs, appts } = data;

  const confirmDelete = (title, message, sql, after) => {
    Alert.alert(title, message, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil', style: 'destructive', onPress: async () => {
          try {
            await db.runAsync(sql, ...after.params);
            after.done();
          } catch (e) {
            Alert.alert('Hata', e.message);
          }
        },
      },
    ]);
  };

  const deleteAnimal = () => confirmDelete(
    'Hayvanı sil',
    `"${animal.name}" ve ona ait tüm muayene, aşı ve randevu kayıtları silinecek. Bu işlem geri alınamaz.`,
    'DELETE FROM animals WHERE id = ?',
    { params: [id], done: () => navigation.goBack() },
  );

  const deleteRow = (table, rowId, label) => confirmDelete(
    `${label} sil`, `Bu ${label.toLocaleLowerCase('tr-TR')} kaydı silinecek.`,
    `DELETE FROM ${table} WHERE id = ?`, { params: [rowId], done: reload },
  );

  const summarize = async () => {
    setAi({ text: '', loading: true, error: '' });
    try {
      const ctx = await buildAnimalContext(db, id);
      const text = await askGemini({
        system: SYSTEM_SUMMARY,
        history: [{ role: 'user', text: `${ctx}\n\nBu hastanın sağlık özetini hazırla.` }],
      });
      setAi({ text: cleanMarkdown(text), loading: false, error: '' });
    } catch (e) {
      setAi({ text: '', loading: false, error: e.message });
    }
  };

  const info = [
    ['Tür', animal.species], ['Irk', animal.breed], ['Cinsiyet', animal.gender],
    ['Yaş', calcAge(animal.birth_date)], ['Doğum', isoToTR(animal.birth_date)], ['Renk', animal.color],
    ['Mikroçip', animal.microchip_no], ['Kayıt', isoToTR(animal.created_at)],
  ];

  return (
    <ScrollView contentContainerStyle={st.container}>
      <Card>
        <View style={st.head}>
          <View style={st.avatar}><Ionicons name="paw" size={30} color="#fff" /></View>
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{animal.name}</Text>
            <Text style={st.sub}>{animal.species}{animal.breed ? ` • ${animal.breed}` : ''}</Text>
          </View>
          <IconButton name="create-outline" label="Düzenle" color={colors.primary}
            onPress={() => navigation.navigate('AnimalForm', { id })} />
          <IconButton name="trash-outline" label="Sil" color={colors.red} onPress={deleteAnimal} />
        </View>
        <View style={st.infoGrid}>
          {info.map(([k, v]) => (
            <View key={k} style={st.infoItem}>
              <Text style={st.infoKey}>{k}</Text>
              <Text style={st.infoVal}>{v || '-'}</Text>
            </View>
          ))}
        </View>
        {animal.notes ? <View style={st.note}><Text style={st.noteTitle}>Özel Notlar</Text><Text>{animal.notes}</Text></View> : null}
      </Card>

      {owner && (
        <Card style={{ marginTop: 12 }}>
          <Text style={st.ownerLabel}>Hayvan Sahibi</Text>
          <Text style={st.ownerName}>{owner.full_name}</Text>
          <Text style={st.link} onPress={() => Linking.openURL(`tel:${owner.phone.replace(/\s/g, '')}`)}>
            <Ionicons name="call-outline" size={14} /> {owner.phone}
          </Text>
          {owner.email ? <Text style={st.sub}><Ionicons name="mail-outline" size={14} /> {owner.email}</Text> : null}
        </Card>
      )}

      {/* Yapay zekâ */}
      <Card style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Sağlık Özeti" icon="sparkles" variant="ai" small style={{ flex: 1 }}
            loading={ai.loading} onPress={summarize} />
          <Button title="Asistana Sor" icon="chatbubbles-outline" variant="light" small style={{ flex: 1 }}
            onPress={() => navigation.navigate('Tabs', { screen: 'Assistant', params: { animalId: id } })} />
        </View>
        <AIBox title="Yapay Zekâ Sağlık Özeti" {...ai} />
      </Card>

      <SectionHeader title={`Muayene Geçmişi (${exams.length})`} actionLabel="Ekle" icon="add"
        onAction={() => navigation.navigate('ExamForm', { animalId: id })} />
      {exams.length === 0 ? <Card><Empty text="Muayene kaydı yok." icon="clipboard-outline" /></Card> :
        exams.map((e) => (
          <Card key={e.id} style={st.timeline} onPress={() => navigation.navigate('ExamForm', { id: e.id })}>
            <View style={st.rowHead}>
              <Text style={st.date}>{isoToTR(e.exam_date)}</Text>
              <Text style={[st.sub, { flex: 1 }]} numberOfLines={1}>{e.vet_name || ''}</Text>
              <IconButton name="trash-outline" color={colors.red} label="Sil" onPress={() => deleteRow('examinations', e.id, 'Muayene')} />
            </View>
            <Text style={st.line}><Text style={st.b}>Şikâyet: </Text>{e.complaint}</Text>
            {e.diagnosis ? <Text style={st.line}><Text style={st.b}>Teşhis: </Text>{e.diagnosis}</Text> : null}
            {e.treatment ? <Text style={st.line}><Text style={st.b}>Tedavi: </Text>{e.treatment}</Text> : null}
            {e.medication ? <Text style={st.line}><Text style={st.b}>İlaç: </Text>{e.medication}</Text> : null}
          </Card>
        ))}

      <SectionHeader title={`Aşılar (${vaccs.length})`} actionLabel="Ekle" icon="add"
        onAction={() => navigation.navigate('VaccineForm', { animalId: id })} />
      {vaccs.length === 0 ? <Card><Empty text="Aşı kaydı yok." icon="medkit-outline" /></Card> :
        <Card style={{ paddingVertical: 4 }}>
          {vaccs.map((v, i) => (
            <View key={v.id} style={[st.listRow, i > 0 && st.border]}>
              <View style={{ flex: 1 }}>
                <Text style={st.b} onPress={() => navigation.navigate('VaccineForm', { id: v.id })}>{v.vaccine_name}</Text>
                <Text style={st.sub}>{isoToTR(v.applied_date)} → {v.next_date ? isoToTR(v.next_date) : '-'}</Text>
              </View>
              <DueBadge v={v} due={dueState(v)} />
              <IconButton name="trash-outline" color={colors.red} label="Sil" onPress={() => deleteRow('vaccinations', v.id, 'Aşı')} />
            </View>
          ))}
        </Card>}

      <SectionHeader title={`Randevular (${appts.length})`} actionLabel="Ekle" icon="add"
        onAction={() => navigation.navigate('AppointmentForm', { animalId: id })} />
      {appts.length === 0 ? <Card><Empty text="Randevu kaydı yok." icon="calendar-outline" /></Card> :
        <Card style={{ paddingVertical: 4 }}>
          {appts.map((a, i) => (
            <View key={a.id} style={[st.listRow, i > 0 && st.border]}>
              <View style={{ flex: 1 }}>
                <Text style={st.b} onPress={() => navigation.navigate('AppointmentForm', { id: a.id })}>
                  {isoToTR(a.date)} {a.time}
                </Text>
                <Text style={st.sub} numberOfLines={1}>{a.reason}</Text>
              </View>
              <Badge text={a.status} />
              <IconButton name="trash-outline" color={colors.red} label="Sil" onPress={() => deleteRow('appointments', a.id, 'Randevu')} />
            </View>
          ))}
        </Card>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  avatar: { width: 58, height: 58, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  infoItem: { width: '48.5%', backgroundColor: colors.bg, borderRadius: 10, padding: 10 },
  infoKey: { fontSize: 11.5, color: colors.muted, fontWeight: '700' },
  infoVal: { fontWeight: '700', color: colors.text, marginTop: 2 },
  note: { marginTop: 12, backgroundColor: '#fffbeb', borderColor: '#fde68a', borderWidth: 1, borderRadius: 10, padding: 12 },
  noteTitle: { fontWeight: '700', marginBottom: 4 },
  ownerLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  ownerName: { fontSize: 17, fontWeight: '800', color: colors.text, marginVertical: 4 },
  link: { color: colors.primary, fontWeight: '700', marginTop: 2 },
  timeline: { marginBottom: 10, borderLeftWidth: 4, borderLeftColor: colors.primary, borderRadius: radius },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  date: { fontWeight: '800', color: colors.primaryDeep },
  line: { color: colors.text, marginTop: 3, lineHeight: 20 },
  b: { fontWeight: '700', color: colors.text },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  border: { borderTopWidth: 1, borderTopColor: colors.border },
});
