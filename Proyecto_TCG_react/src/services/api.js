import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
const AUTH_BASE_URL = `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}/api/auth`;
export const CLAVE_SESION = 'sesion-loquieres';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

let promesaRefresco = null;

export function obtenerSesionGuardada() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    if (!raw) return null;
    const sesion = JSON.parse(raw);
    if (!sesion || typeof sesion.token !== 'string') return null;
    return sesion;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  localStorage.removeItem('usuario_activo');
  localStorage.removeItem('usuario_rol');
}

export function limpiarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  localStorage.removeItem('usuario_activo');
  localStorage.removeItem('usuario_rol');
}

export function esRolAdministrativo(rol) {
  return rol === 'JEFE' || rol === 'EMPLEADO';
}

api.interceptors?.request?.use((config) => {
  if (config._omitirAuth) return config;
  const sesion = obtenerSesionGuardada();
  if (sesion?.token) {
    config.headers = config.headers || {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${sesion.token}`;
    }
  }
  return config;
});

api.interceptors?.response?.use(
  (response) => response,
  async (error) => {
    const solicitudOriginal = error?.config;
    const estado = error?.response?.status;
    const esRutaAuth =
      solicitudOriginal?.baseURL === AUTH_BASE_URL &&
      ['/login', '/registro', '/refresh'].includes(solicitudOriginal?.url);

    if (estado === 401 && solicitudOriginal && !solicitudOriginal._reintentado && !esRutaAuth) {
      const sesionActual = obtenerSesionGuardada();
      if (!sesionActual?.refreshToken) {
        limpiarSesion();
        window.dispatchEvent(new Event('sesion-expirada'));
        return Promise.reject(error);
      }

      solicitudOriginal._reintentado = true;
      try {
        const nuevaSesion = await refrescarSesion();
        solicitudOriginal.headers = solicitudOriginal.headers || {};
        solicitudOriginal.headers.Authorization = `Bearer ${nuevaSesion.token}`;
        return api.request(solicitudOriginal);
      } catch (errorRefresco) {
        limpiarSesion();
        window.dispatchEvent(new Event('sesion-expirada'));
        return Promise.reject(errorRefresco);
      }
    }

    return Promise.reject(error);
  }
);

export function mensajeErrorApi(error, mensajePredeterminado) {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.message) return error.response.data.message;
    if (error.response?.data?.error) return error.response.data.error;
    if (error.response?.status === 401) {
      return 'Tu sesión expiró o requiere iniciar sesión.';
    }
    if (error.response?.status === 403) {
      return 'No tienes permisos para realizar esta acción.';
    }
    if (!error.response) {
      return 'No se pudo conectar con el backend. Comprueba que esté iniciado.';
    }
  }
  return mensajePredeterminado;
}

export async function iniciarSesion({ email, password }) {
  const { data } = await api.post(
    '/login',
    { email, password },
    { baseURL: AUTH_BASE_URL, _omitirAuth: true }
  );
  guardarSesion(data);
  return data;
}

export async function registrarCuenta({ email, password }) {
  const { data } = await api.post(
    '/registro',
    { email, password },
    { baseURL: AUTH_BASE_URL, _omitirAuth: true }
  );
  if (data?.token) {
    guardarSesion({
      token: data.token,
      refreshToken: data.refreshToken,
      email: data.email,
      rol: data.rol,
    });
  }
  return data;
}

export async function refrescarSesion() {
  if (promesaRefresco) return promesaRefresco;

  const sesion = obtenerSesionGuardada();
  if (!sesion?.refreshToken) {
    throw new Error('No hay refresh token disponible.');
  }

  promesaRefresco = api
    .post(
      '/refresh',
      { refreshToken: sesion.refreshToken },
      { baseURL: AUTH_BASE_URL, _omitirAuth: true }
    )
    .then(({ data }) => {
      guardarSesion(data);
      return data;
    })
    .finally(() => {
      promesaRefresco = null;
    });

  return promesaRefresco;
}

export async function obtenerUsuarioActual() {
  const { data } = await api.get('/me', { baseURL: AUTH_BASE_URL });
  const sesion = obtenerSesionGuardada();
  if (sesion) {
    guardarSesion({ ...sesion, email: data.email, rol: data.rol });
  }
  return data;
}

export function cerrarSesionApi() {
  limpiarSesion();
}

export async function listarProductos() {
  const { data } = await api.get('/productos');
  return data;
}

export async function buscarProducto(id) {
  const { data } = await api.get(`/productos/${id}`);
  return data;
}

export async function crearProducto(producto) {
  const { data } = await api.post('/productos', producto);
  return data;
}

export async function actualizarProducto(producto) {
  const { id, ...datos } = producto;
  const { data } = await api.put(`/productos/${id}`, datos);
  return data;
}

export async function eliminarProducto(id) {
  await api.delete(`/productos/${id}`);
}

export async function reordenarProductos(productos) {
  const { data } = await api.put(
    '/productos/orden',
    productos.map((producto) => producto.id)
  );
  return data;
}

export async function crearPedido(pedido) {
  const { data } = await api.post('/pedidos', pedido);
  return data;
}

export async function listarPedidos() {
  const { data } = await api.get('/pedidos');
  return data;
}

export async function buscarPedido(id) {
  const { data } = await api.get(`/pedidos/${id}`);
  return data;
}

export async function actualizarPedido(id, pedido) {
  const { data } = await api.put(`/pedidos/${id}`, pedido);
  return data;
}

export async function eliminarPedido(id) {
  await api.delete(`/pedidos/${id}`);
}
