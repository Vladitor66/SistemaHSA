
export type RolUsuario =
  | 'ADMINISTRADOR'
  | 'TRABAJADOR';

// ==========================================
// INFORMACION DE USUARIO
// ==========================================

export interface UsuarioResumen {
  idUsuario: number;
  idPersonal: number;
  nombreUsuario: string;
  rol: RolUsuario;
  activo: boolean;
  fechaCreacion: string;

  ci: string;
  nombres: string;
  apellidos: string;

  cargo: string | null;
  estadoPersonal: string | null;
}

// ==========================================
// PERSONAL SIN CUENTA
// ==========================================

export interface PersonalDisponibleUsuario {
  idPersonal: number;
  ci: string;
  nombres: string;
  apellidos: string;
  cargo: string | null;
  estado: string | null;
}

// ==========================================
// CREAR USUARIO
// ==========================================

export interface CrearUsuarioDto {
  idPersonal: number;
  nombreUsuario: string;
  clave: string;
  rol: RolUsuario;
}

// ==========================================
// CAMBIAR ESTADO
// ==========================================

export interface CambiarEstadoUsuarioDto {
  activo: boolean;
}

// ==========================================
// CAMBIAR ROL
// ==========================================

export interface CambiarRolUsuarioDto {
  rol: RolUsuario;
}

// ==========================================
// RESTABLECER CONTRASEÑA
// ==========================================

export interface RestablecerClaveUsuarioDto {
  nuevaClave: string;
}
