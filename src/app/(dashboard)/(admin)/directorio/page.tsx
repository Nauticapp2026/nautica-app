import { redirect } from 'next/navigation';
import { and, asc, count, eq } from 'drizzle-orm';

import { contextoAdmin, esError } from '@/lib/auth/contexto-admin';
import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplaceServicios } from '@/lib/db/schema';

import { DirectorioClient, type ServicioFila } from './directorio-client';

export const dynamic = 'force-dynamic';

// Directorio de servicios del admin (punto 17 del cliente, opción "a"): carga de
// servicios y del astillero desde la web, con las reglas de la app móvil.
// Solo se ven y se editan los servicios del propio usuario (comerciante_id).
export default async function DirectorioPage() {
  const ctx = await contextoAdmin();
  if (esError(ctx)) redirect('/dashboard');

  const filas = await db
    .select()
    .from(marketplaceServicios)
    .where(eq(marketplaceServicios.comercianteId, ctx.userId))
    .orderBy(asc(marketplaceServicios.createdAt));

  // Cuántas embarcaciones activas tiene publicadas (solo informativo, para el astillero).
  const [{ activas }] = await db
    .select({ activas: count() })
    .from(marketplaceEmbarcaciones)
    .where(
      and(
        eq(marketplaceEmbarcaciones.ownerId, ctx.userId),
        eq(marketplaceEmbarcaciones.estado, 'activa'),
      ),
    );

  const servicios: ServicioFila[] = filas.map((s) => ({
    id: s.id,
    nombreServicio: s.nombreServicio,
    categoria: s.categoria,
    proveedorEmpresa: s.proveedorEmpresa,
    telefono: s.telefono,
    email: s.email ?? '',
    precioHora: s.precioHora ?? '',
    zona: s.zona ?? '',
    horarios: s.horarios ?? '',
    descripcion: s.descripcion ?? '',
    imagenUrls: s.imagenUrls ?? [],
    aprobado: s.aprobado,
    publicarEnNautishop: s.publicarEnNautishop,
  }));

  return <DirectorioClient servicios={servicios} embarcacionesActivas={activas} />;
}
