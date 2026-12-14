'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  FilterX,
  Globe,
  MousePointerClick,
  Plus,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';

import {
  createPlatformNotificacionAction,
  deletePlatformNotificacionAction,
  type PlatformNotificacionInput,
} from '@/app/actions/super-admin/notificaciones';
import { normalizarBusqueda } from '@/lib/buscador';
import { formatArgentinaDate, formatArgentinaDateTime, todayArg } from '@/lib/dates';
import { EmptyState } from '@/components/shared/empty-state';
import { TURNOS, TURNO_LABELS, type Turno } from './turnos';

export type NotificacionAudiencia =
  | 'todos'
  | 'con_club'
  | 'sin_club'
  | 'plan_esencial'
  | 'plan_premium'
  | 'plan_elite';
export type NotificacionEstado = 'pendiente' | 'enviada' | 'fallida';

export type PlatformNotificacion = {
  id: string;
  titulo: string;
  cuerpo: string;
  audiencia: NotificacionAudiencia;
  estado: NotificacionEstado;
  error: string | null;
  enviadoEn: string | null;
  /** Horario de envío elegido, o null si salió (o sale) en el acto. */
  programadaPara: string | null;
  /** Sellado al empezar a despachar. Si está y sigue 'pendiente', se cortó. */
  intentoIniciadoEn: string | null;
  createdAt: string;
  autor: string | null;
};

export type PushStats = {
  total: number;
  leidas: number;
  clickeadas: number;
};

const AUDIENCIA_LABELS: Record<NotificacionAudiencia, string> = {
  todos: 'Todos los usuarios',
  con_club: 'Solo los que tienen club',
  sin_club: 'Solo los que usan la app sin club',
  plan_esencial: 'Solo plan Esencial',
  plan_premium: 'Solo plan Premium',
  plan_elite: 'Solo plan Élite',
};

const AUDIENCIA_OPCIONES: NotificacionAudiencia[] = [
  'todos',
  'con_club',
  'sin_club',
  'plan_esencial',
  'plan_premium',
  'plan_elite',
];

const ESTADO_LABELS: Record<NotificacionEstado, { label: string; cls: string }> = {
  pendiente: { label: 'Pendiente', cls: 'bg-warning-bg text-warning' },
  enviada: { label: 'Enviada', cls: 'bg-success-bg text-success' },
  fallida: { label: 'Fallida', cls: 'bg-danger-bg text-danger' },
};

const inputCls =
  'h-11 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

/**
 * Una notificación programada vive en estado 'pendiente' hasta que sale, pero
 * no es lo mismo que una pendiente por error: está esperando su turno. Se
 * distinguen mirando si el horario elegido todavía no llegó.
 */
function estaProgramada(n: PlatformNotificacion): boolean {
  if (n.estado !== 'pendiente' || !n.programadaPara) return false;
  if (n.intentoIniciadoEn) return false;
  return new Date(n.programadaPara).getTime() > Date.now();
}

/**
 * Se empezó a despachar y nunca se supo cómo terminó: el proceso se cortó
 * después de reservarla (timeout, deploy, crash). No se reintenta a propósito
 * — algunos push pueden haber salido y reintentar los duplicaría.
 */
function estaInterrumpida(n: PlatformNotificacion): boolean {
  return n.estado === 'pendiente' && Boolean(n.intentoIniciadoEn);
}

type ModalState = { mode: 'create' } | null;

export function PlatformNotificacionesClient({
  notificaciones,
  pushStats,
}: {
  notificaciones: PlatformNotificacion[];
  pushStats: PushStats;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState<ModalState>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = notificaciones.length;
    const programadas = notificaciones.filter(estaProgramada).length;
    // "Pendientes" son las que deberían haber salido y no salieron; las que
    // esperan su turno o quedaron interrumpidas se cuentan aparte para no
    // leerse como un problema del mismo tipo.
    const pendientes = notificaciones.filter(
      (n) => n.estado === 'pendiente' && !estaProgramada(n) && !estaInterrumpida(n),
    ).length;
    const enviadas = notificaciones.filter((n) => n.estado === 'enviada').length;
    // Las interrumpidas se suman a fallidas en el contador: para el que mira, es
    // "esto no salió como esperaba y hay que revisarlo". El detalle se ve en la
    // tarjeta, que las distingue.
    const fallidas =
      notificaciones.filter((n) => n.estado === 'fallida').length +
      notificaciones.filter(estaInterrumpida).length;
    return { total, programadas, pendientes, enviadas, fallidas };
  }, [notificaciones]);

  const filtered = useMemo(() => {
    const q = normalizarBusqueda(query.trim());
    if (!q) return notificaciones;
    return notificaciones.filter(
      (n) =>
        normalizarBusqueda(n.titulo).includes(q) ||
        normalizarBusqueda(n.cuerpo).includes(q) ||
        normalizarBusqueda(AUDIENCIA_LABELS[n.audiencia]).includes(q),
    );
  }, [notificaciones, query]);

  return (
    <div>
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Notificaciones</h1>
          <p className="page-subtitle mt-1">
            Push y alertas a usuarios de la app mobile, a nivel plataforma
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ mode: 'create' })}
          className="bg-primary hover:bg-primary-hover flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nueva notificación
        </button>
      </header>

      <div className="rounded-card bg-teal-tint mb-6 p-4">
        <div className="flex gap-3">
          <Bell className="text-primary h-5 w-5 shrink-0" />
          <div className="text-primary text-sm">
            <p className="font-semibold">Cómo funcionan</p>
            <p className="mt-0.5">
              La notificación llega a los usuarios de la audiencia que tengan la app mobile
              instalada y hayan dado permiso de notificaciones. Podés enviarla{' '}
              <span className="font-semibold">en el momento</span> o{' '}
              <span className="font-semibold">programarla</span> para un día y un turno (mañana
              8:00, tarde 14:00 o noche 20:00).{' '}
              <span className="font-semibold">Cada notificación sale una sola vez</span>: al
              despacharla queda marcada y nadie la vuelve a tomar.
            </p>
            <p className="mt-1.5">Qué significa cada etiqueta:</p>
            <ul className="mt-1 space-y-0.5">
              <li>
                <span className="font-semibold">Programada</span> — está esperando su turno. Va a
                salir ese día a esa hora.
              </li>
              <li>
                <span className="font-semibold">Pendiente</span> — quedó en la cola sin salir (por
                ejemplo, el envío inmediato no llegó a arrancar). Sale en la próxima revisión de la
                cola, que es a las 8, a las 14 o a las 20.
              </li>
              <li>
                <span className="font-semibold">Enviada</span> — ya salió.
              </li>
              <li>
                <span className="font-semibold">Fallida</span> — se intentó y los push fueron
                rechazados. No se vuelve a intentar: hay que ver el error y cargarla de nuevo.
              </li>
              <li>
                <span className="font-semibold">Interrumpida</span> — el envío se cortó a mitad de
                camino y no se sabe cuántos salieron. No se vuelve a intentar, para no mandarle la
                misma push dos veces a la misma persona.
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard icon={<Bell className="h-5 w-5" />} label="Total" value={stats.total} />
        <StatCard
          icon={<CalendarClock className="h-5 w-5" />}
          label="Programadas"
          value={stats.programadas}
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          label="Pendientes"
          value={stats.pendientes}
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Enviadas"
          value={stats.enviadas}
        />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Fallidas"
          value={stats.fallidas}
        />
      </div>

      <p className="mb-2 text-xs font-semibold text-gray-400">
        Engagement — notificaciones transaccionales (app mobile)
      </p>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Bell className="h-5 w-5" />}
          label="Total enviadas"
          value={pushStats.total}
        />
        <StatCard icon={<Eye className="h-5 w-5" />} label="Leídas" value={pushStats.leidas} />
        <StatCard
          icon={<MousePointerClick className="h-5 w-5" />}
          label="Tocadas"
          value={pushStats.clickeadas}
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Tasa de toque"
          value={
            pushStats.total > 0
              ? `${((pushStats.clickeadas / pushStats.total) * 100).toFixed(1)}%`
              : '—'
          }
        />
      </div>

      <div className="mb-6 flex items-center gap-3">
        <input
          className={inputCls}
          placeholder="Buscar por título, cuerpo o guardería…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setQuery('')}
          title="Limpiar búsqueda"
          className="border-line-soft hover:bg-teal-wash flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border text-gray-500"
        >
          <FilterX className="h-4 w-4" />
        </button>
      </div>

      {globalError && (
        <div className="border-danger/20 bg-danger-bg text-danger mb-4 rounded-[14px] border px-3 py-2 text-sm">
          {globalError}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<Bell className="h-7 w-7 opacity-40" />}
            text={
              notificaciones.length === 0
                ? 'Todavía no hay notificaciones cargadas.'
                : 'Sin resultados con esa búsqueda.'
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <NotificacionCard key={n.id} n={n} onError={setGlobalError} />
          ))}
        </div>
      )}

      {modal && (
        <NotificacionModal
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

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-card shadow-marea flex items-center gap-4 bg-white p-4">
      <div className="bg-foam text-sea flex h-10 w-10 items-center justify-center rounded-[14px]">
        {icon}
      </div>
      <div>
        <p className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
          {value}
        </p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function NotificacionCard({
  n,
  onError,
}: {
  n: PlatformNotificacion;
  onError: (msg: string | null) => void;
}) {
  const router = useRouter();
  const [deleting, startDelete] = useTransition();
  const programada = estaProgramada(n);
  const interrumpida = estaInterrumpida(n);
  const estado = ESTADO_LABELS[n.estado];

  const handleDelete = () => {
    const aviso = programada
      ? `¿Eliminar la notificación "${n.titulo}"? Está programada y todavía no salió, así que no se va a enviar.`
      : `¿Eliminar la notificación "${n.titulo}"?`;
    if (!confirm(aviso)) return;
    onError(null);
    startDelete(async () => {
      const res = await deletePlatformNotificacionAction(n.id);
      if (res.error) onError(res.error);
      else router.refresh();
    });
  };

  const audienciaLabel = AUDIENCIA_LABELS[n.audiencia];

  return (
    <article className={`rounded-card shadow-marea bg-white p-5 ${deleting ? 'opacity-50' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-deep text-base font-bold">{n.titulo}</h3>
          <p className="mt-1 text-sm whitespace-pre-line text-gray-600">{n.cuerpo}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {programada ? (
              <span className="bg-teal-tint text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                <CalendarClock className="h-3 w-3" />
                Programada para {formatArgentinaDateTime(n.programadaPara)}
              </span>
            ) : interrumpida ? (
              <span
                className="bg-warning-bg text-warning inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                title="El envío se cortó a mitad de camino. No se reintenta para no mandar la misma push dos veces."
              >
                <AlertTriangle className="h-3 w-3" />
                Interrumpida
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${estado.cls}`}
              >
                {estado.label}
              </span>
            )}
            <span className="bg-teal-tint text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
              <Globe className="h-3 w-3" />
              {audienciaLabel}
            </span>
          </div>
          {n.error && (
            <p className="bg-danger-bg text-danger mt-2 rounded-[12px] px-2 py-1 text-xs">
              <span className="font-semibold">Error:</span> {n.error}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 text-xs text-gray-500">
          <Calendar className="h-3.5 w-3.5" />
          {formatArgentinaDate(n.createdAt)}
        </div>
      </div>

      <div className="border-line-faint mt-4 flex items-center justify-between border-t pt-3">
        <p className="text-ink-muted text-xs">Por: {n.autor ?? '—'}</p>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          title="Eliminar notificación"
          className="flex items-center gap-1 rounded-full border border-red-200 bg-white px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eliminar
        </button>
      </div>
    </article>
  );
}

function NotificacionModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [titulo, setTitulo] = useState('');
  const [cuerpo, setCuerpo] = useState('');
  const [audiencia, setAudiencia] = useState<NotificacionAudiencia>('todos');
  const [programar, setProgramar] = useState(false);
  const [fecha, setFecha] = useState(todayArg());
  const [turno, setTurno] = useState<Turno>('manana');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    if (!titulo.trim()) {
      setError('El título es obligatorio.');
      return;
    }
    if (!cuerpo.trim()) {
      setError('El cuerpo es obligatorio.');
      return;
    }
    if (programar && !fecha) {
      setError('Elegí el día del envío.');
      return;
    }

    const input: PlatformNotificacionInput = {
      titulo: titulo.trim(),
      cuerpo: cuerpo.trim(),
      audiencia,
      ...(programar ? { programadaFecha: fecha, programadaTurno: turno } : {}),
    };

    startTransition(async () => {
      const res = await createPlatformNotificacionAction(input);
      if (res.error) setError(res.error);
      else onSaved();
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
            Nueva notificación
          </h2>
          <button
            onClick={onClose}
            className="hover:bg-foam rounded-full p-1 text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        <div className="space-y-4 overflow-y-auto p-6">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">Título</label>
            <input
              className={inputCls}
              placeholder="Aparece en la cabecera del push"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={200}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">Cuerpo</label>
            <textarea
              className={`${inputCls} h-28 py-3`}
              placeholder="Texto del mensaje"
              value={cuerpo}
              onChange={(e) => setCuerpo(e.target.value)}
              maxLength={2000}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">Audiencia</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AUDIENCIA_OPCIONES.map((a) => (
                <label
                  key={a}
                  className={`flex cursor-pointer items-center gap-2 rounded-[14px] border px-3 py-2.5 text-sm ${
                    audiencia === a
                      ? 'border-primary bg-teal-tint text-primary'
                      : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="audiencia"
                    className="accent-primary"
                    checked={audiencia === a}
                    onChange={() => setAudiencia(a)}
                  />
                  {AUDIENCIA_LABELS[a]}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">
              Cuándo enviarla
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-[14px] border px-3 py-2.5 text-sm ${
                  !programar
                    ? 'border-primary bg-teal-tint text-primary'
                    : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="cuando"
                  className="accent-primary"
                  checked={!programar}
                  onChange={() => setProgramar(false)}
                />
                Ahora
              </label>
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-[14px] border px-3 py-2.5 text-sm ${
                  programar
                    ? 'border-primary bg-teal-tint text-primary'
                    : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="cuando"
                  className="accent-primary"
                  checked={programar}
                  onChange={() => setProgramar(true)}
                />
                Programar
              </label>
            </div>
          </div>

          {programar && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">Día</label>
                <input
                  type="date"
                  className={inputCls}
                  value={fecha}
                  min={todayArg()}
                  onChange={(e) => setFecha(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">Turno</label>
                <select
                  className={inputCls}
                  value={turno}
                  onChange={(e) => setTurno(e.target.value as Turno)}
                >
                  {TURNOS.map((t) => (
                    <option key={t} value={t}>
                      {TURNO_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error && <p className="text-danger text-sm">{error}</p>}
        </div>

        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={pending || !titulo.trim() || !cuerpo.trim()}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending
              ? programar
                ? 'Programando…'
                : 'Enviando…'
              : programar
                ? 'Programar envío'
                : 'Enviar notificación'}
          </button>
        </div>
      </div>
    </div>
  );
}
