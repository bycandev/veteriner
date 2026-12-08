// Hayvan sahipleri listesi: arama, düzenleme, silme (hayvanı olan sahip silinemez).
import { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Alert, Linking } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme';
import { Card, Empty, SearchBar, Fab, IconButton } from '../components/ui';
import { useFocusLoad } from '../hooks/useFocusLoad';
import { matches, initials } from '../utils/format';

export default function OwnersScreen({ navigation }) {
  const db = useSQLiteContext();
  const [q, setQ] = useState('');
  const { data, reload, refresh, refreshing } = useFocusLoad(() => db.getAllAsync(`
    SELECT o.*, (SELECT COUNT(*) FROM animals a WHERE a.owner_id = o.id) AS animal_count,
      (SELECT GROUP_CONCAT(name, ', ') FROM animals a WHERE a.owner_id = o.id) AS animal_names
    FROM owners o ORDER BY o.full_name`), [db]);

  const list = useMemo(() => (data || []).filter((o) => matches(q, o.full_name, o.phone, o.email, o.animal_names)), [data, q]);

  const remove = (o) => {
    if (o.animal_count > 0) {
      Alert.alert('Silinemez', `${o.full_name} adına kayıtlı ${o.animal_count} hayvan var. Önce hayvan kayıtlarını silin.`);
      return;
    }
    Alert.alert('Sahibi sil', `"${o.full_name}" kaydı silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: async () => {
        try { await db.runAsync('DELETE FROM owners WHERE id = ?', o.id); reload(); }
        catch (e) { Alert.alert('Hata', e.message); }
      } },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={list}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 96 }}
        refreshing={refreshing}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<SearchBar value={q} onChangeText={setQ} placeholder="Ad, telefon veya hayvan adı ara..." />}
        ListEmptyComponent={data && <Empty icon="people-outline" text="Hayvan sahibi bulunamadı." />}
        renderItem={({ item: o }) => (
          <Card style={st.item} onPress={() => navigation.navigate('OwnerForm', { id: o.id })}>
            <View style={st.avatar}><Text style={st.avatarText}>{initials(o.full_name)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{o.full_name}</Text>
              <Text style={st.phone} onPress={() => Linking.openURL(`tel:${o.phone.replace(/\s/g, '')}`)}>{o.phone}</Text>
              <Text style={st.sub} numberOfLines={1}>{o.animal_count ? `🐾 ${o.animal_names}` : 'Kayıtlı hayvan yok'}</Text>
            </View>
            <IconButton name="add-circle-outline" color={colors.primary} label="Hayvan ekle"
              onPress={() => navigation.navigate('AnimalForm', { ownerId: o.id })} />
            <IconButton name="trash-outline" color={colors.red} label="Sil" onPress={() => remove(o)} />
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate('OwnerForm')} />
    </View>
  );
}

const st = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.blueBg, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.blue, fontWeight: '800' },
  name: { fontWeight: '800', fontSize: 15.5, color: colors.text },
  phone: { color: colors.primary, fontWeight: '600', marginTop: 2 },
  sub: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
});
