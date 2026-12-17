'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Anchor,
  Calendar,
  Eye,
  FilterX,
  Flag,
  Image as ImageIcon,
  MessageSquare,
  Newspaper,
  PauseCircle,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  deleteComunicacionClubAction,
  deletePublicacionClubAction,
  descartarReportesAction,
  pausarPublicacionReportadaAction,
} from '@/app/actions/super-admin/moderacion';
import { MOTIVO_REPORTE_LABELS } from '@/lib/marketplace/publicacion';
import type { PublicacionReportada } from '@/lib/marketplace/reportes';
import { formatArgentinaDate } from '@/lib/dates';
import { EmptyState } from '@/components/shared/empty-state';
import { escribirTabEnUrl, type ModeracionTab } from '@/lib/tab-url';

export type ComunicacionClub = {
  id: string;
  guarderiaId: string;
  guarderiaName: string;
  titulo: string;
  texto: string | null;
  categoria: string | null;
  tipo: string;
  publicar: boolean;
  fecha: string | null;
  imagenUrls: string[];
  autorNombre: string | null;
};

export type PublicacionClub = {
  id: string;
  guarderiaId: string;
  guarderiaName: string;
  tipo: string;
  ubicacion: string | null;
  eslora: string | null;
  manga: string | null;
  unidadMetraje: string;
  precio: string | null;
  expensas: string | null;
  servicios: string[];
  imagenUrls: string[];
  estado: string;
  createdAt: string;
  autorNombre: string | null;
};

const CATEGORIA_LABELS: Record<string, { label: string; cls: string }> = {
  informacion: { label: 'Información', cls: 'bg-success-bg text-success' },
  anuncio: { label: 'Anuncio', cls: 'bg-teal-tint text-primary' },
  evento: { label: 'Evento', cls: 'bg-teal-wash text-deep' },
  mantenimiento: { label: 'Mantenimiento', cls: 'bg-warning-bg text-warning' },
  alerta: { label: 'Alerta', cls: 'bg-danger-bg text-danger' },
};

const TIPO_COM_LABELS: Record<string, { label: string; cls: string }> = {
  socios: { label: 'Socios', cls: 'bg-teal-wash text-deep' },
  publica: { label: 'Pública', cls: 'bg-teal-tint text-primary' },
};

const TIPO_PUB_LABELS: Record<string, { label: string; cls: string }> = {
  amarra: { label: 'Amarra', cls: 'bg-teal-tint text-primary' },
  cama: { label: 'Cama', cls: 'bg-warning-bg text-warning' },
};

const SERVICIO_LABELS: Record<string, string> = {
  agua_potable: 'Agua potable',
  conexion_220v: '220V',
  abierto_24hs: 'Abierto 24hs',
  combustible: 'Combustible',
  seguridad_24hs: 'Seguridad 24hs',
  vestuarios: 'Vestuarios',
  confiteria: 'Confitería',
  lavadero: 'Lavadero',
  aire_libre: 'Aire libre',
  bajo_techo: 'Bajo techo',
  sin_arco: 'Sin arco',
};

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

type Tab = ModeracionTab;
type DetailModal =
  | { kind: 'comunicacion'; item: ComunicacionClub }
  | { kind: 'publicacion'; item: PublicacionClub }
  | null;

export function ModeracionClient({
  comunicaciones,
  publicaciones,
  reportadas,
  initialTab = 'comunicaciones',
}: {
  comunicaciones: ComunicacionClub[];
  publicaciones: PublicacionClub[];
  reportadas: PublicacionReportada[];
  // Pestaña inicial desde el ?tab= (refrescar mantiene la vista).
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState('');
  const [clubFiltro, setClubFiltro] = useState('');
  const [detail, setDetail] = useState<DetailModal>(null);

  const clubesCom = useMemo(
    () =>
      [...new Map(comunicaciones.map((c) => [c.guarderiaId, c.guarderiaName])).entries()].sort(
        (a, b) => a[1].localeCompare(b[1]),
      ),
    [comunicaciones],
  );
  const clubesPub = useMemo(
    () =>
      [...new Map(publicaciones.map((p) => [p.guarderiaId, p.guarderiaName])).entries()].sort(
        (a, b) => a[1].localeCompare(b[1]),
      ),
    [publicaciones],
  );

  const filteredCom = useMemo(() => {
    const q = query.trim().toLowerCase();
    return comunicaciones.filter((c) => {
      if (clubFiltro && c.guarderiaId !== clubFiltro) return false;
      if (q && !c.titulo.toLowerCase().includes(q) && !(c.texto ?? '').toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [comunicaciones, query, clubFiltro]);

  const filteredPub = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicaciones.filter((p) => {
      if (clubFiltro && p.guarderiaId !== clubFiltro) return false;
      if (q && !(p.ubicacion ?? '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [publicaciones, query, clubFiltro]);

  // El marketplace no es de ningún club: el filtro por club no aplica acá.
  const filteredRep = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reportadas;
    return reportadas.filter((r) =>
      [r.titulo, r.duenoNombre, r.ubicacion, r.etiquetaTipo]
        .filter(Boolean)
        .some((campo) => campo!.toLowerCase().includes(q)),
    );
  }, [reportadas, query]);

  const onTabChange = (t: Tab) => {
    setTab(t);
    escribirTabEnUrl(t, 'comunicaciones');
    setQuery('');
    setClubFiltro('');
  };

  const onDeleted = () => {
    setDetail(null);
    router.refresh();
  };

  const clubes = tab === 'comunicaciones' ? clubesCom : clubesPub;

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="border-line-soft bg-foam flex w-fit gap-1 rounded-[14px] border p-1">
        {(
          [
            {
              id: 'comunicaciones',
              label: 'Comunicaciones',
              icon: MessageSquare,
              count: comunicaciones.length,
            },
            {
              id: 'publicaciones',
              label: 'Publicaciones',
              icon: Newspaper,
              count: publicaciones.length,
            },
            {
              id: 'reportes',
              label: 'Denunciadas',
              icon: Flag,
              count: reportadas.length,
            },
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
            <span
              className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                tab === id ? 'bg-white/20 text-white' : 'bg-teal-tint text-primary'
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className={inputCls}
          placeholder={
            tab === 'comunicaciones'
              ? 'Buscar por título o contenido…'
              : tab === 'publicaciones'
                ? 'Buscar por ubicación…'
                : 'Buscar por título, dueño o ubicación…'
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {/* El marketplace no pertenece a un club: el filtro no tendría qué listar. */}
        {tab !== 'reportes' && (
          <select
            className={`${inputCls} sm:max-w-xs`}
            value={clubFiltro}
            onChange={(e) => setClubFiltro(e.target.value)}
          >
            <option value="">Todos los clubes</option>
            {clubes.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setClubFiltro('');
          }}
          title="Limpiar filtros"
          className="border-line-soft hover:bg-teal-wash text-ink-muted/85 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border"
        >
          <FilterX className="h-4 w-4" />
        </button>
      </div>

      {/* Lista */}
      {tab === 'comunicaciones' &&
        (filteredCom.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<MessageSquare className="h-7 w-7 opacity-40" />}
              text={
                comunicaciones.length === 0 ? 'No hay comunicaciones de clubes.' : 'Sin resultados.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCom.map((c) => (
              <ComunicacionCard
                key={c.id}
                c={c}
                onDeleted={onDeleted}
                onView={() => setDetail({ kind: 'comunicacion', item: c })}
              />
            ))}
          </div>
        ))}

      {tab === 'publicaciones' &&
        (filteredPub.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<Newspaper className="h-7 w-7 opacity-40" />}
              text={
                publicaciones.length === 0 ? 'No hay publicaciones de clubes.' : 'Sin resultados.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPub.map((p) => (
              <PublicacionCard
                key={p.id}
                p={p}
                onDeleted={onDeleted}
                onView={() => setDetail({ kind: 'publicacion', item: p })}
              />
            ))}
          </div>
        ))}

      {tab === 'reportes' &&
        (filteredRep.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<Flag className="h-7 w-7 opacity-40" />}
              text={
                reportadas.length === 0
                  ? 'Nadie denunció ninguna publicación del marketplace.'
                  : 'Sin resultados.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRep.map((r) => (
              <ReportadaCard key={`${r.tipo}:${r.refId}`} r={r} onDone={onDeleted} />
            ))}
          </div>
        ))}

      {/* Modal de detalle */}
      {detail?.kind === 'comunicacion' && (
        <ComunicacionDetailModal
          c={detail.item}
          onClose={() => setDetail(null)}
          onDeleted={onDeleted}
        />
      )}
      {detail?.kind === 'publicacion' && (
        <PublicacionDetailModal
          p={detail.item}
          onClose={() => setDetail(null)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  );
}

// ─── Cards ───────────────────────────────────────────────────────────────────

function Thumbnails({ urls }: { urls: string[] }) {
  if (urls.length === 0) return null;
  const visible = urls.slice(0, 3);
  const extra = urls.length - visible.length;
  return (
    <div className="mt-3 flex gap-1.5">
      {visible.map((url, i) => (
        <div
          key={url}
          className="bg-foam relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="h-full w-full object-cover" />
          {i === visible.length - 1 && extra > 0 && (
            <div className="bg-deep/45 absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
              +{extra}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ComunicacionCard({
  c,
  onDeleted,
  onView,
}: {
  c: ComunicacionClub;
  onDeleted: () => void;
  onView: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const categoria = c.categoria ? CATEGORIA_LABELS[c.categoria] : null;
  const tipo = TIPO_COM_LABELS[c.tipo] ?? TIPO_COM_LABELS.socios;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteComunicacionClubAction(c.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Comunicación eliminada.');
        onDeleted();
      }
    });
  };

  return (
    <article className="rounded-card shadow-marea bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2">
            <span className="bg-teal-tint text-primary inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
              {c.guarderiaName}
            </span>
          </div>
          <h3 className="text-deep text-base font-bold">{c.titulo}</h3>
          {c.texto && <p className="text-ink-muted mt-1 line-clamp-2 text-sm">{c.texto}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {categoria && (
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${categoria.cls}`}
              >
                {categoria.label}
              </span>
            )}
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tipo.cls}`}
            >
              {tipo.label}
            </span>
            {!c.publicar && (
              <span className="bg-foam text-ink-muted inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
                Borrador
              </span>
            )}
            {c.imagenUrls.length > 0 && (
              <span className="bg-foam text-ink-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                <ImageIcon className="h-3 w-3" />
                {c.imagenUrls.length}
              </span>
            )}
          </div>
          <Thumbnails urls={c.imagenUrls} />
        </div>
        <div className="text-ink-muted/85 flex shrink-0 items-center gap-1 text-xs">
          <Calendar className="h-3.5 w-3.5" />
          {formatArgentinaDate(c.fecha)}
        </div>
      </div>

      <div className="border-line-faint mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-ink-muted text-xs">Por: {c.autorNombre ?? '—'}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onView}
            className="border-line-soft hover:bg-teal-wash text-ink-muted flex items-center gap-1.5 rounded-[12px] border px-3 py-1.5 text-xs font-semibold"
          >
            <Eye className="h-3.5 w-3.5" />
            Ver
          </button>
          <DeleteInline
            confirmDelete={confirmDelete}
            pending={pending}
            onRequest={() => setConfirmDelete(true)}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        </div>
      </div>
    </article>
  );
}

function PublicacionCard({
  p,
  onDeleted,
  onView,
}: {
  p: PublicacionClub;
  onDeleted: () => void;
  onView: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const tipo = TIPO_PUB_LABELS[p.tipo] ?? { label: p.tipo, cls: 'bg-foam text-ink-muted' };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deletePublicacionClubAction(p.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Publicación eliminada.');
        onDeleted();
      }
    });
  };

  const medidas =
    p.eslora || p.manga
      ? [p.eslora && `Eslora ${p.eslora}`, p.manga && `Manga ${p.manga}`]
          .filter(Boolean)
          .join(' · ') + ` ${p.unidadMetraje}`
      : null;

  return (
    <article className="rounded-card shadow-marea bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2">
            <span className="bg-teal-tint text-primary inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
              {p.guarderiaName}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tipo.cls}`}
            >
              {tipo.label}
            </span>
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                p.estado === 'publicada' ? 'bg-success-bg text-success' : 'bg-foam text-ink-muted'
              }`}
            >
              {p.estado === 'publicada' ? 'Publicada' : 'Borrador'}
            </span>
            {p.imagenUrls.length > 0 && (
              <span className="bg-foam text-ink-muted inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                <ImageIcon className="h-3 w-3" />
                {p.imagenUrls.length}
              </span>
            )}
          </div>
          {p.ubicacion && (
            <p className="text-nav-ink mt-2 flex items-center gap-1 text-sm">
              <Anchor className="text-ink-muted/60 h-3.5 w-3.5" />
              {p.ubicacion}
            </p>
          )}
          {medidas && <p className="text-ink-muted/85 mt-1 text-xs">{medidas}</p>}
          <Thumbnails urls={p.imagenUrls} />
        </div>
        <div className="text-ink-muted/85 flex shrink-0 items-center gap-1 text-xs">
          <Calendar className="h-3.5 w-3.5" />
          {formatArgentinaDate(p.createdAt)}
        </div>
      </div>

      <div className="border-line-faint mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-ink-muted text-xs">
          <Users className="mr-0.5 inline h-3 w-3" />
          {p.autorNombre ?? '—'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onView}
            className="border-line-soft hover:bg-teal-wash text-ink-muted flex items-center gap-1.5 rounded-[12px] border px-3 py-1.5 text-xs font-semibold"
          >
            <Eye className="h-3.5 w-3.5" />
            Ver
          </button>
          <DeleteInline
            confirmDelete={confirmDelete}
            pending={pending}
            onRequest={() => setConfirmDelete(true)}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        </div>
      </div>
    </article>
  );
}

// ─── Modales de detalle ───────────────────────────────────────────────────────

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 py-8">
      <div className="rounded-modal w-full max-w-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
              {title}
            </h2>
            {subtitle && <p className="text-ink-muted/85 mt-0.5 text-sm">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="border-line-soft border-t" />
        <div className="space-y-5 p-6">{children}</div>
        <div className="border-line-soft flex items-center justify-between border-t p-6">
          {footer}
        </div>
      </div>
    </div>
  );
}

function ImageGrid({ urls }: { urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <div>
      <p className="text-nav-ink mb-2 text-sm font-semibold">Imágenes</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {urls.map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="block">
            <div className="bg-foam aspect-video overflow-hidden rounded-[12px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt=""
                className="h-full w-full object-cover transition-opacity hover:opacity-90"
              />
            </div>
          </a>
        ))}
      </div>
      <p className="text-ink-muted/60 mt-1 text-xs">
        Click en una imagen para verla en tamaño completo
      </p>
    </div>
  );
}

function ComunicacionDetailModal({
  c,
  onClose,
  onDeleted,
}: {
  c: ComunicacionClub;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const categoria = c.categoria ? CATEGORIA_LABELS[c.categoria] : null;
  const tipo = TIPO_COM_LABELS[c.tipo] ?? TIPO_COM_LABELS.socios;

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteComunicacionClubAction(c.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Comunicación eliminada.');
        onDeleted();
      }
    });
  };

  return (
    <ModalShell
      title={c.titulo}
      subtitle={c.guarderiaName}
      onClose={onClose}
      footer={
        <DeleteInline
          confirmDelete={confirmDelete}
          pending={pending}
          onRequest={() => setConfirmDelete(true)}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      }
    >
      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        {categoria && (
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${categoria.cls}`}
          >
            {categoria.label}
          </span>
        )}
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tipo.cls}`}>
          {tipo.label}
        </span>
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            c.publicar ? 'bg-success-bg text-success' : 'bg-foam text-ink-muted'
          }`}
        >
          {c.publicar ? 'Publicada' : 'Borrador'}
        </span>
      </div>

      {/* Texto */}
      {c.texto && (
        <div>
          <p className="text-nav-ink mb-1 text-sm font-semibold">Contenido</p>
          <p className="text-nav-ink text-sm whitespace-pre-wrap">{c.texto}</p>
        </div>
      )}

      {/* Imágenes */}
      <ImageGrid urls={c.imagenUrls} />

      {/* Meta */}
      <div className="text-ink-muted/85 flex flex-wrap gap-x-6 gap-y-1 text-xs">
        <span>Por: {c.autorNombre ?? '—'}</span>
        <span>Fecha: {formatArgentinaDate(c.fecha)}</span>
      </div>
    </ModalShell>
  );
}

function PublicacionDetailModal({
  p,
  onClose,
  onDeleted,
}: {
  p: PublicacionClub;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const tipo = TIPO_PUB_LABELS[p.tipo] ?? { label: p.tipo, cls: 'bg-foam text-ink-muted' };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deletePublicacionClubAction(p.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Publicación eliminada.');
        onDeleted();
      }
    });
  };

  const formatPrecio = (v: string | null) => (v ? `$${Number(v).toLocaleString('es-AR')}` : null);

  return (
    <ModalShell
      title={`${tipo.label} — ${p.guarderiaName}`}
      subtitle={p.ubicacion ?? undefined}
      onClose={onClose}
      footer={
        <DeleteInline
          confirmDelete={confirmDelete}
          pending={pending}
          onRequest={() => setConfirmDelete(true)}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      }
    >
      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tipo.cls}`}>
          {tipo.label}
        </span>
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            p.estado === 'publicada' ? 'bg-success-bg text-success' : 'bg-foam text-ink-muted'
          }`}
        >
          {p.estado === 'publicada' ? 'Publicada' : 'Borrador'}
        </span>
      </div>

      {/* Medidas y precios */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {p.eslora && <DetailField label="Eslora" value={`${p.eslora} ${p.unidadMetraje}`} />}
        {p.manga && <DetailField label="Manga" value={`${p.manga} ${p.unidadMetraje}`} />}
        {formatPrecio(p.precio) && (
          <DetailField label="Precio/mes" value={formatPrecio(p.precio)!} />
        )}
        {formatPrecio(p.expensas) && (
          <DetailField label="Expensas" value={formatPrecio(p.expensas)!} />
        )}
      </div>

      {/* Servicios */}
      {p.servicios.length > 0 && (
        <div>
          <p className="text-nav-ink mb-2 text-sm font-semibold">Servicios</p>
          <div className="flex flex-wrap gap-1.5">
            {p.servicios.map((s) => (
              <span
                key={s}
                className="bg-foam text-ink-muted rounded-full px-2 py-0.5 text-xs font-medium"
              >
                {SERVICIO_LABELS[s] ?? s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Imágenes */}
      <ImageGrid urls={p.imagenUrls} />

      {/* Meta */}
      <div className="text-ink-muted/85 flex flex-wrap gap-x-6 gap-y-1 text-xs">
        <span>Por: {p.autorNombre ?? '—'}</span>
        <span>Fecha: {formatArgentinaDate(p.createdAt)}</span>
      </div>
    </ModalShell>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-foam rounded-[12px] p-3">
      <p className="text-ink-muted/85 text-xs">{label}</p>
      <p className="text-ink mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  );
}

// ─── DeleteInline ─────────────────────────────────────────────────────────────

function DeleteInline({
  confirmDelete,
  pending,
  onRequest,
  onCancel,
  onConfirm,
}: {
  confirmDelete: boolean;
  pending: boolean;
  onRequest: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!confirmDelete) {
    return (
      <button
        type="button"
        onClick={onRequest}
        disabled={pending}
        className="flex items-center gap-1.5 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Eliminar
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-ink-muted text-xs">¿Eliminar?</span>
      <button
        type="button"
        onClick={onConfirm}
        disabled={pending}
        className="bg-danger hover:bg-danger/90 rounded-[12px] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
      >
        {pending ? 'Eliminando…' : 'Sí'}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="border-line-soft hover:bg-teal-wash text-ink-muted rounded-[12px] border px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
      >
        No
      </button>
    </div>
  );
}

// ─── Marketplace: publicación denunciada ─────────────────────────────────────
//
// Una tarjeta por publicación, con todas sus denuncias adentro: lo que hay que
// decidir es si la publicación se baja, no si cada denuncia tiene razón.

function ReportadaCard({ r, onDone }: { r: PublicacionReportada; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [confirmDescartar, setConfirmDescartar] = useState(false);

  // Sin título no hay publicación: la denuncia quedó huérfana porque el dueño
  // la borró desde la app.
  const existe = r.titulo !== null;
  const pausada = r.estado === 'pausada';

  const pausar = () =>
    startTransition(async () => {
      const res = await pausarPublicacionReportadaAction({ tipo: r.tipo, id: r.refId });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Publicación pausada: ya no aparece en la app.');
      onDone();
    });

  const descartar = () =>
    startTransition(async () => {
      const res = await descartarReportesAction({ tipo: r.tipo, refId: r.refId });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.borrados === 1 ? 'Denuncia descartada.' : `${res.borrados} denuncias descartadas.`,
      );
      setConfirmDescartar(false);
      onDone();
    });

  return (
    <article className="rounded-card shadow-marea bg-white p-4">
      <div className="flex gap-3">
        <div className="bg-foam flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px]">
          {r.imagenUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.imagenUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="text-ink-muted h-5 w-5 opacity-40" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-ink truncate text-sm font-bold">
              {r.titulo ?? 'Publicación eliminada'}
            </h3>

            <span className="bg-danger-bg text-danger rounded-full px-2 py-0.5 text-xs font-semibold">
              {r.denuncias.length === 1 ? '1 denuncia' : `${r.denuncias.length} denuncias`}
            </span>

            {!existe ? (
              <span className="bg-foam text-ink-muted rounded-full px-2 py-0.5 text-xs font-semibold">
                Ya no existe
              </span>
            ) : pausada ? (
              <span className="bg-warning-bg text-warning rounded-full px-2 py-0.5 text-xs font-semibold">
                Pausada
              </span>
            ) : r.vencida ? (
              <span className="bg-foam text-ink-muted rounded-full px-2 py-0.5 text-xs font-semibold">
                Vencida
              </span>
            ) : (
              <span className="bg-success-bg text-success rounded-full px-2 py-0.5 text-xs font-semibold">
                Visible
              </span>
            )}
          </div>

          <p className="text-ink-muted mt-1 text-xs">
            {[
              r.etiquetaTipo,
              r.precio,
              r.ubicacion,
              r.duenoNombre ? `Publicada por ${r.duenoNombre}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'Sin datos de la publicación.'}
          </p>
        </div>
      </div>

      {/* Las denuncias: lo que hay que leer para decidir. */}
      <ul className="divide-line-faint mt-3 divide-y">
        {r.denuncias.map((d) => (
          <li key={d.id} className="py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
                {MOTIVO_REPORTE_LABELS[d.motivo] ?? d.motivo}
              </span>
              <span className="text-ink-muted text-xs">
                {d.reportanteNombre ?? 'Usuario'} · {formatArgentinaDate(d.createdAt)}
              </span>
            </div>
            {d.comentario && <p className="text-ink mt-1 text-sm">{d.comentario}</p>}
          </li>
        ))}
      </ul>

      <div className="border-line-faint mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        {existe && (
          <a
            href={`/publicacion/${r.tipo}/${r.refId}`}
            target="_blank"
            rel="noreferrer"
            className="border-line-strong text-nav-ink hover:bg-teal-wash flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
          >
            <Eye className="h-3.5 w-3.5" />
            Ver publicación
          </a>
        )}

        {existe && !pausada && (
          <button
            type="button"
            onClick={pausar}
            disabled={pending}
            className="border-line-strong text-nav-ink hover:bg-teal-wash flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
          >
            <PauseCircle className="h-3.5 w-3.5" />
            Pausar publicación
          </button>
        )}

        {confirmDescartar ? (
          <div className="flex items-center gap-2">
            <span className="text-ink-muted text-xs">
              {r.denuncias.length === 1 ? '¿Descartar la denuncia?' : '¿Descartar todas?'}
            </span>
            <button
              type="button"
              onClick={descartar}
              disabled={pending}
              className="bg-deep hover:bg-deep/90 rounded-[12px] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {pending ? 'Descartando…' : 'Sí'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDescartar(false)}
              disabled={pending}
              className="border-line-soft hover:bg-teal-wash text-ink-muted rounded-[12px] border px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
            >
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDescartar(true)}
            disabled={pending}
            className="text-ink-muted hover:bg-teal-wash rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
          >
            Descartar sin pausar
          </button>
        )}
      </div>
    </article>
  );
}
