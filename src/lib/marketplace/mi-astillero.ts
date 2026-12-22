import { and, asc, eq } from 'drizzle-orm';

import { db } from '@/lib/db';
import { marketplaceServicios } from '@/lib/db/schema';
import { CATEGORIA_ASTILLERO } from '@/lib/marketplace/servicios-club';

export type MiAstillero = { id: string; nombre: string; publicarEnNautishop: boolean };

/**
 * El astillero de una persona: su servicio del directorio con categoría 'astilleros' (el primero
 * si cargó más de uno), aprobado o no. Igual que `useMiAstillero` en la app móvil. Con astillero
 * registrado, lo que publica se asigna solo como vendedor "Astillero".
 */
export async function miAstillero(userId: string): Promise<MiAstillero | null> {
  const [fila] = await db
    .select({
      id: marketplaceServicios.id,
      nombre: marketplaceServicios.nombreServicio,
      publicarEnNautishop: marketplaceServicios.publicarEnNautishop,
    })
    .from(marketplaceServicios)
    .where(
      and(
        eq(marketplaceServicios.comercianteId, userId),
        eq(marketplaceServicios.categoria, CATEGORIA_ASTILLERO),
      ),
    )
    .orderBy(asc(marketplaceServicios.createdAt))
    .limit(1);
  return fila ? { ...fila, publicarEnNautishop: fila.publicarEnNautishop === true } : null;
}
