// VetCare Mobil — uygulamanın giriş noktası.
// SQLiteProvider: telefondaki veritabanını açar ve tüm ekranlara sağlar.
// NavigationContainer: alt sekmeler + üst üste açılan sayfalar (stack).
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { DB_NAME, migrateDb } from './src/db/database';
import { colors } from './src/theme';
import HomeScreen from './src/screens/HomeScreen';
import AnimalsScreen from './src/screens/AnimalsScreen';
import AnimalDetailScreen from './src/screens/AnimalDetailScreen';
import AnimalFormScreen from './src/screens/AnimalFormScreen';
import OwnersScreen from './src/screens/OwnersScreen';
import OwnerFormScreen from './src/screens/OwnerFormScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import AppointmentFormScreen from './src/screens/AppointmentFormScreen';
import ExamFormScreen from './src/screens/ExamFormScreen';
import VaccineFormScreen from './src/screens/VaccineFormScreen';
import VaccinationsScreen from './src/screens/VaccinationsScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.bg } };

const TAB_ICONS = {
  Home: 'home',
  Animals: 'paw',
  Appointments: 'calendar',
  Assistant: 'sparkles',
  Settings: 'settings',
};

const headerStyle = {
  headerStyle: { backgroundColor: '#fff' },
  headerTitleStyle: { fontWeight: '700', color: colors.text },
  headerTintColor: colors.primary,
  headerShadowVisible: false,
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerStyle,
        tabBarActiveTintColor: colors.primary,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? TAB_ICONS[route.name] : `${TAB_ICONS[route.name]}-outline`} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'VetCare', tabBarLabel: 'Ana Sayfa' }} />
      <Tab.Screen name="Animals" component={AnimalsScreen} options={{ title: 'Hayvanlar' }} />
      <Tab.Screen name="Appointments" component={AppointmentsScreen} options={{ title: 'Randevular' }} />
      <Tab.Screen name="Assistant" component={AssistantScreen} options={{ title: 'AI Asistan' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Ayarlar' }} />
    </Tab.Navigator>
  );
}

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrateDb} useSuspense>
          <NavigationContainer theme={theme}>
            <StatusBar style="dark" />
            <Stack.Navigator screenOptions={{ ...headerStyle, contentStyle: { backgroundColor: colors.bg } }}>
              <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
              <Stack.Screen name="AnimalDetail" component={AnimalDetailScreen} options={{ title: 'Hayvan Detayı' }} />
              <Stack.Screen name="AnimalForm" component={AnimalFormScreen} options={{ title: 'Hayvan Kaydı' }} />
              <Stack.Screen name="Owners" component={OwnersScreen} options={{ title: 'Hayvan Sahipleri' }} />
              <Stack.Screen name="OwnerForm" component={OwnerFormScreen} options={{ title: 'Hayvan Sahibi' }} />
              <Stack.Screen name="AppointmentForm" component={AppointmentFormScreen} options={{ title: 'Randevu' }} />
              <Stack.Screen name="ExamForm" component={ExamFormScreen} options={{ title: 'Muayene Kaydı' }} />
              <Stack.Screen name="VaccineForm" component={VaccineFormScreen} options={{ title: 'Aşı Kaydı' }} />
              <Stack.Screen name="Vaccinations" component={VaccinationsScreen} options={{ title: 'Aşı Takibi' }} />
            </Stack.Navigator>
          </NavigationContainer>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
