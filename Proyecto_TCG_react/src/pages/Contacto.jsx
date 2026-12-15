import { useState } from 'react';
import { Link } from 'react-router';
import { Alert, Button, Form } from 'react-bootstrap';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const estadoInicial = {
  nombre: '',
  correo: '',
  asunto: 'pedido',
  mensaje: '',
  aceptaContacto: false,
};

export default function Contacto() {
  const [datos, setDatos] = useState(estadoInicial);
  const [errores, setErrores] = useState({});
  const [enviado, setEnviado] = useState(false);

  function actualizarCampo(evento) {
    const { name, type, value, checked } = evento.target;
    setDatos((actual) => ({
      ...actual,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setErrores((actual) => ({ ...actual, [name]: '' }));
    setEnviado(false);
  }

  function validarFormulario() {
    const nuevosErrores = {};
    if (datos.nombre.trim().length < 2) {
      nuevosErrores.nombre = 'Ingresa tu nombre completo (mínimo 2 caracteres).';
    }
    if (!EMAIL_REGEX.test(datos.correo.trim())) {
      nuevosErrores.correo = 'Ingresa un correo electrónico válido.';
    }
    if (datos.mensaje.trim().length < 10) {
      nuevosErrores.mensaje = 'El mensaje debe tener al menos 10 caracteres.';
    }
    if (!datos.aceptaContacto) {
      nuevosErrores.aceptaContacto = 'Debes aceptar ser contactado por correo para enviar la consulta.';
    }
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  function manejarEnvio(evento) {
    evento.preventDefault();
    if (!validarFormulario()) return;
    setEnviado(true);
    setDatos(estadoInicial);
  }

  return (
    <section className="pagina-contacto">
      <Form
        noValidate
        onSubmit={manejarEnvio}
        className="formulario-contacto bg-white p-4 rounded shadow-sm mx-auto border border-danger"
        style={{ maxWidth: '720px' }}
      >
        <h2 className="text-center mb-4">Contáctanos</h2>

        {enviado && (
          <Alert variant="success" role="status">
            ¡Tu consulta fue enviada correctamente! Te responderemos a la brevedad.
          </Alert>
        )}

        <div className="row">
          <Form.Group className="col-md-6 mb-3" controlId="nombre">
            <Form.Label>Nombre Completo</Form.Label>
            <Form.Control
              type="text"
              name="nombre"
              autoComplete="name"
              placeholder="Ej. Ash Ketchum"
              value={datos.nombre}
              onChange={actualizarCampo}
              isInvalid={Boolean(errores.nombre)}
              required
            />
            <Form.Control.Feedback type="invalid">
              {errores.nombre}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="col-md-6 mb-3" controlId="correo">
            <Form.Label>Correo Electrónico</Form.Label>
            <Form.Control
              type="email"
              name="correo"
              autoComplete="email"
              placeholder="entrenador@correo.cl"
              value={datos.correo}
              onChange={actualizarCampo}
              isInvalid={Boolean(errores.correo)}
              required
            />
            <Form.Control.Feedback type="invalid">
              {errores.correo}
            </Form.Control.Feedback>
          </Form.Group>
        </div>

        <Form.Group className="mb-3" controlId="asunto">
          <Form.Label>Asunto</Form.Label>
          <Form.Select
            name="asunto"
            value={datos.asunto}
            onChange={actualizarCampo}
          >
            <option value="pedido">Estado de mi pedido</option>
            <option value="Stock o Disponibilidad">
              Disponibilidad de producto / Pre-órdenes
            </option>
            <option value="Problema con el pago">
              Problemas con el pago o facturación
            </option>
            <option value="Información de la Liga Pokémon">
              Información sobre la Liga Pokémon
            </option>
            <option value="Soporte o Reclamos">
              Soporte técnico / Reclamo de producto
            </option>
            <option value="Otra consulta">Otra consulta general</option>
            <option value="Liga pokemon">
              Quiero participar en la Liga Pokémon
            </option>
          </Form.Select>
        </Form.Group>

        <Form.Group className="mb-4" controlId="mensaje">
          <Form.Label>Mensaje</Form.Label>
          <Form.Control
            as="textarea"
            name="mensaje"
            rows={5}
            placeholder="Cuéntanos en qué te podemos ayudar..."
            value={datos.mensaje}
            onChange={actualizarCampo}
            isInvalid={Boolean(errores.mensaje)}
            required
          />
          <Form.Text className="text-muted">
            Mínimo 10 caracteres.
          </Form.Text>
          <Form.Control.Feedback type="invalid">
            {errores.mensaje}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-4" controlId="terminos">
          <Form.Check
            type="checkbox"
            name="aceptaContacto"
            checked={datos.aceptaContacto}
            onChange={actualizarCampo}
            isInvalid={Boolean(errores.aceptaContacto)}
            label="Acepto ser contactado por correo"
            feedback={errores.aceptaContacto}
            feedbackType="invalid"
            required
          />
        </Form.Group>

        <div className="d-flex justify-content-end mx-3">
          <Button variant="danger" size="lg" type="submit">
            Enviar
          </Button>
        </div>

        <nav className="enlace-liga mt-3">
          <Link to="/liga-pokemon" className="menu-link">
            LIGA
          </Link>
        </nav>
      </Form>
    </section>
  );
}
