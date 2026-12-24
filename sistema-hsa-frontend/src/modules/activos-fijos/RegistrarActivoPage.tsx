import { useEffect, useState, useRef } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { Link, useNavigate } from 'react-router';

import { useAuth } from '../../hooks/useAuth';

import {
  obtenerParametros,
  obtenerUbicacionesActivas,
} from './api/catalogosApi';

import { registrarActivo } from './api/activoFijoApi';

import type {
  Parametro,
  Ubicacion,
} from './types/catalogos';

import type {
  CrearActivoFijoDto,
} from './types/activoFijo';

// ==========================================
// TIPOS DE CATALOGOS
// ==========================================

interface CatalogosRegistro {
  categorias: Parametro[];
  tiposMobiliario: Parametro[];
  estadoDisponible: Parametro;
  fuentesFinanciamiento: Parametro[];
  ubicaciones: Ubicacion[];
}

// ==========================================
// ESTILOS COMPACTOS
// ==========================================

const estiloCampo =
  'mt-1 w-full min-w-0 rounded-md border ' +
  'border-slate-300 bg-white px-3 py-2 text-sm ' +
  'text-slate-800 outline-none ' +
  'focus:border-blue-600 focus:ring-1 ' +
  'focus:ring-blue-600 disabled:bg-slate-100';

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
// FILTRAR PARAMETROS POR GRUPO
// ==========================================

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
      `No se encontró el grupo ${codigoPadre}.`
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

export default function RegistrarActivoPage() {

  const { sesion } = useAuth();
  const token = sesion?.accessToken;
  const navigate = useNavigate();

  const [catalogos, setCatalogos] =
    useState<CatalogosRegistro | null>(null);

  const [errorCatalogos, setErrorCatalogos] =
    useState('');

  const [errorRegistro, setErrorRegistro] =
    useState('');

  const [idCategoria, setIdCategoria] =
    useState('');

  const [guardando, setGuardando] =
    useState(false);

  const enviando = useRef(false);

  // ========================================
  // CARGAR CATALOGOS
  // ========================================

  useEffect(() => {

    if (!token) return;

    const controlador = new AbortController();

    async function cargarCatalogos(tokenActual: string) {

      try {

        const [parametros, ubicaciones] =
          await Promise.all([

            obtenerParametros(
              tokenActual,
              controlador.signal
            ),

            obtenerUbicacionesActivas(
              tokenActual,
              controlador.signal
            ),

          ]);

        const categorias = obtenerGrupo(
          parametros,
          'CATEGORIA_ACTIVO'
        );

        const tiposMobiliario = obtenerGrupo(
          parametros,
          'TIPO_MOBILIARIO'
        );

        const estados = obtenerGrupo(
          parametros,
          'ESTADO_ACTIVO'
        );

        const fuentesFinanciamiento = obtenerGrupo(
          parametros,
          'FUENTE_FINANCIAMIENTO'
        );

        const estadoDisponible = estados.find(
          (estado) =>
            estado.codigo === 'EST_DISPONIBLE'
        );

        if (!estadoDisponible) {
          throw new Error(
            'No existe un estado Disponible activo.'
          );
        }

        if (
          categorias.length === 0 ||
          ubicaciones.length === 0
        ) {
          throw new Error(
            'No existen categorías o ubicaciones activas.'
          );
        }

        if (controlador.signal.aborted) return;

        setCatalogos({
          categorias,
          tiposMobiliario,
          estadoDisponible,
          fuentesFinanciamiento,
          ubicaciones,
        });

      } catch (err: unknown) {

        if (controlador.signal.aborted) return;

        setErrorCatalogos(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los catálogos.'
        );

      }

    }

    void cargarCatalogos(token);

    return () => controlador.abort();

  }, [token]);

  // ========================================
  // VERIFICAR CATEGORIA MOBILIARIO
  // ========================================

  const esMobiliario = catalogos?.categorias.some(
    (categoria) =>
      categoria.idParametro === Number(idCategoria) &&
      categoria.codigo === 'CAT_MOBILIARIO'
  ) ?? false;

  // ========================================
  // REGISTRAR ACTIVO
  // ========================================

  async function manejarRegistro(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (!token || !catalogos || enviando.current) {
      return;
    }

    setErrorRegistro('');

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

    const datos: CrearActivoFijoDto = {

      codigoInstitucional:
        leerCampo('codigoInstitucional'),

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

      idEstado:
        catalogos.estadoDisponible.idParametro,

      idUbicacion:
        Number(leerCampo('idUbicacion')),

      idFuenteFinanciamiento:
        leerIdOpcional('idFuenteFinanciamiento'),

      observaciones:
        leerOpcional('observaciones'),

    };

    if (
      !datos.codigoInstitucional ||
      !datos.descripcion ||
      !datos.fechaAdquisicion ||
      !datos.idCategoria ||
      !datos.idUbicacion
    ) {

      setErrorRegistro(
        'Complete todos los campos obligatorios.'
      );

      return;

    }

    if (
      !catalogos.categorias.some(
        (item) =>
          item.idParametro === datos.idCategoria
      ) ||
      !catalogos.ubicaciones.some(
        (item) =>
          item.idUbicacion === datos.idUbicacion
      )
    ) {

      setErrorRegistro(
        'Seleccione una categoría y ubicación válidas.'
      );

      return;

    }

    enviando.current = true;
    setGuardando(true);

    try {

      const activo = await registrarActivo(
        datos,
        token
      );

      navigate(
        `/activos-fijos/${encodeURIComponent(
          activo.codigoInstitucional
        )}`,
        { replace: true }
      );

    } catch (err: unknown) {

      setErrorRegistro(
        err instanceof TypeError
          ? 'Error de conexión. Consulte el inventario ' +
            'antes de intentar nuevamente.'
          : err instanceof Error
            ? err.message
            : 'No se pudo registrar el activo.'
      );

    } finally {

      enviando.current = false;
      setGuardando(false);

    }

  }

  // ========================================
  // INTERFAZ DEL FORMULARIO
  // ========================================

  return (

    <div className="mx-auto max-w-6xl space-y-4">

      {/* VOLVER AL INVENTARIO */}

      <Link
        to="/activos-fijos"
        className="inline-block text-sm font-medium
                   text-blue-800 hover:underline"
      >
        ← Volver al inventario
      </Link>

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center
                      justify-between gap-3">

        <div>

          <h1 className="text-2xl font-bold text-slate-800">
            Registrar activo fijo
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Incorporar un nuevo bien al inventario.
          </p>

        </div>

        {catalogos && (

          <span className="rounded-full bg-green-100
                           px-4 py-2 text-sm font-medium
                           text-green-700">

            Estado inicial: {
              catalogos.estadoDisponible.nombre
                ?? 'Disponible'
            }

          </span>

        )}

      </div>

      {/* ERROR DE CATALOGOS */}

      {errorCatalogos && (

        <div
          role="alert"
          className="rounded-lg bg-red-100
                     p-4 text-sm text-red-700"
        >
          {errorCatalogos}
        </div>

      )}

      {/* CARGANDO CATALOGOS */}

      {!catalogos && !errorCatalogos && (

        <div className="rounded-xl bg-white p-6
                        text-center text-slate-500">

          Cargando catálogos institucionales...

        </div>

      )}

      {/* FORMULARIO */}

      {catalogos && (

        <form
          onSubmit={manejarRegistro}
          className="space-y-4"
        >

          <fieldset
            disabled={guardando}
            className="min-w-0 space-y-4"
          >

            {/* SECCION 1: INFORMACION GENERAL */}

            <section className={estiloSeccion}>

              <h2 className="mb-4 border-b
                             border-slate-200 pb-3
                             text-base font-bold
                             text-slate-800">

                Información general

              </h2>

              <div className="grid grid-cols-1
                              gap-3 sm:grid-cols-2
                              lg:grid-cols-4">

                <Campo etiqueta="Código institucional *">

                  <input
                    name="codigoInstitucional"
                    type="text"
                    required
                    maxLength={30}
                    placeholder="Ej. AF-PRUEBA-004"
                    className={estiloCampo}
                  />

                </Campo>

                <Campo etiqueta="Fecha de adquisición *">

                  <input
                    name="fechaAdquisicion"
                    type="date"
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
                    type="text"
                    required
                    maxLength={250}
                    placeholder="Descripción del activo fijo"
                    className={estiloCampo}
                  />

                </Campo>

                <Campo etiqueta="Marca">

                  <input
                    name="marca"
                    maxLength={100}
                    placeholder="Ej. Dell"
                    className={estiloCampo}
                  />

                </Campo>

                <Campo etiqueta="Modelo">

                  <input
                    name="modelo"
                    maxLength={100}
                    placeholder="Modelo"
                    className={estiloCampo}
                  />

                </Campo>

                <Campo etiqueta="Número de serie">

                  <input
                    name="numeroSerie"
                    maxLength={100}
                    placeholder="Número de serie"
                    className={estiloCampo}
                  />

                </Campo>

                <Campo etiqueta="Capacidad">

                  <input
                    name="capacidad"
                    maxLength={100}
                    placeholder="Ej. 24 pulgadas"
                    className={estiloCampo}
                  />

                </Campo>

              </div>

            </section>

            {/* SECCION 2: CLASIFICACION Y UBICACION */}

            <section className={estiloSeccion}>

              <h2 className="mb-4 border-b
                             border-slate-200 pb-3
                             text-base font-bold
                             text-slate-800">

                Clasificación y ubicación

              </h2>

              <div className="grid grid-cols-1
                              gap-3 sm:grid-cols-2">

                {/* CATEGORIA */}

                <Campo etiqueta="Categoría *">

                  <select
                    name="idCategoria"
                    required
                    value={idCategoria}
                    onChange={(e) =>
                      setIdCategoria(e.target.value)
                    }
                    className={estiloCampo}
                  >

                    <option value="">
                      Seleccionar categoría
                    </option>

                    {catalogos.categorias.map(
                      (categoria) => (

                        <option
                          key={categoria.idParametro}
                          value={categoria.idParametro}
                        >
                          {categoria.nombre}
                        </option>

                      )
                    )}

                  </select>

                </Campo>

                {/* TIPO DE MOBILIARIO */}

                {esMobiliario && (

                  <Campo etiqueta="Tipo de mobiliario">

                    <select
                      name="idTipoMobiliario"
                      className={estiloCampo}
                    >

                      <option value="">
                        Seleccionar tipo
                      </option>

                      {catalogos.tiposMobiliario.map(
                        (tipo) => (

                          <option
                            key={tipo.idParametro}
                            value={tipo.idParametro}
                          >
                            {tipo.nombre}
                          </option>

                        )
                      )}

                    </select>

                  </Campo>

                )}

                {/* FUENTE DE FINANCIAMIENTO */}

                <Campo etiqueta="Fuente de financiamiento">

                  <select
                    name="idFuenteFinanciamiento"
                    className={estiloCampo}
                  >

                    <option value="">
                      Seleccionar fuente
                    </option>

                    {catalogos.fuentesFinanciamiento.map(
                      (fuente) => (

                        <option
                          key={fuente.idParametro}
                          value={fuente.idParametro}
                        >
                          {fuente.nombre}
                        </option>

                      )
                    )}

                  </select>

                </Campo>

                {/* UBICACION INSTITUCIONAL */}

                <Campo
                  etiqueta="Ubicación institucional *"
                  className={
                    esMobiliario
                      ? ''
                      : 'sm:col-span-2'
                  }
                >

                  <select
                    name="idUbicacion"
                    required
                    className={estiloCampo}
                  >

                    <option value="">
                      Seleccionar ubicación
                    </option>

                    {catalogos.ubicaciones.map(
                      (ubicacion) => (

                        <option
                          key={ubicacion.idUbicacion}
                          value={ubicacion.idUbicacion}
                        >

                          {ubicacion.codigoUbicacion}
                          {' - '}
                          {ubicacion.nombreUbicacion}
                          {' | '}
                          {ubicacion.nombreArea}

                        </option>

                      )
                    )}

                  </select>

                </Campo>

                {/* OBSERVACIONES */}

                <Campo
                  etiqueta="Observaciones"
                  className="sm:col-span-2"
                >

                  <textarea
                    name="observaciones"
                    rows={2}
                    maxLength={500}
                    placeholder="Observaciones adicionales"
                    className={estiloCampo}
                  />

                </Campo>

              </div>

            </section>

            {/* ERROR DE REGISTRO */}

            {errorRegistro && (

              <div
                role="alert"
                className="rounded-lg bg-red-100
                           p-4 text-sm text-red-700"
              >
                {errorRegistro}
              </div>

            )}

            {/* BOTONES DE ACCION */}

            <div className="flex flex-wrap items-center
                            justify-between gap-3
                            rounded-xl border
                            border-slate-200 bg-white p-4">

              <p className="text-xs text-slate-500">
                * Campos obligatorios
              </p>

              <div className="flex flex-wrap gap-3">

                <button
                  type="button"
                  onClick={() =>
                    navigate('/activos-fijos')
                  }
                  className="rounded-lg border
                             border-slate-300 bg-white
                             px-5 py-2 text-sm
                             font-medium text-slate-700
                             hover:bg-slate-100"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                  className="rounded-lg bg-blue-800
                             px-5 py-2 text-sm
                             font-medium text-white
                             hover:bg-blue-900
                             disabled:opacity-50"
                >

                  {guardando
                    ? 'Registrando...'
                    : 'Registrar activo'}

                </button>

              </div>

            </div>

          </fieldset>

        </form>

      )}

    </div>

  );

}