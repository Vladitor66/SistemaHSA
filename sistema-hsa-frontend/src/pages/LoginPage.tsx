import { useState } from 'react';
import type { FormEvent } from 'react';

import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {

  const { iniciarSesion } = useAuth();

  const [nombreUsuario, setNombreUsuario] =
    useState('');

  const [clave, setClave] = useState('');

  const [error, setError] = useState('');

  const [cargando, setCargando] =
    useState(false);

  const ingresar = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    setError('');

    if (!nombreUsuario.trim() || !clave) {
      setError('Ingrese su usuario y contraseña.');
      return;
    }

    setCargando(true);

    try {

      await iniciarSesion({
        nombreUsuario: nombreUsuario.trim(),
        clave,
      });

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Error al iniciar sesión.'
      );

    } finally {

      setCargando(false);

    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-8">

      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">

        <div className="mb-8 text-center">

          <h1 className="text-3xl font-bold text-blue-900">
            Hospital San Antonio
          </h1>

          <p className="mt-2 text-slate-500">
            Sistema de Gestión Hospitalaria
          </p>

        </div>

        <form
          onSubmit={ingresar}
          className="space-y-5"
        >

          <div>

            <label
              htmlFor="usuario"
              className="mb-2 block font-medium text-slate-700"
            >
              Usuario
            </label>

            <input
              id="usuario"
              type="text"
              value={nombreUsuario}
              onChange={(e) =>
                setNombreUsuario(e.target.value)
              }
              autoComplete="username"
              placeholder="Ingrese su usuario"
              className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
              disabled={cargando}
              required
            />

          </div>

          <div>

            <label
              htmlFor="clave"
              className="mb-2 block font-medium text-slate-700"
            >
              Contraseña
            </label>

            <input
              id="clave"
              type="password"
              value={clave}
              onChange={(e) =>
                setClave(e.target.value)
              }
              autoComplete="current-password"
              placeholder="Ingrese su contraseña"
              className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-blue-600"
              disabled={cargando}
              required
            />

          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >

            {cargando
              ? 'Verificando credenciales...'
              : 'Iniciar sesión'}

          </button>

        </form>

      </div>

    </main>
  );
}