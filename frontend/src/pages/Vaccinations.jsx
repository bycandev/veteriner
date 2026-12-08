import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Syringe, AlertTriangle, Clock } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput, Tabs, DueBadge, StatCard } from '../components/ui.jsx';
import { vaccinationFields } from '../forms';
import { formatDate, matches } from '../utils/format';

export default function Vaccinations() {
  const { data, loading, error, reload } = useFetch('/vaccinations');
  const { data: animals } = useFetch('/animals');
  const crud = useCrud('/vaccinations', reload, {
    created: 'Aşı kaydedildi.', updated: 'Aşı kaydı güncellendi.', deleted: 'Aşı kaydı silindi.',
  });
  const [tab, setTab] = useState('upcoming');
  const [q, setQ] = useState('');

  const all = data || [];
  const upcoming = all.filter((v) => v.due_state === 'upcoming');
  const overdue = all.filter((v) => v.due_state === 'overdue');

  const list = useMemo(() => {
    let rows = tab === 'upcoming' ? upcoming : tab === 'overdue' ? overdue : all;
    rows = rows.filter((v) => matches(q, v.animal_name, v.owner_name, v.vaccine_name));
    if (tab !== 'all') rows = [...rows].sort((a, b) => a.next_date.localeCompare(b.next_date));
    return rows;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, tab, q]);

  return (
    <div className="page">
      <PageHeader title="Aşı Takibi" subtitle="Aşı kayıtları, yaklaşan ve tarihi geçmiş aşılar">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})} disabled={!animals}>
          <Plus size={18} /> Yeni Aşı Kaydı
        </button>
      </PageHeader>

      <div className="stat-grid three">
        <StatCard icon={Clock} label="Yaklaşan (30 gün)" value={upcoming.length} color="amber" />
        <StatCard icon={AlertTriangle} label="Tarihi Geçmiş" value={overdue.length} color="red" />
        <StatCard icon={Syringe} label="Toplam Aşı Kaydı" value={all.length} />
      </div>

      <div className="card">
        <div className="card-header wrap">
          <Tabs active={tab} onChange={setTab} tabs={[
            { key: 'upcoming', label: 'Yaklaşan Aşılar', count: upcoming.length },
            { key: 'overdue', label: 'Tarihi Geçmiş', count: overdue.length },
            { key: 'all', label: 'Tüm Kayıtlar', count: all.length },
          ]} />
        </div>
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Hayvan, sahip veya aşı adı ara..." />
        </div>
        {tab === 'overdue' && overdue.length > 0 && (
          <div className="alert alert-warning"><AlertTriangle size={18} /> Aşağıdaki hayvanların aşı tarihi geçmiştir. Sahipleriyle iletişime geçmeniz önerilir.</div>
        )}

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={Syringe} message={tab === 'overdue' ? 'Tarihi geçmiş aşı yok.' : tab === 'upcoming' ? 'Önümüzdeki 30 günde yapılacak aşı yok.' : 'Aşı kaydı yok.'} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Hayvan</th><th>Sahibi</th><th>Aşı</th><th>Uygulama</th><th>Sonraki Aşı</th><th>Durum</th><th>Açıklama</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((v) => (
                  <tr key={v.id} className={v.due_state === 'overdue' ? 'row-danger' : ''}>
                    <td><Link to={`/hayvanlar/${v.animal_id}`} className="strong-link">{v.animal_name}</Link> <span className="muted small">({v.species})</span></td>
                    <td>{v.owner_name}<div className="muted small">{v.owner_phone}</div></td>
                    <td><strong>{v.vaccine_name}</strong></td>
                    <td>{formatDate(v.applied_date)}</td>
                    <td>{formatDate(v.next_date)}</td>
                    <td><DueBadge v={v} /></td>
                    <td className="truncate muted" title={v.description || ''}>{v.description || '-'}</td>
                    <td className="actions">
                      <button className="icon-btn" title="Düzenle" onClick={() => crud.setEditing(v)}><Pencil size={16} /></button>
                      <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(v)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {crud.editing && animals && (
        <FormModal title={crud.editing.id ? 'Aşı Kaydını Düzenle' : 'Yeni Aşı Kaydı'} fields={vaccinationFields(animals)}
          initial={crud.editing} onSubmit={crud.save} onClose={() => crud.setEditing(null)} />
      )}
      {crud.deleting && (
        <ConfirmDialog message={`"${crud.deleting.animal_name}" için "${crud.deleting.vaccine_name}" aşı kaydı silinecek.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
