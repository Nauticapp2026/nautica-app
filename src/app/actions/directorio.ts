'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/lib/db';
import { marketplaceServicios } from '@/lib/db/schema';
import { contextoAdmin, esError } from '@/lib/auth/contexto-admin';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  CATEGORIAS_SERVICIO_LISTA,
  CATEGORIA_ASTILLERO,
  MAX_IMAGENES_SERVICIO,
  esAstillero,
  servicioAColumnas,
  validarServicio,
  type ServicioInput,
} from '@/lib/marketplace/servicios-club';

// Directorio de servicios cargado desde el panel del club (opción "a" del punto
// 17 del cliente, 22-dic-2026): el admin del club registra servicios y su
// astillero desde la web, con las mismas reglas que la app móvil, y se ve igual
// en Contactos.
//
// Quién es el dueño: `marketplace_servicios.comerciante_id` apunta a un perfil
// (una persona), no a un club. Lo que se carga acá queda a nombre del admin que
// lo cargó, igual que si lo hubiera cargado desde su celular. Por eso todo se
// scopea por ese perfil (nunca por un id que mande el cliente sin comprobar que
// es suyo) y no hay forma de tocar el servicio de otro usuario ni de otro club.
//
// Nace con `aprobado = false`: pasa por el super admin (Negocios), como en la app.

const BUCKET_IMAGENES = 'marketplace-imagenes';
const MAX_IMAGEN_BYTES = 8 * 1024 * 1024; // 8 MB
const TIPOS_IMAGEN_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp'];
const EXT_POR_TIPO: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export type ResultadoDirectorio = { error?: string; id?: string };

const categorias = CATEGORIAS_SERVICIO_LISTA.map((c) => c.value);

/** Solo se aceptan fotos que están en nuestro bucket público de imágenes. */
const prefijoImagenes = () =>
  `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '')}/storage/v1/object/public/${BUCKET_IMAGENES}/`;

const servicioSchema = z.object({
  nombreServicio: z.string().trim().max(120),
  categoria: z.string().refine((c) => categorias.includes(c), 'Categoría inválida.'),
  proveedorEmpresa: z.string().trim().max(120),
  telefono: z.string().trim().max(40),
  email: z.string().trim().max(160),
  precioHora: z.string().trim().max(20),
  zona: z.string().trim().max(200),
  horarios: z.string().trim().max(300),
  descripcion: z.string().trim().max(2000),
  imagenUrls: z.array(z.string().url().max(500)).max(MAX_IMAGENES_SERVICIO),
});

const uuidSchema = z.string().uuid('ID inválido.');

/** Valida con Zod (forma y topes) y con las reglas de negocio de la app. */
function validar(input: ServicioInput): { error: string } | { ok: true; value: ServicioInput } {
  const parsed = servicioSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  const value = parsed.data as ServicioInput;

  const prefijo = prefijoImagenes();
  if (value.imagenUrls.some((u) => !u.startsWith(prefijo))) {
    return { error: 'Alguna de las fotos no es válida. Volvé a subirla.' };
  }

  const errores = validarServicio(value);
  const primero = Object.values(errores)[0];
  if (primero) return { error: primero };
  return { ok: true, value };
}

/** Un usuario solo puede tener un astillero (la app toma siempre el primero). */
async function yaTieneAstillero(userId: string, exceptoId?: string): Promise<boolean> {
  const filas = await db
    .select({ id: marketplaceServicios.id })
    .from(marketplaceServicios)
    .where(
      and(
        eq(marketplaceServicios.comercianteId, userId),
        eq(marketplaceServicios.categoria, CATEGORIA_ASTILLERO),
      ),
    );
  return filas.some((f) => f.id !== exceptoId);
}

export async function crearServicioAction(input: ServicioInput): Promise<ResultadoDirectorio> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };

  const v = validar(input);
  if ('error' in v) return { error: v.error };

  if (esAstillero(v.value.categoria) && (await yaTieneAstillero(ctx.userId))) {
    return { error: 'Ya registraste un astillero. Editá el que tenés.' };
  }

  // `aprobado` y `publicar_en_nautishop` quedan en su default (false): el
  // astillero lo enciende después desde su tarjeta.
  const [creado] = await db
    .insert(marketplaceServicios)
    .values({ comercianteId: ctx.userId, ...servicioAColumnas(v.value) })
    .returning({ id: marketplaceServicios.id });

  revalidatePath('/directorio');
  return { id: creado.id };
}

export async function actualizarServicioAction(
  id: string,
  input: ServicioInput,
): Promise<ResultadoDirectorio> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const [actual] = await db
    .select({ categoria: marketplaceServicios.categoria })
    .from(marketplaceServicios)
    .where(and(eq(marketplaceServicios.id, id), eq(marketplaceServicios.comercianteId, ctx.userId)))
    .limit(1);
  if (!actual) return { error: 'Servicio no encontrado.' };

  const v = validar(input);
  if ('error' in v) return { error: v.error };

  // Pasar a astillero o dejar de serlo mueve las embarcaciones del usuario (un
  // trigger de la base las pasa a "dueño directo"): no se hace con un clic.
  if (esAstillero(actual.categoria) !== esAstillero(v.value.categoria)) {
    return {
      error:
        'No se puede cambiar un servicio a astillero ni un astillero a otra categoría. Creá uno nuevo.',
    };
  }

  const columnas = servicioAColumnas(v.value);
  // La app solo toca los horarios cuando es astillero; un servicio común los deja como están.
  const { horarios, ...resto } = columnas;
  const actualizacion = esAstillero(actual.categoria) ? { ...resto, horarios } : resto;

  await db
    .update(marketplaceServicios)
    .set({ ...actualizacion, updatedAt: new Date() })
    .where(
      and(eq(marketplaceServicios.id, id), eq(marketplaceServicios.comercianteId, ctx.userId)),
    );

  revalidatePath('/directorio');
  return { id };
}

export async function eliminarServicioAction(id: string): Promise<ResultadoDirectorio> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const borrados = await db
    .delete(marketplaceServicios)
    .where(and(eq(marketplaceServicios.id, id), eq(marketplaceServicios.comercianteId, ctx.userId)))
    .returning({ id: marketplaceServicios.id });
  if (borrados.length === 0) return { error: 'Servicio no encontrado.' };

  revalidatePath('/directorio');
  return {};
}

/**
 * Interruptor del astillero "Publicar mis embarcaciones también en NautiShop".
 * Solo cambia `publicar_en_nautishop`: un trigger de la base mueve
 * `en_nautishop` de las embarcaciones del astillero. Nunca se escribe esa
 * columna a mano.
 */
export async function setPublicarEnNautishopAction(
  id: string,
  valor: boolean,
): Promise<ResultadoDirectorio> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const actualizados = await db
    .update(marketplaceServicios)
    .set({ publicarEnNautishop: valor, updatedAt: new Date() })
    .where(
      and(
        eq(marketplaceServicios.id, id),
        eq(marketplaceServicios.comercianteId, ctx.userId),
        eq(marketplaceServicios.categoria, CATEGORIA_ASTILLERO),
      ),
    )
    .returning({ id: marketplaceServicios.id });
  if (actualizados.length === 0) return { error: 'Astillero no encontrado.' };

  revalidatePath('/directorio');
  return { id };
}

export async function subirImagenServicioAction(
  formData: FormData,
): Promise<{ error?: string; url?: string }> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };

  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'Archivo inválido.' };
  if (file.size === 0) return { error: 'El archivo está vacío.' };
  if (file.size > MAX_IMAGEN_BYTES) return { error: 'La imagen supera el tamaño máximo (8 MB).' };
  const ext = EXT_POR_TIPO[file.type];
  if (!ext) return { error: 'Formato no soportado. Usá JPG, PNG o WebP.' };

  // Misma ruta que usa la app: <usuario>/<fecha>-<azar>.<ext>
  const admin = createAdminClient();
  const path = `${ctx.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error: uploadErr } = await admin.storage
    .from(BUCKET_IMAGENES)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadErr) return { error: `Error subiendo imagen: ${uploadErr.message}` };

  const { data } = admin.storage.from(BUCKET_IMAGENES).getPublicUrl(path);
  return { url: data.publicUrl };
}
