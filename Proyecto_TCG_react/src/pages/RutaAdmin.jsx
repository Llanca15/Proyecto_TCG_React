import { Link, Navigate } from 'react-router';
import { Alert, Button, Container } from 'react-bootstrap';

export default function ProtectedRoute({
  children,
  usuario,
  cargandoSesion = false,
  rolesPermitidos = ['JEFE', 'EMPLEADO'],
  isAuthenticated,
}) {
  if (cargandoSesion) {
    return (
      <Container className="py-5 text-center">
        <p role="status">Verificando sesión…</p>
      </Container>
    );
  }

  // Compatibilidad con uso booleano simple si no se pasa objeto usuario
  if (usuario === undefined) {
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />;
    }
    return children;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return (
      <Container className="py-5" style={{ maxWidth: 640 }}>
        <Alert variant="warning" role="alert">
          No tienes permisos para acceder al panel de administración (rol actual: {usuario.rol}).
        </Alert>
        <Button as={Link} to="/" variant="primary">
          Volver al inicio
        </Button>
      </Container>
    );
  }

  return children;
}
