import { createContext } from 'react';

import type {
  LoginSolicitud,
  LoginRespuesta,
} from '../types/auth';

interface AuthContextType {
  sesion: LoginRespuesta | null;

  iniciarSesion: (
    datos: LoginSolicitud
  ) => Promise<void>;

  cerrarSesion: () => void;
}

export const AuthContext =
  createContext<AuthContextType | null>(null);