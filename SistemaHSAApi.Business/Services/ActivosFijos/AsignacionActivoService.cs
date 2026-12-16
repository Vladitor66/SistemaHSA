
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

public class AsignacionActivoService : IAsignacionActivoService
{
    private readonly IAsignacionActivoRepository _asignacionRepository;
    private readonly IActivoFijoRepository _activoFijoRepository;
    private readonly IDetalleAsignacionActivoRepository _detalleRepository;
    private readonly IHistorialActivoRepository _historialRepository;
    private readonly IParametroRepository _parametroRepository;
    private readonly IPersonalRepository _personalRepository;
    private readonly IAuditoriaModificacionRepository _auditoriaRepository;
    private readonly IUnitOfWork _unitOfWork;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public AsignacionActivoService(
        IAsignacionActivoRepository asignacionRepository,
        IActivoFijoRepository activoFijoRepository,
        IDetalleAsignacionActivoRepository detalleRepository,
        IHistorialActivoRepository historialRepository,
        IParametroRepository parametroRepository,
        IPersonalRepository personalRepository,
        IAuditoriaModificacionRepository auditoriaRepository,
        IUnitOfWork unitOfWork)
    {
        _asignacionRepository = asignacionRepository;
        _activoFijoRepository = activoFijoRepository;
        _detalleRepository = detalleRepository;
        _historialRepository = historialRepository;
        _parametroRepository = parametroRepository;
        _personalRepository = personalRepository;
        _auditoriaRepository = auditoriaRepository;
        _unitOfWork = unitOfWork;
    }

    // ==========================================
    // 1. OBTENER TODAS LAS ASIGNACIONES
    // ==========================================

    public async Task<IReadOnlyList<AsignacionActivoRespuestaDto>>
        ObtenerTodosAsync(
            CancellationToken cancellationToken = default)
    {
        var asignaciones =
            await _asignacionRepository.ObtenerTodosAsync(
                cancellationToken
            );

        return asignaciones.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 2. BUSCAR ASIGNACION POR ID
    // ==========================================

    public async Task<AsignacionActivoRespuestaDto?> ObtenerPorIdAsync(
        int idAsignacion,
        CancellationToken cancellationToken = default)
    {
        if (idAsignacion <= 0)
        {
            throw new ArgumentException(
                "El identificador de la asignacion no es valido."
            );
        }

        var asignacion =
            await _asignacionRepository.ObtenerPorIdAsync(
                idAsignacion,
                cancellationToken
            );

        return asignacion == null
            ? null
            : MapearRespuesta(asignacion);
    }

    // ==========================================
    // 3. BUSCAR ASIGNACION POR NUMERO
    // ==========================================

    public async Task<AsignacionActivoRespuestaDto?> ObtenerPorNumeroAsync(
        string numeroAsignacion,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(numeroAsignacion))
        {
            throw new ArgumentException(
                "El numero de asignacion es obligatorio."
            );
        }

        var asignacion =
            await _asignacionRepository.ObtenerPorNumeroAsync(
                numeroAsignacion.Trim(),
                cancellationToken
            );

        return asignacion == null
            ? null
            : MapearRespuesta(asignacion);
    }

    // ==========================================
    // 4. OBTENER ASIGNACIONES POR PERSONAL
    // ==========================================

    public async Task<IReadOnlyList<AsignacionActivoRespuestaDto>>
        ObtenerPorPersonalAsync(
            int idPersonal,
            CancellationToken cancellationToken = default)
    {
        if (idPersonal <= 0)
        {
            throw new ArgumentException(
                "El identificador del trabajador no es valido."
            );
        }

        var personal = await _personalRepository.ObtenerPorIdAsync(
            idPersonal,
            cancellationToken
        );

        if (personal == null)
        {
            throw new KeyNotFoundException(
                $"No existe el trabajador con ID {idPersonal}."
            );
        }

        var asignaciones =
            await _asignacionRepository.ObtenerPorPersonalAsync(
                idPersonal,
                cancellationToken
            );

        return asignaciones.Select(MapearRespuesta).ToList();
    }

    // ==========================================
    // 5. CREAR ASIGNACION CON SUS ACTIVOS
    // ==========================================

    public async Task<AsignacionActivoRespuestaDto> CrearAsync(
        CrearAsignacionActivoDto dto,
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
                "El usuario que registra la asignacion no es valido."
            );
        }

        if (dto.IdPersonal <= 0)
        {
            throw new ArgumentException(
                "Debe seleccionar un trabajador valido."
            );
        }

        if (string.IsNullOrWhiteSpace(dto.NumeroAsignacion))
        {
            throw new ArgumentException(
                "El numero de asignacion es obligatorio."
            );
        }

        if (dto.FechaAsignacion == default)
        {
            throw new ArgumentException(
                "La fecha de asignacion es obligatoria."
            );
        }

        if (dto.Detalles == null || dto.Detalles.Count == 0)
        {
            throw new ArgumentException(
                "La asignacion debe contener al menos un activo."
            );
        }

        string numero = dto.NumeroAsignacion.Trim();

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Comprobar que el trabajador exista

                var personal =
                    await _personalRepository.ObtenerPorIdAsync(
                        dto.IdPersonal,
                        ct
                    );

                if (personal == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el trabajador con ID {dto.IdPersonal}."
                    );
                }

                // 2. Verificar numero de asignacion

                bool existeNumero =
                    await _asignacionRepository.ExisteNumeroAsync(
                        numero,
                        null,
                        ct
                    );

                if (existeNumero)
                {
                    throw new InvalidOperationException(
                        $"Ya existe la asignacion {numero}."
                    );
                }

                // 3. Obtener grupos de parametros

                var grupoEstadoActivo =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ACTIVO",
                        ct
                    );

                var grupoMovimiento =
                    await ObtenerGrupoParametroAsync(
                        "TIPO_MOVIMIENTO",
                        ct
                    );

                var grupoEstadoAsignacion =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ASIGNACION",
                        ct
                    );

                var grupoEstadoDetalle =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_DETALLE",
                        ct
                    );

                // 4. Obtener estados de los activos

                var estadoDisponible =
                    await ObtenerParametroHijoAsync(
                        "EST_DISPONIBLE",
                        grupoEstadoActivo,
                        ct
                    );

                var estadoAsignado =
                    await ObtenerParametroHijoAsync(
                        "EST_ASIGNADO",
                        grupoEstadoActivo,
                        ct
                    );

                // 5. Obtener estados de asignacion

                var estadoBorrador =
                    await ObtenerParametroHijoAsync(
                        "ASG_BORRADOR",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoEntregada =
                    await ObtenerParametroHijoAsync(
                        "ASG_ENTREGADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                // 6. Obtener estados de detalle

                var detallePendiente =
                    await ObtenerParametroHijoAsync(
                        "DET_PENDIENTE",
                        grupoEstadoDetalle,
                        ct
                    );

                var detalleEntregado =
                    await ObtenerParametroHijoAsync(
                        "DET_ENTREGADO",
                        grupoEstadoDetalle,
                        ct
                    );

                // 7. Obtener movimiento de asignacion

                var movimientoAsignacion =
                    await ObtenerParametroHijoAsync(
                        "MOV_ASIGNACION",
                        grupoMovimiento,
                        ct
                    );

                // 8. Determinar estado solicitado

                string estadoSolicitado =
                    dto.EstadoAsignacion.Trim();

                bool esBorrador = string.Equals(
                    estadoSolicitado,
                    estadoBorrador.Codigo,
                    StringComparison.OrdinalIgnoreCase
                );

                bool esEntregada = string.Equals(
                    estadoSolicitado,
                    estadoEntregada.Codigo,
                    StringComparison.OrdinalIgnoreCase
                );

                if (!esBorrador && !esEntregada)
                {
                    throw new ArgumentException(
                        "La nueva asignacion solamente puede crearse en estado ASG_BORRADOR o ASG_ENTREGADA."
                    );
                }

                // 9. Validar activos y evitar duplicados

                var codigos = new HashSet<string>(
                    StringComparer.OrdinalIgnoreCase
                );

                var activosValidados = new List<ActivoFijo>();

                foreach (var detalleDto in dto.Detalles)
                {
                    if (string.IsNullOrWhiteSpace(
                        detalleDto.CodigoInstitucional))
                    {
                        throw new ArgumentException(
                            "Todos los detalles deben tener un codigo institucional."
                        );
                    }

                    string codigo =
                        detalleDto.CodigoInstitucional.Trim();

                    if (!codigos.Add(codigo))
                    {
                        throw new InvalidOperationException(
                            $"El activo {codigo} esta repetido."
                        );
                    }

                    if (detalleDto.FechaDevolucionPrevista.HasValue &&
                        detalleDto.FechaDevolucionPrevista.Value.Date <
                        dto.FechaAsignacion.Date)
                    {
                        throw new ArgumentException(
                            $"La fecha prevista de devolucion del activo {codigo} es invalida."
                        );
                    }

                    var activo =
                        await _activoFijoRepository.ObtenerPorCodigoAsync(
                            codigo,
                            ct
                        );

                    if (activo == null)
                    {
                        throw new KeyNotFoundException(
                            $"No existe el activo {codigo}."
                        );
                    }

                    if (activo.IdEstado != estadoDisponible.IdParametro)
                    {
                        throw new InvalidOperationException(
                            $"El activo {codigo} no se encuentra disponible."
                        );
                    }

                    bool tieneCustodia =
                        await _detalleRepository.TieneCustodiaVigenteAsync(
                            codigo,
                            ct
                        );

                    if (tieneCustodia)
                    {
                        throw new InvalidOperationException(
                            $"El activo {codigo} ya tiene una custodia vigente."
                        );
                    }

                    activosValidados.Add(activo);
                }

                // 10. Construir detalles de asignacion

                var detalles = dto.Detalles.Select(d =>
                    new DetalleAsignacionActivo
                    {
                        CodigoInstitucional =
                            d.CodigoInstitucional.Trim(),

                        FechaDevolucionPrevista =
                            d.FechaDevolucionPrevista,

                        FechaDevolucion = null,

                        IdUsuarioDevolucion = null,

                        IdUsuarioRegistro = idUsuarioRegistro,

                        EstadoDetalle = esEntregada
                            ? detalleEntregado.Codigo
                            : detallePendiente.Codigo,

                        Observaciones =
                            string.IsNullOrWhiteSpace(d.Observaciones)
                                ? null
                                : d.Observaciones.Trim()
                    }).ToList();

                // 11. Construir cabecera

                var asignacion = new AsignacionActivo
                {
                    NumeroAsignacion = numero,

                    IdPersonal = dto.IdPersonal,

                    IdUsuarioRegistro = idUsuarioRegistro,

                    FechaAsignacion = dto.FechaAsignacion,

                    FechaActa = dto.FechaActa,

                    NumeroActa = dto.NumeroActa,

                    ArchivoActaPdf = dto.ArchivoActaPdf,

                    EstadoAsignacion = esEntregada
                        ? estadoEntregada.Codigo
                        : estadoBorrador.Codigo,

                    Observaciones =
                        string.IsNullOrWhiteSpace(dto.Observaciones)
                            ? null
                            : dto.Observaciones.Trim(),

                    DetalleAsignacionActivos = detalles
                };

                // 12. Registrar cabecera y detalles

                await _asignacionRepository.AgregarAsync(
                    asignacion,
                    ct
                );

                // 12.1. Auditar la creacion de cada detalle

                foreach (var detalle in detalles)
                {
                    await RegistrarAuditoriaAsync(
                        idUsuarioRegistro,
                        "DETALLE_ASIGNACION_ACTIVO",
                        detalle.IdDetalleAsignacion.ToString(),
                        "INSERT",
                        null,
                        new
                        {
                            detalle.IdDetalleAsignacion,
                            detalle.IdAsignacion,
                            detalle.CodigoInstitucional,
                            detalle.FechaDevolucionPrevista,
                            detalle.EstadoDetalle,
                            detalle.IdUsuarioRegistro
                        },
                        ct
                    );
                }

                // 13. Si la asignacion es entregada,
                // actualizar activos y generar historial

                if (esEntregada)
                {
                    DateTime fechaMovimiento = DateTime.UtcNow;

                    foreach (var activo in activosValidados)
                    {
                        int estadoAnterior = activo.IdEstado;

                        activo.IdEstado = estadoAsignado.IdParametro;

                        activo.FechaModificacion = fechaMovimiento;

                        activo.IdUsuarioModificacion =
                            idUsuarioRegistro;

                        await _activoFijoRepository.ActualizarAsync(
                            activo,
                            ct
                        );

                        var historial = new HistorialActivo
                        {
                            CodigoInstitucional =
                                activo.CodigoInstitucional,

                            IdUsuario = idUsuarioRegistro,

                            IdTipoMovimiento =
                                movimientoAsignacion.IdParametro,

                            IdEstado = estadoAsignado.IdParametro,

                            IdUbicacion = activo.IdUbicacion,

                            FechaMovimiento = fechaMovimiento,

                            Descripcion =
                                $"Asignacion {numero} al trabajador {personal.Nombres} {personal.Apellidos}.",

                            Observaciones =
                                $"Activo entregado mediante la asignacion {numero}."
                        };

                        await _historialRepository.AgregarAsync(
                            historial,
                            ct
                        );

                        await RegistrarAuditoriaAsync(
                            idUsuarioRegistro,
                            "ACTIVO_FIJO",
                            activo.CodigoInstitucional,
                            "UPDATE",
                            new
                            {
                                IdEstado = estadoAnterior
                            },
                            new
                            {
                                IdEstado = estadoAsignado.IdParametro
                            },
                            ct
                        );
                    }
                }

                // 14. Registrar auditoria de la asignacion

                await RegistrarAuditoriaAsync(
                    idUsuarioRegistro,
                    "ASIGNACION_ACTIVO",
                    numero,
                    "INSERT",
                    null,
                    new
                    {
                        asignacion.IdAsignacion,
                        asignacion.NumeroAsignacion,
                        asignacion.IdPersonal,
                        asignacion.EstadoAsignacion,
                        CodigosActivos = codigos.ToList()
                    },
                    ct
                );

                // 15. Recuperar asignacion registrada

                var registrada =
                    await _asignacionRepository.ObtenerPorIdAsync(
                        asignacion.IdAsignacion,
                        ct
                    );

                if (registrada == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar la asignacion registrada."
                    );
                }

                return MapearRespuesta(registrada);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 6. ACTUALIZAR DATOS GENERALES
    // ==========================================

    public async Task<AsignacionActivoRespuestaDto> ActualizarAsync(
        int idAsignacion,
        ActualizarAsignacionActivoDto dto,
        int idUsuarioModificacion,
        CancellationToken cancellationToken = default)
    {
        if (idAsignacion <= 0)
        {
            throw new ArgumentException(
                "El identificador de la asignacion no es valido."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuarioModificacion <= 0)
        {
            throw new ArgumentException(
                "El usuario que modifica no es valido."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar asignacion

                var asignacion =
                    await _asignacionRepository.ObtenerPorIdAsync(
                        idAsignacion,
                        ct
                    );

                if (asignacion == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe la asignacion con ID {idAsignacion}."
                    );
                }

                // 2. Obtener grupo y estados de asignacion

                var grupoEstadoAsignacion =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ASIGNACION",
                        ct
                    );

                var estadoBorrador =
                    await ObtenerParametroHijoAsync(
                        "ASG_BORRADOR",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoEntregada =
                    await ObtenerParametroHijoAsync(
                        "ASG_ENTREGADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoParcial =
                    await ObtenerParametroHijoAsync(
                        "ASG_PARCIAL",
                        grupoEstadoAsignacion,
                        ct
                    );

                // 3. Permitir cambios documentales solamente en
                // borrador, entregada o parcialmente devuelta

                bool permiteModificar =
                    string.Equals(
                        asignacion.EstadoAsignacion,
                        estadoBorrador.Codigo,
                        StringComparison.OrdinalIgnoreCase
                    )
                    ||
                    string.Equals(
                        asignacion.EstadoAsignacion,
                        estadoEntregada.Codigo,
                        StringComparison.OrdinalIgnoreCase
                    )
                    ||
                    string.Equals(
                        asignacion.EstadoAsignacion,
                        estadoParcial.Codigo,
                        StringComparison.OrdinalIgnoreCase
                    );

                if (!permiteModificar)
                {
                    throw new InvalidOperationException(
                        "No se pueden modificar los datos de una asignacion finalizada o anulada."
                    );
                }

                // 4. Normalizar los datos documentales

                string? numeroActa =
                    string.IsNullOrWhiteSpace(dto.NumeroActa)
                        ? null
                        : dto.NumeroActa.Trim();

                string? archivoActaPdf =
                    string.IsNullOrWhiteSpace(dto.ArchivoActaPdf)
                        ? null
                        : dto.ArchivoActaPdf.Trim();

                string? observaciones =
                    string.IsNullOrWhiteSpace(dto.Observaciones)
                        ? null
                        : dto.Observaciones.Trim();

                // 5. Comparar valores anteriores y nuevos

                var anteriores = new Dictionary<string, object?>();

                var nuevos = new Dictionary<string, object?>();

                RegistrarCambio(
                    "fechaActa",
                    asignacion.FechaActa,
                    dto.FechaActa,
                    anteriores,
                    nuevos
                );

                RegistrarCambio(
                    "numeroActa",
                    asignacion.NumeroActa,
                    numeroActa,
                    anteriores,
                    nuevos
                );

                RegistrarCambio(
                    "archivoActaPdf",
                    asignacion.ArchivoActaPdf,
                    archivoActaPdf,
                    anteriores,
                    nuevos
                );

                RegistrarCambio(
                    "observaciones",
                    asignacion.Observaciones,
                    observaciones,
                    anteriores,
                    nuevos
                );

                // 6. Si no hay cambios, no actualizar ni auditar

                if (anteriores.Count == 0)
                {
                    return MapearRespuesta(asignacion);
                }

                // 7. Aplicar solamente cambios documentales

                asignacion.FechaActa = dto.FechaActa;
                asignacion.NumeroActa = numeroActa;
                asignacion.ArchivoActaPdf = archivoActaPdf;
                asignacion.Observaciones = observaciones;

                asignacion.IdUsuarioModificacion =
                    idUsuarioModificacion;

                asignacion.FechaModificacion = DateTime.UtcNow;

                // 8. Guardar cambios

                await _asignacionRepository.ActualizarAsync(
                    asignacion,
                    ct
                );

                // 9. Registrar auditoria documental

                await RegistrarAuditoriaAsync(
                    idUsuarioModificacion,
                    "ASIGNACION_ACTIVO",
                    asignacion.NumeroAsignacion,
                    "UPDATE",
                    anteriores,
                    nuevos,
                    ct
                );

                // 10. Recuperar asignacion actualizada

                var actualizada =
                    await _asignacionRepository.ObtenerPorIdAsync(
                        idAsignacion,
                        ct
                    );

                if (actualizada == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar la asignacion actualizada."
                    );
                }

                return MapearRespuesta(actualizada);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 7. CAMBIAR ESTADO DE ASIGNACION
    // ==========================================

    public async Task CambiarEstadoAsync(
        int idAsignacion,
        string estado,
        int idUsuarioModificacion,
        CancellationToken cancellationToken = default)
    {
        if (idAsignacion <= 0)
        {
            throw new ArgumentException(
                "El identificador de la asignacion no es valido."
            );
        }

        if (string.IsNullOrWhiteSpace(estado))
        {
            throw new ArgumentException(
                "El estado es obligatorio."
            );
        }

        if (idUsuarioModificacion <= 0)
        {
            throw new ArgumentException(
                "El usuario que modifica no es valido."
            );
        }

        await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                var asignacion =
                    await _asignacionRepository.ObtenerPorIdAsync(
                        idAsignacion,
                        ct
                    );

                if (asignacion == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe la asignacion con ID {idAsignacion}."
                    );
                }

                var grupoEstadoAsignacion =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ASIGNACION",
                        ct
                    );

                var estadoBorrador =
                    await ObtenerParametroHijoAsync(
                        "ASG_BORRADOR",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoEntregada =
                    await ObtenerParametroHijoAsync(
                        "ASG_ENTREGADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoAnulada =
                    await ObtenerParametroHijoAsync(
                        "ASG_ANULADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoDestino =
                    await ObtenerParametroHijoAsync(
                        estado.Trim(),
                        grupoEstadoAsignacion,
                        ct
                    );

                if (asignacion.EstadoAsignacion ==
                    estadoDestino.Codigo)
                {
                    return true;
                }

                // Solo se permiten transiciones desde borrador

                if (asignacion.EstadoAsignacion !=
                    estadoBorrador.Codigo)
                {
                    throw new InvalidOperationException(
                        "Solo se pueden cambiar manualmente las asignaciones que se encuentran en estado borrador."
                    );
                }

                bool entregar = string.Equals(
                    estadoDestino.Codigo,
                    estadoEntregada.Codigo,
                    StringComparison.OrdinalIgnoreCase
                );

                bool anular = string.Equals(
                    estadoDestino.Codigo,
                    estadoAnulada.Codigo,
                    StringComparison.OrdinalIgnoreCase
                );

                if (!entregar && !anular)
                {
                    throw new InvalidOperationException(
                        "Desde borrador solamente se permite entregar o anular la asignacion."
                    );
                }

                var detalles =
                    await _detalleRepository.ObtenerPorAsignacionAsync(
                        idAsignacion,
                        ct
                    );

                if (detalles.Count == 0)
                {
                    throw new InvalidOperationException(
                        "La asignacion no contiene activos."
                    );
                }

                var grupoEstadoDetalle =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_DETALLE",
                        ct
                    );

                var detallePendiente =
                    await ObtenerParametroHijoAsync(
                        "DET_PENDIENTE",
                        grupoEstadoDetalle,
                        ct
                    );

                var detalleEntregado =
                    await ObtenerParametroHijoAsync(
                        "DET_ENTREGADO",
                        grupoEstadoDetalle,
                        ct
                    );

                var detalleAnulado =
                    await ObtenerParametroHijoAsync(
                        "DET_ANULADO",
                        grupoEstadoDetalle,
                        ct
                    );

                if (detalles.Any(d =>
                    d.EstadoDetalle != detallePendiente.Codigo))
                {
                    throw new InvalidOperationException(
                        "Los detalles de la asignacion no se encuentran todos pendientes."
                    );
                }

                if (entregar)
                {
                    var grupoEstadoActivo =
                        await ObtenerGrupoParametroAsync(
                            "ESTADO_ACTIVO",
                            ct
                        );

                    var estadoDisponible =
                        await ObtenerParametroHijoAsync(
                            "EST_DISPONIBLE",
                            grupoEstadoActivo,
                            ct
                        );

                    var estadoAsignado =
                        await ObtenerParametroHijoAsync(
                            "EST_ASIGNADO",
                            grupoEstadoActivo,
                            ct
                        );

                    var grupoMovimiento =
                        await ObtenerGrupoParametroAsync(
                            "TIPO_MOVIMIENTO",
                            ct
                        );

                    var movimientoAsignacion =
                        await ObtenerParametroHijoAsync(
                            "MOV_ASIGNACION",
                            grupoMovimiento,
                            ct
                        );

                    var activos = new List<ActivoFijo>();

                    // Validar todos antes de modificar alguno

                    foreach (var detalle in detalles)
                    {
                        var activo =
                            await _activoFijoRepository.ObtenerPorCodigoAsync(
                                detalle.CodigoInstitucional,
                                ct
                            );

                        if (activo == null)
                        {
                            throw new KeyNotFoundException(
                                $"No existe el activo {detalle.CodigoInstitucional}."
                            );
                        }

                        if (activo.IdEstado != estadoDisponible.IdParametro)
                        {
                            throw new InvalidOperationException(
                                $"El activo {activo.CodigoInstitucional} no se encuentra disponible."
                            );
                        }

                        bool tieneCustodia =
                            await _detalleRepository.TieneCustodiaVigenteAsync(
                                activo.CodigoInstitucional,
                                ct
                            );

                        if (tieneCustodia)
                        {
                            throw new InvalidOperationException(
                                $"El activo {activo.CodigoInstitucional} ya tiene una custodia vigente."
                            );
                        }

                        activos.Add(activo);
                    }

                    DateTime fechaMovimiento = DateTime.UtcNow;

                    for (int i = 0; i < detalles.Count; i++)
                    {
                        var detalle = detalles[i];
                        var activo = activos[i];

                        // Guardar estado anterior del detalle

                        string estadoDetalleAnterior =
                            detalle.EstadoDetalle;

                        detalle.EstadoDetalle =
                            detalleEntregado.Codigo;

                        detalle.IdUsuarioModificacion =
                            idUsuarioModificacion;

                        detalle.FechaModificacion =
                            fechaMovimiento;

                        await _detalleRepository.ActualizarAsync(
                            detalle,
                            ct
                        );

                        // NUEVO: auditar modificacion del detalle

                        await RegistrarAuditoriaAsync(
                            idUsuarioModificacion,
                            "DETALLE_ASIGNACION_ACTIVO",
                            detalle.IdDetalleAsignacion.ToString(),
                            "UPDATE",
                            new
                            {
                                EstadoDetalle = estadoDetalleAnterior
                            },
                            new
                            {
                                EstadoDetalle = detalleEntregado.Codigo
                            },
                            ct
                        );

                        // Actualizar estado del activo

                        activo.IdEstado = estadoAsignado.IdParametro;

                        activo.IdUsuarioModificacion =
                            idUsuarioModificacion;

                        activo.FechaModificacion =
                            fechaMovimiento;

                        await _activoFijoRepository.ActualizarAsync(
                            activo,
                            ct
                        );

                        var historial = new HistorialActivo
                        {
                            CodigoInstitucional =
                                activo.CodigoInstitucional,

                            IdUsuario = idUsuarioModificacion,

                            IdTipoMovimiento =
                                movimientoAsignacion.IdParametro,

                            IdEstado = estadoAsignado.IdParametro,

                            IdUbicacion = activo.IdUbicacion,

                            FechaMovimiento = fechaMovimiento,

                            Descripcion =
                                $"Entrega de activo mediante asignacion {asignacion.NumeroAsignacion}.",

                            Observaciones =
                                "Confirmacion de asignacion."
                        };

                        await _historialRepository.AgregarAsync(
                            historial,
                            ct
                        );

                        await RegistrarAuditoriaAsync(
                            idUsuarioModificacion,
                            "ACTIVO_FIJO",
                            activo.CodigoInstitucional,
                            "UPDATE",
                            new
                            {
                                IdEstado = estadoDisponible.IdParametro
                            },
                            new
                            {
                                IdEstado = estadoAsignado.IdParametro
                            },
                            ct
                        );
                    }
                }
                else
                {
                    // Anular detalles pendientes

                    foreach (var detalle in detalles)
                    {
                        string estadoDetalleAnterior =
                            detalle.EstadoDetalle;

                        detalle.EstadoDetalle =
                            detalleAnulado.Codigo;

                        detalle.IdUsuarioModificacion =
                            idUsuarioModificacion;

                        detalle.FechaModificacion =
                            DateTime.UtcNow;

                        await _detalleRepository.ActualizarAsync(
                            detalle,
                            ct
                        );

                        // NUEVO: auditar anulacion del detalle

                        await RegistrarAuditoriaAsync(
                            idUsuarioModificacion,
                            "DETALLE_ASIGNACION_ACTIVO",
                            detalle.IdDetalleAsignacion.ToString(),
                            "UPDATE",
                            new
                            {
                                EstadoDetalle = estadoDetalleAnterior
                            },
                            new
                            {
                                EstadoDetalle = detalleAnulado.Codigo
                            },
                            ct
                        );
                    }
                }

                string estadoAnterior = asignacion.EstadoAsignacion;

                asignacion.EstadoAsignacion =
                    estadoDestino.Codigo;

                asignacion.IdUsuarioModificacion =
                    idUsuarioModificacion;

                asignacion.FechaModificacion =
                    DateTime.UtcNow;

                await _asignacionRepository.ActualizarAsync(
                    asignacion,
                    ct
                );

                await RegistrarAuditoriaAsync(
                    idUsuarioModificacion,
                    "ASIGNACION_ACTIVO",
                    asignacion.NumeroAsignacion,
                    "UPDATE",
                    new
                    {
                        EstadoAsignacion = estadoAnterior
                    },
                    new
                    {
                        EstadoAsignacion = estadoDestino.Codigo
                    },
                    ct
                );

                return true;
            },
            cancellationToken
        );
    }

    // ==========================================
    // 8. REGISTRAR DEVOLUCION INDIVIDUAL
    // ==========================================

    public async Task<DetalleAsignacionActivoRespuestaDto>
        RegistrarDevolucionAsync(
            int idDetalleAsignacion,
            RegistrarDevolucionActivoDto dto,
            int idUsuarioDevolucion,
            CancellationToken cancellationToken = default)
    {
        if (idDetalleAsignacion <= 0)
        {
            throw new ArgumentException(
                "El identificador del detalle no es valido."
            );
        }

        if (dto == null)
        {
            throw new ArgumentNullException(nameof(dto));
        }

        if (idUsuarioDevolucion <= 0)
        {
            throw new ArgumentException(
                "El usuario que recibe la devolucion no es valido."
            );
        }

        if (dto.FechaDevolucion == default)
        {
            throw new ArgumentException(
                "La fecha de devolucion es obligatoria."
            );
        }

        return await _unitOfWork.ExecuteInTransactionAsync(
            async ct =>
            {
                // 1. Recuperar detalle

                var detalle =
                    await _detalleRepository.ObtenerPorIdAsync(
                        idDetalleAsignacion,
                        ct
                    );

                if (detalle == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el detalle con ID {idDetalleAsignacion}."
                    );
                }

                // 2. Obtener parametros de detalle

                var grupoEstadoDetalle =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_DETALLE",
                        ct
                    );

                var detalleEntregado =
                    await ObtenerParametroHijoAsync(
                        "DET_ENTREGADO",
                        grupoEstadoDetalle,
                        ct
                    );

                var detalleDevuelto =
                    await ObtenerParametroHijoAsync(
                        "DET_DEVUELTO",
                        grupoEstadoDetalle,
                        ct
                    );

                if (detalle.EstadoDetalle != detalleEntregado.Codigo ||
                    detalle.FechaDevolucion.HasValue)
                {
                    throw new InvalidOperationException(
                        "El activo ya fue devuelto o no se encuentra entregado."
                    );
                }

                // 3. Validar asignacion relacionada

                var asignacion = detalle.IdAsignacionNavigation;

                if (asignacion == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar la asignacion relacionada."
                    );
                }

                if (dto.FechaDevolucion <
                    asignacion.FechaAsignacion)
                {
                    throw new ArgumentException(
                        "La fecha de devolucion no puede ser anterior a la asignacion."
                    );
                }

                var grupoEstadoAsignacion =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ASIGNACION",
                        ct
                    );

                var estadoEntregada =
                    await ObtenerParametroHijoAsync(
                        "ASG_ENTREGADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoParcial =
                    await ObtenerParametroHijoAsync(
                        "ASG_PARCIAL",
                        grupoEstadoAsignacion,
                        ct
                    );

                var estadoFinalizada =
                    await ObtenerParametroHijoAsync(
                        "ASG_FINALIZADA",
                        grupoEstadoAsignacion,
                        ct
                    );

                if (asignacion.EstadoAsignacion != estadoEntregada.Codigo &&
                    asignacion.EstadoAsignacion != estadoParcial.Codigo)
                {
                    throw new InvalidOperationException(
                        "La asignacion no se encuentra en un estado que permita devoluciones."
                    );
                }

                // 4. Recuperar activo

                var activo =
                    await _activoFijoRepository.ObtenerPorCodigoAsync(
                        detalle.CodigoInstitucional,
                        ct
                    );

                if (activo == null)
                {
                    throw new KeyNotFoundException(
                        $"No existe el activo {detalle.CodigoInstitucional}."
                    );
                }

                // 5. Obtener estados y movimiento

                var grupoEstadoActivo =
                    await ObtenerGrupoParametroAsync(
                        "ESTADO_ACTIVO",
                        ct
                    );

                var estadoDisponible =
                    await ObtenerParametroHijoAsync(
                        "EST_DISPONIBLE",
                        grupoEstadoActivo,
                        ct
                    );

                var estadoAsignado =
                    await ObtenerParametroHijoAsync(
                        "EST_ASIGNADO",
                        grupoEstadoActivo,
                        ct
                    );

                if (activo.IdEstado != estadoAsignado.IdParametro)
                {
                    throw new InvalidOperationException(
                        "El estado actual del activo no corresponde a una asignacion vigente."
                    );
                }

                var grupoMovimiento =
                    await ObtenerGrupoParametroAsync(
                        "TIPO_MOVIMIENTO",
                        ct
                    );

                var movimientoDevolucion =
                    await ObtenerParametroHijoAsync(
                        "MOV_DEVOLUCION",
                        grupoMovimiento,
                        ct
                    );

                // 6. Registrar devolucion del detalle

                DateTime fechaMovimiento =
                    dto.FechaDevolucion;

                await _detalleRepository.RegistrarDevolucionAsync(
                    idDetalleAsignacion,
                    idUsuarioDevolucion,
                    fechaMovimiento,
                    ct
                );

                // 7. Actualizar estado del activo

                activo.IdEstado = estadoDisponible.IdParametro;

                activo.FechaModificacion = DateTime.UtcNow;

                activo.IdUsuarioModificacion =
                    idUsuarioDevolucion;

                await _activoFijoRepository.ActualizarAsync(
                    activo,
                    ct
                );

                // 8. Registrar movimiento en historial

                var historial = new HistorialActivo
                {
                    CodigoInstitucional =
                        activo.CodigoInstitucional,

                    IdUsuario = idUsuarioDevolucion,

                    IdTipoMovimiento =
                        movimientoDevolucion.IdParametro,

                    IdEstado = estadoDisponible.IdParametro,

                    IdUbicacion = activo.IdUbicacion,

                    FechaMovimiento = fechaMovimiento,

                    Descripcion =
                        $"Devolucion del activo de la asignacion {asignacion.NumeroAsignacion}.",

                    Observaciones =
                        $"Devolucion del activo {activo.CodigoInstitucional}."
                };

                await _historialRepository.AgregarAsync(
                    historial,
                    ct
                );

                // 9. Comprobar si quedan activos entregados

                var detalles =
                    await _detalleRepository.ObtenerPorAsignacionAsync(
                        asignacion.IdAsignacion,
                        ct
                    );

                bool quedanEntregados = detalles.Any(d =>
                    d.EstadoDetalle == detalleEntregado.Codigo &&
                    d.FechaDevolucion == null
                );

                // 10. Actualizar estado de la asignacion

                string estadoAnterior =
                    asignacion.EstadoAsignacion;

                asignacion.EstadoAsignacion = quedanEntregados
                    ? estadoParcial.Codigo
                    : estadoFinalizada.Codigo;

                asignacion.IdUsuarioModificacion =
                    idUsuarioDevolucion;

                asignacion.FechaModificacion =
                    DateTime.UtcNow;

                await _asignacionRepository.ActualizarAsync(
                    asignacion,
                    ct
                );

                // 11. Registrar auditorias

                await RegistrarAuditoriaAsync(
                    idUsuarioDevolucion,
                    "DETALLE_ASIGNACION_ACTIVO",
                    idDetalleAsignacion.ToString(),
                    "UPDATE",
                    new
                    {
                        EstadoDetalle = detalleEntregado.Codigo,
                        FechaDevolucion = (DateTime?)null
                    },
                    new
                    {
                        EstadoDetalle = detalleDevuelto.Codigo,
                        FechaDevolucion = fechaMovimiento
                    },
                    ct
                );

                await RegistrarAuditoriaAsync(
                    idUsuarioDevolucion,
                    "ACTIVO_FIJO",
                    activo.CodigoInstitucional,
                    "UPDATE",
                    new
                    {
                        IdEstado = estadoAsignado.IdParametro
                    },
                    new
                    {
                        IdEstado = estadoDisponible.IdParametro
                    },
                    ct
                );

                await RegistrarAuditoriaAsync(
                    idUsuarioDevolucion,
                    "ASIGNACION_ACTIVO",
                    asignacion.NumeroAsignacion,
                    "UPDATE",
                    new
                    {
                        EstadoAsignacion = estadoAnterior
                    },
                    new
                    {
                        EstadoAsignacion = asignacion.EstadoAsignacion
                    },
                    ct
                );

                // 12. Recuperar detalle actualizado

                var actualizado =
                    await _detalleRepository.ObtenerPorIdAsync(
                        idDetalleAsignacion,
                        ct
                    );

                if (actualizado == null)
                {
                    throw new InvalidOperationException(
                        "No se pudo recuperar la devolucion registrada."
                    );
                }

                return MapearDetalleRespuesta(actualizado);
            },
            cancellationToken
        );
    }

    // ==========================================
    // 9. OBTENER GRUPO DE PARAMETROS
    // ==========================================

    private async Task<Parametro> ObtenerGrupoParametroAsync(
        string codigo,
        CancellationToken cancellationToken)
    {
        var grupo =
            await _parametroRepository.ObtenerPorCodigoAsync(
                codigo,
                cancellationToken
            );

        if (grupo == null ||
            !grupo.Activo ||
            grupo.IdParametroPadre.HasValue)
        {
            throw new InvalidOperationException(
                $"No existe el grupo de parametros activo {codigo}."
            );
        }

        return grupo;
    }

    // ==========================================
    // 10. OBTENER PARAMETRO HIJO
    // ==========================================

    private async Task<Parametro> ObtenerParametroHijoAsync(
        string codigo,
        Parametro grupo,
        CancellationToken cancellationToken)
    {
        var parametro =
            await _parametroRepository.ObtenerPorCodigoAsync(
                codigo,
                cancellationToken
            );

        if (parametro == null ||
            !parametro.Activo ||
            parametro.IdParametroPadre != grupo.IdParametro)
        {
            throw new InvalidOperationException(
                $"El parametro {codigo} no existe, esta inactivo o no pertenece al grupo {grupo.Codigo}."
            );
        }

        return parametro;
    }

    // ==========================================
    // 11. REGISTRAR AUDITORIA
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
    // 12. COMPARAR CAMBIOS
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
    // 13. MAPEAR ASIGNACION A DTO
    // ==========================================

    private static AsignacionActivoRespuestaDto MapearRespuesta(
        AsignacionActivo asignacion)
    {
        return new AsignacionActivoRespuestaDto
        {
            IdAsignacion = asignacion.IdAsignacion,

            NumeroAsignacion = asignacion.NumeroAsignacion,

            IdPersonal = asignacion.IdPersonal,

            IdUsuarioRegistro = asignacion.IdUsuarioRegistro,

            FechaAsignacion = asignacion.FechaAsignacion,

            FechaActa = asignacion.FechaActa,

            NumeroActa = asignacion.NumeroActa,

            ArchivoActaPdf = asignacion.ArchivoActaPdf,

            EstadoAsignacion = asignacion.EstadoAsignacion,

            Observaciones = asignacion.Observaciones,

            FechaModificacion = asignacion.FechaModificacion,

            IdUsuarioModificacion =
                asignacion.IdUsuarioModificacion,

            Detalles = asignacion.DetalleAsignacionActivos
                .Select(MapearDetalleRespuesta)
                .ToList()
        };
    }

    // ==========================================
    // 14. MAPEAR DETALLE A DTO
    // ==========================================

    private static DetalleAsignacionActivoRespuestaDto
        MapearDetalleRespuesta(
            DetalleAsignacionActivo detalle)
    {
        return new DetalleAsignacionActivoRespuestaDto
        {
            IdDetalleAsignacion =
                detalle.IdDetalleAsignacion,

            IdAsignacion =
                detalle.IdAsignacion,

            CodigoInstitucional =
                detalle.CodigoInstitucional,

            FechaDevolucionPrevista =
                detalle.FechaDevolucionPrevista,

            FechaDevolucion =
                detalle.FechaDevolucion,

            IdUsuarioDevolucion =
                detalle.IdUsuarioDevolucion,

            IdUsuarioRegistro =
                detalle.IdUsuarioRegistro,

            EstadoDetalle =
                detalle.EstadoDetalle,

            Observaciones =
                detalle.Observaciones,

            FechaModificacion =
                detalle.FechaModificacion,

            IdUsuarioModificacion =
                detalle.IdUsuarioModificacion
        };
    }
}
