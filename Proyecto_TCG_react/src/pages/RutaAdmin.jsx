import { Navigate } from 'react-router';

export default function ProtectedRoute({
  children,
  isAuthenticated,
  isCheckingAuth = false,
}) {
  if (isCheckingAuth) {
    return <p role="status">Verificando permisos...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}