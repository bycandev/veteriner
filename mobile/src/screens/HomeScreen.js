// Ana sayfa: istatistikler, bugünkü randevular, aşı hatırlatmaları ve hızlı işlemler.
import { ScrollView, View, Text, StyleSheet, RefreshControl, Pressable } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { Card, Badge, DueBadge, Empty, SectionHeader } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { todayISO, addDays, formatLongDate, isoToTR, dueState } from '../utils/format';

function Stat({ icon, label, value, sub, tone, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.stat, pressed && { opacity: 0.85 }]}>
      <View style={[st.statIcon, { backgroundColor: tone[0] }]}><Ionicons name={icon} size={20} color={tone[1]} /></View>
      <Text style={st.statValue}>{value}</Text>
      <Text style={st.statLabel}>{label}</Text>
      {sub ? <Text style={[st.statSub, sub.warn && { color: colors.red, fontWeight: '700' }]}>{sub.text}</Text> : null}
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const db = useSQLiteContext();
  const { data, refresh, refreshing, error } = useFocusLoad(async () => {
    const t = todayISO();
    const in30 = addDays(t, 30);
    const count = async (sql, ...p) => (await db.getFirstAsync(sql, ...p)).c;
    return {
      animals: await count('SELECT COUNT(*) AS c FROM animals'),
      owners: await count('SELECT COUNT(*) AS c FROM owners'),
      todayAppts: await count("SELECT COUNT(*) AS c FROM appointments WHERE date = ? AND status != 'İptal edildi'", t),
      upcomingVacc: await count("SELECT COUNT(*) AS c FROM vaccinations WHERE status = 'Uygulandı' AND next_date BETWEEN ? AND ?", t, in30),
      overdueVacc: await count("SELECT COUNT(*) AS c FROM vaccinations WHERE status = 'Uygulandı' AND next_date < ?", t),
      exams: await count('SELECT COUNT(*) AS c FROM examinations'),
      todayList: await db.getAllAsync(`
        SELECT ap.*, a.name AS animal_name, a.species FROM appointments ap
        JOIN animals a ON a.id = ap.animal_id
        WHERE ap.date = ? AND ap.status != 'İptal edildi' ORDER BY ap.time`, t),
      vaccList: await db.getAllAsync(`
        SELECT v.*, a.name AS animal_name FROM vaccinations v
        JOIN animals a ON a.id = v.animal_id
        WHERE v.status = 'Uygulandı' AND v.next_date <= ? ORDER BY v.next_date LIMIT 5`, in30),
    };
  }, [db]);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={st.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}>
      <View style={st.hero}>
        <View style={{ flex: 1 }}>
          <Text style={st.heroTitle}>Hoş geldiniz 👋</Text>
          <Text style={st.heroDate}>{formatLongDate()}</Text>
        </View>
        <View style={st.heroIcon}><Ionicons name="paw" size={30} color="#fff" /></View>
      </View>

      {error ? <Text style={{ color: colors.red }}>{error}</Text> : null}

      {data && (
        <>
          <View style={st.grid}>
            <Stat icon="paw" label="Toplam Hayvan" value={data.animals} tone={[colors.primaryLight, colors.primaryDark]}
              onPress={() => navigation.navigate('Animals')} />
            <Stat icon="people" label="Hayvan Sahibi" value={data.owners} tone={[colors.blueBg, colors.blue]}
              onPress={() => navigation.navigate('Owners')} />
            <Stat icon="calendar" label="Bugünkü Randevu" value={data.todayAppts} tone={[colors.amberBg, colors.amber]}
              onPress={() => navigation.navigate('Appointments')} />
            <Stat icon="medkit" label="Yaklaşan Aşı" value={data.upcomingVacc} tone={[colors.purpleBg, colors.purple]}
              sub={data.overdueVacc ? { text: `${data.overdueVacc} gecikmiş!`, warn: true } : { text: '30 gün içinde' }}
              onPress={() => navigation.navigate('Vaccinations')} />
          </View>

          <Card style={st.aiCard} onPress={() => navigation.navigate('Assistant')}>
            <View style={st.aiIcon}><Ionicons name="sparkles" size={22} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={st.aiTitle}>Yapay Zekâ Asistanı</Text>
              <Text style={st.aiSub}>Belirtiler, aşı takvimi ve bakım önerileri için sorun.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.purple} />
          </Card>

          <SectionHeader title="Bugünkü Randevular" actionLabel="Tümü" onAction={() => navigation.navigate('Appointments')} />
          <Card style={{ paddingVertical: 4 }}>
            {data.todayList.length === 0 ? <Empty text="Bugün için randevu yok." icon="calendar-outline" /> :
              data.todayList.map((a, i) => (
                <Pressable key={a.id} onPress={() => navigation.navigate('AnimalDetail', { id: a.animal_id })}
                  style={[st.row, i > 0 && st.rowBorder]}>
                  <View style={st.time}><Text style={st.timeText}>{a.time}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.rowTitle}>{a.animal_name} <Text style={st.muted}>({a.species})</Text></Text>
                    <Text style={st.muted} numberOfLines={1}>{a.reason}{a.vet_name ? ` • ${a.vet_name}` : ''}</Text>
                  </View>
                  <Badge text={a.status} />
                </Pressable>
              ))}
          </Card>

          <SectionHeader title="Aşı Hatırlatmaları" actionLabel="Tümü" onAction={() => navigation.navigate('Vaccinations')} />
          <Card style={{ paddingVertical: 4 }}>
            {data.vaccList.length === 0 ? <Empty text="Yaklaşan veya geciken aşı yok." icon="medkit-outline" /> :
              data.vaccList.map((v, i) => (
                <Pressable key={v.id} onPress={() => navigation.navigate('AnimalDetail', { id: v.animal_id })}
                  style={[st.row, i > 0 && st.rowBorder]}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.rowTitle}>{v.animal_name} — {v.vaccine_name}</Text>
                    <Text style={st.muted}>Sonraki doz: {isoToTR(v.next_date)}</Text>
                  </View>
                  <DueBadge v={v} due={dueState(v)} />
                </Pressable>
              ))}
          </Card>

          <SectionHeader title="Hızlı İşlemler" />
          <View style={st.quick}>
            {[
              ['add-circle', 'Yeni Hayvan', () => navigation.navigate('AnimalForm')],
              ['calendar-number', 'Yeni Randevu', () => navigation.navigate('AppointmentForm')],
              ['person-add', 'Yeni Sahip', () => navigation.navigate('OwnerForm')],
              ['clipboard', 'Muayene Ekle', () => navigation.navigate('ExamForm')],
            ].map(([icon, label, onPress]) => (
              <Pressable key={label} onPress={onPress} style={({ pressed }) => [st.quickItem, pressed && { opacity: 0.8 }]}>
                <Ionicons name={icon} size={24} color={colors.primary} />
                <Text style={st.quickText}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.footer}>Toplam {data.exams} muayene kaydı • Veriler bu cihazda saklanır</Text>
        </>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  hero: {
    backgroundColor: colors.primaryDark, borderRadius: radius + 4, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 16,
  },
  heroTitle: { color: '#fff', fontSize: 21, fontWeight: '800' },
  heroDate: { color: '#d1fae5', marginTop: 4 },
  heroIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: {
    width: '47.5%', flexGrow: 1, backgroundColor: '#fff', borderRadius: radius, padding: 14, borderWidth: 1, borderColor: colors.border,
  },
  statIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.text },
  statLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  statSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  aiCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, backgroundColor: '#faf8ff', borderColor: '#ddd6fe' },
  aiIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  aiTitle: { fontWeight: '800', fontSize: 16, color: colors.text },
  aiSub: { color: colors.text2, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13, fontWeight: '400' },
  time: { backgroundColor: colors.primaryBg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  timeText: { color: colors.primaryDeep, fontWeight: '800' },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quickItem: {
    width: '47.5%', flexGrow: 1, backgroundColor: '#fff', borderRadius: radius, padding: 16, alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: colors.border,
  },
  quickText: { fontWeight: '700', color: colors.text2 },
  footer: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 20 },
});
