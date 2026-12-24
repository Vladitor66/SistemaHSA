// ==========================================
// HISTORIAL DE MOVIMIENTOS DEL ACTIVO FIJO
// ==========================================

export interface HistorialActivo {

  idHistorial: number;

  codigoInstitucional: string;

  idUsuario: number;

  idTipoMovimiento: number;

  idTipoMantenimiento: number | null;

  idEstado: number;

  idUbicacion: number;

  fechaMovimiento: string;

  descripcion: string;

  responsableMantenimiento: string | null;

  costo: number | null;

  observaciones: string | null;

}

// ==========================================
// DTO PARA TRASLADAR UN ACTIVO FIJO
// ==========================================

export interface TrasladarActivoDto {

  idUbicacionDestino: number;

  motivo: string;

  observaciones: string | null;

}

// ==========================================
// DTO PARA INICIAR MANTENIMIENTO
// ==========================================

export interface RegistrarMantenimientoDto {

  codigoInstitucional: string;

  idTipoMantenimiento: number;

  diagnostico: string;

  responsableMantenimiento: string;

  observaciones: string | null;

}

// ==========================================
// DTO PARA FINALIZAR MANTENIMIENTO
// ==========================================

export interface FinalizarMantenimientoDto {

  trabajoRealizado: string;

  responsableMantenimiento: string;

  costo: number | null;

  observaciones: string | null;

}