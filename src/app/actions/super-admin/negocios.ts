'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';

import { db } from '@/lib/db';
import { gastroRestaurantes, marketplaceServicios, notificaciones } from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/auth/session';

// Aprobación de negocios cargados desde la app móvil (restaurantes de la
// sección Restaurantes y servicios del directorio). Los nuevos nacen con
// aprobado=false (mig mobile 0038) y no se publican hasta aprobarlos acá.
// Al aprobar se le avisa al dueño por la campanita de la app (tipo
// `negocio_aprobado`, payload { clase, nombre }).

export async function aprobarRestauranteAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [r] = await db
    .select({
      id: gastroRestaurantes.id,
      ownerId: gastroRestaurantes.ownerId,
      nombre: gastroRestaurantes.nombre,
      aprobado: gastroRestaurantes.aprobado,
    })
    .from(gastroRestaurantes)
    .where(eq(gastroRestaurantes.id, id))
    .limit(1);

  if (!r) return { error: 'Restaurante no encontrado.' };

  if (!r.aprobado) {
    await db
      .update(gastroRestaurantes)
      .set({ aprobado: true })
      .where(eq(gastroRestaurantes.id, id));
    // owner_id es null para la tienda de un club (mig mobile 0039), que nace
    // aprobada y nunca pasa por acá; el guard es solo por tipos.
    if (r.ownerId) {
      await db.insert(notificaciones).values({
        userId: r.ownerId,
        tipo: 'negocio_aprobado',
        payload: { clase: 'restaurante', nombre: r.nombre },
      });
    }
  }

  revalidatePath('/super-admin/negocios');
  return {};
}

export async function eliminarRestauranteAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [r] = await db
    .select({ id: gastroRestaurantes.id })
    .from(gastroRestaurantes)
    .where(eq(gastroRestaurantes.id, id))
    .limit(1);

  if (!r) return { error: 'Restaurante no encontrado.' };

  await db.delete(gastroRestaurantes).where(eq(gastroRestaurantes.id, id));

  revalidatePath('/super-admin/negocios');
  return {};
}

export async function aprobarServicioAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [s] = await db
    .select({
      id: marketplaceServicios.id,
      comercianteId: marketplaceServicios.comercianteId,
      nombreServicio: marketplaceServicios.nombreServicio,
      aprobado: marketplaceServicios.aprobado,
    })
    .from(marketplaceServicios)
    .where(eq(marketplaceServicios.id, id))
    .limit(1);

  if (!s) return { error: 'Servicio no encontrado.' };

  if (!s.aprobado) {
    await db
      .update(marketplaceServicios)
      .set({ aprobado: true })
      .where(eq(marketplaceServicios.id, id));
    await db.insert(notificaciones).values({
      userId: s.comercianteId,
      tipo: 'negocio_aprobado',
      payload: { clase: 'servicio', nombre: s.nombreServicio },
    });
  }

  revalidatePath('/super-admin/negocios');
  return {};
}

export async function eliminarServicioAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [s] = await db
    .select({ id: marketplaceServicios.id })
    .from(marketplaceServicios)
    .where(eq(marketplaceServicios.id, id))
    .limit(1);

  if (!s) return { error: 'Servicio no encontrado.' };

  await db.delete(marketplaceServicios).where(eq(marketplaceServicios.id, id));

  revalidatePath('/super-admin/negocios');
  return {};
}
