'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';

import { TIENDA_ROLES } from '@/config/roles';
import { db } from '@/lib/db';
import { gastroOrdenes, gastroProductos, gastroRestaurantes } from '@/lib/db/schema';
import { getActiveMarina } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushOrdenEstado } from '@/lib/push-notifications';

// Tienda del club: el restaurante del club en gastro_restaurantes (dueño
// guarderia_id, mig mobile 0039). Los socios la ven desde Mi club en la app;
// el club la gestiona acá (datos, productos y bandeja de pedidos). Nace
// aprobada y activa: no pasa por el super admin.

const CATEGORIAS_TIENDA = ['restaurant', 'parrilla', 'parador'] as const;
type CategoriaTienda = (typeof CATEGORIAS_TIENDA)[number];

const CATEGORIAS_PRODUCTO = ['promos', 'entradas', 'principales', 'bebidas'] as const;
type CategoriaProducto = (typeof CATEGORIAS_PRODUCTO)[number];

const BUCKET_IMAGENES = 'marketplace-imagenes';
const MAX_IMAGEN_BYTES = 8 * 1024 * 1024; // 8 MB
const TIPOS_IMAGEN_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp'];

type Ctx = NonNullable<Awaited<ReturnType<typeof getActiveMarina>>>;

// Quién gestiona la tienda: los admins y el operador de tienda (TIENDA_ROLES).
function puedeGestionarTienda(ctx: Ctx): boolean {
  return ctx.profile.isSuperAdmin || TIENDA_ROLES.includes(ctx.activeMembership.rol);
}

async function requireClubAdmin(): Promise<{ ctx?: Ctx; guarderiaId?: string; error?: string }> {
  const ctx = await getActiveMarina();
  if (!ctx) return { error: 'No autenticado' };
  if (!puedeGestionarTienda(ctx)) {
    return { error: 'Solo administradores y operadores de tienda pueden gestionar la tienda.' };
  }
  return { ctx, guarderiaId: ctx.activeMembership.guarderiaId };
}

async function tiendaDelClub(guarderiaId: string) {
  const [tienda] = await db
    .select({ id: gastroRestaurantes.id })
    .from(gastroRestaurantes)
    .where(eq(gastroRestaurantes.guarderiaId, guarderiaId))
    .limit(1);
  return tienda ?? null;
}

// ── Tienda (datos) ──────────────────────────────────────────────────────────

export type TiendaInput = {
  nombre: string;
  descripcion: string;
  categoria: CategoriaTienda;
  whatsapp: string;
  telefono: string;
  direccion: string;
  horarios: string;
  imagenUrls: string[];
  cartaUrls: string[];
};

function validarTienda(input: TiendaInput): string | null {
  if (!input.nombre.trim()) return 'El nombre es obligatorio.';
  if (!input.whatsapp.trim()) return 'El WhatsApp es obligatorio: ahí llegan los pedidos.';
  if (!CATEGORIAS_TIENDA.includes(input.categoria)) return 'Tipo de tienda inválido.';
  return null;
}

export async function upsertTiendaAction(input: TiendaInput): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const invalid = validarTienda(input);
  if (invalid) return { error: invalid };

  const values = {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim() || null,
    categoria: input.categoria,
    whatsapp: input.whatsapp.trim(),
    telefono: input.telefono.trim() || null,
    direccion: input.direccion.trim() || null,
    horarios: input.horarios.trim() || null,
    imagenUrls: input.imagenUrls,
    cartaUrls: input.cartaUrls,
  };

  const existente = await tiendaDelClub(guarderiaId);
  if (existente) {
    await db.update(gastroRestaurantes).set(values).where(eq(gastroRestaurantes.id, existente.id));
  } else {
    await db.insert(gastroRestaurantes).values({
      ...values,
      guarderiaId,
      // La tienda del club no pasa por la aprobación del super admin.
      aprobado: true,
      activo: true,
    });
  }

  revalidatePath('/tienda');
  return {};
}

export async function setTiendaActivaAction(activa: boolean): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'El club todavía no tiene tienda.' };

  await db
    .update(gastroRestaurantes)
    .set({ activo: activa })
    .where(eq(gastroRestaurantes.id, tienda.id));

  revalidatePath('/tienda');
  return {};
}

// "Cocina cerrada" (mig mobile 0041): la carta se sigue viendo en la app pero
// nadie puede pedir hasta reanudar.
export async function setTiendaPausadaAction(pausada: boolean): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'El club todavía no tiene tienda.' };

  await db
    .update(gastroRestaurantes)
    .set({ pedidosPausados: pausada })
    .where(eq(gastroRestaurantes.id, tienda.id));

  revalidatePath('/tienda');
  return {};
}

// ── Productos ───────────────────────────────────────────────────────────────

export type ProductoInput = {
  nombre: string;
  descripcion: string;
  categoria: CategoriaProducto;
  precio: string;
  imagenUrl: string | null;
  ofertaDelDia: boolean;
  activo: boolean;
};

function validarProducto(input: ProductoInput): { error?: string; precio?: string } {
  if (!input.nombre.trim()) return { error: 'El nombre del producto es obligatorio.' };
  if (!CATEGORIAS_PRODUCTO.includes(input.categoria)) return { error: 'Sección inválida.' };
  const limpio = input.precio.replace(/\./g, '').replace(',', '.').trim();
  const numero = Number(limpio);
  if (!limpio || !Number.isFinite(numero) || numero < 0) {
    return { error: 'El precio no es válido.' };
  }
  return { precio: numero.toFixed(2) };
}

export async function createProductoAction(input: ProductoInput): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'Primero cargá los datos de la tienda.' };

  const { error: invalid, precio } = validarProducto(input);
  if (invalid || !precio) return { error: invalid };

  await db.insert(gastroProductos).values({
    restauranteId: tienda.id,
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim() || null,
    categoria: input.categoria,
    precio,
    imagenUrl: input.imagenUrl,
    ofertaDelDia: input.ofertaDelDia,
    activo: input.activo,
  });

  revalidatePath('/tienda');
  return {};
}

export async function updateProductoAction(
  id: string,
  input: ProductoInput,
): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'El club todavía no tiene tienda.' };

  const { error: invalid, precio } = validarProducto(input);
  if (invalid || !precio) return { error: invalid };

  const [actualizado] = await db
    .update(gastroProductos)
    .set({
      nombre: input.nombre.trim(),
      descripcion: input.descripcion.trim() || null,
      categoria: input.categoria,
      precio,
      imagenUrl: input.imagenUrl,
      ofertaDelDia: input.ofertaDelDia,
      activo: input.activo,
    })
    .where(and(eq(gastroProductos.id, id), eq(gastroProductos.restauranteId, tienda.id)))
    .returning({ id: gastroProductos.id });

  if (!actualizado) return { error: 'Producto no encontrado.' };

  revalidatePath('/tienda');
  return {};
}

export async function deleteProductoAction(id: string): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'El club todavía no tiene tienda.' };

  const [borrado] = await db
    .delete(gastroProductos)
    .where(and(eq(gastroProductos.id, id), eq(gastroProductos.restauranteId, tienda.id)))
    .returning({ id: gastroProductos.id });

  if (!borrado) return { error: 'Producto no encontrado.' };

  revalidatePath('/tienda');
  return {};
}

// ── Pedidos ─────────────────────────────────────────────────────────────────

export async function setOrdenEstadoAction(
  id: string,
  estado: 'atendida' | 'cancelada',
): Promise<{ error?: string }> {
  const { guarderiaId, error } = await requireClubAdmin();
  if (error || !guarderiaId) return { error };

  const tienda = await tiendaDelClub(guarderiaId);
  if (!tienda) return { error: 'El club todavía no tiene tienda.' };

  if (estado !== 'atendida' && estado !== 'cancelada') return { error: 'Estado inválido.' };

  const [actualizada] = await db
    .update(gastroOrdenes)
    .set({ estado })
    .where(and(eq(gastroOrdenes.id, id), eq(gastroOrdenes.restauranteId, tienda.id)))
    .returning({ id: gastroOrdenes.id });

  if (!actualizada) return { error: 'Pedido no encontrado.' };

  // Push al cliente (best-effort; la campanita la escribió el trigger de la
  // mig mobile 0041). sendPushOrdenEstado ya atrapa sus propios errores.
  await sendPushOrdenEstado(id);

  revalidatePath('/tienda');
  return {};
}

// ── Imágenes ────────────────────────────────────────────────────────────────

export async function uploadTiendaImagenAction(
  formData: FormData,
): Promise<{ error?: string; url?: string }> {
  const { ctx, guarderiaId, error } = await requireClubAdmin();
  if (error || !ctx || !guarderiaId) return { error };

  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'Archivo inválido.' };
  if (file.size === 0) return { error: 'El archivo está vacío.' };
  if (file.size > MAX_IMAGEN_BYTES) return { error: 'La imagen supera el tamaño máximo (8 MB).' };
  if (!file.type || !TIPOS_IMAGEN_ACEPTADOS.includes(file.type)) {
    return { error: 'Formato no soportado. Usá JPG, PNG o WebP.' };
  }

  const admin = createAdminClient();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `tienda/${guarderiaId}/${Date.now()}-${safeName}`;

  const { error: uploadErr } = await admin.storage
    .from(BUCKET_IMAGENES)
    .upload(path, file, { contentType: file.type || 'application/octet-stream' });
  if (uploadErr) return { error: `Error subiendo imagen: ${uploadErr.message}` };

  const { data: urlData } = admin.storage.from(BUCKET_IMAGENES).getPublicUrl(path);
  return { url: urlData.publicUrl };
}
