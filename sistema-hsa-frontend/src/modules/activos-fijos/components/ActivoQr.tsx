
import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

import type { ActivoFijoDetalle } from '../types/activoFijo';

interface Props {
  activo: ActivoFijoDetalle;
}

export default function ActivoQr({ activo }: Props) {

  const contenedorRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // DESCARGAR QR COMO PNG
  // ==========================================

  function descargarQr() {

    const canvas =
      contenedorRef.current?.querySelector('canvas');

    if (!canvas) {
      return;
    }

    const enlace = document.createElement('a');

    enlace.href = canvas.toDataURL('image/png');

    enlace.download =
      `QR-${activo.codigoInstitucional}.png`;

    document.body.appendChild(enlace);

    enlace.click();

    enlace.remove();
  }

  // ==========================================
  // IMPRIMIR ETIQUETA
  // ==========================================

  function imprimirEtiqueta() {

    if (!activo.tokenQr) {
      return;
    }

    window.print();
  }

  // ==========================================
  // VALIDAR TOKEN
  // ==========================================

  const tokenValido =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(activo.tokenQr);

  if (!tokenValido) {

    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-5">

        <h2 className="font-semibold text-red-800">
          Código QR no disponible
        </h2>

        <p className="mt-2 text-sm text-red-700">
          El activo no tiene un token QR válido.
          Consulte al administrador del sistema.
        </p>

      </section>
    );
  }

  return (

    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

      {/* ESTILOS DE IMPRESION */}

      <style>
        {`
          @page {
            size: 90mm 55mm;
            margin: 0;
          }

          @media print {

            body * {
              visibility: hidden !important;
            }

            .qr-print-area,
            .qr-print-area * {
              visibility: visible !important;
            }

            .qr-print-area {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 90mm !important;
              height: 55mm !important;
              margin: 0 !important;
              padding: 4mm !important;
              box-sizing: border-box !important;
              overflow: hidden !important;
              background: white !important;
              border: 1px solid #cbd5e1 !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              color: #123052 !important;
            }

            .qr-print-area .qr-print-buttons {
              display: none !important;
            }

            .qr-print-area canvas {
              width: 34mm !important;
              height: 34mm !important;
            }

            .qr-print-area .qr-print-code {
              font-size: 13pt !important;
              font-weight: 800 !important;
            }

          }
        `}
      </style>

      {/* ENCABEZADO */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-lg font-semibold text-slate-800">
            Identificación QR del activo
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Código permanente de identificación institucional.
          </p>

        </div>

        <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
          QR válido
        </span>

      </div>

      {/* ETIQUETA */}

      <div
        ref={contenedorRef}
        className="qr-print-area mx-auto flex w-full max-w-md items-center gap-5 rounded-lg border border-slate-300 bg-white p-5"
      >

        {/* CODIGO QR */}

        <div className="shrink-0">

          <QRCodeCanvas
            value={activo.tokenQr}
            size={240}
            level="H"
            includeMargin
            bgColor="#FFFFFF"
            fgColor="#000000"
          />

        </div>

        {/* INFORMACION DEL ACTIVO */}

        <div className="min-w-0 flex-1">

          <div className="mb-3 border-b border-slate-200 pb-2">

            <h3 className="text-xl font-extrabold tracking-wide text-[#123052]">
              HSA
            </h3>

            <p className="text-[10px] font-semibold text-slate-500">
              HOSPITAL SAN ANTONIO
            </p>

          </div>

          <p className="text-xs font-semibold uppercase text-slate-500">
            Activo fijo
          </p>

          <p className="qr-print-code mt-1 break-words text-lg font-extrabold text-[#123052]">
            {activo.codigoInstitucional}
          </p>

          <p className="mt-2 text-xs leading-4 text-slate-600">
            {activo.descripcion}
          </p>

          <p className="mt-3 text-[10px] font-medium text-slate-500">
            ESCANEE PARA IDENTIFICAR EL ACTIVO
          </p>

        </div>

      </div>

      {/* INFORMACION DEL TOKEN */}

      <div className="mt-4 rounded-lg bg-slate-50 p-3">

        <p className="text-xs font-medium text-slate-500">
          Token QR permanente
        </p>

        <p className="mt-1 break-all font-mono text-xs text-slate-700">
          {activo.tokenQr}
        </p>

      </div>

      {/* BOTONES */}

      <div className="qr-print-buttons mt-5 flex flex-wrap justify-end gap-3">

        <button
          type="button"
          onClick={descargarQr}
          className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Descargar PNG
        </button>

        <button
          type="button"
          onClick={imprimirEtiqueta}
          className="rounded-lg bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900"
        >
          Imprimir etiqueta
        </button>

      </div>

      <p className="qr-print-buttons mt-3 text-right text-xs text-slate-500">
        Formato de impresión: 90 × 55 mm.
      </p>

    </section>

  );
}
