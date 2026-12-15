
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';

export default function Encabezado({
  cantidad = 0,
  onVerCarrito,
  isAuthenticated = false,
  onCerrarSesion,
}) {
  const [usuarioActivo, setUsuarioActivo] = useState('');
  const location = useLocation();
  const estaEnPanelAdmin = location.pathname.toLowerCase() === '/admin';

  useEffect(() => {
    const verificarUsuario = () => {
      const usuarioGuardado = localStorage.getItem('usuario_activo');
      setUsuarioActivo(usuarioGuardado || '');
    };

    verificarUsuario();
    window.addEventListener('storage', verificarUsuario);
    return () => window.removeEventListener('storage', verificarUsuario);
  }, []);

  const cerrarSesion = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('usuario_activo');
    localStorage.removeItem('usuario_rol');
    setUsuarioActivo('');
    onCerrarSesion?.();
  };

  return (
    <header className="site-header">
      <Navbar expand="xl" className="site-navbar">
        <Container className="header-container">
          <Navbar.Toggle
            aria-controls="menu-principal"
            aria-label="Abrir menú de navegación"
            className="header-toggle"
          />
          <Navbar.Brand as={Link} to="/" className="brand-link">
            <img
              src="/images/logos/Pok%C3%A9mon_Trading_Card_Game_logo_logo.svg.webp"
              alt="Logo de Pokémon"
              className="logo-header"
            />
          </Navbar.Brand>

          <Navbar.Collapse id="menu-principal" className="header-collapse">
            <Nav className="menu">
              <Nav.Link as={Link} to="/">INICIO</Nav.Link>
              <Nav.Link as={Link} to="/productos">PRODUCTOS</Nav.Link>
              <Nav.Link as={Link} to="/contacto">CONTACTO</Nav.Link>
            </Nav>

            <div className="header-actions">
              {usuarioActivo ? (
                <div className="user-info">
                  <span className="user-avatar" aria-hidden="true">
                    {usuarioActivo.charAt(0).toUpperCase()}
                  </span>
                  <span className="user-identity">
                    <span className="user-caption">Sesión iniciada</span>
                    <strong className="user-email" title={usuarioActivo}>
                      {usuarioActivo}
                    </strong>
                  </span>
                  {isAuthenticated && (
                    <Link
                      to={estaEnPanelAdmin ? '/' : '/admin'}
                      className="admin-link"
                    >
                      {estaEnPanelAdmin ? 'Salir del panel' : 'Administración'}
                    </Link>
                  )}
                  <button
                    onClick={cerrarSesion}
                    className="logout-button"
                    type="button"
                  >
                    Salir
                  </button>
                </div>
              ) : (
                <Link to="/login" className="login-link">
                  Iniciar sesión
                </Link>
              )}
              {onVerCarrito && (
                <Button
                  variant="outline-light"
                  onClick={onVerCarrito}
                  className="cart-button"
                  aria-label={`Abrir carrito, ${cantidad} productos`}
                >
                  <span aria-hidden="true">🛒</span>
                  <span>Carrito</span>
                  <span className="cart-count">{cantidad}</span>
                </Button>
              )}
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
}
