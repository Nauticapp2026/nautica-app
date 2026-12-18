import { Ship, Waves } from 'lucide-react';

import { EmptyState } from '@/components/shared/empty-state';
import { formatArgentinaTime } from '@/lib/dates';
import type { EnElAgua, SalidaEnCurso } from '@/lib/dashboard/salidas';

/**
 * Quién está en el agua ahora mismo: los que salieron y no volvieron, y los
 * que tienen salida cargada para hoy. Reemplaza al listado de Operarios /
 * Marineros, que no decía nada del día a día del club.
 *
 * No es lo mismo que Alertas: acá está todo el movimiento normal; en Alertas,
 * solo lo que se pasó de hora o no contesta.
 */
export function SociosEnElAgua({ enElAgua }: { enElAgua: EnElAgua }) {
  const { navegando, porNavegar } = enElAgua;
  const vacio = navegando.length === 0 && porNavegar.length === 0;

  return (
    <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
      <div className="mb-1 flex items-center gap-2">
        <Waves className="h-4 w-4" style={{ color: 'var(--primary)' }} />
        <h2 className="text-deep text-[15px] font-bold">Socios en el agua</h2>
      </div>
      <p className="text-ink-muted/85 mb-4 text-xs">
        Quién está navegando ahora y quién tiene salida programada para hoy.
      </p>

      {vacio ? (
        <EmptyState
          icon={<Ship className="h-7 w-7 opacity-40" />}
          text="No hay socios navegando ni salidas programadas para hoy."
        />
      ) : (
        <div className="space-y-5">
          {navegando.length > 0 && (
            <Grupo
              label="Navegando"
              items={navegando}
              chipCls="bg-teal-tint text-primary"
              // Salió: la hora que importa es a qué hora dijo que volvía.
              horaDe={(s) => (s.hasta ? `vuelve ${formatArgentinaTime(s.hasta)}` : null)}
            />
          )}

          {porNavegar.length > 0 && (
            <Grupo
              label="Por navegar"
              items={porNavegar}
              chipCls="bg-warning-bg text-warning"
              horaDe={(s) => (s.desde ? `sale ${formatArgentinaTime(s.desde)}` : null)}
            />
          )}
        </div>
      )}
    </div>
  );
}

function Grupo({
  label,
  items,
  chipCls,
  horaDe,
}: {
  label: string;
  items: SalidaEnCurso[];
  chipCls: string;
  horaDe: (s: SalidaEnCurso) => string | null;
}) {
  return (
    <div>
      <h3 className="text-nav-ink mb-3 text-sm font-semibold">
        {label} <span className="text-ink-muted/60 ml-1">({items.length})</span>
      </h3>
      <div className="space-y-2">
        {items.map((s) => {
          const hora = horaDe(s);
          return (
            <div
              key={s.id}
              className="bg-foam flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  {s.socio}
                </p>
                <p className="text-ink-muted/85 truncate text-xs">
                  {[s.embarcacion, hora].filter(Boolean).join(' · ') || 'Sin embarcación cargada'}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${chipCls}`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
