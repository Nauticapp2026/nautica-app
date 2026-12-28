import { desc, eq, isNotNull } from 'drizzle-orm';

import { requireSuperAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { gastroRestaurantes, marketplaceServicios, profiles } from '@/lib/db/schema';
import { NEGOCIOS_TAB_IDS, tabDesdeUrl } from '@/lib/tab-url';
import { NegociosClient, type NegocioRestaurante, type NegocioServicio } from './negocios-client';

export const dynamic = 'force-dynamic';

// Aprobación de negocios cargados desde la app móvil: restaurantes de la
// sección Restaurantes y servicios del directorio. Los nuevos nacen
// pendientes (mig mobile 0038) y no se publican hasta aprobarlos acá.
export default async function SuperAdminNegociosPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  await requireSuperAdmin();

  const [restaurantesRows, serviciosRows] = await Promise.all([
    db
      .select({
        id: gastroRestaurantes.id,
        nombre: gastroRestaurantes.nombre,
        descripcion: gastroRestaurantes.descripcion,
        categoria: gastroRestaurantes.categoria,
        whatsapp: gastroRestaurantes.whatsapp,
        telefono: gastroRestaurantes.telefono,
        direccion: gastroRestaurantes.direccion,
        horarios: gastroRestaurantes.horarios,
        imagenUrls: gastroRestaurantes.imagenUrls,
        activo: gastroRestaurantes.activo,
        aprobado: gastroRestaurantes.aprobado,
        createdAt: gastroRestaurantes.createdAt,
        ownerNombre: profiles.nombre,
        ownerApellido: profiles.apellido,
        ownerEmail: profiles.email,
      })
      .from(gastroRestaurantes)
      .leftJoin(profiles, eq(profiles.id, gastroRestaurantes.ownerId))
      // Las tiendas de clubes (owner_id null, mig mobile 0039) no se moderan
      // acá: nacen aprobadas y se gestionan desde el panel del club.
      .where(isNotNull(gastroRestaurantes.ownerId))
      .orderBy(desc(gastroRestaurantes.createdAt))
      .limit(500),

    db
      .select({
        id: marketplaceServicios.id,
        nombreServicio: marketplaceServicios.nombreServicio,
        categoria: marketplaceServicios.categoria,
        proveedorEmpresa: marketplaceServicios.proveedorEmpresa,
        telefono: marketplaceServicios.telefono,
        email: marketplaceServicios.email,
        precioHora: marketplaceServicios.precioHora,
        descripcion: marketplaceServicios.descripcion,
        aprobado: marketplaceServicios.aprobado,
        createdAt: marketplaceServicios.createdAt,
        ownerNombre: profiles.nombre,
        ownerApellido: profiles.apellido,
        ownerEmail: profiles.email,
      })
      .from(marketplaceServicios)
      .leftJoin(profiles, eq(profiles.id, marketplaceServicios.comercianteId))
      .orderBy(desc(marketplaceServicios.createdAt))
      .limit(500),
  ]);

  const restaurantes: NegocioRestaurante[] = restaurantesRows.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    descripcion: r.descripcion,
    categoria: r.categoria,
    whatsapp: r.whatsapp,
    telefono: r.telefono,
    direccion: r.direccion,
    horarios: r.horarios,
    imagenUrls: r.imagenUrls ?? [],
    activo: r.activo,
    aprobado: r.aprobado,
    createdAt: r.createdAt.toISOString(),
    ownerNombre: [r.ownerNombre, r.ownerApellido].filter(Boolean).join(' ') || null,
    ownerEmail: r.ownerEmail ?? null,
  }));

  const servicios: NegocioServicio[] = serviciosRows.map((s) => ({
    id: s.id,
    nombreServicio: s.nombreServicio,
    categoria: s.categoria,
    proveedorEmpresa: s.proveedorEmpresa,
    telefono: s.telefono,
    email: s.email,
    precioHora: s.precioHora,
    descripcion: s.descripcion,
    aprobado: s.aprobado,
    createdAt: s.createdAt.toISOString(),
    ownerNombre: [s.ownerNombre, s.ownerApellido].filter(Boolean).join(' ') || null,
    ownerEmail: s.ownerEmail ?? null,
  }));

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div>
        <h1 className="page-title">Negocios</h1>
        <p className="page-subtitle mt-1">
          Restaurantes, servicios y astilleros cargados por usuarios desde la app. Los nuevos quedan
          pendientes hasta que los apruebes.
        </p>
      </div>
      <NegociosClient
        restaurantes={restaurantes}
        servicios={servicios}
        initialTab={tabDesdeUrl(tab, NEGOCIOS_TAB_IDS, 'restaurantes')}
      />
    </div>
  );
}
