import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivoPorCodigo } from './api/activoFijoApi';
import { obtenerParametros } from './api/catalogosApi';
import { registrarMantenimiento } from './api/historialActivoApi';

import type { ActivoFijoDetalle } from './types/activoFijo';
import type { Parametro } from './types/catalogos';
import type { RegistrarMantenimientoDto } from './types/historialActivo';

// ==========================================
// TIPOS
// ==========================================

interface DatosMantenimiento {
  activo: ActivoFijoDetalle;
  tiposMantenimiento: Parametro[];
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
// FORMULARIO DE MANTENIMIENTO
// ==========================================

function FormularioMantenimiento({
  datos,
  token,
}: FormularioProps) {

  const navigate = useNavigate();

  const {
    activo,
    tiposMantenimiento,
    permitido,
  } = datos;

  const [idTipo, setIdTipo] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [responsable, setResponsable] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const enviando = useRef(false);

  const rutaDetalle =
    `/activos-fijos/${encodeURIComponent(
      activo.codigoInstitucional
    )}`;

  const tipoSeleccionado = tiposMantenimiento.find(
    (tipo) => tipo.idParametro === Number(idTipo)
  );

  // ==========================================
  // GUARDAR MANTENIMIENTO
  // ==========================================

  async function guardar(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (enviando.current) return;

    setError('');

    if (!permitido) {
      setError(
        'Solo se puede iniciar el mantenimiento de un activo disponible.'
      );
      return;
    }

    if (
      !activo.codigoInstitucional.trim() ||
      activo.codigoInstitucional.length > 30
    ) {
      setError('El código institucional no es válido.');
      return;
    }

    if (!tipoSeleccionado) {
      setError('Seleccione un tipo de mantenimiento válido.');
      return;
    }

    if (
      !diagnostico.trim() ||
      diagnostico.trim().length > 500
    ) {
      setError('Ingrese un diagnóstico de hasta 500 caracteres.');
      return;
    }

    if (
      !responsable.trim() ||
      responsable.trim().length > 150
    ) {
      setError('Ingrese un responsable técnico de hasta 150 caracteres.');
      return;
    }

    if (observaciones.trim().length > 500) {
      setError('Las observaciones no pueden superar los 500 caracteres.');
      return;
    }

    const solicitud: RegistrarMantenimientoDto = {
      codigoInstitucional: activo.codigoInstitucional,
      idTipoMantenimiento: tipoSeleccionado.idParametro,
      diagnostico: diagnostico.trim(),
      responsableMantenimiento: responsable.trim(),
      observaciones: observaciones.trim() || null,
    };

    enviando.current = true;
    setGuardando(true);

    try {

      await registrarMantenimiento(
        solicitud,
        token
      );

      navigate(rutaDetalle, { replace: true });

    } catch (err: unknown) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el mantenimiento. Consulte la ficha antes de reintentar.'
      );

    } finally {

      enviando.current = false;
      setGuardando(false);

    }

  }

  return (

    <div className="mx-auto max-w-5xl space-y-4">

      {!guardando && (
        <Link
          to={rutaDetalle}
          className="text-sm font-medium text-blue-800 hover:underline"
        >
          ← Volver a la ficha del activo
        </Link>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Iniciar mantenimiento
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {activo.codigoInstitucional}
          </p>
        </div>

        <span className="rounded-full bg-blue-100 px-4 py-2 text-xs font-medium text-blue-800">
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

      {!permitido && (
        <div
          role="alert"
          className="rounded-lg bg-amber-100 p-4 text-sm text-amber-800"
        >
          Solo se puede iniciar el mantenimiento de activos disponibles.
        </div>
      )}

      {tiposMantenimiento.length === 0 && (
        <div
          role="alert"
          className="rounded-lg bg-amber-100 p-4 text-sm text-amber-800"
        >
          No existen tipos de mantenimiento habilitados.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-100 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={guardar} className="space-y-4">

        <fieldset
          disabled={
            guardando ||
            !permitido ||
            tiposMantenimiento.length === 0
          }
          className="min-w-0 space-y-4"
        >

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

            <h2 className="mb-4 border-b border-slate-200 pb-3 font-semibold text-slate-800">
              Información del mantenimiento
            </h2>

            <div className="space-y-4">

              {/* TIPO DE MANTENIMIENTO */}

              <div>

                <label
                  htmlFor="tipoMantenimiento"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Tipo de mantenimiento *
                </label>

                <select
                  id="tipoMantenimiento"
                  required
                  value={idTipo}
                  onChange={(e) => setIdTipo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                >

                  <option value="">
                    Seleccionar tipo de mantenimiento
                  </option>

                  {tiposMantenimiento.map((tipo) => (
                    <option
                      key={tipo.idParametro}
                      value={tipo.idParametro}
                    >
                      {tipo.nombre || tipo.codigo}
                    </option>
                  ))}

                </select>

                {tipoSeleccionado?.descripcion && (
                  <p className="mt-2 text-xs text-slate-500">
                    {tipoSeleccionado.descripcion}
                  </p>
                )}

              </div>

              {/* DIAGNOSTICO */}

              <div>

                <label
                  htmlFor="diagnostico"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Diagnóstico *
                </label>

                <textarea
                  id="diagnostico"
                  required
                  rows={3}
                  maxLength={500}
                  value={diagnostico}
                  onChange={(e) => setDiagnostico(e.target.value)}
                  placeholder="Describa la condición del activo..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {diagnostico.length}/500
                </p>

              </div>

              {/* RESPONSABLE TECNICO */}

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

        <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          Al confirmar, el activo pasará al estado En mantenimiento
          y la intervención se registrará en su historial.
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
                !tipoSeleccionado ||
                !diagnostico.trim() ||
                !responsable.trim()
              }
              className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 disabled:opacity-50"
            >
              {guardando
                ? 'Registrando mantenimiento...'
                : 'Confirmar inicio'}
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

export default function IniciarMantenimientoPage() {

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
          parametro.codigo === 'EST_DISPONIBLE'
      );

      const padre = parametros.find(
        (parametro) =>
          parametro.activo &&
          parametro.idParametroPadre === null &&
          parametro.codigo === 'TIPO_MANTENIMIENTO'
      );

      const tiposMantenimiento = padre
        ? parametros.filter(
            (parametro) =>
              parametro.activo &&
              parametro.idParametroPadre === padre.idParametro &&
              (
                parametro.codigo === 'MANT_PREVENTIVO' ||
                parametro.codigo === 'MANT_CORRECTIVO'
              )
          ).sort((a, b) => a.orden - b.orden)
        : [];

      setResultado({
        codigo: codigoInstitucional,
        datos: {
          activo,
          tiposMantenimiento,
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

    <FormularioMantenimiento
      key={codigoInstitucional}
      datos={consultaActual.datos}
      token={token}
    />

  );

}