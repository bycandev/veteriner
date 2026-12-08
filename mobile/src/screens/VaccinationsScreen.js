// Aşı takibi: yaklaşan (30 gün) ve tarihi geçmiş aşılar ayrı ayrı.
import { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Linking } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Card, DueBadge, Empty, Fab } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { isoToTR, dueState } from '../utils/format';

export default function VaccinationsScreen({ navigation }) {
  const db = useSQLiteContext();
  const [tab, setTab] = useState('upcoming');

  const { data, refresh, refreshing } = useFocusLoad(async () => {
    const rows = await db.getAllAsync(`
      SELECT v.*, a.name AS animal_name, a.species, o.full_name AS owner_name, o.phone AS owner_phone
      FROM vaccinations v JOIN animals a ON a.id = v.animal_id JOIN owners o ON o.id = a.owner_id
      ORDER BY v.applied_date DESC`);
    return rows.map((v) => ({ ...v, due: dueState(v) }));
  }, [db]);

  const groups = useMemo(() => {
    const all = data || [];
    const byNext = (a, b) => a.next_date.localeCompare(b.next_date);
    return {
      upcoming: all.filter((v) => v.due.state === 'upcoming').sort(byNext),
      overdue: all.filter((v) => v.due.state === 'overdue').sort(byNext),
      all,
    };
  }, [data]);

  const TABS = [['upcoming', 'Yaklaşan'], ['overdue', 'Gecikmiş'], ['all', 'Tümü']];

  return (
    <View style={{ flex: 1 }}>
      <View style={st.tabs}>
        {TABS.map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[st.tab, tab === key && st.tabActive]}>
            <Text style={[st.tabText, tab === key && st.tabTextActive, key === 'overdue' && groups.overdue.length > 0 && { color: colors.red }]}>
              {label} ({groups[key].length})
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'overdue' && groups.overdue.length > 0 && (
        <Text style={st.warn}>⚠️ Bu hayvanların aşı tarihi geçti. Sahiplerini arayarak hatırlatabilirsiniz.</Text>
      )}
      <FlatList
        data={groups[tab]}
        keyExtractor={(v) => String(v.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 96 }}
        refreshing={refreshing}
        onRefresh={refresh}
        ListEmptyComponent={data && <Empty icon="medkit-outline"
          text={tab === 'overdue' ? 'Gecikmiş aşı yok. 🎉' : tab === 'upcoming' ? 'Önümüzdeki 30 günde aşı yok.' : 'Aşı kaydı yok.'} />}
        renderItem={({ item: v }) => (
          <Card style={st.item} onPress={() => navigation.navigate('AnimalDetail', { id: v.animal_id })}>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{v.animal_name} <Text style={st.muted}>({v.species})</Text></Text>
              <Text style={st.vaccine}>{v.vaccine_name}</Text>
              <Text style={st.muted}>Uygulama: {isoToTR(v.applied_date)}  •  Sonraki: {v.next_date ? isoToTR(v.next_date) : '-'}</Text>
              <Text style={st.phone} onPress={() => Linking.openURL(`tel:${v.owner_phone.replace(/\s/g, '')}`)}>
                📞 {v.owner_name} — {v.owner_phone}
              </Text>
            </View>
            <DueBadge v={v} due={v.due} />
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate('VaccineForm')} />
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 12, backgroundColor: '#e8edea', borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontWeight: '600', color: colors.text2, fontSize: 13 },
  tabTextActive: { color: colors.primaryDark, fontWeight: '800' },
  warn: { marginHorizontal: 16, marginBottom: 8, backgroundColor: colors.amberBg, color: colors.amber, padding: 10, borderRadius: 10, fontWeight: '600' },
  item: { flexDirection: 'row', gap: 10, marginBottom: 10, alignItems: 'flex-start' },
  name: { fontWeight: '800', fontSize: 15.5, color: colors.text },
  vaccine: { fontWeight: '700', color: colors.primaryDark, marginTop: 2 },
  muted: { color: colors.muted, fontSize: 13, fontWeight: '400', marginTop: 2 },
  phone: { color: colors.primary, fontWeight: '600', marginTop: 4, fontSize: 13 },
});
