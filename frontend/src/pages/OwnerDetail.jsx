import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Phone, Mail, MapPin, Plus, PawPrint, Wallet, CalendarDays } from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Badge, EmptyState, ErrorBox } from '../components/ui.jsx';
import { ownerFields, animalFields, paymentFields } from '../forms';
import { calcAge, formatDate, formatMoney, initials } from '../utils/format';

export default function OwnerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: owner, loading, error, reload } = useFetch(`/owners/${id}`);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  if (loading && !owner) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!owner) return <Loader />;

  const animalsWithOwner = owner.animals.map((a) => ({ ...a, owner_id: owner.id }));
  const FORMS = {
    owner: { title: 'Hayvan Sahibini Düzenle', fields: ownerFields(), initial: owner, path: `/owners/${owner.id}`, method: 'PUT', msg: 'Bilgiler güncellendi.' },
    animal: { title: 'Yeni Hayvan Kaydı', fields: animalFields([owner]), initial: { owner_id: owner.id }, path: '/animals', msg: 'Hayvan kaydedildi.' },
    pay: { title: 'Yeni Ödeme', fields: paymentFields([owner], animalsWithOwner), initial: { owner_id: owner.id }, path: '/payments', msg: 'Ödeme kaydedildi.' },
  };

  const submit = async (values) => {
    const f = FORMS[modal];
    await api(f.path, { method: f.method || 'POST', body: values });
    toast.success(f.msg);
    setModal(null);
    reload();
  };

  const confirmDelete = async () => {
    await api(deleting.path, { method: 'DELETE' });
    toast.success(`${deleting.label} silindi.`);
    if (deleting.redirect) navigate(deleting.redirect);
    else { setDeleting(null); reload(); }
  };

  return (
    <div className="page">
      <div className="breadcrumb"><Link to="/sahipler"><ArrowLeft size={16} /> Hayvan Sahipleri</Link></div>

      <div className="detail-grid">
        <div className="card profile-card">
          <div className="profile-head">
            <div className="profile-avatar blue">{initials(owner.full_name)}</div>
            <div>
              <h2>{owner.full_name}</h2>
              <p className="muted"><CalendarDays size={14} /> Kayıt: {formatDate(owner.registered_at)}</p>
            </div>
          </div>
          <ul className="contact-list">
            <li><Phone size={16} /> <a href={`tel:${owner.phone}`}>{owner.phone}</a></li>
            <li><Mail size={16} /> {owner.email ? <a href={`mailto:${owner.email}`}>{owner.email}</a> : <span className="muted">E-posta yok</span>}</li>
            <li><MapPin size={16} /> {owner.address || <span className="muted">Adres yok</span>}</li>
          </ul>
          <div className="btn-row">
            <button className="btn btn-light" onClick={() => setModal('owner')}><Pencil size={16} /> Düzenle</button>
            <button className="btn btn-danger-light" onClick={() => setDeleting({
              path: `/owners/${owner.id}`, label: 'Hayvan sahibi', redirect: '/sahipler',
              message: `"${owner.full_name}" kaydı silinecek. Kayıtlı hayvanı veya ödemesi olan kişiler silinemez.`,
            })}><Trash2 size={16} /> Sil</button>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Özet</h3></div>
          <div className="mini-stats">
            <div><strong>{owner.animal_count}</strong><span>Hayvan</span></div>
            <div><strong>{formatMoney(owner.total_paid)}</strong><span>Toplam Ödeme</span></div>
            <div><strong className={owner.total_pending ? 'text-warning' : ''}>{formatMoney(owner.total_pending)}</strong><span>Bekleyen</span></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Hayvanları</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setModal('animal')}><Plus size={16} /> Hayvan Ekle</button>
        </div>
        {owner.animals.length === 0 ? <EmptyState icon={PawPrint} message="Bu kişiye kayıtlı hayvan yok." /> : (
          <div className="animal-cards">
            {owner.animals.map((a) => (
              <Link key={a.id} to={`/hayvanlar/${a.id}`} className="animal-card">
                <div className="avatar-sm"><PawPrint size={18} /></div>
                <div>
                  <strong>{a.name}</strong>
                  <small>{a.species}{a.breed ? ` • ${a.breed}` : ''} • {a.gender} • {calcAge(a.birth_date)}</small>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Ödeme Geçmişi</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setModal('pay')}><Plus size={16} /> Ödeme Ekle</button>
        </div>
        {owner.payments.length === 0 ? <EmptyState icon={Wallet} message="Ödeme kaydı yok." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tarih</th><th>Hayvan</th><th>İşlem</th><th>Yöntem</th><th>Durum</th><th className="num">Tutar</th><th className="actions-col"></th></tr></thead>
              <tbody>
                {owner.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDate(p.payment_date)}</td><td>{p.animal_name || '-'}</td><td>{p.transaction_type}</td>
                    <td>{p.payment_method}</td><td><Badge>{p.status}</Badge></td>
                    <td className="num"><strong>{formatMoney(p.amount)}</strong></td>
                    <td className="actions">
                      <button className="icon-btn danger" title="Sil" onClick={() => setDeleting({
                        path: `/payments/${p.id}`, label: 'Ödeme kaydı', message: `${formatMoney(p.amount)} tutarındaki ödeme kaydı silinecek.`,
                      })}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <FormModal title={FORMS[modal].title} fields={FORMS[modal].fields} initial={FORMS[modal].initial}
          onSubmit={submit} onClose={() => setModal(null)} />
      )}
      {deleting && <ConfirmDialog message={deleting.message} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />}
    </div>
  );
}
