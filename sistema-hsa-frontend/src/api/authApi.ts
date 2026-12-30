import type {
  LoginSolicitud,
  LoginRespuesta,
} from '../types/auth';

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

export async function login(
  datos: LoginSolicitud
): Promise<LoginRespuesta> {

  if (!API_URL) {
    throw new Error(
      'La dirección del backend no está configurada.'
    );
  }

  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_URL}/api/Login`, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },

      body: JSON.stringify(datos),
    });

  } catch {
    throw new Error(
      'No se pudo establecer conexión con el servidor.'
    );
  }

  if (!respuesta.ok) {

    if (respuesta.status === 400 ||
        respuesta.status === 401) {
      throw new Error(
        'Usuario o contraseña incorrectos.'
      );
    }

    if (respuesta.status === 403) {
      throw new Error('Acceso denegado.');
    }

    throw new Error(
      'No se pudo iniciar sesión. Inténtelo nuevamente.'
    );
  }

  return await respuesta.json();
}