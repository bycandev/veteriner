// Gemini API anahtarı ve model adı telefonun güvenli deposunda (SecureStore) saklanır.
// Anahtar kodun içinde yer almaz; bu yüzden proje paylaşılsa bile görünmez.
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_MODEL } from '../constants';

const KEY_API = 'gemini_api_key';
const KEY_MODEL = 'gemini_model';

export async function getApiKey() {
  return (await SecureStore.getItemAsync(KEY_API)) || '';
}

export async function setApiKey(value) {
  if (value) await SecureStore.setItemAsync(KEY_API, value.trim());
  else await SecureStore.deleteItemAsync(KEY_API);
}

export async function getModel() {
  return (await SecureStore.getItemAsync(KEY_MODEL)) || DEFAULT_MODEL;
}

export async function setModel(value) {
  await SecureStore.setItemAsync(KEY_MODEL, (value || DEFAULT_MODEL).trim());
}
