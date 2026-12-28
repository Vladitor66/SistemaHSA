
import type {
  UsuarioResumen,
  PersonalDisponibleUsuario,
  CrearUsuarioDto,
  CambiarEstadoUsuarioDto,
  CambiarRolUsuarioDto,
  RestablecerClaveUsuarioDto,
} from '../types/usuario';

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
      'Sesión no válida o expirada. Inicie sesión nuevamente.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No tiene permisos para administrar usuarios.'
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

    if (respuesta.status === 409) {
      throw new Error(mensaje);
    }

    throw new Error(mensaje);
  }

  // ======================================
  // RESPUESTAS SIN CONTENIDO
  // ======================================

  if (respuesta.status === 204) {
    return undefined as T;
  }

  const texto = await respuesta.text();

  if (!texto) {
    return undefined as T;
  }

  return JSON.parse(texto) as T;
}

// ==========================================
// 1. OBTENER TODOS LOS USUARIOS
// GET: api/Usuarios
// ==========================================

export async function obtenerUsuarios(
  token: string,
  signal?: AbortSignal
): Promise<UsuarioResumen[]> {

  const datos = await solicitar<UsuarioResumen[]>(
    '/api/Usuarios',
    token,
    {
      method: 'GET',
      signal,
    }
  );

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió un listado de usuarios inválido.'
    );
  }

  return datos;
}

// ==========================================
// 2. OBTENER PERSONAL SIN CUENTA
// GET: api/Usuarios/personal-disponible
// ==========================================

export async function obtenerPersonalDisponible(
  token: string,
  signal?: AbortSignal
): Promise<PersonalDisponibleUsuario[]> {

  const datos =
    await solicitar<PersonalDisponibleUsuario[]>(
      '/api/Usuarios/personal-disponible',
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
// 3. OBTENER USUARIO POR ID
// GET: api/Usuarios/5
// ==========================================

export function obtenerUsuarioPorId(
  idUsuario: number,
  token: string,
  signal?: AbortSignal
): Promise<UsuarioResumen> {

  if (idUsuario <= 0) {
    throw new Error(
      'El identificador del usuario no es válido.'
    );
  }

  return solicitar<UsuarioResumen>(
    `/api/Usuarios/${idUsuario}`,
    token,
    {
      method: 'GET',
      signal,
    }
  );
}

// ==========================================
// 4. CREAR CUENTA
// POST: api/Usuarios
// ==========================================

export function crearUsuario(
  datos: CrearUsuarioDto,
  token: string
): Promise<UsuarioResumen> {

  return solicitar<UsuarioResumen>(
    '/api/Usuarios',
    token,
    {
      method: 'POST',
      body: JSON.stringify(datos),
    }
  );
}

// ==========================================
// 5. ACTIVAR / DESACTIVAR CUENTA
// PATCH: api/Usuarios/5/estado
// ==========================================

export function cambiarEstadoUsuario(
  idUsuario: number,
  activo: boolean,
  token: string
): Promise<{ mensaje: string }> {

  if (idUsuario <= 0) {
    throw new Error(
      'El identificador del usuario no es válido.'
    );
  }

  const datos: CambiarEstadoUsuarioDto = {
    activo,
  };

  return solicitar<{ mensaje: string }>(
    `/api/Usuarios/${idUsuario}/estado`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify(datos),
    }
  );
}

// ==========================================
// 6. CAMBIAR ROL
// PATCH: api/Usuarios/5/rol
// ==========================================

export function cambiarRolUsuario(
  idUsuario: number,
  rol: 'ADMINISTRADOR' | 'TRABAJADOR',
  token: string
): Promise<{ mensaje: string }> {

  if (idUsuario <= 0) {
    throw new Error(
      'El identificador del usuario no es válido.'
    );
  }

  const datos: CambiarRolUsuarioDto = {
    rol,
  };

  return solicitar<{ mensaje: string }>(
    `/api/Usuarios/${idUsuario}/rol`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify(datos),
    }
  );
}

// ==========================================
// 7. RESTABLECER CONTRASEÑA
// PATCH: api/Usuarios/5/clave
// ==========================================

export function restablecerClaveUsuario(
  idUsuario: number,
  nuevaClave: string,
  token: string
): Promise<{ mensaje: string }> {

  if (idUsuario <= 0) {
    throw new Error(
      'El identificador del usuario no es válido.'
    );
  }

  const datos: RestablecerClaveUsuarioDto = {
    nuevaClave,
  };

  return solicitar<{ mensaje: string }>(
    `/api/Usuarios/${idUsuario}/clave`,
    token,
    {
      method: 'PATCH',
      body: JSON.stringify(datos),
    }
  );
}
