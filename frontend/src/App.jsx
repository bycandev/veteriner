import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Loader from './components/Loader.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Animals from './pages/Animals.jsx';
import AnimalDetail from './pages/AnimalDetail.jsx';
import Owners from './pages/Owners.jsx';
import OwnerDetail from './pages/OwnerDetail.jsx';
import Veterinarians from './pages/Veterinarians.jsx';
import Appointments from './pages/Appointments.jsx';
import Examinations from './pages/Examinations.jsx';
import Vaccinations from './pages/Vaccinations.jsx';
import Payments from './pages/Payments.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <Loader fullscreen />;

  return (
    <Routes>
      <Route path="/giris" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={user ? <Layout /> : <Navigate to="/giris" replace />}>
        <Route index element={<Dashboard />} />
        <Route path="hayvanlar" element={<Animals />} />
        <Route path="hayvanlar/:id" element={<AnimalDetail />} />
        <Route path="sahipler" element={<Owners />} />
        <Route path="sahipler/:id" element={<OwnerDetail />} />
        <Route path="veterinerler" element={<Veterinarians />} />
        <Route path="randevular" element={<Appointments />} />
        <Route path="muayeneler" element={<Examinations />} />
        <Route path="asilar" element={<Vaccinations />} />
        <Route path="odemeler" element={<Payments />} />
        <Route path="raporlar" element={<Reports />} />
        <Route path="kullanicilar" element={<Users />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
