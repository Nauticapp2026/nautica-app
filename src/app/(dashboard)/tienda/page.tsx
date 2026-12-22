import { desc, eq, inArray } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { TIENDA_ROLES } from '@/config/roles';
import { getActiveMarina } from '@/lib/auth/session';
import { db } from '@/lib/db';
import {
  gastroOrdenes,
  gastroOrdenItems,
  gastroProductos,
  gastroRestaurantes,
} from '@/lib/db/schema';
import { TIENDA_TAB_IDS, tabDesdeUrl } from '@/lib/tab-url';

import {
  TiendaClient,
  type TiendaData,
  type TiendaOrden,
  type TiendaProducto,
} from './tienda-client';

export const dynamic = 'force-dynamic';

// Tienda del club: su restaurante en gastro_restaurantes (dueño guarderia_id,
// mig mobile 0039). Los socios la ven desde Mi club en la app móvil; acá el
// club carga los datos, la carta de productos y atiende los pedidos.
export default async function TiendaPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const ctx = await getActiveMarina();
  if (!ctx) return null;

  // Admin general, administrativo y operador de tienda (que solo ve esta sección).
  const puedeVerTienda =
    ctx.profile.isSuperAdmin || TIENDA_ROLES.includes(ctx.activeMembership.rol);
  if (!puedeVerTienda) redirect('/dashboard');

  const guarderiaId = ctx.activeMembership.guarderiaId;

  const [tiendaRow] = await db
    .select({
      id: gastroRestaurantes.id,
      nombre: gastroRestaurantes.nombre,
      descripcion: gastroRestaurantes.descripcion,
      categoria: gastroRestaurantes.categoria,
      whatsapp: gastroRestaurantes.whatsapp,
      telefono: gastroRestaurantes.telefono,
      direccion: gastroRestaurantes.direccion,
      horarios: gastroRestaurantes.horarios,
      imagenUrls: gastroRestaurantes.imagenUrls,
      cartaUrls: gastroRestaurantes.cartaUrls,
      activo: gastroRestaurantes.activo,
      pedidosPausados: gastroRestaurantes.pedidosPausados,
    })
    .from(gastroRestaurantes)
    .where(eq(gastroRestaurantes.guarderiaId, guarderiaId))
    .limit(1);

  let productos: TiendaProducto[] = [];
  let ordenes: TiendaOrden[] = [];

  if (tiendaRow) {
    const [productoRows, ordenRows] = await Promise.all([
      db
        .select({
          id: gastroProductos.id,
          nombre: gastroProductos.nombre,
          descripcion: gastroProductos.descripcion,
          categoria: gastroProductos.categoria,
          precio: gastroProductos.precio,
          imagenUrl: gastroProductos.imagenUrl,
          ofertaDelDia: gastroProductos.ofertaDelDia,
          activo: gastroProductos.activo,
        })
        .from(gastroProductos)
        .where(eq(gastroProductos.restauranteId, tiendaRow.id))
        .orderBy(desc(gastroProductos.createdAt)),

      db
        .select({
          id: gastroOrdenes.id,
          nombreCliente: gastroOrdenes.nombreCliente,
          telefonoCliente: gastroOrdenes.telefonoCliente,
          notas: gastroOrdenes.notas,
          retiro: gastroOrdenes.retiro,
          total: gastroOrdenes.total,
          estado: gastroOrdenes.estado,
          createdAt: gastroOrdenes.createdAt,
        })
        .from(gastroOrdenes)
        .where(eq(gastroOrdenes.restauranteId, tiendaRow.id))
        .orderBy(desc(gastroOrdenes.createdAt))
        .limit(300),
    ]);

    const ordenIds = ordenRows.map((o) => o.id);
    const itemRows = ordenIds.length
      ? await db
          .select({
            ordenId: gastroOrdenItems.ordenId,
            nombre: gastroOrdenItems.nombre,
            precio: gastroOrdenItems.precio,
            cantidad: gastroOrdenItems.cantidad,
          })
          .from(gastroOrdenItems)
          .where(inArray(gastroOrdenItems.ordenId, ordenIds))
      : [];

    const itemsPorOrden = new Map<string, { nombre: string; precio: string; cantidad: number }[]>();
    for (const item of itemRows) {
      const lista = itemsPorOrden.get(item.ordenId) ?? [];
      lista.push({ nombre: item.nombre, precio: item.precio, cantidad: item.cantidad });
      itemsPorOrden.set(item.ordenId, lista);
    }

    productos = productoRows;
    ordenes = ordenRows.map((o) => ({
      id: o.id,
      nombreCliente: o.nombreCliente,
      telefonoCliente: o.telefonoCliente,
      notas: o.notas,
      retiro: o.retiro,
      total: o.total,
      estado: o.estado,
      createdAt: o.createdAt.toISOString(),
      items: itemsPorOrden.get(o.id) ?? [],
    }));
  }

  const tienda: TiendaData = tiendaRow ?? null;

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div>
        <h1 className="page-title">Tienda</h1>
        <p className="page-subtitle mt-1">
          La tienda de tu club en la app: los socios la ven desde Mi club, piden desde el celular y
          el pedido te llega por WhatsApp. Acá cargás los datos, la carta y atendés los pedidos.
        </p>
      </div>
      <TiendaClient
        tienda={tienda}
        productos={productos}
        ordenes={ordenes}
        initialTab={tabDesdeUrl(tab, TIENDA_TAB_IDS, 'datos')}
      />
    </div>
  );
}
