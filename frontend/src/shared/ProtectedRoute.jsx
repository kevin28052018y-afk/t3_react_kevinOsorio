import { Navigate } from 'react-router-dom';
import { getSesion, cerrarSesion } from './api';

// Solo para la experiencia de usuario. La seguridad real la hace el backend
// (middleware auth + soloRol); esto evita mostrar pantallas que no le corresponden.
function tokenVigente(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function ProtectedRoute({ roles, children }) {
  const sesion = getSesion();

  if (!sesion?.token || !tokenVigente(sesion.token)) {
    cerrarSesion();
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(sesion.rol)) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
