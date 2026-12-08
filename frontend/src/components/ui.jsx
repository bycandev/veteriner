// Küçük, sık kullanılan arayüz parçaları.
import { Link } from 'react-router-dom';
import { Inbox, AlertCircle, Search } from 'lucide-react';
import { STATUS_VARIANT } from '../constants';

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function Badge({ children, variant }) {
  const v = variant || STATUS_VARIANT[children] || 'muted';
  return <span className={`badge badge-${v}`}>{children}</span>;
}

export function EmptyState({ message = 'Henüz kayıt bulunmuyor.', icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <Icon size={36} />
      <p>{message}</p>
    </div>
  );
}

export function ErrorBox({ message }) {
  return <div className="alert alert-error"><AlertCircle size={18} /> {message}</div>;
}

export function SearchInput({ value, onChange, placeholder = 'Ara...' }) {
  return (
    <div className="search-input">
      <Search size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, color = 'green', to }) {
  const body = (
    <>
      <div className={`stat-icon stat-${color}`}><Icon size={22} /></div>
      <div className="stat-text">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
    </>
  );
  return to ? <Link to={to} className="stat-card">{body}</Link> : <div className="stat-card">{body}</div>;
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.key} className={`tab ${active === t.key ? 'active' : ''}`} onClick={() => onChange(t.key)}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Aşının yaklaşan/gecikmiş durumunu gösteren rozet. */
export function DueBadge({ v }) {
  if (v.status !== 'Uygulandı') return <Badge>{v.status}</Badge>;
  if (!v.next_date) return <Badge variant="success">Uygulandı</Badge>;
  if (v.due_state === 'overdue') return <Badge variant="danger">{Math.abs(v.days_left)} gün gecikti</Badge>;
  if (v.due_state === 'upcoming') {
    return <Badge variant="warning">{v.days_left === 0 ? 'Bugün' : `${v.days_left} gün kaldı`}</Badge>;
  }
  return <Badge variant="success">Takipte</Badge>;
}
