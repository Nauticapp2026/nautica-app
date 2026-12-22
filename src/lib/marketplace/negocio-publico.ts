import { and, desc, eq, gt } from 'drizzle-orm';

import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplaceServicios } from '@/lib/db/schema';
import {
  OPERACION_LABELS,
  carpetaDeEmbarcacion,
  etiquetaCategoriaServicio,
  etiquetaDeTipo,
  formatPrecio,
  fotosMostrables,
  type CarpetaAstillero,
} from '@/lib/marketplace/publicacion';

/**
 * El perfil de un negocio del directorio tal como lo ve cualquiera que abra el
 * link compartido (`/negocio/<id>`).
 *
 * Solo se sirve un negocio **aprobado**: uno que el super admin todavía no
 * aprobó (o que dio de baja) responde 404, igual que en la app, donde un
 * servicio no aprobado solo lo ve su dueño.
 *
 * Qué NO se expone a propósito: el mail del negocio y la identidad de quien lo
 * cargó. El contacto es el WhatsApp/teléfono que el negocio cargó para eso.
 */

export type EmbarcacionDeAstillero = {
  id: string;
  titulo: string;
  precio: string;
  operacion: string;
  etiquetaTipo: string;
  imagen: string | null;
  condicion: 'nueva' | 'usada' | null;
  carpeta: CarpetaAstillero;
  destacada: boolean;
};

export type NegocioPublico = {
  id: string;
  nombre: string;
  proveedorEmpresa: string;
  categoria: string;
  esAstillero: boolean;
  descripcion: string | null;
  horarios: string | null;
  /** Dirección exacta o zona, tal como la escribió el negocio. */
  ubicacion: string | null;
  telefono: string;
  imagenes: string[];
  /** Solo astilleros: las del carrusel "destacadas del perfil". */
  destacadas: EmbarcacionDeAstillero[];
  /** Solo astilleros: todas las activas y no vencidas (incluye las destacadas). */
  embarcaciones: EmbarcacionDeAstillero[];
};

const MAX_EMBARCACIONES = 200;

export async function getNegocioPublico(id: string): Promise<NegocioPublico | null> {
  const [s] = await db
    .select()
    .from(marketplaceServicios)
    .where(and(eq(marketplaceServicios.id, id), eq(marketplaceServicios.aprobado, true)))
    .limit(1);
  if (!s) return null;

  const esAstillero = s.categoria === 'astilleros';
  let embarcaciones: EmbarcacionDeAstillero[] = [];

  if (esAstillero) {
    // Las del dueño del astillero: activas y con el plazo vigente. No se filtra
    // por `en_nautishop`: el perfil las muestra todas, estén o no en el listado.
    const filas = await db
      .select()
      .from(marketplaceEmbarcaciones)
      .where(
        and(
          eq(marketplaceEmbarcaciones.ownerId, s.comercianteId),
          eq(marketplaceEmbarcaciones.estado, 'activa'),
          gt(marketplaceEmbarcaciones.venceEl, new Date()),
        ),
      )
      .orderBy(desc(marketplaceEmbarcaciones.createdAt))
      .limit(MAX_EMBARCACIONES);

    embarcaciones = filas.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      precio: formatPrecio(e),
      operacion: OPERACION_LABELS[e.tipoOperacion] ?? e.tipoOperacion,
      etiquetaTipo: etiquetaDeTipo('embarcacion', e),
      imagen: fotosMostrables(e.imagenUrls)[0] ?? null,
      condicion: e.condicion === 'nueva' || e.condicion === 'usada' ? e.condicion : null,
      carpeta: carpetaDeEmbarcacion(e.subtipo),
      destacada: e.destacadaPerfil,
    }));
  }

  return {
    id: s.id,
    nombre: s.nombreServicio,
    proveedorEmpresa: s.proveedorEmpresa,
    categoria: etiquetaCategoriaServicio(s.categoria),
    esAstillero,
    descripcion: s.descripcion?.trim() || null,
    horarios: s.horarios?.trim() || null,
    ubicacion: s.zona?.trim() || null,
    telefono: s.telefono,
    imagenes: fotosMostrables(s.imagenUrls),
    destacadas: embarcaciones.filter((e) => e.destacada),
    embarcaciones,
  };
}
