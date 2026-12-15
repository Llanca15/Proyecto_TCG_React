import { beforeEach, describe, expect, it, vi } from 'vitest';

const axiosMocks = vi.hoisted(() => ({
  client: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    request: vi.fn(),
    interceptors: {
      request: {
        use: (fn) => {
          axiosMocks.reqInterceptor = fn;
        },
      },
      response: {
        use: (_ok, err) => {
          axiosMocks.resErrInterceptor = err;
        },
      },
    },
  },
  create: vi.fn(),
  config: null,
  isAxiosError: vi.fn(),
  reqInterceptor: null,
  resErrInterceptor: null,
}));

vi.mock('axios', () => ({
  default: {
    create: (...args) => {
      axiosMocks.create(...args);
      axiosMocks.config = args[0];
      return axiosMocks.client;
    },
    isAxiosError: (error) => axiosMocks.isAxiosError(error),
  },
}));

import {
  CLAVE_SESION,
  actualizarPedido,
  actualizarProducto,
  buscarPedido,
  buscarProducto,
  cerrarSesionApi,
  crearPedido,
  crearProducto,
  eliminarPedido,
  eliminarProducto,
  esRolAdministrativo,
  iniciarSesion,
  listarPedidos,
  listarProductos,
  mensajeErrorApi,
  obtenerSesionGuardada,
  obtenerUsuarioActual,
  refrescarSesion,
  registrarCuenta,
  reordenarProductos,
} from '../services/api.js';

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('servicio Axios', () => {
  it('configura la API y consulta productos', async () => {
    const respuesta = [{ id: 1, nombre: 'ETB' }];
    axiosMocks.client.get.mockResolvedValue({ data: respuesta });

    await expect(listarProductos()).resolves.toEqual(respuesta);
    expect(axiosMocks.config).toEqual(
      expect.objectContaining({
        baseURL: expect.stringMatching(/\/api\/v1$/),
        timeout: 10000,
      })
    );
    expect(axiosMocks.client.get).toHaveBeenCalledWith('/productos');
  });

  it('crea y actualiza productos sin enviar el id dentro del cuerpo', async () => {
    const producto = { id: 7, nombre: 'ETB' };
    axiosMocks.client.post.mockResolvedValue({ data: producto });
    axiosMocks.client.put.mockResolvedValue({ data: producto });

    await crearProducto({ nombre: 'ETB' });
    await actualizarProducto(producto);

    expect(axiosMocks.client.post).toHaveBeenCalledWith('/productos', {
      nombre: 'ETB',
    });
    expect(axiosMocks.client.put).toHaveBeenCalledWith('/productos/7', {
      nombre: 'ETB',
    });
  });

  it('elimina productos, persiste el orden y crea pedidos', async () => {
    axiosMocks.client.put.mockResolvedValue({ data: [] });
    axiosMocks.client.post.mockResolvedValue({ data: { id: 4 } });

    await eliminarProducto(3);
    await reordenarProductos([{ id: 5 }, { id: 2 }]);
    await crearPedido({ nombre: 'Ada', lineas: [] });

    expect(axiosMocks.client.delete).toHaveBeenCalledWith('/productos/3');
    expect(axiosMocks.client.put).toHaveBeenCalledWith('/productos/orden', [5, 2]);
    expect(axiosMocks.client.post).toHaveBeenCalledWith('/pedidos', {
      nombre: 'Ada',
      lineas: [],
    });
  });

  it('expone operaciones CRUD para productos y pedidos', async () => {
    axiosMocks.client.get.mockResolvedValue({ data: [] });
    axiosMocks.client.put.mockResolvedValue({ data: { id: 8 } });

    await buscarProducto(2);
    await listarPedidos();
    await buscarPedido(8);
    await actualizarPedido(8, { nombre: 'Ada' });
    await eliminarPedido(8);

    expect(axiosMocks.client.get).toHaveBeenNthCalledWith(1, '/productos/2');
    expect(axiosMocks.client.get).toHaveBeenNthCalledWith(2, '/pedidos');
    expect(axiosMocks.client.get).toHaveBeenNthCalledWith(3, '/pedidos/8');
    expect(axiosMocks.client.put).toHaveBeenCalledWith('/pedidos/8', { nombre: 'Ada' });
    expect(axiosMocks.client.delete).toHaveBeenCalledWith('/pedidos/8');
  });

  it('gestiona inicio de sesión, registro, verificación, refresh y cierre JWT', async () => {
    axiosMocks.client.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-1',
        refreshToken: 'ref-1',
        email: 'jefe@tienda.cl',
        rol: 'JEFE',
      },
    });

    const sesion = await iniciarSesion({ email: 'jefe@tienda.cl', password: '123' });
    expect(sesion.rol).toBe('JEFE');
    expect(obtenerSesionGuardada().token).toBe('jwt-1');
    expect(esRolAdministrativo(sesion.rol)).toBe(true);
    expect(esRolAdministrativo('CLIENTE')).toBe(false);

    const configConAuth = axiosMocks.reqInterceptor({ headers: {} });
    expect(configConAuth.headers.Authorization).toBe('Bearer jwt-1');

    axiosMocks.client.get.mockResolvedValueOnce({
      data: { email: 'jefe@tienda.cl', rol: 'JEFE' },
    });
    await expect(obtenerUsuarioActual()).resolves.toEqual({
      email: 'jefe@tienda.cl',
      rol: 'JEFE',
    });

    axiosMocks.client.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-2',
        refreshToken: 'ref-2',
        email: 'jefe@tienda.cl',
        rol: 'JEFE',
      },
    });
    await refrescarSesion();
    expect(obtenerSesionGuardada().token).toBe('jwt-2');

    axiosMocks.client.post.mockResolvedValueOnce({
      data: {
        mensaje: 'Cuenta creada',
        token: 'jwt-3',
        refreshToken: 'ref-3',
        email: 'nuevo@tienda.cl',
        rol: 'CLIENTE',
      },
    });
    await registrarCuenta({ email: 'nuevo@tienda.cl', password: 'Password1' });
    expect(obtenerSesionGuardada().rol).toBe('CLIENTE');

    cerrarSesionApi();
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('renueva automáticamente el token ante un 401 y reintenta la petición', async () => {
    localStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({ token: 'expirado', refreshToken: 'ref-ok', email: 'a@b.cl', rol: 'CLIENTE' })
    );
    axiosMocks.client.post.mockResolvedValueOnce({
      data: { token: 'nuevo-jwt', refreshToken: 'ref-2', email: 'a@b.cl', rol: 'CLIENTE' },
    });
    axiosMocks.client.request.mockResolvedValueOnce({ data: { ok: true } });

    const resultado = await axiosMocks.resErrInterceptor({
      response: { status: 401 },
      config: { url: '/pedidos', headers: {} },
    });

    expect(resultado).toEqual({ data: { ok: true } });
    expect(axiosMocks.client.request).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer nuevo-jwt' }),
      })
    );
  });

  it('presenta errores HTTP, desconexiones y un mensaje alternativo', () => {
    axiosMocks.isAxiosError.mockReturnValue(true);
    expect(mensajeErrorApi(
      { response: { data: { message: 'Stock insuficiente' } } },
      'Error'
    )).toBe('Stock insuficiente');
    expect(mensajeErrorApi(
      { response: { data: { error: 'Credenciales inválidas' } } },
      'Error'
    )).toBe('Credenciales inválidas');
    expect(mensajeErrorApi({ response: { status: 401 } }, 'Error')).toMatch(/sesión/);
    expect(mensajeErrorApi({ response: { status: 403 } }, 'Error')).toMatch(/permisos/);
    expect(mensajeErrorApi({}, 'Error')).toMatch(/No se pudo conectar/);

    axiosMocks.isAxiosError.mockReturnValue(false);
    expect(mensajeErrorApi(new Error('interno'), 'Error alternativo'))
      .toBe('Error alternativo');
  });
});
