import type {

  AsignacionActivo,
  DetalleAsignacionActivo,
  CrearAsignacionActivoDto,
  ActualizarAsignacionActivoDto,
  RegistrarDevolucionActivoDto,

} from '../types/asignacionActivo';

// ==========================================
// DIRECCION DEL BACKEND
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

// ==========================================
// VALIDAR CONFIGURACION
// ==========================================

function validarConfiguracion() {

  if (!API_URL) {

    throw new Error(
      'La dirección del backend no está configurada.'
    );

  }

}

// ==========================================
// TIPOS DE SOLICITUD
// ==========================================

type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH';

interface OpcionesSolicitud {

  metodo?: MetodoHttp;

  datos?: unknown;

  signal?: AbortSignal;

}

// ==========================================
// FUNCION COMPARTIDA PARA SOLICITUDES
// ==========================================

async function solicitar(

  ruta: string,

  token: string,

  operacion: string,

  opciones: OpcionesSolicitud = {}

): Promise<Response> {

  validarConfiguracion();

  const {
    metodo = 'GET',
    datos,
    signal,
  } = opciones;

  const headers: Record<string, string> = {

    Accept: 'application/json',

    Authorization: `Bearer ${token}`,

  };

  if (datos !== undefined) {

    headers['Content-Type'] = 'application/json';

  }

  const configuracion: RequestInit = {

    method: metodo,

    headers,

    ...(signal ? { signal } : {}),

    ...(datos !== undefined
      ? { body: JSON.stringify(datos) }
      : {}),

  };

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}${ruta}`,
      configuracion
    );

  } catch (err: unknown) {

    if (signal?.aborted) {

      throw err;

    }

    throw new Error(

      metodo === 'GET'
        ? 'No se pudo establecer conexión con el servidor.'
        : 'No se recibió respuesta del servidor. Consulte la asignación antes de volver a intentarlo.'

    );

  }

  // SESION NO VALIDA

  if (respuesta.status === 401) {

    throw new Error(
      'Sesión no válida. Vuelva a iniciar sesión.'
    );

  }

  // PERMISOS INSUFICIENTES

  if (respuesta.status === 403) {

    throw new Error(
      `No tiene permisos para ${operacion}.`
    );

  }

  // RECURSO NO ENCONTRADO

  if (respuesta.status === 404) {

    throw new Error(
      'No se encontró la asignación o el recurso solicitado.'
    );

  }

  // SOLICITUD INCORRECTA

  if (respuesta.status === 400) {

    throw new Error(
      `El backend rechazó la solicitud para ${operacion}. Verifique los datos ingresados.`
    );

  }

  // CONFLICTO

  if (respuesta.status === 409) {

    throw new Error(
      'El estado actual del recurso no permite realizar la operación solicitada.'
    );

  }

  // ERROR GENERAL

  if (!respuesta.ok) {

    throw new Error(
      `No se pudo ${operacion}. Consulte la asignación antes de reintentar.`
    );

  }

  return respuesta;

}

// ==========================================
// INTERPRETAR RESPUESTA DE OBJETO
// ==========================================

async function leerObjeto<T>(
  respuesta: Response
): Promise<T> {

  let datos: unknown;

  try {

    datos = await respuesta.json();

  } catch {

    throw new Error(
      'No se pudo interpretar la respuesta del servidor.'
    );

  }

  if (
    datos === null ||
    typeof datos !== 'object' ||
    Array.isArray(datos)
  ) {

    throw new Error(
      'El servidor devolvió un formato inesperado.'
    );

  }

  return datos as T;

}

// ==========================================
// INTERPRETAR RESPUESTA DE LISTADO
// ==========================================

async function leerLista<T>(
  respuesta: Response
): Promise<T[]> {

  let datos: unknown;

  try {

    datos = await respuesta.json();

  } catch {

    throw new Error(
      'No se pudo interpretar la respuesta del servidor.'
    );

  }

  if (!Array.isArray(datos)) {

    throw new Error(
      'El servidor devolvió un formato inesperado.'
    );

  }

  return datos as T[];

}

// ==========================================
// OBTENER TODAS LAS ASIGNACIONES
// ==========================================

export async function obtenerAsignaciones(

  token: string,

  signal?: AbortSignal

): Promise<AsignacionActivo[]> {

  const respuesta = await solicitar(

    '/api/AsignacionActivo',

    token,

    'consultar las asignaciones',

    signal ? { signal } : {}

  );

  return leerLista<AsignacionActivo>(respuesta);

}

// ==========================================
// OBTENER ASIGNACION POR ID
// ==========================================

export async function obtenerAsignacionPorId(

  idAsignacion: number,

  token: string,

  signal?: AbortSignal

): Promise<AsignacionActivo> {

  const respuesta = await solicitar(

    `/api/AsignacionActivo/${idAsignacion}`,

    token,

    'consultar la asignación',

    signal ? { signal } : {}

  );

  return leerObjeto<AsignacionActivo>(respuesta);

}

// ==========================================
// OBTENER ASIGNACION POR NUMERO
// ==========================================

export async function obtenerAsignacionPorNumero(

  numeroAsignacion: string,

  token: string,

  signal?: AbortSignal

): Promise<AsignacionActivo> {

  const numero = encodeURIComponent(
    numeroAsignacion
  );

  const respuesta = await solicitar(

    `/api/AsignacionActivo/numero/${numero}`,

    token,

    'consultar la asignación',

    signal ? { signal } : {}

  );

  return leerObjeto<AsignacionActivo>(respuesta);

}

// ==========================================
// OBTENER ASIGNACIONES POR PERSONAL
// ==========================================

export async function obtenerAsignacionesPorPersonal(

  idPersonal: number,

  token: string,

  signal?: AbortSignal

): Promise<AsignacionActivo[]> {

  const respuesta = await solicitar(

    `/api/AsignacionActivo/personal/${idPersonal}`,

    token,

    'consultar las asignaciones del personal',

    signal ? { signal } : {}

  );

  return leerLista<AsignacionActivo>(respuesta);

}

// ==========================================
// CREAR ASIGNACION
// ==========================================

export async function crearAsignacion(

  datos: CrearAsignacionActivoDto,

  token: string

): Promise<AsignacionActivo> {

  const respuesta = await solicitar(

    '/api/AsignacionActivo',

    token,

    'registrar la asignación',

    {

      metodo: 'POST',

      datos,

    }

  );

  return leerObjeto<AsignacionActivo>(respuesta);

}

// ==========================================
// ACTUALIZAR DATOS DE ASIGNACION
// ==========================================

export async function actualizarAsignacion(

  idAsignacion: number,

  datos: ActualizarAsignacionActivoDto,

  token: string

): Promise<AsignacionActivo> {

  const respuesta = await solicitar(

    `/api/AsignacionActivo/${idAsignacion}`,

    token,

    'actualizar la asignación',

    {

      metodo: 'PUT',

      datos,

    }

  );

  return leerObjeto<AsignacionActivo>(respuesta);

}

// ==========================================
// CAMBIAR ESTADO DE ASIGNACION
// ==========================================

export async function cambiarEstadoAsignacion(

  idAsignacion: number,

  estado: string,

  token: string

): Promise<void> {

  const parametros = new URLSearchParams({

    estado,

  });

  await solicitar(

    `/api/AsignacionActivo/${idAsignacion}/estado?${parametros.toString()}`,

    token,

    'cambiar el estado de la asignación',

    {

      metodo: 'PATCH',

    }

  );

}

// ==========================================
// REGISTRAR DEVOLUCION INDIVIDUAL
// ==========================================

export async function registrarDevolucionActivo(

  idDetalleAsignacion: number,

  datos: RegistrarDevolucionActivoDto,

  token: string

): Promise<DetalleAsignacionActivo> {

  const respuesta = await solicitar(

    `/api/AsignacionActivo/detalles/${idDetalleAsignacion}/devolucion`,

    token,

    'registrar la devolución del activo',

    {

      metodo: 'POST',

      datos,

    }

  );

  return leerObjeto<DetalleAsignacionActivo>(respuesta);

}