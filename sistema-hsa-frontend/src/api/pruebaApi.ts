const API_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ''
).replace(/\/+$/, '');

async function consultarActivos(token?: string) {

  if (!API_URL) {
    throw new Error(
      'La dirección del backend no está configurada.'
    );
  }

  const headers = new Headers({
    Accept: 'application/json',
  });

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const respuesta = await fetch(
    `${API_URL}/api/ActivoFijo`,
    {
      method: 'GET',
      headers,
      credentials: 'omit',
      cache: 'no-store',
    }
  );

  return respuesta.status;
}

export async function verificarAccesoActivos(
  token: string
) {

  const sinToken = await consultarActivos();

  const conToken = await consultarActivos(token);

  return {
    sinToken,
    conToken,
  };
}