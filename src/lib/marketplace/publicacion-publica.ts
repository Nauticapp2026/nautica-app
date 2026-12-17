import { eq } from 'drizzle-orm';

import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplacePropiedades } from '@/lib/db/schema';
import {
  OPERACION_LABELS,
  estaVencida,
  etiquetaDeTipo,
  formatPrecio,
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
function desdeDetalles(detalles: unknown): FichaDato[] {
  if (!detalles || typeof detalles !== 'object' || Array.isArray(detalles)) return [];
  const out: FichaDato[] = [];
  for (const [clave, valor] of Object.entries(detalles as Record<string, unknown>)) {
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
      imagenes: row.imagenUrls ?? [],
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
          ['Potencia', entero(row.potenciaHp, ' HP')],
          ['Horas de uso', entero(row.hsUso)],
          ['Combustible', row.combustible],
          ['Capacidad', entero(row.personas, ' personas')],
          ['Agua potable', siNo(row.aguaPotable)],
          ['VHF', siNo(row.vhf)],
          ['Acepta permuta', row.permuta ? 'Sí' : null],
          ['Equipamiento', lista(row.equipamiento)],
        ]),
        ...desdeDetalles(row.detalles),
      ],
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
    imagenes: row.imagenUrls ?? [],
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
  };
}
