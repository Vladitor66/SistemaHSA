import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivos } from './api/activoFijoApi';

import type { ActivoFijo } from './types/activoFijo';

export default function ActivosFijosPage() {

  const { sesion } = useAuth();
  const token = sesion?.accessToken;

  const [activos, setActivos] = useState<ActivoFijo[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);

  // ==========================================
  // CARGAR ACTIVOS FIJOS
  // ==========================================

  useEffect(() => {

    if (!token) return;

    const controlador = new AbortController();

    obtenerActivos(token, controlador.signal)
      .then((datos) => {

        if (controlador.signal.aborted) return;

        setActivos(datos);
        setError('');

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
    setRecarga((valor) => valor + 1);

  }

  // ==========================================
  // BUSCADOR DE ACTIVOS
  // ==========================================

  const textoBusqueda = busqueda.trim().toLowerCase();

  const activosFiltrados = activos.filter((activo) =>

    [
      activo.codigoInstitucional,
      activo.descripcion,
      activo.categoria,
      activo.ubicacion,
      activo.estado,
      activo.marca,
      activo.modelo,
    ].some((valor) =>
      (valor ?? '').toLowerCase().includes(textoBusqueda)
    )

  );

  return (

    <div className="space-y-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold text-slate-800">
            Activos Fijos
          </h1>

          <p className="mt-2 text-slate-500">
            Gestión del inventario institucional
          </p>

        </div>

        {/* BOTONES PRINCIPALES */}

        <div className="flex flex-wrap
                        items-center gap-3">

          {/* GESTION DE ASIGNACIONES */}

          <Link
            to="/activos-fijos/asignaciones"
            className="rounded-lg border border-blue-200
                       bg-white px-5 py-3
                       font-medium text-blue-800
                       hover:bg-blue-50"
          >

            Asignaciones

          </Link>

          {/* REGISTRAR NUEVO ACTIVO */}

          <Link
            to="/activos-fijos/registro/nuevo"
            className="rounded-lg bg-blue-800 px-5 py-3
                       font-medium text-white
                       hover:bg-blue-900"
          >

            + Nuevo activo

          </Link>

        </div>

      </div>

      {/* TOTAL DE ACTIVOS */}

      <div className="max-w-xs rounded-xl border
                      border-slate-200 bg-white p-6 shadow-sm">

        <p className="text-sm text-slate-500">
          Total de activos registrados
        </p>

        <p className="mt-2 text-4xl font-bold text-blue-800">
          {cargando || error ? '—' : activos.length}
        </p>

      </div>

      {/* BUSCADOR Y TABLA */}

      <div className="rounded-xl border border-slate-200
                      bg-white shadow-sm">

        <div className="flex flex-wrap items-center
                        justify-between gap-4 p-5">

          <input
            type="search"
            aria-label="Buscar activo"
            placeholder="Buscar activo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full max-w-md rounded-lg border
                       border-slate-300 px-4 py-3
                       outline-none focus:border-blue-600"
          />

          <button
            type="button"
            onClick={actualizar}
            disabled={cargando}
            className="rounded-lg bg-blue-800 px-5 py-3
                       text-white hover:bg-blue-900
                       disabled:opacity-50"
          >
            {cargando ? 'Cargando...' : 'Actualizar'}
          </button>

        </div>

        {/* MENSAJE DE CARGA */}

        {cargando && (

          <p className="p-8 text-center text-slate-500">
            Cargando activos fijos...
          </p>

        )}

        {/* MENSAJE DE ERROR */}

        {error && (

          <div
            role="alert"
            className="m-5 rounded-lg bg-red-100
                       p-4 text-red-700"
          >
            {error}
          </div>

        )}

        {/* TABLA DE ACTIVOS */}

        {!cargando && !error && (

          <>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-100
                                  text-slate-700">

                  <tr>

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

                  {activosFiltrados.map((activo) => (

                    <tr
                      key={activo.codigoInstitucional}
                      className="border-b border-slate-100
                                 hover:bg-slate-50"
                    >

                      {/* CODIGO INSTITUCIONAL */}

                      <td className="p-4">

                        <Link
                          to={`/activos-fijos/${encodeURIComponent(
                            activo.codigoInstitucional
                          )}`}
                          className="font-semibold text-blue-800
                                     hover:text-blue-600
                                     hover:underline"
                        >
                          {activo.codigoInstitucional}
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

                      {/* ESTADO DEL ACTIVO */}

                      <td className="p-4">

                        <span className="rounded-full
                                         bg-slate-100
                                         px-3 py-1
                                         text-xs font-medium
                                         text-slate-700">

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

                    </tr>

                  ))}

                  {/* TABLA VACIA */}

                  {activosFiltrados.length === 0 && (

                    <tr>

                      <td
                        colSpan={7}
                        className="p-8 text-center
                                   text-slate-500"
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