import '../v2/v2.css';

// El estilo de la landing cuelga de la clase `.v2` (ver v2/v2.css). A diferencia
// de /v2, esta página SÍ se indexa: no exporta NOINDEX (ver lib/seo.ts).
export default function SocioLayout({ children }: { children: React.ReactNode }) {
  return <div className="v2">{children}</div>;
}
