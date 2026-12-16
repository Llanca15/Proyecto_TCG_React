import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

const authMocks = vi.hoisted(() => ({
  iniciarSesion: vi.fn(),
  registrarCuenta: vi.fn(),
}));

vi.mock('../services/api.js', () => ({
  iniciarSesion: authMocks.iniciarSesion,
  registrarCuenta: authMocks.registrarCuenta,
  esRolAdministrativo: (rol) => rol === 'JEFE' || rol === 'EMPLEADO',
  mensajeErrorApi: (error, mensajePredeterminado) =>
    error?.message || mensajePredeterminado,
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

  it('valida el formulario de contacto en JS y muestra errores contextuales o confirmación', async () => {
    const user = userEvent.setup();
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

    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(screen.getByText('Ingresa tu nombre completo (mínimo 2 caracteres).')).toBeInTheDocument();
    expect(screen.getByText('Ingresa un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('El mensaje debe tener al menos 10 caracteres.')).toBeInTheDocument();

    const nombre = screen.getByLabelText('Nombre Completo');
    expect(nombre).toHaveAttribute('autocomplete', 'name');
    await user.type(nombre, 'A');
    expect(screen.getByText('Ingresa tu nombre completo (mínimo 2 caracteres).')).toBeInTheDocument();
    await user.type(nombre, 'sh');
    expect(screen.queryByText('Ingresa tu nombre completo (mínimo 2 caracteres).')).not.toBeInTheDocument();
    await user.clear(nombre);
    await user.type(nombre, 'Ash Ketchum');
    await user.type(screen.getByLabelText('Correo Electrónico'), 'ash@pokemon.cl');
    await user.type(screen.getByLabelText('Mensaje'), 'Quiero consultar por el estado de mi pedido.');
    await user.click(screen.getByLabelText('Acepto ser contactado por correo'));
    await user.click(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '¡Tu consulta fue enviada correctamente!'
    );
  });

  it('muestra los oponentes de la liga', () => {
    render(
      <MemoryRouter>
        <LigaPokemon />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Liga Pokémon' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ogerpon Planta EX' })).toBeInTheDocument();
  });

  it('permite acceso protegido solo cuando está autenticado con rol permitido', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/privado']}>
        <Routes>
          <Route
            path="/privado"
            element={<ProtectedRoute usuario={null}>Privado</ProtectedRoute>}
          />
          <Route path="/login" element={<p>Iniciar sesión requerido</p>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Iniciar sesión requerido')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ProtectedRoute usuario={{ email: 'cliente@tienda.cl', rol: 'CLIENTE' }}>
          Contenido privado
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('No tienes permisos');

    rerender(
      <MemoryRouter>
        <ProtectedRoute usuario={{ email: 'jefe@tienda.cl', rol: 'JEFE' }}>
          Contenido privado
        </ProtectedRoute>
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

  it('muestra al usuario autenticado según rol y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    const onCerrarSesion = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Encabezado
          usuario={{ email: 'jefe@tienda.cl', rol: 'JEFE' }}
          onCerrarSesion={onCerrarSesion}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('jefe@tienda.cl')).toBeInTheDocument();
    expect(screen.getByText('JEFE')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Salir del panel' })).toHaveAttribute(
      'href',
      '/'
    );
    await user.click(screen.getByRole('button', { name: 'Salir' }));
    expect(onCerrarSesion).toHaveBeenCalledOnce();
  });

  it('inicia sesión como cliente con el backend y redirige a inicio', async () => {
    const user = userEvent.setup();
    const onAutenticado = vi.fn();
    authMocks.iniciarSesion.mockResolvedValue({
      token: 'jwt-1',
      refreshToken: 'ref-1',
      email: 'cliente@tienda.cl',
      rol: 'CLIENTE',
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login onAutenticado={onAutenticado} />} />
          <Route path="/" element={<p>Inicio</p>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Correo electrónico'), 'cliente@tienda.cl');
    await user.type(screen.getByLabelText('Contraseña'), 'Cliente1234');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByText('Inicio')).toBeInTheDocument();
    expect(authMocks.iniciarSesion).toHaveBeenCalledWith({
      email: 'cliente@tienda.cl',
      password: 'Cliente1234',
    });
    expect(onAutenticado).toHaveBeenCalledWith({
      email: 'cliente@tienda.cl',
      rol: 'CLIENTE',
    });
  });

  it('valida contraseñas en modo registro con errores inline y autentica al jefe hacia admin', async () => {
    const user = userEvent.setup();
    const onAutenticado = vi.fn();
    authMocks.iniciarSesion.mockResolvedValue({
      token: 'jwt-jefe',
      refreshToken: 'ref-jefe',
      email: 'jefe@tienda.cl',
      rol: 'JEFE',
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login onAutenticado={onAutenticado} />} />
          <Route path="/admin" element={<p>Panel de administración</p>} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Crear una cuenta' }));
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('minlength', '8');
    expect(screen.getByLabelText('Confirmar contraseña')).toHaveAttribute(
      'minlength',
      '8'
    );
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('autocomplete', 'email');
    await user.type(screen.getByLabelText('Correo electrónico'), 'nuevo@tcg.cl');
    await user.type(screen.getByLabelText('Contraseña'), 'clave123');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'distinta123');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Confirmar contraseña'));
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'clave123');
    expect(screen.queryByText('Las contraseñas no coinciden.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inicia sesión' }));
    await user.clear(screen.getByLabelText('Correo electrónico'));
    await user.clear(screen.getByLabelText('Contraseña'));
    await user.type(screen.getByLabelText('Correo electrónico'), 'jefe@tienda.cl');
    await user.type(screen.getByLabelText('Contraseña'), 'Jefe1234');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByText('Panel de administración')).toBeInTheDocument();
    expect(onAutenticado).toHaveBeenCalledWith({
      email: 'jefe@tienda.cl',
      rol: 'JEFE',
    });
  });

  it('formatea precios en moneda chilena', () => {
    expect(formatearPrecio(24990)).toMatch(/24\.990/);
  });
});
