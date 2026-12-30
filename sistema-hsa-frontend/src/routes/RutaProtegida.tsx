import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth';

export default function RutaProtegida() {

  const { sesion } = useAuth();

  if (!sesion) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}