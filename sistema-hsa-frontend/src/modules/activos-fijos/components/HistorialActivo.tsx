import { useEffect, useState } from 'react';

import { obtenerHistorialPorActivo } from
  '../api/historialActivoApi';

import { obtenerParametros } from
  '../api/catalogosApi';

import type { HistorialActivo as Movimiento } from
  '../types/historialActivo';

// ==========================================
// PROPIEDADES DEL COMPONENTE
// ==========================================

interface Props {
  codigoInstitucional: string;
  token: string;
}

interface ResultadoHistorial {
  movimientos: Movimiento[];
  nombres: Map<number, string>;
  error: string;
  aviso: string;
}

// ==========================================
// FORMATEAR FECHA DEL MOVIMIENTO
// ==========================================

function formatearFecha(fecha: string) {

  if (!fecha) return 'No registrado';

  const partes = fecha.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?/
  );

  if (!partes) return fecha;

  const [, anio, mes, dia, hora] = partes;

  return `${dia}/${mes}/${anio}${hora ? ` ${hora}` : ''}`;

}

// ==========================================
// COMPONENTE HISTORIAL DE ACTIVO
// ==========================================

export default function HistorialActivo({
  codigoInstitucional,
  token,
}: Props) {

  const [resultado, setResultado] =
    useState<ResultadoHistorial | null>(null);

  const [recarga, setRecarga] = useState(0);

  // ==========================================
  // CONSULTAR HISTORIAL Y PARAMETROS
  // ==========================================

  useEffect(() => {

    const controlador = new AbortController();

    Promise.allSettled([

      obtenerHistorialPorActivo(
        codigoInstitucional,
        token,
        controlador.signal
      ),

      obtenerParametros(
        token,
        controlador.signal
      ),

    ]).then(([historial, parametros]) => {

      if (controlador.signal.aborted) return;

      if (historial.status === 'rejected') {

        setResultado({

          movimientos: [],
          nombres: new Map<number, string>(),

          error: historial.reason instanceof Error
            ? historial.reason.message
            : 'No se pudo obtener el historial.',

          aviso: '',

        });

        return;

      }

      const nombres = new Map<number, string>();

      if (parametros.status === 'fulfilled') {

        parametros.value.forEach((parametro) => {

          nombres.set(
            parametro.idParametro,
            parametro.nombre ||
              parametro.codigo ||
              `ID ${parametro.idParametro}`
          );

        });

      }

      const movimientos = [...historial.value].sort(
        (a, b) =>
          b.fechaMovimiento.localeCompare(a.fechaMovimiento) ||
          b.idHistorial - a.idHistorial
      );

      setResultado({

        movimientos,
        nombres,
        error: '',

        aviso: parametros.status === 'rejected'
          ? 'No se pudieron cargar los nombres de los parámetros.'
          : '',

      });

    });

    return () => controlador.abort();

  }, [codigoInstitucional, token, recarga]);

  // ==========================================
  // ACTUALIZAR HISTORIAL
  // ==========================================

  function actualizarHistorial() {

    setResultado(null);
    setRecarga((valor) => valor + 1);

  }

  // ==========================================
  // OBTENER NOMBRE DEL PARAMETRO
  // ==========================================

  function obtenerNombre(id: number | null) {

    if (id === null) return 'No registrado';

    return resultado?.nombres.get(id) ?? `ID ${id}`;

  }

  const cargando = resultado === null;

  const movimientos = resultado?.movimientos ?? [];

  return (

    <section className="rounded-xl border
                        border-slate-200 bg-white
                        p-5 shadow-sm">

      {/* ENCABEZADO */}

      <div className="mb-5 flex flex-wrap
                      items-center justify-between gap-3">

        <div>

          <h2 className="text-xl font-semibold
                         text-slate-800">
            Historial de movimientos
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Registro de operaciones realizadas sobre el activo.
          </p>

        </div>

        <button
          type="button"
          onClick={actualizarHistorial}
          disabled={cargando}
          className="rounded-lg border border-slate-300
                     px-4 py-2 text-sm font-medium
                     text-slate-700 hover:bg-slate-100
                     disabled:opacity-50"
        >
          Actualizar historial
        </button>

      </div>

      {/* CARGANDO */}

      {cargando && (

        <p className="py-6 text-center
                      text-sm text-slate-500">
          Cargando historial de movimientos...
        </p>

      )}

      {/* ERROR */}

      {resultado?.error && (

        <div
          role="alert"
          className="rounded-lg bg-red-100
                     p-4 text-sm text-red-700"
        >
          {resultado.error}
        </div>

      )}

      {/* AVISO DE CATALOGOS */}

      {resultado?.aviso && (

        <div className="mb-4 rounded-lg bg-amber-100
                        p-3 text-sm text-amber-800">
          {resultado.aviso}
        </div>

      )}

      {/* HISTORIAL */}

      {resultado && !resultado.error && (

        <>

          {movimientos.length === 0 ? (

            <div className="rounded-lg bg-slate-50
                            p-6 text-center
                            text-sm text-slate-500">
              No se encontraron movimientos registrados.
            </div>

          ) : (

            <div className="overflow-x-auto
                            rounded-lg border
                            border-slate-200">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-100
                                  text-slate-700">

                  <tr>

                    <th className="p-3">Fecha</th>

                    <th className="p-3">Movimiento</th>

                    <th className="p-3">Descripción</th>

                    <th className="p-3">Estado</th>

                  </tr>

                </thead>

                <tbody>

                  {movimientos.map((movimiento) => (

                    <tr
                      key={movimiento.idHistorial}
                      className="border-b border-slate-100
                                 align-top hover:bg-slate-50"
                    >

                      <td className="whitespace-nowrap
                                     p-3 text-slate-700">

                        {formatearFecha(
                          movimiento.fechaMovimiento
                        )}

                      </td>

                      <td className="p-3">

                        <span className="inline-block
                                         rounded-full bg-blue-100
                                         px-3 py-1 text-xs
                                         font-medium text-blue-800">

                          {obtenerNombre(
                            movimiento.idTipoMovimiento
                          )}

                        </span>

                      </td>

                      <td className="p-3 text-slate-700">

                        <p className="whitespace-pre-wrap">
                          {movimiento.descripcion || '—'}
                        </p>

                        <details className="mt-2">

                          <summary className="cursor-pointer
                                              text-xs
                                              font-medium
                                              text-blue-800
                                              hover:underline">
                            Ver detalles
                          </summary>

                          <div className="mt-2 space-y-2
                                          rounded-lg bg-slate-100
                                          p-3 text-xs">

                            <p>
                              <strong>ID de usuario: </strong>
                              {movimiento.idUsuario}
                            </p>

                            <p>
                              <strong>ID de ubicación: </strong>
                              {movimiento.idUbicacion}
                            </p>

                            {movimiento.idTipoMantenimiento !== null && (

                              <p>
                                <strong>Mantenimiento: </strong>

                                {obtenerNombre(
                                  movimiento.idTipoMantenimiento
                                )}

                              </p>

                            )}

                            {movimiento.responsableMantenimiento && (

                              <p>
                                <strong>Responsable: </strong>
                                {movimiento.responsableMantenimiento}
                              </p>

                            )}

                            {movimiento.costo !== null && (

                              <p>
                                <strong>Costo registrado: </strong>

                                {movimiento.costo.toLocaleString(
                                  'es-BO',
                                  {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  }
                                )}

                              </p>

                            )}

                            {movimiento.observaciones && (

                              <p className="whitespace-pre-wrap">
                                <strong>Observaciones: </strong>
                                {movimiento.observaciones}
                              </p>

                            )}

                          </div>

                        </details>

                      </td>

                      <td className="p-3">

                        <span className="inline-block
                                         rounded-full
                                         bg-slate-100 px-3 py-1
                                         text-xs font-medium
                                         text-slate-700">

                          {obtenerNombre(
                            movimiento.idEstado
                          )}

                        </span>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

          <p className="mt-4 text-xs text-slate-500">

            {movimientos.length}{' '}
            {movimientos.length === 1
              ? 'movimiento registrado.'
              : 'movimientos registrados.'}

          </p>

        </>

      )}

    </section>

  );

}