import { SalidasClient } from '@/app/super-admin/salidas/salidas-client';
import { requireSalidasAccess } from '@/lib/auth/session';
import { cargarSalidasPlataforma } from '@/lib/salidas-plataforma';

export const dynamic = 'force-dynamic';

// Salidas de todos los clubes, solo de consulta, para el usuario de Prefectura. Es la misma
// pantalla y los mismos datos que /super-admin/salidas; el layout de esta carpeta no le da
// acceso a nada más.
export default async function PrefecturaSalidasPage() {
  await requireSalidasAccess();

  const { salidas, clubes, truncado } = await cargarSalidasPlataforma();

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div>
        <h1 className="page-title">Salidas</h1>
        <p className="page-subtitle mt-1">
          Todas las salidas registradas en los clubes de la plataforma.
        </p>
      </div>
      <SalidasClient salidas={salidas} clubes={clubes} truncado={truncado} />
    </div>
  );
}
