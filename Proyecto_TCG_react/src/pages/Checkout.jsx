import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Alert, Button, Container, Form, ListGroup } from 'react-bootstrap';
import { formatearPrecio } from '../data/productos.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Checkout({ items, usuario, onProcesarPago }) {
  const navigate = useNavigate();
  const [cliente, setCliente] = useState({
    nombre: '',
    email: usuario?.email || '',
    direccion: '',
    resultado: 'exitoso',
  });
  const [errores, setErrores] = useState({});
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const total = items.reduce(
    (suma, item) => suma + item.precio * item.cantidad,
    0
  );

  function validarCampo(campo, valor) {
    if (campo === 'nombre' && valor.trim().length < 2) {
      return 'Ingresa tu nombre completo.';
    }
    if (campo === 'email' && !EMAIL_REGEX.test(valor.trim())) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (campo === 'direccion' && valor.trim().length < 5) {
      return 'Ingresa una dirección de despacho válida.';
    }
    return '';
  }

  function actualizarCampo(evento) {
    const { name, value } = evento.target;
    setCliente((actual) => ({ ...actual, [name]: value }));
    setErrores((actual) => ({ ...actual, [name]: validarCampo(name, value) }));
    setError('');
  }

  function validarFormulario() {
    const campos = ['nombre', 'email', 'direccion'];
    const nuevosErrores = Object.fromEntries(
      campos
        .map((campo) => [campo, validarCampo(campo, cliente[campo])])
        .filter(([, errorCampo]) => errorCampo)
    );
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  async function procesarPago(evento) {
    evento.preventDefault();
    setError('');

    if (!validarFormulario()) return;

    if (cliente.resultado === 'fallido') {
      navigate('/pago-fallido', {
        state: { nombre: cliente.nombre, email: cliente.email },
      });
      return;
    }

    setProcesando(true);
    try {
      const pedido = await onProcesarPago({
        cliente: {
          nombre: cliente.nombre.trim(),
          email: cliente.email.trim(),
          direccion: cliente.direccion.trim(),
        },
        lineas: items.map((item) => ({
          productoId: item.id,
          cantidad: item.cantidad,
        })),
      });
      navigate('/pago-exitoso', {
        state: {
          nombre: cliente.nombre,
          email: cliente.email,
          pedidoId: pedido.id,
        },
      });
    } catch (errorPeticion) {
      setError(
        errorPeticion.message ||
          'No se pudo confirmar la compra. Revisa tu conexión e inténtalo nuevamente.'
      );
    } finally {
      setProcesando(false);
    }
  }

  if (items.length === 0) {
    return (
      <Container className="py-4">
        <h1>Tu carrito está vacío</h1>
        <p>Agrega productos antes de continuar con la compra.</p>
        <Button as={Link} to="/productos">Volver al catálogo</Button>
      </Container>
    );
  }

  return (
    <Container className="py-4" style={{ maxWidth: 720 }}>
      <h1>Finalizar compra</h1>
      <h2 className="h5 mt-4">Resumen de compra</h2>
      <ListGroup className="mb-3">
        {items.map((item) => (
          <ListGroup.Item key={item.id} className="d-flex justify-content-between">
            <span>{item.nombre} × {item.cantidad}</span>
            <span>{formatearPrecio(item.precio * item.cantidad)}</span>
          </ListGroup.Item>
        ))}
        <ListGroup.Item className="d-flex justify-content-between fw-bold">
          <span>Total</span>
          <span>{formatearPrecio(total)}</span>
        </ListGroup.Item>
      </ListGroup>

      {usuario === null && (
        <Alert variant="warning">
          Debes <Link to="/login">iniciar sesión</Link> para confirmar tu pedido en el sistema.
        </Alert>
      )}

      <Form noValidate onSubmit={procesarPago}>
        {error && <p className="text-danger" role="alert">{error}</p>}
        <Form.Group className="mb-3" controlId="checkout-nombre">
          <Form.Label>Nombre completo</Form.Label>
          <Form.Control
            name="nombre"
            autoComplete="name"
            placeholder="Ej. Ana Pérez"
            value={cliente.nombre}
            onChange={actualizarCampo}
            isInvalid={Boolean(errores.nombre)}
            required
          />
          <Form.Control.Feedback type="invalid">{errores.nombre}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group className="mb-3" controlId="checkout-email">
          <Form.Label>Correo electrónico</Form.Label>
          <Form.Control
            type="email"
            name="email"
            autoComplete="email"
            placeholder="ana@ejemplo.cl"
            value={cliente.email}
            onChange={actualizarCampo}
            isInvalid={Boolean(errores.email)}
            required
          />
          <Form.Control.Feedback type="invalid">{errores.email}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group className="mb-3" controlId="checkout-direccion">
          <Form.Label>Dirección de despacho</Form.Label>
          <Form.Control
            name="direccion"
            autoComplete="street-address"
            placeholder="Calle y número, comuna"
            value={cliente.direccion}
            onChange={actualizarCampo}
            isInvalid={Boolean(errores.direccion)}
            required
          />
          <Form.Control.Feedback type="invalid">{errores.direccion}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group className="mb-3" controlId="checkout-resultado">
          <Form.Label>Resultado de pago (modo demostración)</Form.Label>
          <Form.Select
            name="resultado"
            autoComplete="off"
            value={cliente.resultado}
            onChange={actualizarCampo}
          >
            <option value="exitoso">Pago aprobado</option>
            <option value="fallido">Simular pago rechazado</option>
          </Form.Select>
          <Form.Text>
            Esta tienda de demostración no procesa pagos reales ni solicita datos de tarjeta.
          </Form.Text>
        </Form.Group>
        <Button type="submit" variant="primary" disabled={procesando}>
          {procesando ? 'Procesando…' : 'Confirmar compra'}
        </Button>
      </Form>
    </Container>
  );
}
