import Link from 'next/link';
import { AlertTriangle, Check, ChevronRight } from 'lucide-react';

/**
 * Una línea del bloque "Requiere atención". El tono es la urgencia:
 *   · `danger`  — ya pasó (deuda, vencimientos cumplidos),
 *   · `warning` — está por pasar,
 *   · `info`    — hay algo esperando respuesta, sin plazo vencido.
 */
export type ItemPendiente = {
  id: string;
  /** Qué hay que mirar, en una línea. */
  label: string;
  cantidad: number;
  /** Aclaración corta a la derecha (monto, cuántos están vencidos). */
  detalle?: string;
  tono: 'danger' | 'warning' | 'info';
  href: string;
};

const TONO_CLS: Record<ItemPendiente['tono'], string> = {
  danger: 'bg-danger-bg text-danger',
  warning: 'bg-warning-bg text-warning',
  info: 'bg-teal-tint text-primary',
};

/**
 * Índice de pendientes del club: junta en un solo lugar lo que está esperando
 * una acción del admin y que de otro modo solo se ve entrando a cada sección.
 * Si no hay nada, muestra el estado "todo al día" en vez de desaparecer, para
 * que el admin sepa que lo miró y no que la tarjeta se rompió.
 */
export function PendientesCard({ items }: { items: ItemPendiente[] }) {
  const total = items.reduce((acc, i) => acc + i.cantidad, 0);

  return (
    <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          <h2 className="text-deep text-[15px] font-bold">Requiere atención</h2>
        </div>
        {total > 0 && (
          <span className="bg-alert-badge shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white">
            {total}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-success-bg flex items-center gap-3 rounded-[14px] px-4 py-3">
          <Check className="text-success h-4 w-4 shrink-0" />
          <p className="text-success text-sm font-medium">
            Todo al día. No hay pendientes en el club.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((i) => (
            <Link
              key={i.id}
              href={i.href}
              className="bg-foam hover:bg-teal-wash flex items-center gap-3 rounded-[14px] px-4 py-3 transition"
            >
              <span
                className={`flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full px-2 text-sm font-extrabold ${TONO_CLS[i.tono]}`}
              >
                {i.cantidad}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  {i.label}
                </p>
                {i.detalle && <p className="text-ink-muted truncate text-xs">{i.detalle}</p>}
              </div>
              <ChevronRight className="text-ink-muted/60 h-4 w-4 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
