
import { useCallback, useEffect, useRef, useState } from 'react';

import { Link } from 'react-router';

import { Html5QrcodeScanner } from 'html5-qrcode';

import { useAuth } from '../../hooks/useAuth';

import { obtenerActivoPorQr } from './api/activoQrApi';

import type { ActivoFijoDetalle } from './types/activoFijo';

// ==========================================
// PAGINA DE ESCANEO QR
// ==========================================

export default function EscanerQrPage() {

  const { sesion } = useAuth();

  const token = sesion?.accessToken ?? '';

  
  const [activo, setActivo] =
    useState<ActivoFijoDetalle | null>(null);

  const [cargando, setCargando] = useState(false);

  const [error, setError] = useState('');

  const [tokenLeido, setTokenLeido] = useState('');

  const [reinicio, setReinicio] = useState(0);

  const [camaraDisponible, setCamaraDisponible] =
    useState(true);

  const ocupadoRef = useRef(false);

  const scannerRef =
    useRef<Html5QrcodeScanner | null>(null);

  // ==========================================
  // CONSULTAR ACTIVO EN EL BACKEND
  // ==========================================

  const consultarActivo = useCallback(async (
    codigoQr: string
  ) => {

    if (!token) {
      setError(
        'La sesión ha expirado. Inicie sesión nuevamente.'
      );
      return;
    }

    setTokenLeido(codigoQr);
    setCargando(true);
    setError('');
    setActivo(null);

    try {

      const datos = await obtenerActivoPorQr(
        codigoQr,
        token
      );

      setActivo(datos);

    } catch (err: unknown) {

      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar el activo.'
      );

    } finally {

      setCargando(false);

    }

  }, [token]);

  // ==========================================
  // INICIAR ESCANER
  // ==========================================

  useEffect(() => {

    if (!token || activo || cargando) {
      return;
    }

    const scanner = new Html5QrcodeScanner(
      'hsa-qr-reader',
      {
        fps: 10,
        qrbox: {
          width: 250,
          height: 250,
        },
        aspectRatio: 1,
        rememberLastUsedCamera: true,
        showTorchButtonIfSupported: true,
      },
      false
    );

    scannerRef.current = scanner;

    ocupadoRef.current = false;

    scanner.render(

      (decodedText) => {

        if (ocupadoRef.current) {
          return;
        }

        ocupadoRef.current = true;

        // Detener la lectura repetida.

        void scanner.clear().catch(() => {
          // El escáner puede estar cerrándose.
        });

        // Consultar el activo.

        void consultarActivo(decodedText.trim());

      },

      () => {
        // Los errores de lectura continuos son normales.
      }

    );

    return () => {

      void scanner.clear().catch(() => {
        // Evitar errores durante el desmontaje.
      });

      scannerRef.current = null;

    };

  }, [token, reinicio, consultarActivo, activo, cargando]);

  // ==========================================
  // ESCANEAR OTRO ACTIVO
  // ==========================================

  function escanearOtro() {

    setActivo(null);
    setError('');
    setTokenLeido('');
    setCargando(false);
    setCamaraDisponible(true);

    ocupadoRef.current = false;

    setReinicio(valor => valor + 1);

  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (

    <div className="mx-auto max-w-5xl space-y-6">

      {/* VOLVER */}

      <Link
        to="/activos-fijos"
        className="inline-block text-sm font-medium text-blue-700 hover:underline"
      >
        ← Volver al inventario
      </Link>

      {/* ENCABEZADO */}

      <div>

        <h1 className="text-3xl font-bold text-slate-800">
          Escáner QR de activos
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Escanee la etiqueta institucional para consultar
          la información del activo.
        </p>

      </div>

      {/* PANEL DEL ESCANER */}

      {!activo && !cargando && (

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-5">

            <h2 className="text-lg font-semibold text-slate-800">
              Lectura mediante cámara
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Centre el código QR dentro del recuadro de lectura.
            </p>

          </div>

          {!camaraDisponible && (

            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No se pudo acceder a la cámara.
              Compruebe los permisos del navegador.
            </div>

          )}

          <div
            id="hsa-qr-reader"
            className="mx-auto w-full max-w-lg overflow-hidden rounded-lg"
          />

          <div className="mt-5 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">

            <p className="font-semibold">
              Recomendaciones
            </p>

            <ul className="mt-2 list-disc space-y-1 pl-5">

              <li>Permita el acceso a la cámara.</li>

              <li>Mantenga el QR dentro del recuadro.</li>

              <li>Evite reflejos y poca iluminación.</li>

              <li>Procure mantener el teléfono estable.</li>

            </ul>

          </div>

        </section>

      )}

      {/* CONSULTANDO */}

      {cargando && (

        <section className="rounded-xl border border-blue-200 bg-white p-8 text-center">

          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-800" />

          <h2 className="font-semibold text-slate-800">
            Consultando activo...
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Verificando el código QR en el servidor.
          </p>

        </section>

      )}

      {/* ERROR */}

      {error && !cargando && (

        <section
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5"
        >

          <h2 className="font-semibold text-red-800">
            No se pudo identificar el activo
          </h2>

          <p className="mt-2 text-sm text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={escanearOtro}
            className="mt-4 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
          >
            Intentar nuevamente
          </button>

        </section>

      )}

      {/* RESULTADO DEL ESCANEO */}

      {activo && (

        <section className="space-y-5">

          <div className="rounded-xl border border-green-200 bg-green-50 p-5">

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-100 text-green-700">

                <span className="text-xl font-bold">
                  ✓
                </span>

              </div>

              <div>

                <h2 className="font-bold text-green-900">
                  Activo identificado correctamente
                </h2>

                <p className="text-sm text-green-700">
                  El QR corresponde a un activo registrado.
                </p>

              </div>

            </div>

          </div>

          {/* INFORMACION */}

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

              <h2 className="text-xl font-bold text-slate-800">
                Información del activo
              </h2>

              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                {activo.estado}
              </span>

            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>

                <p className="text-xs text-slate-500">
                  Código institucional
                </p>

                <p className="mt-1 text-lg font-bold text-blue-800">
                  {activo.codigoInstitucional}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Categoría
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {activo.categoria}
                </p>

              </div>

              <div className="sm:col-span-2">

                <p className="text-xs text-slate-500">
                  Descripción
                </p>

                <p className="mt-1 font-semibold text-slate-800">
                  {activo.descripcion}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Marca
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.marca || 'No registrada'}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Modelo
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.modelo || 'No registrado'}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Número de serie
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.numeroSerie || 'No registrado'}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Fecha de adquisición
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.fechaAdquisicion}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Código de ubicación
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.codigoUbicacion}
                </p>

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Ubicación actual
                </p>

                <p className="mt-1 text-sm text-slate-800">
                  {activo.ubicacion}
                </p>

              </div>

            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">

              <p className="text-xs text-slate-500">
                Token QR
              </p>

              <p className="mt-1 break-all font-mono text-xs text-slate-600">
                {activo.tokenQr}
              </p>

            </div>

            {/* ACCIONES */}

            <div className="mt-6 flex flex-wrap gap-3">

              <Link
                to={`/activos-fijos/${encodeURIComponent(
                  activo.codigoInstitucional
                )}`}
                className="rounded-lg bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900"
              >
                Ver ficha completa
              </Link>

              <button
                type="button"
                onClick={escanearOtro}
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Escanear otro activo
              </button>

            </div>

          </div>

        </section>

      )}

      {/* TOKEN LEIDO */}

      {tokenLeido && (

        <p className="break-all text-xs text-slate-400">
          Código leído: {tokenLeido}
        </p>

      )}

    </div>

  );

}
