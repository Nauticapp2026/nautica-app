'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplacePropiedades } from '@/lib/db/schema';
import { contextoAdmin, esError } from '@/lib/auth/contexto-admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCategoriaDeSubtipo } from '@/lib/marketplace/config-publicacion';
import { miAstillero } from '@/lib/marketplace/mi-astillero';
import { esTipoPublicacion, type TipoPublicacion } from '@/lib/marketplace/publicacion';
import {
  CATEGORIAS,
  MAX_IMAGENES_PUBLICACION,
  bloquesDe,
  camposPapeles,
  columnasADrizzle,
  esAlquiler,
  precioANumero,
  resolverZona,
  serializarCampos,
  validarPublicacion,
  type PublicacionForm,
} from '@/lib/marketplace/publicar';

// Publicar en NautiShop desde el panel del club (punto 17 del cliente, 22-dic-2026): embarcaciones
// (incluye motores, trailers y accesorios) y propiedades, con las mismas reglas que la app móvil.
//
// Quién es el dueño: `owner_id` apunta a un perfil (una persona), no a un club. Lo que se carga
// acá queda a nombre del admin que lo cargó, igual que si lo hubiera cargado desde su celular, y
// aparece también en "Mis publicaciones" de su app. Por eso TODO se scopea por ese perfil: nunca
// se toca una publicación que no sea suya, aunque el cliente mande otro id.
//
// No hay aprobación previa: las publicaciones salen activas al instante, igual que en la app
// (el control es la denuncia + Moderación del super admin). Vencen a los 90 días.
//
// `en_nautishop` no se escribe nunca: lo mantienen dos triggers de la base (mig mobile 0048).

const BUCKET_IMAGENES = 'marketplace-imagenes';
const MAX_IMAGEN_BYTES = 8 * 1024 * 1024; // 8 MB
const TIPOS_IMAGEN_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp'];
const EXT_POR_TIPO: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const DIAS_VIGENCIA = 90;

export type ResultadoNautishop = { error?: string; id?: string };

const uuidSchema = z.string().uuid('ID inválido.');

/** Solo se aceptan fotos que están en nuestro bucket público de imágenes. */
const prefijoImagenes = () =>
  `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '')}/storage/v1/object/public/${BUCKET_IMAGENES}/`;

const corto = (max: number) => z.string().max(max);

const formSchema = z.object({
  subtipo: corto(60),
  tipoOperacion: z.enum(['venta', 'alquiler', 'charter', 'alquiler_temporario']),
  titulo: corto(200),
  descripcion: corto(2000),
  whatsapp: corto(40),
  telefono: corto(40),
  email: corto(160),
  imagenUrls: z.array(z.string().url().max(500)).max(MAX_IMAGENES_PUBLICACION),
  videoUrl: corto(300),
  precio: corto(30),
  moneda: z.enum(['ARS', 'USD']),
  precioConvenir: z.boolean(),
  permuta: z.boolean(),
  condicion: z.enum(['', 'nueva', 'usada']),
  financiacion: z.boolean(),
  expensas: corto(20),
  periodoAlquiler: z.enum(['dia', 'semana', 'mes', 'temporada']),
  zona: corto(100),
  zonaOtra: corto(100),
  ubicacion: corto(200),
  din: z.record(z.string().max(80), z.unknown()),
  pap: z.record(z.string().max(80), z.unknown()),
  seleccion: z.array(corto(100)).max(40),
  vendedor: z.enum(['dueno', 'broker']),
  destacar: z.boolean(),
});

/** Valida con Zod (forma y topes) y con las reglas de negocio de la app. */
function validar(
  tipo: TipoPublicacion,
  input: unknown,
): { error: string } | { ok: true; value: PublicacionForm } {
  const parsed = formSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  const value = parsed.data as PublicacionForm;

  if (Object.keys(value.din).length > 150 || Object.keys(value.pap).length > 50) {
    return { error: 'Datos inválidos.' };
  }
  const prefijo = prefijoImagenes();
  if (value.imagenUrls.some((u) => !u.startsWith(prefijo))) {
    return { error: 'Alguna de las fotos no es válida. Volvé a subirla.' };
  }
  const error = validarPublicacion(tipo, value);
  if (error) return { error };
  return { ok: true, value };
}

/** Todo lo que se guarda, igual para alta y edición (menos lo propio de cada una). */
function armarCampos(tipo: TipoPublicacion, f: PublicacionForm, esAstillero: boolean) {
  const venta = f.tipoOperacion === 'venta';
  const { detalles, columnas } = serializarCampos(
    // Con astillero, la potencia va en rango al jsonb `detalles` y no a la columna potencia_hp.
    bloquesDe(tipo, f, esAstillero),
    f.din,
    f.tipoOperacion,
  );
  const { detalles: papeles } = serializarCampos(
    [{ titulo: 'Papeles', campos: camposPapeles(tipo, f) }],
    f.pap,
  );
  return {
    tipoOperacion: f.tipoOperacion,
    titulo: f.titulo.trim(),
    descripcion: f.descripcion.trim() || null,
    whatsapp: f.whatsapp.trim() || null,
    telefono: f.telefono.trim() || null,
    email: f.email.trim() || null,
    precio: String(f.precioConvenir ? 0 : precioANumero(f.precio)),
    moneda: f.moneda,
    imagenUrls: f.imagenUrls,
    ubicacion: f.ubicacion.trim() || null,
    zona: resolverZona(f),
    periodoAlquiler: esAlquiler(f.tipoOperacion) ? f.periodoAlquiler : null,
    precioConvenir: f.precioConvenir,
    permuta: venta ? f.permuta : false,
    detalles,
    papeles,
    videoUrl: f.videoUrl.trim() || null,
    columnas: columnasADrizzle(tipo, columnas),
    venta,
  };
}

function rutasAfectadas() {
  revalidatePath('/nautishop');
}

// ── Alta ────────────────────────────────────────────────────────────────────

export async function crearPublicacionAction(
  tipo: TipoPublicacion,
  input: PublicacionForm,
): Promise<ResultadoNautishop> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!esTipoPublicacion(tipo)) return { error: 'Tipo de publicación inválido.' };

  const v = validar(tipo, input);
  if ('error' in v) return { error: v.error };
  const f = v.value;

  // El astillero se mira antes de armar los campos: define si la potencia va en rango.
  const astillero = tipo === 'embarcacion' ? await miAstillero(ctx.userId) : null;
  const c = armarCampos(tipo, f, astillero !== null);
  const { columnas, venta, ...comunes } = c;
  const categoria = getCategoriaDeSubtipo(CATEGORIAS[tipo], f.subtipo)?.key ?? null;
  const venceEl = new Date(Date.now() + DIAS_VIGENCIA * 24 * 60 * 60 * 1000);

  if (tipo === 'embarcacion') {
    const [creada] = await db
      .insert(marketplaceEmbarcaciones)
      .values({
        ...comunes,
        ...columnas,
        ownerId: ctx.userId,
        categoria,
        subtipo: f.subtipo,
        equipamiento: f.seleccion,
        condicion: venta && f.condicion ? f.condicion : null,
        // 'astillero' no lo elige la persona: se asigna solo cuando tiene un astillero registrado.
        vendedorTipo: astillero ? 'astillero' : f.vendedor,
        destacadaPerfil: astillero ? f.destacar : false,
        estado: 'activa',
        venceEl,
      })
      .returning({ id: marketplaceEmbarcaciones.id });
    rutasAfectadas();
    return { id: creada.id };
  }

  const [creada] = await db
    .insert(marketplacePropiedades)
    .values({
      ...comunes,
      ...columnas,
      ownerId: ctx.userId,
      categoria,
      subtipo: f.subtipo,
      amenities: f.seleccion,
      financiacion: venta ? f.financiacion : false,
      expensas: f.expensas.trim() ? String(Number(f.expensas)) : null,
      estado: 'activa',
      venceEl,
    })
    .returning({ id: marketplacePropiedades.id });
  rutasAfectadas();
  return { id: creada.id };
}

// ── Edición ─────────────────────────────────────────────────────────────────

export async function actualizarPublicacionAction(
  tipo: TipoPublicacion,
  id: string,
  input: PublicacionForm,
): Promise<ResultadoNautishop> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!esTipoPublicacion(tipo)) return { error: 'Tipo de publicación inválido.' };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const v = validar(tipo, input);
  if ('error' in v) return { error: v.error };
  const f = v.value;

  const astillero = tipo === 'embarcacion' ? await miAstillero(ctx.userId) : null;
  const { columnas, venta, ...comunes } = armarCampos(tipo, f, astillero !== null);

  if (tipo === 'embarcacion') {
    // El tipo (subtipo) no se cambia al editar: igual que en la app.
    const [actual] = await db
      .select({ subtipo: marketplaceEmbarcaciones.subtipo })
      .from(marketplaceEmbarcaciones)
      .where(
        and(eq(marketplaceEmbarcaciones.id, id), eq(marketplaceEmbarcaciones.ownerId, ctx.userId)),
      );
    if (!actual) return { error: 'Publicación no encontrada.' };
    if (actual.subtipo && actual.subtipo !== f.subtipo) {
      return { error: 'No se puede cambiar el tipo de una publicación ya cargada.' };
    }

    const [hecha] = await db
      .update(marketplaceEmbarcaciones)
      .set({
        ...comunes,
        ...columnas,
        equipamiento: f.seleccion,
        condicion: venta && f.condicion ? f.condicion : null,
        vendedorTipo: astillero ? 'astillero' : f.vendedor,
        destacadaPerfil: astillero ? f.destacar : false,
        updatedAt: new Date(),
      })
      .where(
        and(eq(marketplaceEmbarcaciones.id, id), eq(marketplaceEmbarcaciones.ownerId, ctx.userId)),
      )
      .returning({ id: marketplaceEmbarcaciones.id });
    if (!hecha) return { error: 'Publicación no encontrada.' };
    rutasAfectadas();
    return { id: hecha.id };
  }

  const [actual] = await db
    .select({ subtipo: marketplacePropiedades.subtipo })
    .from(marketplacePropiedades)
    .where(and(eq(marketplacePropiedades.id, id), eq(marketplacePropiedades.ownerId, ctx.userId)));
  if (!actual) return { error: 'Publicación no encontrada.' };
  if (actual.subtipo && actual.subtipo !== f.subtipo) {
    return { error: 'No se puede cambiar el tipo de una publicación ya cargada.' };
  }

  const [hecha] = await db
    .update(marketplacePropiedades)
    .set({
      ...comunes,
      ...columnas,
      amenities: f.seleccion,
      financiacion: venta ? f.financiacion : false,
      expensas: f.expensas.trim() ? String(Number(f.expensas)) : null,
      updatedAt: new Date(),
    })
    .where(and(eq(marketplacePropiedades.id, id), eq(marketplacePropiedades.ownerId, ctx.userId)))
    .returning({ id: marketplacePropiedades.id });
  if (!hecha) return { error: 'Publicación no encontrada.' };
  rutasAfectadas();
  return { id: hecha.id };
}

// ── Estado, renovación y baja ───────────────────────────────────────────────

const estadoSchema = z.enum(['activa', 'pausada', 'vendida']);

export async function cambiarEstadoPublicacionAction(
  tipo: TipoPublicacion,
  id: string,
  estado: 'activa' | 'pausada' | 'vendida',
): Promise<ResultadoNautishop> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!esTipoPublicacion(tipo)) return { error: 'Tipo de publicación inválido.' };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };
  if (!estadoSchema.safeParse(estado).success) return { error: 'Estado inválido.' };

  const hecha =
    tipo === 'embarcacion'
      ? await db
          .update(marketplaceEmbarcaciones)
          .set({ estado, updatedAt: new Date() })
          .where(
            and(
              eq(marketplaceEmbarcaciones.id, id),
              eq(marketplaceEmbarcaciones.ownerId, ctx.userId),
            ),
          )
          .returning({ id: marketplaceEmbarcaciones.id })
      : await db
          .update(marketplacePropiedades)
          .set({ estado, updatedAt: new Date() })
          .where(
            and(eq(marketplacePropiedades.id, id), eq(marketplacePropiedades.ownerId, ctx.userId)),
          )
          .returning({ id: marketplacePropiedades.id });
  if (hecha.length === 0) return { error: 'Publicación no encontrada.' };

  rutasAfectadas();
  return { id };
}

/** Renovar: 90 días más desde hoy (decisión del cliente del 17-dic, igual que la app). */
export async function renovarPublicacionAction(
  tipo: TipoPublicacion,
  id: string,
): Promise<ResultadoNautishop> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!esTipoPublicacion(tipo)) return { error: 'Tipo de publicación inválido.' };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const venceEl = new Date(Date.now() + DIAS_VIGENCIA * 24 * 60 * 60 * 1000);
  const hecha =
    tipo === 'embarcacion'
      ? await db
          .update(marketplaceEmbarcaciones)
          .set({ venceEl, updatedAt: new Date() })
          .where(
            and(
              eq(marketplaceEmbarcaciones.id, id),
              eq(marketplaceEmbarcaciones.ownerId, ctx.userId),
            ),
          )
          .returning({ id: marketplaceEmbarcaciones.id })
      : await db
          .update(marketplacePropiedades)
          .set({ venceEl, updatedAt: new Date() })
          .where(
            and(eq(marketplacePropiedades.id, id), eq(marketplacePropiedades.ownerId, ctx.userId)),
          )
          .returning({ id: marketplacePropiedades.id });
  if (hecha.length === 0) return { error: 'Publicación no encontrada.' };

  rutasAfectadas();
  return { id };
}

export async function eliminarPublicacionAction(
  tipo: TipoPublicacion,
  id: string,
): Promise<ResultadoNautishop> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };
  if (!esTipoPublicacion(tipo)) return { error: 'Tipo de publicación inválido.' };
  if (!uuidSchema.safeParse(id).success) return { error: 'ID inválido.' };

  const hecha =
    tipo === 'embarcacion'
      ? await db
          .delete(marketplaceEmbarcaciones)
          .where(
            and(
              eq(marketplaceEmbarcaciones.id, id),
              eq(marketplaceEmbarcaciones.ownerId, ctx.userId),
            ),
          )
          .returning({ id: marketplaceEmbarcaciones.id })
      : await db
          .delete(marketplacePropiedades)
          .where(
            and(eq(marketplacePropiedades.id, id), eq(marketplacePropiedades.ownerId, ctx.userId)),
          )
          .returning({ id: marketplacePropiedades.id });
  if (hecha.length === 0) return { error: 'Publicación no encontrada.' };

  rutasAfectadas();
  return { id };
}

// ── Fotos ───────────────────────────────────────────────────────────────────

export async function subirImagenPublicacionAction(
  formData: FormData,
): Promise<{ error?: string; url?: string }> {
  const ctx = await contextoAdmin();
  if (esError(ctx)) return { error: ctx.error };

  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'Archivo inválido.' };
  if (file.size === 0) return { error: 'El archivo está vacío.' };
  if (file.size > MAX_IMAGEN_BYTES) return { error: 'La imagen supera el tamaño máximo (8 MB).' };
  const ext = EXT_POR_TIPO[file.type];
  if (!ext || !TIPOS_IMAGEN_ACEPTADOS.includes(file.type)) {
    // Las fotos HEIC del iPhone no se ven en la web: mejor pedir otra que dejarla rota.
    return { error: 'Formato no soportado. Usá JPG, PNG o WebP.' };
  }

  // Misma carpeta y nombre que usa la app: `<perfil>/<fecha>-<azar>.<ext>`.
  const path = `${ctx.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const admin = createAdminClient();
  const { error: uploadErr } = await admin.storage
    .from(BUCKET_IMAGENES)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadErr) return { error: `Error subiendo imagen: ${uploadErr.message}` };

  const { data } = admin.storage.from(BUCKET_IMAGENES).getPublicUrl(path);
  return { url: data.publicUrl };
}
