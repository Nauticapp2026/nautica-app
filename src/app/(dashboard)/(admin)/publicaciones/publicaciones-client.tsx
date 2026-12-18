'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Anchor,
  ArrowUpDown,
  BedDouble,
  Waves,
  Clock,
  Coffee,
  Droplets,
  Edit3,
  Fuel,
  Home,
  Layers,
  MapPin,
  Plus,
  Ruler,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import {
  createPublicacionAction,
  updatePublicacionAction,
  deletePublicacionAction,
  uploadPublicacionImagenAction,
  type PublicacionInput,
} from '@/app/actions/publicaciones';
import { ImagesUploader } from '@/components/shared/images-uploader';
import { EmptyState } from '@/components/shared/empty-state';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ServicioPublicacion =
  | 'agua_potable'
  | 'conexion_220v'
  | 'abierto_24hs'
  | 'combustible'
  | 'seguridad_24hs'
  | 'vestuarios'
  | 'confiteria'
  | 'lavadero'
  | 'aire_libre'
  | 'bajo_techo'
  | 'sin_arco';

export type PublicacionItem = {
  id: string;
  tipo: 'amarra' | 'cama';
  ubicacion: string | null;
  eslora: string | null;
  manga: string | null;
  unidadMetraje: 'metros' | 'pies';
  expensas: string | null;
  precio: string | null;
  servicios: ServicioPublicacion[];
  imagenUrls: string[];
  estado: 'borrador' | 'publicada';
  createdAt: string;
  autor: string | null;
};

type Props = {
  items: PublicacionItem[];
  limit: number;
  used: number;
  direccionDefault: string;
  mensajeUpsell: string | null;
};

type ModalState = { mode: 'create' } | { mode: 'edit'; item: PublicacionItem } | null;

type TipoFilter = 'todos' | 'amarra' | 'cama';
type EstadoFilter = 'todos' | 'publicada' | 'borrador';
type SortFilter = 'recientes' | 'precio_asc' | 'precio_desc';

// ─── Servicios config ─────────────────────────────────────────────────────────

const SERVICIO_CONFIG: Record<ServicioPublicacion, { label: string; icon: LucideIcon }> = {
  agua_potable: { label: 'Agua potable', icon: Droplets },
  conexion_220v: { label: 'Conexión 220V', icon: Zap },
  abierto_24hs: { label: 'Abierto 24 hs', icon: Clock },
  combustible: { label: 'Combustible', icon: Fuel },
  seguridad_24hs: { label: 'Seguridad 24 hs', icon: ShieldCheck },
  vestuarios: { label: 'Vestuarios', icon: Shirt },
  confiteria: { label: 'Confitería', icon: Coffee },
  lavadero: { label: 'Lavadero', icon: Sparkles },
  aire_libre: { label: 'Aire libre', icon: Sun },
  bajo_techo: { label: 'Bajo techo', icon: Home },
  sin_arco: { label: 'Con arco', icon: ArrowUpDown },
};

const SERVICIOS_LIST = Object.keys(SERVICIO_CONFIG) as ServicioPublicacion[];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtPrecio(v: string | null): string {
  if (!v) return '—';
  const n = parseFloat(v);
  if (isNaN(n)) return '—';
  return '$' + n.toLocaleString('es-AR', { maximumFractionDigits: 0 });
}

function fmtNum(v: string | null, unit: 'metros' | 'pies' = 'metros'): string | null {
  if (!v) return null;
  const n = parseFloat(v);
  if (isNaN(n)) return null;
  const s = n % 1 === 0 ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
  return `${s} ${unit === 'pies' ? 'pies' : 'm'}`;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function PublicacionesClient({
  items,
  limit,
  used,
  direccionDefault,
  mensajeUpsell,
}: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<ModalState>(null);
  const [tipoFilter, setTipoFilter] = useState<TipoFilter>('todos');
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('todos');
  const [sortFilter, setSortFilter] = useState<SortFilter>('recientes');
  const atLimit = limit > 0 && used >= limit;

  const filtered = useMemo(() => {
    let result = [...items];

    if (tipoFilter !== 'todos') result = result.filter((i) => i.tipo === tipoFilter);
    if (estadoFilter !== 'todos') result = result.filter((i) => i.estado === estadoFilter);

    if (sortFilter === 'precio_asc') {
      result.sort((a, b) => parseFloat(a.precio ?? '0') - parseFloat(b.precio ?? '0'));
    } else if (sortFilter === 'precio_desc') {
      result.sort((a, b) => parseFloat(b.precio ?? '0') - parseFloat(a.precio ?? '0'));
    }

    return result;
  }, [items, tipoFilter, estadoFilter, sortFilter]);

  return (
    <div className="p-4 md:p-8">
      {/* Header */}
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Publicaciones</h1>
          <p className="page-subtitle mt-1">
            Amarras y camas publicadas en la app
            {limit > 0 && (
              <span className="text-ink-muted/60 ml-2 text-xs font-medium">
                {used}/{limit} publicaciones
              </span>
            )}
          </p>
        </div>

        {limit === 0 ? (
          <div className="border-warning/20 bg-warning-bg text-warning rounded-[14px] border px-4 py-2.5 text-sm">
            {mensajeUpsell}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setModal({ mode: 'create' })}
            disabled={atLimit}
            title={atLimit ? `Límite de ${limit} publicaciones alcanzado` : undefined}
            className="bg-primary hover:bg-primary-hover flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nueva publicación
          </button>
        )}
      </header>

      {/* Filtros */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { value: 'todos', label: 'Todos' },
            { value: 'cama', label: 'Camas' },
            { value: 'amarra', label: 'Amarras' },
          ] as { value: TipoFilter; label: string }[]
        ).map(({ value, label }) => (
          <Pill key={value} active={tipoFilter === value} onClick={() => setTipoFilter(value)}>
            {label}
          </Pill>
        ))}

        <div className="bg-line-strong h-6 w-px self-center" />

        {(
          [
            { value: 'todos', label: 'Todos' },
            { value: 'publicada', label: 'Publicadas' },
            { value: 'borrador', label: 'Borradores' },
          ] as { value: EstadoFilter; label: string }[]
        ).map(({ value, label }) => (
          <Pill key={value} active={estadoFilter === value} onClick={() => setEstadoFilter(value)}>
            {label}
          </Pill>
        ))}

        <div className="bg-line-strong h-6 w-px self-center" />

        {(
          [
            { value: 'recientes', label: 'Más recientes' },
            { value: 'precio_asc', label: 'Menor precio' },
            { value: 'precio_desc', label: 'Mayor precio' },
          ] as { value: SortFilter; label: string }[]
        ).map(({ value, label }) => (
          <Pill key={value} active={sortFilter === value} onClick={() => setSortFilter(value)}>
            {label}
          </Pill>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<Layers className="h-7 w-7 opacity-40" />}
            text={
              items.length === 0
                ? limit === 0
                  ? 'Actualizá tu plan para publicar amarras o camas.'
                  : 'Todavía no hay publicaciones. ¡Creá la primera!'
                : 'Sin resultados con los filtros aplicados.'
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
          {filtered.map((item) => (
            <PublicacionCard
              key={item.id}
              item={item}
              onEdit={() => setModal({ mode: 'edit', item })}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <PublicacionModal
          state={modal}
          direccionDefault={direccionDefault}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

// ─── Pill ─────────────────────────────────────────────────────────────────────

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? 'bg-deep text-white'
          : 'border-line-strong text-nav-ink hover:bg-teal-wash border bg-white'
      }`}
    >
      {children}
    </button>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function PublicacionCard({ item, onEdit }: { item: PublicacionItem; onEdit: () => void }) {
  const foto = item.imagenUrls[0];
  const esAmarra = item.tipo === 'amarra';
  const eslora = fmtNum(item.eslora, item.unidadMetraje);
  const manga = fmtNum(item.manga, item.unidadMetraje);

  return (
    <article className="rounded-card shadow-marea flex flex-col overflow-hidden bg-white">
      {/* Foto */}
      <div className="bg-foam relative aspect-[4/3] w-full overflow-hidden">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="text-line-strong flex h-full w-full items-center justify-center">
            {esAmarra ? <Anchor className="h-10 w-10" /> : <BedDouble className="h-10 w-10" />}
          </div>
        )}
        {/* Badge tipo */}
        <div className="absolute top-2 left-2">
          <span className="bg-primary rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
            {esAmarra ? 'Amarra' : 'Cama'}
          </span>
        </div>
        {/* Badge borrador */}
        {item.estado === 'borrador' && (
          <div className="absolute top-2 right-2">
            <span className="bg-deep/45 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white">
              Borrador
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-3 pb-2">
        {/* Precio */}
        <p className="text-ink text-base font-bold">
          {fmtPrecio(item.precio)}
          {item.precio && <span className="text-ink-muted/85 text-xs font-normal"> /mes</span>}
        </p>

        {/* Ubicación */}
        {item.ubicacion && (
          <div className="text-ink-muted/85 flex items-start gap-1 text-xs">
            <MapPin className="mt-px h-3 w-3 shrink-0" />
            <span className="line-clamp-2 leading-snug">{item.ubicacion}</span>
          </div>
        )}

        {/* Dimensiones */}
        {(eslora || manga) && (
          <div className="text-ink-muted/60 flex items-center gap-1 text-xs">
            <Ruler className="h-3 w-3 shrink-0" />
            <span>{[eslora, manga].filter(Boolean).join(' × ')}</span>
          </div>
        )}

        {/* Servicios icons — solo los primeros 6 */}
        {item.servicios.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {item.servicios.slice(0, 6).map((s) => {
              const cfg = SERVICIO_CONFIG[s];
              if (!cfg) return null;
              const Icon = cfg.icon;
              return (
                <span
                  key={s}
                  title={cfg.label}
                  className="bg-teal-wash text-primary flex h-6 w-6 items-center justify-center rounded-full"
                >
                  <Icon className="h-3 w-3" />
                </span>
              );
            })}
            {item.servicios.length > 6 && (
              <span className="text-ink-muted/60 flex h-6 items-center px-1 text-[10px]">
                +{item.servicios.length - 6}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Botón ver más — estilo mobile */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={onEdit}
          className="bg-primary hover:bg-primary-hover flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold text-white transition-colors"
        >
          <Edit3 className="h-3.5 w-3.5" />
          EDITAR
        </button>
      </div>
    </article>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

const labelCls = 'mb-1 block text-sm font-semibold text-nav-ink';

function PublicacionModal({
  state,
  direccionDefault,
  onClose,
  onSaved,
}: {
  state: NonNullable<ModalState>;
  direccionDefault: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = state.mode === 'edit';
  const initial = isEdit ? state.item : null;

  const [tipo, setTipo] = useState<'amarra' | 'cama' | ''>(initial?.tipo ?? '');
  const [ubicacion, setUbicacion] = useState(initial?.ubicacion ?? direccionDefault);
  const [eslora, setEslora] = useState(initial?.eslora ?? '');
  const [manga, setManga] = useState(initial?.manga ?? '');
  const [unidadMetraje, setUnidadMetraje] = useState<'metros' | 'pies'>(
    initial?.unidadMetraje ?? 'metros',
  );
  const [expensas, setExpensas] = useState(initial?.expensas ?? '');
  const [precio, setPrecio] = useState(initial?.precio ?? '');
  const [servicios, setServicios] = useState<ServicioPublicacion[]>(initial?.servicios ?? []);
  const [imagenUrls, setImagenUrls] = useState<string[]>(initial?.imagenUrls ?? []);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggleServicio = (s: ServicioPublicacion) => {
    setServicios((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const submit = (estado: 'borrador' | 'publicada') => {
    setError(null);
    if (!tipo) {
      setError('Seleccioná el tipo de publicación.');
      return;
    }

    const input: PublicacionInput = {
      tipo,
      ubicacion,
      eslora,
      manga,
      unidadMetraje,
      expensas,
      precio,
      servicios,
      imagenUrls,
      estado,
    };

    startTransition(async () => {
      const res = isEdit
        ? await updatePublicacionAction(state.item.id, input)
        : await createPublicacionAction(input);
      if (res.error) setError(res.error);
      else onSaved();
    });
  };

  const handleDelete = () => {
    if (!isEdit) return;
    startTransition(async () => {
      const res = await deletePublicacionAction(state.item.id);
      if (res.error) setError(res.error);
      else onSaved();
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="rounded-t-modal sm:rounded-modal flex w-full max-w-xl flex-col bg-white shadow-2xl sm:max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="text-ink text-lg font-bold">
            {isEdit ? 'Editar publicación' : 'Nueva publicación'}
          </h2>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        {/* Body — scrollable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Tipo */}
          <div>
            <p className={labelCls}>Tipo de espacio</p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { value: 'amarra', label: 'Amarra' },
                  { value: 'cama', label: 'Cama' },
                ] as const
              ).map(({ value, label }) => {
                const selected = tipo === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTipo(value)}
                    className={`flex flex-col items-center gap-2 rounded-[12px] border-2 py-5 transition-colors ${
                      selected
                        ? 'border-primary bg-teal-wash text-primary'
                        : 'border-line-strong hover:bg-teal-wash text-ink-muted/60 bg-white'
                    }`}
                  >
                    {value === 'amarra' ? (
                      <Waves className="h-10 w-10" strokeWidth={1} />
                    ) : (
                      <CamaIcon className="h-10 w-10" />
                    )}
                    <span className="text-sm font-semibold">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fotos */}
          <div>
            <p className={labelCls}>Fotos</p>
            <ImagesUploader
              urls={imagenUrls}
              onChange={setImagenUrls}
              upload={async (file) => {
                const fd = new FormData();
                fd.append('file', file);
                return uploadPublicacionImagenAction(fd);
              }}
              onError={setError}
            />
          </div>

          {/* Ubicación */}
          <div>
            <label className={labelCls}>Dirección / Ubicación</label>
            <input
              className={inputCls}
              placeholder="Ej: Av. del Puerto 123, Tigre"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
            />
          </div>

          {/* Dimensiones + unidad */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className={labelCls + ' mb-0'}>Dimensiones</p>
              {/* Toggle metros / pies */}
              <div className="border-line-soft bg-foam flex rounded-[12px] border p-0.5 text-xs font-semibold">
                {(['metros', 'pies'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnidadMetraje(u)}
                    className={`rounded-[6px] px-3 py-1 transition-colors ${
                      unidadMetraje === u
                        ? 'bg-primary text-white'
                        : 'text-ink-muted/85 hover:text-nav-ink'
                    }`}
                  >
                    {u === 'metros' ? 'm' : 'pies'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>
                  Eslora ({unidadMetraje === 'metros' ? 'm' : 'pies'})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className={inputCls}
                  placeholder="Ej: 10"
                  value={eslora}
                  onChange={(e) => setEslora(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Manga ({unidadMetraje === 'metros' ? 'm' : 'pies'})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className={inputCls}
                  placeholder="Ej: 3.5"
                  value={manga}
                  onChange={(e) => setManga(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Precios */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Precio / mes</label>
              <input
                type="number"
                min="0"
                step="1"
                className={inputCls}
                placeholder="Ej: 150000"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Expensas / mes</label>
              <input
                type="number"
                min="0"
                step="1"
                className={inputCls}
                placeholder="Ej: 30000"
                value={expensas}
                onChange={(e) => setExpensas(e.target.value)}
              />
            </div>
          </div>

          {/* Servicios */}
          <div>
            <p className={labelCls}>Servicios e instalaciones</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {SERVICIOS_LIST.map((s) => {
                const cfg = SERVICIO_CONFIG[s];
                const Icon = cfg.icon;
                const selected = servicios.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleServicio(s)}
                    className={`flex flex-col items-center gap-1.5 rounded-[14px] border p-3 text-center transition-colors ${
                      selected
                        ? 'border-primary bg-teal-wash text-primary'
                        : 'border-line-strong hover:bg-teal-wash text-ink-muted/60 bg-white'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-[10px] leading-tight font-medium">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="bg-danger-bg text-danger rounded-[12px] p-3 text-sm">{error}</p>}
        </div>

        {/* Footer */}
        <div className="border-line-soft border-t p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Eliminar */}
            {isEdit ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-ink-muted text-sm">¿Confirmar?</span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleDelete}
                    className="bg-danger hover:bg-danger/90 rounded-[12px] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    Sí, eliminar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-ink-muted/85 hover:text-nav-ink text-xs"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1.5 rounded-[12px] border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              )
            ) : (
              <div />
            )}

            {/* Guardar / Publicar */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => submit('borrador')}
                disabled={pending || !tipo}
                className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {pending ? 'Guardando…' : 'Guardar borrador'}
              </button>
              <button
                type="button"
                onClick={() => submit('publicada')}
                disabled={pending || !tipo}
                className="bg-primary hover:bg-primary-hover rounded-full px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? 'Publicando…' : 'Publicar'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CamaIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1988.58 1364.6"
      className={className}
      fill="currentColor"
    >
      <rect
        fill="none"
        stroke="currentColor"
        strokeWidth={82.01}
        strokeLinecap="round"
        strokeLinejoin="round"
        x="40.99"
        y="40.99"
        width="204.86"
        height="1282.61"
        rx="102.44"
        ry="102.44"
      />
      <rect
        fill="none"
        stroke="currentColor"
        strokeWidth={82.01}
        strokeLinecap="round"
        strokeLinejoin="round"
        x="1742.72"
        y="40.99"
        width="204.86"
        height="1282.61"
        rx="102.44"
        ry="102.44"
      />
      <polygon
        fill="none"
        stroke="currentColor"
        strokeWidth={82.01}
        strokeLinecap="round"
        strokeLinejoin="round"
        points="1000.43,95.15 1483.47,308.63 1304.47,773.19 721.94,773.19 517.37,305.93"
      />
      <path d="M254.15 788.4c-22.69,0 -41.09,-18.37 -41.09,-41.01 0,-22.64 18.4,-41.01 41.09,-41.01l0 82.02zm264.51 0l-264.51 0 0 -82.02 264.51 0 34.36 18.52 -34.36 63.5zm0 -82.02c22.69,0 41.09,18.37 41.09,41.01 0,22.64 -18.4,41.01 -41.09,41.01l0 -82.02zm79.05 235.99l-113.4 -172.49 68.71 -44.98 113.4 172.49 -34.36 63.5 -34.36 -18.52zm68.71 -44.98c12.44,18.94 7.15,44.36 -11.82,56.78 -18.97,12.41 -44.45,7.14 -56.9,-11.8l68.71 -44.98zm329.5 63.5l-363.85 0 0 -82.02 363.85 0 0 82.02zm0 -82.02c22.69,0 41.09,18.37 41.09,41.01 0,22.64 -18.4,41.01 -41.09,41.01l0 -82.02z" />
      <path d="M1737.68 788.4l0 -82.02c22.69,0 41.09,18.37 41.09,41.01 0,22.64 -18.4,41.01 -41.09,41.01zm-264.51 0l-34.36 -63.5 34.36 -18.52 264.51 0 0 82.02 -264.51 0zm0 -82.02l0 82.02c-22.69,0 -41.09,-18.37 -41.09,-41.01 0,-22.64 18.4,-41.01 41.09,-41.01zm-79.05 235.99l-34.36 18.52 -34.36 -63.5 113.4 -172.49 68.71 44.98 -113.4 172.49zm-68.71 -44.98l68.71 44.98c-12.44,18.94 -37.93,24.21 -56.9,11.8 -18.97,-12.41 -24.26,-37.84 -11.82,-56.78zm-329.5 63.5l0 -82.02 363.85 0 0 82.02 -363.85 0zm0 -82.02l0 82.02c-22.69,0 -41.09,-18.37 -41.09,-41.01 0,-22.64 18.4,-41.01 41.09,-41.01z" />
      <path d="M599.08 485.46c-21.66,6.63 -44.57,-5.65 -51.17,-27.43 -6.59,-21.78 5.62,-44.83 27.28,-51.46l23.89 78.9zm323.03 -98.93l-323.03 98.93 -23.89 -78.9 323.03 -98.93 23.89 78.9zm-23.89 -78.9c21.66,-6.63 44.57,5.65 51.17,27.43 6.59,21.78 -5.62,44.83 -27.28,51.46l-23.89 -78.9z" />
      <path d="M959.39 137.72c0,-22.63 18.37,-40.98 41.01,-40.98 22.64,0 41.01,18.35 41.01,40.98l-82.02 0zm0 155.49l0 -155.49 82.02 0 0 155.49 -82.02 0zm82.02 0c0,22.63 -18.37,40.98 -41.01,40.98 -22.64,0 -41.01,-18.35 -41.01,-40.98l82.02 0z" />
      <path d="M1401.76 485.46l23.89 -78.9c21.66,6.63 33.87,29.68 27.28,51.46 -6.59,21.78 -29.51,34.07 -51.17,27.43zm-323.03 -98.93l23.89 -78.9 323.03 98.93 -23.89 78.9 -323.03 -98.93zm23.89 -78.9l-23.89 78.9c-21.66,-6.63 -33.87,-29.68 -27.28,-51.46 6.59,-21.78 29.51,-34.07 51.17,-27.43z" />
    </svg>
  );
}
