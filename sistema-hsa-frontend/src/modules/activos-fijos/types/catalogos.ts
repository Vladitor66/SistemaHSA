// ==========================================
// PARAMETROS DEL SISTEMA
// ==========================================

export interface Parametro {
  idParametro: number;
  idParametroPadre: number | null;
  codigo: string | null;
  nombre: string | null;
  descripcion: string | null;
  orden: number;
  activo: boolean;
}

// ==========================================
// UBICACIONES INSTITUCIONALES
// ==========================================

export interface Ubicacion {
  idUbicacion: number;
  codigoUbicacion: string | null;
  idArea: number;
  nombreArea: string | null;
  idServicio: number;
  nombreServicio: string | null;
  nombreUbicacion: string | null;
  descripcion: string | null;
  activo: boolean;
  fechaModificacion: string | null;
  idUsuarioModificacion: number | null;
}