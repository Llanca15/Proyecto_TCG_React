import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Spinner } from 'react-bootstrap';
import {
  iniciarSesion,
  mensajeErrorApi,
  registrarCuenta,
} from '../services/api.js';

export default function Login({ setIsAuthenticated }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (modoRegistro && contrasena !== confirmarContrasena) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      const autenticar = modoRegistro ? registrarCuenta : iniciarSesion;
      const cuenta = await autenticar({
        email: correo.trim(),
        password: contrasena,
      });
      localStorage.setItem('auth_token', cuenta.token);
      localStorage.setItem('usuario_activo', cuenta.email);
      localStorage.setItem('usuario_rol', cuenta.rol);
      setIsAuthenticated?.(cuenta.rol === 'JEFE');
      window.dispatchEvent(new Event('storage'));
      navigate(cuenta.rol === 'JEFE' ? '/admin' : '/');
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
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div className="mb-3">
          <label htmlFor="contrasena" className="form-label">Contraseña</label>
          <input
            className="form-control"
            type="password"
            id="contrasena"
            name="contrasena"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            autoComplete={modoRegistro ? 'new-password' : 'current-password'}
            minLength={modoRegistro ? 8 : undefined}
            required
          />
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
              value={confirmarContrasena}
              onChange={(e) => setConfirmarContrasena(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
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
            }}
          >
            {modoRegistro ? 'Inicia sesión' : 'Crear una cuenta'}
          </button>
        </p>
      </form>
    </div>
  );
}