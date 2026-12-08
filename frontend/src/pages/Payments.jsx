import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Wallet, CalendarDays, CalendarRange, TrendingUp, Hourglass } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput, StatCard, Tabs, Badge } from '../components/ui.jsx';
import { paymentFields } from '../forms';
import { PAYMENT_STATUSES } from '../constants';
import { formatDate, formatMoney, shortMoney, matches } from '../utils/format';

const SERIES = {
  daily: { key: 'daily_series', title: 'Günlük Gelir (Son 30 Gün)' },
  weekly: { key: 'weekly_series', title: 'Haftalık Gelir (Son 8 Hafta)' },
  monthly: { key: 'monthly_series', title: 'Aylık Gelir (Son 12 Ay)' },
};

export default function Payments() {
  const [period, setPeriod] = useState('daily');
  const [status, setStatus] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [q, setQ] = useState('');

  const query = new URLSearchParams({ ...(start && { start }), ...(end && { end }), ...(status && { status }) }).toString();
  const { data, loading, error, reload } = useFetch(`/payments?${query}`);
  const { data: summary, reload: reloadSummary } = useFetch('/payments/summary');
  const { data: owners } = useFetch('/owners');
  const { data: animals } = useFetch('/animals');
  const crud = useCrud('/payments', () => { reload(); reloadSummary(); }, {
    created: 'Ödeme kaydedildi.', updated: 'Ödeme kaydı güncellendi.', deleted: 'Ödeme kaydı silindi.',
  });

  const list = useMemo(() => (data || []).filter((p) =>
    matches(q, p.owner_name, p.animal_name, p.transaction_type, p.payment_method, p.notes)), [data, q]);
  const listTotal = list.filter((p) => p.status === 'Ödendi').reduce((s, p) => s + p.amount, 0);

  return (
    <div className="page">
      <PageHeader title="Ödemeler & Gelir" subtitle="Ödeme kayıtları ve gelir raporları">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})} disabled={!owners || !animals}>
          <Plus size={18} /> Yeni Ödeme
        </button>
      </PageHeader>

      {summary && (
        <div className="stat-grid four">
          <StatCard icon={Wallet} label="Bugünkü Gelir" value={formatMoney(summary.today.total)} sub={`${summary.today.count} işlem`} />
          <StatCard icon={CalendarDays} label="Bu Haftaki Gelir" value={formatMoney(summary.week.total)}
            sub={`${formatDate(summary.week.start)}'den beri`} color="blue" />
          <StatCard icon={CalendarRange} label="Bu Ayki Gelir" value={formatMoney(summary.month.total)} sub={`${summary.month.count} işlem`} color="teal" />
          <StatCard icon={Hourglass} label="Bekleyen Ödemeler" value={formatMoney(summary.pending.total)} sub={`${summary.pending.count} kayıt`} color="amber" />
        </div>
      )}

      {summary && (
        <div className="card">
          <div className="card-header wrap">
            <h3><TrendingUp size={18} /> {SERIES[period].title}</h3>
            <Tabs active={period} onChange={setPeriod} tabs={[
              { key: 'daily', label: 'Günlük' }, { key: 'weekly', label: 'Haftalık' }, { key: 'monthly', label: 'Aylık' },
            ]} />
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={summary[SERIES[period].key]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} interval="preserveStartEnd" />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={shortMoney} width={56} />
                <Tooltip formatter={(v) => [formatMoney(v), 'Gelir']} cursor={{ fill: '#f0fdf4' }} />
                <Bar dataKey="total" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><h3>Ödeme Kayıtları</h3><span className="muted">Listelenen tahsilat: <strong>{formatMoney(listTotal)}</strong></span></div>
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Sahip, hayvan veya işlem türü ara..." />
          <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tüm durumlar</option>
            {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="date-range">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Başlangıç" />
            <span>—</span>
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Bitiş" />
          </div>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={Wallet} message="Ödeme kaydı bulunamadı." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Tarih</th><th>Hayvan Sahibi</th><th>Hayvan</th><th>İşlem Türü</th><th>Yöntem</th><th>Durum</th><th className="num">Tutar</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDate(p.payment_date)}</td>
                    <td><Link to={`/sahipler/${p.owner_id}`} className="strong-link">{p.owner_name}</Link></td>
                    <td>{p.animal_id ? <Link to={`/hayvanlar/${p.animal_id}`}>{p.animal_name}</Link> : '-'}</td>
                    <td>{p.transaction_type}</td>
                    <td>{p.payment_method}</td>
                    <td><Badge>{p.status}</Badge></td>
                    <td className="num"><strong>{formatMoney(p.amount)}</strong></td>
                    <td className="actions">
                      <button className="icon-btn" title="Düzenle" onClick={() => crud.setEditing(p)}><Pencil size={16} /></button>
                      <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(p)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {crud.editing && owners && animals && (
        <FormModal title={crud.editing.id ? 'Ödemeyi Düzenle' : 'Yeni Ödeme'} fields={paymentFields(owners, animals)}
          initial={crud.editing} onSubmit={crud.save} onClose={() => crud.setEditing(null)} />
      )}
      {crud.deleting && (
        <ConfirmDialog message={`${crud.deleting.owner_name} adına ${formatMoney(crud.deleting.amount)} tutarındaki ödeme kaydı silinecek.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
