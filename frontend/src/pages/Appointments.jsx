import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, CalendarDays } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput, Tabs } from '../components/ui.jsx';
import { appointmentFields } from '../forms';
import { APPOINTMENT_STATUSES, STATUS_VARIANT } from '../constants';
import { formatDate, matches, todayISO, addDaysISO } from '../utils/format';

export default function Appointments() {
  const toast = useToast();
  const [range, setRange] = useState('upcoming');
  const [status, setStatus] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [q, setQ] = useState('');

  const query = useMemo(() => {
    const p = new URLSearchParams();
    const t = todayISO();
    if (range === 'today') { p.set('start', t); p.set('end', t); }
    if (range === 'upcoming') p.set('start', t);
    if (range === 'past') p.set('end', addDaysISO(t, -1));
    if (range === 'custom') { if (start) p.set('start', start); if (end) p.set('end', end); }
    if (status) p.set('status', status);
    return p.toString();
  }, [range, status, start, end]);

  const { data, loading, error, reload } = useFetch(`/appointments?${query}`);
  const { data: animals } = useFetch('/animals');
  const { data: vets } = useFetch('/veterinarians');
  const crud = useCrud('/appointments', reload, {
    created: 'Randevu oluşturuldu.', updated: 'Randevu güncellendi.', deleted: 'Randevu silindi.',
  });

  const list = useMemo(() => {
    const rows = (data || []).filter((a) => matches(q, a.animal_name, a.owner_name, a.vet_name, a.reason));
    // Bugün ve yaklaşanlar: en yakın tarih üstte
    if (range === 'today' || range === 'upcoming') {
      rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    }
    return rows;
  }, [data, q, range]);

  const changeStatus = async (a, newStatus) => {
    try {
      await api(`/appointments/${a.id}/status`, { method: 'PATCH', body: { status: newStatus } });
      toast.success(`Randevu durumu "${newStatus}" olarak güncellendi.`);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="page">
      <PageHeader title="Randevular" subtitle="Randevu oluşturun, durumlarını takip edin">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})} disabled={!animals || !vets}>
          <Plus size={18} /> Yeni Randevu
        </button>
      </PageHeader>

      <div className="card">
        <div className="card-header wrap">
          <Tabs active={range} onChange={setRange} tabs={[
            { key: 'today', label: 'Bugün' }, { key: 'upcoming', label: 'Yaklaşan' },
            { key: 'past', label: 'Geçmiş' }, { key: 'all', label: 'Tümü' }, { key: 'custom', label: 'Tarih Aralığı' },
          ]} />
        </div>
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Hayvan, sahip, veteriner veya neden ara..." />
          <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tüm durumlar</option>
            {APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {range === 'custom' && (
            <div className="date-range">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Başlangıç" />
              <span>—</span>
              <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Bitiş" />
            </div>
          )}
        </div>

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={CalendarDays} message="Bu kriterlere uygun randevu bulunamadı." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Tarih</th><th>Saat</th><th>Hayvan</th><th>Sahibi</th><th>Veteriner</th><th>Neden</th><th>Durum</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id} className={a.date === todayISO() ? 'row-highlight' : ''}>
                    <td>{formatDate(a.date)}</td>
                    <td><strong>{a.time}</strong></td>
                    <td><Link to={`/hayvanlar/${a.animal_id}`} className="strong-link">{a.animal_name}</Link> <span className="muted small">({a.species})</span></td>
                    <td><Link to={`/sahipler/${a.owner_id}`}>{a.owner_name}</Link><div className="muted small">{a.owner_phone}</div></td>
                    <td>{a.vet_name || '-'}</td>
                    <td>{a.reason}</td>
                    <td>
                      <select className={`status-select status-${STATUS_VARIANT[a.status]}`} value={a.status}
                        onChange={(e) => changeStatus(a, e.target.value)} aria-label="Randevu durumu">
                        {APPOINTMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="actions">
                      <button className="icon-btn" title="Düzenle" onClick={() => crud.setEditing(a)}><Pencil size={16} /></button>
                      <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(a)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {crud.editing && animals && vets && (
        <FormModal title={crud.editing.id ? 'Randevuyu Düzenle' : 'Yeni Randevu'} fields={appointmentFields(animals, vets)}
          initial={crud.editing} onSubmit={crud.save} onClose={() => crud.setEditing(null)} />
      )}
      {crud.deleting && (
        <ConfirmDialog
          message={`${formatDate(crud.deleting.date)} ${crud.deleting.time} tarihli "${crud.deleting.animal_name}" randevusu silinecek.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
