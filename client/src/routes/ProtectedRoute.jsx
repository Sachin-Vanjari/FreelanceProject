import { Navigate, Outlet } from 'react-router-dom';

function ProtectedRoute({ token, logout }) {
  if (!token) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default ProtectedRoute;
