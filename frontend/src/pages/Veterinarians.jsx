import { Plus, Pencil, Trash2, Stethoscope, Phone, Mail } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { useCrud } from '../hooks/useCrud';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PageHeader, EmptyState, ErrorBox } from '../components/ui.jsx';
import { vetFields } from '../forms';
import { initials } from '../utils/format';

export default function Veterinarians() {
  const { data: vets, loading, error, reload } = useFetch('/veterinarians');
  const crud = useCrud('/veterinarians', reload, {
    created: 'Veteriner eklendi.', updated: 'Veteriner bilgileri güncellendi.', deleted: 'Veteriner silindi.',
  });

  return (
    <div className="page">
      <PageHeader title="Veterinerler" subtitle="Klinikte görev yapan veteriner hekimler">
        <button className="btn btn-primary" onClick={() => crud.setEditing({})}><Plus size={18} /> Yeni Veteriner</button>
      </PageHeader>

      {loading ? <Loader /> : error ? <ErrorBox message={error} /> : vets.length === 0 ? (
        <div className="card"><EmptyState icon={Stethoscope} message="Henüz veteriner kaydı yok." /></div>
      ) : (
        <div className="vet-grid">
          {vets.map((v) => (
            <div key={v.id} className="card vet-card">
              <div className="vet-head">
                <span className="avatar avatar-lg">{initials(v.full_name.replace(/^Dr\.?\s*/i, ''))}</span>
                <div>
                  <h3>{v.full_name}</h3>
                  <p className="muted">{v.specialty || 'Genel'}</p>
                </div>
              </div>
              <ul className="contact-list">
                <li><Phone size={15} /> {v.phone || <span className="muted">-</span>}</li>
                <li><Mail size={15} /> {v.email || <span className="muted">-</span>}</li>
              </ul>
              <div className="mini-stats compact">
                <div><strong>{v.today_appointments}</strong><span>Bugünkü randevu</span></div>
                <div><strong>{v.exam_count}</strong><span>Toplam muayene</span></div>
              </div>
              <div className="btn-row">
                <button className="btn btn-light btn-sm" onClick={() => crud.setEditing(v)}><Pencil size={15} /> Düzenle</button>
                <button className="btn btn-danger-light btn-sm" onClick={() => crud.setDeleting(v)}><Trash2 size={15} /> Sil</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {crud.editing && (
        <FormModal title={crud.editing.id ? 'Veteriner Bilgilerini Düzenle' : 'Yeni Veteriner'} fields={vetFields()}
          initial={crud.editing} onSubmit={crud.save} onClose={() => crud.setEditing(null)} width={600} />
      )}
      {crud.deleting && (
        <ConfirmDialog
          message={`"${crud.deleting.full_name}" silinecek. Geçmiş randevu ve muayene kayıtları korunur, ancak veteriner bilgisi boş görünür.`}
          onConfirm={crud.remove} onClose={() => crud.setDeleting(null)} />
      )}
    </div>
  );
}
