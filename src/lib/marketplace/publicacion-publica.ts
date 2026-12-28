import { and, asc, eq } from 'drizzle-orm';

import { db } from '@/lib/db';
import {
  marketplaceEmbarcaciones,
  marketplacePropiedades,
  marketplaceServicios,
} from '@/lib/db/schema';
import { rangoPotenciaLabel } from '@/lib/marketplace/config-publicacion';
import {
  OPERACION_LABELS,
  esEmbarcacionNueva,
  estaVencida,
  etiquetaDeTipo,
  etiquetaVendedor,
  formatPrecio,
  fotosMostrables,
  type TipoPublicacion,
} from '@/lib/marketplace/publicacion';

/**
 * La publicación tal como la ve cualquiera que abra el link compartido desde
 * la app.
 *
 * Solo se sirve una publicación **activa y no vencida**: si el moderador la
 * pausa o si se le vence el plazo, el link compartido deja de funcionar. Ese
 * es justamente el punto de poder pausarla.
 */

export type FichaDato = { label: string; value: string };

export type PublicacionPublica = {
  tipo: TipoPublicacion;
  id: string;
  titulo: string;
  descripcion: string | null;
  etiquetaTipo: string;
  operacion: string;
  precio: string;
  ubicacion: string | null;
  imagenes: string[];
  videoUrl: string | null;
  contacto: { whatsapp: string | null; telefono: string | null; email: string | null };
  fichas: FichaDato[];
  /** 'Astillero' / 'Broker'; null si es dueño directo (no se muestra nada). */
  vendedor: string | null;
  /** Embarcación Nueva en venta: garantía y plazo de entrega. */
  garantiaEntrega: FichaDato[] | null;
  /** Perfil público del astillero que vende, si lo tiene aprobado. */
  astillero: { id: string; nombre: string } | null;
};

/** `12.50` → `12,5` (y `12.00` → `12`), que es como se escribe acá. */
function numero(v: string | null, sufijo = ''): string | null {
  if (v === null) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(n)}${sufijo}`;
}

function entero(v: number | null, sufijo = ''): string | null {
  return v === null ? null : `${v}${sufijo}`;
}

function lista(v: string[] | null): string | null {
  return v && v.length > 0 ? v.join(', ') : null;
}

function siNo(v: boolean | null): string | null {
  return v === null ? null : v ? 'Sí' : 'No';
}

/**
 * Las fichas libres (`detalles`, mig mobile 0046) las define la app y cambian
 * según la categoría. Acá no se conoce el label de cada clave, así que se
 * muestra la clave humanizada: `agua_potable` → `Agua potable`. Es feo si la
 * app inventa una clave rara, pero nunca esconde un dato.
 */
function desdeDetalles(detalles: unknown, omitir: string[] = []): FichaDato[] {
  if (!detalles || typeof detalles !== 'object' || Array.isArray(detalles)) return [];
  const out: FichaDato[] = [];
  for (const [clave, valor] of Object.entries(detalles as Record<string, unknown>)) {
    if (omitir.includes(clave)) continue;
    if (valor === null || valor === undefined || valor === '' || valor === false) continue;
    const texto = Array.isArray(valor)
      ? valor.join(', ')
      : typeof valor === 'boolean'
        ? 'Sí'
        : String(valor);
    if (!texto.trim()) continue;
    const label = clave.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
    out.push({ label, value: texto });
  }
  return out;
}

/** Valor de texto de una clave del jsonb `papeles`; null si falta o está vacío. */
function textoDe(obj: unknown, clave: string): string | null {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const v = (obj as Record<string, unknown>)[clave];
  if (typeof v !== 'string') return null;
  return v.trim() || null;
}

/**
 * El astillero que está detrás de una publicación, para el botón "Ver astillero".
 * Solo si es de astillero y su perfil está aprobado (si no, /negocio daría 404).
 * Si cargó más de uno manda el primero, el mismo criterio que usa la app.
 */
async function astilleroDe(
  vendedorTipo: string,
  ownerId: string,
): Promise<{ id: string; nombre: string } | null> {
  if (vendedorTipo !== 'astillero') return null;
  const [s] = await db
    .select({ id: marketplaceServicios.id, nombre: marketplaceServicios.nombreServicio })
    .from(marketplaceServicios)
    .where(
      and(
        eq(marketplaceServicios.comercianteId, ownerId),
        eq(marketplaceServicios.categoria, 'astilleros'),
        eq(marketplaceServicios.aprobado, true),
      ),
    )
    .orderBy(asc(marketplaceServicios.createdAt))
    .limit(1);
  return s ?? null;
}

function limpiar(pares: Array<[string, string | null]>): FichaDato[] {
  return pares
    .filter((p): p is [string, string] => p[1] !== null && p[1] !== '')
    .map(([label, value]) => ({ label, value }));
}

export async function getPublicacionPublica(
  tipo: TipoPublicacion,
  id: string,
): Promise<PublicacionPublica | null> {
  if (tipo === 'embarcacion') {
    const [row] = await db
      .select()
      .from(marketplaceEmbarcaciones)
      .where(eq(marketplaceEmbarcaciones.id, id))
      .limit(1);

    if (!row || row.estado !== 'activa' || estaVencida(row.venceEl)) return null;

    return {
      tipo,
      id: row.id,
      titulo: row.titulo,
      descripcion: row.descripcion,
      etiquetaTipo: etiquetaDeTipo(tipo, row),
      operacion: OPERACION_LABELS[row.tipoOperacion] ?? row.tipoOperacion,
      precio: formatPrecio(row),
      ubicacion: [row.ubicacion, row.zona].filter(Boolean).join(' · ') || null,
      imagenes: fotosMostrables(row.imagenUrls),
      videoUrl: row.videoUrl,
      contacto: { whatsapp: row.whatsapp, telefono: row.telefono, email: row.email },
      fichas: [
        ...limpiar([
          ['Marca', row.marca],
          ['Año', entero(row.ano)],
          ['Condición', row.condicion],
          ['Eslora', numero(row.esloraM, ' m')],
          ['Manga', numero(row.mangaM, ' m')],
          ['Puntal', numero(row.puntalM, ' m')],
          ['Motores', entero(row.motores)],
          // El astillero carga la potencia en rango (`detalles`), no en la columna:
          // "40–115 HP" en vez de dos filas sueltas de mínima y máxima.
          [
            'Potencia',
            entero(row.potenciaHp, ' HP') ??
              rangoPotenciaLabel(row.detalles as Record<string, unknown> | null),
          ],
          ['Horas de uso', entero(row.hsUso)],
          ['Combustible', row.combustible],
          ['Capacidad', entero(row.personas, ' personas')],
          ['Agua potable', siNo(row.aguaPotable)],
          ['VHF', siNo(row.vhf)],
          ['Acepta permuta', row.permuta ? 'Sí' : null],
          ['Equipamiento', lista(row.equipamiento)],
        ]),
        ...desdeDetalles(row.detalles, ['potencia_min_hp', 'potencia_max_hp']),
      ],
      vendedor: etiquetaVendedor(row.vendedorTipo),
      garantiaEntrega: esEmbarcacionNueva(row)
        ? limpiar([
            ['Garantía', textoDe(row.papeles, 'garantia')],
            ['Plazo de entrega', textoDe(row.papeles, 'plazo_entrega')],
          ])
        : null,
      astillero: await astilleroDe(row.vendedorTipo, row.ownerId),
    };
  }

  const [row] = await db
    .select()
    .from(marketplacePropiedades)
    .where(eq(marketplacePropiedades.id, id))
    .limit(1);

  if (!row || row.estado !== 'activa' || estaVencida(row.venceEl)) return null;

  return {
    tipo,
    id: row.id,
    titulo: row.titulo,
    descripcion: row.descripcion,
    etiquetaTipo: etiquetaDeTipo(tipo, row),
    operacion: OPERACION_LABELS[row.tipoOperacion] ?? row.tipoOperacion,
    precio: formatPrecio(row),
    ubicacion: [row.ubicacion, row.zona].filter(Boolean).join(' · ') || null,
    imagenes: fotosMostrables(row.imagenUrls),
    videoUrl: row.videoUrl,
    contacto: { whatsapp: row.whatsapp, telefono: row.telefono, email: row.email },
    fichas: [
      ...limpiar([
        ['Ambientes', entero(row.ambientes)],
        ['Dormitorios', entero(row.dormitorios)],
        ['Baños', entero(row.banos)],
        ['Superficie total', numero(row.superficieTotal, ' m²')],
        ['Superficie cubierta', numero(row.superficieCubierta, ' m²')],
        ['Año de construcción', entero(row.anoConstruccion)],
        ['Expensas', numero(row.expensas)],
        ['Acepta permuta', row.permuta ? 'Sí' : null],
        ['Financiación', row.financiacion ? 'Sí' : null],
        ['Amenities', lista(row.amenities)],
      ]),
      ...desdeDetalles(row.detalles),
    ],
    vendedor: null,
    garantiaEntrega: null,
    astillero: null,
  };
}
