import { requireSalidasAccess } from '@/lib/auth/session';
import { Sidebar } from '@/components/shared/sidebar';
import { NOINDEX } from '@/lib/seo';

export const metadata = NOINDEX;

// Área del usuario de Prefectura: una sola sección (Salidas), de consulta. Es un usuario de
// plataforma (`profiles.is_prefectura`), no de un club, así que no depende de ninguna guardería.
export default async function PrefecturaLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSalidasAccess();

  const userName = profile.nombre
    ? `${profile.nombre} ${profile.apellido ?? ''}`.trim()
    : profile.email;

  const userInitial = (profile.nombre?.[0] ?? profile.email[0]).toUpperCase();

  return (
    <div className="bg-foam flex min-h-screen flex-col lg:flex-row">
      <Sidebar
        subtitle="Prefectura"
        userName={userName}
        userInitial={userInitial}
        rol="Prefectura"
        variant="prefectura"
      />
      <main className="min-w-0 flex-1 overflow-auto">{children}</main>
    </div>
  );
}
