import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivoPorCodigo } from './api/activoFijoApi';

import {
  obtenerParametros,
  obtenerUbicacionesActivas,
} from './api/catalogosApi';

import { trasladarActivo } from './api/historialActivoApi';

import type { ActivoFijoDetalle } from './types/activoFijo';
import type { Ubicacion } from './types/catalogos';
import type { TrasladarActivoDto } from './types/historialActivo';

// ==========================================
// TIPOS
// ==========================================

interface DatosTraslado {
  activo: ActivoFijoDetalle;
  ubicaciones: Ubicacion[];
  permitido: boolean;
}

interface ResultadoConsulta {
  codigo: string;
  datos: DatosTraslado | null;
  error: string;
}

interface FormularioProps {
  datos: DatosTraslado;
  token: string;
}

// ==========================================
// FORMULARIO DE TRASLADO
// ==========================================

function FormularioTraslado({
  datos,
  token,
}: FormularioProps) {

  const navigate = useNavigate();

  const { activo, ubicaciones, permitido } = datos;

  const [idDestino, setIdDestino] = useState('');
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const enviando = useRef(false);

  const rutaDetalle =
    `/activos-fijos/${encodeURIComponent(
      activo.codigoInstitucional
    )}`;

  const destinos = ubicaciones.filter(
    (ubicacion) =>
      ubicacion.activo &&
      ubicacion.idUbicacion !== activo.idUbicacion
  );

  const destinoSeleccionado = destinos.find(
    (ubicacion) =>
      ubicacion.idUbicacion === Number(idDestino)
  );

  // El backend agrega el origen y destino
  // a las observaciones del movimiento.

  const prefijoObservaciones =
    `Origen: ${activo.codigoUbicacion ?? ''}; ` +
    `Destino: ${destinoSeleccionado?.codigoUbicacion ?? ''}.`;

  const maxObservaciones = Math.max(
    0,
    500 - prefijoObservaciones.length - 1
  );

  // ==========================================
  // GUARDAR TRASLADO
  // ==========================================

  async function guardar(evento: FormEvent<HTMLFormElement>) {

    evento.preventDefault();

    if (enviando.current) return;

    setError('');

    if (!permitido) {

      setError(
        'El estado actual del activo no permite trasladarlo.'
      );

      return;

    }

    if (!destinoSeleccionado) {

      setError('Seleccione una ubicación de destino válida.');

      return;

    }

    if (!motivo.trim()) {

      setError('Ingrese el motivo del traslado.');

      return;

    }

    if (motivo.trim().length > 500) {

      setError('El motivo no puede superar los 500 caracteres.');

      return;

    }

    if (observaciones.trim().length > maxObservaciones) {

      setError(
        'Reduzca las observaciones para incluir ' +
        'la información de origen y destino.'
      );

      return;

    }

    const solicitud: TrasladarActivoDto = {

      idUbicacionDestino:
        destinoSeleccionado.idUbicacion,

      motivo: motivo.trim(),

      observaciones: observaciones.trim() || null,

    };

    enviando.current = true;
    setGuardando(true);

    try {

      await trasladarActivo(
        activo.codigoInstitucional,
        solicitud,
        token
      );

      navigate(rutaDetalle, { replace: true });

    } catch (err: unknown) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el traslado. ' +
            'Consulte la ficha antes de reintentar.'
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
          className="inline-block text-sm font-medium
                     text-blue-800 hover:underline"
        >
          ← Volver a la ficha del activo
        </Link>

      )}

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-3">

        <div>

          <h1 className="text-2xl font-bold text-slate-800">
            Trasladar activo fijo
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {activo.codigoInstitucional}
          </p>

        </div>

        <span className="rounded-full bg-blue-100
                         px-4 py-2 text-xs
                         font-medium text-blue-800">

          Estado: {activo.estado}

        </span>

      </div>

      {/* ACTIVO SELECCIONADO */}

      <section className="rounded-xl border
                          border-slate-200 bg-white
                          p-5 shadow-sm">

        <h2 className="mb-4 border-b border-slate-200
                       pb-3 font-semibold text-slate-800">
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

        </div>

      </section>

      {/* ESTADO NO PERMITIDO */}

      {!permitido && (

        <div role="alert"
             className="rounded-lg bg-amber-100
                        p-4 text-sm text-amber-800">

          Solo se pueden trasladar activos disponibles
          o asignados.

        </div>

      )}

      {/* SIN UBICACIONES DISPONIBLES */}

      {destinos.length === 0 && (

        <div role="alert"
             className="rounded-lg bg-amber-100
                        p-4 text-sm text-amber-800">

          No existen otras ubicaciones activas
          para realizar el traslado.

        </div>

      )}

      {/* ERROR */}

      {error && (

        <div role="alert"
             className="rounded-lg bg-red-100
                        p-4 text-sm text-red-700">
          {error}
        </div>

      )}

      <form onSubmit={guardar} className="space-y-4">

        <fieldset
          disabled={guardando || !permitido || destinos.length === 0}
          className="min-w-0 space-y-4"
        >

          {/* UBICACIONES */}

          <section className="rounded-xl border
                              border-slate-200 bg-white
                              p-5 shadow-sm">

            <h2 className="mb-4 border-b border-slate-200
                           pb-3 font-semibold text-slate-800">
              Origen y destino
            </h2>

            <div className="grid grid-cols-1 gap-4
                            md:grid-cols-2">

              <div>

                <label
                  htmlFor="ubicacionOrigen"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Ubicación actual
                </label>

                <div
                  id="ubicacionOrigen"
                  className="rounded-lg border
                             border-slate-200
                             bg-slate-100 p-3"
                >

                  <p className="text-sm font-semibold
                                text-slate-800">
                    {activo.codigoUbicacion}
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    {activo.ubicacion}
                  </p>

                </div>

              </div>

              <div>

                <label
                  htmlFor="ubicacionDestino"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Ubicación de destino *
                </label>

                <select
                  id="ubicacionDestino"
                  required
                  value={idDestino}
                  onChange={(e) => setIdDestino(e.target.value)}
                  className="w-full rounded-lg border
                             border-slate-300 bg-white
                             px-3 py-2 text-sm outline-none
                             focus:border-blue-600"
                >

                  <option value="">
                    Seleccionar ubicación
                  </option>

                  {destinos.map((ubicacion) => (

                    <option
                      key={ubicacion.idUbicacion}
                      value={ubicacion.idUbicacion}
                    >

                      {ubicacion.codigoUbicacion} -{' '}
                      {ubicacion.nombreUbicacion}

                    </option>

                  ))}

                </select>

                {destinoSeleccionado && (

                  <div className="mt-2 rounded-lg
                                  bg-blue-50 p-3
                                  text-xs text-blue-900">

                    <p>
                      <strong>Área: </strong>
                      {destinoSeleccionado.nombreArea || '—'}
                    </p>

                    <p className="mt-1">
                      <strong>Servicio: </strong>
                      {destinoSeleccionado.nombreServicio || '—'}
                    </p>

                  </div>

                )}

              </div>

            </div>

          </section>

          {/* INFORMACION DEL TRASLADO */}

          <section className="rounded-xl border
                              border-slate-200 bg-white
                              p-5 shadow-sm">

            <h2 className="mb-4 border-b border-slate-200
                           pb-3 font-semibold text-slate-800">
              Información del traslado
            </h2>

            <div className="space-y-4">

              <div>

                <label
                  htmlFor="motivo"
                  className="mb-2 block text-sm text-slate-700"
                >
                  Motivo del traslado *
                </label>

                <textarea
                  id="motivo"
                  required
                  rows={2}
                  maxLength={500}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Indique el motivo del traslado..."
                  className="w-full rounded-lg border
                             border-slate-300 px-3 py-2
                             text-sm outline-none
                             focus:border-blue-600"
                />

              </div>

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
                  maxLength={maxObservaciones}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Observaciones adicionales..."
                  className="w-full rounded-lg border
                             border-slate-300 px-3 py-2
                             text-sm outline-none
                             focus:border-blue-600"
                />

                <p className="mt-1 text-right
                              text-xs text-slate-500">

                  {observaciones.length}/{maxObservaciones}

                </p>

              </div>

            </div>

          </section>

        </fieldset>

        {/* INFORMACION */}

        <div className="rounded-lg bg-blue-50
                        p-3 text-sm text-blue-800">

          El traslado conservará el estado y la custodia
          actual del activo y quedará registrado en su historial.

        </div>

        {/* BOTONES */}

        <div className="flex flex-wrap items-center
                        justify-between gap-3 rounded-xl
                        border border-slate-200
                        bg-white p-4">

          <p className="text-xs text-slate-500">
            * Campos obligatorios
          </p>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              disabled={guardando}
              onClick={() => navigate(rutaDetalle)}
              className="rounded-lg border border-slate-300
                         px-4 py-2 text-sm text-slate-700
                         hover:bg-slate-100 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={
                guardando ||
                !permitido ||
                destinos.length === 0 ||
                !destinoSeleccionado ||
                !motivo.trim()
              }
              className="rounded-lg bg-blue-800
                         px-4 py-2 text-sm font-medium
                         text-white hover:bg-blue-900
                         disabled:opacity-50"
            >

              {guardando
                ? 'Registrando traslado...'
                : 'Confirmar traslado'}

            </button>

          </div>

        </div>

      </form>

    </div>

  );

}

// ==========================================
// PAGINA PRINCIPAL DE TRASLADO
// ==========================================

export default function TrasladarActivoPage() {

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

      obtenerUbicacionesActivas(
        token,
        controlador.signal
      ),

      obtenerParametros(
        token,
        controlador.signal
      ),

    ]).then(([activo, ubicaciones, parametros]) => {

      if (controlador.signal.aborted) return;

      const permitido = parametros.some(
        (parametro) =>
          parametro.activo &&
          parametro.idParametro === activo.idEstado &&
          (
            parametro.codigo === 'EST_DISPONIBLE' ||
            parametro.codigo === 'EST_ASIGNADO'
          )
      );

      setResultado({

        codigo: codigoInstitucional,

        datos: {
          activo,
          ubicaciones,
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
          : 'No se pudo cargar la información del traslado.',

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
        Cargando información del traslado...
      </p>

    );

  }

  if (consultaActual.error || !consultaActual.datos) {

    return (

      <div className="space-y-4">

        <Link
          to="/activos-fijos"
          className="text-sm text-blue-800 hover:underline"
        >
          ← Volver al inventario
        </Link>

        <div role="alert"
             className="rounded-lg bg-red-100
                        p-4 text-red-700">

          {consultaActual.error ||
            'No se pudo cargar el activo.'}

        </div>

      </div>

    );

  }

  return (

    <FormularioTraslado
      key={codigoInstitucional}
      datos={consultaActual.datos}
      token={token}
    />

  );

}