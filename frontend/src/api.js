// Backend REST API ile konuşan tek fonksiyon.
// Oturum anahtarı (token) tarayıcıda saklanır ve her isteğe eklenir.
const TOKEN_KEY = 'vetcare_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Backend sunucusunun çalıştığından emin olun.');
  }

  let data = null;
  try { data = await res.json(); } catch { /* yanıt gövdesi yok */ }

  // Oturum süresi dolduysa kullanıcıyı giriş ekranına gönder
  if (res.status === 401 && path !== '/auth/login') {
    clearToken();
    window.dispatchEvent(new Event('vetcare:logout'));
  }
  if (!res.ok) {
    throw new Error(data?.message || `İstek başarısız oldu (${res.status}).`);
  }
  return data;
}
