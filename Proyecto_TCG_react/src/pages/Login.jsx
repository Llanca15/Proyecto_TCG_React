import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Spinner } from 'react-bootstrap';
import {
  esRolAdministrativo,
  iniciarSesion,
  mensajeErrorApi,
  registrarCuenta,
} from '../services/api.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ onAutenticado, setIsAuthenticated }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [error, setError] = useState('');
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  function validarCampo(campo, valor, contrasenaActual = contrasena) {
    if (campo === 'correo' && !EMAIL_REGEX.test(valor.trim())) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (campo === 'contrasena' && !valor) {
      return 'Ingresa tu contraseña.';
    }
    if (campo === 'contrasena' && modoRegistro && valor.length < 8) {
      return 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (
      campo === 'confirmarContrasena' &&
      valor !== contrasenaActual
    ) {
      return 'Las contraseñas no coinciden.';
    }
    return '';
  }

  function actualizarCampo(campo, valor) {
    if (campo === 'correo') setCorreo(valor);
    if (campo === 'contrasena') setContrasena(valor);
    if (campo === 'confirmarContrasena') setConfirmarContrasena(valor);

    setErrores((actual) => {
      const nuevosErrores = {
        ...actual,
        [campo]: validarCampo(campo, valor),
      };
      if (
        campo === 'contrasena' &&
        modoRegistro &&
        (confirmarContrasena || actual.confirmarContrasena)
      ) {
        nuevosErrores.confirmarContrasena = validarCampo(
          'confirmarContrasena',
          confirmarContrasena,
          valor
        );
      }
      return nuevosErrores;
    });
    setError('');
  }

  function validarFormulario() {
    const nuevosErrores = {
      correo: validarCampo('correo', correo),
      contrasena: validarCampo('contrasena', contrasena),
    };
    if (modoRegistro) {
      nuevosErrores.confirmarContrasena = validarCampo(
        'confirmarContrasena',
        confirmarContrasena
      );
    }
    Object.keys(nuevosErrores).forEach((campo) => {
      if (!nuevosErrores[campo]) delete nuevosErrores[campo];
    });
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validarFormulario()) return;

    setCargando(true);
    try {
      const autenticar = modoRegistro ? registrarCuenta : iniciarSesion;
      const cuenta = await autenticar({
        email: correo.trim(),
        password: contrasena,
      });
      onAutenticado?.({ email: cuenta.email, rol: cuenta.rol });
      const esAdmin = esRolAdministrativo(cuenta.rol);
      setIsAuthenticated?.(esAdmin);
      navigate(esAdmin ? '/admin' : '/');
    } catch (requestError) {
      setError(mensajeErrorApi(
        requestError,
        modoRegistro ? 'No se pudo crear la cuenta.' : 'No se pudo iniciar sesión.'
      ));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="container my-5">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded shadow-sm mx-auto border border-danger"
        style={{ maxWidth: '500px' }}
      >
        <h2 className="mb-4 text-center text-danger">
          {modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
        </h2>
        {error && <Alert variant="danger" role="alert">{error}</Alert>}
        <div className="mb-3">
          <label htmlFor="correo" className="form-label">Correo electrónico</label>
          <input
            className="form-control"
            type="email"
            id="correo"
            name="correo"
            placeholder="nombre@correo.cl"
            value={correo}
            onChange={(e) => actualizarCampo('correo', e.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(errores.correo)}
            aria-describedby={errores.correo ? 'correo-error' : undefined}
            required
          />
          {errores.correo && (
            <div className="invalid-feedback d-block" id="correo-error" role="alert">
              {errores.correo}
            </div>
          )}
        </div>
        <div className="mb-3">
          <label htmlFor="contrasena" className="form-label">Contraseña</label>
          <input
            className="form-control"
            type="password"
            id="contrasena"
            name="contrasena"
            placeholder={modoRegistro ? 'Mínimo 8 caracteres' : 'Tu contraseña'}
            value={contrasena}
            onChange={(e) => actualizarCampo('contrasena', e.target.value)}
            autoComplete={modoRegistro ? 'new-password' : 'current-password'}
            minLength={modoRegistro ? 8 : undefined}
            aria-invalid={Boolean(errores.contrasena)}
            aria-describedby={errores.contrasena ? 'contrasena-error' : undefined}
            required
          />
          {errores.contrasena && (
            <div className="invalid-feedback d-block" id="contrasena-error" role="alert">
              {errores.contrasena}
            </div>
          )}
        </div>
        {modoRegistro && (
          <div className="mb-3">
            <label htmlFor="confirmarContrasena" className="form-label">
              Confirmar contraseña
            </label>
            <input
              className="form-control"
              type="password"
              id="confirmarContrasena"
              name="confirmarContrasena"
              placeholder="Repite tu contraseña"
              value={confirmarContrasena}
              onChange={(e) => actualizarCampo('confirmarContrasena', e.target.value)}
              autoComplete="new-password"
              minLength={8}
              aria-invalid={Boolean(errores.confirmarContrasena)}
              aria-describedby={
                errores.confirmarContrasena ? 'confirmarContrasena-error' : undefined
              }
              required
            />
            {errores.confirmarContrasena && (
              <div
                className="invalid-feedback d-block"
                id="confirmarContrasena-error"
                role="alert"
              >
                {errores.confirmarContrasena}
              </div>
            )}
          </div>
        )}
        <button className="btn btn-danger btn-lg w-100" type="submit" disabled={cargando}>
          {cargando
            ? <><Spinner size="sm" className="me-2" />Procesando…</>
            : modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
        </button>
        <p className="text-center mt-3 mb-0">
          {modoRegistro ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
          <button
            className="btn btn-link p-0 align-baseline"
            type="button"
            onClick={() => {
              setModoRegistro((actual) => !actual);
              setError('');
              setErrores({});
            }}
          >
            {modoRegistro ? 'Inicia sesión' : 'Crear una cuenta'}
          </button>
        </p>
      </form>
    </div>
  );
}