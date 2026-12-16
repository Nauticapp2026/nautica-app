import { TrendingUp } from 'lucide-react';

import type { PuntoCobranza } from '@/lib/dashboard/plata';

const TZ_AR = 'America/Argentina/Buenos_Aires';

/** "dic" — el mes de un 'YYYY-MM-01', en hora Argentina. */
function labelMes(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00.000Z`);
  return d.toLocaleDateString('es-AR', { timeZone: TZ_AR, month: 'short' }).replace('.', '');
}

function montoCorto(n: number): string {
  if (n === 0) return '$0';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace('.0', '')}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${Math.round(n)}`;
}

/**
 * Cobranza mes a mes, en barras. Un número suelto no dice si el club está
 * cobrando mejor o peor que antes; la serie sí. El último mes (el corriente,
 * todavía incompleto) va en otro tono para que no se lea como una caída.
 */
export function TendenciaCobranza({ puntos }: { puntos: PuntoCobranza[] }) {
  const maximo = Math.max(...puntos.map((p) => p.monto), 0);
  const vacia = maximo === 0;

  return (
    <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
      <div className="mb-1 flex items-center gap-2">
        <TrendingUp className="h-4 w-4" style={{ color: 'var(--primary)' }} />
        <h2 className="text-deep text-[15px] font-bold">Cobranza de los últimos meses</h2>
      </div>
      <p className="text-ink-muted/85 mb-4 text-xs">
        Lo que entró cada mes por cuenta corriente. El mes en curso está incompleto.
      </p>

      {vacia ? (
        <p className="text-ink-muted bg-foam rounded-[14px] px-4 py-3 text-sm">
          No hay cobranza registrada en los últimos {puntos.length} meses.
        </p>
      ) : (
        <div className="flex items-end gap-2 sm:gap-3">
          {puntos.map((p, i) => {
            const esActual = i === puntos.length - 1;
            // 4px de piso para que un mes en cero siga siendo visible.
            const alto = p.monto === 0 ? 4 : Math.max(4, Math.round((p.monto / maximo) * 96));
            return (
              <div key={p.mes} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className="text-ink-muted truncate text-[11px] font-medium">
                  {montoCorto(p.monto)}
                </span>
                <div
                  className={`w-full rounded-t-[6px] ${esActual ? 'bg-sea' : 'bg-primary'}`}
                  style={{ height: `${alto}px` }}
                  title={`${labelMes(p.mes)}: ${montoCorto(p.monto)}`}
                />
                <span className="text-ink-muted/85 text-[11px] capitalize">{labelMes(p.mes)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
