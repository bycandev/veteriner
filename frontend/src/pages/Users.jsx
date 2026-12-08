import { Plus, Trash2, UserCog, ShieldAlert } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, Badge } from '../components/ui.jsx';
import { userFields } from '../forms';
import { formatDate, initials } from '../utils/format';

export default function Users() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: users, loading, error, reload } = useFetch(isAdmin ? '/users' : null);
  const crud = useCrud('/users', reload, { created: 'Kullanıcı oluşturuldu.', deleted: 'Kullanıcı silindi.' });

  if (!isAdmin) {
    return <div className="page"><div className="card"><EmptyState icon={ShieldAlert} message="Bu sayfayı yalnızca yöneticiler görüntüleyebilir." /></div></div>;
  }

  return (
    <div className="page">
      <PageHeader title="Kullanıcılar" subtitle="Sisteme giriş yapabilen klinik personeli">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})}><Plus size={18} /> Yeni Kullanıcı</button>
      </PageHeader>

      <div className="card">
        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : users.length === 0 ? <EmptyState icon={UserCog} /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Ad Soyad</th><th>Kullanıcı Adı</th><th>Rol</th><th>Oluşturulma</th><th className="actions-col">İşlemler</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><div className="cell-user"><span className="avatar avatar-xs">{initials(u.full_name)}</span><strong>{u.full_name}</strong>{u.id === user.id && <span className="muted small">(siz)</span>}</div></td>
                    <td className="mono">{u.username}</td>
                    <td><Badge variant={u.role === 'admin' ? 'info' : 'muted'}>{u.role === 'admin' ? 'Yönetici' : 'Personel'}</Badge></td>
                    <td>{formatDate(u.created_at)}</td>
                    <td className="actions">
                      {u.id !== user.id && (
                        <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(u)}><Trash2 size={16} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {crud.editing && (
        <FormModal title="Yeni Kullanıcı" fields={userFields()} initial={crud.editing}
          onSubmit={crud.save} onClose={() => crud.setEditing(null)} width={600} />
      )}
      {crud.deleting && (
        <ConfirmDialog message={`"${crud.deleting.full_name}" kullanıcısı silinecek. Bu kişi artık sisteme giriş yapamaz.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
