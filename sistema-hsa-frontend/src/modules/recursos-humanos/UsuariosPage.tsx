
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { Link } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerUsuarios,
  obtenerPersonalDisponible,
  crearUsuario,
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  restablecerClaveUsuario,
} from './api/usuariosApi';

import type {
  UsuarioResumen,
  PersonalDisponibleUsuario,
  RolUsuario,
} from './types/usuario';

export default function UsuariosPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken ?? '';

  const [usuarios, setUsuarios] =
    useState<UsuarioResumen[]>([]);

  const [personalDisponible, setPersonalDisponible] =
    useState<PersonalDisponibleUsuario[]>([]);

  const [busqueda, setBusqueda] = useState('');

  const [filtroEstado, setFiltroEstado] =
    useState('TODOS');

  const [cargando, setCargando] = useState(true);

  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState('');

  const [mensaje, setMensaje] = useState('');

  const [mostrarFormulario, setMostrarFormulario] =
    useState(false);

  const [idPersonal, setIdPersonal] = useState('');

  const [nombreUsuario, setNombreUsuario] = useState('');

  const [clave, setClave] = useState('');

  const [rol, setRol] = useState<RolUsuario>('TRABAJADOR');

  const [idOperacion, setIdOperacion] =
    useState<number | null>(null);

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  // ==========================================
  // CARGAR INFORMACION
  // ==========================================

  const cargarDatos = useCallback(async () => {

    if (!token || !esAdministrador) {
      setCargando(false);
      return;
    }

    setCargando(true);
    setError('');

    try {

      const [datosUsuarios, datosPersonal] =
        await Promise.all([
          obtenerUsuarios(token),
          obtenerPersonalDisponible(token),
        ]);

      setUsuarios(datosUsuarios);
      setPersonalDisponible(datosPersonal);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la administración de usuarios.'
      );

    } finally {
      setCargando(false);
    }

  }, [token, esAdministrador]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  // ==========================================
  // INDICADORES
  // ==========================================

  const totalUsuarios = usuarios.length;

  const usuariosActivos = usuarios.filter(
    u => u.activo
  ).length;

  const usuariosInactivos = usuarios.filter(
    u => !u.activo
  ).length;

  const totalAdministradores = usuarios.filter(
    u => u.activo && u.rol === 'ADMINISTRADOR'
  ).length;

  // ==========================================
  // BUSQUEDA Y FILTROS
  // ==========================================

  const usuariosFiltrados = useMemo(() => {

    const termino = busqueda.trim().toLowerCase();

    return usuarios.filter(usuario => {

      const texto = [
        usuario.nombreUsuario,
        usuario.ci,
        usuario.nombres,
        usuario.apellidos,
        usuario.cargo ?? '',
        usuario.rol,
      ].join(' ').toLowerCase();

      const coincideBusqueda =
        texto.includes(termino);

      const coincideEstado =
        filtroEstado === 'TODOS' ||
        (filtroEstado === 'ACTIVOS' && usuario.activo) ||
        (filtroEstado === 'INACTIVOS' && !usuario.activo);

      return coincideBusqueda && coincideEstado;

    });

  }, [usuarios, busqueda, filtroEstado]);

  // ==========================================
  // LIMPIAR FORMULARIO
  // ==========================================

  function limpiarFormulario() {

    setIdPersonal('');
    setNombreUsuario('');
    setClave('');
    setRol('TRABAJADOR');
    setError('');
    setMostrarFormulario(false);

  }

  // ==========================================
  // CREAR CUENTA
  // ==========================================

  async function registrarUsuario(
    evento: React.FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (!token || !esAdministrador) return;

    if (!idPersonal) {
      setError('Debe seleccionar un trabajador.');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    try {

      await crearUsuario(
        {
          idPersonal: Number(idPersonal),
          nombreUsuario: nombreUsuario.trim(),
          clave,
          rol,
        },
        token
      );

      limpiarFormulario();

      setMensaje(
        'La cuenta de usuario fue creada correctamente.'
      );

      await cargarDatos();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo crear la cuenta.'
      );

    } finally {
      setGuardando(false);
    }
  }

  // ==========================================
  // ACTIVAR / DESACTIVAR
  // ==========================================

  async function cambiarEstado(usuario: UsuarioResumen) {

    if (!token || !esAdministrador) return;

    const nuevoEstado = !usuario.activo;

    const accion = nuevoEstado
      ? 'activar'
      : 'desactivar';

    const confirmado = window.confirm(
      `¿Está seguro de ${accion} la cuenta "${usuario.nombreUsuario}"?`
    );

    if (!confirmado) return;

    setIdOperacion(usuario.idUsuario);
    setError('');
    setMensaje('');

    try {

      await cambiarEstadoUsuario(
        usuario.idUsuario,
        nuevoEstado,
        token
      );

      setMensaje(
        nuevoEstado
          ? 'La cuenta fue activada correctamente.'
          : 'La cuenta fue desactivada correctamente.'
      );

      await cargarDatos();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cambiar el estado de la cuenta.'
      );

    } finally {
      setIdOperacion(null);
    }
  }

  // ==========================================
  // CAMBIAR ROL
  // ==========================================

  async function cambiarRol(usuario: UsuarioResumen) {

    if (!token || !esAdministrador) return;

    const nuevoRol: RolUsuario =
      usuario.rol === 'ADMINISTRADOR'
        ? 'TRABAJADOR'
        : 'ADMINISTRADOR';

    const confirmado = window.confirm(
      `¿Desea cambiar el rol de "${usuario.nombreUsuario}" a ${nuevoRol}?`
    );

    if (!confirmado) return;

    setIdOperacion(usuario.idUsuario);
    setError('');
    setMensaje('');

    try {

      await cambiarRolUsuario(
        usuario.idUsuario,
        nuevoRol,
        token
      );

      setMensaje(
        'El rol del usuario fue actualizado correctamente.'
      );

      await cargarDatos();

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cambiar el rol.'
      );

    } finally {
      setIdOperacion(null);
    }
  }

  // ==========================================
  // RESTABLECER CONTRASEÑA
  // ==========================================

  async function restablecerClave(usuario: UsuarioResumen) {

    if (!token || !esAdministrador) return;

    const nuevaClave = window.prompt(
      `Ingrese la nueva contraseña para ${usuario.nombreUsuario}.\nDebe tener mínimo 12 caracteres, mayúsculas, minúsculas y números.`
    );

    if (nuevaClave === null) return;

    if (nuevaClave.length < 12 || nuevaClave.length > 128) {
      setError(
        'La contraseña debe tener entre 12 y 128 caracteres.'
      );
      return;
    }

    setIdOperacion(usuario.idUsuario);
    setError('');
    setMensaje('');

    try {

      await restablecerClaveUsuario(
        usuario.idUsuario,
        nuevaClave,
        token
      );

      setMensaje(
        'La contraseña fue restablecida correctamente.'
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo restablecer la contraseña.'
      );

    } finally {
      setIdOperacion(null);
    }
  }

  // ==========================================
  // CONTROL DE ACCESO
  // ==========================================

  if (!esAdministrador) {

    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6">

        <h1 className="text-xl font-bold text-red-800">
          Acceso restringido
        </h1>

        <p className="mt-2 text-sm text-red-700">
          No tiene permisos para administrar las cuentas
          del sistema.
        </p>

        <Link
          to="/recursos-humanos"
          className="mt-4 inline-block text-sm font-semibold text-blue-800 hover:underline"
        >
          Volver a Recursos Humanos
        </Link>

      </div>
    );
  }

  // ==========================================
  // PRESENTACION
  // ==========================================

  return (

    <div className="mx-auto max-w-7xl space-y-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <Link
            to="/recursos-humanos"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            ← Volver a Recursos Humanos
          </Link>

          <h1 className="mt-3 text-3xl font-bold text-slate-800">
            Administración de usuarios
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Gestión de cuentas, roles y accesos al sistema.
          </p>

        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setMensaje('');
            setMostrarFormulario(true);
          }}
          className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
        >
          + Crear cuenta
        </button>

      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Usuarios registrados
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-800">
            {totalUsuarios}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Cuentas activas
          </p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {usuariosActivos}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Cuentas inactivas
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {usuariosInactivos}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Administradores activos
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-700">
            {totalAdministradores}
          </p>
        </div>

      </div>

      {/* MENSAJES */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {mensaje && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {mensaje}
        </div>
      )}

      {/* FORMULARIO DE CREACION */}

      {mostrarFormulario && (

        <section className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm">

          <div className="mb-5">

            <h2 className="text-xl font-bold text-slate-800">
              Crear cuenta de acceso
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Seleccione un trabajador activo que todavía no tenga cuenta.
            </p>

          </div>

          <form
            onSubmit={registrarUsuario}
            className="space-y-5"
          >

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              {/* TRABAJADOR */}

              <div className="md:col-span-2">

                <label
                  htmlFor="personalUsuario"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Trabajador *
                </label>

                <select
                  id="personalUsuario"
                  value={idPersonal}
                  onChange={e => setIdPersonal(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >

                  <option value="">
                    Seleccionar trabajador
                  </option>

                  {personalDisponible.map(persona => (

                    <option
                      key={persona.idPersonal}
                      value={persona.idPersonal}
                    >
                      {persona.ci} — {persona.nombres} {persona.apellidos}
                      {' — '}
                      {persona.cargo || 'Sin cargo'}
                    </option>

                  ))}

                </select>

                {personalDisponible.length === 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    No hay trabajadores activos sin cuenta disponible.
                  </p>
                )}

              </div>

              {/* NOMBRE DE USUARIO */}

              <div>

                <label
                  htmlFor="nombreUsuario"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Nombre de usuario *
                </label>

                <input
                  id="nombreUsuario"
                  type="text"
                  value={nombreUsuario}
                  onChange={e => setNombreUsuario(e.target.value)}
                  minLength={3}
                  maxLength={100}
                  required
                  autoComplete="off"
                  placeholder="Ej. jperez"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />

              </div>

              {/* CONTRASEÑA */}

              <div>

                <label
                  htmlFor="claveUsuario"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Contraseña inicial *
                </label>

                <input
                  id="claveUsuario"
                  type="password"
                  value={clave}
                  onChange={e => setClave(e.target.value)}
                  minLength={12}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                  placeholder="Mínimo 12 caracteres"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Utilice mayúsculas, minúsculas y números.
                </p>

              </div>

              {/* ROL */}

              <div>

                <label
                  htmlFor="rolUsuario"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Rol del usuario *
                </label>

                <select
                  id="rolUsuario"
                  value={rol}
                  onChange={e => setRol(e.target.value as RolUsuario)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm"
                >
                  <option value="TRABAJADOR">
                    TRABAJADOR
                  </option>

                  <option value="ADMINISTRADOR">
                    ADMINISTRADOR
                  </option>

                </select>

              </div>

            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">

              <button
                type="button"
                onClick={limpiarFormulario}
                disabled={guardando}
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  guardando ||
                  personalDisponible.length === 0
                }
                className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {guardando
                  ? 'Registrando...'
                  : 'Crear cuenta'}
              </button>

            </div>

          </form>

        </section>

      )}

      {/* LISTADO DE USUARIOS */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* FILTROS */}

        <div className="flex flex-wrap items-end gap-4 p-5">

          <div className="min-w-[220px] flex-1">

            <label
              htmlFor="buscarUsuario"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Buscar usuario
            </label>

            <input
              id="buscarUsuario"
              type="search"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Usuario, CI, nombre, apellido o cargo..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <div className="w-full sm:w-48">

            <label
              htmlFor="filtroUsuario"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Estado de cuenta
            </label>

            <select
              id="filtroUsuario"
              value={filtroEstado}
              onChange={e => setFiltroEstado(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm"
            >
              <option value="TODOS">Todos</option>
              <option value="ACTIVOS">Activos</option>
              <option value="INACTIVOS">Inactivos</option>
            </select>

          </div>

          <button
            type="button"
            onClick={() => void cargarDatos()}
            disabled={cargando}
            className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Actualizar
          </button>

        </div>

        {/* CONTENIDO */}

        {cargando ? (

          <div className="p-12 text-center text-slate-500">
            Cargando cuentas de usuario...
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-100 text-slate-700">

                <tr>
                  <th className="px-5 py-4">Usuario</th>
                  <th className="px-5 py-4">Trabajador</th>
                  <th className="px-5 py-4">Cargo</th>
                  <th className="px-5 py-4">Rol</th>
                  <th className="px-5 py-4">Estado</th>
                  <th className="px-5 py-4">Acciones</th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {usuariosFiltrados.map(usuario => {

                  const ocupado =
                    idOperacion === usuario.idUsuario;

                  return (

                    <tr
                      key={usuario.idUsuario}
                      className="hover:bg-slate-50"
                    >

                      <td className="px-5 py-4">

                        <p className="font-semibold text-slate-800">
                          {usuario.nombreUsuario}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          ID: {usuario.idUsuario}
                        </p>

                      </td>

                      <td className="px-5 py-4">

                        <p className="font-medium text-slate-800">
                          {usuario.nombres} {usuario.apellidos}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          CI: {usuario.ci}
                        </p>

                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {usuario.cargo || 'Sin cargo'}
                      </td>

                      <td className="px-5 py-4">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          usuario.rol === 'ADMINISTRADOR'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {usuario.rol}
                        </span>

                      </td>

                      <td className="px-5 py-4">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          usuario.activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {usuario.activo
                            ? 'ACTIVA'
                            : 'INACTIVA'}
                        </span>

                      </td>

                      <td className="px-5 py-4">

                        <div className="flex min-w-[190px] flex-col items-start gap-2">

                          <button
                            type="button"
                            onClick={() => void cambiarRol(usuario)}
                            disabled={ocupado}
                            className="text-left text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                          >
                            Cambiar a {
                              usuario.rol === 'ADMINISTRADOR'
                                ? 'TRABAJADOR'
                                : 'ADMINISTRADOR'
                            }
                          </button>

                          <button
                            type="button"
                            onClick={() => void restablecerClave(usuario)}
                            disabled={ocupado}
                            className="text-left text-xs font-semibold text-indigo-700 hover:underline disabled:opacity-50"
                          >
                            Restablecer contraseña
                          </button>

                          <button
                            type="button"
                            onClick={() => void cambiarEstado(usuario)}
                            disabled={ocupado}
                            className={`text-left text-xs font-semibold hover:underline disabled:opacity-50 ${
                              usuario.activo
                                ? 'text-red-700'
                                : 'text-green-700'
                            }`}
                          >
                            {ocupado
                              ? 'Procesando...'
                              : usuario.activo
                                ? 'Desactivar cuenta'
                                : 'Activar cuenta'}
                          </button>

                        </div>

                      </td>

                    </tr>

                  );

                })}

                {usuariosFiltrados.length === 0 && (

                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-500"
                    >
                      No se encontraron cuentas de usuario.
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
          Mostrando {usuariosFiltrados.length} de {usuarios.length} cuentas.
          {' '}
          {personalDisponible.length} trabajadores sin cuenta.
        </div>

      </section>

    </div>
  );
}
