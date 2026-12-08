import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, PawPrint, Users, Stethoscope, CalendarDays, ClipboardList,
  Syringe, Wallet, FileText, UserCog, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const MENU = [
  { to: '/', label: 'Ana Sayfa', icon: LayoutDashboard, end: true },
  { to: '/hayvanlar', label: 'Hayvanlar', icon: PawPrint },
  { to: '/sahipler', label: 'Hayvan Sahipleri', icon: Users },
  { to: '/randevular', label: 'Randevular', icon: CalendarDays },
  { to: '/muayeneler', label: 'Muayene & Tedavi', icon: ClipboardList },
  { to: '/asilar', label: 'Aşı Takibi', icon: Syringe },
  { to: '/odemeler', label: 'Ödemeler & Gelir', icon: Wallet },
  { to: '/raporlar', label: 'Raporlar', icon: FileText },
  { to: '/veterinerler', label: 'Veterinerler', icon: Stethoscope },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = user?.role === 'admin'
    ? [...MENU, { to: '/kullanicilar', label: 'Kullanıcılar', icon: UserCog }]
    : MENU;

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-logo"><PawPrint size={22} /></div>
        <div>
          <div className="brand-name">VetCare</div>
          <div className="brand-sub">Klinik Yönetim Sistemi</div>
        </div>
        <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Menüyü kapat"><X size={18} /></button>
      </div>
      <nav className="sidebar-nav">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">VetCare v1.0</div>
    </aside>
  );
}
