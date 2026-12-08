import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2, Users } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput } from '../components/ui.jsx';
import { ownerFields } from '../forms';
import { formatDate, formatMoney, matches, initials } from '../utils/format';

export default function Owners() {
  const { data: owners, loading, error, reload } = useFetch('/owners');
  const crud = useCrud('/owners', reload, {
    created: 'Hayvan sahibi kaydedildi.', updated: 'Hayvan sahibi güncellendi.', deleted: 'Hayvan sahibi silindi.',
  });
  const [q, setQ] = useState('');

  const list = useMemo(() => (owners || []).filter((o) => matches(q, o.full_name, o.phone, o.email, o.address)), [owners, q]);

  return (
    <div className="page">
      <PageHeader title="Hayvan Sahipleri" subtitle={`${owners?.length ?? 0} kayıtlı müşteri`}>
        <button className="btn btn-primary" onClick={() => crud.setEditing({})}><Plus size={18} /> Yeni Sahip</button>
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Ad, telefon, e-posta veya adres ara..." />
        </div>

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={Users} message={owners.length ? 'Aramanızla eşleşen kayıt bulunamadı.' : 'Henüz hayvan sahibi kaydı yok.'} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Ad Soyad</th><th>Telefon</th><th>E-posta</th><th>Hayvan</th><th className="num">Toplam Ödeme</th><th>Kayıt Tarihi</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <div className="cell-user">
                        <span className="avatar avatar-xs">{initials(o.full_name)}</span>
                        <Link to={`/sahipler/${o.id}`} className="strong-link">{o.full_name}</Link>
                      </div>
                    </td>
                    <td>{o.phone}</td>
                    <td>{o.email || '-'}</td>
                    <td><span className="count-pill">{o.animal_count}</span></td>
                    <td className="num">{formatMoney(o.total_paid)}</td>
                    <td>{formatDate(o.registered_at)}</td>
                    <td className="actions">
                      <Link to={`/sahipler/${o.id}`} className="icon-btn" title="Detay"><Eye size={16} /></Link>
                      <button className="icon-btn" title="Düzenle" onClick={() => crud.setEditing(o)}><Pencil size={16} /></button>
                      <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(o)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {crud.editing && (
        <FormModal
          title={crud.editing.id ? 'Hayvan Sahibini Düzenle' : 'Yeni Hayvan Sahibi'}
          fields={ownerFields()}
          initial={crud.editing}
          onSubmit={crud.save}
          onClose={() => crud.setEditing(null)}
        />
      )}
      {crud.deleting && (
        <ConfirmDialog
          message={`"${crud.deleting.full_name}" adlı kişinin kaydı silinecek. Bu işlem geri alınamaz.`}
          onConfirm={crud.remove}
          onClose={() => crud.setDeleting(null)}
        />
      )}
    </div>
  );
}
