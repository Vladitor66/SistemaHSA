using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

using SistemaHSAApi.Business.DTOs.ActivosFijos;
using SistemaHSAApi.Business.Interfaces.ActivosFijos;

using SistemaHSAApi.Data.Interfaces.ActivosFijos;
using SistemaHSAApi.Data.Interfaces.Compartidos;
using SistemaHSAApi.Data.Models;

namespace SistemaHSAApi.Business.Services.ActivosFijos;

public class HistorialActivoService : IHistorialActivoService
{
    private readonly IHistorialActivoRepository _historialRepository;
    private readonly IActivoFijoRepository _activoRepository;
    private readonly IUbicacionRepository _ubicacionRepository;
    private readonly IParametroRepository _parametroRepository;
    private readonly IAuditoriaModificacionRepository _auditoriaRepository;
    private readonly IUnitOfWork _unitOfWork;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public HistorialActivoService(
        IHistorialActivoRepository historialRepository,
        IActivoFijoRepository activoRepository,
        IUbicacionRepository ubicacionRepository,
        IParametroRepository parametroRepository,
        IAuditoriaModificacionRepository auditoriaRepository,
        IUnitOfWork unitOfWork)
    {
        _historialRepository = historialRepository;
        _activoRepository = activoRepository;
        _ubicacionRepository = ubicacionRepository;
        _parametroRepository = parametroRepository;
        _auditoriaRepository = auditoriaRepository;
        _unitOfWork = unitOfWork;
    }

    // ==========================================
    // 1. OBTENER TODO EL HISTORIAL
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var historial =
            await _historialRepository.ObtenerTodosAsync(
                cancellationToken
            );

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. BUSCAR MOVIMIENTO POR ID
    // ==========================================

    public async Task<HistorialActivoRespuestaDto?>
        ObtenerPorIdAsync(
            int idHistorial,
            CancellationToken cancellationToken = default)
    {
        if (idHistorial <= 0)
        {
            throw new ArgumentException(
                "El identificador del historial no es valido."
            );
        }

        var historial =
            await _historialRepository.ObtenerPorIdAsync(
                idHistorial,
                cancellationToken
            );

        return historial == null
            ? null
            : MapearRespuesta(historial);
    }

    // ==========================================
    // 3. OBTENER HISTORIAL POR ACTIVO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorActivoAsync(
            string codigoInstitucional,
            CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        var historial =
            await _historialRepository.ObtenerPorActivoAsync(
                codigoInstitucional.Trim(),
                cancellationToken
            );

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 4. OBTENER HISTORIAL POR TIPO DE MOVIMIENTO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorTipoMovimientoAsync(
            int idTipoMovimiento,
            CancellationToken cancellationToken = default)
    {
        if (idTipoMovimiento <= 0)
        {
            throw new ArgumentException(
                "El tipo de movimiento no es valido."
            );
        }

        var historial =
            await _historialRepository.ObtenerPorTipoMovimientoAsync(
                idTipoMovimiento,
                cancellationToken
            );

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 5. OBTENER HISTORIAL POR PERIODO
    // ==========================================

    public async Task<IReadOnlyList<HistorialActivoRespuestaDto>>
        ObtenerPorPeriodoAsync(
            DateTime fechaInicio,
            DateTime fechaFin,
            CancellationToken cancellationToken = default)
    {
        if (fechaInicio == default || fechaFin == default)
        {
            throw new ArgumentException(
                "Las fechas del periodo son obligatorias."
            );
        }

        if (fechaInicio.Date > fechaFin.Date)
        {
            throw new ArgumentException(
                "La fecha inicial no puede ser posterior a la fecha final."
            );
        }

        var historial =
            await _historialRepository.ObtenerPorPeriodoAsync(
                fechaInicio,
                fechaFin,
                cancellationToken
            );

        return historial.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 6. REGISTRAR E INICIAR MANTENIMIENTO
    // ==========================================

    public async Task<HistorialActivoRespuestaDto>
        RegistrarMantenimientoAsync(
            RegistrarMantenimientoDto dto,
            int idUsuarioRegistro,
            CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuarioRegistro <= 0)
        {
            throw new ArgumentException(
                "El usuario que registra el mantenimiento no es valido."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.CodigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.Diagnostico))
        {
            throw new ArgumentException(
                "El diagnostico es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.ResponsableMantenimiento))
        {
            throw new ArgumentException(
                "El responsable del mantenimiento es obligatorio."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar activo

                string codigo = dto.CodigoInstitucional.Trim();

                var activo =
                    await _activoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activo == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo {codigo}."
                    );
                }

                // 2. Obtener tipo de mantenimiento

                var tipoMantenimiento =
                    await _parametroRepository.ObtenerPorIdAsync(
                        dto.IdTipoMantenimiento,
                        ct
                    );

                if (tipoMantenimiento == null ||
                    !tipoMantenimiento.Activo ||
                    (
                        tipoMantenimiento.Codigo != "MANT_PREVENTIVO" &&
                        tipoMantenimiento.Codigo != "MANT_CORRECTIVO"
                    ))
                {
                    throw new ArgumentException(
                        "El tipo de mantenimiento seleccionado no es valido."
                    );
                }

                // 3. Obtener parametros necesarios

                var estadoDisponible =
                    await ObtenerParametroActivoAsync(
                        "EST_DISPONIBLE",
                        ct
                    );

                var estadoMantenimiento =
                    await ObtenerParametroActivoAsync(
                        "EST_MANTENIMIENTO",
                        ct
                    );

                var movimientoMantenimiento =
                    await ObtenerParametroActivoAsync(
                        "MOV_MANTENIMIENTO",
                        ct
                    );

                // 4. Verificar estado actual del activo

                if (activo.IdEstado != estadoDisponible.IdParametro)
                {
                    throw new InvalidOperationException(
                        $"El activo {codigo} no esta disponible para iniciar mantenimiento. Debe encontrarse en estado EST_DISPONIBLE."
                    );
                }

                // 5. Guardar estado anterior

                int estadoAnterior = activo.IdEstado;

                DateTime fechaMovimiento = DateTime.UtcNow;

                // 6. Cambiar estado del activo

                activo.IdEstado = estadoMantenimiento.IdParametro;

                activo.FechaModificacion = fechaMovimiento;

                activo.IdUsuarioModificacion = idUsuarioRegistro;

                await _activoRepository.ActualizarAsync(
                    activo,
                    ct
                );

                // 7. Crear registro de historial

                var historial = new HistorialActivo
                {
                    CodigoInstitucional = codigo,

                    IdUsuario = idUsuarioRegistro,

                    IdTipoMovimiento =
                        movimientoMantenimiento.IdParametro,

                    IdTipoMantenimiento =
                        tipoMantenimiento.IdParametro,

                    IdEstado = estadoMantenimiento.IdParametro,

                    IdUbicacion = activo.IdUbicacion,

                    FechaMovimiento = fechaMovimiento,

                    Descripcion = dto.Diagnostico.Trim(),

                    ResponsableMantenimiento =
                        dto.ResponsableMantenimiento.Trim(),

                    Costo = null,

                    Observaciones =
                        string.IsNullOrWhiteSpace(dto.Observaciones)
                            ? null
                            : dto.Observaciones.Trim()
                };

                await _historialRepository.AgregarAsync(
                    historial,
                    ct
                );

                // 8. Auditar cambio del activo

                await RegistrarAuditoriaAsync(
                    idUsuarioRegistro,
                    "ACTIVO_FIJO",
                    codigo,
                    "UPDATE",
                    new
                    {
                        IdEstado = estadoAnterior
                    },
                    new
                    {
                        IdEstado = estadoMantenimiento.IdParametro
                    },
                    ct
                );

                // 9. Auditar registro de mantenimiento

                await RegistrarAuditoriaAsync(
                    idUsuarioRegistro,
                    "HISTORIAL_ACTIVO",
                    historial.IdHistorial.ToString(),
                    "INSERT",
                    null,
                    new
                    {
                        historial.IdHistorial,
                        historial.CodigoInstitucional,
                        historial.IdTipoMovimiento,
                        historial.IdTipoMantenimiento,
                        historial.IdEstado,
                        historial.Descripcion,
                        historial.ResponsableMantenimiento,
                        historial.FechaMovimiento
                    },
                    ct
                );

                return MapearRespuesta(historial);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 7. FINALIZAR MANTENIMIENTO
    // ==========================================

    public async Task<HistorialActivoRespuestaDto>
        FinalizarMantenimientoAsync(
            string codigoInstitucional,
            FinalizarMantenimientoDto dto,
            int idUsuarioFinalizacion,
            CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuarioFinalizacion <= 0)
        {
            throw new ArgumentException(
                "El usuario que finaliza el mantenimiento no es valido."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.TrabajoRealizado))
        {
            throw new ArgumentException(
                "El trabajo realizado es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.ResponsableMantenimiento))
        {
            throw new ArgumentException(
                "El responsable del mantenimiento es obligatorio."
            );
        }

        if (dto.Costo.HasValue && dto.Costo.Value < 0)
        {
            throw new ArgumentException(
                "El costo no puede ser negativo."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                string codigo = codigoInstitucional.Trim();

                // 1. Recuperar activo

                var activo =
                    await _activoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activo == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo {codigo}."
                    );
                }

                // 2. Obtener parametros

                var estadoDisponible =
                    await ObtenerParametroActivoAsync(
                        "EST_DISPONIBLE",
                        ct
                    );

                var estadoMantenimiento =
                    await ObtenerParametroActivoAsync(
                        "EST_MANTENIMIENTO",
                        ct
                    );

                var movimientoMantenimiento =
                    await ObtenerParametroActivoAsync(
                        "MOV_MANTENIMIENTO",
                        ct
                    );

                // 3. Verificar que el activo este en mantenimiento

                if (activo.IdEstado != estadoMantenimiento.IdParametro)
                {
                    throw new InvalidOperationException(
                        $"El activo {codigo} no se encuentra en mantenimiento."
                    );
                }

                // 4. Recuperar historial del activo

                var movimientos =
                    await _historialRepository.ObtenerPorActivoAsync(
                        codigo,
                        ct
                    );

                var ultimoMovimiento = movimientos
                    .OrderByDescending(h => h.FechaMovimiento)
                    .ThenByDescending(h => h.IdHistorial)
                    .FirstOrDefault();

                // 5. Verificar que exista un mantenimiento iniciado

                if (ultimoMovimiento == null ||
                    ultimoMovimiento.IdTipoMovimiento !=
                        movimientoMantenimiento.IdParametro ||
                    ultimoMovimiento.IdEstado !=
                        estadoMantenimiento.IdParametro ||
                    !ultimoMovimiento.IdTipoMantenimiento.HasValue)
                {
                    throw new InvalidOperationException(
                        "No se encontro un mantenimiento vigente para este activo."
                    );
                }

                DateTime fechaMovimiento = DateTime.UtcNow;

                // 6. Recuperar tipo de mantenimiento original

                int idTipoMantenimiento =
                    ultimoMovimiento.IdTipoMantenimiento.Value;

                // 7. Cambiar estado del activo a disponible

                int estadoAnterior = activo.IdEstado;

                activo.IdEstado = estadoDisponible.IdParametro;

                activo.FechaModificacion = fechaMovimiento;

                activo.IdUsuarioModificacion =
                    idUsuarioFinalizacion;

                await _activoRepository.ActualizarAsync(
                    activo,
                    ct
                );

                // 8. Registrar finalizacion en historial

                var historial = new HistorialActivo
                {
                    CodigoInstitucional = codigo,

                    IdUsuario = idUsuarioFinalizacion,

                    IdTipoMovimiento =
                        movimientoMantenimiento.IdParametro,

                    IdTipoMantenimiento =
                        idTipoMantenimiento,

                    IdEstado = estadoDisponible.IdParametro,

                    IdUbicacion = activo.IdUbicacion,

                    FechaMovimiento = fechaMovimiento,

                    Descripcion = dto.TrabajoRealizado.Trim(),

                    ResponsableMantenimiento =
                        dto.ResponsableMantenimiento.Trim(),

                    Costo = dto.Costo,

                    Observaciones =
                        string.IsNullOrWhiteSpace(dto.Observaciones)
                            ? null
                            : dto.Observaciones.Trim()
                };

                await _historialRepository.AgregarAsync(
                    historial,
                    ct
                );

                // 9. Auditar cambio de estado

                await RegistrarAuditoriaAsync(
                    idUsuarioFinalizacion,
                    "ACTIVO_FIJO",
                    codigo,
                    "UPDATE",
                    new
                    {
                        IdEstado = estadoAnterior
                    },
                    new
                    {
                        IdEstado = estadoDisponible.IdParametro
                    },
                    ct
                );

                // 10. Auditar finalizacion

                await RegistrarAuditoriaAsync(
                    idUsuarioFinalizacion,
                    "HISTORIAL_ACTIVO",
                    historial.IdHistorial.ToString(),
                    "INSERT",
                    null,
                    new
                    {
                        historial.IdHistorial,
                        historial.CodigoInstitucional,
                        historial.IdTipoMovimiento,
                        historial.IdTipoMantenimiento,
                        historial.IdEstado,
                        historial.Descripcion,
                        historial.ResponsableMantenimiento,
                        historial.Costo,
                        historial.FechaMovimiento
                    },
                    ct
                );

                return MapearRespuesta(historial);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 8. TRASLADAR UN ACTIVO
    // ==========================================

    public async Task<HistorialActivoRespuestaDto>
        TrasladarActivoAsync(
            string codigoInstitucional,
            TrasladarActivoDto dto,
            int idUsuarioRegistro,
            CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuarioRegistro <= 0)
        {
            throw new ArgumentException(
                "El usuario que registra el traslado no es valido."
            );
        }

        if (dto.IdUbicacionDestino <= 0)
        {
            throw new ArgumentException(
                "La ubicacion de destino no es valida."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.Motivo))
        {
            throw new ArgumentException(
                "El motivo del traslado es obligatorio."
            );
        }

        string codigo = codigoInstitucional.Trim();
        string motivo = dto.Motivo.Trim();

        if (codigo.Length > 30 || motivo.Length > 500)
        {
            throw new ArgumentException(
                "El codigo institucional o el motivo exceden la longitud permitida."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar activo

                var activo =
                    await _activoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activo == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo {codigo}."
                    );
                }

                // 2. Obtener estados permitidos

                var estadoDisponible =
                    await ObtenerParametroActivoAsync(
                        "EST_DISPONIBLE",
                        ct
                    );

                var estadoAsignado =
                    await ObtenerParametroActivoAsync(
                        "EST_ASIGNADO",
                        ct
                    );

                // 3. Validar estado actual

                if (activo.IdEstado != estadoDisponible.IdParametro &&
                    activo.IdEstado != estadoAsignado.IdParametro)
                {
                    throw new InvalidOperationException(
                        "Solo se pueden trasladar activos disponibles o asignados."
                    );
                }

                // 4. Validar ubicacion de destino y sus relaciones

                var ubicacionDestino =
                    await _ubicacionRepository.ObtenerPorIdAsync(
                        dto.IdUbicacionDestino,
                        ct
                    );

                if (ubicacionDestino == null)
                {
                    throw new KeyNotFoundException(
                        "No existe la ubicacion de destino."
                    );
                }

                if (!ubicacionDestino.Activo)
                {
                    throw new InvalidOperationException(
                        "La ubicacion de destino se encuentra inactiva."
                    );
                }

                if (ubicacionDestino.IdAreaNavigation?.Activo != true ||
                    ubicacionDestino.IdAreaNavigation?.IdServicioNavigation?.Activo != true)
                {
                    throw new InvalidOperationException(
                        "El area o servicio hospitalario de destino no existe o esta inactivo."
                    );
                }

                // 5. Impedir un traslado a la misma ubicacion

                if (activo.IdUbicacion == ubicacionDestino.IdUbicacion)
                {
                    throw new InvalidOperationException(
                        "El activo ya se encuentra en la ubicacion seleccionada."
                    );
                }

                // 6. Recuperar ubicacion de origen

                int ubicacionAnterior = activo.IdUbicacion;

                var ubicacionOrigen =
                    await _ubicacionRepository.ObtenerPorIdAsync(
                        ubicacionAnterior,
                        ct
                    );

                if (ubicacionOrigen == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo identificar la ubicacion actual del activo."
                    );
                }

                // 7. Obtener tipo de movimiento por codigo

                var movimientoTraslado =
                    await ObtenerParametroActivoAsync(
                        "MOV_TRASLADO",
                        ct
                    );

                // 8. Preparar observaciones sin perder informacion

                string observaciones =
                    $"Origen: {ubicacionOrigen.CodigoUbicacion}; " +
                    $"Destino: {ubicacionDestino.CodigoUbicacion}.";

                if (!string.IsNullOrWhiteSpace(dto.Observaciones))
                {
                    observaciones += " " + dto.Observaciones.Trim();
                }

                if (observaciones.Length > 500)
                {
                    throw new ArgumentException(
                        "Las observaciones junto con el origen y destino no pueden superar los 500 caracteres. Reduzca las observaciones."
                    );
                }

                // 9. Actualizar ubicacion sin cambiar estado ni custodia

                int estadoAnterior = activo.IdEstado;
                DateTime fechaMovimiento = DateTime.UtcNow;

                activo.IdUbicacion = ubicacionDestino.IdUbicacion;
                activo.FechaModificacion = fechaMovimiento;
                activo.IdUsuarioModificacion = idUsuarioRegistro;

                await _activoRepository.ActualizarAsync(
                    activo,
                    ct
                );

                // 10. Registrar movimiento en el historial

                var historial = new HistorialActivo
                {
                    CodigoInstitucional = activo.CodigoInstitucional,
                    IdUsuario = idUsuarioRegistro,
                    IdTipoMovimiento = movimientoTraslado.IdParametro,
                    IdTipoMantenimiento = null,
                    IdEstado = estadoAnterior,
                    IdUbicacion = ubicacionDestino.IdUbicacion,
                    FechaMovimiento = fechaMovimiento,
                    Descripcion = motivo,
                    ResponsableMantenimiento = null,
                    Costo = null,
                    Observaciones = observaciones
                };

                await _historialRepository.AgregarAsync(
                    historial,
                    ct
                );

                // 11. Auditar la ubicacion anterior y la nueva

                await RegistrarAuditoriaAsync(
                    idUsuarioRegistro,
                    "ACTIVO_FIJO",
                    activo.CodigoInstitucional,
                    "UPDATE",
                    new
                    {
                        IdUbicacion = ubicacionAnterior,
                        IdEstado = estadoAnterior
                    },
                    new
                    {
                        IdUbicacion = ubicacionDestino.IdUbicacion,
                        IdEstado = activo.IdEstado
                    },
                    ct
                );

                // 12. Auditar la creacion del movimiento

                await RegistrarAuditoriaAsync(
                    idUsuarioRegistro,
                    "HISTORIAL_ACTIVO",
                    historial.IdHistorial.ToString(),
                    "INSERT",
                    null,
                    new
                    {
                        historial.IdHistorial,
                        historial.CodigoInstitucional,
                        historial.IdUsuario,
                        historial.IdTipoMovimiento,
                        historial.IdEstado,
                        historial.IdUbicacion,
                        historial.FechaMovimiento,
                        historial.Descripcion,
                        historial.Observaciones
                    },
                    ct
                );

                return MapearRespuesta(historial);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 9. OBTENER PARAMETRO ACTIVO POR CODIGO
    // ==========================================

    private async Task<Parametro> ObtenerParametroActivoAsync(
        string codigo,
        CancellationToken cancellationToken)
    {
        var parametro =
            await _parametroRepository.ObtenerPorCodigoAsync(
                codigo,
                cancellationToken
            );

        if (parametro == null || !parametro.Activo)
        {
            throw new InvalidOperationException(
                $"No existe el parametro activo {codigo}."
            );
        }

        return parametro;
    }

    // ==========================================
    // 10. REGISTRAR AUDITORIA
    // ==========================================

    private async Task RegistrarAuditoriaAsync(
        int idUsuario,
        string nombreTabla,
        string identificador,
        string operacion,
        object? valoresAnteriores,
        object? valoresNuevos,
        CancellationToken cancellationToken)
    {
        var auditoria = new AuditoriaModificacion
        {
            IdUsuario = idUsuario,

            NombreTabla = nombreTabla,

            IdentificadorRegistro = identificador,

            TipoOperacion = operacion,

            FechaModificacion = DateTime.UtcNow,

            ValoresAnteriores = valoresAnteriores == null
                ? null
                : JsonSerializer.Serialize(
                    valoresAnteriores,
                    JsonOptions
                ),

            ValoresNuevos = valoresNuevos == null
                ? null
                : JsonSerializer.Serialize(
                    valoresNuevos,
                    JsonOptions
                )
        };

        await _auditoriaRepository.AgregarAsync(
            auditoria,
            cancellationToken
        );
    }

    // ==========================================
    // 11. MAPEAR MODELO A DTO
    // ==========================================

    private static HistorialActivoRespuestaDto MapearRespuesta(
        HistorialActivo historial)
    {
        return new HistorialActivoRespuestaDto
        {
            IdHistorial = historial.IdHistorial,

            CodigoInstitucional = historial.CodigoInstitucional,

            IdUsuario = historial.IdUsuario,

            IdTipoMovimiento = historial.IdTipoMovimiento,

            IdTipoMantenimiento = historial.IdTipoMantenimiento,

            IdEstado = historial.IdEstado,

            IdUbicacion = historial.IdUbicacion,

            FechaMovimiento = historial.FechaMovimiento,

            Descripcion = historial.Descripcion,

            ResponsableMantenimiento =
                historial.ResponsableMantenimiento,

            Costo = historial.Costo,

            Observaciones = historial.Observaciones
        };
    }
}
