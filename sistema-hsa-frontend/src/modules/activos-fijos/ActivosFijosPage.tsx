
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivos } from './api/activoFijoApi';

import type { ActivoFijo } from './types/activoFijo';

import EtiquetasActivos from './components/EtiquetasActivos';

export default function ActivosFijosPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  const [activos, setActivos] =
    useState<ActivoFijo[]>([]);

  const [busqueda, setBusqueda] =
    useState('');

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState('');

  const [recarga, setRecarga] =
    useState(0);

  // ==========================================
  // SELECCION DE ACTIVOS
  // ==========================================

  const [seleccionados, setSeleccionados] =
    useState<Set<string>>(new Set());

  const [mostrarEtiquetas, setMostrarEtiquetas] =
    useState(false);

  // ==========================================
  // CARGAR ACTIVOS FIJOS
  // ==========================================

  useEffect(() => {

    if (!token) {
      setCargando(false);
      return;
    }

    const controlador = new AbortController();

    obtenerActivos(token, controlador.signal)
      .then((datos) => {

        if (controlador.signal.aborted) return;

        setActivos(datos);
        setError('');

        // Retirar selecciones de activos que ya no existen.

        setSeleccionados(actuales => {

          const codigosExistentes = new Set(
            datos.map(a => a.codigoInstitucional)
          );

          return new Set(
            [...actuales].filter(codigo =>
              codigosExistentes.has(codigo)
            )
          );

        });

      })
      .catch((err: unknown) => {

        if (controlador.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Error de conexión con el servidor.'
        );

      })
      .finally(() => {

        if (!controlador.signal.aborted) {
          setCargando(false);
        }

      });

    return () => controlador.abort();

  }, [token, recarga]);

  // ==========================================
  // ACTUALIZAR INVENTARIO
  // ==========================================

  function actualizar() {

    setCargando(true);
    setError('');

    setRecarga(valor => valor + 1);

  }

  // ==========================================
  // BUSCADOR DE ACTIVOS
  // ==========================================

  const textoBusqueda =
    busqueda.trim().toLowerCase();

  const activosFiltrados = useMemo(() => {

    return activos.filter(activo =>

      [
        activo.codigoInstitucional,
        activo.descripcion,
        activo.categoria,
        activo.ubicacion,
        activo.estado,
        activo.marca,
        activo.modelo,
      ].some(valor =>
        (valor ?? '').toLowerCase().includes(textoBusqueda)
      )

    );

  }, [activos, textoBusqueda]);

  // ==========================================
  // ACTIVOS SELECCIONADOS
  // ==========================================

  const activosSeleccionados = useMemo(() => {

    return activos.filter(activo =>
      seleccionados.has(activo.codigoInstitucional)
    );

  }, [activos, seleccionados]);

  // ==========================================
  // COMPROBAR SELECCION TOTAL
  // ==========================================

  const todosSeleccionados =
    activosFiltrados.length > 0 &&
    activosFiltrados.every(activo =>
      seleccionados.has(activo.codigoInstitucional)
    );

  // ==========================================
  // SELECCIONAR / DESELECCIONAR ACTIVO
  // ==========================================

  function cambiarSeleccion(
    codigoInstitucional: string
  ) {

    setSeleccionados(actuales => {

      const nuevaSeleccion = new Set(actuales);

      if (nuevaSeleccion.has(codigoInstitucional)) {

        nuevaSeleccion.delete(codigoInstitucional);

      } else {

        nuevaSeleccion.add(codigoInstitucional);

      }

      return nuevaSeleccion;

    });

  }

  // ==========================================
  // SELECCIONAR TODOS LOS VISIBLES
  // ==========================================

  function cambiarSeleccionTodos() {

    setSeleccionados(actuales => {

      const nuevaSeleccion = new Set(actuales);

      if (todosSeleccionados) {

        activosFiltrados.forEach(activo => {
          nuevaSeleccion.delete(
            activo.codigoInstitucional
          );
        });

      } else {

        activosFiltrados.forEach(activo => {
          nuevaSeleccion.add(
            activo.codigoInstitucional
          );
        });

      }

      return nuevaSeleccion;

    });

  }

  // ==========================================
  // LIMPIAR SELECCION
  // ==========================================

  function limpiarSeleccion() {

    setSeleccionados(new Set());

    setMostrarEtiquetas(false);

  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="space-y-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-800">
            Activos Fijos
          </h1>

          <p className="mt-2 text-slate-500">
            Gestión del inventario institucional
          </p>

        </div>

        {/* BOTONES PRINCIPALES */}

        <div className="flex flex-wrap items-center gap-3">

          <Link
            to="/activos-fijos/asignaciones"
            className="rounded-lg border border-blue-200 bg-white px-5 py-3 font-medium text-blue-800 hover:bg-blue-50"
          >
            Asignaciones
          </Link>

          <Link
  to="/activos-fijos/escaner-qr"
  className="rounded-lg border border-green-200
             bg-white px-5 py-3 font-medium
             text-green-800 hover:bg-green-50"
>
  Escanear QR
</Link>

          {esAdministrador && (

            <Link
              to="/activos-fijos/registro/nuevo"
              className="rounded-lg bg-blue-800 px-5 py-3 font-medium text-white hover:bg-blue-900"
            >
              + Nuevo activo
            </Link>

          )}

        </div>

      </div>

      {/* TOTAL DE ACTIVOS */}

      <div className="max-w-xs rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <p className="text-sm text-slate-500">
          Total de activos registrados
        </p>

        <p className="mt-2 text-4xl font-bold text-blue-800">
          {cargando || error ? '—' : activos.length}
        </p>

      </div>

      {/* PANEL DE ETIQUETAS */}

      {esAdministrador && activosSeleccionados.length > 0 && (

        <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="font-semibold text-blue-900">
                {activosSeleccionados.length} activos seleccionados
              </p>

              <p className="mt-1 text-sm text-blue-700">
                Prepare las etiquetas QR para imprimirlas conjuntamente.
              </p>

            </div>

            <div className="flex flex-wrap gap-2">

              <button
                type="button"
                onClick={limpiarSeleccion}
                className="rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 hover:bg-blue-100"
              >
                Limpiar selección
              </button>

              <button
                type="button"
                onClick={() => setMostrarEtiquetas(actual => !actual)}
                className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
              >
                {mostrarEtiquetas
                  ? 'Ocultar etiquetas'
                  : 'Preparar impresión QR'}
              </button>

            </div>

          </div>

        </section>

      )}

      {/* COMPONENTE DE IMPRESION */}

      {esAdministrador &&
       mostrarEtiquetas &&
       activosSeleccionados.length > 0 && (

        <EtiquetasActivos
          activos={activosSeleccionados}
          onCerrar={() => setMostrarEtiquetas(false)}
        />

      )}

      {/* BUSCADOR Y TABLA */}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">

          <input
            type="search"
            aria-label="Buscar activo"
            placeholder="Buscar activo..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            className="w-full max-w-md rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
          />

          <div className="flex flex-wrap items-center gap-3">

            {esAdministrador && (

              <span className="text-sm text-slate-500">
                Seleccionados: {seleccionados.size}
              </span>

            )}

            <button
              type="button"
              onClick={actualizar}
              disabled={cargando}
              className="rounded-lg bg-blue-800 px-5 py-3 text-white hover:bg-blue-900 disabled:opacity-50"
            >
              {cargando ? 'Cargando...' : 'Actualizar'}
            </button>

          </div>

        </div>

        {/* MENSAJE DE CARGA */}

        {cargando && (

          <p className="p-8 text-center text-slate-500">
            Cargando activos fijos...
          </p>

        )}

        {/* ERROR */}

        {error && (

          <div
            role="alert"
            className="m-5 rounded-lg bg-red-100 p-4 text-red-700"
          >
            {error}
          </div>

        )}

        {/* TABLA */}

        {!cargando && !error && (

          <>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-100 text-slate-700">

                  <tr>

                    {esAdministrador && (

                      <th className="w-12 p-4 text-center">

                        <input
                          type="checkbox"
                          aria-label="Seleccionar todos los activos visibles"
                          checked={todosSeleccionados}
                          onChange={cambiarSeleccionTodos}
                          className="h-4 w-4 cursor-pointer accent-blue-800"
                        />

                      </th>

                    )}

                    <th className="p-4">
                      Código institucional
                    </th>

                    <th className="p-4">
                      Descripción
                    </th>

                    <th className="p-4">
                      Categoría
                    </th>

                    <th className="p-4">
                      Ubicación
                    </th>

                    <th className="p-4">
                      Estado
                    </th>

                    <th className="p-4">
                      Marca
                    </th>

                    <th className="p-4 text-center">
                      Acciones
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {activosFiltrados.map(activo => (

                    <tr
                      key={activo.codigoInstitucional}
                      className={`border-b border-slate-100 hover:bg-slate-50 ${
                        seleccionados.has(activo.codigoInstitucional)
                          ? 'bg-blue-50/60'
                          : ''
                      }`}
                    >

                      {/* SELECCION */}

                      {esAdministrador && (

                        <td className="p-4 text-center">

                          <input
                            type="checkbox"
                            aria-label={`Seleccionar ${activo.codigoInstitucional}`}
                            checked={seleccionados.has(
                              activo.codigoInstitucional
                            )}
                            onChange={() =>
                              cambiarSeleccion(
                                activo.codigoInstitucional
                              )
                            }
                            className="h-4 w-4 cursor-pointer accent-blue-800"
                          />

                        </td>

                      )}

                      {/* CODIGO */}

                      <td className="p-4 text-center">

  <Link
    to={`/activos-fijos/${encodeURIComponent(
      activo.codigoInstitucional
    )}/editar`}
    className="inline-block whitespace-nowrap
               rounded-md border border-blue-200
               bg-blue-50 px-3 py-2
               text-sm font-medium text-blue-800
               hover:bg-blue-100"
  >
    Editar
  </Link>

</td>

                      <td className="p-4">
                        {activo.descripcion}
                      </td>

                      <td className="p-4">
                        {activo.categoria}
                      </td>

                      <td className="p-4">
                        {activo.ubicacion}
                      </td>

                      <td className="p-4">

                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                          {activo.estado}
                        </span>

                      </td>

                      <td className="p-4">
                        {activo.marca || '—'}
                      </td>

                      {/* ACCIONES */}

                      <td className="p-4 text-center">

                        <Link
                          to={`/activos-fijos/${encodeURIComponent(
                            activo.codigoInstitucional
                          )}`}
                          className="inline-block whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800 hover:bg-blue-100"
                        >
                          Ver detalle
                        </Link>

                      </td>

                    </tr>

                  ))}

                  {/* TABLA VACIA */}

                  {activosFiltrados.length === 0 && (

                    <tr>

                      <td
                        colSpan={esAdministrador ? 8 : 7}
                        className="p-8 text-center text-slate-500"
                      >
                        No se encontraron activos fijos.
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            <div className="p-4 text-sm text-slate-500">

              Mostrando {activosFiltrados.length} de{' '}
              {activos.length} activos.

            </div>

          </>

        )}

      </div>

    </div>

  );

}
