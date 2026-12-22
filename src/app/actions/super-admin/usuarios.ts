'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/lib/db';
import { memberships, profiles } from '@/lib/db/schema';
import { requireSuperAdmin } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { translateInviteError } from '@/lib/auth/errors';
import { MEMBERSHIP_ROLES } from '@/config/roles';

const uuidSchema = z.string().uuid('ID inválido.');
const rolSchema = z.enum(MEMBERSHIP_ROLES);

function revalidate() {
  revalidatePath('/super-admin/usuarios');
}

export async function deleteUserAction(userId: string): Promise<{ error?: string }> {
  const { profile: actor } = await requireSuperAdmin();

  const parsed = uuidSchema.safeParse(userId);
  if (!parsed.success) return { error: 'ID inválido.' };
  if (parsed.data === actor.id) return { error: 'No podés eliminar tu propia cuenta.' };

  // El delete en auth.users cascadea a profiles (FK on delete cascade) y de
  // ahí a memberships, así que con esto alcanza.
  const supabase = createAdminClient();
  const { error } = await supabase.auth.admin.deleteUser(parsed.data);
  if (error) return { error: error.message };

  revalidate();
  return {};
}

const toggleSuperAdminSchema = z.object({
  userId: uuidSchema,
  value: z.boolean(),
});

export async function toggleSuperAdminAction(input: {
  userId: string;
  value: boolean;
}): Promise<{ error?: string }> {
  const { profile: actor } = await requireSuperAdmin();

  const parsed = toggleSuperAdminSchema.safeParse(input);
  if (!parsed.success) return { error: 'Datos inválidos.' };
  if (parsed.data.userId === actor.id && parsed.data.value === false) {
    return { error: 'No podés quitarte el flag de super admin a vos mismo.' };
  }

  await db
    .update(profiles)
    .set({ isSuperAdmin: parsed.data.value, updatedAt: new Date() })
    .where(eq(profiles.id, parsed.data.userId));

  revalidate();
  return {};
}

const updateRolSchema = z.object({
  membershipId: uuidSchema,
  rol: rolSchema,
});

export async function updateMembershipRolAction(input: {
  membershipId: string;
  rol: string;
}): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const parsed = updateRolSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };

  await db
    .update(memberships)
    .set({ rol: parsed.data.rol, updatedAt: new Date() })
    .where(eq(memberships.id, parsed.data.membershipId));

  revalidate();
  return {};
}

export async function removeMembershipAction(membershipId: string): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const parsed = uuidSchema.safeParse(membershipId);
  if (!parsed.success) return { error: 'ID inválido.' };

  await db.delete(memberships).where(eq(memberships.id, parsed.data));

  revalidate();
  return {};
}

const togglePrefecturaSchema = z.object({
  userId: uuidSchema,
  value: z.boolean(),
});

/**
 * Marca o desmarca a un usuario como de Prefectura (`profiles.is_prefectura`). Un usuario de
 * Prefectura ve solo Salidas (de todos los clubes, en consulta) y nada más del panel.
 */
export async function togglePrefecturaAction(input: {
  userId: string;
  value: boolean;
}): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const parsed = togglePrefecturaSchema.safeParse(input);
  if (!parsed.success) return { error: 'Datos inválidos.' };

  const [objetivo] = await db
    .select({ isSuperAdmin: profiles.isSuperAdmin })
    .from(profiles)
    .where(eq(profiles.id, parsed.data.userId))
    .limit(1);
  if (!objetivo) return { error: 'Usuario no encontrado.' };
  // Un super admin ya ve Salidas (y todo lo demás): marcarlo no agrega nada y confunde.
  if (objetivo.isSuperAdmin && parsed.data.value) {
    return { error: 'Un super admin ya puede ver Salidas.' };
  }

  await db
    .update(profiles)
    .set({ isPrefectura: parsed.data.value, updatedAt: new Date() })
    .where(eq(profiles.id, parsed.data.userId));

  revalidate();
  return {};
}

const crearPrefecturaSchema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá el nombre.').max(80),
  apellido: z.string().trim().min(1, 'Ingresá el apellido.').max(80),
  email: z.string().trim().toLowerCase().email('Email inválido.').max(160),
});

/**
 * Crea un usuario de Prefectura nuevo: le manda un mail de invitación (define su contraseña en
 * /crear-cuenta) y deja su perfil marcado `is_prefectura`, sin membership en ningún club.
 * Si el email ya tiene cuenta, no la toca: para eso está el interruptor de la tabla.
 */
export async function crearUsuarioPrefecturaAction(input: {
  nombre: string;
  apellido: string;
  email: string;
}): Promise<{ error?: string }> {
  await requireSuperAdmin();

  const parsed = crearPrefecturaSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  const { nombre, apellido, email } = parsed.data;

  const [existente] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.email, email))
    .limit(1);
  if (existente) {
    return {
      error: 'Ese email ya tiene una cuenta. Buscala en la tabla y activale "Prefectura".',
    };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) throw new Error('NEXT_PUBLIC_APP_URL no configurado');

  const admin = createAdminClient();
  const { data: invite, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/crear-cuenta`,
  });
  if (inviteError) {
    console.error('[crearUsuarioPrefecturaAction] inviteError', { email, inviteError });
    return { error: translateInviteError(inviteError.message) };
  }

  try {
    await db
      .insert(profiles)
      .values({ id: invite.user.id, email, nombre, apellido, isPrefectura: true })
      .onConflictDoUpdate({
        target: profiles.id,
        set: { email, nombre, apellido, isPrefectura: true },
      });
  } catch (err) {
    console.error('[crearUsuarioPrefecturaAction] DB error', { email, err });
    // Sin perfil la cuenta quedaría a medias: se borra la de auth para poder reintentar.
    await admin.auth.admin.deleteUser(invite.user.id).catch(() => null);
    return { error: 'No se pudo crear el usuario. Intentá de nuevo.' };
  }

  revalidate();
  return {};
}
