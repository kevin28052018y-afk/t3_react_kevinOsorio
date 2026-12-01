// Ejemplo de cómo proteger las rutas en tu App.jsx (adapta los imports a tu estructura)
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './shared/ProtectedRoute';
import Login from './feature/Login';
import RecuperarPassword from './feature/RecuperarPassword';
import DashboardAdmin from './feature/DashboardAdmin';
import DashboardCapitan from './feature/DashboardCapitan';
import LandingFutbol from './feature/LandingFutbol';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingFutbol />} />
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar" element={<RecuperarPassword />} />
      <Route path="/admin" element={<ProtectedRoute roles={['administrador']}><DashboardAdmin /></ProtectedRoute>} />
      <Route path="/capitan" element={<ProtectedRoute roles={['capitan']}><DashboardCapitan /></ProtectedRoute>} />
    </Routes>
  );
}
