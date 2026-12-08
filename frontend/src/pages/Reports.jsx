import { useCallback, useEffect, useState } from 'react';
import { PawPrint, CalendarDays, Syringe, ClipboardList, Wallet, Printer, Download, Search, FileText } from 'lucide-react';
import { api } from '../api';
import Loader from '../components/Loader.jsx';
import { PageHeader, EmptyState, ErrorBox, Badge, DueBadge } from '../components/ui.jsx';
import { formatDate, formatMoney, todayISO, addDaysISO } from '../utils/format';

// Her rapor türü için tablo sütunları
const REPORTS = {
  animals: {
    label: 'Hayvan Kayıt', icon: PawPrint,
    columns: [
      { key: 'registered_at', label: 'Kayıt Tarihi', fmt: 'date' }, { key: 'name', label: 'Hayvan' },
      { key: 'species', label: 'Tür' }, { key: 'breed', label: 'Irk' }, { key: 'gender', label: 'Cinsiyet' },
      { key: 'birth_date', label: 'Doğum Tarihi', fmt: 'date' }, { key: 'owner_name', label: 'Sahibi' },
      { key: 'owner_phone', label: 'Telefon' }, { key: 'microchip_no', label: 'Mikroçip' },
    ],
  },
  appointments: {
    label: 'Randevu', icon: CalendarDays,
    columns: [
      { key: 'date', label: 'Tarih', fmt: 'date' }, { key: 'time', label: 'Saat' }, { key: 'animal_name', label: 'Hayvan' },
      { key: 'owner_name', label: 'Sahibi' }, { key: 'vet_name', label: 'Veteriner' }, { key: 'reason', label: 'Neden' },
      { key: 'status', label: 'Durum', fmt: 'badge' },
    ],
  },
  vaccinations: {
    label: 'Aşı Takip', icon: Syringe,
    columns: [
      { key: 'applied_date', label: 'Uygulama', fmt: 'date' }, { key: 'animal_name', label: 'Hayvan' },
      { key: 'owner_name', label: 'Sahibi' }, { key: 'owner_phone', label: 'Telefon' }, { key: 'vaccine_name', label: 'Aşı' },
      { key: 'next_date', label: 'Sonraki Aşı', fmt: 'date' }, { key: 'status', label: 'Durum', fmt: 'due' },
    ],
  },
  examinations: {
    label: 'Muayene', icon: ClipboardList,
    columns: [
      { key: 'exam_date', label: 'Tarih', fmt: 'date' }, { key: 'animal_name', label: 'Hayvan' },
      { key: 'owner_name', label: 'Sahibi' }, { key: 'vet_name', label: 'Veteriner' }, { key: 'complaint', label: 'Şikâyet' },
      { key: 'diagnosis', label: 'Teşhis' }, { key: 'treatment', label: 'Tedavi' }, { key: 'medication', label: 'İlaç' },
    ],
  },
  income: {
    label: 'Gelir', icon: Wallet,
    columns: [
      { key: 'payment_date', label: 'Tarih', fmt: 'date' }, { key: 'owner_name', label: 'Sahibi' },
      { key: 'animal_name', label: 'Hayvan' }, { key: 'transaction_type', label: 'İşlem' },
      { key: 'payment_method', label: 'Yöntem' }, { key: 'status', label: 'Durum', fmt: 'badge' },
      { key: 'amount', label: 'Tutar', fmt: 'money' },
    ],
  },
};

const monthStart = () => `${todayISO().slice(0, 8)}01`;
const PRESETS = [
  { label: 'Bugün', range: () => [todayISO(), todayISO()] },
  { label: 'Son 7 gün', range: () => [addDaysISO(todayISO(), -6), todayISO()] },
  { label: 'Bu ay', range: () => [monthStart(), todayISO()] },
  { label: 'Son 3 ay', range: () => [addDaysISO(todayISO(), -89), todayISO()] },
  { label: 'Bu yıl', range: () => [`${todayISO().slice(0, 4)}-01-01`, todayISO()] },
];

const plain = (row, col) => {
  const v = row[col.key];
  if (v === null || v === undefined || v === '') return '-';
  if (col.fmt === 'date') return formatDate(v);
  if (col.fmt === 'money') return formatMoney(v);
  return String(v);
};

const cell = (row, col) => {
  if (col.fmt === 'badge') return <Badge>{row[col.key]}</Badge>;
  if (col.fmt === 'due') return <DueBadge v={row} />;
  if (col.fmt === 'money') return <strong>{plain(row, col)}</strong>;
  return plain(row, col);
};

const fmtValue = (item) => (item.format === 'money' ? formatMoney(item.value) : item.value);

export default function Reports() {
  const [type, setType] = useState('animals');
  const [start, setStart] = useState(monthStart());
  const [end, setEnd] = useState(todayISO());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (t, s, e) => {
    if (s && e && s > e) { setError('Başlangıç tarihi bitiş tarihinden sonra olamaz.'); return; }
    setLoading(true);
    setError('');
    try {
      setReport(await api(`/reports/${t}?start=${s}&end=${e}`));
    } catch (err) {
      setError(err.message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Rapor türü değişince otomatik yükle
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(type, start, end); }, [type]);

  const applyPreset = (p) => {
    const [s, e] = p.range();
    setStart(s); setEnd(e);
    load(type, s, e);
  };

  /** Raporu Excel'de açılabilen CSV dosyası olarak indirir. */
  const exportCsv = () => {
    const cols = REPORTS[type].columns;
    const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [
      cols.map((c) => esc(c.label)).join(';'),
      ...report.rows.map((r) => cols.map((c) => esc(c.fmt === 'money' ? String(r[c.key]).replace('.', ',') : plain(r, c))).join(';')),
    ];
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vetcare-${type}-raporu-${report.start}_${report.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cfg = REPORTS[type];

  return (
    <div className="page">
      <PageHeader title="Raporlar" subtitle="Tarih aralığına göre klinik raporları">
        <button className="btn btn-light" onClick={exportCsv} disabled={!report?.rows.length}><Download size={18} /> Excel (CSV)</button>
        <button className="btn btn-primary" onClick={() => window.print()} disabled={!report}><Printer size={18} /> Yazdır</button>
      </PageHeader>

      <div className="report-types no-print">
        {Object.entries(REPORTS).map(([key, r]) => (
          <button key={key} className={`report-type ${type === key ? 'active' : ''}`} onClick={() => setType(key)}>
            <r.icon size={20} /><span>{r.label} Raporu</span>
          </button>
        ))}
      </div>

      <div className="card no-print">
        <div className="toolbar">
          <div className="date-range labeled">
            <label>Başlangıç<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <label>Bitiş<input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
          <button className="btn btn-primary" onClick={() => load(type, start, end)}><Search size={16} /> Raporu Getir</button>
          <div className="presets">
            {PRESETS.map((p) => <button key={p.label} className="chip" onClick={() => applyPreset(p)}>{p.label}</button>)}
          </div>
        </div>
      </div>

      {error && <ErrorBox message={error} />}
      {loading ? <Loader /> : report && (
        <div className="report-printable">
          <div className="print-header">
            <h2>VetCare — {report.title}</h2>
            <p>Tarih aralığı: {formatDate(report.start)} – {formatDate(report.end)} • Oluşturulma: {new Date().toLocaleString('tr-TR')}</p>
          </div>

          <div className="stat-grid four">
            {report.summary.map((s) => (
              <div key={s.label} className="summary-box"><span>{s.label}</span><strong>{fmtValue(s)}</strong></div>
            ))}
          </div>

          {report.breakdowns?.some((b) => b.items.length) && (
            <div className="breakdown-grid">
              {report.breakdowns.filter((b) => b.items.length).map((b) => (
                <div key={b.title} className="card breakdown">
                  <h4>{b.title}</h4>
                  <ul>
                    {b.items.map((i) => <li key={i.label}><span>{i.label}</span><strong>{fmtValue(i)}</strong></li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <div className="card-header"><h3><FileText size={18} /> {report.title}</h3><span className="muted">{report.rows.length} kayıt</span></div>
            {report.rows.length === 0 ? <EmptyState icon={cfg.icon} message="Seçilen tarih aralığında kayıt bulunamadı." /> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr>{cfg.columns.map((c) => <th key={c.key} className={c.fmt === 'money' ? 'num' : ''}>{c.label}</th>)}</tr></thead>
                  <tbody>
                    {report.rows.map((r) => (
                      <tr key={r.id}>
                        {cfg.columns.map((c) => <td key={c.key} className={c.fmt === 'money' ? 'num' : ''}>{cell(r, c)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
