import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
const authURL = `${new URL(baseURL, 'http://localhost').origin}/api/auth`;

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors?.request?.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function mensajeErrorApi(error, mensajePredeterminado) {
  if (axios.isAxiosError(error)) {
    const mensaje = error.response?.data?.message
      || error.response?.data?.error
      || error.response?.data?.mensaje;
    if (mensaje) return mensaje;
    if (error.response?.status === 401) return 'Correo o contraseña incorrectos.';
    if (error.response?.status === 409) return 'Ese correo ya está registrado.';
    if (!error.response) {
      return 'No se pudo conectar con el backend. Comprueba que esté iniciado.';
    }
  }
  return mensajePredeterminado;
}

export async function iniciarSesion(credenciales) {
  const { data } = await api.post(`${authURL}/login`, credenciales);
  return data;
}

export async function registrarCuenta(credenciales) {
  const { data } = await api.post(`${authURL}/registro`, credenciales);
  return data;
}

export async function obtenerSesion() {
  const { data } = await api.get(`${authURL}/me`);
  return data;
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
