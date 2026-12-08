import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2, ClipboardList } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import Modal from '../components/Modal.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput } from '../components/ui.jsx';
import { examinationFields } from '../forms';
import { formatDate, matches } from '../utils/format';

export default function Examinations() {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [vetId, setVetId] = useState('');
  const [q, setQ] = useState('');
  const [viewing, setViewing] = useState(null);

  const query = new URLSearchParams({ ...(start && { start }), ...(end && { end }) }).toString();
  const { data, loading, error, reload } = useFetch(`/examinations?${query}`);
  const { data: animals } = useFetch('/animals');
  const { data: vets } = useFetch('/veterinarians');
  const crud = useCrud('/examinations', reload, {
    created: 'Muayene kaydedildi.', updated: 'Muayene kaydı güncellendi.', deleted: 'Muayene kaydı silindi.',
  });

  const list = useMemo(() => (data || []).filter((e) =>
    (!vetId || String(e.veterinarian_id) === vetId) &&
    matches(q, e.animal_name, e.owner_name, e.complaint, e.diagnosis, e.medication, e.treatment)), [data, q, vetId]);

  return (
    <div className="page">
      <PageHeader title="Muayene & Tedavi" subtitle="Hayvanların muayene geçmişi ve uygulanan tedaviler">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})} disabled={!animals || !vets}>
          <Plus size={18} /> Yeni Muayene
        </button>
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Hayvan, sahip, şikâyet, teşhis veya ilaç ara..." />
          <select className="filter-select" value={vetId} onChange={(e) => setVetId(e.target.value)}>
            <option value="">Tüm veterinerler</option>
            {(vets || []).map((v) => <option key={v.id} value={v.id}>{v.full_name}</option>)}
          </select>
          <div className="date-range">
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Başlangıç" />
            <span>—</span>
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Bitiş" />
          </div>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={ClipboardList} message="Muayene kaydı bulunamadı." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Tarih</th><th>Hayvan</th><th>Sahibi</th><th>Veteriner</th><th>Şikâyet</th><th>Teşhis</th><th>İlaç</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDate(e.exam_date)}</td>
                    <td><Link to={`/hayvanlar/${e.animal_id}`} className="strong-link">{e.animal_name}</Link></td>
                    <td>{e.owner_name}</td>
                    <td>{e.vet_name || '-'}</td>
                    <td className="truncate" title={e.complaint}>{e.complaint}</td>
                    <td className="truncate" title={e.diagnosis || ''}>{e.diagnosis || '-'}</td>
                    <td className="truncate" title={e.medication || ''}>{e.medication || '-'}</td>
                    <td className="actions">
                      <button className="icon-btn" title="Görüntüle" onClick={() => setViewing(e)}><Eye size={16} /></button>
                      <button className="icon-btn" title="Düzenle" onClick={() => crud.setEditing(e)}><Pencil size={16} /></button>
                      <button className="icon-btn danger" title="Sil" onClick={() => crud.setDeleting(e)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewing && (
        <Modal title="Muayene Detayı" onClose={() => setViewing(null)} width={600}>
          <dl className="info-list single">
            <div><dt>Hayvan</dt><dd>{viewing.animal_name} ({viewing.species})</dd></div>
            <div><dt>Sahibi</dt><dd>{viewing.owner_name}</dd></div>
            <div><dt>Veteriner</dt><dd>{viewing.vet_name || '-'}</dd></div>
            <div><dt>Muayene Tarihi</dt><dd>{formatDate(viewing.exam_date)}</dd></div>
            <div><dt>Şikâyet</dt><dd>{viewing.complaint}</dd></div>
            <div><dt>Teşhis</dt><dd>{viewing.diagnosis || '-'}</dd></div>
            <div><dt>Uygulanan Tedavi</dt><dd>{viewing.treatment || '-'}</dd></div>
            <div><dt>Kullanılan İlaç</dt><dd>{viewing.medication || '-'}</dd></div>
            <div><dt>Notlar</dt><dd>{viewing.notes || '-'}</dd></div>
          </dl>
        </Modal>
      )}
      {crud.editing && animals && vets && (
        <FormModal title={crud.editing.id ? 'Muayene Kaydını Düzenle' : 'Yeni Muayene Kaydı'} fields={examinationFields(animals, vets)}
          initial={crud.editing} onSubmit={crud.save} onClose={() => crud.setEditing(null)} />
      )}
      {crud.deleting && (
        <ConfirmDialog message={`"${crud.deleting.animal_name}" için ${formatDate(crud.deleting.exam_date)} tarihli muayene kaydı silinecek.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
