import { notFound, redirect } from 'next/navigation';
import { and, eq } from 'drizzle-orm';

import { contextoAdmin, esError } from '@/lib/auth/contexto-admin';
import { getActiveMarina } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { marketplaceEmbarcaciones, marketplacePropiedades } from '@/lib/db/schema';
import {
  normalizarMaterialFibra,
  subtipoEfectivoEmbarcacion,
  subtipoEfectivoPropiedad,
} from '@/lib/marketplace/config-publicacion';
import { miAstillero } from '@/lib/marketplace/mi-astillero';
import { esTipoPublicacion } from '@/lib/marketplace/publicacion';
import {
  FORM_VACIO,
  ZONAS,
  bloquesDe,
  filaConColumnas,
  formatPrecioInput,
  hidratarCampos,
  type Condicion,
  type Moneda,
  type PeriodoAlquiler,
  type PublicacionForm,
  type TipoOperacion,
} from '@/lib/marketplace/publicar';

import { PublicacionFormulario } from '../../publicacion-formulario';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "4500000.00" (numeric de Postgres) → "4.500.000", como se escribe en el formulario.
function precioATexto(precio: string): string {
  const n = Number(precio);
  if (!Number.isFinite(n) || n <= 0) return '';
  return formatPrecioInput(String(n).replace('.', ','));
}

export default async function PublicacionPage({
  params,
}: {
  params: Promise<{ tipo: string; id: string }>;
}) {
  const { tipo, id } = await params;
  if (!esTipoPublicacion(tipo)) notFound();

  const ctx = await contextoAdmin();
  if (esError(ctx)) redirect('/dashboard');

  const astillero = await miAstillero(ctx.userId);

  // Alta: se precarga el contacto desde el perfil (editable), como hace la app.
  if (id === 'nueva') {
    const sesion = await getActiveMarina();
    const inicial: PublicacionForm = {
      ...FORM_VACIO,
      whatsapp: sesion?.profile.telefono ?? '',
      email: sesion?.profile.email ?? '',
    };
    return <PublicacionFormulario tipo={tipo} id={null} inicial={inicial} astillero={astillero} />;
  }

  if (!UUID.test(id)) notFound();

  const fila =
    tipo === 'embarcacion'
      ? (
          await db
            .select()
            .from(marketplaceEmbarcaciones)
            .where(
              and(
                eq(marketplaceEmbarcaciones.id, id),
                eq(marketplaceEmbarcaciones.ownerId, ctx.userId),
              ),
            )
        )[0]
      : (
          await db
            .select()
            .from(marketplacePropiedades)
            .where(
              and(
                eq(marketplacePropiedades.id, id),
                eq(marketplacePropiedades.ownerId, ctx.userId),
              ),
            )
        )[0];
  if (!fila) notFound();

  const subtipo =
    tipo === 'embarcacion'
      ? subtipoEfectivoEmbarcacion({
          subtipo: fila.subtipo,
          tipo_embarcacion: (fila as typeof marketplaceEmbarcaciones.$inferSelect).tipoEmbarcacion,
        })
      : subtipoEfectivoPropiedad({
          subtipo: fila.subtipo,
          tipo_propiedad: (fila as typeof marketplacePropiedades.$inferSelect).tipoPropiedad,
        });
  // Publicación vieja sin tipo nuevo: solo se edita desde la app.
  if (!subtipo) redirect('/nautishop');

  const zonas = ZONAS[tipo];
  const zonaGuardada = fila.zona ?? '';
  const enLista = zonas.includes(zonaGuardada);
  const emb =
    tipo === 'embarcacion' ? (fila as typeof marketplaceEmbarcaciones.$inferSelect) : null;
  const prop = tipo === 'propiedad' ? (fila as typeof marketplacePropiedades.$inferSelect) : null;

  const base: PublicacionForm = {
    ...FORM_VACIO,
    subtipo,
    tipoOperacion: fila.tipoOperacion as TipoOperacion,
    titulo: fila.titulo,
    descripcion: fila.descripcion ?? '',
    whatsapp: fila.whatsapp ?? '',
    telefono: fila.telefono ?? '',
    email: fila.email ?? '',
    imagenUrls: fila.imagenUrls ?? [],
    videoUrl: fila.videoUrl ?? '',
    precio: fila.precioConvenir ? '' : precioATexto(fila.precio),
    moneda: (fila.moneda === 'USD' ? 'USD' : 'ARS') as Moneda,
    precioConvenir: fila.precioConvenir,
    permuta: fila.permuta,
    condicion: (emb?.condicion === 'nueva' || emb?.condicion === 'usada'
      ? emb.condicion
      : '') as Condicion,
    financiacion: prop?.financiacion ?? false,
    expensas: prop?.expensas ? String(Math.trunc(Number(prop.expensas))) : '',
    periodoAlquiler: (fila.periodoAlquiler ?? 'mes') as PeriodoAlquiler,
    zona: zonaGuardada ? (enLista ? zonaGuardada : 'Otra') : '',
    zonaOtra: zonaGuardada && !enLista ? zonaGuardada : '',
    ubicacion: fila.ubicacion ?? '',
    pap: (fila.papeles ?? {}) as Record<string, unknown>,
    seleccion: (emb ? emb.equipamiento : prop?.amenities) ?? [],
    vendedor: emb?.vendedorTipo === 'broker' ? 'broker' : 'dueno',
    destacar: emb?.destacadaPerfil ?? false,
  };

  // Los campos de los bloques se rearman desde el jsonb `detalles` + las columnas históricas.
  // `normalizarMaterialFibra`: las filas anteriores al 28-dic guardaron "Fibra" a secas y la
  // opción ahora se llama "Fibra (PRFV)" — sin esto el chip aparecería sin elegir.
  const din = normalizarMaterialFibra(
    hidratarCampos(
      bloquesDe(tipo, base, astillero !== null),
      filaConColumnas(tipo, fila as unknown as Record<string, unknown>),
      (fila.detalles ?? {}) as Record<string, unknown>,
    ),
  );

  return (
    <PublicacionFormulario tipo={tipo} id={id} inicial={{ ...base, din }} astillero={astillero} />
  );
}
