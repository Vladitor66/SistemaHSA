
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerPersonalPorId } from './api/personalApi';

import type { PersonalResumen } from './types/personal';

import PersonalForm from './components/PersonalForm';

export default function EditarPersonalPage() {

  const { idPersonal } = useParams();
  const { sesion } = useAuth();

  const [personal, setPersonal] =
    useState<PersonalResumen | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {

      const id = Number(idPersonal);

      if (!id || !sesion?.accessToken) {
        setError(
          'No se pudo identificar al trabajador.'
        );
        setCargando(false);
        return;
      }

      try {
        const datos = await obtenerPersonalPorId(
          id,
          sesion.accessToken,
          controller.signal
        );

        setPersonal(datos);

      } catch (err) {

        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el trabajador.'
        );

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => controller.abort();

  }, [idPersonal, sesion?.accessToken]);

  if (cargando) {
    return (
      <div className="p-10 text-center text-slate-500">
        Cargando información del trabajador...
      </div>
    );
  }

  if (error || !personal) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700"
      >
        {error || 'No se encontró al trabajador.'}
      </div>
    );
  }

  return (
    <PersonalForm
      key={personal.idPersonal}
      personalInicial={personal}
    />
  );
}
