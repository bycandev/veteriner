// Ayarlar: Gemini API anahtarı, model seçimi, bağlantı testi ve veri sıfırlama.
import { useCallback, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Linking, Pressable } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { colors } from '../theme';
import { Card, Button, Field, OptionSheet } from '../components/ui';
import { getApiKey, setApiKey, getModel, setModel } from '../services/settings';
import { askGemini, listModels } from '../services/gemini';
import { resetDb } from '../db/database';
import { DEFAULT_MODEL } from '../constants';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [key, setKey] = useState('');
  const [model, setModelState] = useState(DEFAULT_MODEL);
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState(null); // { ok, text }
  const [busy, setBusy] = useState('');
  const [models, setModels] = useState([]);

  useFocusEffect(useCallback(() => {
    getApiKey().then(setKey);
    getModel().then(setModelState);
  }, []));

  const save = async () => {
    await setApiKey(key);
    await setModel(model);
    setStatus({ ok: true, text: key ? 'Ayarlar kaydedildi.' : 'API anahtarı silindi.' });
  };

  const test = async () => {
    setBusy('test');
    setStatus(null);
    try {
      await setApiKey(key);
      await setModel(model);
      const reply = await askGemini({ system: 'Kısa yanıt ver.', history: [{ role: 'user', text: 'Sadece "Bağlantı başarılı" yaz.' }] });
      setStatus({ ok: true, text: `✓ Bağlantı başarılı (${model}): ${reply.trim().slice(0, 60)}` });
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setBusy('');
    }
  };

  const loadModels = async () => {
    setBusy('models');
    setStatus(null);
    try {
      const list = await listModels(key.trim());
      if (!list.length) throw new Error('Bu anahtarla kullanılabilir model bulunamadı.');
      setModels(list);
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setBusy('');
    }
  };

  const reset = () => Alert.alert(
    'Verileri sıfırla',
    'Bu cihazdaki TÜM hayvan, sahip, randevu, muayene ve aşı kayıtları silinecek ve örnek veriler yeniden yüklenecek. Bu işlem geri alınamaz.',
    [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sıfırla', style: 'destructive', onPress: async () => {
        try { await resetDb(db); Alert.alert('Tamamlandı', 'Veriler sıfırlandı ve örnek veriler yüklendi.'); }
        catch (e) { Alert.alert('Hata', e.message); }
      } },
    ],
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <View style={st.head}>
          <View style={st.icon}><Ionicons name="sparkles" size={20} color="#fff" /></View>
          <Text style={st.title}>Yapay Zekâ (Google Gemini)</Text>
        </View>
        <Text style={st.text}>
          Asistan, sağlık özeti ve ön değerlendirme özellikleri Google Gemini kullanır. Ücretsiz API anahtarınızı
          Google AI Studio'dan alabilirsiniz. Anahtar sadece bu telefonda, şifreli olarak saklanır.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://aistudio.google.com/apikey')} style={{ marginVertical: 10 }}>
          <Text style={st.link}>🔑 aistudio.google.com/apikey adresini aç</Text>
        </Pressable>

        <Field label="Gemini API Anahtarı" value={key} onChangeText={setKey} secureTextEntry={!show}
          autoCapitalize="none" autoCorrect={false} placeholder="AIza..." />
        <Text style={st.toggle} onPress={() => setShow((s) => !s)}>{show ? 'Anahtarı gizle' : 'Anahtarı göster'}</Text>

        <Field label="Model" value={model} onChangeText={setModelState} autoCapitalize="none" autoCorrect={false}
          hint={`Varsayılan: ${DEFAULT_MODEL} (her zaman en güncel Flash modeli)`} />
        <Button title="Modelleri Listele" icon="list-outline" variant="light" small loading={busy === 'models'}
          onPress={loadModels} style={{ alignSelf: 'flex-start', marginTop: -4, marginBottom: 14 }} />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Kaydet" icon="save-outline" onPress={save} style={{ flex: 1 }} />
          <Button title="Test Et" icon="flash-outline" variant="ai" onPress={test} loading={busy === 'test'}
            disabled={!key.trim()} style={{ flex: 1 }} />
        </View>
        {status && <Text style={[st.status, { color: status.ok ? colors.primaryDark : colors.red }]}>{status.text}</Text>}
      </Card>

      <Card style={{ marginTop: 14 }}>
        <Text style={st.title}>Veriler</Text>
        <Text style={[st.text, { marginVertical: 8 }]}>
          Tüm kayıtlar bu cihazdaki SQLite veritabanında (vetcare.db) saklanır; uygulama kapansa da kaybolmaz.
        </Text>
        <Button title="Verileri Sıfırla ve Örnekleri Yükle" icon="refresh" variant="danger" onPress={reset} />
      </Card>

      <Text style={st.about}>VetCare Mobil v{Constants.expoConfig?.version || '1.0.0'} • React Native + Expo</Text>

      <OptionSheet visible={models.length > 0} title="Model seçin" options={models}
        onSelect={(v) => { setModelState(v); setModels([]); }} onClose={() => setModels([])} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  text: { color: colors.text2, lineHeight: 20 },
  link: { color: colors.primary, fontWeight: '700' },
  toggle: { color: colors.primary, fontWeight: '600', marginTop: -8, marginBottom: 14 },
  status: { marginTop: 12, fontWeight: '600' },
  about: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 20 },
});
