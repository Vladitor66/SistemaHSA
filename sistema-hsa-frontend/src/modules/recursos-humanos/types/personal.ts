
export interface PersonalResumen {
  idPersonal: number;
  ci: string;
  nombres: string;
  apellidos: string;
  cargo: string | null;
  especialidad: string | null;
  idServicio: number | null;
  nombreServicio: string | null;
  estado: string | null;
  fechaRegistro: string | null;
  codigoBiometrico: string | null;
  tieneCuentaUsuario: boolean;
}

export interface CrearPersonalDto {
  ci: string;
  nombres: string;
  apellidos: string;
  cargo: string | null;
  especialidad: string | null;
  idServicio: number | null;
  codigoBiometrico: string | null;
}

export interface ActualizarPersonalDto
  extends CrearPersonalDto {}

export interface ServicioHospitalarioResumen {
  idServicio: number;
  nombreServicio: string;
  descripcion: string | null;
  activo: boolean;
}
