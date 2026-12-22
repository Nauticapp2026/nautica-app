import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';

import { contextoAdmin, esError } from '@/lib/auth/contexto-admin';
import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplacePropiedades } from '@/lib/db/schema';
import {
  CATEGORIAS_EMBARCACION,
  CATEGORIAS_PROPIEDAD,
  getSubtipoLabel,
  subtipoEfectivoEmbarcacion,
  subtipoEfectivoPropiedad,
} from '@/lib/marketplace/config-publicacion';
import { miAstillero } from '@/lib/marketplace/mi-astillero';
import {
  OPERACION_LABELS,
  estaVencida,
  etiquetaDeTipo,
  formatPrecio,
  type TipoPublicacion,
} from '@/lib/marketplace/publicacion';

import { NautishopClient, type FilaPublicacion } from './nautishop-client';

export const dynamic = 'force-dynamic';

// Publicar en NautiShop desde el panel (punto 17 del cliente): embarcaciones, motores, trailers
// y propiedades, con las reglas de la app móvil. Solo se ven y se editan las publicaciones del
// propio usuario (owner_id): igual que "Mis publicaciones" de la app.
export default async function NautishopPage() {
  const ctx = await contextoAdmin();
  if (esError(ctx)) redirect('/dashboard');

  const [embarcaciones, propiedades, astillero] = await Promise.all([
    db
      .select()
      .from(marketplaceEmbarcaciones)
      .where(eq(marketplaceEmbarcaciones.ownerId, ctx.userId))
      .orderBy(desc(marketplaceEmbarcaciones.createdAt)),
    db
      .select()
      .from(marketplacePropiedades)
      .where(eq(marketplacePropiedades.ownerId, ctx.userId))
      .orderBy(desc(marketplacePropiedades.createdAt)),
    miAstillero(ctx.userId),
  ]);

  const fila = (
    tipo: TipoPublicacion,
    r: (typeof embarcaciones)[number] | (typeof propiedades)[number],
    subtipo: string | null,
  ): FilaPublicacion => ({
    tipo,
    id: r.id,
    titulo: r.titulo,
    tipoLabel:
      getSubtipoLabel(
        tipo === 'embarcacion' ? CATEGORIAS_EMBARCACION : CATEGORIAS_PROPIEDAD,
        subtipo,
      ) ?? etiquetaDeTipo(tipo, r),
    operacion: r.tipoOperacion,
    operacionLabel: OPERACION_LABELS[r.tipoOperacion] ?? r.tipoOperacion,
    precioTexto: formatPrecio({
      precio: r.precio,
      moneda: r.moneda,
      precioConvenir: r.precioConvenir,
      periodoAlquiler: r.periodoAlquiler,
    }),
    zona: r.zona ?? '',
    estado: r.estado,
    venceEl: r.venceEl.toISOString(),
    vencida: estaVencida(r.venceEl),
    imagen: r.imagenUrls?.[0] ?? null,
    // Las publicaciones viejas sin tipo nuevo solo se editan desde la app.
    editable: subtipo !== null,
  });

  const filas: FilaPublicacion[] = [
    ...embarcaciones.map((e) =>
      fila(
        'embarcacion',
        e,
        subtipoEfectivoEmbarcacion({ subtipo: e.subtipo, tipo_embarcacion: e.tipoEmbarcacion }),
      ),
    ),
    ...propiedades.map((p) =>
      fila(
        'propiedad',
        p,
        subtipoEfectivoPropiedad({ subtipo: p.subtipo, tipo_propiedad: p.tipoPropiedad }),
      ),
    ),
  ];

  return <NautishopClient filas={filas} astillero={astillero} />;
}
