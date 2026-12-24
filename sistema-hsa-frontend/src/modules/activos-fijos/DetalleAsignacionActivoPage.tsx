import { useEffect, useRef, useState } from 'react';

import type { FormEvent, ReactNode } from 'react';

import { Link, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerAsignacionPorId,
  actualizarAsignacion,
  cambiarEstadoAsignacion,
} from './api/asignacionActivoApi';

import { obtenerPersonal } from './api/personalApi';

import { obtenerParametros } from './api/catalogosApi';

import type {
  AsignacionActivo,
  ActualizarAsignacionActivoDto,
} from './types/asignacionActivo';

import type { PersonalResumen } from './types/personal';

import type { Parametro } from './types/catalogos';

// ==========================================
// CONSTANTES
// ==========================================

const RUTA_ASIGNACIONES =
  '/activos-fijos/asignaciones';

const CLASE_INPUT =
  'w-full rounded-lg border border-slate-300 ' +
  'px-3 py-2 text-sm outline-none ' +
  'focus:border-blue-600 disabled:bg-slate-100';

const CLASE_TARJETA =
  'rounded-xl border border-slate-200 ' +
  'bg-white p-6 shadow-sm';

// ==========================================
// TIPOS
// ==========================================

interface DatosAsignacion {
  asignacion: AsignacionActivo;
  personal: PersonalResumen[];
  parametros: Parametro[];
}

type EstadoConsulta =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'lista'; datos: DatosAsignacion };

type Operacion =
  | 'entrega'
  | 'anulacion'
  | 'documentos';

interface FormularioDocumental {
  fechaActa: string;
  numeroActa: string;
  archivoActaPdf: string;
  observaciones: string;
}

interface PropsContenido {
  idAsignacion: number;
  token: string;
  esAdministrador: boolean;
}

interface PropsCampo {
  etiqueta: string;
  children: ReactNode;
}

interface PropsEstado {
  codigo: string | null;
  nombre: string;
}

// ==========================================
// FORMATEAR FECHAS
// ==========================================

function formatearFecha(
  valor: string | null
): string {

  if (!valor) return '—';

  const partes = valor.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/
  );

  if (!partes) return valor;

  const fecha =
    `${partes[3]}/${partes[2]}/${partes[1]}`;

  if (partes[4] && partes[5]) {

    return `${fecha} ${partes[4]}:${partes[5]}`;

  }

  return fecha;

}

// ==========================================
// PREPARAR FECHA PARA FORMULARIO
// ==========================================

function fechaParaFormulario(
  valor: string | null
): string {

  return valor ? valor.slice(0, 19) : '';

}

// ==========================================
// CONVERTIR TEXTO OPCIONAL
// ==========================================

function textoOpcional(
  valor: string
): string | null {

  const texto = valor.trim();

  return texto.length > 0
    ? texto
    : null;

}

// ==========================================
// OBTENER NOMBRE DE PARAMETRO
// ==========================================

function nombreParametro(
  parametros: Parametro[],
  codigoPadre: string,
  codigo: string | null
): string {

  if (!codigo) {

    return 'No registrado';

  }

  const padre = parametros.find(
    (parametro) =>
      parametro.codigo === codigoPadre &&
      parametro.idParametroPadre === null
  );

  if (!padre) return codigo;

  const parametro = parametros.find(
    (item) =>
      item.codigo === codigo &&
      item.idParametroPadre === padre.idParametro
  );

  return parametro?.nombre || codigo;

}

// ==========================================
// COLORES DE ESTADOS
// ==========================================

function obtenerClaseEstado(
  codigo: string | null
): string {

  switch (codigo) {

    case 'ASG_BORRADOR':
    case 'DET_PENDIENTE':

      return 'bg-slate-100 text-slate-700';

    case 'ASG_ENTREGADA':
    case 'DET_ENTREGADO':

      return 'bg-blue-100 text-blue-800';

    case 'ASG_PARCIAL':

      return 'bg-amber-100 text-amber-800';

    case 'ASG_FINALIZADA':
    case 'DET_DEVUELTO':

      return 'bg-green-100 text-green-800';

    case 'ASG_ANULADA':
    case 'DET_ANULADO':

      return 'bg-red-100 text-red-800';

    default:

      return 'bg-slate-100 text-slate-600';

  }

}

// ==========================================
// COMPONENTE DE ESTADO
// ==========================================

function Estado({ codigo, nombre }: PropsEstado) {

  return (

    <span
      className={
        'inline-block whitespace-nowrap rounded-full ' +
        'px-3 py-1 text-xs font-medium ' +
        obtenerClaseEstado(codigo)
      }
    >

      {nombre}

    </span>

  );

}

// ==========================================
// COMPONENTE DE INFORMACION
// ==========================================

function Campo({
  etiqueta,
  children,
}: PropsCampo) {

  return (

    <div className="min-w-0">

      <p className="text-sm text-slate-500">

        {etiqueta}

      </p>

      <div className="mt-1 break-words text-sm
                      font-medium text-slate-800">

        {children}

      </div>

    </div>

  );

}

// ==========================================
// OBTENER MENSAJE DE ERROR
// ==========================================

function mensajeError(
  error: unknown
): string {

  return error instanceof Error

    ? error.message

    : 'Ocurrió un error inesperado.';

}

// ==========================================
// CONTENIDO DEL DETALLE
// ==========================================

function ContenidoDetalle({
  idAsignacion,
  token,
  esAdministrador,
}: PropsContenido) {

  const [consulta, setConsulta] =
    useState<EstadoConsulta>({
      estado: 'cargando',
    });

  const [recarga, setRecarga] =
    useState(0);

  const [operacion, setOperacion] =
    useState<Operacion | null>(null);

  const [mensaje, setMensaje] =
    useState('');

  const [errorOperacion, setErrorOperacion] =
    useState('');

  const [formulario, setFormulario] =
    useState<FormularioDocumental | null>(
      null
    );

  const bloqueoOperacion = useRef(false);

  // ==========================================
  // CARGAR ASIGNACION, PERSONAL Y PARAMETROS
  // ==========================================

  useEffect(() => {

    const controlador = new AbortController();

    Promise.all([

      obtenerAsignacionPorId(
        idAsignacion,
        token,
        controlador.signal
      ),

      obtenerPersonal(
        token,
        controlador.signal
      ),

      obtenerParametros(
        token,
        controlador.signal
      ),

    ])
      .then(([asignacion, personal, parametros]) => {

        if (controlador.signal.aborted) return;

        setConsulta({

          estado: 'lista',

          datos: {

            asignacion,
            personal,
            parametros,

          },

        });

      })
      .catch((error: unknown) => {

        if (controlador.signal.aborted) return;

        setConsulta({

          estado: 'error',

          mensaje: mensajeError(error),

        });

      });

    return () => controlador.abort();

  }, [idAsignacion, token, recarga]);

  // ==========================================
  // RECARGAR INFORMACION
  // ==========================================

  function recargarInformacion() {

    setFormulario(null);

    setConsulta({
      estado: 'cargando',
    });

    setRecarga((valor) => valor + 1);

  }

  // ==========================================
  // ACTUALIZACION MANUAL
  // ==========================================

  function actualizarInformacion() {

    if (bloqueoOperacion.current) return;

    setMensaje('');

    setErrorOperacion('');

    recargarInformacion();

  }

  // ==========================================
  // EJECUTAR OPERACION ADMINISTRATIVA
  // ==========================================

  async function ejecutarOperacion(
    tipo: Operacion,
    ejecutar: () => Promise<unknown>,
    mensajeExito: string
  ) {

    if (!esAdministrador) return;

    if (bloqueoOperacion.current) return;

    bloqueoOperacion.current = true;

    setOperacion(tipo);

    setMensaje('');

    setErrorOperacion('');

    try {

      await ejecutar();

      setMensaje(mensajeExito);

    } catch (error: unknown) {

      setErrorOperacion(

        mensajeError(error) +
        ' Se volverá a consultar la asignación ' +
        'para verificar su estado actual.'

      );

    } finally {

      recargarInformacion();

      bloqueoOperacion.current = false;

      setOperacion(null);

    }

  }

  // ==========================================
  // CONFIRMAR ENTREGA
  // ==========================================

  async function confirmarEntrega() {

    if (
      !esAdministrador ||
      consulta.estado !== 'lista' ||
      bloqueoOperacion.current
    ) {

      return;

    }

    const asignacion =
      consulta.datos.asignacion;

    if (
      asignacion.estadoAsignacion !==
      'ASG_BORRADOR'
    ) {

      return;

    }

    const confirmacion = window.confirm(

      `¿Confirma la entrega de la asignación ` +
      `${asignacion.numeroAsignacion ?? ''}?\n\n` +
      'Los activos serán entregados al trabajador ' +
      'y cambiarán al estado Asignado.'

    );

    if (!confirmacion) return;

    await ejecutarOperacion(

      'entrega',

      () => cambiarEstadoAsignacion(

        idAsignacion,

        'ASG_ENTREGADA',

        token

      ),

      'La asignación fue entregada correctamente.'

    );

  }

  // ==========================================
  // ANULAR ASIGNACION
  // ==========================================

  async function anularAsignacion() {

    if (
      !esAdministrador ||
      consulta.estado !== 'lista' ||
      bloqueoOperacion.current
    ) {

      return;

    }

    const asignacion =
      consulta.datos.asignacion;

    if (
      asignacion.estadoAsignacion !==
      'ASG_BORRADOR'
    ) {

      return;

    }

    const confirmacion = window.confirm(

      `¿Confirma la anulación de la asignación ` +
      `${asignacion.numeroAsignacion ?? ''}?\n\n` +
      'Esta operación no podrá revertirse.'

    );

    if (!confirmacion) return;

    await ejecutarOperacion(

      'anulacion',

      () => cambiarEstadoAsignacion(

        idAsignacion,

        'ASG_ANULADA',

        token

      ),

      'La asignación fue anulada correctamente.'

    );

  }

  // ==========================================
  // INICIAR EDICION DOCUMENTAL
  // ==========================================

  function iniciarEdicionDocumental() {

    if (
      !esAdministrador ||
      consulta.estado !== 'lista' ||
      bloqueoOperacion.current
    ) {

      return;

    }

    const asignacion =
      consulta.datos.asignacion;

    const estado =
      asignacion.estadoAsignacion;

    if (
      estado !== 'ASG_BORRADOR' &&
      estado !== 'ASG_ENTREGADA' &&
      estado !== 'ASG_PARCIAL'
    ) {

      return;

    }

    setFormulario({

      fechaActa:
        fechaParaFormulario(
          asignacion.fechaActa
        ),

      numeroActa:
        asignacion.numeroActa ?? '',

      archivoActaPdf:
        asignacion.archivoActaPdf ?? '',

      observaciones:
        asignacion.observaciones ?? '',

    });

    setMensaje('');

    setErrorOperacion('');

  }

  // ==========================================
  // MODIFICAR CAMPO DOCUMENTAL
  // ==========================================

  function modificarCampo(
    campo: keyof FormularioDocumental,
    valor: string
  ) {

    setFormulario((anterior) =>

      anterior

        ? {
            ...anterior,
            [campo]: valor,
          }

        : anterior

    );

  }

  // ==========================================
  // GUARDAR DOCUMENTACION
  // ==========================================

  async function guardarDocumentacion(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (
      !esAdministrador ||
      !formulario ||
      consulta.estado !== 'lista' ||
      bloqueoOperacion.current
    ) {

      return;

    }

    const asignacion =
      consulta.datos.asignacion;

    const estado =
      asignacion.estadoAsignacion;

    if (
      estado !== 'ASG_BORRADOR' &&
      estado !== 'ASG_ENTREGADA' &&
      estado !== 'ASG_PARCIAL'
    ) {

      return;

    }

    if (
      formulario.numeroActa.trim().length > 30
    ) {

      setErrorOperacion(
        'El número de acta no debe superar 30 caracteres.'
      );

      return;

    }

    if (
      formulario.archivoActaPdf.trim().length > 500
    ) {

      setErrorOperacion(
        'La referencia del archivo no debe superar 500 caracteres.'
      );

      return;

    }

    if (
      formulario.observaciones.trim().length > 500
    ) {

      setErrorOperacion(
        'Las observaciones no deben superar 500 caracteres.'
      );

      return;

    }

    // CONSERVAR LA FECHA ORIGINAL SI NO SE MODIFICO

    const fechaOriginal =
      fechaParaFormulario(
        asignacion.fechaActa
      );

    const fechaActa =
      formulario.fechaActa === fechaOriginal

        ? asignacion.fechaActa

        : formulario.fechaActa
          ? formulario.fechaActa.length === 16
            ? `${formulario.fechaActa}:00`
            : formulario.fechaActa
          : null;

    const datos: ActualizarAsignacionActivoDto = {

      fechaActa,

      numeroActa:
        textoOpcional(formulario.numeroActa),

      archivoActaPdf:
        textoOpcional(formulario.archivoActaPdf),

      observaciones:
        textoOpcional(formulario.observaciones),

    };

    await ejecutarOperacion(

      'documentos',

      () => actualizarAsignacion(

        idAsignacion,

        datos,

        token

      ),

      'Los datos documentales fueron actualizados correctamente.'

    );

  }

  // ==========================================
  // DATOS PARA MOSTRAR
  // ==========================================

  const datos =
    consulta.estado === 'lista'

      ? consulta.datos

      : null;

  const asignacion =
    datos?.asignacion;

  const detalles =
    asignacion?.detalles ?? [];

  const trabajador =
    datos?.personal.find(

      (persona) =>
        persona.idPersonal ===
        asignacion?.idPersonal

    );

  const estadoAsignacion =
    asignacion?.estadoAsignacion ?? null;

  const puedeEntregar =
    esAdministrador &&
    estadoAsignacion === 'ASG_BORRADOR';

  const puedeAnular =
    esAdministrador &&
    estadoAsignacion === 'ASG_BORRADOR';

  const puedeEditarDocumentos =
    esAdministrador &&
    (
      estadoAsignacion === 'ASG_BORRADOR' ||
      estadoAsignacion === 'ASG_ENTREGADA' ||
      estadoAsignacion === 'ASG_PARCIAL'
    );

  const procesando =
    operacion !== null;

  // ==========================================
  // CONTADORES
  // ==========================================

  const cantidadPendientes =
    detalles.filter(

      (detalle) =>
        detalle.estadoDetalle === 'DET_PENDIENTE'

    ).length;

  const cantidadEntregados =
    detalles.filter(

      (detalle) =>
        detalle.estadoDetalle === 'DET_ENTREGADO'

    ).length;

  const cantidadDevueltos =
    detalles.filter(

      (detalle) =>
        detalle.estadoDetalle === 'DET_DEVUELTO'

    ).length;

  const cantidadAnulados =
    detalles.filter(

      (detalle) =>
        detalle.estadoDetalle === 'DET_ANULADO'

    ).length;

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="space-y-6">

      {/* VOLVER AL LISTADO */}

      <Link
        to={RUTA_ASIGNACIONES}
        className="text-sm font-medium text-blue-800
                   hover:underline"
      >

        ← Volver a las asignaciones

      </Link>

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold
                         text-slate-800">

            Detalle de asignación

          </h1>

          <p className="mt-1 text-slate-500">

            {asignacion?.numeroAsignacion ??
              `Asignación #${idAsignacion}`}

          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={actualizarInformacion}
            disabled={
              procesando ||
              consulta.estado === 'cargando'
            }
            className="rounded-lg border
                       border-slate-300 bg-white
                       px-4 py-3 text-sm
                       text-slate-700 hover:bg-slate-50
                       disabled:opacity-50"
          >

            Actualizar

          </button>

          {puedeAnular && (

            <button
              type="button"
              onClick={anularAsignacion}
              disabled={
                procesando || formulario !== null
              }
              className="rounded-lg border
                         border-red-300 bg-white
                         px-4 py-3 text-sm font-medium
                         text-red-700 hover:bg-red-50
                         disabled:opacity-50"
            >

              {operacion === 'anulacion'

                ? 'Anulando...'

                : 'Anular asignación'}

            </button>

          )}

          {puedeEntregar && (

            <button
              type="button"
              onClick={confirmarEntrega}
              disabled={
                procesando || formulario !== null
              }
              className="rounded-lg bg-green-700
                         px-4 py-3 text-sm font-medium
                         text-white hover:bg-green-800
                         disabled:opacity-50"
            >

              {operacion === 'entrega'

                ? 'Confirmando...'

                : 'Confirmar entrega'}

            </button>

          )}

        </div>

      </div>

      {/* MENSAJE EXITOSO */}

      {mensaje && (

        <div
          role="status"
          className="rounded-lg border
                     border-green-200 bg-green-50
                     p-4 text-sm text-green-800"
        >

          {mensaje}

        </div>

      )}

      {/* ERROR DE OPERACION */}

      {errorOperacion && (

        <div
          role="alert"
          className="rounded-lg border
                     border-red-200 bg-red-50
                     p-4 text-sm text-red-700"
        >

          {errorOperacion}

        </div>

      )}

      {/* CARGANDO */}

      {consulta.estado === 'cargando' && (

        <div className={CLASE_TARJETA}>

          <p className="py-8 text-center text-slate-500">

            Cargando información de la asignación...

          </p>

        </div>

      )}

      {/* ERROR DE CONSULTA */}

      {consulta.estado === 'error' && (

        <div
          role="alert"
          className="rounded-lg border
                     border-red-200 bg-red-50 p-5"
        >

          <p className="text-sm text-red-700">

            {consulta.mensaje}

          </p>

          <button
            type="button"
            onClick={actualizarInformacion}
            className="mt-3 rounded-md bg-red-700
                       px-4 py-2 text-sm text-white
                       hover:bg-red-800"
          >

            Volver a intentar

          </button>

        </div>

      )}

      {/* INFORMACION DE LA ASIGNACION */}

      {datos && asignacion && (

        <>

          {/* INFORMACION GENERAL */}

          <section className={CLASE_TARJETA}>

            <div className="mb-6 flex flex-wrap
                            items-center justify-between
                            gap-3">

              <h2 className="text-xl font-semibold
                             text-slate-800">

                Información general

              </h2>

              <Estado

                codigo={estadoAsignacion}

                nombre={nombreParametro(
                  datos.parametros,
                  'ESTADO_ASIGNACION',
                  estadoAsignacion
                )}

              />

            </div>

            <div className="grid grid-cols-1
                            gap-6 md:grid-cols-2
                            xl:grid-cols-3">

              <Campo etiqueta="Número de asignación">

                {asignacion.numeroAsignacion || '—'}

              </Campo>

              <Campo etiqueta="Fecha de asignación">

                {formatearFecha(
                  asignacion.fechaAsignacion
                )}

              </Campo>

              <Campo etiqueta="Trabajador responsable">

                {trabajador

                  ? `${trabajador.nombres} ${trabajador.apellidos}`

                  : `Personal #${asignacion.idPersonal}`}

              </Campo>

              <Campo etiqueta="Cargo">

                {trabajador?.cargo || 'No registrado'}

              </Campo>

              <Campo etiqueta="ID de asignación">

                {asignacion.idAsignacion}

              </Campo>

              <Campo etiqueta="ID del usuario de registro">

                {asignacion.idUsuarioRegistro}

              </Campo>

            </div>

          </section>

          {/* RESUMEN DE ACTIVOS */}

          <div className="grid grid-cols-2 gap-4
                          lg:grid-cols-5">

            <div className={CLASE_TARJETA}>

              <p className="text-sm text-slate-500">

                Total de activos

              </p>

              <p className="mt-2 text-3xl font-bold
                            text-slate-800">

                {detalles.length}

              </p>

            </div>

            <div className={CLASE_TARJETA}>

              <p className="text-sm text-slate-500">

                Pendientes

              </p>

              <p className="mt-2 text-3xl font-bold
                            text-slate-700">

                {cantidadPendientes}

              </p>

            </div>

            <div className={CLASE_TARJETA}>

              <p className="text-sm text-slate-500">

                Entregados

              </p>

              <p className="mt-2 text-3xl font-bold
                            text-blue-700">

                {cantidadEntregados}

              </p>

            </div>

            <div className={CLASE_TARJETA}>

              <p className="text-sm text-slate-500">

                Devueltos

              </p>

              <p className="mt-2 text-3xl font-bold
                            text-green-700">

                {cantidadDevueltos}

              </p>

            </div>

            <div className={CLASE_TARJETA}>

              <p className="text-sm text-slate-500">

                Anulados

              </p>

              <p className="mt-2 text-3xl font-bold
                            text-red-700">

                {cantidadAnulados}

              </p>

            </div>

          </div>

          {/* DOCUMENTACION */}

          <section className={CLASE_TARJETA}>

            <div className="mb-6 flex flex-wrap
                            items-center justify-between
                            gap-3">

              <h2 className="text-xl font-semibold
                             text-slate-800">

                Documentación de la asignación

              </h2>

              {puedeEditarDocumentos &&
                !formulario && (

                  <button
                    type="button"
                    onClick={iniciarEdicionDocumental}
                    disabled={procesando}
                    className="rounded-lg border
                               border-blue-200 bg-white
                               px-4 py-2 text-sm
                               font-medium text-blue-800
                               hover:bg-blue-50
                               disabled:opacity-50"
                  >

                    Editar documentación

                  </button>

                )}

            </div>

            {/* DOCUMENTACION EN MODO CONSULTA */}

            {!formulario && (

              <div className="grid grid-cols-1 gap-6
                              md:grid-cols-2">

                <Campo etiqueta="Número de acta">

                  {asignacion.numeroActa || 'No registrado'}

                </Campo>

                <Campo etiqueta="Fecha de acta">

                  {formatearFecha(
                    asignacion.fechaActa
                  )}

                </Campo>

                <Campo etiqueta="Referencia del archivo PDF">

                  {asignacion.archivoActaPdf ||
                    'No registrado'}

                </Campo>

                <Campo etiqueta="Observaciones">

                  {asignacion.observaciones ||
                    'Sin observaciones'}

                </Campo>

              </div>

            )}

            {/* FORMULARIO DOCUMENTAL */}

            {formulario && puedeEditarDocumentos && (

              <form
                onSubmit={guardarDocumentacion}
                className="space-y-5"
              >

                <div className="grid grid-cols-1
                                gap-5 md:grid-cols-2">

                  <label className="space-y-2">

                    <span className="block text-sm
                                     text-slate-700">

                      Número de acta

                    </span>

                    <input
                      type="text"
                      maxLength={30}
                      value={formulario.numeroActa}
                      disabled={procesando}
                      onChange={(evento) =>

                        modificarCampo(
                          'numeroActa',
                          evento.target.value
                        )

                      }
                      className={CLASE_INPUT}
                    />

                  </label>

                  <label className="space-y-2">

                    <span className="block text-sm
                                     text-slate-700">

                      Fecha y hora del acta

                    </span>

                    <input
                      type="datetime-local"
                      step={1}
                      value={formulario.fechaActa}
                      disabled={procesando}
                      onChange={(evento) =>

                        modificarCampo(
                          'fechaActa',
                          evento.target.value
                        )

                      }
                      className={CLASE_INPUT}
                    />

                  </label>

                  <label className="space-y-2
                                    md:col-span-2">

                    <span className="block text-sm
                                     text-slate-700">

                      Referencia del archivo PDF

                    </span>

                    <input
                      type="text"
                      maxLength={500}
                      value={formulario.archivoActaPdf}
                      disabled={procesando}
                      placeholder="Ej. ACTA-2026-001.pdf"
                      onChange={(evento) =>

                        modificarCampo(
                          'archivoActaPdf',
                          evento.target.value
                        )

                      }
                      className={CLASE_INPUT}
                    />

                    <p className="text-xs
                                  text-slate-500">

                      Este campo registra una referencia
                      documental. No carga el archivo PDF.

                    </p>

                  </label>

                  <label className="space-y-2
                                    md:col-span-2">

                    <span className="block text-sm
                                     text-slate-700">

                      Observaciones

                    </span>

                    <textarea
                      rows={4}
                      maxLength={500}
                      value={formulario.observaciones}
                      disabled={procesando}
                      onChange={(evento) =>

                        modificarCampo(
                          'observaciones',
                          evento.target.value
                        )

                      }
                      className={CLASE_INPUT}
                    />

                  </label>

                </div>

                <div className="flex flex-wrap
                                justify-end gap-3
                                border-t border-slate-200
                                pt-4">

                  <button
                    type="button"
                    disabled={procesando}
                    onClick={() => {

                      setFormulario(null);

                      setErrorOperacion('');

                    }}
                    className="rounded-lg border
                               border-slate-300 bg-white
                               px-4 py-2 text-sm
                               text-slate-700
                               hover:bg-slate-50
                               disabled:opacity-50"
                  >

                    Cancelar

                  </button>

                  <button
                    type="submit"
                    disabled={procesando}
                    className="rounded-lg bg-blue-800
                               px-4 py-2 text-sm
                               font-medium text-white
                               hover:bg-blue-900
                               disabled:opacity-50"
                  >

                    {operacion === 'documentos'

                      ? 'Guardando...'

                      : 'Guardar cambios'}

                  </button>

                </div>

              </form>

            )}

          </section>

          {/* ACTIVOS INCLUIDOS EN LA ASIGNACION */}

          <section className="rounded-xl border
                              border-slate-200 bg-white
                              shadow-sm">

            <div className="p-6">

              <h2 className="text-xl font-semibold
                             text-slate-800">

                Activos de la asignación

              </h2>

              <p className="mt-1 text-sm text-slate-500">

                Bienes incluidos y su estado de entrega
                o devolución.

              </p>

            </div>

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead className="bg-slate-100
                                  text-slate-700">

                  <tr>

                    <th className="p-4">

                      Código institucional

                    </th>

                    <th className="p-4">

                      Estado

                    </th>

                    <th className="p-4">

                      Devolución prevista

                    </th>

                    <th className="p-4">

                      Fecha de devolución

                    </th>

                    <th className="p-4">

                      Observaciones

                    </th>

                    <th className="p-4 text-center">

                      Acciones

                    </th>

                  </tr>

                </thead>

                <tbody>

                  {detalles.map((detalle) => (

                    <tr
                      key={detalle.idDetalleAsignacion}
                      className="border-b
                                 border-slate-100
                                 hover:bg-slate-50"
                    >

                      <td className="p-4 font-semibold
                                     text-slate-800">

                        {detalle.codigoInstitucional ||
                          'No registrado'}

                      </td>

                      <td className="p-4">

                        <Estado

                          codigo={detalle.estadoDetalle}

                          nombre={nombreParametro(
                            datos.parametros,
                            'ESTADO_DETALLE',
                            detalle.estadoDetalle
                          )}

                        />

                      </td>

                      <td className="p-4
                                     whitespace-nowrap">

                        {formatearFecha(
                          detalle.fechaDevolucionPrevista
                        )}

                      </td>

                      <td className="p-4
                                     whitespace-nowrap">

                        {formatearFecha(
                          detalle.fechaDevolucion
                        )}

                      </td>

                      <td className="p-4 text-slate-600">

                        {detalle.observaciones || '—'}

                      </td>

                      <td className="p-4 text-center">

  <div className="flex flex-wrap
                  items-center justify-center
                  gap-2">

    {/* CONSULTAR ACTIVO */}

    {detalle.codigoInstitucional ? (

      <Link
        to={
          `/activos-fijos/${encodeURIComponent(
            detalle.codigoInstitucional
          )}`
        }
        className="inline-block
                   whitespace-nowrap
                   rounded-md border
                   border-blue-200
                   bg-blue-50 px-3 py-2
                   text-sm font-medium
                   text-blue-800
                   hover:bg-blue-100"
      >

        Ver activo

      </Link>

    ) : (

      '—'

    )}

    {/* REGISTRAR DEVOLUCION INDIVIDUAL */}

    {esAdministrador &&

      (
        estadoAsignacion === 'ASG_ENTREGADA' ||
        estadoAsignacion === 'ASG_PARCIAL'
      ) &&

      detalle.estadoDetalle === 'DET_ENTREGADO' &&

      detalle.fechaDevolucion === null &&

      detalle.codigoInstitucional &&

      !procesando &&

      formulario === null && (

        <Link
          to={
            `/activos-fijos/asignaciones/` +
            `${idAsignacion}/detalles/` +
            `${detalle.idDetalleAsignacion}/devolucion`
          }
          className="inline-block
                     whitespace-nowrap
                     rounded-md bg-green-700
                     px-3 py-2 text-sm
                     font-medium text-white
                     hover:bg-green-800"
        >

          Registrar devolución

        </Link>

      )}

  </div>

</td>

                    </tr>

                  ))}

                  {detalles.length === 0 && (

                    <tr>

                      <td
                        colSpan={6}
                        className="p-8 text-center
                                   text-slate-500"
                      >

                        No existen activos registrados
                        en esta asignación.

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            <div className="p-4 text-sm text-slate-500">

              {detalles.length} activos registrados.

            </div>

          </section>

          {/* INFORMACION DE AUDITORIA */}

          <section className={CLASE_TARJETA}>

            <h2 className="mb-5 text-xl
                           font-semibold text-slate-800">

              Información de auditoría

            </h2>

            <div className="grid grid-cols-1 gap-6
                            md:grid-cols-3">

              <Campo etiqueta="ID del usuario de registro">

                {asignacion.idUsuarioRegistro}

              </Campo>

              <Campo etiqueta="Última modificación">

                {formatearFecha(
                  asignacion.fechaModificacion
                )}

              </Campo>

              <Campo etiqueta="ID del usuario de modificación">

                {asignacion.idUsuarioModificacion ??
                  'Sin modificaciones registradas'}

              </Campo>

            </div>

          </section>

        </>

      )}

    </div>

  );

}

// ==========================================
// PAGINA PRINCIPAL
// ==========================================

export default function DetalleAsignacionActivoPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const esAdministrador =
    sesion?.rol === 'ADMINISTRADOR';

  const { idAsignacion: idRuta } =
    useParams<{ idAsignacion: string }>();

  const idAsignacion = Number(idRuta);

  // ==========================================
  // VALIDAR IDENTIFICADOR
  // ==========================================

  if (
    !idRuta ||
    !/^\d+$/.test(idRuta) ||
    !Number.isSafeInteger(idAsignacion) ||
    idAsignacion <= 0 ||
    idAsignacion > 2147483647
  ) {

    return (

      <div className="space-y-4">

        <Link
          to={RUTA_ASIGNACIONES}
          className="text-sm text-blue-800
                     hover:underline"
        >

          ← Volver a las asignaciones

        </Link>

        <div
          role="alert"
          className="rounded-lg bg-red-50
                     p-5 text-red-700"
        >

          El identificador de la asignación no es válido.

        </div>

      </div>

    );

  }

  // ==========================================
  // VALIDAR SESION
  // ==========================================

  if (!token) {

    return (

      <div
        role="alert"
        className="rounded-lg bg-red-50
                   p-5 text-red-700"
      >

        No existe una sesión válida.
        Vuelva a iniciar sesión.

      </div>

    );

  }

  // ==========================================
  // MOSTRAR CONTENIDO
  // ==========================================

  return (

    <ContenidoDetalle

      key={
        `${idAsignacion}-${sesion.idUsuario}-${sesion.expiresAtUtc}`
      }

      idAsignacion={idAsignacion}

      token={token}

      esAdministrador={esAdministrador}

    />

  );

}