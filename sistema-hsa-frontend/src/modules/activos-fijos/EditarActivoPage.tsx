import { useEffect, useState, useRef } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { Link, useNavigate, useParams } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerActivoPorCodigo,
  actualizarActivo,
} from './api/activoFijoApi';

import { obtenerParametros } from './api/catalogosApi';

import type {
  ActivoFijoDetalle,
  ActualizarActivoFijoDto,
} from './types/activoFijo';

import type { Parametro } from './types/catalogos';

// ==========================================
// ESTILOS DEL FORMULARIO
// ==========================================

const estiloCampo =
  'mt-1 w-full min-w-0 rounded-md border ' +
  'border-slate-300 bg-white px-3 py-2 text-sm ' +
  'text-slate-800 outline-none focus:border-blue-600 ' +
  'focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100';

const estiloSeccion =
  'rounded-xl border border-slate-200 ' +
  'bg-white p-4 shadow-sm sm:p-5';

interface CampoProps {
  etiqueta: string;
  children: ReactNode;
  className?: string;
}

function Campo({
  etiqueta,
  children,
  className = '',
}: CampoProps) {

  return (
    <label className={`block min-w-0 ${className}`}>

      <span className="text-sm font-medium text-slate-700">
        {etiqueta}
      </span>

      {children}

    </label>
  );
}

// ==========================================
// OBTENER GRUPOS DE PARAMETROS
// ==========================================

function obtenerGrupo(
  parametros: Parametro[],
  codigoPadre: string
): Parametro[] {

  const padre = parametros.find(
    (p) =>
      p.codigo === codigoPadre &&
      p.idParametroPadre === null &&
      p.activo
  );

  if (!padre) {
    throw new Error(
      `No se encontró el grupo ${codigoPadre}.`
    );
  }

  return parametros
    .filter(
      (p) =>
        p.idParametroPadre === padre.idParametro &&
        p.activo
    )
    .sort((a, b) => a.orden - b.orden);
}

// ==========================================
// TIPOS DEL FORMULARIO
// ==========================================

interface DatosEdicion {
  activo: ActivoFijoDetalle;
  categorias: Parametro[];
  tiposMobiliario: Parametro[];
  fuentesFinanciamiento: Parametro[];
}

interface FormularioProps {
  datos: DatosEdicion;
  token: string;
}

// ==========================================
// FORMULARIO DE EDICION
// ==========================================

function FormularioEdicion({
  datos,
  token,
}: FormularioProps) {

  const navigate = useNavigate();

  const {
    activo,
    categorias,
    tiposMobiliario,
    fuentesFinanciamiento,
  } = datos;

  const [idCategoria, setIdCategoria] = useState(
    String(activo.idCategoria)
  );

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const enviando = useRef(false);

  const rutaDetalle =
    `/activos-fijos/${encodeURIComponent(
      activo.codigoInstitucional
    )}`;

  const esMobiliario = categorias.some(
    (categoria) =>
      categoria.idParametro === Number(idCategoria) &&
      categoria.codigo === 'CAT_MOBILIARIO'
  );

  // ========================================
  // GUARDAR CAMBIOS
  // ========================================

  async function manejarActualizacion(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (enviando.current) return;

    setError('');

    const formulario = new FormData(
      event.currentTarget
    );

    function leerCampo(nombre: string): string {

      return String(
        formulario.get(nombre) ?? ''
      ).trim();

    }

    function leerOpcional(
      nombre: string
    ): string | null {

      return leerCampo(nombre) || null;

    }

    function leerIdOpcional(
      nombre: string
    ): number | null {

      const valor = leerCampo(nombre);

      return valor ? Number(valor) : null;

    }

    const cambios: ActualizarActivoFijoDto = {

      fechaAdquisicion:
        leerCampo('fechaAdquisicion'),

      descripcion:
        leerCampo('descripcion'),

      numeroSerie:
        leerOpcional('numeroSerie'),

      marca:
        leerOpcional('marca'),

      modelo:
        leerOpcional('modelo'),

      capacidad:
        leerOpcional('capacidad'),

      idCategoria:
        Number(idCategoria),

      idTipoMobiliario:
        esMobiliario
          ? leerIdOpcional('idTipoMobiliario')
          : null,

      // EL ESTADO NO SE MODIFICA DIRECTAMENTE

      idEstado:
        activo.idEstado,

      // LA UBICACION SE MODIFICA MEDIANTE TRASLADO

      idUbicacion:
        activo.idUbicacion,

      idFuenteFinanciamiento:
        leerIdOpcional('idFuenteFinanciamiento'),

      observaciones:
        leerOpcional('observaciones'),

    };

    if (
      !cambios.descripcion ||
      !cambios.fechaAdquisicion ||
      !categorias.some(
        (p) => p.idParametro === cambios.idCategoria
      )
    ) {

      setError(
        'Complete los campos obligatorios y ' +
        'seleccione una categoría activa.'
      );

      return;

    }

    if (
      cambios.idTipoMobiliario !== null &&
      !tiposMobiliario.some(
        (p) => p.idParametro === cambios.idTipoMobiliario
      )
    ) {

      setError(
        'Seleccione un tipo de mobiliario activo.'
      );

      return;

    }

    if (
      cambios.idFuenteFinanciamiento !== null &&
      !fuentesFinanciamiento.some(
        (p) =>
          p.idParametro === cambios.idFuenteFinanciamiento
      )
    ) {

      setError(
        'Seleccione una fuente de financiamiento activa.'
      );

      return;

    }

    enviando.current = true;
    setGuardando(true);

    try {

      await actualizarActivo(
        activo.codigoInstitucional,
        cambios,
        token
      );

      navigate(rutaDetalle, { replace: true });

    } catch (err: unknown) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el activo.'
      );

    } finally {

      enviando.current = false;
      setGuardando(false);

    }

  }

  return (

    <form
      onSubmit={manejarActualizacion}
      className="space-y-4"
    >

      <fieldset
        disabled={guardando}
        className="min-w-0 space-y-4"
      >

        {/* INFORMACION GENERAL */}

        <section className={estiloSeccion}>

          <h2 className="mb-4 border-b border-slate-200
                         pb-3 text-base font-bold
                         text-slate-800">

            Información general

          </h2>

          <div className="grid grid-cols-1 gap-3
                          sm:grid-cols-2 lg:grid-cols-4">

            <Campo etiqueta="Código institucional">

              <input
                value={activo.codigoInstitucional}
                readOnly
                className={`${estiloCampo} !bg-slate-100`}
              />

            </Campo>

            <Campo etiqueta="Fecha de adquisición *">

              <input
                name="fechaAdquisicion"
                type="date"
                defaultValue={
                  activo.fechaAdquisicion.slice(0, 10)
                }
                required
                className={estiloCampo}
              />

            </Campo>

            <Campo
              etiqueta="Descripción *"
              className="sm:col-span-2"
            >

              <input
                name="descripcion"
                defaultValue={activo.descripcion ?? ''}
                maxLength={250}
                required
                className={estiloCampo}
              />

            </Campo>

            <Campo etiqueta="Marca">

              <input
                name="marca"
                defaultValue={activo.marca ?? ''}
                maxLength={100}
                className={estiloCampo}
              />

            </Campo>

            <Campo etiqueta="Modelo">

              <input
                name="modelo"
                defaultValue={activo.modelo ?? ''}
                maxLength={100}
                className={estiloCampo}
              />

            </Campo>

            <Campo etiqueta="Número de serie">

              <input
                name="numeroSerie"
                defaultValue={activo.numeroSerie ?? ''}
                maxLength={100}
                className={estiloCampo}
              />

            </Campo>

            <Campo etiqueta="Capacidad">

              <input
                name="capacidad"
                defaultValue={activo.capacidad ?? ''}
                maxLength={100}
                className={estiloCampo}
              />

            </Campo>

          </div>

        </section>

        {/* CLASIFICACION Y UBICACION */}

        <section className={estiloSeccion}>

          <h2 className="mb-4 border-b border-slate-200
                         pb-3 text-base font-bold
                         text-slate-800">

            Clasificación y ubicación

          </h2>

          <div className="grid grid-cols-1
                          gap-3 sm:grid-cols-2">

            <Campo etiqueta="Categoría *">

              <select
                name="idCategoria"
                value={idCategoria}
                required
                onChange={(e) =>
                  setIdCategoria(e.target.value)
                }
                className={estiloCampo}
              >

                <option value="">
                  Seleccionar categoría
                </option>

                {!categorias.some(
                  (p) =>
                    p.idParametro === activo.idCategoria
                ) && (

                  <option
                    value={activo.idCategoria}
                    disabled
                  >
                    {activo.categoria} (inactiva)
                  </option>

                )}

                {categorias.map((categoria) => (

                  <option
                    key={categoria.idParametro}
                    value={categoria.idParametro}
                  >
                    {categoria.nombre}
                  </option>

                ))}

              </select>

            </Campo>

            {/* TIPO DE MOBILIARIO */}

            {esMobiliario && (

              <Campo etiqueta="Tipo de mobiliario">

                <select
                  name="idTipoMobiliario"
                  defaultValue={
                    activo.idTipoMobiliario ?? ''
                  }
                  className={estiloCampo}
                >

                  <option value="">
                    Sin tipo de mobiliario
                  </option>

                  {activo.idTipoMobiliario !== null &&
                    !tiposMobiliario.some(
                      (p) =>
                        p.idParametro ===
                        activo.idTipoMobiliario
                    ) && (

                    <option
                      value={activo.idTipoMobiliario}
                      disabled
                    >
                      {activo.tipoMobiliario} (inactivo)
                    </option>

                  )}

                  {tiposMobiliario.map((tipo) => (

                    <option
                      key={tipo.idParametro}
                      value={tipo.idParametro}
                    >
                      {tipo.nombre}
                    </option>

                  ))}

                </select>

              </Campo>

            )}

            {/* FUENTE DE FINANCIAMIENTO */}

            <Campo etiqueta="Fuente de financiamiento">

              <select
                name="idFuenteFinanciamiento"
                defaultValue={
                  activo.idFuenteFinanciamiento ?? ''
                }
                className={estiloCampo}
              >

                <option value="">
                  Sin fuente de financiamiento
                </option>

                {activo.idFuenteFinanciamiento !== null &&
                  !fuentesFinanciamiento.some(
                    (p) =>
                      p.idParametro ===
                      activo.idFuenteFinanciamiento
                  ) && (

                  <option
                    value={activo.idFuenteFinanciamiento}
                    disabled
                  >
                    {activo.fuenteFinanciamiento} (inactiva)
                  </option>

                )}

                {fuentesFinanciamiento.map((fuente) => (

                  <option
                    key={fuente.idParametro}
                    value={fuente.idParametro}
                  >
                    {fuente.nombre}
                  </option>

                ))}

              </select>

            </Campo>

            {/* UBICACION NO EDITABLE */}

            <Campo etiqueta="Ubicación actual">

              <input
                value={
                  `${activo.codigoUbicacion ?? ''} - ` +
                  `${activo.ubicacion ?? ''}`
                }
                readOnly
                className={`${estiloCampo} !bg-slate-100`}
              />

              <span className="mt-1 block text-xs
                               text-slate-500">
                Se modifica mediante traslado.
              </span>

            </Campo>

            {/* ESTADO NO EDITABLE */}

            <Campo etiqueta="Estado actual">

              <input
                value={activo.estado ?? ''}
                readOnly
                className={`${estiloCampo} !bg-slate-100`}
              />

              <span className="mt-1 block text-xs
                               text-slate-500">
                Se modifica mediante su operación correspondiente.
              </span>

            </Campo>

            {/* OBSERVACIONES */}

            <Campo
              etiqueta="Observaciones"
              className="sm:col-span-2"
            >

              <textarea
                name="observaciones"
                defaultValue={activo.observaciones ?? ''}
                maxLength={500}
                rows={2}
                className={estiloCampo}
              />

            </Campo>

          </div>

        </section>

        {/* MENSAJE DE ERROR */}

        {error && (

          <div
            role="alert"
            className="rounded-lg bg-red-100
                       p-4 text-sm text-red-700"
          >
            {error}
          </div>

        )}

        {/* BOTONES DE ACCION */}

        <div className="flex flex-wrap items-center
                        justify-between gap-3 rounded-xl
                        border border-slate-200
                        bg-white p-4">

          <p className="text-xs text-slate-500">
            * Campos obligatorios
          </p>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={() => navigate(rutaDetalle)}
              className="rounded-lg border border-slate-300
                         bg-white px-5 py-2 text-sm
                         font-medium text-slate-700
                         hover:bg-slate-100"
            >

              Cancelar

            </button>

            <button
              type="submit"
              disabled={guardando}
              className="rounded-lg bg-blue-800
                         px-5 py-2 text-sm font-medium
                         text-white hover:bg-blue-900
                         disabled:opacity-50"
            >

              {guardando
                ? 'Guardando cambios...'
                : 'Guardar cambios'}

            </button>

          </div>

        </div>

      </fieldset>

    </form>

  );

}

// ==========================================
// PAGINA PRINCIPAL DE EDICION
// ==========================================

export default function EditarActivoPage() {

  const { codigoInstitucional } = useParams();

  const { sesion } = useAuth();
  const token = sesion?.accessToken;

  const [resultado, setResultado] = useState<{
    codigo: string;
    datos: DatosEdicion | null;
    error: string;
  } | null>(null);

  // ========================================
  // CARGAR ACTIVO Y CATALOGOS
  // ========================================

  useEffect(() => {

    if (!codigoInstitucional || !token) return;

    const controlador = new AbortController();

    async function cargarDatos(
      codigo: string,
      tokenActual: string
    ) {

      try {

        const [activo, parametros] = await Promise.all([

          obtenerActivoPorCodigo(
            codigo,
            tokenActual,
            controlador.signal
          ),

          obtenerParametros(
            tokenActual,
            controlador.signal
          ),

        ]);

        const datos: DatosEdicion = {

          activo,

          categorias: obtenerGrupo(
            parametros,
            'CATEGORIA_ACTIVO'
          ),

          tiposMobiliario: obtenerGrupo(
            parametros,
            'TIPO_MOBILIARIO'
          ),

          fuentesFinanciamiento: obtenerGrupo(
            parametros,
            'FUENTE_FINANCIAMIENTO'
          ),

        };

        if (controlador.signal.aborted) return;

        setResultado({
          codigo,
          datos,
          error: '',
        });

      } catch (err: unknown) {

        if (controlador.signal.aborted) return;

        setResultado({
          codigo,
          datos: null,
          error: err instanceof Error
            ? err.message
            : 'No se pudo cargar el activo.',
        });

      }

    }

    void cargarDatos(
      codigoInstitucional,
      token
    );

    return () => controlador.abort();

  }, [codigoInstitucional, token]);

  const consultaActual =
    resultado?.codigo === codigoInstitucional
      ? resultado
      : null;

  const rutaDetalle = codigoInstitucional
    ? `/activos-fijos/${encodeURIComponent(
        codigoInstitucional
      )}`
    : '/activos-fijos';

  return (

    <div className="mx-auto max-w-6xl space-y-4">

      <Link
        to={rutaDetalle}
        className="inline-block text-sm font-medium
                   text-blue-800 hover:underline"
      >

        ← Volver a la ficha del activo

      </Link>

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-3">

        <div>

          <h1 className="text-2xl font-bold text-slate-800">
            Editar activo fijo
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {codigoInstitucional}
          </p>

        </div>

        {consultaActual?.datos && (

          <span className="rounded-full bg-blue-100
                           px-4 py-2 text-sm font-medium
                           text-blue-800">

            Estado: {consultaActual.datos.activo.estado}

          </span>

        )}

      </div>

      {/* CARGANDO */}

      {!consultaActual && (

        <div className="rounded-xl bg-white p-6
                        text-center text-slate-500">
          Cargando información del activo...
        </div>

      )}

      {/* ERROR */}

      {consultaActual?.error && (

        <div
          role="alert"
          className="rounded-lg bg-red-100
                     p-4 text-red-700"
        >
          {consultaActual.error}
        </div>

      )}

      {/* FORMULARIO */}

      {consultaActual?.datos && token && (

        <FormularioEdicion
          key={codigoInstitucional}
          datos={consultaActual.datos}
          token={token}
        />

      )}

    </div>

  );

}