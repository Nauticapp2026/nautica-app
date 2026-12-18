'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Eye, Receipt } from 'lucide-react';

import { formatArgentinaDate } from '@/lib/dates';
import { exportarTabla, type FormatoExportacion } from '@/lib/exportar-tabla';
import { ExportarMenu } from '@/components/shared/exportar-menu';
import {
  motivoBloqueoAnulacion,
  puedeAnularRecibo,
  type PeriodoAnulacion,
} from '@/lib/periodo-anulacion';
import { EmptyState } from '@/components/shared/empty-state';
import { anularCobranzaAction } from '@/app/actions/cobranzas';

export type CobranzaRow = {
  id: string;
  codigo: string | null;
  fecha: string | null;
  importe: string;
  anulada: boolean;
  anuladaAt: string | null;
  tipoRecibo: 'fiscal' | 'interno' | null;
  /** Nombre y apellido del socio (para el filtro por socio de la pantalla). */
  socioNombre: string;
  socioRazonSocial: string;
  numeroSocio: number | null;
  entreEmisor: string;
  formas: { tipo: string; monto: string }[];
};

function fmtMoney(value: string): string {
  return `$${parseFloat(value || '0').toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
}

const TIPO_RECIBO_LABEL: Record<string, string> = {
  fiscal: 'Fiscal',
  interno: 'Interno',
};

const TIPO_COBRANZA_LABEL: Record<string, string> = {
  efectivo: 'Efectivo',
  efectivo_usd: 'Efectivo (USD)',
  tarjeta_credito: 'Tarjeta de crédito',
  tarjeta_debito: 'Tarjeta de débito',
  transferencia: 'Transferencia',
  cheque: 'Cheque',
  mercado_pago: 'Mercado Pago',
  otro: 'Otro',
};

// Hasta 3 columnas "Instrumento de Cobro N" — si hay más formas, la 3ª
// acumula el resto como "+N más" en vez de agregar columnas de más.
function instrumentoCobro(formas: { tipo: string; monto: string }[], slot: 0 | 1 | 2): string {
  const f = formas[slot];
  if (!f) return '—';
  const label = TIPO_COBRANZA_LABEL[f.tipo] ?? f.tipo;
  if (slot === 2 && formas.length > 3) {
    return `${label} (${fmtMoney(f.monto)}) +${formas.length - 3} más`;
  }
  return `${label} (${fmtMoney(f.monto)})`;
}

export function CobranzaTabla({
  cobranzas,
  periodoAnulacion,
  filtradoExterno = false,
}: {
  cobranzas: CobranzaRow[];
  /** Hasta cuándo el club permite anular (Configuración → Período de anulación). */
  periodoAnulacion: PeriodoAnulacion;
  /** La lista ya viene filtrada por socio/fechas desde la pantalla (cambia el vacío). */
  filtradoExterno?: boolean;
}) {
  const router = useRouter();
  const [anulandoId, setAnulandoId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAnular(id: string) {
    startTransition(async () => {
      const res = await anularCobranzaAction(id);
      setAnulandoId(null);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Recibo anulado');
      router.refresh();
    });
  }

  if (cobranzas.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="text-ink-muted/60 h-6 w-6" />}
        text={
          filtradoExterno
            ? 'Ninguna cobranza coincide con los filtros.'
            : 'Todavía no hay cobranzas registradas.'
        }
        description={
          filtradoExterno
            ? 'Probá con otro socio u otro rango de fechas.'
            : 'Cuando registres una cobranza con “Nueva cobranza”, va a aparecer acá.'
        }
        className="rounded-card shadow-marea bg-white"
      />
    );
  }

  // Mismas columnas que la tabla, en el mismo orden y con los mismos valores
  // formateados: el archivo tiene que decir lo que el club está viendo, sea
  // CSV, Excel o PDF. Se excluye "Acción", que es un botón.
  function exportar(formato: FormatoExportacion) {
    return exportarTabla(formato, {
      nombre: 'cobranzas',
      titulo: 'Cobranzas',
      columnas: [
        'Ente emisor',
        'Tipo de recibo',
        'Nº cliente',
        'Razón social socio',
        'Fecha',
        'Nº de recibo',
        'Monto',
        'Instrumento de cobro 1',
        'Instrumento de cobro 2',
        'Instrumento de cobro 3',
        'Estado',
        'Fecha anulación',
      ],
      filas: cobranzas.map((c) => [
        c.entreEmisor,
        c.tipoRecibo ? (TIPO_RECIBO_LABEL[c.tipoRecibo] ?? c.tipoRecibo) : '—',
        c.numeroSocio != null ? String(c.numeroSocio) : '—',
        c.socioRazonSocial,
        c.fecha ? formatArgentinaDate(c.fecha) : '—',
        c.codigo ?? '—',
        // Igual que la tabla: un recibo anulado quedó revertido, su monto
        // efectivo es $0. Si el CSV dijera el importe original, sumar la columna
        // daría cobrado de más.
        c.anulada ? fmtMoney('0') : fmtMoney(c.importe),
        instrumentoCobro(c.formas, 0),
        instrumentoCobro(c.formas, 1),
        instrumentoCobro(c.formas, 2),
        c.anulada ? 'Anulado' : 'Vigente',
        c.anuladaAt ? formatArgentinaDate(c.anuladaAt) : '—',
      ]),
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <ExportarMenu onExportar={exportar} />
      </div>
      <div className="scroll-x-hint rounded-card shadow-marea overflow-x-auto bg-white">
        <table className="w-full min-w-[1500px] text-sm">
          <thead>
            <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs font-medium">
              <th className="px-4 py-3">Ente emisor</th>
              <th className="px-4 py-3">Tipo de recibo</th>
              <th className="px-4 py-3">Nº cliente</th>
              <th className="px-4 py-3">Razón social socio</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Nº de recibo</th>
              <th className="px-4 py-3 text-right">Monto</th>
              <th className="px-4 py-3">Instrumento de cobro 1</th>
              <th className="px-4 py-3">Instrumento de cobro 2</th>
              <th className="px-4 py-3">Instrumento de cobro 3</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Fecha anulación</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            {cobranzas.map((c) => (
              <tr key={c.id} className="border-line-faint border-b last:border-0">
                <td className="text-nav-ink px-4 py-3">{c.entreEmisor}</td>
                <td className="text-nav-ink px-4 py-3">
                  {c.tipoRecibo ? TIPO_RECIBO_LABEL[c.tipoRecibo] : '—'}
                </td>
                <td className="text-nav-ink px-4 py-3">{c.numeroSocio ?? '—'}</td>
                <td className="text-ink px-4 py-3 font-medium">{c.socioRazonSocial}</td>
                <td className="text-nav-ink px-4 py-3">
                  {c.fecha ? formatArgentinaDate(c.fecha) : '—'}
                </td>
                <td className="text-nav-ink px-4 py-3">{c.codigo ?? '—'}</td>
                {/* Anulado: el cobro quedó revertido — el monto efectivo es $0. */}
                <td className="text-ink px-4 py-3 text-right font-semibold">
                  {c.anulada ? fmtMoney('0') : fmtMoney(c.importe)}
                </td>
                <td className="text-nav-ink px-4 py-3">{instrumentoCobro(c.formas, 0)}</td>
                <td className="text-nav-ink px-4 py-3">{instrumentoCobro(c.formas, 1)}</td>
                <td className="text-nav-ink px-4 py-3">{instrumentoCobro(c.formas, 2)}</td>
                <td className="px-4 py-3">
                  {c.anulada ? (
                    <span className="bg-danger-bg text-danger inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
                      Anulado
                    </span>
                  ) : (
                    <span className="bg-success-bg text-success inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
                      Vigente
                    </span>
                  )}
                </td>
                <td className="text-nav-ink px-4 py-3">
                  {c.anuladaAt ? formatArgentinaDate(c.anuladaAt) : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <a
                      // `from` para que el visor ofrezca volver a Cobranzas y no a
                      // Ventas (se abre en pestaña nueva: no hay historial).
                      href={`/ventas/recibo/${c.id}?from=cobranzas`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="border-line-soft hover:bg-teal-wash text-nav-ink inline-flex items-center gap-1 rounded-[12px] border px-2.5 py-1.5 text-xs font-medium transition"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Ver
                    </a>
                    {!c.anulada &&
                      (anulandoId === c.id ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleAnular(c.id)}
                            disabled={isPending}
                            className="bg-danger hover:bg-danger/90 rounded-[12px] px-2.5 py-1.5 text-xs font-semibold text-white transition disabled:opacity-50"
                          >
                            {isPending ? 'Anulando…' : 'Confirmar'}
                          </button>
                          <button
                            onClick={() => setAnulandoId(null)}
                            disabled={isPending}
                            className="border-line-soft hover:bg-teal-wash text-ink-muted rounded-[12px] border px-2.5 py-1.5 text-xs font-medium transition"
                          >
                            Cancelar
                          </button>
                        </span>
                      ) : (
                        // Fuera del período que configuró el club, el botón
                        // queda deshabilitado con el motivo en el tooltip. El
                        // gate real está en el server: la pantalla solo evita
                        // que el club se choque con el error.
                        <button
                          onClick={() => setAnulandoId(c.id)}
                          disabled={!puedeAnularRecibo(c.fecha, periodoAnulacion)}
                          title={
                            puedeAnularRecibo(c.fecha, periodoAnulacion)
                              ? undefined
                              : motivoBloqueoAnulacion(periodoAnulacion)
                          }
                          className="disabled:border-line-strong disabled:text-ink-muted/60 rounded-full border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                        >
                          Anular recibo
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
