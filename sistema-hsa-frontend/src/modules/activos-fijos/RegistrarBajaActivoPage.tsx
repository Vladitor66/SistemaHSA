
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerActivoPorCodigo,
  darDeBajaActivo,
} from './api/activoFijoApi';

import type {
  ActivoFijoDetalle,
  RegistrarBajaActivoDto,
} from './types/activoFijo';

// ==========================================
// ESTILOS
// ==========================================

const campo =
  'mt-1.5 w-full rounded-md border border-slate-300 ' +
  'bg-white px-3 py-2.5 text-sm text-slate-800 ' +
  'outline-none focus:border-slate-500 ' +
  'focus:ring-1 focus:ring-slate-300 disabled:bg-slate-100';

const etiqueta =
  'block text-sm font-medium text-slate-700';

// ==========================================
// PAGINA DE BAJA DE ACTIVO
// ==========================================

export default function RegistrarBajaActivoPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const { codigoInstitucional } = useParams();

  const navigate = useNavigate();

  // ==========================================
  // ESTADOS
  // ==========================================

  const [activo, setActivo] =
    useState<ActivoFijoDetalle | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [motivo, setMotivo] =
    useState('');

  const [observaciones, setObservaciones] =
    useState('');

  const [guardando, setGuardando] =
    useState(false);

  const [error, setError] =
    useState('');

  const bloqueo = useRef(false);

  const rutaDetalle =
    `/activos-fijos/${encodeURIComponent(
      codigoInstitucional ?? ''
    )}`;

  // ==========================================
  // CARGAR ACTIVO
  // ==========================================

  useEffect(() => {

    if (!token || !codigoInstitucional) {
      setCargando(false);
      return;
    }

    const controlador = new AbortController();

    setCargando(true);
    setActivo(null);
    setError('');

    obtenerActivoPorCodigo(
      codigoInstitucional,
      token,
      controlador.signal
    )
      .then((datos) => {

        if (controlador.signal.aborted) return;

        setActivo(datos);

      })
      .catch((err: unknown) => {

        if (controlador.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo consultar el activo.'
        );

      })
      .finally(() => {

        if (!controlador.signal.aborted) {
          setCargando(false);
        }

      });

    return () => controlador.abort();

  }, [codigoInstitucional, token]);

  // ==========================================
  // VALIDAR SESION
  // ==========================================

  if (!sesion || !token) {

    return (

      <div className="mx-auto max-w-2xl p-5">

        <div className="rounded-lg border border-red-200
                        bg-red-50 p-4 text-sm text-red-700">

          No existe una sesión válida.
          Vuelva a iniciar sesión.

        </div>

      </div>

    );

  }

  // ==========================================
  // VALIDAR ROL
  // ==========================================

  if (sesion.rol !== 'ADMINISTRADOR') {

    return (

      <div className="mx-auto max-w-2xl space-y-4 p-5">

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-4 text-sm text-red-700"
        >

          No tiene permisos para dar de baja activos.

        </div>

        <Link
          to="/activos-fijos"
          className="text-sm font-medium text-slate-700
                     hover:underline"
        >

          ← Volver al inventario

        </Link>

      </div>

    );

  }

  // ==========================================
  // VALIDAR ESTADO DEL ACTIVO
  // ==========================================

  const permitido =
    activo?.estado?.trim().toLowerCase() === 'disponible';

  // ==========================================
  // REGISTRAR BAJA
  // ==========================================

  async function guardar(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    // VALIDACION DE SESION Y BLOQUEO

    if (!activo || !token || bloqueo.current) {

      setError(
        'No existe una sesión válida o no se pudo identificar el activo.'
      );

      return;

    }

    setError('');

    // VALIDAR ESTADO

    if (
      activo.estado.trim().toLowerCase() !== 'disponible'
    ) {

      setError(
        'Este activo no está disponible para dar de baja.'
      );

      return;

    }

    // VALIDAR MOTIVO

    const motivoLimpio = motivo.trim();

    if (!motivoLimpio) {

      setError(
        'Debe indicar el motivo de la baja.'
      );

      return;

    }

    if (motivoLimpio.length > 450) {

      setError(
        'El motivo no puede superar los 450 caracteres.'
      );

      return;

    }

    // VALIDAR OBSERVACIONES

    const observacionesLimpias =
      observaciones.trim();

    if (observacionesLimpias.length > 500) {

      setError(
        'Las observaciones no pueden superar los 500 caracteres.'
      );

      return;

    }

    // CONFIRMACION

    const confirmado = window.confirm(

      `¿Confirma dar de baja el activo ${activo.codigoInstitucional}?\n\n` +

      'Esta operación retirará el bien del inventario operativo.'

    );

    if (!confirmado) return;

    // PREPARAR SOLICITUD

    const datos: RegistrarBajaActivoDto = {

      motivo: motivoLimpio,

      observaciones:
        observacionesLimpias || null,

    };

    bloqueo.current = true;

    setGuardando(true);

    try {

      // ENVIAR AL BACKEND

      await darDeBajaActivo(

        activo.codigoInstitucional,

        datos,

        token

      );

      // REGRESAR A LA FICHA ACTUALIZADA

      navigate(rutaDetalle, {
        replace: true,
      });

    } catch (err: unknown) {

      setError(

        err instanceof Error
          ? err.message
          : 'No se pudo registrar la baja. Consulte el inventario antes de volver a intentarlo.'

      );

    } finally {

      bloqueo.current = false;

      setGuardando(false);

    }

  }

  // ==========================================
  // CARGANDO
  // ==========================================

  if (cargando) {

    return (

      <div className="mx-auto max-w-2xl rounded-lg
                      border border-slate-200 bg-white
                      p-8 text-center">

        <p className="text-sm text-slate-500">

          Consultando información del activo...

        </p>

      </div>

    );

  }

  // ==========================================
  // ERROR DE CONSULTA
  // ==========================================

  if (!activo) {

    return (

      <div className="mx-auto max-w-2xl space-y-4">

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-4 text-sm text-red-700"
        >

          {error || 'No se encontró el activo.'}

        </div>

        <Link
          to="/activos-fijos"
          className="text-sm font-medium text-slate-700
                     hover:underline"
        >

          ← Volver al inventario

        </Link>

      </div>

    );

  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto w-full max-w-2xl space-y-5">

      {/* VOLVER */}

      <Link
        to={rutaDetalle}
        className="inline-block text-sm font-medium
                   text-slate-600 hover:text-slate-900"
      >

        ← Volver a la ficha del activo

      </Link>

      {/* ENCABEZADO */}

      <header>

        <h1 className="text-2xl font-semibold text-slate-800">

          Dar de baja un activo

        </h1>

        <p className="mt-1 text-sm text-slate-500">

          Registre el motivo por el que se retirará
          este bien del inventario.

        </p>

      </header>

      {/* INFORMACION DEL ACTIVO */}

      <section className="rounded-lg border border-slate-200
                          bg-white p-4 sm:p-5">

        <h2 className="mb-4 text-base font-semibold
                       text-slate-800">

          Bien que se dará de baja

        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <div>

            <p className="text-xs text-slate-500">
              Código institucional
            </p>

            <p className="mt-1 text-sm font-semibold
                          text-slate-800">

              {activo.codigoInstitucional}

            </p>

          </div>

          <div>

            <p className="text-xs text-slate-500">
              Estado actual
            </p>

            <p className="mt-1 text-sm font-medium
                          text-slate-800">

              {activo.estado}

            </p>

          </div>

          <div className="sm:col-span-2">

            <p className="text-xs text-slate-500">
              Descripción
            </p>

            <p className="mt-1 text-sm font-medium
                          text-slate-800">

              {activo.descripcion}

            </p>

          </div>

          <div>

            <p className="text-xs text-slate-500">
              Marca
            </p>

            <p className="mt-1 text-sm text-slate-800">
              {activo.marca || 'No registrada'}
            </p>

          </div>

          <div>

            <p className="text-xs text-slate-500">
              Modelo
            </p>

            <p className="mt-1 text-sm text-slate-800">
              {activo.modelo || 'No registrado'}
            </p>

          </div>

        </div>

      </section>

      {/* ADVERTENCIA */}

      <div className="rounded-lg border border-amber-200
                      bg-amber-50 p-4">

        <p className="text-sm font-semibold text-amber-900">

          Importante

        </p>

        <p className="mt-1 text-sm leading-relaxed
                      text-amber-800">

          Al confirmar la baja, el activo dejará de estar
          disponible para nuevas asignaciones.
          Verifique que el bien sea el correcto antes
          de continuar.

        </p>

      </div>

      {/* ACTIVO NO DISPONIBLE */}

      {!permitido && (

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-4 text-sm text-red-700"
        >

          Este activo no se encuentra disponible.
          No puede registrarse su baja mediante
          este formulario.

        </div>

      )}

      {/* FORMULARIO */}

      <form
        onSubmit={guardar}
        className="space-y-4"
      >

        <fieldset
          disabled={guardando || !permitido}
          className="space-y-4"
        >

          <section className="rounded-lg border
                              border-slate-200 bg-white
                              p-4 sm:p-5">

            <h2 className="mb-4 text-base font-semibold
                           text-slate-800">

              Información de la baja

            </h2>

            {/* MOTIVO */}

            <label className={etiqueta}>

              Motivo de la baja *

              <textarea
                required
                rows={4}
                maxLength={450}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Explique por qué se retira este bien del inventario..."
                className={campo}
              />

              <span className="mt-1 block text-right
                               text-xs text-slate-500">

                {motivo.length}/450 caracteres

              </span>

            </label>

            {/* OBSERVACIONES */}

            <label className={`${etiqueta} mt-4`}>

              Observaciones adicionales

              <textarea
                rows={3}
                maxLength={500}
                value={observaciones}
                onChange={(e) =>
                  setObservaciones(e.target.value)
                }
                placeholder="Información adicional (opcional)..."
                className={campo}
              />

              <span className="mt-1 block text-right
                               text-xs text-slate-500">

                {observaciones.length}/500 caracteres

              </span>

            </label>

          </section>

        </fieldset>

        {/* ERROR */}

        {error && (

          <div
            role="alert"
            className="rounded-lg border border-red-200
                       bg-red-50 p-3 text-sm text-red-700"
          >

            {error}

          </div>

        )}

        {/* BOTONES */}

        <div className="flex flex-col-reverse
                        justify-between gap-3
                        border-t border-slate-200 pt-4
                        sm:flex-row sm:items-center">

          <p className="text-xs text-slate-500">

            * Campo obligatorio

          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">

            <Link
              to={rutaDetalle}
              className="rounded-md border border-slate-300
                         bg-white px-5 py-2.5 text-center
                         text-sm font-medium text-slate-700
                         hover:bg-slate-50"
            >

              Cancelar

            </Link>

            <button
              type="submit"
              disabled={
                guardando ||
                !permitido ||
                !motivo.trim()
              }
              className="rounded-md border border-red-700
                         bg-red-700 px-5 py-2.5
                         text-sm font-medium text-white
                         hover:bg-red-800
                         disabled:cursor-not-allowed
                         disabled:opacity-50"
            >

              {guardando
                ? 'Registrando baja...'
                : 'Confirmar baja'}

            </button>

          </div>

        </div>

      </form>

    </div>

  );

}
