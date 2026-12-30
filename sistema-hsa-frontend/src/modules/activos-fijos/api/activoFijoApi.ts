
import type {
  ActivoFijo,
  ActivoFijoDetalle,
  CrearActivoFijoDto,
  ActualizarActivoFijoDto,
  RegistrarBajaActivoDto,
} from '../types/activoFijo';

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
// MANEJAR RESPUESTAS HTTP
// ==========================================

async function manejarError(
  respuesta: Response,
  operacion: string
): Promise<never> {

  if (respuesta.status === 401) {
    throw new Error(
      'Sesión no válida. Vuelva a iniciar sesión.'
    );
  }

  if (respuesta.status === 403) {
    throw new Error(
      `No tiene permisos para ${operacion}.`
    );
  }

  if (respuesta.status === 404) {
    throw new Error(
      'No se encontró el activo solicitado.'
    );
  }

  if (respuesta.status === 400) {

    let mensaje =
      `Los datos para ${operacion} no son válidos.`;

    try {
      const datos = await respuesta.json();

      mensaje =
        datos?.mensaje ??
        datos?.title ??
        mensaje;

    } catch {
      // Mantener mensaje general.
    }

    throw new Error(mensaje);
  }

  if (respuesta.status === 409) {

    let mensaje =
      'El estado actual del activo no permite realizar esta operación.';

    try {
      const datos = await respuesta.json();

      mensaje =
        datos?.mensaje ??
        datos?.title ??
        mensaje;

    } catch {
      // Mantener mensaje general.
    }

    throw new Error(mensaje);
  }

  throw new Error(
    `No se pudo ${operacion}. Consulte el inventario antes de reintentar.`
  );

}

// ==========================================
// 1. OBTENER TODOS LOS ACTIVOS
// ==========================================

export async function obtenerActivos(
  token: string,
  signal?: AbortSignal
): Promise<ActivoFijo[]> {

  validarConfiguracion();

  const respuesta = await fetch(
    `${API_URL}/api/ActivoFijo`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal,
    }
  );

  if (!respuesta.ok) {
    await manejarError(
      respuesta,
      'consultar los activos'
    );
  }

  const datos = await respuesta.json();

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió un formato inesperado.'
    );
  }

  return datos;
}

// ==========================================
// 2. OBTENER ACTIVO POR CODIGO
// ==========================================

export async function obtenerActivoPorCodigo(
  codigoInstitucional: string,
  token: string,
  signal?: AbortSignal
): Promise<ActivoFijoDetalle> {

  validarConfiguracion();

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  const respuesta = await fetch(
    `${API_URL}/api/ActivoFijo/${codigo}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal,
    }
  );

  if (!respuesta.ok) {
    await manejarError(
      respuesta,
      'consultar el activo'
    );
  }

  return await respuesta.json();
}

// ==========================================
// 3. REGISTRAR NUEVO ACTIVO FIJO
// ==========================================

export async function registrarActivo(
  datos: CrearActivoFijoDto,
  token: string
): Promise<ActivoFijoDetalle> {

  validarConfiguracion();

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}/api/ActivoFijo`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(datos),
      }
    );

  } catch {

    throw new Error(
      'No se recibió respuesta del servidor. Consulte el inventario antes de reintentar.'
    );

  }

  if (!respuesta.ok) {
    await manejarError(
      respuesta,
      'registrar activos'
    );
  }

  return await respuesta.json();
}

// ==========================================
// 4. ACTUALIZAR ACTIVO FIJO
// ==========================================

export async function actualizarActivo(
  codigoInstitucional: string,
  datos: ActualizarActivoFijoDto,
  token: string
): Promise<ActivoFijoDetalle> {

  validarConfiguracion();

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}/api/ActivoFijo/${codigo}`,
      {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(datos),
      }
    );

  } catch {

    throw new Error(
      'No se recibió respuesta del servidor. Consulte el inventario antes de reintentar.'
    );

  }

  if (!respuesta.ok) {
    await manejarError(
      respuesta,
      'actualizar activos'
    );
  }

  return await respuesta.json();
}

// ==========================================
// 5. DAR DE BAJA UN ACTIVO
// ==========================================

export async function darDeBajaActivo(
  codigoInstitucional: string,
  datos: RegistrarBajaActivoDto,
  token: string
): Promise<ActivoFijoDetalle> {

  validarConfiguracion();

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}/api/ActivoFijo/${codigo}/baja`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(datos),
      }
    );

  } catch {

    throw new Error(
      'No se recibió respuesta del servidor. Consulte el estado del activo antes de volver a intentarlo.'
    );

  }

  if (!respuesta.ok) {

    await manejarError(
      respuesta,
      'dar de baja el activo'
    );

  }

  return await respuesta.json();

}
