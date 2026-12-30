// ==========================================
// DETALLE DE ASIGNACION DE ACTIVOS
// ==========================================

export interface DetalleAsignacionActivo {

  idDetalleAsignacion: number;

  idAsignacion: number;

  codigoInstitucional: string | null;

  fechaDevolucionPrevista: string | null;

  fechaDevolucion: string | null;

  idUsuarioDevolucion: number | null;

  idUsuarioRegistro: number;

  estadoDetalle: string | null;

  observaciones: string | null;

  fechaModificacion: string | null;

  idUsuarioModificacion: number | null;

}

// ==========================================
// ASIGNACION DE ACTIVOS FIJOS
// ==========================================

export interface AsignacionActivo {

  idAsignacion: number;

  numeroAsignacion: string | null;

  idPersonal: number;

  idUsuarioRegistro: number;

  fechaAsignacion: string;

  fechaActa: string | null;

  numeroActa: string | null;

  archivoActaPdf: string | null;

  estadoAsignacion: string | null;

  observaciones: string | null;

  fechaModificacion: string | null;

  idUsuarioModificacion: number | null;

  detalles: DetalleAsignacionActivo[] | null;

}

// ==========================================
// DTO PARA CREAR DETALLE DE ASIGNACION
// ==========================================

export interface CrearDetalleAsignacionActivoDto {

  codigoInstitucional: string;

  fechaDevolucionPrevista: string | null;

  observaciones: string | null;

}

// ==========================================
// DTO PARA CREAR ASIGNACION
// ==========================================

export interface CrearAsignacionActivoDto {

  numeroAsignacion: string;

  idPersonal: number;

  fechaAsignacion: string;

  fechaActa: string | null;

  numeroActa: string | null;

  archivoActaPdf: string | null;

  estadoAsignacion: string;

  observaciones: string | null;

  detalles: CrearDetalleAsignacionActivoDto[];

}

// ==========================================
// DTO PARA ACTUALIZAR ASIGNACION
// ==========================================

export interface ActualizarAsignacionActivoDto {

  fechaActa: string | null;

  numeroActa: string | null;

  archivoActaPdf: string | null;

  observaciones: string | null;

}

// ==========================================
// DTO PARA REGISTRAR DEVOLUCION
// ==========================================

export interface RegistrarDevolucionActivoDto {

  fechaDevolucion: string;

}