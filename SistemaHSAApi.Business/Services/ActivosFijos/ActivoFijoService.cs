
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

public class ActivoFijoService : IActivoFijoService
{
    private readonly IActivoFijoRepository _activoFijoRepository;
    private readonly IParametroRepository _parametroRepository;
    private readonly IUbicacionRepository _ubicacionRepository;
    private readonly IDetalleAsignacionActivoRepository _detalleAsignacionRepository;
    private readonly IHistorialActivoRepository _historialActivoRepository;
    private readonly IAuditoriaModificacionRepository _auditoriaRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ActivoFijoService(
        IActivoFijoRepository activoFijoRepository,
        IParametroRepository parametroRepository,
        IUbicacionRepository ubicacionRepository,
        IDetalleAsignacionActivoRepository detalleAsignacionRepository,
        IHistorialActivoRepository historialActivoRepository,
        IAuditoriaModificacionRepository auditoriaRepository,
        IUnitOfWork unitOfWork)
    {
        _activoFijoRepository = activoFijoRepository;
        _parametroRepository = parametroRepository;
        _ubicacionRepository = ubicacionRepository;
        _detalleAsignacionRepository = detalleAsignacionRepository;
        _historialActivoRepository = historialActivoRepository;
        _auditoriaRepository = auditoriaRepository;
        _unitOfWork = unitOfWork;
    }

    // ==========================================
    // 1. OBTENER TODOS LOS ACTIVOS
    // ==========================================

    public async Task<IReadOnlyList<ActivoFijoRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var activos = await _activoFijoRepository.ObtenerTodosAsync(
            cancellationToken
        );

        return activos.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. BUSCAR ACTIVO POR CODIGO
    // ==========================================

    public async Task<ActivoFijoRespuestaDto?> ObtenerPorCodigoAsync(
        string codigoInstitucional,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        var activo = await _activoFijoRepository.ObtenerPorCodigoAsync(
            codigoInstitucional.Trim(),
            cancellationToken
        );

        return activo == null
            ? null
            : MapearRespuesta(activo);
    }

    // ==========================================
    // 3. REGISTRAR NUEVO ACTIVO E HISTORIAL
    // ==========================================

    public async Task<ActivoFijoRespuestaDto> CrearAsync(
        CrearActivoFijoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El usuario que registra el activo no es valido."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.CodigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.Descripcion))
        {
            throw new ArgumentException(
                "La descripcion es obligatoria."
            );
        }

        string codigo = dto.CodigoInstitucional.Trim();

        if (dto.FechaAdquisicion == default)
        {
            throw new ArgumentException(
                "La fecha de adquisicion es obligatoria."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                bool existe = await _activoFijoRepository.ExisteAsync(
                    codigo,
                    ct
                );

                if (existe)
                {
                    throw new InvalidOperationException(
                        $"Ya existe un activo con el codigo institucional {codigo}."
                    );
                }

                await ValidarReferenciasAsync(
                    dto.IdCategoria,
                    dto.IdTipoMobiliario,
                    dto.IdEstado,
                    dto.IdUbicacion,
                    dto.IdFuenteFinanciamiento,
                    ct
                );

                var movimientoAlta =
                    await _parametroRepository.ObtenerPorCodigoAsync(
                        "MOV_ALTA",
                        ct
                    );

                if (movimientoAlta == null ||
                    !movimientoAlta.Activo ||
                    movimientoAlta.IdParametroPadre != 5)
                {
                    throw new InvalidOperationException(
                        "No se encontro un parametro MOV_ALTA valido y activo."
                    );
                }

                var activo = new ActivoFijo
                {
                    CodigoInstitucional = codigo,
                    FechaAdquisicion = dto.FechaAdquisicion,
                    NumeroSerie = dto.NumeroSerie,
                    Descripcion = dto.Descripcion.Trim(),
                    Marca = dto.Marca,
                    Modelo = dto.Modelo,
                    Capacidad = dto.Capacidad,
                    IdCategoria = dto.IdCategoria,
                    IdTipoMobiliario = dto.IdTipoMobiliario,
                    IdEstado = dto.IdEstado,
                    IdUbicacion = dto.IdUbicacion,
                    IdFuenteFinanciamiento =
                        dto.IdFuenteFinanciamiento,
                    Observaciones = dto.Observaciones
                };

                await _activoFijoRepository.AgregarAsync(
                    activo,
                    ct
                );

                var historial = new HistorialActivo
                {
                    CodigoInstitucional = codigo,
                    IdUsuario = idUsuario,
                    IdTipoMovimiento = movimientoAlta.IdParametro,
                    IdEstado = activo.IdEstado,
                    IdUbicacion = activo.IdUbicacion,
                    FechaMovimiento = DateTime.UtcNow,
                    Descripcion =
                        $"Registro inicial del activo: {activo.Descripcion}",
                    Observaciones = dto.Observaciones
                };

                await _historialActivoRepository.AgregarAsync(
                    historial,
                    ct
                );

                var activoRegistrado =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activoRegistrado == null)
                {
                    throw new InvalidOperationException(
                        "El activo fue registrado, pero no pudo recuperarse."
                    );
                }

                return MapearRespuesta(activoRegistrado);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 4. ACTUALIZAR ACTIVO Y REGISTRAR AUDITORIA
    // ==========================================

    public async Task<ActivoFijoRespuestaDto> ActualizarAsync(
        string codigoInstitucional,
        ActualizarActivoFijoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio."
            );
        }

        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El usuario que modifica el activo no es valido."
            );
        }

        string codigo = codigoInstitucional.Trim();

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar activo existente

                var activoExistente =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activoExistente == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo con codigo {codigo}."
                    );
                }

                // 2. Validar datos

                if (dto.FechaAdquisicion == default)
                {
                    throw new ArgumentException(
                        "La fecha de adquisicion es obligatoria."
                    );
                }

                if (string.IsNullOrWhiteSpace(dto.Descripcion))
                {
                    throw new ArgumentException(
                        "La descripcion es obligatoria."
                    );
                }

                // La ubicacion se modifica mediante TRASLADO

                if (dto.IdUbicacion != activoExistente.IdUbicacion)
                {
                    throw new InvalidOperationException(
                        "La ubicacion debe modificarse mediante el proceso de traslado."
                    );
                }

                // El estado se modifica mediante su proceso correspondiente

                if (dto.IdEstado != activoExistente.IdEstado)
                {
                    throw new InvalidOperationException(
                        "El estado debe modificarse mediante el proceso correspondiente."
                    );
                }

                await ValidarReferenciasAsync(
                    dto.IdCategoria,
                    dto.IdTipoMobiliario,
                    dto.IdEstado,
                    dto.IdUbicacion,
                    dto.IdFuenteFinanciamiento,
                    ct
                );

                // 3. Preparar valores anteriores y nuevos

                var valoresAnteriores =
                    new Dictionary<string, object?>();

                var valoresNuevos =
                    new Dictionary<string, object?>();

                RegistrarCambio(
                    "fechaAdquisicion",
                    activoExistente.FechaAdquisicion,
                    dto.FechaAdquisicion,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "numeroSerie",
                    activoExistente.NumeroSerie,
                    dto.NumeroSerie,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "descripcion",
                    activoExistente.Descripcion,
                    dto.Descripcion.Trim(),
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "marca",
                    activoExistente.Marca,
                    dto.Marca,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "modelo",
                    activoExistente.Modelo,
                    dto.Modelo,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "capacidad",
                    activoExistente.Capacidad,
                    dto.Capacidad,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "idCategoria",
                    activoExistente.IdCategoria,
                    dto.IdCategoria,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "idTipoMobiliario",
                    activoExistente.IdTipoMobiliario,
                    dto.IdTipoMobiliario,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "idFuenteFinanciamiento",
                    activoExistente.IdFuenteFinanciamiento,
                    dto.IdFuenteFinanciamiento,
                    valoresAnteriores,
                    valoresNuevos
                );

                RegistrarCambio(
                    "observaciones",
                    activoExistente.Observaciones,
                    dto.Observaciones,
                    valoresAnteriores,
                    valoresNuevos
                );

                // 4. Evitar auditorias cuando no hay cambios

                if (valoresAnteriores.Count == 0)
                {
                    return MapearRespuesta(activoExistente);
                }

                // 5. Aplicar modificaciones

                activoExistente.FechaAdquisicion =
                    dto.FechaAdquisicion;

                activoExistente.NumeroSerie = dto.NumeroSerie;

                activoExistente.Descripcion =
                    dto.Descripcion.Trim();

                activoExistente.Marca = dto.Marca;

                activoExistente.Modelo = dto.Modelo;

                activoExistente.Capacidad = dto.Capacidad;

                activoExistente.IdCategoria = dto.IdCategoria;

                activoExistente.IdTipoMobiliario =
                    dto.IdTipoMobiliario;

                activoExistente.IdFuenteFinanciamiento =
                    dto.IdFuenteFinanciamiento;

                activoExistente.Observaciones = dto.Observaciones;

                DateTime fechaModificacion = DateTime.UtcNow;

                activoExistente.FechaModificacion =
                    fechaModificacion;

                activoExistente.IdUsuarioModificacion =
                    idUsuario;

                // 6. Actualizar activo

                await _activoFijoRepository.ActualizarAsync(
                    activoExistente,
                    ct
                );

                // 7. Crear registro de auditoria

                var auditoria = new AuditoriaModificacion
                {
                    IdUsuario = idUsuario,

                    NombreTabla = "ACTIVO_FIJO",

                    IdentificadorRegistro = codigo,

                    TipoOperacion = "UPDATE",

                    FechaModificacion = fechaModificacion,

                    ValoresAnteriores =
                        JsonSerializer.Serialize(valoresAnteriores),

                    ValoresNuevos =
                        JsonSerializer.Serialize(valoresNuevos)
                };

                await _auditoriaRepository.AgregarAsync(
                    auditoria,
                    ct
                );

                // 8. Recuperar activo actualizado

                var activoActualizado =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct
                    );

                if (activoActualizado == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar el activo actualizado."
                    );
                }

                return MapearRespuesta(activoActualizado);
            },
            cancellationToken
        );
    }


    // ==========================================
    // 5. DAR DE BAJA UN ACTIVO
    // ==========================================

    public async Task<ActivoFijoRespuestaDto> DarDeBajaAsync(
        string codigoInstitucional,
        RegistrarBajaActivoDto dto,
        int idUsuario,
        CancellationToken cancellationToken = default)
    {
        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (string.IsNullOrWhiteSpace(codigoInstitucional))
        {
            throw new ArgumentException(
                "El codigo institucional es obligatorio.");
        }

        if (idUsuario <= 0)
        {
            throw new ArgumentException(
                "El usuario que registra la baja no es valido.");
        }

        string codigo = codigoInstitucional.Trim();
        string motivo = dto.Motivo?.Trim() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(motivo))
        {
            throw new ArgumentException(
                "El motivo de la baja es obligatorio.");
        }

        // La descripcion del historial admite hasta 500 caracteres.
        // Se reserva espacio para el texto "Baja del activo: ".
        if (motivo.Length > 450)
        {
            throw new ArgumentException(
                "El motivo de la baja no puede superar los 450 caracteres.");
        }

        string? observaciones = string.IsNullOrWhiteSpace(dto.Observaciones)
            ? null
            : dto.Observaciones.Trim();

        if (observaciones?.Length > 500)
        {
            throw new ArgumentException(
                "Las observaciones no pueden superar los 500 caracteres.");
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar el activo.

                var activoExistente =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct);

                if (activoExistente == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo con codigo {codigo}.");
                }

                // 2. Impedir la baja si el activo sigue bajo custodia.

                bool tieneCustodiaVigente =
                    await _detalleAsignacionRepository.TieneCustodiaVigenteAsync(
                        codigo,
                        ct);

                if (tieneCustodiaVigente)
                {
                    throw new InvalidOperationException(
                        "No se puede dar de baja el activo porque continua entregado a un trabajador. "
                        + "Primero debe registrarse su devolucion.");
                }

                string estadoActual =
                    activoExistente.IdEstadoNavigation?.Codigo ?? string.Empty;

                if (estadoActual == "EST_BAJA")
                {
                    throw new InvalidOperationException(
                        "El activo ya se encuentra dado de baja.");
                }

                if (estadoActual == "EST_ASIGNADO")
                {
                    throw new InvalidOperationException(
                        "El activo figura como asignado. Verifique su devolucion antes de registrar la baja.");
                }

                if (estadoActual == "EST_MANTENIMIENTO")
                {
                    throw new InvalidOperationException(
                        "No se puede dar de baja un activo mientras se encuentra en mantenimiento.");
                }

                if (estadoActual != "EST_DISPONIBLE")
                {
                    throw new InvalidOperationException(
                        "Solo se pueden dar de baja activos que se encuentren disponibles.");
                }

                // 3. Recuperar y validar los parametros de baja.

                var estadoBaja =
                    await _parametroRepository.ObtenerPorCodigoAsync(
                        "EST_BAJA",
                        ct);

                if (estadoBaja == null ||
                    !estadoBaja.Activo ||
                    estadoBaja.IdParametroPadre != 3)
                {
                    throw new InvalidOperationException(
                        "No se encontro un parametro EST_BAJA valido y activo.");
                }

                var movimientoBaja =
                    await _parametroRepository.ObtenerPorCodigoAsync(
                        "MOV_BAJA",
                        ct);

                if (movimientoBaja == null ||
                    !movimientoBaja.Activo ||
                    movimientoBaja.IdParametroPadre != 5)
                {
                    throw new InvalidOperationException(
                        "No se encontro un parametro MOV_BAJA valido y activo.");
                }

                // 4. Preparar los datos de auditoria del activo.

                int estadoAnterior = activoExistente.IdEstado;
                DateTime fechaBaja = DateTime.UtcNow;

                var valoresAnterioresActivo =
                    new Dictionary<string, object?>
                    {
                        ["idEstado"] = estadoAnterior
                    };

                var valoresNuevosActivo =
                    new Dictionary<string, object?>
                    {
                        ["idEstado"] = estadoBaja.IdParametro
                    };

                // 5. Actualizar el estado del activo.

                activoExistente.IdEstado = estadoBaja.IdParametro;
                activoExistente.FechaModificacion = fechaBaja;
                activoExistente.IdUsuarioModificacion = idUsuario;

                await _activoFijoRepository.ActualizarAsync(
                    activoExistente,
                    ct);

                // 6. Registrar el movimiento de baja en el historial.

                var historial = new HistorialActivo
                {
                    CodigoInstitucional = codigo,
                    IdUsuario = idUsuario,
                    IdTipoMovimiento = movimientoBaja.IdParametro,
                    IdEstado = estadoBaja.IdParametro,
                    IdUbicacion = activoExistente.IdUbicacion,
                    FechaMovimiento = fechaBaja,
                    Descripcion = $"Baja del activo: {motivo}",
                    Observaciones = observaciones
                };

                await _historialActivoRepository.AgregarAsync(
                    historial,
                    ct);

                // 7. Registrar auditoria del cambio de estado del activo.

                var auditoriaActivo = new AuditoriaModificacion
                {
                    IdUsuario = idUsuario,
                    NombreTabla = "ACTIVO_FIJO",
                    IdentificadorRegistro = codigo,
                    TipoOperacion = "UPDATE",
                    FechaModificacion = fechaBaja,
                    ValoresAnteriores =
                        JsonSerializer.Serialize(valoresAnterioresActivo),
                    ValoresNuevos =
                        JsonSerializer.Serialize(valoresNuevosActivo)
                };

                await _auditoriaRepository.AgregarAsync(
                    auditoriaActivo,
                    ct);

                // 8. Registrar auditoria de la insercion en el historial.

                var valoresNuevosHistorial =
                    new Dictionary<string, object?>
                    {
                        ["idHistorial"] = historial.IdHistorial,
                        ["codigoInstitucional"] = historial.CodigoInstitucional,
                        ["idUsuario"] = historial.IdUsuario,
                        ["idTipoMovimiento"] = historial.IdTipoMovimiento,
                        ["idEstado"] = historial.IdEstado,
                        ["idUbicacion"] = historial.IdUbicacion,
                        ["fechaMovimiento"] = historial.FechaMovimiento,
                        ["descripcion"] = historial.Descripcion,
                        ["observaciones"] = historial.Observaciones
                    };

                var auditoriaHistorial = new AuditoriaModificacion
                {
                    IdUsuario = idUsuario,
                    NombreTabla = "HISTORIAL_ACTIVO",
                    IdentificadorRegistro =
                        historial.IdHistorial.ToString(),
                    TipoOperacion = "INSERT",
                    FechaModificacion = fechaBaja,
                    ValoresAnteriores = null,
                    ValoresNuevos =
                        JsonSerializer.Serialize(valoresNuevosHistorial)
                };

                await _auditoriaRepository.AgregarAsync(
                    auditoriaHistorial,
                    ct);

                // 9. Recuperar el activo actualizado.

                var activoActualizado =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        codigo,
                        ct);

                if (activoActualizado == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar el activo despues de registrar la baja.");
                }

                return MapearRespuesta(activoActualizado);
            },
            cancellationToken);
    }

    // ==========================================
    // 6. COMPARAR VALORES PARA AUDITORIA
    // ==========================================

    private static void RegistrarCambio<T>(
        string nombrePropiedad,
        T valorAnterior,
        T valorNuevo,
        IDictionary<string, object?> valoresAnteriores,
        IDictionary<string, object?> valoresNuevos)
    {
        if (EqualityComparer<T>.Default.Equals(
            valorAnterior,
            valorNuevo))
        {
            return;
        }

        valoresAnteriores[nombrePropiedad] = valorAnterior;

        valoresNuevos[nombrePropiedad] = valorNuevo;
    }

    // ==========================================
    // 7. VALIDAR REFERENCIAS DEL ACTIVO
    // ==========================================

    private async Task ValidarReferenciasAsync(
        int idCategoria,
        int? idTipoMobiliario,
        int idEstado,
        int idUbicacion,
        int? idFuenteFinanciamiento,
        CancellationToken cancellationToken)
    {
        await ValidarParametroActivoAsync(
            idCategoria,
            "categoria",
            cancellationToken
        );

        await ValidarParametroActivoAsync(
            idEstado,
            "estado",
            cancellationToken
        );

        if (idTipoMobiliario.HasValue)
        {
            await ValidarParametroActivoAsync(
                idTipoMobiliario.Value,
                "tipo de mobiliario",
                cancellationToken
            );
        }

        if (idFuenteFinanciamiento.HasValue)
        {
            await ValidarParametroActivoAsync(
                idFuenteFinanciamiento.Value,
                "fuente de financiamiento",
                cancellationToken
            );
        }

        var ubicacion = await _ubicacionRepository.ObtenerPorIdAsync(
            idUbicacion,
            cancellationToken
        );

        if (ubicacion == null || !ubicacion.Activo)
        {
            throw new InvalidOperationException(
                "La ubicacion seleccionada no existe o se encuentra inactiva."
            );
        }
    }

    // ==========================================
    // 8. VALIDAR PARAMETRO ACTIVO
    // ==========================================

    private async Task ValidarParametroActivoAsync(
        int idParametro,
        string tipo,
        CancellationToken cancellationToken)
    {
        var parametro = await _parametroRepository.ObtenerPorIdAsync(
            idParametro,
            cancellationToken
        );

        if (parametro == null || !parametro.Activo)
        {
            throw new InvalidOperationException(
                $"El {tipo} seleccionado no existe o se encuentra inactivo."
            );
        }
    }

    // ==========================================
    // 9. MAPEAR ENTIDAD A DTO
    // ==========================================

    private static ActivoFijoRespuestaDto MapearRespuesta(
        ActivoFijo activo)
    {
        return new ActivoFijoRespuestaDto
        {
            CodigoInstitucional = activo.CodigoInstitucional,

            TokenQr = activo.TokenQr,

            FechaAdquisicion = activo.FechaAdquisicion,

            NumeroSerie = activo.NumeroSerie,

            Descripcion = activo.Descripcion,

            Marca = activo.Marca,

            Modelo = activo.Modelo,

            Capacidad = activo.Capacidad,

            IdCategoria = activo.IdCategoria,

            Categoria = activo.IdCategoriaNavigation.Nombre,

            IdTipoMobiliario = activo.IdTipoMobiliario,

            TipoMobiliario =
                activo.IdTipoMobiliarioNavigation?.Nombre,

            IdEstado = activo.IdEstado,

            Estado = activo.IdEstadoNavigation.Nombre,

            IdUbicacion = activo.IdUbicacion,

            CodigoUbicacion =
                activo.IdUbicacionNavigation.CodigoUbicacion,

            Ubicacion =
                activo.IdUbicacionNavigation.NombreUbicacion,

            IdFuenteFinanciamiento =
                activo.IdFuenteFinanciamiento,

            FuenteFinanciamiento =
                activo.IdFuenteFinanciamientoNavigation?.Nombre,

            Observaciones = activo.Observaciones,

            FechaModificacion = activo.FechaModificacion,

            IdUsuarioModificacion =
                activo.IdUsuarioModificacion
        };
    }
}
