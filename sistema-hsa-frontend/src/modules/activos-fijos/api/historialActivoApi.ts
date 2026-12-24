import type {

  HistorialActivo,
  TrasladarActivoDto,
  RegistrarMantenimientoDto,
  FinalizarMantenimientoDto,

} from '../types/historialActivo';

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
// OBTENER HISTORIAL POR CODIGO INSTITUCIONAL
// ==========================================

export async function obtenerHistorialPorActivo(
  codigoInstitucional: string,
  token: string,
  signal?: AbortSignal
): Promise<HistorialActivo[]> {

  validarConfiguracion();

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  const respuesta = await fetch(
    `${API_URL}/api/HistorialActivo/activo/${codigo}`,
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
      'No tiene permisos para consultar el historial.'
    );

  }

  if (respuesta.status === 404) {

    throw new Error(
      'No se encontró el historial solicitado.'
    );

  }

  if (!respuesta.ok) {

    throw new Error(
      'No se pudo obtener el historial del activo.'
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
// FUNCION COMPARTIDA PARA REGISTRAR MOVIMIENTOS
// ==========================================

async function registrarMovimiento(
  ruta: string,
  datos: unknown,
  token: string,
  nombreOperacion: string
): Promise<HistorialActivo> {

  validarConfiguracion();

  let respuesta: Response;

  try {

    respuesta = await fetch(
      `${API_URL}${ruta}`,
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
      'No se recibió respuesta del servidor. Consulte ' +
      'la ficha y el historial antes de volver a intentarlo.'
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
      `No tiene permisos para ${nombreOperacion}.`
    );

  }

  // RECURSO NO ENCONTRADO

  if (respuesta.status === 404) {

    throw new Error(
      'No se encontró el activo o recurso solicitado.'
    );

  }

  // DATOS INCORRECTOS

  if (respuesta.status === 400) {

    throw new Error(
      `El backend rechazó la solicitud para ` +
      `${nombreOperacion}. Verifique los datos ` +
      'y el estado actual del activo.'
    );

  }

  // CONFLICTO

  if (respuesta.status === 409) {

    throw new Error(
      'El estado actual del activo no permite ' +
      'realizar la operación solicitada.'
    );

  }

  // ERROR GENERAL

  if (!respuesta.ok) {

    throw new Error(
      `No se pudo ${nombreOperacion}. Consulte ` +
      'la ficha del activo antes de volver a intentarlo.'
    );

  }

  try {

    return await respuesta.json();

  } catch {

    throw new Error(
      'La operación recibió una respuesta exitosa, ' +
      'pero no se pudo interpretar su contenido. ' +
      'Consulte la ficha antes de volver a intentarlo.'
    );

  }

}

// ==========================================
// TRASLADAR ACTIVO FIJO
// ==========================================

export async function trasladarActivo(
  codigoInstitucional: string,
  datos: TrasladarActivoDto,
  token: string
): Promise<HistorialActivo> {

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  return registrarMovimiento(

    `/api/HistorialActivo/activo/${codigo}/traslado`,

    datos,

    token,

    'trasladar el activo'

  );

}

// ==========================================
// INICIAR MANTENIMIENTO
// ==========================================

export async function registrarMantenimiento(
  datos: RegistrarMantenimientoDto,
  token: string
): Promise<HistorialActivo> {

  return registrarMovimiento(

    '/api/HistorialActivo/mantenimiento',

    datos,

    token,

    'iniciar el mantenimiento'

  );

}

// ==========================================
// FINALIZAR MANTENIMIENTO
// ==========================================

export async function finalizarMantenimiento(
  codigoInstitucional: string,
  datos: FinalizarMantenimientoDto,
  token: string
): Promise<HistorialActivo> {

  const codigo = encodeURIComponent(
    codigoInstitucional
  );

  return registrarMovimiento(

    `/api/HistorialActivo/activo/${codigo}/mantenimiento/finalizar`,

    datos,

    token,

    'finalizar el mantenimiento'

  );

}