
import type { ActivoFijoDetalle } from '../types/activoFijo';

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

// ==========================================
// CONSULTAR ACTIVO MEDIANTE TOKEN QR
// GET: api/ActivoFijoQr/{tokenQr}
// ==========================================

export async function obtenerActivoPorQr(
  tokenQr: string,
  tokenSesion: string,
  signal?: AbortSignal
): Promise<ActivoFijoDetalle> {

  if (!API_URL) {
    throw new Error(
      'La dirección del servidor no está configurada.'
    );
  }

  if (!tokenSesion) {
    throw new Error(
      'La sesión ha expirado. Inicie sesión nuevamente.'
    );
  }

  if (!tokenQr || !tokenQr.trim()) {
    throw new Error(
      'No se recibió un código QR válido.'
    );
  }

  const respuesta = await fetch(
    `${API_URL}/api/ActivoFijoQr/${encodeURIComponent(tokenQr.trim())}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${tokenSesion}`,
      },
      signal,
    }
  );

  if (respuesta.status === 401) {
    throw new Error(
      'La sesión no es válida. Inicie sesión nuevamente.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      'No tiene permisos para consultar este activo.'
    );
  }

  if (respuesta.status === 404) {
    throw new Error(
      'No existe ningún activo asociado a este código QR.'
    );
  }

  if (respuesta.status === 400) {

    let mensaje = 'El código QR no es válido.';

    try {
      const datos = await respuesta.json();

      mensaje = datos.mensaje ?? mensaje;

    } catch {
      // Conservar mensaje general.
    }

    throw new Error(mensaje);
  }

  if (!respuesta.ok) {
    throw new Error(
      'No se pudo consultar el activo. Intente nuevamente.'
    );
  }

  return await respuesta.json() as ActivoFijoDetalle;
}
