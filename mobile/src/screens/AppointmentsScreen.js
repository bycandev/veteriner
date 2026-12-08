// Randevular: Bugün / Yaklaşan / Geçmiş / Tümü sekmeleri, durum değiştirme, silme.
import { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Card, Badge, Empty, Fab, IconButton, OptionSheet } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { APPOINTMENT_STATUSES } from '../constants';
import { isoToTR, todayISO } from '../utils/format';

const TABS = [['today', 'Bugün'], ['upcoming', 'Yaklaşan'], ['past', 'Geçmiş'], ['all', 'Tümü']];

export default function AppointmentsScreen({ navigation }) {
  const db = useSQLiteContext();
  const [tab, setTab] = useState('today');
  const [statusFor, setStatusFor] = useState(null); // durumu değiştirilecek randevu

  const { data, reload, refresh, refreshing } = useFocusLoad(() => db.getAllAsync(`
    SELECT ap.*, a.name AS animal_name, a.species, o.full_name AS owner_name
    FROM appointments ap JOIN animals a ON a.id = ap.animal_id JOIN owners o ON o.id = a.owner_id
    ORDER BY ap.date, ap.time`), [db]);

  const list = useMemo(() => {
    const t = todayISO();
    const rows = data || [];
    if (tab === 'today') return rows.filter((a) => a.date === t);
    if (tab === 'upcoming') return rows.filter((a) => a.date > t && ['Bekliyor', 'Onaylandı'].includes(a.status));
    if (tab === 'past') return rows.filter((a) => a.date < t).reverse();
    return [...rows].reverse();
  }, [data, tab]);

  const changeStatus = async (status) => {
    const a = statusFor;
    setStatusFor(null);
    await db.runAsync('UPDATE appointments SET status = ? WHERE id = ?', status, a.id);
    reload();
  };

  const remove = (a) => Alert.alert('Randevuyu sil', `${isoToTR(a.date)} ${a.time} — ${a.animal_name} randevusu silinecek.`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { await db.runAsync('DELETE FROM appointments WHERE id = ?', a.id); reload(); } },
  ]);

  return (
    <View style={{ flex: 1 }}>
      <View style={st.tabs}>
        {TABS.map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[st.tab, tab === key && st.tabActive]}>
            <Text style={[st.tabText, tab === key && st.tabTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={list}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 96 }}
        refreshing={refreshing}
        onRefresh={refresh}
        ListEmptyComponent={data && <Empty icon="calendar-outline" text="Bu sekmede randevu yok." />}
        renderItem={({ item: a }) => (
          <Card style={st.item} onPress={() => navigation.navigate('AppointmentForm', { id: a.id })}>
            <View style={st.date}>
              <Text style={st.day}>{a.date.slice(8, 10)}.{a.date.slice(5, 7)}</Text>
              <Text style={st.time}>{a.time}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{a.animal_name} <Text style={st.muted}>({a.species})</Text></Text>
              <Text style={st.muted} numberOfLines={1}>{a.reason}</Text>
              <Text style={st.muted} numberOfLines={1}>{a.owner_name}{a.vet_name ? ` • ${a.vet_name}` : ''}</Text>
              <Pressable onPress={() => setStatusFor(a)} style={{ marginTop: 6 }} hitSlop={6}>
                <Badge text={`${a.status} ▾`} tone={{ Bekliyor: 'amber', Onaylandı: 'blue', Tamamlandı: 'green', 'İptal edildi': 'red' }[a.status]} />
              </Pressable>
            </View>
            <IconButton name="trash-outline" color={colors.red} label="Sil" onPress={() => remove(a)} />
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate('AppointmentForm')} />
      <OptionSheet visible={!!statusFor} title="Randevu durumu" searchable={false}
        options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: s }))}
        onSelect={changeStatus} onClose={() => setStatusFor(null)} />
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 12, backgroundColor: '#e8edea', borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontWeight: '600', color: colors.text2 },
  tabTextActive: { color: colors.primaryDark, fontWeight: '800' },
  item: { flexDirection: 'row', gap: 12, marginBottom: 10, alignItems: 'flex-start' },
  date: { backgroundColor: colors.primaryBg, borderRadius: 10, paddingVertical: 8, width: 62, alignItems: 'center' },
  day: { fontWeight: '800', color: colors.primaryDeep, fontSize: 15 },
  time: { color: colors.text2, fontSize: 12.5, marginTop: 2 },
  name: { fontWeight: '800', fontSize: 15.5, color: colors.text },
  muted: { color: colors.muted, fontSize: 13, fontWeight: '400', marginTop: 1 },
});
