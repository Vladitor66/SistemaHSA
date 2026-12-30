
export interface ActivoFijo {
  codigoInstitucional: string;
  tokenQr: string;

  descripcion: string;
  numeroSerie: string | null;
  marca: string | null;
  modelo: string | null;

  categoria: string;

  idEstado: number;
  estado: string;

  codigoUbicacion: string;
  ubicacion: string;
}

// ==========================================
// DETALLE DEL ACTIVO FIJO
// ==========================================

export interface ActivoFijoDetalle extends ActivoFijo {
  fechaAdquisicion: string;

  capacidad: string | null;

  tipoMobiliario: string | null;
  fuenteFinanciamiento: string | null;

  observaciones: string | null;

  idCategoria: number;
  idTipoMobiliario: number | null;

  idUbicacion: number;
  idFuenteFinanciamiento: number | null;

  fechaModificacion: string | null;
  idUsuarioModificacion: number | null;
}

// ==========================================
// REGISTRAR NUEVO ACTIVO FIJO
// ==========================================

export interface CrearActivoFijoDto {
  codigoInstitucional: string;
  fechaAdquisicion: string;

  numeroSerie: string | null;
  descripcion: string;

  marca: string | null;
  modelo: string | null;
  capacidad: string | null;

  idCategoria: number;
  idTipoMobiliario: number | null;

  idEstado: number;
  idUbicacion: number;

  idFuenteFinanciamiento: number | null;
  observaciones: string | null;
}

// ==========================================
// ACTUALIZAR ACTIVO FIJO
// ==========================================

export interface ActualizarActivoFijoDto {
  fechaAdquisicion: string;

  numeroSerie: string | null;
  descripcion: string;

  marca: string | null;
  modelo: string | null;
  capacidad: string | null;

  idCategoria: number;
  idTipoMobiliario: number | null;

  idEstado: number;
  idUbicacion: number;

  idFuenteFinanciamiento: number | null;
  observaciones: string | null;
}

// ==========================================
// REGISTRAR BAJA DE ACTIVO
// ==========================================

export interface RegistrarBajaActivoDto {
  motivo: string;
  observaciones: string | null;
}
