import type { PersonalResumen } from '../types/personal';

// ==========================================
// DIRECCION DEL BACKEND
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

// ==========================================
// OBTENER LISTADO DE PERSONAL
// ==========================================

export async function obtenerPersonal(

  token: string,

  signal?: AbortSignal

): Promise<PersonalResumen[]> {

  if (!API_URL) {

    throw new Error(
      'La dirección del backend no está configurada.'
    );

  }

  let respuesta: Response;

  try {

    respuesta = await fetch(

      `${API_URL}/api/Personal`,

      {

        method: 'GET',

        headers: {

          Accept: 'application/json',

          Authorization: `Bearer ${token}`,

        },

        signal,

      }

    );

  } catch (err: unknown) {

    if (signal?.aborted) {

      throw err;

    }

    throw new Error(
      'No se pudo establecer conexión con el servidor.'
    );

  }

  // SESION NO VALIDA

  if (respuesta.status === 401) {

    throw new Error(
      'Sesión no válida. Vuelva a iniciar sesión.'
    );

  }

  // FALTA DE PERMISOS

  if (respuesta.status === 403) {

    throw new Error(
      'No tiene permisos para consultar el personal.'
    );

  }

  // ERROR GENERAL

  if (!respuesta.ok) {

    throw new Error(
      'No se pudo obtener el listado de personal.'
    );

  }

  const datos: unknown = await respuesta.json();

  if (!Array.isArray(datos)) {

    throw new Error(
      'El servidor devolvió un formato inesperado.'
    );

  }

  return datos as PersonalResumen[];

}