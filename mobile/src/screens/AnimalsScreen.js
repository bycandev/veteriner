// Hayvan listesi: arama, türe göre filtre, detaya geçiş ve yeni kayıt.
import { useLayoutEffect, useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { Card, Empty, SearchBar, Fab } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { calcAge, matches } from '../utils/format';

export default function AnimalsScreen({ navigation }) {
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const [species, setSpecies] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('Owners')} style={st.headerBtn} hitSlop={8}>
          <Ionicons name="people-outline" size={20} color={colors.primary} />
          <Text style={st.headerBtnText}>Sahipler</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  const { data, refresh, refreshing } = useFocusLoad(() => db.getAllAsync(`
    SELECT a.*, o.full_name AS owner_name FROM animals a
    JOIN owners o ON o.id = a.owner_id ORDER BY a.id DESC`), [db]);

  const speciesList = useMemo(() => [...new Set((data || []).map((a) => a.species))], [data]);
  const list = useMemo(() => (data || []).filter((a) =>
    (!species || a.species === species) && matches(q, a.name, a.breed, a.owner_name, a.microchip_no)), [data, q, species]);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={list}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={st.container}
        refreshing={refreshing}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            <SearchBar value={q} onChangeText={setQ} placeholder="Ad, ırk, sahip veya mikroçip ara..." />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
              {['', ...speciesList].map((sp) => (
                <Pressable key={sp || 'all'} onPress={() => setSpecies(sp)} style={[st.chip, species === sp && st.chipActive]}>
                  <Text style={[st.chipText, species === sp && { color: '#fff' }]}>{sp || 'Tümü'}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        }
        ListEmptyComponent={data && <Empty icon="paw-outline" text={data.length ? 'Aramanızla eşleşen hayvan yok.' : 'Henüz hayvan kaydı yok. + ile ekleyin.'} />}
        renderItem={({ item: a }) => (
          <Card style={st.item} onPress={() => navigation.navigate('AnimalDetail', { id: a.id })}>
            <View style={st.avatar}><Ionicons name="paw" size={22} color={colors.primaryDark} /></View>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{a.name}</Text>
              <Text style={st.sub}>{a.species}{a.breed ? ` • ${a.breed}` : ''} • {a.gender} • {calcAge(a.birth_date)}</Text>
              <Text style={st.owner}><Ionicons name="person-outline" size={12} /> {a.owner_name}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate('AnimalForm')} />
    </View>
  );
}

const st = StyleSheet.create({
  container: { padding: 16, paddingBottom: 96 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: { width: 46, height: 46, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { color: colors.text2, fontSize: 13, marginTop: 2 },
  owner: { color: colors.muted, fontSize: 12.5, marginTop: 3 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#d4dad7', backgroundColor: '#fff' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: '600', color: colors.text2 },
  headerBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 14 },
  headerBtnText: { color: colors.primary, fontWeight: '700' },
});
