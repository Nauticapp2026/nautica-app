import Link from 'next/link';

import type { EmbarcacionDeAstillero } from '@/lib/marketplace/negocio-publico';

/** Tarjeta de una embarcación del astillero; lleva a su publicación pública. */
export function TarjetaEmbarcacion({
  e,
  className = '',
}: {
  e: EmbarcacionDeAstillero;
  className?: string;
}) {
  return (
    <Link
      href={`/publicacion/embarcacion/${e.id}`}
      className={`rounded-card shadow-marea block overflow-hidden bg-white transition hover:-translate-y-0.5 ${className}`}
    >
      <div className="bg-foam aspect-[4/3] w-full overflow-hidden">
        {e.imagen && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.imagen} alt={e.titulo} className="h-full w-full object-cover" />
        )}
      </div>
      <div className="p-3">
        <div className="flex flex-wrap gap-1.5">
          <span className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-[11px] font-semibold">
            {e.etiquetaTipo}
          </span>
          {e.condicion && (
            <span className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-[11px] font-semibold">
              {e.condicion === 'nueva' ? 'Nueva' : 'Usada'}
            </span>
          )}
        </div>
        <p className="text-ink mt-2 line-clamp-2 text-sm font-semibold">{e.titulo}</p>
        <p className="text-primary mt-1 text-sm font-bold">{e.precio}</p>
        <p className="text-ink-muted text-xs">{e.operacion}</p>
      </div>
    </Link>
  );
}
