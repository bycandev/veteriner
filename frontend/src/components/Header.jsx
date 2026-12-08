import { useEffect, useRef, useState } from 'react';
import { Menu, LogOut, KeyRound, ChevronDown, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatLongDate, initials } from '../utils/format';
import ChangePasswordModal from './ChangePasswordModal.jsx';

export default function Header({ onMenu }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const ref = useRef(null);

  // Menü dışına tıklanınca kapat
  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Menüyü aç"><Menu size={22} /></button>
      <div className="topbar-title">
        <h1>VetCare <span>— Veteriner Klinik Yönetim Sistemi</span></h1>
        <p><CalendarDays size={14} /> {formatLongDate()}</p>
      </div>
      <div className="user-menu" ref={ref}>
        <button className="user-chip" onClick={() => setOpen((o) => !o)}>
          <span className="avatar">{initials(user?.full_name)}</span>
          <span className="user-info">
            <strong>{user?.full_name}</strong>
            <small>{user?.role === 'admin' ? 'Yönetici' : 'Personel'}</small>
          </span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="dropdown">
            <div className="dropdown-head">
              <strong>{user?.full_name}</strong>
              <small>@{user?.username}</small>
            </div>
            <button onClick={() => { setOpen(false); setPwOpen(true); }}><KeyRound size={16} /> Şifre Değiştir</button>
            <button className="danger" onClick={logout}><LogOut size={16} /> Çıkış Yap</button>
          </div>
        )}
      </div>
      {pwOpen && <ChangePasswordModal onClose={() => setPwOpen(false)} />}
    </header>
  );
}
