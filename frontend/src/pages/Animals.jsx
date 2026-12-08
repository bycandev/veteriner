import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2, PawPrint } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox, SearchInput } from '../components/ui.jsx';
import { animalFields } from '../forms';
import { calcAge, matches, formatDate } from '../utils/format';

export default function Animals() {
  const { data: animals, loading, error, reload } = useFetch('/animals');
  const { data: owners } = useFetch('/owners');
  const crud = useCrud('/animals', reload, {
    created: 'Yeni hayvan kaydedildi.', updated: 'Hayvan kaydı güncellendi.', deleted: 'Hayvan kaydı silindi.',
  });
  const [q, setQ] = useState('');
  const [species, setSpecies] = useState('');

  const speciesList = useMemo(() => [...new Set((animals || []).map((a) => a.species))].sort((a, b) => a.localeCompare(b, 'tr')), [animals]);
  const list = useMemo(() => (animals || []).filter((a) =>
    (!species || a.species === species) && matches(q, a.name, a.breed, a.owner_name, a.microchip_no, a.species, a.color)), [animals, q, species]);

  return (
    <div className="page">
      <PageHeader title="Hayvanlar" subtitle={`${animals?.length ?? 0} kayıtlı hayvan`}>
        <button className="btn btn-primary" onClick={() => crud.setEditing({})} disabled={!owners}>
          <Plus size={18} /> Yeni Hayvan
        </button>
      </PageHeader>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={q} onChange={setQ} placeholder="Ad, ırk, sahip veya mikroçip ara..." />
          <select value={species} onChange={(e) => setSpecies(e.target.value)} className="filter-select">
            <option value="">Tüm türler</option>
            {speciesList.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {loading ? <Loader /> : error ? <ErrorBox message={error} /> : list.length === 0 ? (
          <EmptyState icon={PawPrint} message={animals.length ? 'Aramanızla eşleşen hayvan bulunamadı.' : 'Henüz hayvan kaydı yok. "Yeni Hayvan" ile ekleyebilirsiniz.'} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Hayvan</th><th>Tür / Irk</th><th>Cinsiyet</th><th>Yaş</th><th>Sahibi</th><th>Mikroçip</th><th>Kayıt</th><th className="actions-col">İşlemler</th></tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id}>
                    <td><Link to={`/hayvanlar/${a.id}`} className="strong-link">{a.name}</Link></td>
                    <td>{a.species}{a.breed && <span className="muted"> / {a.breed}</span>}</td>
                    <td>{a.gender}</td>
                    <td>{calcAge(a.birth_date)}</td>
                    <td><Link to={`/sahipler/${a.owner_id}`}>{a.owner_name}</Link></td>
                    <td className="mono">{a.microchip_no || '-'}</td>
                    <td>{formatDate(a.registered_at)}</td>
                    <td className="actions">
                      <Link to={`/hayvanlar/${a.id}`} className="icon-btn" title="Detay"><Eye size={16} /></Link>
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

      {crud.editing && owners && (
        <FormModal
          title={crud.editing.id ? 'Hayvan Kaydını Düzenle' : 'Yeni Hayvan Kaydı'}
          fields={animalFields(owners)}
          initial={crud.editing}
          onSubmit={crud.save}
          onClose={() => crud.setEditing(null)}
        />
      )}
      {crud.deleting && (
        <ConfirmDialog
          message={`"${crud.deleting.name}" adlı hayvanın kaydı silinecek. Bu hayvana ait randevu, muayene ve aşı kayıtları da silinir. Bu işlem geri alınamaz.`}
          onConfirm={crud.remove}
          onClose={() => crud.setDeleting(null)}
        />
      )}
    </div>
  );
}
