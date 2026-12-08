import { useState } from 'react';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Ekleme / düzenleme / silme işlemlerinin ortak mantığı.
 * editing: null → form kapalı, {} → yeni kayıt, {id,...} → düzenleme
 * deleting: null → onay kapalı, {id,...} → silinecek kayıt
 */
export function useCrud(basePath, onDone, messages = {}) {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const save = async (values) => {
    if (editing?.id) {
      await api(`${basePath}/${editing.id}`, { method: 'PUT', body: values });
      toast.success(messages.updated || 'Kayıt güncellendi.');
    } else {
      await api(basePath, { method: 'POST', body: values });
      toast.success(messages.created || 'Kayıt eklendi.');
    }
    setEditing(null);
    onDone?.();
  };

  const remove = async () => {
    await api(`${basePath}/${deleting.id}`, { method: 'DELETE' });
    toast.success(messages.deleted || 'Kayıt silindi.');
    setDeleting(null);
    onDone?.();
  };

  return { editing, setEditing, deleting, setDeleting, save, remove };
}
