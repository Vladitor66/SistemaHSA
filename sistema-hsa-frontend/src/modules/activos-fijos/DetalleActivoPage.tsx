
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivoPorCodigo } from
  './api/activoFijoApi';

import type { ActivoFijoDetalle } from
  './types/activoFijo';

import HistorialActivo from
  './components/HistorialActivo';

// ==========================================
// RESULTADO DE LA CONSULTA
// ==========================================

interface ResultadoConsulta {
  codigo: string;
  activo: ActivoFijoDetalle | null;
  error: string;
}

// ==========================================
// COMPONENTE PARA MOSTRAR CAMPOS
// ==========================================

function Campo({
  etiqueta,
  valor,
}: {
  etiqueta: string;
  valor?: string | number | null;
}) {

  return (

    <div>

      <p className="text-sm text-slate-500">
        {etiqueta}
      </p>

      <p className="mt-1 text-sm font-medium text-slate-800">

        {valor === null ||
         valor === undefined ||
         valor === ''
          ? 'No registrado'
          : valor}

      </p>

    </div>

  );

}

// ==========================================
// FORMATEAR FECHA
// ==========================================

function formatearFecha(fecha?: string | null) {

  if (!fecha) return 'No registrado';

  const [anio, mes, dia] = fecha
    .substring(0, 10)
    .split('-');

  if (!anio || !mes || !dia) return fecha;

  return `${dia}/${mes}/${anio}`;

}

// ==========================================
// COLOR DEL ESTADO
// ==========================================

function colorEstado(estado: string) {

  switch (estado.trim().toLowerCase()) {

    case 'disponible':
      return 'bg-green-100 text-green-800';

    case 'asignado':
      return 'bg-blue-100 text-blue-800';

    case 'en mantenimiento':
      return 'bg-amber-100 text-amber-800';

    case 'baja':
      return 'bg-red-100 text-red-800';

    default:
      return 'bg-slate-100 text-slate-700';

  }

}

// ==========================================
// PAGINA DE DETALLE
// ==========================================

export default function DetalleActivoPage() {

  const { codigoInstitucional } = useParams();

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  const [resultado, setResultado] =
    useState<ResultadoConsulta | null>(null);

  // ==========================================
  // CONSULTAR ACTIVO
  // ==========================================

  useEffect(() => {

    if (!token || !codigoInstitucional) return;

    const controlador = new AbortController();

    obtenerActivoPorCodigo(
      codigoInstitucional,
      token,
      controlador.signal
    )
      .then((datos) => {

        if (controlador.signal.aborted) return;

        setResultado({
          codigo: codigoInstitucional,
          activo: datos,
          error: '',
        });

      })
      .catch((err: unknown) => {

        if (controlador.signal.aborted) return;

        setResultado({
          codigo: codigoInstitucional,
          activo: null,
          error: err instanceof Error
            ? err.message
            : 'No se pudo consultar el activo fijo.',
        });

      });

    return () => controlador.abort();

  }, [codigoInstitucional, token]);

  const consultaActual =
    resultado?.codigo === codigoInstitucional
      ? resultado
      : null;

  const activo = consultaActual?.activo;

  const error = consultaActual?.error;

  const cargando =
    Boolean(token && codigoInstitucional) &&
    consultaActual === null;

  // ==========================================
  // VALIDAR ACCIONES SEGUN ESTADO
  // ==========================================

  const estadoActual =
    activo?.estado?.trim().toLowerCase() ?? '';

  const puedeTrasladar =
    estadoActual === 'disponible' ||
    estadoActual === 'asignado';

  const puedeIniciarMantenimiento =
    estadoActual === 'disponible';

  const puedeFinalizarMantenimiento =
    estadoActual === 'en mantenimiento';

  const puedeDarDeBaja =
    esAdministrador &&
    estadoActual === 'disponible';

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto w-full max-w-7xl space-y-6">

      {/* VOLVER AL INVENTARIO */}

      <Link
        to="/activos-fijos"
        className="inline-block text-sm font-medium
                   text-slate-600 hover:text-slate-900"
      >
        ← Volver al inventario
      </Link>

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-4">

        <div>

          <h1 className="text-2xl font-semibold text-slate-800
                         sm:text-3xl">
            Detalle del activo
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {codigoInstitucional}
          </p>

        </div>

        {/* ACCIONES DEL ACTIVO */}

        {activo && (

          <div className="flex flex-wrap gap-2">

            {/* EDITAR */}

            {esAdministrador && (

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}/editar`}
                className="rounded-md border border-slate-300
                           bg-white px-4 py-2.5 text-sm
                           font-medium text-slate-700
                           hover:bg-slate-50"
              >
                Editar
              </Link>

            )}

            {/* TRASLADAR */}

            {puedeTrasladar && esAdministrador && (

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}/traslado`}
                className="rounded-md border border-slate-300
                           bg-white px-4 py-2.5 text-sm
                           font-medium text-slate-700
                           hover:bg-slate-50"
              >
                Trasladar
              </Link>

            )}

            {/* INICIAR MANTENIMIENTO */}

            {puedeIniciarMantenimiento && esAdministrador && (

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}/mantenimiento/iniciar`}
                className="rounded-md border border-slate-300
                           bg-white px-4 py-2.5 text-sm
                           font-medium text-slate-700
                           hover:bg-slate-50"
              >
                Iniciar mantenimiento
              </Link>

            )}

            {/* FINALIZAR MANTENIMIENTO */}

            {puedeFinalizarMantenimiento && esAdministrador && (

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}/mantenimiento/finalizar`}
                className="rounded-md border border-slate-300
                           bg-white px-4 py-2.5 text-sm
                           font-medium text-slate-700
                           hover:bg-slate-50"
              >
                Finalizar mantenimiento
              </Link>

            )}

            {/* DAR DE BAJA */}

            {puedeDarDeBaja && (

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}/baja`}
                className="rounded-md border border-red-300
                           bg-white px-4 py-2.5 text-sm
                           font-medium text-red-700
                           hover:bg-red-50"
              >
                Dar de baja
              </Link>

            )}

          </div>

        )}

      </div>

      {/* CARGANDO */}

      {cargando && (

        <div className="rounded-lg border border-slate-200
                        bg-white p-8 text-center">

          <p className="text-sm text-slate-500">
            Cargando información del activo...
          </p>

        </div>

      )}

      {/* ERROR */}

      {error && (

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>

      )}

      {/* INFORMACION DEL ACTIVO */}

      {activo && (

        <>

          {/* INFORMACION GENERAL */}

          <section className="rounded-lg border border-slate-200
                              bg-white p-5">

            <div className="mb-5 flex flex-wrap items-center
                            justify-between gap-3">

              <h2 className="text-lg font-semibold text-slate-800">
                Información general
              </h2>

              <span
                className={`rounded-full px-3 py-1.5
                            text-xs font-medium
                            ${colorEstado(activo.estado)}`}
              >
                {activo.estado}
              </span>

            </div>

            <div className="grid grid-cols-1 gap-5
                            sm:grid-cols-2 lg:grid-cols-3">

              <Campo
                etiqueta="Código institucional"
                valor={activo.codigoInstitucional}
              />

              <Campo
                etiqueta="Categoría"
                valor={activo.categoria}
              />

              <Campo
                etiqueta="Tipo de mobiliario"
                valor={activo.tipoMobiliario}
              />

              <Campo
                etiqueta="Marca"
                valor={activo.marca}
              />

              <Campo
                etiqueta="Modelo"
                valor={activo.modelo}
              />

              <Campo
                etiqueta="Número de serie"
                valor={activo.numeroSerie}
              />

              <Campo
                etiqueta="Capacidad"
                valor={activo.capacidad}
              />

              <Campo
                etiqueta="Fecha de adquisición"
                valor={formatearFecha(
                  activo.fechaAdquisicion
                )}
              />

              <Campo
                etiqueta="Fuente de financiamiento"
                valor={activo.fuenteFinanciamiento}
              />

            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">

              <Campo
                etiqueta="Descripción"
                valor={activo.descripcion}
              />

            </div>

          </section>

          {/* UBICACION */}

          <section className="rounded-lg border border-slate-200
                              bg-white p-5">

            <h2 className="mb-5 text-lg font-semibold text-slate-800">
              Ubicación institucional
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <Campo
                etiqueta="Código de ubicación"
                valor={activo.codigoUbicacion}
              />

              <Campo
                etiqueta="Ubicación actual"
                valor={activo.ubicacion}
              />

            </div>

          </section>

          {/* OBSERVACIONES */}

          <section className="rounded-lg border border-slate-200
                              bg-white p-5">

            <h2 className="mb-3 text-lg font-semibold text-slate-800">
              Observaciones
            </h2>

            <p className="whitespace-pre-wrap text-sm text-slate-700">

              {activo.observaciones ||
                'No se registraron observaciones.'}

            </p>

          </section>

          {/* HISTORIAL */}

          {token && (

            <HistorialActivo
              key={activo.codigoInstitucional}
              codigoInstitucional={
                activo.codigoInstitucional
              }
              token={token}
            />

          )}

        </>

      )}

    </div>

  );

}
