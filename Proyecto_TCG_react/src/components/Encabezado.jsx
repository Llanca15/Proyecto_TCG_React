import React from 'react';
import { Link, useLocation } from 'react-router';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { esRolAdministrativo } from '../services/api.js';

export default function Encabezado({
  cantidad = 0,
  onVerCarrito,
  usuario = null,
  isAuthenticated = false,
  onCerrarSesion,
}) {
  const location = useLocation();
  const estaEnPanelAdmin = location.pathname.toLowerCase() === '/admin';
  const nombreVisible = usuario?.email || '';
  const puedeAdministrar = usuario ? esRolAdministrativo(usuario.rol) : isAuthenticated;

  return (
    <header className="p-0">
      <Navbar expand="md" className="p-3">
        <Container className="header-container">
          <Navbar.Brand as={Link} to="/" className="m-0 p-0">
            <img
              src="/images/logos/Pok%C3%A9mon_Trading_Card_Game_logo_logo.svg.webp"
              alt="Logo de Pokémon"
              className="logo-header"
            />
          </Navbar.Brand>

          <Navbar.Toggle
            aria-controls="menu-principal"
            className="bg-light my-2"
          />

          <Navbar.Collapse id="menu-principal">
            <Nav className="menu align-items-center">
              <Nav.Link as={Link} to="/">INICIO</Nav.Link>
              <Nav.Link as={Link} to="/productos">PRODUCTOS</Nav.Link>
              <Nav.Link as={Link} to="/contacto">CONTACTO</Nav.Link>
              <Nav.Link as={Link} to="/liga-pokemon">LIGA</Nav.Link>

              {nombreVisible ? (
                <div className="user-info">
                  <span>
                    👤 <strong>{nombreVisible}</strong>
                    {usuario?.rol && (
                      <span className="badge bg-light text-dark ms-2">{usuario.rol}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={onCerrarSesion}
                    className="btn btn-sm btn-outline-light"
                    style={{
                      fontSize: '12px',
                      padding: '2px 8px',
                      borderRadius: '15px',
                    }}
                  >
                    Salir
                  </button>
                  {puedeAdministrar && (
                    <Nav.Link
                      as={Link}
                      to={estaEnPanelAdmin ? '/' : '/admin'}
                      className="d-inline-block"
                    >
                      {estaEnPanelAdmin ? 'SALIR DEL PANEL' : 'ENTRAR AL PANEL'}
                    </Nav.Link>
                  )}
                </div>
              ) : (
                <Nav.Link as={Link} to="/login">
                  INICIAR SESIÓN
                </Nav.Link>
              )}
            </Nav>

            {onVerCarrito && (
              <Button
                variant="outline-light"
                onClick={onVerCarrito}
                className="cart-button rounded-pill px-3 py-2"
              >
                🛒 Carrito
                <span className="badge bg-warning text-dark ms-2">
                  {cantidad}
                </span>
              </Button>
            )}
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </header>
  );
}
