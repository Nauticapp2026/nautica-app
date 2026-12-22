'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ClipboardList,
  MessageCircle,
  Pencil,
  Plus,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  createProductoAction,
  deleteProductoAction,
  setOrdenEstadoAction,
  setTiendaActivaAction,
  setTiendaPausadaAction,
  updateProductoAction,
  upsertTiendaAction,
  uploadTiendaImagenAction,
  type ProductoInput,
  type TiendaInput,
} from '@/app/actions/tienda';
import { formatArgentinaDateTime } from '@/lib/dates';
import { EmptyState } from '@/components/shared/empty-state';
import { ImagesUploader } from '@/components/shared/images-uploader';
import { escribirTabEnUrl, type TiendaTab } from '@/lib/tab-url';

export type TiendaData = {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: string;
  whatsapp: string | null;
  telefono: string | null;
  direccion: string | null;
  horarios: string | null;
  imagenUrls: string[];
  cartaUrls: string[];
  activo: boolean;
  pedidosPausados: boolean;
} | null;

export type TiendaProducto = {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: string;
  precio: string;
  imagenUrl: string | null;
  ofertaDelDia: boolean;
  activo: boolean;
};

export type TiendaOrden = {
  id: string;
  nombreCliente: string;
  telefonoCliente: string;
  notas: string | null;
  retiro: string | null;
  total: string;
  estado: string;
  createdAt: string;
  items: { nombre: string; precio: string; cantidad: number }[];
};

const CATEGORIAS_TIENDA = [
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'parrilla', label: 'Parrilla' },
  { id: 'parador', label: 'Parador' },
] as const;

const CATEGORIAS_PRODUCTO = [
  { id: 'promos', label: 'Promos' },
  { id: 'entradas', label: 'Entradas' },
  { id: 'principales', label: 'Principales' },
  { id: 'bebidas', label: 'Bebidas' },
] as const;

type CategoriaProductoId = (typeof CATEGORIAS_PRODUCTO)[number]['id'];

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
const textareaCls =
  'w-full rounded-[12px] border border-line-strong bg-white px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
const labelCls = 'text-ink mb-1.5 block text-xs font-semibold';
const btnPrimaryCls =
  'bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-60';
const btnSecondaryCls =
  'border-line-strong hover:bg-teal-wash text-ink flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-xs font-semibold disabled:opacity-60';

function formatPrecio(precio: string): string {
  const numero = Number(precio);
  if (!Number.isFinite(numero)) return `$${precio}`;
  return `$${numero.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

function soloDigitos(telefono: string): string {
  const limpio = telefono.replace(/\D/g, '');
  return limpio.length >= 10 && limpio.length <= 11 ? `54${limpio}` : limpio;
}

type Tab = TiendaTab;

export function TiendaClient({
  tienda,
  productos,
  ordenes,
  initialTab = 'datos',
}: {
  tienda: TiendaData;
  productos: TiendaProducto[];
  ordenes: TiendaOrden[];
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(tienda ? initialTab : 'datos');

  const nuevas = ordenes.filter((o) => o.estado === 'nueva').length;

  const onTabChange = (t: Tab) => {
    if (!tienda && t !== 'datos') {
      toast.info('Primero cargá los datos de la tienda.');
      return;
    }
    setTab(t);
    escribirTabEnUrl(t, 'datos');
  };

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="border-line-soft bg-foam flex w-fit gap-1 rounded-[14px] border p-1">
        {(
          [
            { id: 'datos', label: 'Datos', icon: Store, count: null },
            { id: 'productos', label: 'Productos', icon: UtensilsCrossed, count: null },
            { id: 'pedidos', label: 'Pedidos', icon: ClipboardList, count: nuevas },
          ] as const
        ).map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
              tab === id
                ? 'border-deep bg-deep text-white'
                : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {count !== null && count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                  tab === id ? 'bg-white/20 text-white' : 'bg-warning-bg text-warning'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'datos' && <DatosTab tienda={tienda} onSaved={() => router.refresh()} />}
      {tab === 'productos' && tienda && (
        <ProductosTab productos={productos} onChanged={() => router.refresh()} />
      )}
      {tab === 'pedidos' && tienda && (
        <PedidosTab ordenes={ordenes} onChanged={() => router.refresh()} />
      )}
    </div>
  );
}

// ── Datos ───────────────────────────────────────────────────────────────────

function DatosTab({ tienda, onSaved }: { tienda: TiendaData; onSaved: () => void }) {
  const [form, setForm] = useState<TiendaInput>({
    nombre: tienda?.nombre ?? '',
    descripcion: tienda?.descripcion ?? '',
    categoria: (tienda?.categoria as TiendaInput['categoria']) ?? 'restaurant',
    whatsapp: tienda?.whatsapp ?? '',
    telefono: tienda?.telefono ?? '',
    direccion: tienda?.direccion ?? '',
    horarios: tienda?.horarios ?? '',
    imagenUrls: tienda?.imagenUrls ?? [],
    cartaUrls: tienda?.cartaUrls ?? [],
  });
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof TiendaInput>(key: K, value: TiendaInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return uploadTiendaImagenAction(fd);
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await upsertTiendaAction(form);
      if (res.error) toast.error(res.error);
      else {
        toast.success(
          tienda ? 'Tienda actualizada.' : 'Tienda creada. Ya la ven tus socios en Mi club.',
        );
        onSaved();
      }
    });
  };

  const handleToggleActiva = () => {
    if (!tienda) return;
    startTransition(async () => {
      const res = await setTiendaActivaAction(!tienda.activo);
      if (res.error) toast.error(res.error);
      else {
        toast.success(
          tienda.activo ? 'Tienda desactivada: los socios no la ven.' : 'Tienda activada.',
        );
        onSaved();
      }
    });
  };

  const handleTogglePausa = () => {
    if (!tienda) return;
    startTransition(async () => {
      const res = await setTiendaPausadaAction(!tienda.pedidosPausados);
      if (res.error) toast.error(res.error);
      else {
        toast.success(
          tienda.pedidosPausados
            ? 'Pedidos reanudados.'
            : 'Pedidos pausados: la carta se sigue viendo, pero nadie puede pedir.',
        );
        onSaved();
      }
    });
  };

  return (
    <div className="rounded-card shadow-marea space-y-5 bg-white p-6">
      {tienda && !tienda.activo && (
        <div className="bg-warning-bg text-warning rounded-[12px] px-4 py-3 text-xs font-semibold">
          La tienda está desactivada: los socios no la ven en Mi club.
        </div>
      )}

      {tienda && tienda.activo && tienda.pedidosPausados && (
        <div className="bg-warning-bg text-warning rounded-[12px] px-4 py-3 text-xs font-semibold">
          Los pedidos están pausados: los socios ven la carta pero no pueden pedir.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Nombre *</label>
          <input
            className={inputCls}
            value={form.nombre}
            onChange={(e) => set('nombre', e.target.value)}
            placeholder="Ej: Buffet del club"
          />
        </div>
        <div>
          <label className={labelCls}>Tipo</label>
          <div className="flex gap-2">
            {CATEGORIAS_TIENDA.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => set('categoria', c.id)}
                className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                  form.categoria === c.id
                    ? 'border-deep bg-deep text-white'
                    : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label className={labelCls}>Descripción</label>
        <textarea
          className={textareaCls}
          rows={3}
          value={form.descripcion}
          onChange={(e) => set('descripcion', e.target.value)}
          placeholder="Contales a los socios qué van a encontrar"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>WhatsApp * (ahí llegan los pedidos)</label>
          <input
            className={inputCls}
            value={form.whatsapp}
            onChange={(e) => set('whatsapp', e.target.value)}
            placeholder="Ej: 11 5555 5555"
          />
        </div>
        <div>
          <label className={labelCls}>Teléfono</label>
          <input
            className={inputCls}
            value={form.telefono}
            onChange={(e) => set('telefono', e.target.value)}
            placeholder="Opcional"
          />
        </div>
        <div>
          <label className={labelCls}>Dirección</label>
          <input
            className={inputCls}
            value={form.direccion}
            onChange={(e) => set('direccion', e.target.value)}
            placeholder="Ej: dentro del club, junto al muelle"
          />
        </div>
        <div>
          <label className={labelCls}>Horarios</label>
          <input
            className={inputCls}
            value={form.horarios}
            onChange={(e) => set('horarios', e.target.value)}
            placeholder="Ej: Sáb y dom de 10 a 19"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Fotos del lugar</label>
          <ImagesUploader
            urls={form.imagenUrls}
            onChange={(next) => set('imagenUrls', next)}
            upload={upload}
            onError={(msg) => toast.error(msg)}
            max={10}
          />
        </div>
        <div>
          <label className={labelCls}>Carta en fotos (opcional)</label>
          <ImagesUploader
            urls={form.cartaUrls}
            onChange={(next) => set('cartaUrls', next)}
            upload={upload}
            onError={(msg) => toast.error(msg)}
            max={10}
          />
        </div>
      </div>

      <div className="border-line-faint flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        {tienda ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleActiva}
              disabled={pending}
              className={
                tienda.activo
                  ? 'border-danger/30 text-danger hover:bg-danger-bg flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-xs font-semibold disabled:opacity-60'
                  : btnSecondaryCls
              }
            >
              {tienda.activo ? 'Desactivar tienda' : 'Activar tienda'}
            </button>
            <button
              type="button"
              onClick={handleTogglePausa}
              disabled={pending}
              className={
                tienda.pedidosPausados
                  ? btnSecondaryCls
                  : 'border-warning/30 text-warning hover:bg-warning-bg flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-xs font-semibold disabled:opacity-60'
              }
            >
              {tienda.pedidosPausados ? 'Reanudar pedidos' : 'Pausar pedidos'}
            </button>
          </div>
        ) : (
          <span />
        )}
        <button type="button" onClick={handleSave} disabled={pending} className={btnPrimaryCls}>
          <Check className="h-3.5 w-3.5" />
          {pending ? 'Guardando…' : tienda ? 'Guardar cambios' : 'Crear tienda'}
        </button>
      </div>
    </div>
  );
}

// ── Productos ───────────────────────────────────────────────────────────────

const PRODUCTO_VACIO: ProductoInput = {
  nombre: '',
  descripcion: '',
  categoria: 'principales',
  precio: '',
  imagenUrl: null,
  ofertaDelDia: false,
  activo: true,
};

function ProductosTab({
  productos,
  onChanged,
}: {
  productos: TiendaProducto[];
  onChanged: () => void;
}) {
  const [filtro, setFiltro] = useState<'todos' | CategoriaProductoId>('todos');
  const [editando, setEditando] = useState<{ id: string | null; form: ProductoInput } | null>(null);
  const [pending, startTransition] = useTransition();

  const filtrados = useMemo(
    () => (filtro === 'todos' ? productos : productos.filter((p) => p.categoria === filtro)),
    [productos, filtro],
  );

  const abrirNuevo = () => setEditando({ id: null, form: { ...PRODUCTO_VACIO } });
  const abrirEdicion = (p: TiendaProducto) =>
    setEditando({
      id: p.id,
      form: {
        nombre: p.nombre,
        descripcion: p.descripcion ?? '',
        categoria: p.categoria as CategoriaProductoId,
        precio: Number(p.precio).toLocaleString('es-AR', { maximumFractionDigits: 2 }),
        imagenUrl: p.imagenUrl,
        ofertaDelDia: p.ofertaDelDia,
        activo: p.activo,
      },
    });

  const handleGuardar = () => {
    if (!editando) return;
    startTransition(async () => {
      const res = editando.id
        ? await updateProductoAction(editando.id, editando.form)
        : await createProductoAction(editando.form);
      if (res.error) toast.error(res.error);
      else {
        toast.success(editando.id ? 'Producto actualizado.' : 'Producto agregado.');
        setEditando(null);
        onChanged();
      }
    });
  };

  const handleToggleOferta = (p: TiendaProducto) => {
    startTransition(async () => {
      const res = await updateProductoAction(p.id, {
        nombre: p.nombre,
        descripcion: p.descripcion ?? '',
        categoria: p.categoria as CategoriaProductoId,
        precio: p.precio,
        imagenUrl: p.imagenUrl,
        ofertaDelDia: !p.ofertaDelDia,
        activo: p.activo,
      });
      if (res.error) toast.error(res.error);
      else onChanged();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ id: 'todos' as const, label: 'Todos' }, ...CATEGORIAS_PRODUCTO].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setFiltro(c.id)}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                filtro === c.id
                  ? 'border-deep bg-deep text-white'
                  : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={abrirNuevo} className={btnPrimaryCls}>
          <Plus className="h-3.5 w-3.5" />
          Nuevo producto
        </button>
      </div>

      {editando && (
        <ProductoForm
          form={editando.form}
          esEdicion={editando.id !== null}
          pending={pending}
          onChange={(form) => setEditando({ ...editando, form })}
          onCancel={() => setEditando(null)}
          onSave={handleGuardar}
        />
      )}

      {filtrados.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<UtensilsCrossed className="h-7 w-7 opacity-40" />}
            text={
              productos.length === 0
                ? 'Todavía no cargaste productos. Agregá el primero.'
                : 'No hay productos en esta sección.'
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtrados.map((p) => (
            <ProductoRow
              key={p.id}
              p={p}
              pending={pending}
              onEdit={() => abrirEdicion(p)}
              onToggleOferta={() => handleToggleOferta(p)}
              onChanged={onChanged}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductoForm({
  form,
  esEdicion,
  pending,
  onChange,
  onCancel,
  onSave,
}: {
  form: ProductoInput;
  esEdicion: boolean;
  pending: boolean;
  onChange: (form: ProductoInput) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const set = <K extends keyof ProductoInput>(key: K, value: ProductoInput[K]) =>
    onChange({ ...form, [key]: value });

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return uploadTiendaImagenAction(fd);
  };

  return (
    <div className="rounded-card shadow-marea space-y-4 bg-white p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-deep text-sm font-bold">
          {esEdicion ? 'Editar producto' : 'Nuevo producto'}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-ink-muted hover:bg-teal-wash rounded-full p-1.5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Nombre *</label>
          <input
            className={inputCls}
            value={form.nombre}
            onChange={(e) => set('nombre', e.target.value)}
            placeholder="Ej: Milanesa con fritas"
          />
        </div>
        <div>
          <label className={labelCls}>Precio *</label>
          <input
            className={inputCls}
            value={form.precio}
            onChange={(e) => set('precio', e.target.value)}
            placeholder="Ej: 12.500"
            inputMode="decimal"
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Sección</label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS_PRODUCTO.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => set('categoria', c.id)}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                form.categoria === c.id
                  ? 'border-deep bg-deep text-white'
                  : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelCls}>Descripción</label>
        <textarea
          className={textareaCls}
          rows={2}
          value={form.descripcion}
          onChange={(e) => set('descripcion', e.target.value)}
          placeholder="Opcional"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Foto (opcional)</label>
          <ImagesUploader
            urls={form.imagenUrl ? [form.imagenUrl] : []}
            onChange={(next) => set('imagenUrl', next[0] ?? null)}
            upload={upload}
            onError={(msg) => toast.error(msg)}
            max={1}
          />
        </div>
        <div className="space-y-3 pt-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.ofertaDelDia}
              onChange={(e) => set('ofertaDelDia', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-ink font-semibold">Oferta del día</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={(e) => set('activo', e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-ink font-semibold">Visible en la carta</span>
          </label>
        </div>
      </div>

      <div className="border-line-faint flex justify-end gap-2 border-t pt-4">
        <button type="button" onClick={onCancel} disabled={pending} className={btnSecondaryCls}>
          Cancelar
        </button>
        <button type="button" onClick={onSave} disabled={pending} className={btnPrimaryCls}>
          <Check className="h-3.5 w-3.5" />
          {pending ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </div>
  );
}

function ProductoRow({
  p,
  pending,
  onEdit,
  onToggleOferta,
  onChanged,
}: {
  p: TiendaProducto;
  pending: boolean;
  onEdit: () => void;
  onToggleOferta: () => void;
  onChanged: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteProductoAction(p.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Producto eliminado.');
        onChanged();
      }
    });
  };

  const categoria = CATEGORIAS_PRODUCTO.find((c) => c.id === p.categoria)?.label ?? p.categoria;

  return (
    <article className="rounded-card shadow-marea bg-white p-4">
      <div className="flex items-center gap-4">
        {p.imagenUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.imagenUrl}
            alt=""
            className="h-14 w-14 shrink-0 rounded-[10px] object-cover"
          />
        ) : (
          <div className="bg-foam flex h-14 w-14 shrink-0 items-center justify-center rounded-[10px]">
            <UtensilsCrossed className="text-ink-muted/60 h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-deep text-sm font-bold">{p.nombre}</h3>
            <span className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
              {categoria}
            </span>
            {p.ofertaDelDia && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-xs font-semibold text-[#D97706]">
                <Star className="h-3 w-3 fill-[#D97706]" />
                Oferta del día
              </span>
            )}
            {!p.activo && (
              <span className="bg-warning-bg text-warning rounded-full px-2 py-0.5 text-xs font-semibold">
                Oculto
              </span>
            )}
          </div>
          <p className="text-ink mt-0.5 text-sm font-semibold">{formatPrecio(p.precio)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleOferta}
            disabled={pending || deleting}
            title={p.ofertaDelDia ? 'Quitar de ofertas del día' : 'Marcar como oferta del día'}
            className={`rounded-full border p-2 transition-colors disabled:opacity-60 ${
              p.ofertaDelDia
                ? 'border-[#D97706]/30 bg-[#FFFBEB] text-[#D97706]'
                : 'border-line-soft text-ink-muted hover:bg-teal-wash'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${p.ofertaDelDia ? 'fill-[#D97706]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="border-line-soft hover:bg-teal-wash text-ink-muted flex items-center gap-1.5 rounded-[12px] border px-3 py-1.5 text-xs font-semibold"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </button>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="bg-danger hover:bg-danger/90 rounded-[12px] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleting ? 'Eliminando…' : 'Sí'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="border-line-soft hover:bg-teal-wash text-ink-muted rounded-[12px] border px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

// ── Pedidos ─────────────────────────────────────────────────────────────────

const ESTADOS_ORDEN = [
  { id: 'nueva', label: 'Nuevos' },
  { id: 'atendida', label: 'Atendidos' },
  { id: 'cancelada', label: 'Cancelados' },
] as const;

function PedidosTab({ ordenes, onChanged }: { ordenes: TiendaOrden[]; onChanged: () => void }) {
  const [estado, setEstado] = useState<'nueva' | 'atendida' | 'cancelada'>('nueva');

  const filtradas = ordenes.filter((o) => o.estado === estado);
  const countPorEstado = (id: string) => ordenes.filter((o) => o.estado === id).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {ESTADOS_ORDEN.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setEstado(e.id)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
              estado === e.id
                ? 'border-deep bg-deep text-white'
                : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
            }`}
          >
            {e.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                estado === e.id ? 'bg-white/20 text-white' : 'bg-teal-tint text-primary'
              }`}
            >
              {countPorEstado(e.id)}
            </span>
          </button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<ClipboardList className="h-7 w-7 opacity-40" />}
            text={
              estado === 'nueva'
                ? 'No hay pedidos nuevos. Cuando un socio pida desde la app, aparece acá.'
                : 'No hay pedidos en este estado.'
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map((o) => (
            <OrdenCard key={o.id} o={o} onChanged={onChanged} />
          ))}
        </div>
      )}
    </div>
  );
}

function OrdenCard({ o, onChanged }: { o: TiendaOrden; onChanged: () => void }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleEstado = (estado: 'atendida' | 'cancelada') => {
    startTransition(async () => {
      const res = await setOrdenEstadoAction(o.id, estado);
      if (res.error) {
        toast.error(res.error);
        setConfirmCancel(false);
      } else {
        toast.success(
          estado === 'atendida' ? 'Pedido marcado como atendido.' : 'Pedido cancelado.',
        );
        onChanged();
      }
    });
  };

  const estadoChip =
    o.estado === 'nueva'
      ? { label: 'Nuevo', cls: 'bg-warning-bg text-warning' }
      : o.estado === 'atendida'
        ? { label: 'Atendido', cls: 'bg-success-bg text-success' }
        : { label: 'Cancelado', cls: 'bg-danger-bg text-danger' };

  return (
    <article className="rounded-card shadow-marea bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-deep text-sm font-bold">{o.nombreCliente}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${estadoChip.cls}`}>
              {estadoChip.label}
            </span>
          </div>
          <p className="text-ink-muted mt-0.5 text-xs">
            {formatArgentinaDateTime(o.createdAt)} · {o.telefonoCliente}
          </p>
        </div>
        <p className="text-deep shrink-0 text-base font-bold">{formatPrecio(o.total)}</p>
      </div>

      <ul className="text-ink mt-3 space-y-1 text-sm">
        {o.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span>
              {item.cantidad}× {item.nombre}
            </span>
            <span className="text-ink-muted">{formatPrecio(item.precio)}</span>
          </li>
        ))}
      </ul>

      {o.retiro && (
        <p className="text-deep mt-3 text-sm font-semibold">
          Retiro: <span className="text-ink-muted font-normal">{o.retiro}</span>
        </p>
      )}

      {o.notas && (
        <p className="bg-foam text-ink-muted mt-3 rounded-[12px] px-4 py-2.5 text-sm">{o.notas}</p>
      )}

      <div className="border-line-faint mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <a
          href={`https://wa.me/${soloDigitos(o.telefonoCliente)}`}
          target="_blank"
          rel="noreferrer"
          className="bg-teal-tint text-primary hover:bg-teal-wash flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp del socio
        </a>
        {o.estado === 'nueva' && (
          <div className="flex items-center gap-2">
            {confirmCancel ? (
              <>
                <span className="text-ink-muted text-xs">¿Cancelar el pedido?</span>
                <button
                  type="button"
                  onClick={() => handleEstado('cancelada')}
                  disabled={pending}
                  className="bg-danger hover:bg-danger/90 rounded-[12px] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {pending ? 'Cancelando…' : 'Sí'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  disabled={pending}
                  className="border-line-soft hover:bg-teal-wash text-ink-muted rounded-[12px] border px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  No
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  disabled={pending}
                  className="flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => handleEstado('atendida')}
                  disabled={pending}
                  className={btnPrimaryCls}
                >
                  <Check className="h-3.5 w-3.5" />
                  {pending ? 'Guardando…' : 'Marcar atendido'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
