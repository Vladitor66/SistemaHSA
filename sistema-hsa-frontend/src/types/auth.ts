export interface LoginSolicitud {
  nombreUsuario: string;
  clave: string;
}

export interface LoginRespuesta {
  accessToken: string;
  tokenType: string;
  expiresAtUtc: string;
  idUsuario: number;
  idPersonal: number | null;
  nombreUsuario: string;
  rol: string;
}