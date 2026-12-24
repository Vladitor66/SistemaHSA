import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivoPorCodigo } from './api/activoFijoApi';
import { obtenerParametros } from './api/catalogosApi';
import { finalizarMantenimiento } from './api/historialActivoApi';

import type { ActivoFijoDetalle } from './types/activoFijo';
import type { FinalizarMantenimientoDto } from './types/historialActivo';

// ==========================================
// TIPOS
// ==========================================

interface DatosMantenimiento {
  activo: ActivoFijoDetalle;
  permitido: boolean;
}

interface ResultadoConsulta {
  codigo: string;
  datos: DatosMantenimiento | null;
  error: string;
}

interface FormularioProps {
  datos: DatosMantenimiento;
  token: string;
}

// ==========================================
// FORMULARIO DE FINALIZACION
// ==========================================

function FormularioFinalizacion({
  datos,
  token,
}: FormularioProps) {

  const navigate = useNavigate();
  const { activo, permitido } = datos;

  const [trabajo, setTrabajo] = useState('');
  const [responsable, setResponsable] = useState('');
  const [costo, setCosto] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const enviando = useRef(false);

  const rutaDetalle =
    `/activos-fijos/${encodeURIComponent(
      activo.codigoInstitucional
    )}`;

  // ==========================================
  // GUARDAR FINALIZACION
  // ==========================================

  async function guardar(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (enviando.current) return;

    setError('');

    if (!permitido) {

      setError(
        'El activo debe estar en mantenimiento para finalizarlo.'
      );

      return;
    }

    if (
      !trabajo.trim() ||
      trabajo.trim().length > 1000
    ) {

      setError(
        'Ingrese el trabajo realizado (máximo 1000 caracteres).'
      );

      return;
    }

    if (
      !responsable.trim() ||
      responsable.trim().length > 150
    ) {

      setError(
        'Ingrese un responsable técnico de hasta 150 caracteres.'
      );

      return;
    }

    if (observaciones.trim().length > 500) {

      setError(
        'Las observaciones no pueden superar los 500 caracteres.'
      );

      return;
    }

    const costoNumerico =
      costo.trim() === '' ? null : Number(costo);

    if (
      costoNumerico !== null &&
      (
        !Number.isFinite(costoNumerico) ||
        costoNumerico < 0 ||
        costoNumerico > 9999999999
      )
    ) {

      setError('Ingrese un costo válido y no negativo.');

      return;
    }

    const solicitud: FinalizarMantenimientoDto = {

      trabajoRealizado: trabajo.trim(),

      responsableMantenimiento: responsable.trim(),

      costo: costoNumerico,

      observaciones: observaciones.trim() || null,

    };

    enviando.current = true;

    setGuardando(true);

    try {

      await finalizarMantenimiento(
        activo.codigoInstitucional,
        solicitud,
        token
      );

      navigate(rutaDetalle, { replace: true });

    } catch (err: unknown) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo finalizar el mantenimiento. Consulte la ficha antes de reintentar.'
      );

    } finally {

      enviando.current = false;
      setGuardando(false);

    }

  }

  return (

    <div className="mx-auto max-w-5xl space-y-4">

      {/* VOLVER */}

      {!guardando && (

        <Link
          to={rutaDetalle}
          className="text-sm font-medium text-blue-800 hover:underline"
        >
          ← Volver a la ficha del activo
        </Link>

      )}

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="text-2xl font-bold text-slate-800">
            Finalizar mantenimiento
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {activo.codigoInstitucional}
          </p>

        </div>

        <span className="rounded-full bg-amber-100 px-4 py-2 text-xs font-medium text-amber-800">

          Estado: {activo.estado}

        </span>

      </div>

      {/* INFORMACION DEL ACTIVO */}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="mb-4 border-b border-slate-200 pb-3 font-semibold text-slate-800">
          Información del activo
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          <div>

            <p className="text-xs text-slate-500">
              Código institucional
            </p>

            <p className="mt-1 text-sm font-medium">
              {activo.codigoInstitucional}
            </p>

          </div>

          <div>

            <p className="text-xs text-slate-500">
              Descripción
            </p>

            <p className="mt-1 text-sm font-medium">
              {activo.descripcion}
            </p>

          </div>

          <div>

            <p className="text-xs text-slate-500">
              Ubicación actual
            </p>

            <p className="mt-1 text-sm font-medium">
              {activo.codigoUbicacion || '—'} - {activo.ubicacion || '—'}
            </p>

          </div>

        </div>

      </section>

      {/* ESTADO NO PERMITIDO */}

      {!permitido && (

        <div
          role="alert"
          className="rounded-lg bg-amber-100 p-4 text-sm text-amber-800"
        >

          Solo se puede finalizar un activo que se encuentre en mantenimiento.

        </div>

      )}

      {/* ERRORES */}

      {error && (

        <div
          role="alert"
          className="rounded-lg bg-red-100 p-4 text-sm text-red-700"
        >

          {error}

        </div>

      )}

      {/* FORMULARIO */}

      <form onSubmit={guardar} className="space-y-4">

        <fieldset
          disabled={guardando || !permitido}
          className="min-w-0 space-y-4"
        >

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

            <h2 className="mb-4 border-b border-slate-200 pb-3 font-semibold text-slate-800">
              Resultado del mantenimiento
            </h2>

            <div className="space-y-4">

              {/* TRABAJO REALIZADO */}

              <div>

                <label
                  htmlFor="trabajo"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Trabajo realizado *
                </label>

                <textarea
                  id="trabajo"
                  required
                  rows={4}
                  maxLength={1000}
                  value={trabajo}
                  onChange={(e) => setTrabajo(e.target.value)}
                  placeholder="Describa el trabajo efectuado..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {trabajo.length}/1000
                </p>

              </div>

              {/* RESPONSABLE */}

              <div>

                <label
                  htmlFor="responsable"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Responsable técnico *
                </label>

                <input
                  id="responsable"
                  type="text"
                  required
                  maxLength={150}
                  value={responsable}
                  onChange={(e) => setResponsable(e.target.value)}
                  placeholder="Nombre del responsable técnico"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {responsable.length}/150
                </p>

              </div>

              {/* COSTO */}

              <div>

                <label
                  htmlFor="costo"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Costo del mantenimiento (opcional)
                </label>

                <input
                  id="costo"
                  type="number"
                  min={0}
                  max={9999999999}
                  step="any"
                  value={costo}
                  onChange={(e) => setCosto(e.target.value)}
                  placeholder="Ingrese el costo, si corresponde"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />

              </div>

              {/* OBSERVACIONES */}

              <div>

                <label
                  htmlFor="observaciones"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Observaciones
                </label>

                <textarea
                  id="observaciones"
                  rows={2}
                  maxLength={500}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Observaciones adicionales..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {observaciones.length}/500
                </p>

              </div>

            </div>

          </section>

        </fieldset>

        {/* INFORMACION */}

        <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">

          Al confirmar la finalización, el activo volverá al estado
          Disponible y el resultado quedará registrado en su historial.

        </div>

        {/* BOTONES */}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">

          <p className="text-xs text-slate-500">
            * Campos obligatorios
          </p>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              disabled={guardando}
              onClick={() => navigate(rutaDetalle)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >

              Cancelar

            </button>

            <button
              type="submit"
              disabled={
                guardando ||
                !permitido ||
                !trabajo.trim() ||
                !responsable.trim()
              }
              className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 disabled:opacity-50"
            >

              {guardando
                ? 'Finalizando mantenimiento...'
                : 'Confirmar finalización'}

            </button>

          </div>

        </div>

      </form>

    </div>

  );

}

// ==========================================
// PAGINA PRINCIPAL
// ==========================================

export default function FinalizarMantenimientoPage() {

  const { codigoInstitucional } = useParams();

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const [resultado, setResultado] =
    useState<ResultadoConsulta | null>(null);

  useEffect(() => {

    if (!token || !codigoInstitucional) return;

    const controlador = new AbortController();

    Promise.all([

      obtenerActivoPorCodigo(
        codigoInstitucional,
        token,
        controlador.signal
      ),

      obtenerParametros(
        token,
        controlador.signal
      ),

    ]).then(([activo, parametros]) => {

      if (controlador.signal.aborted) return;

      const permitido = parametros.some(
        (parametro) =>
          parametro.activo &&
          parametro.idParametro === activo.idEstado &&
          parametro.codigo === 'EST_MANTENIMIENTO'
      );

      setResultado({

        codigo: codigoInstitucional,

        datos: {
          activo,
          permitido,
        },

        error: '',

      });

    }).catch((err: unknown) => {

      if (controlador.signal.aborted) return;

      setResultado({

        codigo: codigoInstitucional,

        datos: null,

        error: err instanceof Error
          ? err.message
          : 'No se pudo cargar la información del mantenimiento.',

      });

    });

    return () => controlador.abort();

  }, [codigoInstitucional, token]);

  const consultaActual =
    resultado?.codigo === codigoInstitucional
      ? resultado
      : null;

  if (!token || !codigoInstitucional) {

    return (

      <p className="p-6 text-red-700">
        No se pudo identificar el activo o la sesión.
      </p>

    );

  }

  if (!consultaActual) {

    return (

      <p className="p-6 text-center text-slate-500">
        Cargando información del mantenimiento...
      </p>

    );

  }

  if (consultaActual.error || !consultaActual.datos) {

    return (

      <div className="space-y-4">

        <Link
          to={`/activos-fijos/${encodeURIComponent(codigoInstitucional)}`}
          className="text-sm text-blue-800 hover:underline"
        >

          ← Volver a la ficha del activo

        </Link>

        <div
          role="alert"
          className="rounded-lg bg-red-100 p-4 text-red-700"
        >

          {consultaActual.error || 'No se pudo cargar el activo.'}

        </div>

      </div>

    );

  }

  return (

    <FormularioFinalizacion
      key={codigoInstitucional}
      datos={consultaActual.datos}
      token={token}
    />

  );

}