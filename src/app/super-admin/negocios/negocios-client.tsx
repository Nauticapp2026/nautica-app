'use client';

import { useCallback, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Check, FilterX, Ship, Trash2, UtensilsCrossed, Wrench } from 'lucide-react';
import { toast } from 'sonner';

import {
  aprobarRestauranteAction,
  aprobarServicioAction,
  eliminarRestauranteAction,
  eliminarServicioAction,
} from '@/app/actions/super-admin/negocios';
import { formatArgentinaDate } from '@/lib/dates';
import { EmptyState } from '@/components/shared/empty-state';
import { esAstillero } from '@/lib/marketplace/servicios-club';
import { escribirTabEnUrl, type NegociosTab } from '@/lib/tab-url';

export type NegocioRestaurante = {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: string;
  whatsapp: string | null;
  telefono: string | null;
  direccion: string | null;
  horarios: string | null;
  imagenUrls: string[];
  activo: boolean;
  aprobado: boolean;
  createdAt: string;
  ownerNombre: string | null;
  ownerEmail: string | null;
};

export type NegocioServicio = {
  id: string;
  nombreServicio: string;
  categoria: string;
  proveedorEmpresa: string;
  telefono: string;
  email: string | null;
  precioHora: string | null;
  descripcion: string | null;
  aprobado: boolean;
  createdAt: string;
  ownerNombre: string | null;
  ownerEmail: string | null;
};

const CATEGORIA_RESTAURANTE_LABELS: Record<string, string> = {
  restaurant: 'Restaurant',
  parrilla: 'Parrilla',
  parador: 'Parador',
};

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

type Tab = NegociosTab;
type EstadoFiltro = 'pendientes' | 'aprobados' | 'todos';

export function NegociosClient({
  restaurantes,
  servicios,
  initialTab = 'restaurantes',
}: {
  restaurantes: NegocioRestaurante[];
  servicios: NegocioServicio[];
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState('');
  const [estado, setEstado] = useState<EstadoFiltro>('pendientes');

  // Los astilleros son servicios con categoría 'astilleros' (misma tabla), pero el cliente los
  // quiere en su propia pestaña: son negocios distintos de un taller o una gestoría.
  const soloServicios = useMemo(
    () => servicios.filter((s) => !esAstillero(s.categoria)),
    [servicios],
  );
  const soloAstilleros = useMemo(
    () => servicios.filter((s) => esAstillero(s.categoria)),
    [servicios],
  );

  const pendientesRest = restaurantes.filter((r) => !r.aprobado).length;
  const pendientesServ = soloServicios.filter((s) => !s.aprobado).length;
  const pendientesAstill = soloAstilleros.filter((s) => !s.aprobado).length;

  const filteredRest = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurantes.filter((r) => {
      if (estado === 'pendientes' && r.aprobado) return false;
      if (estado === 'aprobados' && !r.aprobado) return false;
      if (
        q &&
        !r.nombre.toLowerCase().includes(q) &&
        !(r.ownerNombre ?? '').toLowerCase().includes(q) &&
        !(r.ownerEmail ?? '').toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [restaurantes, query, estado]);

  const filtrarServ = useCallback(
    (lista: NegocioServicio[]) => {
      const q = query.trim().toLowerCase();
      return lista.filter((s) => {
        if (estado === 'pendientes' && s.aprobado) return false;
        if (estado === 'aprobados' && !s.aprobado) return false;
        if (
          q &&
          !s.nombreServicio.toLowerCase().includes(q) &&
          !s.proveedorEmpresa.toLowerCase().includes(q) &&
          !(s.ownerNombre ?? '').toLowerCase().includes(q) &&
          !(s.ownerEmail ?? '').toLowerCase().includes(q)
        )
          return false;
        return true;
      });
    },
    [query, estado],
  );

  const filteredServ = useMemo(() => filtrarServ(soloServicios), [filtrarServ, soloServicios]);
  const filteredAstill = useMemo(() => filtrarServ(soloAstilleros), [filtrarServ, soloAstilleros]);

  const onTabChange = (t: Tab) => {
    setTab(t);
    escribirTabEnUrl(t, 'restaurantes');
    setQuery('');
  };

  const onChanged = () => {
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="border-line-soft bg-foam flex w-fit gap-1 rounded-[14px] border p-1">
        {(
          [
            {
              id: 'restaurantes',
              label: 'Restaurantes',
              icon: UtensilsCrossed,
              count: pendientesRest,
            },
            { id: 'servicios', label: 'Servicios', icon: Wrench, count: pendientesServ },
            { id: 'astilleros', label: 'Astilleros', icon: Ship, count: pendientesAstill },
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
                tab === id ? 'bg-white/20 text-white' : 'bg-warning-bg text-warning'
              }`}
              title="Pendientes de aprobación"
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
          placeholder="Buscar por nombre, dueño o email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className={`${inputCls} sm:max-w-xs`}
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoFiltro)}
        >
          <option value="pendientes">Pendientes</option>
          <option value="aprobados">Aprobados</option>
          <option value="todos">Todos</option>
        </select>
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setEstado('pendientes');
          }}
          title="Limpiar filtros"
          className="border-line-soft hover:bg-teal-wash text-ink-muted/85 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border"
        >
          <FilterX className="h-4 w-4" />
        </button>
      </div>

      {/* Lista */}
      {tab === 'restaurantes' &&
        (filteredRest.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<UtensilsCrossed className="h-7 w-7 opacity-40" />}
              text={
                estado === 'pendientes'
                  ? 'No hay restaurantes pendientes de aprobación.'
                  : 'No hay restaurantes para mostrar.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRest.map((r) => (
              <RestauranteCard key={r.id} r={r} onChanged={onChanged} />
            ))}
          </div>
        ))}

      {tab === 'servicios' &&
        (filteredServ.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<Wrench className="h-7 w-7 opacity-40" />}
              text={
                estado === 'pendientes'
                  ? 'No hay servicios pendientes de aprobación.'
                  : 'No hay servicios para mostrar.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredServ.map((s) => (
              <ServicioCard key={s.id} s={s} onChanged={onChanged} />
            ))}
          </div>
        ))}

      {tab === 'astilleros' &&
        (filteredAstill.length === 0 ? (
          <div className="rounded-card shadow-marea bg-white">
            <EmptyState
              icon={<Ship className="h-7 w-7 opacity-40" />}
              text={
                estado === 'pendientes'
                  ? 'No hay astilleros pendientes de aprobación.'
                  : 'No hay astilleros para mostrar.'
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAstill.map((s) => (
              <ServicioCard key={s.id} s={s} onChanged={onChanged} />
            ))}
          </div>
        ))}
    </div>
  );
}

function EstadoBadge({ aprobado }: { aprobado: boolean }) {
  return aprobado ? (
    <span className="bg-success-bg text-success inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
      Aprobado
    </span>
  ) : (
    <span className="bg-warning-bg text-warning inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
      Pendiente
    </span>
  );
}

function RestauranteCard({ r, onChanged }: { r: NegocioRestaurante; onChanged: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleAprobar = () => {
    startTransition(async () => {
      const res = await aprobarRestauranteAction(r.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success(`"${r.nombre}" aprobado. Le avisamos al dueño por la app.`);
        onChanged();
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await eliminarRestauranteAction(r.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Restaurante eliminado.');
        onChanged();
      }
    });
  };

  return (
    <article className="rounded-card shadow-marea bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-deep text-base font-bold">{r.nombre}</h3>
          {r.descripcion && (
            <p className="text-ink-muted mt-1 line-clamp-2 text-sm">{r.descripcion}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="bg-teal-tint text-primary inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
              {CATEGORIA_RESTAURANTE_LABELS[r.categoria] ?? r.categoria}
            </span>
            <EstadoBadge aprobado={r.aprobado} />
            {!r.activo && (
              <span className="bg-foam text-ink-muted inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
                Desactivado por el dueño
              </span>
            )}
          </div>
          <div className="text-ink-muted mt-3 space-y-0.5 text-xs">
            {r.direccion && <p>Dirección: {r.direccion}</p>}
            {r.horarios && <p>Horarios: {r.horarios}</p>}
            {r.whatsapp && <p>WhatsApp: {r.whatsapp}</p>}
          </div>
          {r.imagenUrls.length > 0 && (
            <div className="mt-3 flex gap-2">
              {r.imagenUrls.slice(0, 4).map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${url}-${i}`}
                  src={url}
                  alt=""
                  className="h-14 w-14 rounded-[10px] object-cover"
                />
              ))}
            </div>
          )}
        </div>
        <div className="text-ink-muted/85 flex shrink-0 items-center gap-1 text-xs">
          <Calendar className="h-3.5 w-3.5" />
          {formatArgentinaDate(r.createdAt)}
        </div>
      </div>

      <div className="border-line-faint mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-ink-muted text-xs">
          Dueño: {r.ownerNombre ?? '—'}
          {r.ownerEmail ? ` · ${r.ownerEmail}` : ''}
        </p>
        <div className="flex items-center gap-2">
          {!r.aprobado && (
            <button
              type="button"
              onClick={handleAprobar}
              disabled={pending}
              className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {pending ? 'Aprobando…' : 'Aprobar'}
            </button>
          )}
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

function ServicioCard({ s, onChanged }: { s: NegocioServicio; onChanged: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleAprobar = () => {
    startTransition(async () => {
      const res = await aprobarServicioAction(s.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success(`"${s.nombreServicio}" aprobado. Le avisamos al dueño por la app.`);
        onChanged();
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await eliminarServicioAction(s.id);
      if (res.error) {
        toast.error(res.error);
        setConfirmDelete(false);
      } else {
        toast.success('Servicio eliminado.');
        onChanged();
      }
    });
  };

  return (
    <article className="rounded-card shadow-marea bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-deep text-base font-bold">{s.nombreServicio}</h3>
          <p className="text-ink-muted mt-0.5 text-sm">{s.proveedorEmpresa}</p>
          {s.descripcion && (
            <p className="text-ink-muted mt-1 line-clamp-2 text-sm">{s.descripcion}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="bg-teal-tint text-primary inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
              {s.categoria}
            </span>
            <EstadoBadge aprobado={s.aprobado} />
          </div>
          <div className="text-ink-muted mt-3 space-y-0.5 text-xs">
            <p>Teléfono: {s.telefono}</p>
            {s.email && <p>Email: {s.email}</p>}
            {s.precioHora && <p>Precio por hora: ${s.precioHora}</p>}
          </div>
        </div>
        <div className="text-ink-muted/85 flex shrink-0 items-center gap-1 text-xs">
          <Calendar className="h-3.5 w-3.5" />
          {formatArgentinaDate(s.createdAt)}
        </div>
      </div>

      <div className="border-line-faint mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-ink-muted text-xs">
          Dueño: {s.ownerNombre ?? '—'}
          {s.ownerEmail ? ` · ${s.ownerEmail}` : ''}
        </p>
        <div className="flex items-center gap-2">
          {!s.aprobado && (
            <button
              type="button"
              onClick={handleAprobar}
              disabled={pending}
              className="bg-primary hover:bg-primary/90 flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {pending ? 'Aprobando…' : 'Aprobar'}
            </button>
          )}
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
