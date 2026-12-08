import { useState } from 'react';
import { PawPrint, User, Lock, Eye, EyeOff, AlertCircle, ShieldCheck, CalendarDays, Syringe } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!username.trim()) errs.username = 'Kullanıcı adı zorunludur.';
    if (!password) errs.password = 'Şifre zorunludur.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-hero">
        <div className="login-brand">
          <div className="brand-logo big"><PawPrint size={30} /></div>
          <div>
            <h1>VetCare</h1>
            <p>Veteriner Klinik Yönetim Sistemi</p>
          </div>
        </div>
        <h2>Kliniğinizi tek ekrandan, kolayca yönetin.</h2>
        <ul className="login-features">
          <li><CalendarDays size={18} /> Randevu ve muayene takibi</li>
          <li><Syringe size={18} /> Yaklaşan ve geciken aşı hatırlatmaları</li>
          <li><ShieldCheck size={18} /> Güvenli kullanıcı girişi ve kayıtlar</li>
        </ul>
      </div>

      <div className="login-form-wrap">
        <form className="login-card" onSubmit={submit} noValidate>
          <h3>Hoş geldiniz</h3>
          <p className="muted">Devam etmek için hesabınızla giriş yapın.</p>

          {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

          <div className="form-field">
            <label htmlFor="username">Kullanıcı Adı</label>
            <div className={`input-icon ${errors.username ? 'invalid' : ''}`}>
              <User size={18} />
              <input id="username" value={username} autoComplete="username" autoFocus
                onChange={(e) => { setUsername(e.target.value); setErrors((x) => ({ ...x, username: null })); }}
                placeholder="Kullanıcı adınız" />
            </div>
            {errors.username && <small className="field-error">{errors.username}</small>}
          </div>

          <div className="form-field">
            <label htmlFor="password">Şifre</label>
            <div className={`input-icon ${errors.password ? 'invalid' : ''}`}>
              <Lock size={18} />
              <input id="password" type={showPw ? 'text' : 'password'} value={password} autoComplete="current-password"
                onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: null })); }}
                placeholder="Şifreniz" />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <small className="field-error">{errors.password}</small>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}
