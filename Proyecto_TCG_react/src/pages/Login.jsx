import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Button, Form } from 'react-bootstrap';
import {
  esRolAdministrativo,
  iniciarSesion,
  mensajeErrorApi,
  registrarCuenta,
} from '../services/api.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ onAutenticado, setIsAuthenticated }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [formData, setFormData] = useState({
    correo: '',
    contrasena: '',
    confirmarContrasena: '',
  });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: '' }));
    setErrorGeneral('');
  };

  const cambiarModo = (esRegistro) => {
    setModoRegistro(esRegistro);
    setErrores({});
    setErrorGeneral('');
  };

  const validar = () => {
    const nuevosErrores = {};
    const correo = formData.correo.trim();

    if (!correo) {
      nuevosErrores.correo = 'Ingresa tu correo electrónico.';
    } else if (!EMAIL_REGEX.test(correo)) {
      nuevosErrores.correo = 'Ingresa un correo electrónico válido (ej. nombre@correo.cl).';
    }

    if (!formData.contrasena) {
      nuevosErrores.contrasena = 'Ingresa tu contraseña.';
    } else if (modoRegistro && formData.contrasena.length < 6) {
      nuevosErrores.contrasena = 'La contraseña debe tener al menos 6 caracteres.';
    }

    if (modoRegistro) {
      if (!formData.confirmarContrasena) {
        nuevosErrores.confirmarContrasena = 'Confirma tu contraseña.';
      } else if (formData.contrasena !== formData.confirmarContrasena) {
        nuevosErrores.confirmarContrasena = 'Las contraseñas no coinciden.';
      }
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorGeneral('');

    if (!validar()) return;

    setEnviando(true);
    try {
      const correo = formData.correo.trim();
      const sesion = modoRegistro
        ? await registrarCuenta({ email: correo, password: formData.contrasena })
        : await iniciarSesion({ email: correo, password: formData.contrasena });

      const usuario = { email: sesion.email, rol: sesion.rol };
      onAutenticado?.(usuario);
      const esAdmin = esRolAdministrativo(sesion.rol);
      setIsAuthenticated?.(esAdmin);

      navigate(esAdmin ? '/admin' : '/');
    } catch (error) {
      setErrorGeneral(
        mensajeErrorApi(
          error,
          modoRegistro
            ? 'No se pudo registrar la cuenta.'
            : 'No se pudo iniciar sesión. Verifica tus credenciales.'
        )
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="container my-5">
      <Form
        noValidate
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded shadow-sm mx-auto border border-danger"
        style={{ maxWidth: '560px' }}
      >
        <h2 className="mb-3 text-center text-danger">
          {modoRegistro ? 'Crear Cuenta' : 'Iniciar Sesión'}
        </h2>

        <div className="d-flex justify-content-center gap-2 mb-4">
          <Button
            type="button"
            size="sm"
            variant={!modoRegistro ? 'danger' : 'outline-danger'}
            onClick={() => cambiarModo(false)}
          >
            Ya tengo cuenta
          </Button>
          <Button
            type="button"
            size="sm"
            variant={modoRegistro ? 'danger' : 'outline-danger'}
            onClick={() => cambiarModo(true)}
          >
            Registrarme
          </Button>
        </div>

        {errorGeneral && (
          <Alert variant="danger" role="alert">
            {errorGeneral}
          </Alert>
        )}

        <Form.Group className="mb-3" controlId="login-correo">
          <Form.Label>Correo Electrónico</Form.Label>
          <Form.Control
            type="email"
            name="correo"
            autoComplete="email"
            placeholder="ejemplo@tienda.cl"
            value={formData.correo}
            onChange={handleChange}
            isInvalid={Boolean(errores.correo)}
            required
          />
          <Form.Control.Feedback type="invalid">
            {errores.correo}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="login-contrasena">
          <Form.Label>Contraseña</Form.Label>
          <Form.Control
            type="password"
            name="contrasena"
            autoComplete={modoRegistro ? 'new-password' : 'current-password'}
            placeholder="Ingresa tu contraseña"
            value={formData.contrasena}
            onChange={handleChange}
            isInvalid={Boolean(errores.contrasena)}
            required
          />
          {modoRegistro && !errores.contrasena && (
            <Form.Text className="text-muted">
              Mínimo 6 caracteres.
            </Form.Text>
          )}
          <Form.Control.Feedback type="invalid">
            {errores.contrasena}
          </Form.Control.Feedback>
        </Form.Group>

        {modoRegistro && (
          <Form.Group className="mb-3" controlId="login-confirmar">
            <Form.Label>Confirmar Contraseña</Form.Label>
            <Form.Control
              type="password"
              name="confirmarContrasena"
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              value={formData.confirmarContrasena}
              onChange={handleChange}
              isInvalid={Boolean(errores.confirmarContrasena)}
              required
            />
            <Form.Control.Feedback type="invalid">
              {errores.confirmarContrasena}
            </Form.Control.Feedback>
          </Form.Group>
        )}

        <div className="d-flex justify-content-end mt-4">
          <Button variant="danger" size="lg" type="submit" disabled={enviando}>
            {enviando
              ? 'Procesando…'
              : modoRegistro
                ? 'Crear cuenta'
                : 'Confirmar'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
