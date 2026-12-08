import { Link } from 'react-router-dom';
import {
  PawPrint, Users, CalendarDays, Syringe, Stethoscope, Wallet, Clock, ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useFetch } from '../hooks/useFetch';
import Loader from '../components/Loader.jsx';
import { PageHeader, StatCard, Badge, EmptyState, ErrorBox, DueBadge } from '../components/ui.jsx';
import { formatDate, formatMoney, shortMoney } from '../utils/format';
import { CHART_COLORS } from '../constants';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/dashboard');

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} />;

  const s = data.stats;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';

  return (
    <div className="page">
      <PageHeader title={`${greet}, ${user.full_name.split(' ')[0]}`} subtitle="Kliniğinizin bugünkü genel durumu" />

      <div className="stat-grid">
        <StatCard icon={PawPrint} label="Toplam Hayvan" value={s.total_animals} sub="Kayıtlı hasta" to="/hayvanlar" />
        <StatCard icon={Users} label="Hayvan Sahibi" value={s.total_owners} sub="Kayıtlı müşteri" color="blue" to="/sahipler" />
        <StatCard icon={CalendarDays} label="Bugünkü Randevular" value={s.today_appointments}
          sub={`${s.pending_appointments} onay bekliyor`} color="amber" to="/randevular" />
        <StatCard icon={Syringe} label="Yaklaşan Aşılar" value={s.upcoming_vaccinations}
          sub={s.overdue_vaccinations ? `${s.overdue_vaccinations} aşı gecikmiş!` : '30 gün içinde'}
          color={s.overdue_vaccinations ? 'red' : 'purple'} to="/asilar" />
        <StatCard icon={Stethoscope} label="Tamamlanan Muayeneler" value={s.completed_examinations}
          sub={`Bu ay: ${s.month_examinations}`} color="teal" to="/muayeneler" />
        <StatCard icon={Wallet} label="Günlük Gelir" value={formatMoney(s.daily_income)}
          sub={`Bu ay: ${formatMoney(s.monthly_income)}`} to="/odemeler" />
      </div>

      <div className="grid-2-1">
        <div className="card">
          <div className="card-header"><h3>Son 7 Günlük Gelir</h3><Link to="/odemeler" className="link">Detay <ChevronRight size={14} /></Link></div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.income_last7} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={shortMoney} width={56} />
                <Tooltip formatter={(v) => [formatMoney(v), 'Gelir']} cursor={{ fill: '#f0fdf4' }} />
                <Bar dataKey="total" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Tür Dağılımı</h3></div>
          {data.species_distribution.length === 0 ? <EmptyState message="Henüz hayvan kaydı yok." /> : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={data.species_distribution} dataKey="count" nameKey="species" innerRadius={55} outerRadius={88} paddingAngle={2}>
                    {data.species_distribution.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} hayvan`, n]} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3>Bugünkü Randevular</h3><Link to="/randevular" className="link">Tümü <ChevronRight size={14} /></Link></div>
          {data.today_appointment_list.length === 0 ? <EmptyState message="Bugün için randevu yok." /> : (
            <ul className="list">
              {data.today_appointment_list.map((a) => (
                <li key={a.id} className="list-item">
                  <div className="time-pill"><Clock size={14} /> {a.time}</div>
                  <div className="list-main">
                    <Link to={`/hayvanlar/${a.animal_id}`}><strong>{a.animal_name}</strong></Link> <span className="muted">({a.species})</span>
                    <small>{a.reason} • {a.owner_name}{a.vet_name ? ` • ${a.vet_name}` : ''}</small>
                  </div>
                  <Badge>{a.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h3>Yaklaşan Randevular</h3><Link to="/randevular" className="link">Tümü <ChevronRight size={14} /></Link></div>
          {data.upcoming_appointments.length === 0 ? <EmptyState message="Yaklaşan randevu yok." /> : (
            <ul className="list">
              {data.upcoming_appointments.map((a) => (
                <li key={a.id} className="list-item">
                  <div className="date-pill"><span>{a.date.slice(8, 10)}.{a.date.slice(5, 7)}</span><small>{a.time}</small></div>
                  <div className="list-main">
                    <Link to={`/hayvanlar/${a.animal_id}`}><strong>{a.animal_name}</strong></Link>
                    <small>{a.reason} • {a.owner_name}</small>
                  </div>
                  <Badge>{a.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h3>Son Eklenen Hayvanlar</h3><Link to="/hayvanlar" className="link">Tümü <ChevronRight size={14} /></Link></div>
          {data.recent_animals.length === 0 ? <EmptyState message="Henüz hayvan kaydı yok." /> : (
            <ul className="list">
              {data.recent_animals.map((a) => (
                <li key={a.id} className="list-item">
                  <div className="avatar-sm"><PawPrint size={16} /></div>
                  <div className="list-main">
                    <Link to={`/hayvanlar/${a.id}`}><strong>{a.name}</strong></Link>
                    <small>{a.species}{a.breed ? ` / ${a.breed}` : ''} • {a.owner_name}</small>
                  </div>
                  <span className="muted small">{formatDate(a.registered_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h3>Aşı Hatırlatmaları</h3><Link to="/asilar" className="link">Tümü <ChevronRight size={14} /></Link></div>
          {data.upcoming_vaccination_list.length === 0 ? <EmptyState message="Yaklaşan veya geciken aşı yok." /> : (
            <ul className="list">
              {data.upcoming_vaccination_list.map((v) => (
                <li key={v.id} className="list-item">
                  <div className={`avatar-sm ${v.due_state === 'overdue' ? 'danger' : ''}`}><Syringe size={16} /></div>
                  <div className="list-main">
                    <Link to={`/hayvanlar/${v.animal_id}`}><strong>{v.animal_name}</strong></Link> — {v.vaccine_name}
                    <small>{formatDate(v.next_date)} • {v.owner_name} ({v.owner_phone})</small>
                  </div>
                  <DueBadge v={v} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
