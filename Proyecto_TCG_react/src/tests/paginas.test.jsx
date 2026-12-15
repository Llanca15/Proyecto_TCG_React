import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import Encabezado from '../components/Encabezado.jsx';
import PiePagina from '../components/PiePagina.jsx';
import Portada from '../components/Portada.jsx';
import Contacto from '../pages/Contacto.jsx';
import Inicio from '../pages/Inicio.jsx';
import LigaPokemon from '../pages/Liga_pokemon.jsx';
import Login from '../pages/Login.jsx';
import ProtectedRoute from '../pages/RutaAdmin.jsx';
import Productos from '../pages/Productos.jsx';
import { formatearPrecio } from '../utils/Formato.jsx';
import productos from '../data/productos.js';
import { iniciarSesion, registrarCuenta } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  iniciarSesion: vi.fn(),
  mensajeErrorApi: vi.fn((error, fallback) => error?.message || fallback),
  registrarCuenta: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('páginas y componentes de navegación', () => {
  it('renderiza portada, pie de página y página de inicio', () => {
    const { rerender } = render(<Portada />);
    expect(screen.getByRole('heading', { name: 'Quienes Somos ?' })).toBeInTheDocument();

    rerender(<PiePagina />);
    expect(screen.getByText('Pobres TCG Store')).toBeInTheDocument();

    rerender(<Inicio />);
    expect(screen.getByRole('heading', { name: 'Bienvenido a Pokémon TCG' })).toBeInTheDocument();
  });

  it('muestra la página de contacto con sus opciones y enlace a la liga', () => {
    render(
      <MemoryRouter>
        <Contacto />
      </MemoryRouter>
    );

    expect(screen.getByLabelText('Asunto')).toHaveValue('pedido');
    expect(screen.getByRole('link', { name: 'LIGA' })).toHaveAttribute(
      'href',
      '/liga-pokemon'
    );
  });

  it('muestra los oponentes de la liga', () => {
    const { container } = render(
      <MemoryRouter>
        <LigaPokemon />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Liga Pokémon' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ogerpon Planta EX' })).toBeInTheDocument();
    fireEvent.submit(container.querySelector('.liga-info'));
  });

  it('permite acceso protegido solo cuando está autenticado', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/privado']}>
        <Routes>
          <Route
            path="/privado"
            element={<ProtectedRoute isAuthenticated={false}>Privado</ProtectedRoute>}
          />
          <Route path="/login" element={<p>Iniciar sesión requerido</p>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Iniciar sesión requerido')).toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <ProtectedRoute isAuthenticated>Contenido privado</ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('Contenido privado')).toBeInTheDocument();
  });

  it('filtra el catálogo por texto y categoría', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Productos productos={productos} onAgregar={vi.fn()} />
      </MemoryRouter>
    );

    await user.type(screen.getByPlaceholderText(/Buscar coleccion/), 'pitch black');
    expect(screen.getByText('ETB PITCH BLACK')).toBeInTheDocument();
    expect(screen.queryByText('ETB ACENDED HEROES')).not.toBeInTheDocument();
  });
});

describe('navegación y autenticación', () => {
  it('muestra la ruta accesible del logo y el carrito', () => {
    render(
      <MemoryRouter>
        <Encabezado cantidad={2} onVerCarrito={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: 'Logo de Pokémon' })).toHaveAttribute(
      'src',
      '/images/logos/Pok%C3%A9mon_Trading_Card_Game_logo_logo.svg.webp'
    );
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('muestra al usuario autenticado y limpia la sesión al salir del panel', async () => {
    const user = userEvent.setup();
    const onCerrarSesion = vi.fn();
    localStorage.setItem('usuario_activo', 'Entrenador');
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Encabezado
          isAuthenticated
          onCerrarSesion={onCerrarSesion}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Entrenador')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Salir del panel' })).toHaveAttribute(
      'href',
      '/'
    );
    await user.click(screen.getByRole('button', { name: 'Salir' }));
    expect(localStorage.getItem('usuario_activo')).toBeNull();
    expect(onCerrarSesion).toHaveBeenCalledOnce();
  });

  it('registra una cuenta con el backend e inicia la sesión recibida', async () => {
    const user = userEvent.setup();
    const setIsAuthenticated = vi.fn();
    registrarCuenta.mockResolvedValue({
      token: 'jwt-cliente',
      email: 'nora@example.com',
      rol: 'CLIENTE',
    });
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/" element={<p>Inicio</p>} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
    await user.type(screen.getByLabelText('Correo electrónico'), 'nora@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'clave-segura-1');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'clave-segura-1');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('Inicio')).toBeInTheDocument();
    expect(registrarCuenta).toHaveBeenCalledWith({
      email: 'nora@example.com',
      password: 'clave-segura-1',
    });
    expect(localStorage.getItem('auth_token')).toBe('jwt-cliente');
    expect(localStorage.getItem('usuario_activo')).toBe('nora@example.com');
    expect(localStorage.getItem('usuario_rol')).toBe('CLIENTE');
    expect(setIsAuthenticated).toHaveBeenCalledWith(false);
  });

  it('muestra errores de contraseña y usa el backend para autenticar al administrador', async () => {
    const user = userEvent.setup();
    const setIsAuthenticated = vi.fn();
    iniciarSesion.mockResolvedValue({
      token: 'jwt-jefe',
      email: 'jefe@tienda.cl',
      rol: 'JEFE',
    });
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/admin" element={<p>Panel de administración</p>} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
    await user.type(screen.getByLabelText('Correo electrónico'), 'jefe@tienda.cl');
    await user.type(screen.getByLabelText('Contraseña'), 'clave-segura-1');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'clave-distinta');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Las contraseñas no coinciden.');

    await user.click(screen.getByRole('button', { name: 'Inicia sesión' }));
    await user.clear(screen.getByLabelText('Contraseña'));
    await user.type(screen.getByLabelText('Contraseña'), 'clave-del-jefe');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByText('Panel de administración')).toBeInTheDocument();
    expect(iniciarSesion).toHaveBeenCalledWith({
      email: 'jefe@tienda.cl',
      password: 'clave-del-jefe',
    });
    expect(localStorage.getItem('auth_token')).toBe('jwt-jefe');
    expect(setIsAuthenticated).toHaveBeenCalledWith(true);
  });

  it('formatea precios en moneda chilena', () => {
    expect(formatearPrecio(24990)).toMatch(/24\.990/);
  });
});
