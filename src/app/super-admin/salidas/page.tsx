import { requireSuperAdmin } from '@/lib/auth/session';
import { cargarSalidasPlataforma } from '@/lib/salidas-plataforma';

import { SalidasClient } from './salidas-client';

export const dynamic = 'force-dynamic';

export default async function SuperAdminSalidasPage() {
  await requireSuperAdmin();

  // Todas las salidas de todos los clubes (cross-tenant a propósito: esta
  // sección reemplaza el libro de papel de Prefectura). La misma consulta la ve
  // el usuario de Prefectura en /prefectura/salidas.
  const { salidas, clubes, truncado } = await cargarSalidasPlataforma();

  // Mismo envoltorio que el resto de /super-admin (el layout no aporta padding).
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
