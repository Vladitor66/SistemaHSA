
import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

import type { ActivoFijo } from '../types/activoFijo';

interface Props {
  activos: ActivoFijo[];
  onCerrar: () => void;
}

export default function EtiquetasActivos({
  activos,
  onCerrar,
}: Props) {

  const contenedorRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // VALIDAR ACTIVOS
  // ==========================================

  const activosValidos = activos.filter(activo =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(activo.tokenQr)
  );

  const activosInvalidos =
    activos.length - activosValidos.length;

  // ==========================================
  // IMPRIMIR ETIQUETAS
  // ==========================================

  function imprimir() {

    if (activosValidos.length === 0) {
      return;
    }

    window.print();
  }

  if (activos.length === 0) {
    return null;
  }

  return (

    <section className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">

      {/* ESTILOS DE IMPRESION */}

      <style>
        {`

          .etiquetas-print {
            display: none;
          }

          @page {
            size: A4 portrait;
            margin: 7mm;
          }

          @media print {

            body * {
              visibility: hidden !important;
            }

            .etiquetas-print,
            .etiquetas-print * {
              visibility: visible !important;
            }

            .etiquetas-print {
              display: grid !important;
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 182mm !important;
              grid-template-columns: repeat(2, 90mm) !important;
              grid-auto-rows: 55mm !important;
              gap: 2mm !important;
              margin: 0 !important;
              padding: 0 !important;
            }

            .etiqueta-individual {
              width: 90mm !important;
              height: 55mm !important;
              box-sizing: border-box !important;
              overflow: hidden !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
              border: 0.3mm solid #94a3b8 !important;
              border-radius: 0 !important;
              padding: 3mm !important;
              background: white !important;
              box-shadow: none !important;
              color: #123052 !important;
            }

            .etiqueta-individual canvas {
              width: 30mm !important;
              height: 30mm !important;
            }

            .etiqueta-individual .etiqueta-codigo {
              font-size: 11pt !important;
            }

          }

        `}
      </style>

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-lg font-semibold text-slate-800">
            Impresión masiva de etiquetas QR
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Prepare las etiquetas de los activos seleccionados.
          </p>

        </div>

        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
          {activosValidos.length} etiquetas
        </span>

      </div>

      {/* RESUMEN */}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="rounded-lg bg-slate-50 p-4">

          <p className="text-xs text-slate-500">
            Activos seleccionados
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-800">
            {activos.length}
          </p>

        </div>

        <div className="rounded-lg bg-green-50 p-4">

          <p className="text-xs text-green-700">
            QR válidos
          </p>

          <p className="mt-1 text-2xl font-bold text-green-800">
            {activosValidos.length}
          </p>

        </div>

        <div className="rounded-lg bg-red-50 p-4">

          <p className="text-xs text-red-700">
            QR inválidos
          </p>

          <p className="mt-1 text-2xl font-bold text-red-800">
            {activosInvalidos}
          </p>

        </div>

      </div>

      {/* INFORMACION DE IMPRESION */}

      <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4">

        <p className="text-sm font-semibold text-blue-900">
          Configuración de impresión
        </p>

        <ul className="mt-2 space-y-1 text-xs text-blue-800">

          <li>• Papel: A4, orientación vertical.</li>

          <li>• Etiqueta: 90 × 55 mm.</li>

          <li>• Distribución: dos columnas.</li>

          <li>• Capacidad prevista: hasta diez etiquetas por hoja.</li>

          <li>• Cada etiqueta conserva el QR original del activo.</li>

        </ul>

      </div>

      {/* ACTIVOS SELECCIONADOS */}

      <div className="mt-4 max-h-48 overflow-y-auto rounded-lg border border-slate-200">

        {activosValidos.map(activo => (

          <div
            key={activo.codigoInstitucional}
            className="flex items-center justify-between gap-3 border-b border-slate-100 p-3 last:border-0"
          >

            <div className="min-w-0">

              <p className="truncate text-sm font-semibold text-slate-800">
                {activo.codigoInstitucional}
              </p>

              <p className="truncate text-xs text-slate-500">
                {activo.descripcion}
              </p>

            </div>

            <span className="shrink-0 text-xs font-medium text-green-700">
              QR válido
            </span>

          </div>

        ))}

      </div>

      {/* BOTONES */}

      <div className="mt-5 flex flex-wrap justify-end gap-3">

        <button
          type="button"
          onClick={onCerrar}
          className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cerrar
        </button>

        <button
          type="button"
          onClick={imprimir}
          disabled={activosValidos.length === 0}
          className="rounded-lg bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Imprimir {activosValidos.length} etiquetas
        </button>

      </div>

      {/* ====================================== */}
      {/* AREA EXCLUSIVA DE IMPRESION */}
      {/* ====================================== */}

      <div
        ref={contenedorRef}
        className="etiquetas-print"
      >

        {activosValidos.map(activo => (

          <article
            key={activo.codigoInstitucional}
            className="etiqueta-individual flex items-center gap-3"
          >

            {/* QR */}

            <div className="shrink-0">

              <QRCodeCanvas
                value={activo.tokenQr}
                size={300}
                level="H"
                includeMargin
                bgColor="#FFFFFF"
                fgColor="#000000"
              />

            </div>

            {/* INFORMACION */}

            <div className="min-w-0 flex-1">

              <div className="border-b border-slate-300 pb-1">

                <p className="text-lg font-extrabold tracking-wide text-[#123052]">
                  HSA
                </p>

                <p className="text-[7px] font-bold text-slate-500">
                  HOSPITAL SAN ANTONIO
                </p>

              </div>

              <p className="mt-2 text-[7px] font-semibold text-slate-500">
                ACTIVO FIJO
              </p>

              <p className="etiqueta-codigo mt-1 break-words font-extrabold text-[#123052]">
                {activo.codigoInstitucional}
              </p>

              <p className="mt-1 text-[8px] leading-tight text-slate-700">
                {activo.descripcion}
              </p>

              <p className="mt-2 text-[6px] font-medium text-slate-500">
                ESCANEE PARA IDENTIFICAR EL ACTIVO
              </p>

            </div>

          </article>

        ))}

      </div>

    </section>

  );
}
