import type { Metadata } from 'next';

/**
 * Páginas públicas de una publicación del marketplace: lo que se abre al tocar
 * "Compartir" en la app.
 *
 * `noindex` a propósito: estas páginas muestran el WhatsApp, el teléfono y el
 * mail que cargó el dueño, y no hace falta que Google las junte. Se comparten
 * por link, no se buscan.
 *
 * Y a propósito NO están en `RUTAS_PRIVADAS` de `src/lib/seo.ts`, que es la
 * otra mitad de ese mecanismo: esa lista también escribe un Disallow en
 * robots.txt, y el robot que arma la previsualización de un link en WhatsApp
 * o Facebook lo respeta. Con Disallow, el link compartido llegaría sin foto ni
 * título — justo lo que esta página existe para dar. El `noindex` de acá sí
 * alcanza para que no quede indexada.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function PublicacionLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-foam min-h-screen">{children}</div>;
}
