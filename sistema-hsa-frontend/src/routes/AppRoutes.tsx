
import {
  Routes,
  Route,
  Navigate,
  Outlet,
  Link,
} from 'react-router';

import { useAuth } from '../hooks/useAuth';

import LoginPage from '../pages/LoginPage';
import InicioPage from '../pages/InicioPage';

import RutaProtegida from './RutaProtegida';

import MainLayout from '../layouts/MainLayout';

// ==========================================
// ACTIVOS FIJOS
// ==========================================

import ActivosFijosPage from
  '../modules/activos-fijos/ActivosFijosPage';

import DetalleActivoPage from
  '../modules/activos-fijos/DetalleActivoPage';

import EscanerQrPage from
  '../modules/activos-fijos/EscanerQrPage';

import RegistrarActivoPage from
  '../modules/activos-fijos/RegistrarActivoPage';

import EditarActivoPage from
  '../modules/activos-fijos/EditarActivoPage';

import TrasladarActivoPage from
  '../modules/activos-fijos/TrasladarActivoPage';

import RegistrarBajaActivoPage from
  '../modules/activos-fijos/RegistrarBajaActivoPage';

// ==========================================
// MANTENIMIENTOS
// ==========================================

import IniciarMantenimientoPage from
  '../modules/activos-fijos/IniciarMantenimientoPage';

import FinalizarMantenimientoPage from
  '../modules/activos-fijos/FinalizarMantenimientoPage';

// ==========================================
// ASIGNACIONES Y DEVOLUCIONES
// ==========================================

import AsignacionesActivoPage from
  '../modules/activos-fijos/AsignacionesActivoPage';

import RegistrarAsignacionActivoPage from
  '../modules/activos-fijos/RegistrarAsignacionActivoPage';

import DetalleAsignacionActivoPage from
  '../modules/activos-fijos/DetalleAsignacionActivoPage';

import RegistrarDevolucionActivoPage from
  '../modules/activos-fijos/RegistrarDevolucionActivoPage';

// ==========================================
// RECURSOS HUMANOS
// ==========================================

import RecursosHumanosPage from
  '../modules/recursos-humanos/RecursosHumanosPage';

import RegistrarPersonalPage from
  '../modules/recursos-humanos/RegistrarPersonalPage';

import EditarPersonalPage from
  '../modules/recursos-humanos/EditarPersonalPage';

import UsuariosPage from
  '../modules/recursos-humanos/UsuariosPage';

// ==========================================
// LABORATORIO
// ==========================================

import LaboratorioPage from
  '../modules/laboratorio/LaboratorioPage';

// ==========================================
// RUTA DE LOGIN
// ==========================================

function RutaLogin() {

  const { sesion } = useAuth();

  if (sesion) {
    return <Navigate to="/inicio" replace />;
  }

  return <LoginPage />;
}

// ==========================================
// PROTECCION DE OPERACIONES ADMINISTRATIVAS
// ==========================================

function RutaAdministradorAsignaciones() {

  const { sesion } = useAuth();

  if (!sesion) {
    return <Navigate to="/login" replace />;
  }

  if (sesion.rol !== 'ADMINISTRADOR') {
    return (

      <div className="space-y-4">

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-5 text-sm text-red-700"
        >
          No tiene permisos para realizar
          esta operación.
        </div>

        <Link
          to="/activos-fijos/asignaciones"
          className="text-sm font-medium
                     text-slate-700 hover:underline"
        >
          ← Volver a las asignaciones
        </Link>

      </div>

    );
  }

  return <Outlet />;
}

// ==========================================
// PROTECCION DE BAJAS
// ==========================================

function RutaAdministradorBajas() {

  const { sesion } = useAuth();

  if (!sesion) {
    return <Navigate to="/login" replace />;
  }

  if (sesion.rol !== 'ADMINISTRADOR') {
    return (

      <div className="mx-auto max-w-2xl space-y-4">

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-5 text-sm text-red-700"
        >
          No tiene permisos para retirar activos
          del inventario.
        </div>

        <Link
          to="/activos-fijos"
          className="text-sm font-medium
                     text-slate-700 hover:underline"
        >
          ← Volver al inventario
        </Link>

      </div>

    );
  }

  return <Outlet />;
}

// ==========================================
// PROTECCION DE ADMINISTRACION DE PERSONAL
// ==========================================

function RutaAdministradorPersonal() {

  const { sesion } = useAuth();

  if (!sesion) {
    return <Navigate to="/login" replace />;
  }

  if (sesion.rol !== 'ADMINISTRADOR') {
    return (

      <div className="mx-auto max-w-2xl space-y-4">

        <div
          role="alert"
          className="rounded-lg border border-red-200
                     bg-red-50 p-5 text-sm text-red-700"
        >
          No tiene permisos para administrar
          el personal institucional.
        </div>

        <Link
          to="/recursos-humanos"
          className="text-sm font-medium
                     text-blue-800 hover:underline"
        >
          ← Volver a Recursos Humanos
        </Link>

      </div>

    );
  }

  return <Outlet />;
}

// ==========================================
// RUTAS DEL SISTEMA
// ==========================================

export default function AppRoutes() {

  return (

    <Routes>

      {/* ================================== */}
      {/* RUTA PUBLICA */}
      {/* ================================== */}

      <Route
        path="/login"
        element={<RutaLogin />}
      />

      {/* ================================== */}
      {/* RUTAS PROTEGIDAS */}
      {/* ================================== */}

      <Route element={<RutaProtegida />}>

        <Route element={<MainLayout />}>

          {/* ================================== */}
          {/* INICIO */}
          {/* ================================== */}

          <Route
            path="/inicio"
            element={<InicioPage />}
          />

          {/* ================================== */}
          {/* INVENTARIO DE ACTIVOS FIJOS */}
          {/* ================================== */}

          <Route
            path="/activos-fijos"
            element={<ActivosFijosPage />}
          />

          {/* ================================== */}
          {/* ESCANER QR DE ACTIVOS */}
          {/* DISPONIBLE PARA TODOS LOS ROLES */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/escaner-qr"
            element={<EscanerQrPage />}
          />

          {/* ================================== */}
          {/* REGISTRAR ACTIVO */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/registro/nuevo"
            element={<RegistrarActivoPage />}
          />

          {/* ================================== */}
          {/* EDITAR ACTIVO */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/:codigoInstitucional/editar"
            element={<EditarActivoPage />}
          />

          {/* ================================== */}
          {/* TRASLADAR ACTIVO */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/:codigoInstitucional/traslado"
            element={<TrasladarActivoPage />}
          />

          {/* ================================== */}
          {/* MANTENIMIENTOS */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/:codigoInstitucional/mantenimiento/iniciar"
            element={<IniciarMantenimientoPage />}
          />

          <Route
            path="/activos-fijos/:codigoInstitucional/mantenimiento/finalizar"
            element={<FinalizarMantenimientoPage />}
          />

          {/* ================================== */}
          {/* ASIGNACIONES */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/asignaciones"
            element={<AsignacionesActivoPage />}
          />

          <Route
            path="/activos-fijos/asignaciones/:idAsignacion"
            element={<DetalleAsignacionActivoPage />}
          />

          {/* ================================== */}
          {/* OPERACIONES ADMINISTRATIVAS */}
          {/* ================================== */}

          <Route
            element={<RutaAdministradorAsignaciones />}
          >

            <Route
              path="/activos-fijos/asignaciones/nueva"
              element={<RegistrarAsignacionActivoPage />}
            />

            <Route
              path="/activos-fijos/asignaciones/:idAsignacion/detalles/:idDetalleAsignacion/devolucion"
              element={<RegistrarDevolucionActivoPage />}
            />

          </Route>

          {/* ================================== */}
          {/* DAR DE BAJA */}
          {/* ================================== */}

          <Route
            element={<RutaAdministradorBajas />}
          >

            <Route
              path="/activos-fijos/:codigoInstitucional/baja"
              element={<RegistrarBajaActivoPage />}
            />

          </Route>

          {/* ================================== */}
          {/* DETALLE DEL ACTIVO */}
          {/* IMPORTANTE: DESPUES DE LAS RUTAS
              ESPECIFICAS DE ACTIVOS */}
          {/* ================================== */}

          <Route
            path="/activos-fijos/:codigoInstitucional"
            element={<DetalleActivoPage />}
          />

          {/* ================================== */}
          {/* RECURSOS HUMANOS */}
          {/* ================================== */}

          <Route
            path="/recursos-humanos"
            element={<RecursosHumanosPage />}
          />

          {/* ================================== */}
          {/* OPERACIONES ADMINISTRATIVAS DE RRHH */}
          {/* ================================== */}

          <Route
            element={<RutaAdministradorPersonal />}
          >

            {/* REGISTRAR TRABAJADOR */}

            <Route
              path="/recursos-humanos/personal/nuevo"
              element={<RegistrarPersonalPage />}
            />

            {/* EDITAR TRABAJADOR */}

            <Route
              path="/recursos-humanos/personal/:idPersonal/editar"
              element={<EditarPersonalPage />}
            />

            {/* ADMINISTRACION DE USUARIOS */}

            <Route
              path="/recursos-humanos/usuarios"
              element={<UsuariosPage />}
            />

          </Route>

          {/* ================================== */}
          {/* LABORATORIO */}
          {/* ================================== */}

          <Route
            path="/laboratorio"
            element={<LaboratorioPage />}
          />

        </Route>

      </Route>

      {/* ================================== */}
      {/* RUTA PRINCIPAL */}
      {/* ================================== */}

      <Route
        path="/"
        element={<Navigate to="/inicio" replace />}
      />

      {/* ================================== */}
      {/* RUTAS INEXISTENTES */}
      {/* ================================== */}

      <Route
        path="*"
        element={<Navigate to="/inicio" replace />}
      />

    </Routes>

  );
}
