
import { NavLink, Outlet } from 'react-router';

import { useAuth } from '../hooks/useAuth';

export default function MainLayout() {

  const { sesion, cerrarSesion } = useAuth();

  const opcionesMenu = [
    {
      nombre: 'Inicio',
      ruta: '/inicio',
    },
    {
      nombre: 'Activos Fijos',
      ruta: '/activos-fijos',
    },
    {
      nombre: 'Recursos Humanos',
      ruta: '/recursos-humanos',
    },
    ...(sesion?.rol === 'ADMINISTRADOR'
      ? [
          {
            nombre: 'Administración de usuarios',
            ruta: '/recursos-humanos/usuarios',
          },
        ]
      : []),
    {
      nombre: 'Laboratorio',
      ruta: '/laboratorio',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 md:flex">

      {/* ====================================== */}
      {/* MENU LATERAL */}
      {/* ====================================== */}

      <aside className="flex w-full flex-col bg-[#123052] text-white md:min-h-screen md:w-64 md:shrink-0">

        {/* IDENTIDAD INSTITUCIONAL */}

        <div className="border-b border-white/15 p-6">

          <h1 className="text-3xl font-bold">
            HSA
          </h1>

          <p className="mt-1 text-sm text-slate-300">
            Hospital San Antonio
          </p>

        </div>

        {/* OPCIONES DEL MENU */}

        <nav
          aria-label="Menú principal"
          className="flex-1 space-y-2 p-4"
        >

          {opcionesMenu.map((opcion) => (

            <NavLink
              key={opcion.ruta}
              to={opcion.ruta}
              end={opcion.ruta === '/recursos-humanos'}
              className={({ isActive }) =>
                `block rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`
              }
            >

              {opcion.nombre}

            </NavLink>

          ))}

        </nav>

        {/* INFORMACION DE SESION */}

        <div className="border-t border-white/15 p-4">

          <div className="mb-4 flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-900">

              {sesion?.nombreUsuario
                ?.charAt(0)
                .toUpperCase() ?? 'U'}

            </div>

            <div className="min-w-0">

              <p className="truncate text-sm font-semibold">
                {sesion?.nombreUsuario}
              </p>

              <p className="text-xs text-slate-300">
                {sesion?.rol}
              </p>

            </div>

          </div>

          {/* CERRAR SESION */}

          <button
            type="button"
            onClick={cerrarSesion}
            className="w-full rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700"
          >
            Cerrar sesión
          </button>

        </div>

      </aside>

      {/* ====================================== */}
      {/* CONTENIDO PRINCIPAL */}
      {/* ====================================== */}

      <div className="min-w-0 flex-1">

        {/* ENCABEZADO */}

        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 shadow-sm">

          <div>

            <h2 className="font-semibold text-slate-800">
              Sistema de Gestión Hospitalaria
            </h2>

            <p className="text-sm text-slate-500">
              Hospital San Antonio
            </p>

          </div>

          {/* USUARIO AUTENTICADO */}

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-900">

              {sesion?.nombreUsuario
                ?.charAt(0)
                .toUpperCase() ?? 'U'}

            </div>

            <div>

              <p className="font-medium text-slate-800">
                {sesion?.nombreUsuario}
              </p>

              <p className="text-xs text-slate-500">
                {sesion?.rol}
              </p>

            </div>

          </div>

        </header>

        {/* PAGINAS DE LOS MODULOS */}

        <main className="p-4 md:p-8">

          <Outlet />

        </main>

      </div>

    </div>
  );
}
