'use client';

import { useMemo, useState } from 'react';

import {
  CARPETAS_ASTILLERO,
  CARPETA_LABELS,
  type CarpetaAstillero,
} from '@/lib/marketplace/publicacion';
import type { EmbarcacionDeAstillero } from '@/lib/marketplace/negocio-publico';

import { TarjetaEmbarcacion } from './tarjeta-embarcacion';

type Filtro = 'todas' | 'nueva' | 'usada';

const FILTROS: { value: Filtro; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'nueva', label: 'Nuevas' },
  { value: 'usada', label: 'Usadas' },
];

const pildora = (activa: boolean) =>
  `rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
    activa
      ? 'bg-deep border-deep text-white'
      : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
  }`;

/**
 * Las embarcaciones del astillero en carpetas (Embarcaciones / Motores /
 * Trailers / Accesorios) con un filtro Nuevas / Usadas. Una carpeta sin nada
 * no se muestra.
 */
export function Carpetas({ embarcaciones }: { embarcaciones: EmbarcacionDeAstillero[] }) {
  const porCarpeta = useMemo(() => {
    const m = new Map<CarpetaAstillero, EmbarcacionDeAstillero[]>();
    for (const c of CARPETAS_ASTILLERO) m.set(c, []);
    for (const e of embarcaciones) m.get(e.carpeta)?.push(e);
    return m;
  }, [embarcaciones]);

  const disponibles = CARPETAS_ASTILLERO.filter((c) => (porCarpeta.get(c)?.length ?? 0) > 0);
  const [elegida, setElegida] = useState<CarpetaAstillero | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');

  if (disponibles.length === 0) {
    return (
      <p className="text-ink-muted mt-3 text-sm">Este astillero no tiene embarcaciones activas.</p>
    );
  }

  const carpeta = elegida && disponibles.includes(elegida) ? elegida : disponibles[0];
  const visibles = (porCarpeta.get(carpeta) ?? []).filter(
    (e) => filtro === 'todas' || e.condicion === filtro,
  );

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {disponibles.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setElegida(c)}
            aria-pressed={c === carpeta}
            className={pildora(c === carpeta)}
          >
            {CARPETA_LABELS[c]} ({porCarpeta.get(c)?.length ?? 0})
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFiltro(f.value)}
            aria-pressed={f.value === filtro}
            className={pildora(f.value === filtro)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visibles.length === 0 ? (
        <p className="text-ink-muted mt-4 text-sm">
          No hay {filtro === 'nueva' ? 'nuevas' : 'usadas'} en {CARPETA_LABELS[carpeta]}.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visibles.map((e) => (
            <TarjetaEmbarcacion key={e.id} e={e} />
          ))}
        </div>
      )}
    </div>
  );
}
