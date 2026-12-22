'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Fotos del negocio: la primera es la portada y todas se pueden ampliar.
 * Al ampliar se navega con las flechas (en pantalla o del teclado) y se cierra
 * con la X, tocando el fondo o con Esc.
 */
export function Galeria({ imagenes, nombre }: { imagenes: string[]; nombre: string }) {
  const [abierta, setAbierta] = useState<number | null>(null);

  const cerrar = useCallback(() => setAbierta(null), []);
  const mover = useCallback(
    (paso: number) =>
      setAbierta((i) => (i === null ? null : (i + paso + imagenes.length) % imagenes.length)),
    [imagenes.length],
  );

  useEffect(() => {
    if (abierta === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'ArrowLeft') mover(-1);
      if (e.key === 'ArrowRight') mover(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierta, cerrar, mover]);

  if (imagenes.length === 0) return null;

  return (
    <>
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setAbierta(0)}
          aria-label={`Ampliar foto de ${nombre}`}
          className="bg-foam rounded-card shadow-marea block w-full cursor-zoom-in overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagenes[0]} alt={nombre} className="max-h-[420px] w-full object-cover" />
        </button>
        {imagenes.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {imagenes.slice(1, 9).map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => setAbierta(i + 1)}
                aria-label={`Ampliar foto ${i + 2} de ${imagenes.length}`}
                className="bg-foam aspect-square cursor-zoom-in overflow-hidden rounded-[12px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {abierta !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fotos de ${nombre}`}
          className="bg-deep/90 fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={cerrar}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagenes[abierta]}
            alt={nombre}
            className="max-h-full max-w-full rounded-[12px] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"
          >
            <X className="h-5 w-5" />
          </button>
          {imagenes.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  mover(-1);
                }}
                aria-label="Foto anterior"
                className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  mover(1);
                }}
                aria-label="Foto siguiente"
                className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="absolute bottom-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-black">
                {abierta + 1} / {imagenes.length}
              </span>
            </>
          )}
        </div>
      )}
    </>
  );
}
