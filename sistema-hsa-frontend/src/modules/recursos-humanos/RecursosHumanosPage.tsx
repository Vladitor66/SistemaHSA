
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { Link } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerPersonal,
  cambiarEstadoPersonal,
} from './api/personalApi';

import type { PersonalResumen } from './types/personal';

export default function RecursosHumanosPage() {

  const { sesion } = useAuth();

  const [personal, setPersonal] =
    useState<PersonalResumen[]>([]);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [actualizando, setActualizando] =
    useState<number | null>(null);

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  // ==========================================
  // CARGAR PERSONAL
  // ==========================================

  const cargarPersonal = useCallback(async () => {

    if (!sesion?.accessToken) {
      setCargando(false);
      return;
    }

    setCargando(true);
    setError('');

    try {

      const datos = await obtenerPersonal(
        sesion.accessToken
      );

      setPersonal(datos);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el personal.'
      );

    } finally {
      setCargando(false);
    }

  }, [sesion?.accessToken]);

  useEffect(() => {
    void cargarPersonal();
  }, [cargarPersonal]);

  // ==========================================
  // INDICADORES
  // ==========================================

  const activos = personal.filter(
    p => (p.estado ?? '').toUpperCase() === 'ACTIVO'
  ).length;

  const inactivos = personal.filter(
    p => (p.estado ?? '').toUpperCase() === 'INACTIVO'
  ).length;

  const conCuenta = personal.filter(
    p => p.tieneCuentaUsuario
  ).length;

  // ==========================================
  // BUSQUEDA Y FILTROS
  // ==========================================

  const personalFiltrado = useMemo(() => {

    const termino = busqueda.trim().toLowerCase();

    return personal.filter(persona => {

      const texto = [
        persona.ci,
        persona.nombres,
        persona.apellidos,
        persona.cargo ?? '',
        persona.especialidad ?? '',
        persona.nombreServicio ?? '',
      ].join(' ').toLowerCase();

      const coincideTexto =
        texto.includes(termino);

      const estado =
        (persona.estado ?? '').toUpperCase();

      const coincideEstado =
        filtroEstado === 'TODOS' ||
        estado === filtroEstado;

      return coincideTexto && coincideEstado;

    });

  }, [personal, busqueda, filtroEstado]);

  // ==========================================
  // CAMBIAR ESTADO
  // ==========================================

  async function cambiarEstado(persona: PersonalResumen) {

    if (!sesion?.accessToken || !esAdministrador) {
      return;
    }

    const estadoActual =
      (persona.estado ?? '').toUpperCase();

    const nuevoEstado =
      estadoActual === 'ACTIVO'
        ? 'INACTIVO'
        : 'ACTIVO';

    const accion =
      nuevoEstado === 'ACTIVO'
        ? 'activar'
        : 'desactivar';

    const confirmado = window.confirm(
      `¿Desea ${accion} a ${persona.nombres} ${persona.apellidos}?`
    );

    if (!confirmado) return;

    setActualizando(persona.idPersonal);
    setError('');

    try {

      await cambiarEstadoPersonal(
        persona.idPersonal,
        nuevoEstado,
        sesion.accessToken
      );

      await cargarPersonal();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cambiar el estado.'
      );

    } finally {
      setActualizando(null);
    }
  }

  // ==========================================
  // PRESENTACION
  // ==========================================

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Recursos Humanos
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Administración del personal institucional.
          </p>
        </div>

        {esAdministrador && (
          <Link
            to="/recursos-humanos/personal/nuevo"
            className="rounded-lg bg-blue-700 px-5 py-3
                       text-sm font-semibold text-white
                       hover:bg-blue-800"
          >
            + Registrar trabajador
          </Link>
        )}

      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Total de trabajadores
          </p>

          <p className="mt-2 text-3xl font-bold text-blue-800">
            {personal.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Trabajadores activos
          </p>

          <p className="mt-2 text-3xl font-bold text-green-700">
            {activos}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Trabajadores inactivos
          </p>

          <p className="mt-2 text-3xl font-bold text-red-600">
            {inactivos}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Con cuenta de acceso
          </p>

          <p className="mt-2 text-3xl font-bold text-indigo-700">
            {conCuenta}
          </p>
        </div>

      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* LISTADO */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-end gap-4 p-5">

          <div className="min-w-[220px] flex-1">

            <label className="mb-2 block text-sm font-medium text-slate-700">
              Buscar trabajador
            </label>

            <input
              type="search"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="CI, nombre, apellido, cargo o servicio..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <div className="w-full sm:w-48">

            <label className="mb-2 block text-sm font-medium text-slate-700">
              Estado
            </label>

            <select
              value={filtroEstado}
              onChange={e => setFiltroEstado(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm"
            >
              <option value="TODOS">Todos</option>
              <option value="ACTIVO">Activos</option>
              <option value="INACTIVO">Inactivos</option>
            </select>

          </div>

          <button
            type="button"
            onClick={() => void cargarPersonal()}
            disabled={cargando}
            className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Actualizar
          </button>

        </div>

        {cargando ? (

          <div className="p-12 text-center text-slate-500">
            Cargando trabajadores...
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-5 py-4">CI</th>
                  <th className="px-5 py-4">Trabajador</th>
                  <th className="px-5 py-4">Cargo</th>
                  <th className="px-5 py-4">Servicio</th>
                  <th className="px-5 py-4">Estado</th>
                  <th className="px-5 py-4">Cuenta</th>
                  <th className="px-5 py-4">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {personalFiltrado.map(persona => {

                  const activo =
                    (persona.estado ?? '').toUpperCase() === 'ACTIVO';

                  return (
                    <tr
                      key={persona.idPersonal}
                      className="hover:bg-slate-50"
                    >

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {persona.ci}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {persona.nombres} {persona.apellidos}
                        </p>

                        {persona.especialidad && (
                          <p className="mt-1 text-xs text-slate-500">
                            {persona.especialidad}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {persona.cargo || 'Sin cargo'}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {persona.nombreServicio || 'Sin servicio'}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {persona.estado || 'Sin estado'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {persona.tieneCuentaUsuario ? (
                          <span className="text-green-700">
                            Con cuenta
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Sin cuenta
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          {esAdministrador && (
                            <>
                              <Link
                                to={`/recursos-humanos/personal/${persona.idPersonal}/editar`}
                                className="font-medium text-blue-700 hover:underline"
                              >
                                Editar
                              </Link>

                              <button
                                type="button"
                                onClick={() => void cambiarEstado(persona)}
                                disabled={actualizando === persona.idPersonal}
                                className="font-medium text-red-700 hover:underline disabled:opacity-50"
                              >
                                {actualizando === persona.idPersonal
                                  ? 'Guardando...'
                                  : activo
                                    ? 'Desactivar'
                                    : 'Activar'}
                              </button>
                            </>
                          )}

                        </div>

                      </td>

                    </tr>
                  );
                })}

                {personalFiltrado.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-slate-500"
                    >
                      No se encontraron trabajadores.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>
        )}

        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
          Mostrando {personalFiltrado.length} de {personal.length} trabajadores.
        </div>

      </section>

    </div>
  );
}
