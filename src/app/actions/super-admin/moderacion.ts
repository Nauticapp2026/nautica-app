'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/lib/db';
import {
  comunicaciones,
  marketplaceEmbarcaciones,
  marketplacePropiedades,
  marketplaceReportes,
  publicaciones,
} from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/auth/session';
import { TIPOS_PUBLICACION } from '@/lib/marketplace/publicacion';

export async function deleteComunicacionClubAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [current] = await db
    .select({ id: comunicaciones.id })
    .from(comunicaciones)
    .where(eq(comunicaciones.id, id))
    .limit(1);

  if (!current) return { error: 'Comunicación no encontrada.' };

  await db.delete(comunicaciones).where(eq(comunicaciones.id, id));

  revalidatePath('/super-admin/moderacion');
  return {};
}

export async function deletePublicacionClubAction(id: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const [current] = await db
    .select({ id: publicaciones.id })
    .from(publicaciones)
    .where(eq(publicaciones.id, id))
    .limit(1);

  if (!current) return { error: 'Publicación no encontrada.' };

  await db.delete(publicaciones).where(eq(publicaciones.id, id));

  revalidatePath('/super-admin/moderacion');
  return {};
}

// ─── Marketplace: publicaciones reportadas ───────────────────────────────────
//
// Las publicaciones son de la app móvil; el admin no las crea ni las edita.
// Lo único que puede hacer con una denuncia es sacarla de circulación
// (pausarla) o decidir que no corresponde (descartar las denuncias).
//
// Nunca borra la publicación: es contenido de un usuario, y pausarla ya la
// esconde del listado. Si hay que borrarla, es una decisión aparte.

const PublicacionRef = z.object({
  tipo: z.enum(TIPOS_PUBLICACION),
  id: z.string().uuid(),
});

/** Saca la publicación del listado público. Las denuncias quedan. */
export async function pausarPublicacionReportadaAction(input: {
  tipo: string;
  id: string;
}): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const parsed = PublicacionRef.safeParse(input);
  if (!parsed.success) return { error: 'Publicación inválida.' };
  const { tipo, id } = parsed.data;

  const tabla = tipo === 'embarcacion' ? marketplaceEmbarcaciones : marketplacePropiedades;

  const [current] = await db
    .select({ id: tabla.id, estado: tabla.estado })
    .from(tabla)
    .where(eq(tabla.id, id))
    .limit(1);

  if (!current) return { error: 'La publicación ya no existe.' };
  if (current.estado === 'pausada') return { error: 'La publicación ya estaba pausada.' };

  await db.update(tabla).set({ estado: 'pausada', updatedAt: new Date() }).where(eq(tabla.id, id));

  revalidatePath('/super-admin/moderacion');
  return {};
}

/**
 * Descarta TODAS las denuncias de una publicación: la decisión es sobre la
 * publicación, no sobre cada persona que la reportó. La publicación no se
 * toca (si estaba pausada, sigue pausada).
 */
export async function descartarReportesAction(input: {
  tipo: string;
  refId: string;
}): Promise<{ error?: string; borrados?: number }> {
  await requireSuperAdmin();

  const parsed = PublicacionRef.safeParse({ tipo: input.tipo, id: input.refId });
  if (!parsed.success) return { error: 'Publicación inválida.' };
  const { tipo, id } = parsed.data;

  const borrados = await db
    .delete(marketplaceReportes)
    .where(and(eq(marketplaceReportes.tipo, tipo), eq(marketplaceReportes.refId, id)))
    .returning({ id: marketplaceReportes.id });

  if (borrados.length === 0) return { error: 'No quedaban denuncias para descartar.' };

  revalidatePath('/super-admin/moderacion');
  return { borrados: borrados.length };
}
