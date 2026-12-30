import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { AuthContext } from './authContext';
import { login } from '../api/authApi';

import type {
  LoginSolicitud,
  LoginRespuesta,
} from '../types/auth';

interface Props {
  children: ReactNode;
}

export function AuthProvider({ children }: Props) {

  const [sesion, setSesion] =
    useState<LoginRespuesta | null>(null);

  // Iniciar sesion mediante el backend

  const iniciarSesion = async (
    datos: LoginSolicitud
  ) => {

    const respuesta = await login(datos);

    const expiracion = Date.parse(
      respuesta.expiresAtUtc
    );

    if (
      !respuesta.accessToken ||
      !Number.isFinite(expiracion) ||
      expiracion <= Date.now()
    ) {
      throw new Error(
        'La sesión recibida no es válida.'
      );
    }

    setSesion(respuesta);
  };

  // Cerrar sesion

  const cerrarSesion = () => {
    setSesion(null);
  };

  // Controlar expiracion de la sesion

  useEffect(() => {

    if (!sesion) return;

    const tiempoRestante =
      Date.parse(sesion.expiresAtUtc) - Date.now();

    const temporizador = window.setTimeout(() => {
      setSesion(null);
    }, Math.max(0, tiempoRestante));

    return () => {
      window.clearTimeout(temporizador);
    };

  }, [sesion]);

  return (
    <AuthContext.Provider
      value={{
        sesion,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}