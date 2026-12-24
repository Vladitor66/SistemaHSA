
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivos } from './api/activoFijoApi';
import { obtenerParametros } from './api/catalogosApi';
import { obtenerPersonal } from './api/personalApi';
import { crearAsignacion } from './api/asignacionActivoApi';

import type { ActivoFijo } from './types/activoFijo';
import type { Parametro } from './types/catalogos';
import type { PersonalResumen } from './types/personal';
import type { CrearAsignacionActivoDto } from './types/asignacionActivo';

// ==========================================
// TIPOS
// ==========================================

interface CatalogosRegistro {
  personal: PersonalResumen[];
  activosDisponibles: ActivoFijo[];
}

interface DetalleFormulario {
  codigoInstitucional: string;
  fechaDevolucionPrevista: string;
  observaciones: string;
}

// ==========================================
// ESTILOS
// ==========================================

const campo =
  'mt-1.5 w-full rounded-md border border-slate-300 ' +
  'bg-white px-3 py-2 text-sm text-slate-800 ' +
  'outline-none focus:border-slate-500 ' +
  'focus:ring-1 focus:ring-slate-300 disabled:bg-slate-100';

const etiqueta =
  'block text-sm font-medium text-slate-700';

const tarjeta =
  'rounded-lg border border-slate-200 bg-white p-4 sm:p-5';

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function fechaHoy(): string {

  const fecha = new Date();

  const anio = fecha.getFullYear();

  const mes = String(
    fecha.getMonth() + 1
  ).padStart(2, '0');

  const dia = String(
    fecha.getDate()
  ).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function convertirFecha(fecha: string) {

  return fecha ? `${fecha}T00:00:00` : null;

}

function nombrePersonal(personal: PersonalResumen) {

  return `${personal.nombres} ${personal.apellidos}`.trim();

}

function normalizarBusqueda(valor: string) {

  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

}

function obtenerGrupo(
  parametros: Parametro[],
  codigoPadre: string
): Parametro[] {

  const padre = parametros.find(
    (parametro) =>
      parametro.codigo === codigoPadre &&
      parametro.idParametroPadre === null &&
      parametro.activo
  );

  if (!padre) {
    throw new Error(
      `No se encontró el catálogo ${codigoPadre}.`
    );
  }

  return parametros
    .filter(
      (parametro) =>
        parametro.idParametroPadre === padre.idParametro &&
        parametro.activo
    )
    .sort((a, b) => a.orden - b.orden);

}

// ==========================================
// PAGINA DE REGISTRO
// ==========================================

export default function RegistrarAsignacionActivoPage() {

  const navigate = useNavigate();

  const { sesion } = useAuth();

  const token = sesion?.accessToken;

  // ==========================================
  // ESTADOS
  // ==========================================

  const [catalogos, setCatalogos] =
    useState<CatalogosRegistro | null>(null);

  const [errorCatalogos, setErrorCatalogos] = useState('');
  const [errorRegistro, setErrorRegistro] = useState('');

  const [numeroAsignacion, setNumeroAsignacion] = useState('');
  const [idPersonal, setIdPersonal] = useState('');
  const [fechaAsignacion, setFechaAsignacion] = useState(fechaHoy);

  const [numeroActa, setNumeroActa] = useState('');
  const [fechaActa, setFechaActa] = useState('');
  const [archivoActaPdf, setArchivoActaPdf] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const [busquedaActivo, setBusquedaActivo] = useState('');
  const [codigoSeleccionado, setCodigoSeleccionado] = useState('');

  const [detalles, setDetalles] =
    useState<DetalleFormulario[]>([]);

  const [guardando, setGuardando] = useState(false);

  const enviando = useRef(false);

  // ==========================================
  // CARGAR DATOS DEL SISTEMA
  // ==========================================

  useEffect(() => {

    if (!token) return;

    const controlador = new AbortController();

    Promise.all([

      obtenerPersonal(token, controlador.signal),

      obtenerActivos(token, controlador.signal),

      obtenerParametros(token, controlador.signal),

    ])
      .then(([personal, activos, parametros]) => {

        if (controlador.signal.aborted) return;

        const estados = obtenerGrupo(
          parametros,
          'ESTADO_ACTIVO'
        );

        const disponible = estados.find(
          (estado) => estado.codigo === 'EST_DISPONIBLE'
        );

        if (!disponible) {
          throw new Error(
            'No se encontró el estado Disponible.'
          );
        }

        if (activos.some(
          (activo) => typeof activo.idEstado !== 'number'
        )) {
          throw new Error(
            'El listado de activos no incluye sus identificadores de estado.'
          );
        }

        setCatalogos({

          personal,

          activosDisponibles: activos.filter(
            (activo) =>
              activo.idEstado === disponible.idParametro
          ),

        });

        setErrorCatalogos('');

      })
      .catch((err: unknown) => {

        if (controlador.signal.aborted) return;

        setErrorCatalogos(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los datos.'
        );

      });

    return () => controlador.abort();

  }, [token]);

  // ==========================================
  // DATOS SELECCIONADOS
  // ==========================================

  const personalSeleccionado =
    catalogos?.personal.find(
      (persona) =>
        persona.idPersonal === Number(idPersonal)
    );

  const textoBusqueda =
    normalizarBusqueda(busquedaActivo);

  const activosFiltrados =
    (catalogos?.activosDisponibles ?? [])
      .filter(
        (activo) =>
          !detalles.some(
            (detalle) =>
              detalle.codigoInstitucional ===
              activo.codigoInstitucional
          )
      )
      .filter((activo) =>

        [
          activo.codigoInstitucional,
          activo.descripcion,
          activo.marca,
          activo.modelo,
          activo.ubicacion,
        ].some((valor) =>
          normalizarBusqueda(valor ?? '').includes(textoBusqueda)
        )

      );

  const activoSeleccionado =
    activosFiltrados.find(
      (activo) =>
        activo.codigoInstitucional === codigoSeleccionado
    );

  // ==========================================
  // AGREGAR ACTIVO
  // ==========================================

  function agregarActivo() {

    if (!activoSeleccionado || enviando.current) return;

    setErrorRegistro('');

    setDetalles((anteriores) => {

      if (anteriores.some(
        (detalle) =>
          detalle.codigoInstitucional.toLowerCase() ===
          activoSeleccionado.codigoInstitucional.toLowerCase()
      )) {
        return anteriores;
      }

      return [
        ...anteriores,
        {
          codigoInstitucional:
            activoSeleccionado.codigoInstitucional,
          fechaDevolucionPrevista: '',
          observaciones: '',
        },
      ];

    });

    setCodigoSeleccionado('');
    setBusquedaActivo('');

  }

  // ==========================================
  // QUITAR ACTIVO
  // ==========================================

  function quitarActivo(codigo: string) {

    if (enviando.current) return;

    setDetalles((anteriores) =>
      anteriores.filter(
        (detalle) =>
          detalle.codigoInstitucional !== codigo
      )
    );

  }

  // ==========================================
  // MODIFICAR DETALLE
  // ==========================================

  function actualizarDetalle(
    codigo: string,
    campo: 'fechaDevolucionPrevista' | 'observaciones',
    valor: string
  ) {

    if (enviando.current) return;

    setDetalles((anteriores) =>
      anteriores.map((detalle) =>
        detalle.codigoInstitucional === codigo
          ? { ...detalle, [campo]: valor }
          : detalle
      )
    );

  }

  // ==========================================
  // GUARDAR ASIGNACION
  // ==========================================

  async function guardar(
    evento: FormEvent<HTMLFormElement>
  ) {

    evento.preventDefault();

    if (!token || !catalogos || enviando.current) return;

    setErrorRegistro('');

    const numero = numeroAsignacion.trim();

    // VALIDAR NUMERO

    if (!numero || numero.length > 30) {
      setErrorRegistro(
        'Ingrese un número de asignación de hasta 30 caracteres.'
      );
      return;
    }

    // VALIDAR TRABAJADOR

    if (!personalSeleccionado) {
      setErrorRegistro(
        'Seleccione al trabajador responsable.'
      );
      return;
    }

    // VALIDAR FECHA

    if (!fechaAsignacion) {
      setErrorRegistro(
        'Ingrese la fecha de asignación.'
      );
      return;
    }

    // VALIDAR DOCUMENTACION

    if (
      numeroActa.trim().length > 30 ||
      archivoActaPdf.trim().length > 500 ||
      observaciones.trim().length > 500
    ) {
      setErrorRegistro(
        'Revise los datos de la documentación. Se superó la longitud permitida.'
      );
      return;
    }

    // VALIDAR ACTIVOS

    if (detalles.length === 0) {
      setErrorRegistro(
        'Agregue al menos un activo a la entrega.'
      );
      return;
    }

    const codigos = new Set<string>();

    for (const detalle of detalles) {

      const codigo = detalle.codigoInstitucional.trim();

      const existe = catalogos.activosDisponibles.some(
        (activo) =>
          activo.codigoInstitucional === codigo
      );

      if (!codigo || codigo.length > 30 || !existe) {
        setErrorRegistro(
          `El activo ${codigo} no está disponible.`
        );
        return;
      }

      if (codigos.has(codigo.toLowerCase())) {
        setErrorRegistro(
          `El activo ${codigo} está repetido.`
        );
        return;
      }

      codigos.add(codigo.toLowerCase());

      if (
        detalle.fechaDevolucionPrevista &&
        detalle.fechaDevolucionPrevista < fechaAsignacion
      ) {
        setErrorRegistro(
          `La fecha prevista de retorno de ${codigo} no puede ser anterior a la entrega.`
        );
        return;
      }

      if (detalle.observaciones.trim().length > 500) {
        setErrorRegistro(
          `Las observaciones de ${codigo} superan los 500 caracteres.`
        );
        return;
      }

    }

    // ==========================================
    // PREPARAR SOLICITUD
    // ==========================================

    const solicitud: CrearAsignacionActivoDto = {

      numeroAsignacion: numero,

      idPersonal: personalSeleccionado.idPersonal,

      fechaAsignacion:
        `${fechaAsignacion}T00:00:00`,

      fechaActa: convertirFecha(fechaActa),

      numeroActa:
        numeroActa.trim() || null,

      archivoActaPdf:
        archivoActaPdf.trim() || null,

      estadoAsignacion: 'ASG_BORRADOR',

      observaciones:
        observaciones.trim() || null,

      detalles: detalles.map((detalle) => ({

        codigoInstitucional:
          detalle.codigoInstitucional,

        fechaDevolucionPrevista:
          convertirFecha(
            detalle.fechaDevolucionPrevista
          ),

        observaciones:
          detalle.observaciones.trim() || null,

      })),

    };

    // ==========================================
    // ENVIAR SOLICITUD
    // ==========================================

    enviando.current = true;
    setGuardando(true);

    try {

      const resultado = await crearAsignacion(
        solicitud,
        token
      );

      if (
        !Number.isInteger(resultado.idAsignacion) ||
        resultado.idAsignacion <= 0
      ) {
        throw new Error(
          'No se pudo identificar la asignación registrada. Consulte el listado antes de reintentar.'
        );
      }

      navigate(
        `/activos-fijos/asignaciones/${resultado.idAsignacion}`,
        { replace: true }
      );

    } catch (err: unknown) {

      setErrorRegistro(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la entrega. Consulte el listado antes de reintentar.'
      );

    } finally {

      enviando.current = false;
      setGuardando(false);

    }

  }

  // ==========================================
  // VALIDAR SESION
  // ==========================================

  if (!token) {

    return (
      <p className="p-6 text-red-700">
        No existe una sesión válida.
      </p>
    );

  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto w-full max-w-3xl space-y-4">

      {/* VOLVER */}

      <Link
        to="/activos-fijos/asignaciones"
        className="inline-block text-sm text-slate-600 hover:text-slate-900"
      >
        ← Volver a las asignaciones
      </Link>

      {/* ENCABEZADO */}

      <header className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h1 className="text-2xl font-semibold text-slate-800">
            Nueva entrega
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Registre los bienes que recibirá un trabajador.
          </p>
        </div>

        <span className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
          Borrador
        </span>

      </header>

      {/* EXPLICACION BREVE */}

      <p className="text-sm leading-relaxed text-slate-600">
        Complete los datos, agregue los bienes y guarde el registro.
        Podrá confirmar la entrega posteriormente.
      </p>

      {/* ERROR DE CATALOGOS */}

      {errorCatalogos && (

        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorCatalogos}
        </div>

      )}

      {/* CARGANDO */}

      {!catalogos && !errorCatalogos && (

        <div className={tarjeta}>
          <p className="py-6 text-center text-sm text-slate-500">
            Cargando trabajadores y bienes disponibles...
          </p>
        </div>

      )}

      {/* FORMULARIO */}

      {catalogos && (

        <form onSubmit={guardar} className="space-y-4">

          <fieldset
            disabled={guardando}
            className="min-w-0 space-y-4"
          >

            {/* DATOS DE LA ENTREGA */}

            <section className={tarjeta}>

              <h2 className="mb-4 text-base font-semibold text-slate-800">
                Datos de la entrega
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                <label className={etiqueta}>
                  Número de asignación *
                  <input
                    required
                    maxLength={30}
                    value={numeroAsignacion}
                    onChange={(e) => setNumeroAsignacion(e.target.value)}
                    placeholder="Ej. ASG-2026-008"
                    className={campo}
                  />
                </label>

                <label className={etiqueta}>
                  Fecha de entrega *
                  <input
                    type="date"
                    required
                    value={fechaAsignacion}
                    onChange={(e) => setFechaAsignacion(e.target.value)}
                    className={campo}
                  />
                </label>

                <label className={`${etiqueta} sm:col-span-2`}>
                  Trabajador que recibirá los bienes *
                  <select
                    required
                    value={idPersonal}
                    onChange={(e) => setIdPersonal(e.target.value)}
                    className={campo}
                  >
                    <option value="">
                      Seleccionar trabajador
                    </option>

                    {catalogos.personal.map((persona) => (
                      <option
                        key={persona.idPersonal}
                        value={persona.idPersonal}
                      >
                        {nombrePersonal(persona)}
                        {persona.cargo ? ` — ${persona.cargo}` : ''}
                      </option>
                    ))}
                  </select>
                </label>

              </div>

              {personalSeleccionado && (
                <div className="mt-3 rounded-md bg-slate-50 px-3 py-2">
                  <p className="text-sm font-medium text-slate-800">
                    {nombrePersonal(personalSeleccionado)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {personalSeleccionado.cargo || 'Cargo no registrado'}
                  </p>
                </div>
              )}

              {catalogos.personal.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                  No hay trabajadores registrados.
                </p>
              )}

            </section>

            {/* SELECCION DE BIENES */}

            <section className={tarjeta}>

              <div className="mb-4 flex items-center justify-between gap-3">

                <div>
                  <h2 className="text-base font-semibold text-slate-800">
                    Bienes que se entregarán
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Seleccione únicamente bienes disponibles.
                  </p>
                </div>

                <span className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">
                  {detalles.length}
                </span>

              </div>

              <label className={etiqueta}>
                Buscar bien
                <input
                  type="search"
                  value={busquedaActivo}
                  onChange={(e) => {
                    setBusquedaActivo(e.target.value);
                    setCodigoSeleccionado('');
                  }}
                  placeholder="Código, descripción o marca..."
                  className={campo}
                />
              </label>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">

                <select
                  aria-label="Seleccionar bien disponible"
                  value={codigoSeleccionado}
                  onChange={(e) => setCodigoSeleccionado(e.target.value)}
                  className={`${campo} mt-0 min-w-0 flex-1`}
                >

                  <option value="">
                    Seleccionar bien disponible
                  </option>

                  {activosFiltrados.map((activo) => (
                    <option
                      key={activo.codigoInstitucional}
                      value={activo.codigoInstitucional}
                    >
                      {activo.codigoInstitucional} — {activo.descripcion}
                    </option>
                  ))}

                </select>

                <button
                  type="button"
                  disabled={!activoSeleccionado}
                  onClick={agregarActivo}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Agregar bien
                </button>

              </div>

              {catalogos.activosDisponibles.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                  No hay bienes disponibles para entregar.
                </p>
              )}

              {catalogos.activosDisponibles.length > 0 &&
                activosFiltrados.length === 0 && (
                  <p className="mt-3 text-sm text-slate-500">
                    No se encontraron otros bienes disponibles.
                  </p>
                )}

              {/* LISTA DE BIENES AGREGADOS */}

              <div className="mt-4 space-y-3">

                {detalles.map((detalle, indice) => {

                  const activo = catalogos.activosDisponibles.find(
                    (item) =>
                      item.codigoInstitucional === detalle.codigoInstitucional
                  );

                  return (

                    <div
                      key={detalle.codigoInstitucional}
                      className="rounded-md border border-slate-200 p-3"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">

                          <p className="text-xs text-slate-500">
                            Bien {indice + 1}
                          </p>

                          <p className="mt-0.5 text-sm font-semibold text-slate-800">
                            {detalle.codigoInstitucional}
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            {activo?.descripcion}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {activo?.marca || 'Sin marca'}
                            {' · '}
                            {activo?.modelo || 'Sin modelo'}
                            {' · '}
                            {activo?.ubicacion}
                          </p>

                        </div>

                        <button
                          type="button"
                          onClick={() => quitarActivo(detalle.codigoInstitucional)}
                          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Quitar
                        </button>

                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">

                        <label className={etiqueta}>
                          Fecha prevista de retorno
                          <input
                            type="date"
                            min={fechaAsignacion || undefined}
                            value={detalle.fechaDevolucionPrevista}
                            onChange={(e) =>
                              actualizarDetalle(
                                detalle.codigoInstitucional,
                                'fechaDevolucionPrevista',
                                e.target.value
                              )
                            }
                            className={campo}
                          />
                        </label>

                        <label className={etiqueta}>
                          Observaciones
                          <input
                            maxLength={500}
                            value={detalle.observaciones}
                            onChange={(e) =>
                              actualizarDetalle(
                                detalle.codigoInstitucional,
                                'observaciones',
                                e.target.value
                              )
                            }
                            placeholder="Opcional"
                            className={campo}
                          />
                        </label>

                      </div>

                    </div>

                  );

                })}

                {detalles.length === 0 && (
                  <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      No hay bienes agregados.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Busque y seleccione los bienes que entregará.
                    </p>
                  </div>
                )}

              </div>

            </section>

            {/* DOCUMENTACION OPCIONAL */}

            <details className="rounded-lg border border-slate-200 bg-white">

              <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Documentación del acta (opcional)
              </summary>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-200 p-4 sm:grid-cols-2">

                <label className={etiqueta}>
                  Número de acta
                  <input
                    maxLength={30}
                    value={numeroActa}
                    onChange={(e) => setNumeroActa(e.target.value)}
                    placeholder="Ej. ACTA-2026-001"
                    className={campo}
                  />
                </label>

                <label className={etiqueta}>
                  Fecha del acta
                  <input
                    type="date"
                    value={fechaActa}
                    onChange={(e) => setFechaActa(e.target.value)}
                    className={campo}
                  />
                </label>

                <label className={`${etiqueta} sm:col-span-2`}>
                  Nombre o referencia del archivo
                  <input
                    maxLength={500}
                    value={archivoActaPdf}
                    onChange={(e) => setArchivoActaPdf(e.target.value)}
                    placeholder="Ej. ACTA-2026-001.pdf"
                    className={campo}
                  />
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    Este campo registra el nombre del documento. No realiza una carga de PDF.
                  </span>
                </label>

                <label className={`${etiqueta} sm:col-span-2`}>
                  Observaciones generales
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Información adicional (opcional)"
                    className={campo}
                  />
                </label>

              </div>

            </details>

          </fieldset>

          {/* RESUMEN */}

          <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">

            <h2 className="text-sm font-semibold text-slate-800">
              Resumen de la entrega
            </h2>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">

              <div>
                <p className="text-xs text-slate-500">
                  Trabajador
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {personalSeleccionado
                    ? nombrePersonal(personalSeleccionado)
                    : 'Sin seleccionar'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Bienes
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {detalles.length} seleccionados
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Estado
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  Borrador
                </p>
              </div>

            </div>

          </section>

          {/* ERROR */}

          {errorRegistro && (

            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {errorRegistro}
            </div>

          )}

          {/* ACCIONES */}

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">

            <p className="text-xs text-slate-500">
              * Campos obligatorios
            </p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">

              <button
                type="button"
                disabled={guardando}
                onClick={() =>
                  navigate('/activos-fijos/asignaciones')
                }
                className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  guardando ||
                  !numeroAsignacion.trim() ||
                  !personalSeleccionado ||
                  !fechaAsignacion ||
                  detalles.length === 0
                }
                className="rounded-md bg-slate-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {guardando
                  ? 'Guardando...'
                  : 'Guardar borrador'}
              </button>

            </div>

          </div>

        </form>

      )}

    </div>

  );

}
