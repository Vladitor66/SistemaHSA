import type {
  Parametro,
  Ubicacion,
} from '../types/catalogos';

// ==========================================
// DIRECCION DEL BACKEND
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

// ==========================================
// CONSULTA GENERAL DE CATALOGOS
// ==========================================

async function consultarCatalogo<T>(
  ruta: string,
  token: string,
  signal?: AbortSignal
): Promise<T[]> {

  if (!API_URL) {
    throw new Error(
      'La dirección del backend no está configurada.'
    );
  }

  const respuesta = await fetch(
    `${API_URL}${ruta}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal,
    }
  );

  if (respuesta.status === 401) {
    throw new Error(
      'Sesión no válida. Vuelva a iniciar sesión.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No tiene permisos para consultar este catálogo.'
    );
  }

  if (!respuesta.ok) {
    throw new Error(
      'No se pudo obtener la información del catálogo.'
    );
  }

  const datos = await respuesta.json();

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió un formato inesperado.'
    );
  }

  return datos as T[];
}

// ==========================================
// OBTENER TODOS LOS PARAMETROS
// ==========================================

export async function obtenerParametros(
  token: string,
  signal?: AbortSignal
): Promise<Parametro[]> {

  return consultarCatalogo<Parametro>(
    '/api/Parametro',
    token,
    signal
  );
}

// ==========================================
// OBTENER PARAMETROS ACTIVOS POR PADRE
// ==========================================

export async function obtenerParametrosPorPadre(
  idParametroPadre: number,
  token: string,
  signal?: AbortSignal
): Promise<Parametro[]> {

  const parametros = await consultarCatalogo<Parametro>(
    `/api/Parametro/padre?idParametroPadre=${idParametroPadre}`,
    token,
    signal
  );

  return parametros
    .filter((parametro) => parametro.activo)
    .sort((a, b) => a.orden - b.orden);
}

// ==========================================
// OBTENER UBICACIONES ACTIVAS
// ==========================================

export async function obtenerUbicacionesActivas(
  token: string,
  signal?: AbortSignal
): Promise<Ubicacion[]> {

  const ubicaciones = await consultarCatalogo<Ubicacion>(
    '/api/Ubicacion/activas',
    token,
    signal
  );

  return ubicaciones
    .filter((ubicacion) => ubicacion.activo)
    .sort((a, b) =>
      (a.nombreUbicacion ?? '').localeCompare(
        b.nombreUbicacion ?? ''
      )
    );
}