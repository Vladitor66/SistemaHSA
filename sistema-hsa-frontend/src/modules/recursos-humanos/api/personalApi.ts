
import type {
  PersonalResumen,
  CrearPersonalDto,
  ActualizarPersonalDto,
  ServicioHospitalarioResumen,
} from '../types/personal';

// ==========================================
// DIRECCION DEL BACKEND
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

// ==========================================
// FUNCION GENERAL DE SOLICITUDES
// ==========================================

async function solicitar<T>(
  ruta: string,
  token: string,
  opciones: RequestInit = {}
): Promise<T> {

  if (!API_URL) {
    throw new Error(
      'La dirección del servidor no está configurada.'
    );
  }

  if (!token) {
    throw new Error(
      'La sesión ha expirado. Vuelva a iniciar sesión.'
    );
  }

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}${ruta}`,
      {
        ...opciones,

        headers: {
          Accept: 'application/json',

          ...(opciones.body
            ? { 'Content-Type': 'application/json' }
            : {}),

          ...opciones.headers,

          Authorization: `Bearer ${token}`,
        },
      }
    );

  } catch (error: unknown) {

    if (
      error instanceof DOMException &&
      error.name === 'AbortError'
    ) {
      throw error;
    }

    throw new Error(
      'No se pudo establecer conexión con el servidor.'
    );
  }

  // ======================================
  // VALIDAR RESPUESTAS HTTP
  // ======================================

  if (respuesta.status === 401) {
    throw new Error(
      'Sesión no válida. Vuelva a iniciar sesión.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No tiene permisos para realizar esta operación.'
    );
  }

  if (respuesta.status === 404) {
    throw new Error(
      'No se encontró el trabajador o recurso solicitado.'
    );
  }

  if (!respuesta.ok) {

    let mensaje =
      'No se pudo completar la operación.';

    try {

      const error = await respuesta.json();

      mensaje =
        error.mensaje ??
        error.title ??
        mensaje;

    } catch {
      // Mantener mensaje general.
    }

    throw new Error(mensaje);
  }

  // ======================================
  // RESPUESTA SIN CONTENIDO
  // ======================================

  if (respuesta.status === 204) {
    return undefined as T;
  }

  return await respuesta.json() as T;
}

// ==========================================
// 1. OBTENER TODO EL PERSONAL
// GET: api/Personal
// ==========================================

export async function obtenerPersonal(
  token: string,
  signal?: AbortSignal
): Promise<PersonalResumen[]> {

  const datos = await solicitar<PersonalResumen[]>(
    '/api/Personal',
    token,
    {
      method: 'GET',
      signal,
    }
  );

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió un listado de personal inválido.'
    );
  }

  return datos;
}

// ==========================================
// 2. OBTENER PERSONAL POR ID
// GET: api/Personal/5
// ==========================================

export function obtenerPersonalPorId(
  idPersonal: number,
  token: string,
  signal?: AbortSignal
): Promise<PersonalResumen> {

  if (idPersonal <= 0) {
    throw new Error(
      'El identificador del trabajador no es válido.'
    );
  }

  return solicitar<PersonalResumen>(
    `/api/Personal/${idPersonal}`,
    token,
    {
      method: 'GET',
      signal,
    }
  );
}

// ==========================================
// 3. REGISTRAR PERSONAL
// POST: api/Personal
// ==========================================

export function registrarPersonal(
  datos: CrearPersonalDto,
  token: string
): Promise<PersonalResumen> {

  return solicitar<PersonalResumen>(
    '/api/Personal',
    token,
    {
      method: 'POST',
      body: JSON.stringify(datos),
    }
  );
}

// ==========================================
// 4. ACTUALIZAR PERSONAL
// PUT: api/Personal/5
// ==========================================

export function actualizarPersonal(
  idPersonal: number,
  datos: ActualizarPersonalDto,
  token: string
): Promise<PersonalResumen> {

  if (idPersonal <= 0) {
    throw new Error(
      'El identificador del trabajador no es válido.'
    );
  }

  return solicitar<PersonalResumen>(
    `/api/Personal/${idPersonal}`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify(datos),
    }
  );
}

// ==========================================
// 5. CAMBIAR ESTADO DEL PERSONAL
// PATCH: api/Personal/5/estado
// ==========================================

export function cambiarEstadoPersonal(
  idPersonal: number,
  estado: 'ACTIVO' | 'INACTIVO',
  token: string
): Promise<{ mensaje: string }> {

  if (idPersonal <= 0) {
    throw new Error(
      'El identificador del trabajador no es válido.'
    );
  }

  return solicitar<{ mensaje: string }>(
    `/api/Personal/${idPersonal}/estado`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    }
  );
}

// ==========================================
// 6. OBTENER SERVICIOS HOSPITALARIOS
// GET: api/Personal/servicios
// ==========================================

export async function obtenerServiciosHospitalarios(
  token: string,
  signal?: AbortSignal
): Promise<ServicioHospitalarioResumen[]> {

  const datos =
    await solicitar<ServicioHospitalarioResumen[]>(
      '/api/Personal/servicios',
      token,
      {
        method: 'GET',
        signal,
      }
    );

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió un listado de servicios inválido.'
    );
  }

  return datos;
}
