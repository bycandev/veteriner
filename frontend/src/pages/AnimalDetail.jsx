import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Pencil, Trash2, PawPrint, Phone, Mail, MapPin, Plus, Stethoscope, Syringe, CalendarDays, Wallet,
} from 'lucide-react';
import { useFetch } from '../hooks/useFetch';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';
import Loader from '../components/Loader.jsx';
import FormModal from '../components/FormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Badge, EmptyState, ErrorBox, Tabs, DueBadge } from '../components/ui.jsx';
import { animalFields, examinationFields, vaccinationFields, appointmentFields, paymentFields } from '../forms';
import { calcAge, formatDate, formatMoney } from '../utils/format';

export default function AnimalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: animal, loading, error, reload } = useFetch(`/animals/${id}`);
  const { data: owners } = useFetch('/owners');
  const { data: vets } = useFetch('/veterinarians');
  const [tab, setTab] = useState('exams');
  const [modal, setModal] = useState(null);       // hangi ekleme formu açık
  const [deleting, setDeleting] = useState(null); // { path, label }

  if (loading && !animal) return <Loader />;
  if (error) return <ErrorBox message={error} />;
  if (!animal || !owners || !vets) return <Loader />;

  const one = [animal];
  const FORMS = {
    animal: { title: 'Hayvan Kaydını Düzenle', fields: animalFields(owners), initial: animal, path: `/animals/${animal.id}`, method: 'PUT', msg: 'Hayvan kaydı güncellendi.' },
    exam: { title: 'Yeni Muayene Kaydı', fields: examinationFields(one, vets), initial: { animal_id: animal.id }, path: '/examinations', msg: 'Muayene kaydedildi.' },
    vacc: { title: 'Yeni Aşı Kaydı', fields: vaccinationFields(one), initial: { animal_id: animal.id }, path: '/vaccinations', msg: 'Aşı kaydedildi.' },
    appt: { title: 'Yeni Randevu', fields: appointmentFields(one, vets), initial: { animal_id: animal.id }, path: '/appointments', msg: 'Randevu oluşturuldu.' },
    pay: { title: 'Yeni Ödeme', fields: paymentFields([animal.owner], one), initial: { owner_id: animal.owner_id, animal_id: animal.id }, path: '/payments', msg: 'Ödeme kaydedildi.' },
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

  const delBtn = (path, label) => (
    <button className="icon-btn danger" title="Sil" onClick={() => setDeleting({ path, label, message: `${label} silinecek. Bu işlem geri alınamaz.` })}>
      <Trash2 size={16} />
    </button>
  );

  const o = animal.owner;
  const info = [
    ['Tür', animal.species], ['Irk', animal.breed], ['Cinsiyet', animal.gender],
    ['Doğum Tarihi', formatDate(animal.birth_date)], ['Yaş', calcAge(animal.birth_date)], ['Renk', animal.color],
    ['Mikroçip No', animal.microchip_no], ['Kayıt Tarihi', formatDate(animal.registered_at)],
  ];

  return (
    <div className="page">
      <div className="breadcrumb"><Link to="/hayvanlar"><ArrowLeft size={16} /> Hayvanlar</Link></div>

      <div className="detail-grid">
        <div className="card profile-card">
          <div className="profile-head">
            <div className="profile-avatar"><PawPrint size={32} /></div>
            <div>
              <h2>{animal.name}</h2>
              <p className="muted">{animal.species}{animal.breed ? ` • ${animal.breed}` : ''}</p>
            </div>
          </div>
          <dl className="info-list">
            {info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || '-'}</dd></div>)}
          </dl>
          {animal.notes && <div className="note-box"><strong>Özel Notlar</strong><p>{animal.notes}</p></div>}
          <div className="btn-row">
            <button className="btn btn-light" onClick={() => setModal('animal')}><Pencil size={16} /> Düzenle</button>
            <button className="btn btn-danger-light" onClick={() => setDeleting({
              path: `/animals/${animal.id}`, label: 'Hayvan kaydı', redirect: '/hayvanlar',
              message: `"${animal.name}" ve ona ait tüm randevu, muayene ve aşı kayıtları silinecek. Bu işlem geri alınamaz.`,
            })}><Trash2 size={16} /> Sil</button>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Hayvan Sahibi</h3></div>
          <Link to={`/sahipler/${o.id}`} className="owner-name">{o.full_name}</Link>
          <ul className="contact-list">
            <li><Phone size={16} /> <a href={`tel:${o.phone}`}>{o.phone}</a></li>
            {o.email && <li><Mail size={16} /> <a href={`mailto:${o.email}`}>{o.email}</a></li>}
            {o.address && <li><MapPin size={16} /> {o.address}</li>}
          </ul>
          <div className="mini-stats">
            <div><strong>{animal.examinations.length}</strong><span>Muayene</span></div>
            <div><strong>{animal.vaccinations.length}</strong><span>Aşı</span></div>
            <div><strong>{animal.appointments.length}</strong><span>Randevu</span></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header wrap">
          <Tabs active={tab} onChange={setTab} tabs={[
            { key: 'exams', label: 'Muayene Geçmişi', count: animal.examinations.length },
            { key: 'vaccs', label: 'Aşılar', count: animal.vaccinations.length },
            { key: 'appts', label: 'Randevular', count: animal.appointments.length },
            { key: 'pays', label: 'Ödemeler', count: animal.payments.length },
          ]} />
          {tab === 'exams' && <button className="btn btn-primary btn-sm" onClick={() => setModal('exam')}><Plus size={16} /> Muayene Ekle</button>}
          {tab === 'vaccs' && <button className="btn btn-primary btn-sm" onClick={() => setModal('vacc')}><Plus size={16} /> Aşı Ekle</button>}
          {tab === 'appts' && <button className="btn btn-primary btn-sm" onClick={() => setModal('appt')}><Plus size={16} /> Randevu Ekle</button>}
          {tab === 'pays' && <button className="btn btn-primary btn-sm" onClick={() => setModal('pay')}><Plus size={16} /> Ödeme Ekle</button>}
        </div>

        {tab === 'exams' && (animal.examinations.length === 0 ? <EmptyState icon={Stethoscope} message="Muayene kaydı yok." /> : (
          <div className="timeline">
            {animal.examinations.map((e) => (
              <div key={e.id} className="timeline-item">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <div className="timeline-head">
                    <strong>{formatDate(e.exam_date)}</strong>
                    <span className="muted">{e.vet_name || 'Veteriner belirtilmemiş'}</span>
                    {delBtn(`/examinations/${e.id}`, 'Muayene kaydı')}
                  </div>
                  <p><b>Şikâyet:</b> {e.complaint}</p>
                  {e.diagnosis && <p><b>Teşhis:</b> {e.diagnosis}</p>}
                  {e.treatment && <p><b>Tedavi:</b> {e.treatment}</p>}
                  {e.medication && <p><b>İlaç:</b> {e.medication}</p>}
                  {e.notes && <p className="muted"><b>Not:</b> {e.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        ))}

        {tab === 'vaccs' && (animal.vaccinations.length === 0 ? <EmptyState icon={Syringe} message="Aşı kaydı yok." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Aşı</th><th>Uygulama</th><th>Sonraki</th><th>Durum</th><th>Açıklama</th><th className="actions-col"></th></tr></thead>
              <tbody>
                {animal.vaccinations.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.vaccine_name}</strong></td>
                    <td>{formatDate(v.applied_date)}</td>
                    <td>{formatDate(v.next_date)}</td>
                    <td><DueBadge v={v} /></td>
                    <td className="muted">{v.description || '-'}</td>
                    <td className="actions">{delBtn(`/vaccinations/${v.id}`, 'Aşı kaydı')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {tab === 'appts' && (animal.appointments.length === 0 ? <EmptyState icon={CalendarDays} message="Randevu kaydı yok." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tarih</th><th>Saat</th><th>Neden</th><th>Veteriner</th><th>Durum</th><th className="actions-col"></th></tr></thead>
              <tbody>
                {animal.appointments.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDate(a.date)}</td><td>{a.time}</td><td>{a.reason}</td><td>{a.vet_name || '-'}</td>
                    <td><Badge>{a.status}</Badge></td>
                    <td className="actions">{delBtn(`/appointments/${a.id}`, 'Randevu')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {tab === 'pays' && (animal.payments.length === 0 ? <EmptyState icon={Wallet} message="Ödeme kaydı yok." /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tarih</th><th>İşlem</th><th>Yöntem</th><th>Durum</th><th className="num">Tutar</th><th className="actions-col"></th></tr></thead>
              <tbody>
                {animal.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDate(p.payment_date)}</td><td>{p.transaction_type}</td><td>{p.payment_method}</td>
                    <td><Badge>{p.status}</Badge></td><td className="num"><strong>{formatMoney(p.amount)}</strong></td>
                    <td className="actions">{delBtn(`/payments/${p.id}`, 'Ödeme kaydı')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {modal && (
        <FormModal title={FORMS[modal].title} fields={FORMS[modal].fields} initial={FORMS[modal].initial}
          onSubmit={submit} onClose={() => setModal(null)} />
      )}
      {deleting && (
        <ConfirmDialog message={deleting.message} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
