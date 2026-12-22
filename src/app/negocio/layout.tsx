import type { Metadata } from 'next';

/**
 * Perfil público de un negocio del directorio (astilleros, varaderos, oficios…):
 * lo que se abre desde el link que la app arma al contactar a un negocio.
 *
 * Mismo criterio que `/publicacion`: `noindex` porque muestra el teléfono que
 * cargó el negocio y se comparte por link, no se busca; y a propósito NO está
 * en `RUTAS_PRIVADAS` de `src/lib/seo.ts`, porque esa lista escribe un Disallow
 * en robots.txt y el robot que arma la vista previa del link en WhatsApp lo
 * respeta (llegaría sin foto ni título).
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function NegocioLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-foam min-h-screen">{children}</div>;
}
