import FormModal from './FormModal.jsx';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';

export default function ChangePasswordModal({ onClose }) {
  const toast = useToast();
  const fields = [
    { name: 'current_password', label: 'Mevcut Şifre', type: 'password', required: true, full: true },
    { name: 'new_password', label: 'Yeni Şifre', type: 'password', required: true, full: true,
      validate: (v) => (v.length < 6 ? 'Yeni şifre en az 6 karakter olmalıdır.' : null) },
    { name: 'new_password2', label: 'Yeni Şifre (Tekrar)', type: 'password', required: true, full: true,
      validate: (v, all) => (v !== all.new_password ? 'Şifreler birbiriyle eşleşmiyor.' : null) },
  ];

  const submit = async (v) => {
    await api('/auth/change-password', { method: 'POST', body: { current_password: v.current_password, new_password: v.new_password } });
    toast.success('Şifreniz başarıyla değiştirildi.');
    onClose();
  };

  return <FormModal title="Şifre Değiştir" fields={fields} onSubmit={submit} onClose={onClose} width={440} submitLabel="Şifreyi Değiştir" />;
}
