import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerAsignaciones } from './api/asignacionActivoApi';
import { obtenerParametros } from './api/catalogosApi';
import { obtenerPersonal } from './api/personalApi';

import type { AsignacionActivo } from './types/asignacionActivo';
import type { Parametro } from './types/catalogos';
import type { PersonalResumen } from './types/personal';

const RUTA_ASIGNACIONES = '/activos-fijos/asignaciones';

// ==========================================
// FUNCIONES DE PRESENTACION
// ==========================================

function formatearFecha(fecha?: string | null): string {

  if (!fecha) return 'No registrado';

  const [anio, mes, dia] = fecha.substring(0, 10).split('-');

  if (!anio || !mes || !dia) return fecha;

  return `${dia}/${mes}/${anio}`;

}

function normalizarBusqueda(valor: string): string {

  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

}

function colorEstado(estado: string | null): string {

  switch (estado) {

    case 'ASG_ENTREGADA':
      return 'bg-blue-100 text-blue-800';

    case 'ASG_PARCIAL':
      return 'bg-amber-100 text-amber-800';

    case 'ASG_FINALIZADA':
      return 'bg-green-100 text-green-800';

    case 'ASG_ANULADA':
      return 'bg-red-100 text-red-800';

    default:
      return 'bg-slate-100 text-slate-700';

  }

}

// ==========================================
// PAGINA DE ASIGNACIONES
// ==========================================

export default function AsignacionesActivoPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  const [asignaciones, setAsignaciones] =
    useState<AsignacionActivo[]>([]);

  const [estados, setEstados] =
    useState<Parametro[]>([]);

  const [personal, setPersonal] =
    useState<PersonalResumen[]>([]);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [avisoPersonal, setAvisoPersonal] = useState('');
  const [recarga, setRecarga] = useState(0);

  // ==========================================
  // CARGAR ASIGNACIONES, ESTADOS Y PERSONAL
  // ==========================================

  useEffect(() => {

    if (!token) return;

    const controlador = new AbortController();
    const signal = controlador.signal;

    const consultaPersonal = obtenerPersonal(token, signal)
      .then((datos) => ({
        datos,
        disponible: true,
      }))
      .catch(() => ({
        datos: [] as PersonalResumen[],
        disponible: false,
      }));

    Promise.all([

      obtenerAsignaciones(token, signal),

      obtenerParametros(token, signal),

      consultaPersonal,

    ])
      .then(([datos, parametros, resultadoPersonal]) => {

        if (signal.aborted) return;

        const padre = parametros.find(
          (parametro) =>
            parametro.codigo === 'ESTADO_ASIGNACION' &&
            parametro.idParametroPadre === null
        );

        const estadosAsignacion = padre

          ? parametros
              .filter(
                (parametro) =>
                  parametro.idParametroPadre === padre.idParametro
              )
              .sort((a, b) => a.orden - b.orden)

          : [];

        setAsignaciones(datos);

        setEstados(estadosAsignacion);

        setPersonal(resultadoPersonal.datos);

        setAvisoPersonal(

          resultadoPersonal.disponible

            ? ''

            : 'No se pudo consultar el personal. Se muestran sus referencias de identificación.'

        );

        setError('');

      })
      .catch((err: unknown) => {

        if (signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron consultar las asignaciones.'
        );

      })
      .finally(() => {

        if (!signal.aborted) {

          setCargando(false);

        }

      });

    return () => controlador.abort();

  }, [token, recarga]);

  // ==========================================
  // ACTUALIZAR LISTADO
  // ==========================================

  function actualizar() {

    setCargando(true);

    setError('');

    setAvisoPersonal('');

    setRecarga((valor) => valor + 1);

  }

  // ==========================================
  // LIMPIAR FILTROS
  // ==========================================

  function limpiarFiltros() {

    setBusqueda('');

    setFiltroEstado('');

  }

  // ==========================================
  // IDENTIFICAR PERSONAL
  // ==========================================

  const personalPorId = new Map(

    personal.map(
      (persona) => [
        persona.idPersonal,
        persona,
      ] as const
    )

  );

  function nombreTrabajador(
    idPersonal: number
  ): string {

    const persona =
      personalPorId.get(idPersonal);

    if (!persona) {

      return `Personal #${idPersonal}`;

    }

    const nombre =
      `${persona.nombres} ${persona.apellidos}`.trim();

    return nombre || `Personal #${idPersonal}`;

  }

  // ==========================================
  // OBTENER NOMBRE DEL ESTADO
  // ==========================================

  function nombreEstado(codigo: string | null): string {

    return estados.find(
      (estado) => estado.codigo === codigo
    )?.nombre
      ?? codigo
      ?? 'No registrado';

  }

  // ==========================================
  // FILTRAR ASIGNACIONES
  // ==========================================

  const textoBusqueda =
    normalizarBusqueda(busqueda);

  const asignacionesFiltradas =
    asignaciones.filter((asignacion) => {

      const coincideEstado =

        !filtroEstado ||

        asignacion.estadoAsignacion === filtroEstado;

      const coincideBusqueda = [

        asignacion.numeroAsignacion,

        String(asignacion.idPersonal),

        nombreTrabajador(asignacion.idPersonal),

        nombreEstado(asignacion.estadoAsignacion),

        asignacion.estadoAsignacion,

        ...(asignacion.detalles ?? []).map(
          (detalle) => detalle.codigoInstitucional
        ),

      ].some((valor) =>

        normalizarBusqueda(valor ?? '')
          .includes(textoBusqueda)

      );

      return coincideEstado && coincideBusqueda;

    });

  // ==========================================
  // INDICADORES
  // ==========================================

  const asignacionesActivas =
    asignaciones.filter(

      (asignacion) =>

        asignacion.estadoAsignacion === 'ASG_ENTREGADA' ||

        asignacion.estadoAsignacion === 'ASG_PARCIAL'

    ).length;

  const asignacionesBorrador =
    asignaciones.filter(

      (asignacion) =>
        asignacion.estadoAsignacion === 'ASG_BORRADOR'

    ).length;

  const indicadores = [

    {
      titulo: 'Total de asignaciones',
      valor: asignaciones.length,
      color: 'text-blue-800',
    },

    {
      titulo: 'Asignaciones activas',
      valor: asignacionesActivas,
      color: 'text-blue-700',
    },

    {
      titulo: 'Asignaciones en borrador',
      valor: asignacionesBorrador,
      color: 'text-slate-700',
    },

  ];

  // ==========================================
  // VALIDAR SESION
  // ==========================================

  if (!token) {

    return (

      <p
        role="alert"
        className="p-6 text-red-700"
      >

        No se pudo identificar la sesión.

      </p>

    );

  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto w-full
                    max-w-7xl space-y-6">

      {/* ENCABEZADO */}

      <header className="space-y-4">

        <Link
          to="/activos-fijos"
          className="inline-block text-sm font-medium
                     text-blue-800 hover:underline"
        >

          ← Volver al inventario

        </Link>

        <div className="flex flex-wrap items-center
                        justify-between gap-4">

          <div>

            <h1 className="text-2xl font-bold
                           text-slate-800 sm:text-3xl">

              Asignaciones de activos

            </h1>

            <p className="mt-1 text-sm text-slate-500">

              Gestión de entregas y devoluciones al personal

            </p>

          </div>

          {/* NUEVA ASIGNACION */}

          {esAdministrador && (

            <Link
              to={`${RUTA_ASIGNACIONES}/nueva`}
              className="inline-flex w-full justify-center
                         rounded-lg bg-blue-800 px-5 py-3
                         text-sm font-medium text-white
                         hover:bg-blue-900 sm:w-auto"
            >

              + Nueva asignación

            </Link>

          )}

        </div>

      </header>

      {/* INDICADORES */}

      <div className="grid grid-cols-1
                      gap-4 sm:grid-cols-3">

        {indicadores.map((indicador) => (

          <div
            key={indicador.titulo}
            className="rounded-xl border border-slate-200
                       bg-white p-5 text-center shadow-sm"
          >

            <p className="text-sm text-slate-500">

              {indicador.titulo}

            </p>

            <p
              className={
                `mt-2 text-3xl font-bold ${indicador.color}`
              }
            >

              {cargando || error

                ? '—'

                : indicador.valor}

            </p>

          </div>

        ))}

      </div>

      {/* BUSCADOR, FILTROS Y TABLA */}

      <section className="rounded-xl border
                          border-slate-200
                          bg-white shadow-sm">

        {/* FILTROS */}

        <div className="grid grid-cols-1 gap-4 p-5
                        sm:grid-cols-2
                        lg:grid-cols-[minmax(0,1fr)_minmax(180px,230px)_auto]
                        lg:items-end">

          {/* BUSCADOR */}

          <label className="block space-y-2">

            <span className="block text-sm
                             font-medium text-slate-700">

              Buscar

            </span>

            <input
              type="search"
              aria-label="Buscar asignación o trabajador"
              placeholder="Número, trabajador o código de activo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="h-11 w-full rounded-lg border
                         border-slate-300 px-3 text-sm
                         outline-none focus:border-blue-600
                         focus:ring-2 focus:ring-blue-100"
            />

          </label>

          {/* FILTRO DE ESTADOS */}

          <label className="block space-y-2">

            <span className="block text-sm
                             font-medium text-slate-700">

              Estado de asignación

            </span>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="h-11 w-full rounded-lg border
                         border-slate-300 bg-white px-3 text-sm
                         outline-none focus:border-blue-600
                         focus:ring-2 focus:ring-blue-100"
            >

              <option value="">

                Todos los estados

              </option>

              {estados.filter(

                (estado) => estado.codigo

              ).map((estado) => (

                <option
                  key={estado.idParametro}
                  value={estado.codigo ?? ''}
                >

                  {estado.nombre ?? estado.codigo}

                </option>

              ))}

            </select>

          </label>

          {/* BOTONES DE FILTROS */}

          <div className="flex flex-wrap gap-2
                          sm:col-span-2 lg:col-span-1">

            {(busqueda || filtroEstado) && (

              <button
                type="button"
                onClick={limpiarFiltros}
                className="h-11 rounded-lg border
                           border-slate-300 px-4 text-sm
                           font-medium text-slate-700
                           hover:bg-slate-50"
              >

                Limpiar

              </button>

            )}

            <button
              type="button"
              onClick={actualizar}
              disabled={cargando}
              className="h-11 rounded-lg bg-blue-800
                         px-4 text-sm font-medium text-white
                         hover:bg-blue-900
                         disabled:opacity-50"
            >

              {cargando ? 'Cargando...' : 'Actualizar'}

            </button>

          </div>

        </div>

        {/* MENSAJE DE CARGA */}

        {cargando && (

          <p
            role="status"
            className="p-8 text-center text-slate-500"
          >

            Cargando asignaciones...

          </p>

        )}

        {/* MENSAJE DE ERROR */}

        {error && (

          <div
            role="alert"
            className="m-5 rounded-lg border
                       border-red-200 bg-red-50
                       p-4 text-sm text-red-700"
          >

            {error}

          </div>

        )}

        {/* TABLA DE ASIGNACIONES */}

        {!cargando && !error && (

          <>

            {/* AVISO DE CONSULTA DE PERSONAL */}

            {avisoPersonal && (

              <p
                role="status"
                className="mx-5 mb-4 rounded-lg border
                           border-amber-200 bg-amber-50
                           p-3 text-sm text-amber-800"
              >

                {avisoPersonal}

              </p>

            )}

            <div className="overflow-x-auto">

              <table className="w-full min-w-[960px]
                                text-left text-sm">

                <thead className="bg-slate-100
                                  text-slate-700">

                  <tr>

                    <th
                      scope="col"
                      className="px-4 py-4"
                    >

                      N.º de asignación

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4"
                    >

                      Trabajador responsable

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4 text-center"
                    >

                      Fecha

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4 text-center"
                    >

                      Estado

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4 text-center"
                    >

                      Total activos

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4 text-center"
                    >

                      Por devolver

                    </th>

                    <th
                      scope="col"
                      className="px-4 py-4 text-center"
                    >

                      Acciones

                    </th>

                  </tr>

                </thead>

                <tbody>

                  {asignacionesFiltradas.map((asignacion) => {

                    const detalles =
                      asignacion.detalles ?? [];

                    const porDevolver = detalles.filter(

                      (detalle) =>

                        detalle.estadoDetalle === 'DET_ENTREGADO'

                    ).length;

                    const rutaDetalle =

                      `${RUTA_ASIGNACIONES}/${asignacion.idAsignacion}`;

                    return (

                      <tr
                        key={asignacion.idAsignacion}
                        className="border-b border-slate-100
                                   even:bg-slate-50/60
                                   hover:bg-blue-50/60"
                      >

                        {/* NUMERO DE ASIGNACION */}

                        <td className="whitespace-nowrap
                                       px-4 py-4">

                          <Link

                            to={rutaDetalle}

                            className="font-semibold
                                       text-blue-800
                                       hover:underline"
                          >

                            {asignacion.numeroAsignacion ?? '—'}

                          </Link>

                        </td>

                        {/* NOMBRE DEL TRABAJADOR */}

                        <td className="min-w-[180px] px-4 py-4">

                          <span className="font-medium
                                           text-slate-800">

                            {nombreTrabajador(
                              asignacion.idPersonal
                            )}

                          </span>

                        </td>

                        {/* FECHA */}

                        <td className="whitespace-nowrap
                                       px-4 py-4 text-center">

                          {formatearFecha(
                            asignacion.fechaAsignacion
                          )}

                        </td>

                        {/* ESTADO */}

                        <td className="px-4 py-4 text-center">

                          <span
                            className={
                              'inline-block whitespace-nowrap ' +
                              'rounded-full px-3 py-1 ' +
                              'text-xs font-medium ' +
                              colorEstado(
                                asignacion.estadoAsignacion
                              )
                            }
                          >

                            {nombreEstado(
                              asignacion.estadoAsignacion
                            )}

                          </span>

                        </td>

                        {/* TOTAL DE ACTIVOS */}

                        <td className="px-4 py-4 text-center
                                       font-medium tabular-nums">

                          {detalles.length}

                        </td>

                        {/* ACTIVOS POR DEVOLVER */}

                        <td className="px-4 py-4 text-center">

                          <span
                            className={

                              porDevolver > 0

                                ? 'font-semibold text-amber-800'

                                : 'text-slate-600'

                            }
                          >

                            {porDevolver}

                          </span>

                        </td>

                        {/* ACCIONES */}

                        <td className="px-4 py-4 text-center">

                          <Link
                            to={rutaDetalle}
                            className="inline-flex
                                       whitespace-nowrap
                                       rounded-lg border
                                       border-blue-200
                                       bg-blue-50 px-3 py-2
                                       text-sm font-medium
                                       text-blue-800
                                       hover:bg-blue-100"
                          >

                            Ver detalle

                          </Link>

                        </td>

                      </tr>

                    );

                  })}

                  {/* TABLA VACIA */}

                  {asignacionesFiltradas.length === 0 && (

                    <tr>

                      <td
                        colSpan={7}
                        className="p-8 text-center
                                   text-slate-500"
                      >

                        No se encontraron asignaciones.

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            {/* TOTAL DE RESULTADOS */}

            <div
              aria-live="polite"
              className="flex flex-wrap items-center
                         justify-between gap-2
                         p-4 text-sm text-slate-500"
            >

              <span>

                Mostrando {asignacionesFiltradas.length} de{' '}
                {asignaciones.length} asignaciones.

              </span>

            </div>

          </>

        )}

      </section>

    </div>

  );

}