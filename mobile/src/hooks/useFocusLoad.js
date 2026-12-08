import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Ekran her açıldığında (veya geri dönüldüğünde) verileri veritabanından yeniden yükler.
 * Böylece başka ekranda yapılan ekleme/silme işlemleri listeye hemen yansır.
 */
export function useFocusLoad(loader, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    try {
      setData(await loader());
      setError('');
    } catch (e) {
      setError(e.message || 'Veriler yüklenemedi.');
    }
  }, deps);

  useFocusEffect(useCallback(() => { run(); }, [run]));

  const refresh = async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  };

  return { data, error, reload: run, refresh, refreshing };
}
