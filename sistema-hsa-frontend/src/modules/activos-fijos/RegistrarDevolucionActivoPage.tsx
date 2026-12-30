import { useEffect, useRef, useState } from 'react';

import type { FormEvent } from 'react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerAsignacionPorId,
  registrarDevolucionActivo,
} from './api/asignacionActivoApi';

import {
  obtenerActivoPorCodigo,
} from './api/activoFijoApi';

import {
  obtenerParametros,
} from './api/catalogosApi';

import type {
  AsignacionActivo,
  DetalleAsignacionActivo,
  RegistrarDevolucionActivoDto,
} from './types/asignacionActivo';

import type {
  ActivoFijoDetalle,
} from './types/activoFijo';

// ==========================================
// TIPOS
// ==========================================

interface DatosDevolucion {

  asignacion: AsignacionActivo;

  detalle: DetalleAsignacionActivo;

  activo: ActivoFijoDetalle | null;

  motivoBloqueo: string | null;

}

type EstadoConsulta =

  | {
      estado: 'cargando';
    }

  | {
      estado: 'error';
      mensaje: string;
    }

  | {
      estado: 'lista';
      datos: DatosDevolucion;
    };

interface Props {

  idAsignacion: number;

  idDetalleAsignacion: number;

  token: string;

}

// ==========================================
// CONSTANTES
// ==========================================

const RUTA_ASIGNACIONES =
  '/activos-fijos/asignaciones';

const CLASE_TARJETA =
  'rounded-xl border border-slate-200 ' +
  'bg-white p-6 shadow-sm';

const CLASE_INPUT =
  'w-full rounded-lg border border-slate-300 ' +
  'px-4 py-3 text-sm outline-none ' +
  'focus:border-blue-600 disabled:bg-slate-100';

// ==========================================
// VALIDAR IDENTIFICADOR
// ==========================================

function identificadorValido(
  valor: string | undefined
): boolean {

  if (!valor || !/^\d+$/.test(valor)) {

    return false;

  }

  const numero = Number(valor);

  return (

    Number.isSafeInteger(numero) &&

    numero > 0 &&

    numero <= 2147483647

  );

}

// ==========================================
// OBTENER FECHA Y HORA LOCAL ACTUAL
// ==========================================

function fechaHoraActual(): string {

  const fecha = new Date();

  const completar = (numero: number) =>
    String(numero).padStart(2, '0');

  const anio = fecha.getFullYear();

  const mes = completar(
    fecha.getMonth() + 1
  );

  const dia = completar(
    fecha.getDate()
  );

  const hora = completar(
    fecha.getHours()
  );

  const minuto = completar(
    fecha.getMinutes()
  );

  const segundo = completar(
    fecha.getSeconds()
  );

  return (
    `${anio}-${mes}-${dia}` +
    `T${hora}:${minuto}:${segundo}`
  );

}

// ==========================================
// FORMATEAR FECHA PARA MOSTRAR
// ==========================================

function formatearFecha(
  valor: string | null
): string {

  if (!valor) {

    return 'No registrado';

  }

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
// NORMALIZAR FECHA PARA COMPARACION
// ==========================================

function normalizarFecha(
  valor: string
): string | null {

  const partes = valor.match(

    /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,7}))?)?$/

  );

  if (!partes) return null;

  const segundos =
    partes[2] ?? '00';

  const fraccion =
    (partes[3] ?? '').padEnd(7, '0');

  return `${partes[1]}:${segundos}.${fraccion}`;

}

// ==========================================
// VALIDAR ASIGNACION Y DETALLE
// ==========================================

function validarDevolucion(
  asignacion: AsignacionActivo,
  detalle: DetalleAsignacionActivo
): string | null {

  if (

    asignacion.estadoAsignacion !==
      'ASG_ENTREGADA' &&

    asignacion.estadoAsignacion !==
      'ASG_PARCIAL'

  ) {

    return (
      'El estado actual de la asignación ' +
      'no permite registrar devoluciones.'
    );

  }

  if (
    detalle.estadoDetalle !== 'DET_ENTREGADO'
  ) {

    return (
      'El activo no se encuentra entregado ' +
      'dentro de esta asignación.'
    );

  }

  if (detalle.fechaDevolucion !== null) {

    return (
      'Este activo ya tiene una devolución registrada.'
    );

  }

  if (!detalle.codigoInstitucional?.trim()) {

    return (
      'El detalle no tiene un código institucional válido.'
    );

  }

  return null;

}

// ==========================================
// CONTENIDO DEL FORMULARIO
// ==========================================

function FormularioDevolucion({

  idAsignacion,

  idDetalleAsignacion,

  token,

}: Props) {

  const navigate = useNavigate();

  const rutaDetalle =
    `${RUTA_ASIGNACIONES}/${idAsignacion}`;

  const [consulta, setConsulta] =
    useState<EstadoConsulta>({
      estado: 'cargando',
    });

  const [fechaDevolucion, setFechaDevolucion] =
    useState(fechaHoraActual);

  const [guardando, setGuardando] =
    useState(false);

  const [errorOperacion, setErrorOperacion] =
    useState('');

  const [recarga, setRecarga] =
    useState(0);

  const bloqueoOperacion =
    useRef(false);

  const componenteActivo =
    useRef(true);

  // ==========================================
  // CONTROLAR CICLO DE VIDA
  // ==========================================

  useEffect(() => {

    componenteActivo.current = true;

    return () => {

      componenteActivo.current = false;

    };

  }, []);

  // ==========================================
  // CARGAR INFORMACION
  // ==========================================

  useEffect(() => {

    const controlador =
      new AbortController();

    async function cargarDatos() {

      try {

        // CONSULTAR LA ASIGNACION

        const asignacion =
          await obtenerAsignacionPorId(

            idAsignacion,

            token,

            controlador.signal

          );

        if (controlador.signal.aborted) return;

        // BUSCAR EL DETALLE ESPECIFICO

        const detalle =
          asignacion.detalles?.find(

            (item) =>

              item.idDetalleAsignacion ===
                idDetalleAsignacion &&

              item.idAsignacion ===
                idAsignacion

          );

        if (!detalle) {

          throw new Error(

            'El detalle solicitado no pertenece ' +
            'a esta asignación.'

          );

        }

        // VALIDAR ESTADOS DE ASIGNACION

        const motivoBloqueo =
          validarDevolucion(
            asignacion,
            detalle
          );

        if (motivoBloqueo) {

          setConsulta({

            estado: 'lista',

            datos: {

              asignacion,

              detalle,

              activo: null,

              motivoBloqueo,

            },

          });

          return;

        }

        const codigoInstitucional =
          detalle.codigoInstitucional;

        if (!codigoInstitucional) {

          throw new Error(
            'No se encontró el código institucional.'
          );

        }

        // CONSULTAR ESTADO REAL DEL ACTIVO
        // Y CATALOGO DE PARAMETROS

        const [activo, parametros] =
          await Promise.all([

            obtenerActivoPorCodigo(

              codigoInstitucional,

              token,

              controlador.signal

            ),

            obtenerParametros(

              token,

              controlador.signal

            ),

          ]);

        if (controlador.signal.aborted) return;

        // BUSCAR GRUPO ESTADO_ACTIVO

        const grupoEstados =
          parametros.find(

            (parametro) =>

              parametro.codigo === 'ESTADO_ACTIVO' &&

              parametro.idParametroPadre === null &&

              parametro.activo

          );

        if (!grupoEstados) {

          throw new Error(

            'No se encontró el catálogo ' +
            'de estados de activos.'

          );

        }

        // BUSCAR ESTADO ASIGNADO

        const estadoAsignado =
          parametros.find(

            (parametro) =>

              parametro.codigo === 'EST_ASIGNADO' &&

              parametro.idParametroPadre ===
                grupoEstados.idParametro &&

              parametro.activo

          );

        if (!estadoAsignado) {

          throw new Error(

            'No se encontró el estado Asignado ' +
            'en el catálogo de parámetros.'

          );

        }

        // COMPROBAR ESTADO REAL

        const bloqueoActivo =

          activo.idEstado !==
            estadoAsignado.idParametro

            ? (
                'El estado actual del activo ' +
                'no corresponde a Asignado. ' +
                'No se puede registrar la devolución.'
              )

            : null;

        setConsulta({

          estado: 'lista',

          datos: {

            asignacion,

            detalle,

            activo,

            motivoBloqueo: bloqueoActivo,

          },

        });

      } catch (error: unknown) {

        if (controlador.signal.aborted) return;

        setConsulta({

          estado: 'error',

          mensaje:

            error instanceof Error

              ? error.message

              : 'No se pudo consultar la información.',

        });

      }

    }

    void cargarDatos();

    return () => controlador.abort();

  }, [

    idAsignacion,

    idDetalleAsignacion,

    token,

    recarga,

  ]);

  // ==========================================
  // ACTUALIZAR INFORMACION
  // ==========================================

  function actualizarInformacion() {

    if (bloqueoOperacion.current) return;

    setErrorOperacion('');

    setConsulta({
      estado: 'cargando',
    });

    setRecarga((valor) => valor + 1);

  }

  // ==========================================
  // REGISTRAR DEVOLUCION
  // ==========================================

  async function guardarDevolucion(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (bloqueoOperacion.current) return;

    if (consulta.estado !== 'lista') return;

    const {

      asignacion,

      detalle,

      motivoBloqueo,

    } = consulta.datos;

    setErrorOperacion('');

    // VALIDAR ESTADO

    const errorEstado =
      validarDevolucion(
        asignacion,
        detalle
      );

    if (motivoBloqueo || errorEstado) {

      setErrorOperacion(

        motivoBloqueo ??
        errorEstado ??
        'La devolución no está permitida.'

      );

      return;

    }

    // VALIDAR FECHA OBLIGATORIA

    if (!fechaDevolucion) {

      setErrorOperacion(
        'Debe ingresar la fecha de devolución.'
      );

      return;

    }

    // VALIDAR FECHA DE ASIGNACION

    const fechaAsignacionNormalizada =
      normalizarFecha(
        asignacion.fechaAsignacion
      );

    const fechaDevolucionNormalizada =
      normalizarFecha(
        fechaDevolucion
      );

    if (

      !fechaAsignacionNormalizada ||

      !fechaDevolucionNormalizada

    ) {

      setErrorOperacion(

        'No se pudo validar el formato de las fechas.'

      );

      return;

    }

    if (

      fechaDevolucionNormalizada <
        fechaAsignacionNormalizada

    ) {

      setErrorOperacion(

        'La fecha y hora de devolución no puede ' +
        'ser anterior a la fecha y hora de asignación.'

      );

      return;

    }

    // CONFIRMACION DEL USUARIO

    const confirmacion = window.confirm(

      `¿Confirma la devolución del activo ` +
      `${detalle.codigoInstitucional}?\n\n` +

      'El activo volverá al estado Disponible ' +
      'y se registrará el movimiento correspondiente.'

    );

    if (!confirmacion) return;

    // PREPARAR DTO

    const datos: RegistrarDevolucionActivoDto = {

      fechaDevolucion:

        fechaDevolucion.length === 16

          ? `${fechaDevolucion}:00`

          : fechaDevolucion,

    };

    // BLOQUEAR ENVIOS DUPLICADOS

    bloqueoOperacion.current = true;

    setGuardando(true);

    try {

      await registrarDevolucionActivo(

        idDetalleAsignacion,

        datos,

        token

      );

      if (!componenteActivo.current) return;

      // VOLVER A CONSULTAR LA ASIGNACION

      navigate(

        rutaDetalle,

        { replace: true }

      );

    } catch (error: unknown) {

      if (!componenteActivo.current) return;

      setErrorOperacion(

        (

          error instanceof Error

            ? error.message

            : 'No se pudo registrar la devolución.'

        ) +

        ' Se volverá a consultar el estado actual ' +
        'del activo antes de permitir otro intento.'

      );

      // VERIFICAR SI LA OPERACION FUE REGISTRADA

      setConsulta({
        estado: 'cargando',
      });

      setRecarga((valor) => valor + 1);

    } finally {

      bloqueoOperacion.current = false;

      if (componenteActivo.current) {

        setGuardando(false);

      }

    }

  }

  // ==========================================
  // DATOS PARA INTERFAZ
  // ==========================================

  const datos =

    consulta.estado === 'lista'

      ? consulta.datos

      : null;

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto max-w-4xl space-y-6">

      {/* VOLVER A LA ASIGNACION */}

      {!guardando && (

        <Link
          to={rutaDetalle}
          className="text-sm font-medium
                     text-blue-800 hover:underline"
        >

          ← Volver a la asignación

        </Link>

      )}

      {/* ENCABEZADO */}

      <div>

        <h1 className="text-3xl font-bold
                       text-slate-800">

          Registrar devolución

        </h1>

        <p className="mt-2 text-slate-500">

          Registrar el retorno de un activo
          al inventario disponible.

        </p>

      </div>

      {/* MENSAJE DE ERROR */}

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

          <p className="py-8 text-center
                        text-slate-500">

            Consultando información del activo...

          </p>

        </div>

      )}

      {/* ERROR DE CONSULTA */}

      {consulta.estado === 'error' && (

        <div className={CLASE_TARJETA}>

          <p
            role="alert"
            className="text-sm text-red-700"
          >

            {consulta.mensaje}

          </p>

          <button
            type="button"
            onClick={actualizarInformacion}
            className="mt-4 rounded-lg bg-blue-800
                       px-4 py-2 text-sm text-white
                       hover:bg-blue-900"
          >

            Volver a intentar

          </button>

        </div>

      )}

      {/* INFORMACION DEL ACTIVO */}

      {datos && (

        <>

          <section className={CLASE_TARJETA}>

            <h2 className="mb-6 text-xl
                           font-semibold text-slate-800">

              Información de la asignación

            </h2>

            <div className="grid grid-cols-1
                            gap-6 md:grid-cols-2">

              <div>

                <p className="text-sm text-slate-500">

                  Número de asignación

                </p>

                <p className="mt-1 font-medium
                              text-slate-800">

                  {datos.asignacion.numeroAsignacion ||
                    'No registrado'}

                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">

                  Fecha de asignación

                </p>

                <p className="mt-1 text-slate-800">

                  {formatearFecha(
                    datos.asignacion.fechaAsignacion
                  )}

                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">

                  Código institucional

                </p>

                <p className="mt-1 font-semibold
                              text-blue-800">

                  {datos.detalle.codigoInstitucional ||
                    'No registrado'}

                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">

                  Descripción del activo

                </p>

                <p className="mt-1 text-slate-800">

                  {datos.activo?.descripcion ||
                    'No disponible'}

                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">

                  Estado actual del activo

                </p>

                <p className="mt-1 text-slate-800">

                  {datos.activo?.estado ||
                    'No consultado'}

                </p>

              </div>

              <div>

                <p className="text-sm text-slate-500">

                  Devolución prevista

                </p>

                <p className="mt-1 text-slate-800">

                  {formatearFecha(

                    datos.detalle.fechaDevolucionPrevista

                  )}

                </p>

              </div>

            </div>

          </section>

          {/* OPERACION NO PERMITIDA */}

          {datos.motivoBloqueo && (

            <div
              role="alert"
              className="rounded-lg border
                         border-amber-200 bg-amber-50
                         p-5 text-sm text-amber-800"
            >

              <p className="font-semibold">

                Devolución no permitida

              </p>

              <p className="mt-2">

                {datos.motivoBloqueo}

              </p>

              {datos.detalle.fechaDevolucion && (

                <p className="mt-2">

                  Fecha de devolución registrada:{' '}

                  {formatearFecha(

                    datos.detalle.fechaDevolucion

                  )}

                </p>

              )}

            </div>

          )}

          {/* FORMULARIO DE DEVOLUCION */}

          {!datos.motivoBloqueo && (

            <form
              onSubmit={guardarDevolucion}
              className="space-y-6"
            >

              <section className={CLASE_TARJETA}>

                <h2 className="mb-5 text-xl
                               font-semibold
                               text-slate-800">

                  Datos de devolución

                </h2>

                <label className="block space-y-2">

                  <span className="block text-sm
                                   font-medium
                                   text-slate-700">

                    Fecha y hora de devolución *

                  </span>

                  <input
                    type="datetime-local"
                    step={1}
                    required
                    value={fechaDevolucion}
                    disabled={guardando}
                    onChange={(evento) =>

                      setFechaDevolucion(
                        evento.target.value
                      )

                    }
                    className={CLASE_INPUT}
                  />

                </label>

              </section>

              {/* CAMBIO DE ESTADO */}

              <section className="rounded-xl border
                                  border-blue-200
                                  bg-blue-50 p-6">

                <h2 className="font-semibold
                               text-blue-900">

                  Resultado de la devolución

                </h2>

                <div className="mt-4 flex flex-wrap
                                items-center gap-4">

                  <span className="rounded-full
                                   bg-blue-100
                                   px-4 py-2 text-sm
                                   text-blue-800">

                    Asignado

                  </span>

                  <span className="text-slate-500">

                    →

                  </span>

                  <span className="rounded-full
                                   bg-green-100
                                   px-4 py-2 text-sm
                                   text-green-800">

                    Disponible

                  </span>

                </div>

                <p className="mt-4 text-sm
                              text-blue-800">

                  Se actualizará el estado del activo,
                  el detalle de la asignación y
                  el historial de movimientos.

                </p>

              </section>

              {/* BOTONES DEL FORMULARIO */}

              <div className="flex flex-wrap
                              items-center
                              justify-between gap-4
                              rounded-xl border
                              border-slate-200
                              bg-white p-5 shadow-sm">

                <p className="text-xs text-slate-500">

                  * Campos obligatorios

                </p>

                <div className="flex flex-wrap gap-3">

                  {!guardando && (

                    <Link
                      to={rutaDetalle}
                      className="rounded-lg border
                                 border-slate-300
                                 bg-white px-5 py-3
                                 text-sm text-slate-700
                                 hover:bg-slate-50"
                    >

                      Cancelar

                    </Link>

                  )}

                  <button
                    type="submit"
                    disabled={guardando}
                    className="rounded-lg bg-green-700
                               px-5 py-3 text-sm
                               font-medium text-white
                               hover:bg-green-800
                               disabled:opacity-50"
                  >

                    {guardando

                      ? 'Registrando devolución...'

                      : 'Confirmar devolución'}

                  </button>

                </div>

              </div>

            </form>

          )}

        </>

      )}

    </div>

  );

}

// ==========================================
// PAGINA PRINCIPAL
// ==========================================

export default function RegistrarDevolucionActivoPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  const {

    idAsignacion,

    idDetalleAsignacion,

  } = useParams<{

    idAsignacion: string;

    idDetalleAsignacion: string;

  }>();

  // ==========================================
  // VALIDAR SESION
  // ==========================================

  if (!sesion || !token) {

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
  // VALIDAR PERMISOS
  // ==========================================

  if (sesion.rol !== 'ADMINISTRADOR') {

    return (

      <div className="space-y-4">

        <div
          role="alert"
          className="rounded-lg bg-red-50
                     p-5 text-red-700"
        >

          No tiene permisos para registrar devoluciones.

        </div>

        <Link
          to={RUTA_ASIGNACIONES}
          className="text-sm text-blue-800
                     hover:underline"
        >

          Volver a las asignaciones

        </Link>

      </div>

    );

  }

  // ==========================================
  // VALIDAR IDENTIFICADORES
  // ==========================================

  if (

    !identificadorValido(idAsignacion) ||

    !identificadorValido(idDetalleAsignacion)

  ) {

    return (

      <div className="space-y-4">

        <div
          role="alert"
          className="rounded-lg bg-red-50
                     p-5 text-red-700"
        >

          Los identificadores de la devolución
          no son válidos.

        </div>

        <Link
          to={RUTA_ASIGNACIONES}
          className="text-sm text-blue-800
                     hover:underline"
        >

          Volver a las asignaciones

        </Link>

      </div>

    );

  }

  // ==========================================
  // MOSTRAR FORMULARIO
  // ==========================================

  return (

    <FormularioDevolucion

      key={
        `${idAsignacion}-${idDetalleAsignacion}-${sesion.idUsuario}-${sesion.expiresAtUtc}`
      }

      idAsignacion={Number(idAsignacion)}

      idDetalleAsignacion={
        Number(idDetalleAsignacion)
      }

      token={token}

    />

  );

}