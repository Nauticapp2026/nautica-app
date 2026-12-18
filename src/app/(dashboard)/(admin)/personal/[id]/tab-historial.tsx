'use client';

import type { LegajoDetalle } from '@/lib/legajo/consultas';

import { Tarjeta } from '@/components/shared/form-ui';

const fmt = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Solapa "Historial": quién cambió qué y cuándo (el CBU figura enmascarado). */
export function TabHistorial({ det }: { det: LegajoDetalle }) {
  return (
    <Tarjeta
      titulo="Historial de cambios"
      descripcion="Registro de las modificaciones del legajo. Los últimos 200 movimientos."
    >
      {det.historial.length === 0 ? (
        <p className="text-ink-muted/85 text-sm">Todavía no hay cambios registrados.</p>
      ) : (
        <div className="scroll-x-hint overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs">
                <th className="py-2 pr-4 font-semibold">Cuándo</th>
                <th className="py-2 pr-4 font-semibold">Quién</th>
                <th className="py-2 pr-4 font-semibold">Campo</th>
                <th className="py-2 pr-4 font-semibold">Antes</th>
                <th className="py-2 font-semibold">Ahora</th>
              </tr>
            </thead>
            <tbody>
              {det.historial.map((h) => (
                <tr key={h.id} className="border-line-faint border-b align-top">
                  <td className="text-nav-ink py-2 pr-4 whitespace-nowrap">
                    {fmt.format(new Date(h.cuando))}
                  </td>
                  <td className="text-nav-ink py-2 pr-4">{h.por ?? '—'}</td>
                  <td className="text-ink py-2 pr-4 font-medium">{h.campo}</td>
                  <td className="text-ink-muted/85 max-w-[14rem] py-2 pr-4 break-words">
                    {h.anterior ?? '—'}
                  </td>
                  <td className="text-ink max-w-[14rem] py-2 break-words">{h.nuevo ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  );
}
