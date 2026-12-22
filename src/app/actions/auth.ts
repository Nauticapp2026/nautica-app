'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { profiles } from '@/lib/db/schema';
import { createClient } from '@/lib/supabase/server';
import { translateAuthError } from '@/lib/auth/errors';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, 'Nombre requerido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

export type ActionResult = { error?: string; fieldErrors?: Record<string, string[]> };

export async function login(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) return { error: translateAuthError(error.message) };

  const { getPostLoginRedirect } = await import('@/lib/auth/session');
  const target = await getPostLoginRedirect();

  revalidatePath('/', 'layout');
  redirect(target);
}

export async function signup(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    fullName: formData.get('fullName'),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      data: { full_name: parsed.data.fullName },
    },
  });

  if (error) return { error: translateAuthError(error.message) };

  return { error: undefined };
}

export async function logout() {
  const supabase = await createClient();
  // scope 'local': cierra SOLO esta sesión (este navegador). El default de
  // Supabase es 'global', que revoca todas las sesiones del usuario — con dos
  // computadoras entradas con la misma cuenta, cerrar sesión en una echaba a
  // la otra (reporte del cliente 2026-09-16). Las pantallas de reset de
  // contraseña siguen usando el global a propósito: ahí sí se quiere cortar
  // todo.
  await supabase.auth.signOut({ scope: 'local' });
  revalidatePath('/', 'layout');
  redirect('/login');
}

const requestPasswordResetSchema = z.object({
  email: z.string().email('Email inválido'),
});

export async function requestPasswordReset(
  _: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = requestPasswordResetSchema.safeParse({
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/reset-password`,
  });

  if (error) {
    console.error('[requestPasswordReset]', error);
    return { error: translateAuthError(error.message) };
  }

  return {};
}

const updatePasswordSchema = z
  .object({
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

export async function updatePassword(
  _: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) return { error: translateAuthError(error.message) };

  const { getPostLoginRedirect } = await import('@/lib/auth/session');
  const target = await getPostLoginRedirect();

  revalidatePath('/', 'layout');
  redirect(target);
}

/**
 * Devuelve el contexto de acceso del usuario actual para decidir a dónde
 * mandarlo después de setear su contraseña.
 * - 'web': rol con acceso al dashboard. `redirectTo` indica a dónde ir
 *   (normalmente /dashboard; operario va a /tareas).
 * - 'mobile': rol que opera desde la app mobile (socio, invitado, etc).
 * - 'no_membership': cuenta sin membership activa.
 * - 'no_session': no hay usuario autenticado.
 */
export async function getPostSignupAccess(): Promise<
  | { kind: 'web'; redirectTo: string }
  | { kind: 'mobile' }
  | { kind: 'no_membership' }
  | { kind: 'no_session' }
> {
  const { getActiveMarina, getCurrentUser } = await import('@/lib/auth/session');
  const user = await getCurrentUser();
  if (!user) return { kind: 'no_session' };

  const active = await getActiveMarina();

  // Usuario de Prefectura: de plataforma, sin club. Va directo a Salidas.
  const [perfil] = await db
    .select({ isSuperAdmin: profiles.isSuperAdmin, isPrefectura: profiles.isPrefectura })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);
  if (perfil?.isPrefectura && !perfil.isSuperAdmin) {
    return { kind: 'web', redirectTo: '/prefectura/salidas' };
  }

  if (!active) return { kind: 'no_membership' };

  if (
    active.profile.isSuperAdmin ||
    active.activeMembership.rol === 'administrador_general' ||
    active.activeMembership.rol === 'administrativo'
  ) {
    return { kind: 'web', redirectTo: '/dashboard' };
  }
  if (active.activeMembership.rol === 'operario' || active.activeMembership.rol === 'marinero') {
    return { kind: 'web', redirectTo: '/tareas' };
  }
  if (active.activeMembership.rol === 'operador_tienda') {
    return { kind: 'web', redirectTo: '/tienda' };
  }
  return { kind: 'mobile' };
}
