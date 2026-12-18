import { desc, eq, inArray } from 'drizzle-orm';

import { db } from '@/lib/db';
import {
  marketplaceEmbarcaciones,
  marketplacePropiedades,
  marketplaceReportes,
  profiles,
} from '@/lib/db/schema';
import {
  estaVencida,
  etiquetaDeTipo,
  formatPrecio,
  type TipoPublicacion,
} from '@/lib/marketplace/publicacion';

/**
 * Publicaciones del marketplace que alguien denunció desde la app.
 *
 * Se agrupa por publicación y no por denuncia: la decisión del moderador es
 * sobre la publicación (la pauso o no), y tres personas denunciando la misma
 * estafa son un caso, no tres. Las denuncias quedan adentro, que es lo que
 * hay que leer para decidir.
 *
 * `marketplace_reportes.ref_id` no tiene FK (la publicación puede ser de dos
 * tablas distintas), así que el join va a mano. Una publicación borrada deja
 * su denuncia huérfana: se muestra igual, marcada, porque esconderla haría
 * que el contador nunca baje a cero sin explicación.
 *
 * La RLS de la tabla solo deja ver las filas propias; esto corre por Drizzle
 * (service role, fuera de RLS), como el resto del panel de super admin.
 */

export type DenunciaDePublicacion = {
  id: string;
  motivo: string;
  comentario: string | null;
  createdAt: string;
  reportanteNombre: string | null;
};

export type PublicacionReportada = {
  tipo: TipoPublicacion;
  refId: string;
  /** null cuando la publicación ya no existe (denuncia huérfana). */
  titulo: string | null;
  etiquetaTipo: string | null;
  precio: string | null;
  ubicacion: string | null;
  estado: string | null;
  vencida: boolean;
  imagenUrl: string | null;
  duenoNombre: string | null;
  denuncias: DenunciaDePublicacion[];
  /** La denuncia más reciente; ordena la lista. */
  ultimaDenuncia: string;
};

export async function listarPublicacionesReportadas(): Promise<PublicacionReportada[]> {
  const reportes = await db
    .select({
      id: marketplaceReportes.id,
      tipo: marketplaceReportes.tipo,
      refId: marketplaceReportes.refId,
      motivo: marketplaceReportes.motivo,
      comentario: marketplaceReportes.comentario,
      createdAt: marketplaceReportes.createdAt,
      reportanteNombre: profiles.nombre,
      reportanteApellido: profiles.apellido,
    })
    .from(marketplaceReportes)
    .leftJoin(profiles, eq(profiles.id, marketplaceReportes.userId))
    .orderBy(desc(marketplaceReportes.createdAt))
    .limit(500);

  if (reportes.length === 0) return [];

  // Join a mano: los ids de una tabla no sirven para la otra.
  const idsEmbarcacion = [
    ...new Set(reportes.filter((r) => r.tipo === 'embarcacion').map((r) => r.refId)),
  ];
  const idsPropiedad = [
    ...new Set(reportes.filter((r) => r.tipo === 'propiedad').map((r) => r.refId)),
  ];

  const [embarcaciones, propiedades] = await Promise.all([
    idsEmbarcacion.length
      ? db
          .select({
            id: marketplaceEmbarcaciones.id,
            titulo: marketplaceEmbarcaciones.titulo,
            estado: marketplaceEmbarcaciones.estado,
            venceEl: marketplaceEmbarcaciones.venceEl,
            imagenUrls: marketplaceEmbarcaciones.imagenUrls,
            ubicacion: marketplaceEmbarcaciones.ubicacion,
            precio: marketplaceEmbarcaciones.precio,
            moneda: marketplaceEmbarcaciones.moneda,
            precioConvenir: marketplaceEmbarcaciones.precioConvenir,
            periodoAlquiler: marketplaceEmbarcaciones.periodoAlquiler,
            categoria: marketplaceEmbarcaciones.categoria,
            subtipo: marketplaceEmbarcaciones.subtipo,
            tipoEmbarcacion: marketplaceEmbarcaciones.tipoEmbarcacion,
            duenoNombre: profiles.nombre,
            duenoApellido: profiles.apellido,
          })
          .from(marketplaceEmbarcaciones)
          .leftJoin(profiles, eq(profiles.id, marketplaceEmbarcaciones.ownerId))
          .where(inArray(marketplaceEmbarcaciones.id, idsEmbarcacion))
      : Promise.resolve([]),
    idsPropiedad.length
      ? db
          .select({
            id: marketplacePropiedades.id,
            titulo: marketplacePropiedades.titulo,
            estado: marketplacePropiedades.estado,
            venceEl: marketplacePropiedades.venceEl,
            imagenUrls: marketplacePropiedades.imagenUrls,
            ubicacion: marketplacePropiedades.ubicacion,
            precio: marketplacePropiedades.precio,
            moneda: marketplacePropiedades.moneda,
            precioConvenir: marketplacePropiedades.precioConvenir,
            periodoAlquiler: marketplacePropiedades.periodoAlquiler,
            categoria: marketplacePropiedades.categoria,
            subtipo: marketplacePropiedades.subtipo,
            tipoPropiedad: marketplacePropiedades.tipoPropiedad,
            duenoNombre: profiles.nombre,
            duenoApellido: profiles.apellido,
          })
          .from(marketplacePropiedades)
          .leftJoin(profiles, eq(profiles.id, marketplacePropiedades.ownerId))
          .where(inArray(marketplacePropiedades.id, idsPropiedad))
      : Promise.resolve([]),
  ]);

  const porId = new Map<string, (typeof embarcaciones)[number] | (typeof propiedades)[number]>();
  for (const e of embarcaciones) porId.set(`embarcacion:${e.id}`, e);
  for (const p of propiedades) porId.set(`propiedad:${p.id}`, p);

  const grupos = new Map<string, PublicacionReportada>();

  for (const r of reportes) {
    // El `tipo` lo escribe la app; si llegara un valor inesperado, la denuncia
    // se ignora en vez de romper la pantalla entera.
    if (r.tipo !== 'embarcacion' && r.tipo !== 'propiedad') continue;
    const clave = `${r.tipo}:${r.refId}`;

    const denuncia: DenunciaDePublicacion = {
      id: r.id,
      motivo: r.motivo,
      comentario: r.comentario,
      createdAt: r.createdAt.toISOString(),
      reportanteNombre:
        [r.reportanteNombre, r.reportanteApellido].filter(Boolean).join(' ') || null,
    };

    const yaEsta = grupos.get(clave);
    if (yaEsta) {
      yaEsta.denuncias.push(denuncia);
      continue;
    }

    const pub = porId.get(clave);
    grupos.set(clave, {
      tipo: r.tipo,
      refId: r.refId,
      titulo: pub?.titulo ?? null,
      etiquetaTipo: pub ? etiquetaDeTipo(r.tipo, pub) : null,
      precio: pub
        ? formatPrecio({
            precio: pub.precio,
            moneda: pub.moneda,
            precioConvenir: pub.precioConvenir,
            periodoAlquiler: pub.periodoAlquiler,
          })
        : null,
      ubicacion: pub?.ubicacion ?? null,
      estado: pub?.estado ?? null,
      vencida: pub ? estaVencida(pub.venceEl) : false,
      imagenUrl: pub?.imagenUrls?.[0] ?? null,
      duenoNombre: pub
        ? [pub.duenoNombre, pub.duenoApellido].filter(Boolean).join(' ') || null
        : null,
      denuncias: [denuncia],
      // Los reportes vienen ordenados por fecha desc, así que la primera que
      // crea el grupo es también la más reciente.
      ultimaDenuncia: r.createdAt.toISOString(),
    });
  }

  return [...grupos.values()].sort((a, b) => b.ultimaDenuncia.localeCompare(a.ultimaDenuncia));
}
