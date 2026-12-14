'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Anchor,
  CalendarClock,
  ClipboardList,
  Droplet,
  FilterX,
  History,
  Plus,
  Settings,
  Ship,
  X,
} from 'lucide-react';

import {
  createTareaAction,
  deleteTareaAction,
  updateSolicitudLavadoEstadoAction,
  updateTareaAction,
  updateTareaEstadoAction,
  updateTareaOperarioAction,
} from '@/app/actions/tareas';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { formatArgentinaDate } from '@/lib/dates';
import {
  ESTADOS_SOLICITUD_LAVADO,
  ESTADOS_TAREA,
  ESTADOS_TAREA_TERMINALES,
  type EstadoSolicitudLavado,
  type EstadoTarea,
} from './constants';

// ─── Tipos ──────────────────────────────────────────────────────────────────

export type Tarea = {
  id: string;
  descripcion: string;
  nota: string | null;
  estado: EstadoTarea;
  fechaHora: string | null;
  createdAt: string;
  updatedAt: string;
  // true = barco en marina (marinero): el estado 'preparar' se rotula "Sale a navegar".
  esMarina: boolean;
  operarioId: string | null;
  operarioNombre: string | null;
  embarcacionId: string | null;
  embarcacionNombre: string | null;
  ubicacion: string | null;
  socioNombre: string | null;
  solicitudLavadoEstado: EstadoSolicitudLavado | null;
  solicitudDiaUso: string | null;
  solicitudUpdatedAt: string | null;
  salidaCancelada: boolean;
  yaLlego: boolean;
};

const ESTADO_SOLICITUD_LAVADO_LABEL: Record<EstadoSolicitudLavado, string> = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  lista: 'Lista',
  cancelada: 'Cancelada',
};

type OperarioOpt = { id: string; nombre: string; rol: 'operario' | 'marinero' };
type EmbarcacionOpt = { id: string; nombre: string };

// Mismo criterio que el Dashboard: cada persona se rotula con su rol para
// distinguir operarios (nave) de marineros (marina) en selects y filtros.
const ROL_STAFF_LABEL: Record<OperarioOpt['rol'], string> = {
  operario: 'Operario',
  marinero: 'Marinero',
};

function operarioOptLabel(o: OperarioOpt): string {
  return `${o.nombre} — ${ROL_STAFF_LABEL[o.rol]}`;
}

type Props = {
  tareas: Tarea[];
  operarios: OperarioOpt[];
  embarcaciones: EmbarcacionOpt[];
  canCreate: boolean;
  canEditAll: boolean;
  currentUserId: string;
  isOperario: boolean;
  isMarinero: boolean;
};

// ─── Constantes UI ──────────────────────────────────────────────────────────

type ColumnDef = {
  estado: EstadoTarea;
  label: string;
  icon: typeof Anchor;
  header: string; // bg class for header
  body: string; // bg class for body area
};

const COLUMNAS: ColumnDef[] = [
  {
    estado: 'salida_programada',
    label: 'Salida programada',
    icon: CalendarClock,
    header: 'bg-[#F5A623]',
    body: 'bg-[#FFF8E0]',
  },
  {
    estado: 'preparar',
    label: 'Sale a navegar',
    icon: Settings,
    header: 'bg-sea',
    body: 'bg-[#F4F8F8]',
  },
  {
    estado: 'navegando',
    label: 'Navegando',
    icon: Ship,
    header: 'bg-[#5C2188]',
    body: 'bg-[#F7F3FB]',
  },
  {
    estado: 'guardada',
    label: 'Guardada',
    icon: Anchor,
    header: 'bg-primary',
    body: 'bg-[#F1F6F6]',
  },
  {
    estado: 'lavado',
    label: 'Lavado',
    icon: Droplet,
    header: 'bg-[#024C7A]',
    body: 'bg-[#EFF4F9]',
  },
];

// El estado 'preparar' se rotula "Sale a navegar" en TODO el panel web (columna,
// card de conteo, tarjetas, selects, historial), sea marina o nave: pedido del
// cliente 2026-09-22, reafirmado el 2026-09-29 cuando lo vio como "Preparar" en
// un club de naves. La app mobile no cambia (sigue "Preparada"/"Preparar").
const ESTADO_LABEL: Record<EstadoTarea, string> = {
  salida_programada: 'Salida programada',
  preparar: 'Sale a navegar',
  navegando: 'Navegando',
  guardada: 'Guardada',
  lavado: 'Lavado',
};

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

const textareaCls =
  'w-full rounded-[12px] border border-line-strong bg-white px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

const TZ_AR = 'America/Argentina/Buenos_Aires';
const HISTORIAL_PAGE_SIZE = 20;

type HistorialItem = {
  id: string;
  tipo: 'Salida' | 'Lavado';
  embarcacionNombre: string | null;
  socioNombre: string | null;
  operarioNombre: string | null;
  horarioIso: string | null;
  cancelado: boolean;
  estadoLabel: string;
};

function fmtHora(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('es-AR', {
    timeZone: TZ_AR,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  // sv-SE da "YYYY-MM-DD HH:mm:ss" en la TZ pedida, tomamos los primeros 16 chars
  return d.toLocaleString('sv-SE', { timeZone: TZ_AR }).slice(0, 16).replace(' ', 'T');
}

// 'YYYY-MM-DD' → 'DD/MM'
function formatDiaUso(d: string): string {
  const [, month, day] = d.split('-');
  return `${day}/${month}`;
}

// ─── Card ───────────────────────────────────────────────────────────────────

function TareaCard({
  tarea,
  canEditAll,
  currentUserId,
  isOperario,
  dndEnabled,
  operarios,
  onEdit,
  onMoveEstado,
  busy,
  onDragStart,
  onDragEnd,
}: {
  tarea: Tarea;
  canEditAll: boolean;
  currentUserId: string;
  isOperario: boolean;
  dndEnabled: boolean;
  operarios: OperarioOpt[];
  onEdit: (t: Tarea) => void;
  onMoveEstado: (t: Tarea, destino: EstadoTarea) => void;
  busy: boolean;
  onDragStart: (t: Tarea) => void;
  onDragEnd: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [cancelando, setCancelando] = useState(false);
  const [motivoCancel, setMotivoCancel] = useState('');
  const [motivoError, setMotivoError] = useState<string | null>(null);

  const changeOperario = (opId: string) => {
    startTransition(async () => {
      const res = await updateTareaOperarioAction(tarea.id, opId || null);
      if (res.error) alert(res.error);
      else router.refresh();
    });
  };

  const changeEstadoLavado = (estado: EstadoSolicitudLavado) => {
    // Para cancelar pedimos el motivo en un modal — sino el socio recibe
    // un push genérico y no sabe por qué se canceló.
    if (estado === 'cancelada') {
      setMotivoCancel('');
      setMotivoError(null);
      setCancelando(true);
      return;
    }
    startTransition(async () => {
      const res = await updateSolicitudLavadoEstadoAction(tarea.id, estado);
      if (res.error) alert(res.error);
      else router.refresh();
    });
  };

  const confirmarCancelacion = () => {
    const motivo = motivoCancel.trim();
    if (!motivo) {
      setMotivoError('Indicá un motivo para que el socio sepa por qué se canceló.');
      return;
    }
    setMotivoError(null);
    startTransition(async () => {
      const res = await updateSolicitudLavadoEstadoAction(tarea.id, 'cancelada', motivo);
      if (res.error) {
        setMotivoError(res.error);
        return;
      }
      setCancelando(false);
      setMotivoCancel('');
      router.refresh();
    });
  };

  // Permisos por rol (alineados con server actions):
  // - Admin: hace todo.
  // - Operario: si la tarea es suya, puede mover estado y cambiar el estado
  //   de lavado. Si está sin asignar y es operario, puede tomarla (asignarse
  //   a sí mismo).
  const esMia = !!tarea.operarioId && tarea.operarioId === currentUserId;
  const sinAsignar = tarea.operarioId === null;
  // Estados terminales (guardada/lavado) lockean el cambio de estado para
  // todos, incluido admin. El server también lo valida.
  const esTerminal = ESTADOS_TAREA_TERMINALES.includes(tarea.estado);
  // El socio canceló la salida ANTES de que el barco navegara (todavía en
  // Salida programada o Preparar) — no tiene sentido "avanzarla", queda fija
  // hasta que desaparece del tablero al otro día. Si ya estaba Navegando
  // cuando canceló, el barco sí salió y "Mover a Guardada" sigue aplicando.
  const canceladaAntesDeZarpar =
    tarea.salidaCancelada && (tarea.estado === 'salida_programada' || tarea.estado === 'preparar');
  // Excepción marina (2026-09-22): en marina `preparar` es "sale a navegar",
  // la lancha ya está en el agua (y puede venir de una consolidación que borró
  // la tarea navegando anterior). Cancelada ahí, la única acción que tiene
  // sentido es marcarla Guardada, y alguien tiene que poder hacerlo. El server
  // valida lo mismo (updateTareaEstadoAction).
  const soloGuardada = canceladaAntesDeZarpar && tarea.estado === 'preparar' && tarea.esMarina;
  const cancelActiva = canceladaAntesDeZarpar && !soloGuardada;
  const puedeMoverEstado = !esTerminal && !cancelActiva && (canEditAll || (isOperario && esMia));
  const puedeCambiarOperario = canEditAll || (isOperario && sinAsignar);
  const puedeEditarLavado = canEditAll || (isOperario && esMia);

  // Sin arrastre en el caso "solo guardada": soltarla en Navegando fallaría en
  // el server. El select ofrece únicamente Guardada.
  const draggable = puedeMoverEstado && !soloGuardada && dndEnabled;

  return (
    <div
      draggable={draggable}
      onDragStart={() => draggable && onDragStart(tarea)}
      onDragEnd={onDragEnd}
      // Solo el admin edita la tarea desde el modal. El operario opera
      // únicamente vía los selects del card (su rol no incluye editar
      // descripción/nota/embarcación).
      onClick={canEditAll ? () => onEdit(tarea) : undefined}
      className={`${canEditAll ? 'cursor-pointer' : ''} shadow-marea rounded-[16px] bg-white p-3 transition-opacity ${canEditAll ? 'hover:shadow-marea-lift' : ''} ${busy ? 'opacity-60' : ''}`}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <p className="text-ink-muted truncate text-xs font-medium">{tarea.socioNombre ?? '—'}</p>
        {tarea.estado !== 'lavado' && (
          <span className="text-ink-muted/85 shrink-0 text-xs">{fmtHora(tarea.fechaHora)}</span>
        )}
      </div>

      <p className="text-base font-bold" style={{ color: 'var(--ink)' }}>
        {tarea.embarcacionNombre ?? 'Sin embarcación'}
      </p>

      {tarea.salidaCancelada && (
        <span className="bg-danger-bg text-danger mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold">
          Cancelada
        </span>
      )}

      {!tarea.salidaCancelada && tarea.yaLlego && (
        <span className="bg-success-bg text-success mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold">
          Ya llegó
        </span>
      )}

      {tarea.ubicacion && <p className="text-ink-muted/85 mt-0.5 text-xs">{tarea.ubicacion}</p>}

      {tarea.estado === 'lavado' && tarea.solicitudDiaUso && (
        <div className="text-primary mt-1 flex items-center gap-1 text-xs font-medium">
          <CalendarClock className="h-3 w-3 shrink-0" />
          <span>Para el {formatDiaUso(tarea.solicitudDiaUso)}</span>
        </div>
      )}

      {(tarea.descripcion || tarea.nota) && (
        <div className="text-ink-muted mt-2 flex items-start gap-1.5 text-xs">
          <ClipboardList className="text-ink-muted/60 mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="line-clamp-2">{tarea.descripcion || tarea.nota}</span>
        </div>
      )}

      <div className="mt-3 space-y-2" onClick={(e) => e.stopPropagation()}>
        <select
          className="border-line-strong text-ink focus:border-primary h-8 w-full rounded-[12px] border bg-white px-2 text-xs focus:outline-none"
          value={tarea.operarioId ?? ''}
          onChange={(e) => changeOperario(e.target.value)}
          disabled={!puedeCambiarOperario || pending}
        >
          <option value="">Sin asignar</option>
          {/* Admin ve a todos los operarios; operario solo se ve a sí mismo. */}
          {(canEditAll ? operarios : operarios.filter((o) => o.id === currentUserId)).map((o) => (
            <option key={o.id} value={o.id}>
              {operarioOptLabel(o)}
            </option>
          ))}
        </select>
        {!esTerminal && !cancelActiva && (
          <select
            className="border-line-strong text-primary focus:border-primary h-8 w-full rounded-[12px] border bg-white px-2 text-xs focus:outline-none"
            value=""
            onChange={(e) => {
              const dest = e.target.value as EstadoTarea;
              if (dest) onMoveEstado(tarea, dest);
            }}
            disabled={!puedeMoverEstado || pending}
          >
            <option value="">Mover a…</option>
            {(soloGuardada
              ? (['guardada'] as EstadoTarea[])
              : ESTADOS_TAREA.filter((e) => e !== tarea.estado)
            ).map((e) => (
              <option key={e} value={e}>
                {ESTADO_LABEL[e]}
              </option>
            ))}
          </select>
        )}
        {tarea.estado === 'lavado' && tarea.solicitudLavadoEstado && (
          <select
            className="border-line-strong text-primary focus:border-primary h-8 w-full rounded-[12px] border bg-white px-2 text-xs focus:outline-none"
            value={tarea.solicitudLavadoEstado}
            onChange={(e) => changeEstadoLavado(e.target.value as EstadoSolicitudLavado)}
            disabled={!puedeEditarLavado || pending}
          >
            {ESTADOS_SOLICITUD_LAVADO.map((e) => (
              <option key={e} value={e}>
                {ESTADO_SOLICITUD_LAVADO_LABEL[e]}
              </option>
            ))}
          </select>
        )}
      </div>

      {cancelando && (
        <div
          className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            if (!pending) setCancelando(false);
          }}
        >
          <div
            className="rounded-modal w-full max-w-md bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-deep text-base font-bold">Cancelar solicitud de lavado</h3>
            <p className="text-ink-muted mt-1 text-sm">
              El socio va a recibir una notificación con este motivo.
            </p>
            <textarea
              className={`${textareaCls} mt-4`}
              rows={3}
              value={motivoCancel}
              onChange={(e) => setMotivoCancel(e.target.value)}
              placeholder="Ej: No tenemos turno disponible para ese día"
              autoFocus
            />
            {motivoError && (
              <div className="border-danger/20 bg-danger-bg text-danger mt-2 flex items-center gap-2 rounded-[14px] border px-3 py-2 text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {motivoError}
              </div>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelando(false)}
                disabled={pending}
                className="text-nav-ink hover:bg-teal-wash rounded-full px-4 py-2 text-sm font-semibold"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={confirmarCancelacion}
                disabled={pending}
                className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                {pending ? 'Cancelando…' : 'Confirmar cancelación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Modal de tarea ─────────────────────────────────────────────────────────

type ModalMode = { mode: 'create' } | { mode: 'edit'; tarea: Tarea };

function TareaModal({
  open,
  mode,
  operarios,
  embarcaciones,
  canEditAll,
  onClose,
  onDelete,
}: {
  open: boolean;
  mode: ModalMode | null;
  operarios: OperarioOpt[];
  embarcaciones: EmbarcacionOpt[];
  canEditAll: boolean;
  onClose: () => void;
  onDelete: (t: Tarea) => void;
}) {
  const router = useRouter();
  const editing = mode?.mode === 'edit' ? mode.tarea : null;
  // En tareas de Lavado la embarcación y el horario vienen de la solicitud del
  // socio: no se editan desde el web (solo lectura).
  const esLavado = editing?.estado === 'lavado';

  const [form, setForm] = useState({
    descripcion: editing?.descripcion ?? '',
    nota: editing?.nota ?? '',
    operarioId: editing?.operarioId ?? '',
    embarcacionId: editing?.embarcacionId ?? '',
    estado: (editing?.estado ?? 'preparar') as EstadoTarea,
    fechaHora: toDatetimeLocal(editing?.fechaHora ?? null),
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isValid = form.descripcion.trim().length > 0;

  const set =
    <K extends keyof typeof form>(k: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value as (typeof f)[K] }));

  function handleSubmit() {
    if (!isValid) return;
    setError(null);
    startTransition(async () => {
      const payload = {
        descripcion: form.descripcion,
        nota: form.nota || null,
        operarioId: form.operarioId || null,
        embarcacionId: form.embarcacionId || null,
        estado: form.estado,
        fechaHora: form.fechaHora || null,
      };
      const res = editing
        ? await updateTareaAction({ id: editing.id, ...payload })
        : await createTareaAction(payload);
      if (res.error) {
        setError(res.error);
        return;
      }
      onClose();
      router.refresh();
    });
  }

  if (!open || !mode) return null;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[90vh] w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">
              {editing ? 'Editar tarea' : 'Nueva tarea'}
            </h2>
            <p className="text-ink-muted mt-0.5 text-sm">
              {editing ? 'Modificá los datos de la tarea.' : 'Cargá una tarea para la guardería.'}
            </p>
          </div>
          <button onClick={onClose} className="hover:bg-foam text-ink-muted/60 rounded-full p-1">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="border-line-soft border-t" />

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
              Descripción*
            </label>
            <textarea
              className={textareaCls}
              rows={2}
              value={form.descripcion}
              onChange={set('descripcion')}
              placeholder="Ej: Preparar embarcación para salida 10:30"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                Operario / Marinero
              </label>
              <select className={inputCls} value={form.operarioId} onChange={set('operarioId')}>
                <option value="">Sin asignar</option>
                {operarios.map((o) => (
                  <option key={o.id} value={o.id}>
                    {operarioOptLabel(o)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                Embarcación
              </label>
              <select
                className={`${inputCls} disabled:bg-foam disabled:text-ink-muted/85 disabled:cursor-not-allowed`}
                value={form.embarcacionId}
                onChange={set('embarcacionId')}
                disabled={esLavado}
              >
                <option value="">Sin embarcación</option>
                {embarcaciones.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
              {esLavado && (
                <p className="text-ink-muted/60 mt-1.5 text-xs">
                  Definida por la solicitud de lavado del socio.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                Estado
              </label>
              <select
                className={`${inputCls} disabled:bg-foam disabled:text-ink-muted/85 disabled:cursor-not-allowed`}
                value={form.estado}
                onChange={set('estado')}
                // Si la tarea ya está en estado terminal (guardada/lavado) no
                // se puede cambiar más, ni desde el modal del admin. El
                // server preserva el estado actual igual.
                disabled={!!editing && ESTADOS_TAREA_TERMINALES.includes(editing.estado)}
              >
                {ESTADOS_TAREA.map((e) => (
                  <option key={e} value={e}>
                    {ESTADO_LABEL[e]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                Fecha y hora
              </label>
              <input
                type="datetime-local"
                className={`${inputCls} disabled:bg-foam disabled:text-ink-muted/85 disabled:cursor-not-allowed`}
                value={form.fechaHora}
                onChange={set('fechaHora')}
                disabled={esLavado}
              />
              {esLavado && (
                <p className="text-ink-muted/60 mt-1.5 text-xs">
                  Definido por la solicitud de lavado del socio.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
              Nota
            </label>
            <textarea
              className={textareaCls}
              rows={3}
              value={form.nota}
              onChange={set('nota')}
              placeholder="Detalles internos (opcional)"
            />
          </div>

          {error && (
            <div className="border-danger/20 bg-danger-bg text-danger flex items-center gap-2 rounded-[14px] border px-3 py-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <div className="border-line-soft flex items-center justify-between gap-2 border-t p-4">
          <div>
            {editing && canEditAll && (
              <button
                type="button"
                onClick={() => onDelete(editing)}
                className="text-sm font-semibold text-red-600 underline hover:text-red-700"
              >
                Eliminar
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="text-nav-ink hover:bg-teal-wash rounded-full px-4 py-2 text-sm font-semibold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!isValid || isPending}
              className="rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: 'var(--primary)' }}
            >
              {isPending ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Componente principal ───────────────────────────────────────────────────

export function TareasClient({
  tareas,
  operarios,
  embarcaciones,
  canCreate,
  canEditAll,
  currentUserId,
  isOperario,
  isMarinero,
}: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<ModalMode | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [filterOperario, setFilterOperario] = useState<string>('');
  const [filterEmbarcacion, setFilterEmbarcacion] = useState<string>('');
  const [tab, setTab] = useState<'operativa' | 'lavado'>('operativa');
  const [vista, setVista] = useState<'tablero' | 'historial'>('tablero');
  const [historialDesde, setHistorialDesde] = useState('');
  const [historialHasta, setHistorialHasta] = useState('');
  const [historialPage, setHistorialPage] = useState(1);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverState, setDragOverState] = useState<EstadoTarea | null>(null);

  // Día actual en TZ Argentina (YYYY-MM-DD). Las tareas con estado
  // 'salida_programada' se filtran por este día — las del futuro no se
  // muestran hasta que llegue su fecha.
  const hoyAr = useMemo(() => {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ_AR }).format(new Date());
  }, []);

  const fechaArYmd = (iso: string | null): string | null => {
    if (!iso) return null;
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ_AR }).format(new Date(iso));
  };

  const filtradas = useMemo(() => {
    return tareas.filter((t) => {
      if (filterOperario && t.operarioId !== filterOperario) return false;
      if (filterEmbarcacion && t.embarcacionId !== filterEmbarcacion) return false;
      // Lavado cancelado: nunca se muestra en el Kanban (antes lo filtraba la
      // query; ahora la query trae todo para que el Historial pueda verlo).
      if (t.estado === 'lavado' && t.solicitudLavadoEstado === 'cancelada') return false;
      // Salidas programadas: se muestran de hoy en adelante (mismo criterio
      // que el tablero mobile). Las sin fecha no aparecen (no tiene sentido
      // sin hora de salida).
      if (t.estado === 'salida_programada') {
        const dia = fechaArYmd(t.fechaHora);
        if (!dia) return false;
        return dia >= hoyAr;
      }
      // Preparar vencida: si la fecha de salida ya pasó y nunca avanzó a
      // navegando, se oculta del tablero (queda solo en el Historial). Hoy y
      // futuro se muestran igual (no se clampea a "solo hoy" como la columna
      // anterior, porque acá sí puede seguir en curso).
      if (t.estado === 'preparar') {
        const dia = fechaArYmd(t.fechaHora);
        if (!dia) return true;
        return dia >= hoyAr;
      }
      // Guardadas: solo se ven las del día en curso (TZ AR); desaparecen a las
      // 00:00 y quedan solo en el Historial (no se borran de la base).
      if (t.estado === 'guardada') {
        if (!t.updatedAt) return true;
        return fechaArYmd(t.updatedAt) === hoyAr;
      }
      // Navegando cancelada (el socio revocó la salida con el barco ya
      // afuera): igual que el resto de lo vencido/cancelado, se oculta a
      // partir del día siguiente a su fecha de salida.
      if (t.estado === 'navegando' && t.salidaCancelada) {
        const dia = fechaArYmd(t.fechaHora);
        if (!dia) return true;
        return dia >= hoyAr;
      }
      // Lavado lista: se muestra el resto del día y desaparece al siguiente.
      if (t.estado === 'lavado' && t.solicitudLavadoEstado === 'lista') {
        return fechaArYmd(t.solicitudUpdatedAt) === hoyAr;
      }
      return true;
    });
  }, [tareas, filterOperario, filterEmbarcacion, hoyAr]);

  const agrupadas = useMemo(() => {
    const acc: Record<EstadoTarea, Tarea[]> = {
      salida_programada: [],
      preparar: [],
      navegando: [],
      guardada: [],
      lavado: [],
    };
    for (const t of filtradas) acc[t.estado].push(t);
    return acc;
  }, [filtradas]);

  // Historial: TODAS las tareas (sin el filtro "solo hoy/vencida" del tablero),
  // salidas y lavados mezclados en una sola lista cronológica. Nada se borra
  // físicamente, así que esta vista siempre puede reconstruirse desde `tareas`.
  const historialItems = useMemo((): HistorialItem[] => {
    const items: HistorialItem[] = tareas
      .filter((t) => {
        if (filterOperario && t.operarioId !== filterOperario) return false;
        if (filterEmbarcacion && t.embarcacionId !== filterEmbarcacion) return false;
        return true;
      })
      .map((t) => {
        const esLavado = t.estado === 'lavado';
        const horarioIso = esLavado
          ? t.solicitudDiaUso
            ? `${t.solicitudDiaUso}T00:00:00.000Z`
            : null
          : t.fechaHora;
        const cancelado = esLavado ? t.solicitudLavadoEstado === 'cancelada' : t.salidaCancelada;
        const estadoLabel = esLavado
          ? t.solicitudLavadoEstado
            ? ESTADO_SOLICITUD_LAVADO_LABEL[t.solicitudLavadoEstado]
            : '—'
          : cancelado
            ? 'Cancelada'
            : ESTADO_LABEL[t.estado];
        return {
          id: t.id,
          tipo: esLavado ? 'Lavado' : 'Salida',
          embarcacionNombre: t.embarcacionNombre,
          socioNombre: t.socioNombre,
          operarioNombre: t.operarioNombre,
          horarioIso,
          cancelado,
          estadoLabel,
        };
      });
    const desdeMs = historialDesde ? new Date(`${historialDesde}T00:00:00.000Z`).getTime() : null;
    const hastaMs = historialHasta ? new Date(`${historialHasta}T23:59:59.999Z`).getTime() : null;
    return items
      .filter((it) => {
        if (!desdeMs && !hastaMs) return true;
        if (!it.horarioIso) return false;
        const ms = new Date(it.horarioIso).getTime();
        if (desdeMs && ms < desdeMs) return false;
        if (hastaMs && ms > hastaMs) return false;
        return true;
      })
      .sort((a, b) => {
        const ta = a.horarioIso ? new Date(a.horarioIso).getTime() : 0;
        const tb = b.horarioIso ? new Date(b.horarioIso).getTime() : 0;
        return tb - ta;
      });
  }, [tareas, filterOperario, filterEmbarcacion, historialDesde, historialHasta]);

  const historialPaginado = useMemo(() => {
    const start = (historialPage - 1) * HISTORIAL_PAGE_SIZE;
    return historialItems.slice(start, start + HISTORIAL_PAGE_SIZE);
  }, [historialItems, historialPage]);

  const limpiarFiltros = () => {
    setFilterOperario('');
    setFilterEmbarcacion('');
    setHistorialDesde('');
    setHistorialHasta('');
    setHistorialPage(1);
  };

  const moverTarea = (tarea: Tarea, destino: EstadoTarea) => {
    if (tarea.estado === destino) return;
    // Tareas en estado terminal (guardada/lavado) no se mueven. La card ya
    // bloquea drag y oculta el select, pero por las dudas (drop sobre una
    // columna con la card vieja en cache, p.ej.) reforzamos acá.
    if (ESTADOS_TAREA_TERMINALES.includes(tarea.estado)) return;
    // Admin mueve cualquier tarea; operario solo si está asignado a él.
    // El server action revalida igual — esto es solo guarda de UI.
    const puedeMover = canEditAll || (isOperario && tarea.operarioId === currentUserId);
    if (!puedeMover) return;

    setGlobalError(null);
    setBusyId(tarea.id);
    startTransition(async () => {
      const res = await updateTareaEstadoAction(tarea.id, destino);
      if (res.error) setGlobalError(res.error);
      else router.refresh();
      setBusyId(null);
    });
  };

  const onDropOnColumn = (destino: EstadoTarea) => {
    const tarea = tareas.find((t) => t.id === draggingId);
    setDraggingId(null);
    setDragOverState(null);
    if (!tarea) return;
    moverTarea(tarea, destino);
  };

  const borrarTarea = (t: Tarea) => {
    if (!confirm(`¿Eliminar la tarea "${t.descripcion}"?`)) return;
    setGlobalError(null);
    setBusyId(t.id);
    startTransition(async () => {
      const res = await deleteTareaAction(t.id);
      if (res.error) setGlobalError(res.error);
      else {
        setModal(null);
        router.refresh();
      }
      setBusyId(null);
    });
  };

  return (
    <div className="space-y-6 p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Gestión de Embarcaciones</h1>
          <p className="page-subtitle mt-1">Seguimiento del proceso operativo de embarcaciones</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setModal({ mode: 'create' })}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            style={{ background: 'var(--primary)' }}
          >
            <Plus className="h-4 w-4" />
            Nueva tarea
          </button>
        )}
      </div>

      {/* Vista: Tablero (kanban operativo) vs Historial (todo, sin filtrar) */}
      <div className="border-line-strong flex w-fit gap-1 rounded-full border bg-white p-1">
        <button
          type="button"
          onClick={() => setVista('tablero')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            vista === 'tablero' ? 'bg-deep text-white' : 'text-nav-ink hover:bg-teal-wash'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Tablero
        </button>
        <button
          type="button"
          onClick={() => setVista('historial')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            vista === 'historial' ? 'bg-deep text-white' : 'text-nav-ink hover:bg-teal-wash'
          }`}
        >
          <History className="h-4 w-4" />
          Historial
        </button>
      </div>

      {globalError && (
        <div className="border-danger/20 bg-danger-bg text-danger flex items-center gap-2 rounded-[14px] border px-3 py-2 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {globalError}
        </div>
      )}

      {vista === 'tablero' && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {COLUMNAS.map((col) => {
              const Icon = col.icon;
              // Las canceladas siguen visibles en el tablero (con badge) pero
              // no deben sumar en el contador de la card.
              const count = agrupadas[col.estado].filter((t) => !t.salidaCancelada).length;
              return (
                <div key={col.estado} className="rounded-card shadow-marea bg-white p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-ink-muted text-sm">{col.label}</p>
                    <Icon className="text-sea h-4 w-4" />
                  </div>
                  <p className="text-deep mt-2 text-3xl font-extrabold">{count}</p>
                </div>
              );
            })}
          </div>

          {/* Filtros */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
            <select
              className={inputCls}
              value={filterOperario}
              onChange={(e) => setFilterOperario(e.target.value)}
            >
              <option value="">Operario / Marinero</option>
              {operarios.map((o) => (
                <option key={o.id} value={o.id}>
                  {operarioOptLabel(o)}
                </option>
              ))}
            </select>
            <select
              className={inputCls}
              value={filterEmbarcacion}
              onChange={(e) => setFilterEmbarcacion(e.target.value)}
            >
              <option value="">Embarcación</option>
              {embarcaciones.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={limpiarFiltros}
              className="border-line-strong hover:bg-teal-wash text-nav-ink inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium"
            >
              <FilterX className="h-4 w-4" />
              Limpiar filtros
            </button>
          </div>

          {/* Tabs */}
          <div className="border-line-strong flex w-fit gap-1 rounded-full border bg-white p-1">
            <button
              type="button"
              onClick={() => setTab('operativa')}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                tab === 'operativa' ? 'bg-deep text-white' : 'text-nav-ink hover:bg-teal-wash'
              }`}
            >
              Operativa
            </button>
            <button
              type="button"
              onClick={() => setTab('lavado')}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                tab === 'lavado' ? 'bg-deep text-white' : 'text-nav-ink hover:bg-teal-wash'
              }`}
            >
              Lavado ({agrupadas.lavado.length})
            </button>
          </div>

          {/* Kanban */}
          {(() => {
            const cols = COLUMNAS.filter((c) => {
              if (tab === 'lavado') return c.estado === 'lavado';
              // 'operativa': salida_programada / preparar / navegando / guardada
              return c.estado !== 'lavado';
            });
            const dndEnabled = tab === 'operativa';
            const gridCls =
              tab === 'operativa'
                ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'
                : 'grid grid-cols-1 gap-4';
            return (
              <div className={gridCls}>
                {cols.map((col) => {
                  const lista = agrupadas[col.estado];
                  const Icon = col.icon;
                  const isOver = dndEnabled && dragOverState === col.estado;
                  return (
                    <div
                      key={col.estado}
                      onDragOver={(e) => {
                        if (!canEditAll || !dndEnabled) return;
                        e.preventDefault();
                        if (dragOverState !== col.estado) setDragOverState(col.estado);
                      }}
                      onDragLeave={() => {
                        if (dragOverState === col.estado) setDragOverState(null);
                      }}
                      onDrop={(e) => {
                        if (!dndEnabled) return;
                        e.preventDefault();
                        onDropOnColumn(col.estado);
                      }}
                      className={`rounded-card shadow-marea flex min-h-[280px] flex-col overflow-hidden ${
                        isOver ? 'ring-primary/40 ring-2' : ''
                      } ${col.body}`}
                    >
                      <div
                        className={`flex items-center justify-between ${col.header} px-4 py-3 text-white`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          <span className="text-sm font-semibold">{col.label}</span>
                        </div>
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                          {lista.length}
                        </span>
                      </div>

                      <div className="flex-1 space-y-2.5 p-3">
                        {lista.length === 0 ? (
                          <div className="text-ink-muted/60 flex flex-col items-center justify-center gap-2 py-10">
                            <ClipboardList className="h-6 w-6 opacity-40" />
                            <p className="text-xs">Sin tareas</p>
                          </div>
                        ) : (
                          lista.map((t) => (
                            <TareaCard
                              key={t.id}
                              tarea={t}
                              canEditAll={canEditAll}
                              currentUserId={currentUserId}
                              isOperario={isOperario}
                              dndEnabled={dndEnabled}
                              operarios={operarios}
                              onEdit={(x) => setModal({ mode: 'edit', tarea: x })}
                              onMoveEstado={moverTarea}
                              busy={isPending && busyId === t.id}
                              onDragStart={() => setDraggingId(t.id)}
                              onDragEnd={() => {
                                setDraggingId(null);
                                setDragOverState(null);
                              }}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </>
      )}

      {vista === 'historial' && (
        <>
          {/* Filtros */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <select
              className={inputCls}
              value={filterOperario}
              onChange={(e) => setFilterOperario(e.target.value)}
            >
              <option value="">Operario / Marinero</option>
              {operarios.map((o) => (
                <option key={o.id} value={o.id}>
                  {operarioOptLabel(o)}
                </option>
              ))}
            </select>
            <select
              className={inputCls}
              value={filterEmbarcacion}
              onChange={(e) => setFilterEmbarcacion(e.target.value)}
            >
              <option value="">Embarcación</option>
              {embarcaciones.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={historialDesde}
              onChange={(e) => {
                setHistorialDesde(e.target.value);
                setHistorialPage(1);
              }}
              title="Desde"
              className={inputCls}
            />
            <input
              type="date"
              value={historialHasta}
              onChange={(e) => {
                setHistorialHasta(e.target.value);
                setHistorialPage(1);
              }}
              title="Hasta"
              className={inputCls}
            />
            <button
              type="button"
              onClick={limpiarFiltros}
              className="border-line-strong hover:bg-teal-wash text-nav-ink inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium"
            >
              <FilterX className="h-4 w-4" />
              Limpiar filtros
            </button>
          </div>

          {historialItems.length === 0 ? (
            <EmptyState
              icon={<History className="h-7 w-7 opacity-40" />}
              text="No hay registros para este criterio."
            />
          ) : (
            <div className="rounded-card shadow-marea overflow-hidden bg-white">
              <div className="scroll-x-hint overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className="text-primary text-left text-xs font-semibold">
                      <th className="px-4 py-3">Embarcación</th>
                      <th className="px-4 py-3">Titular</th>
                      <th className="px-4 py-3">Tipo</th>
                      <th className="px-4 py-3">Horario</th>
                      <th className="px-4 py-3">Operario/Marinero</th>
                      <th className="px-4 py-3 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historialPaginado.map((it) => (
                      <tr key={it.id} className="border-line-faint hover:bg-teal-wash border-t">
                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--ink)' }}>
                          {it.embarcacionNombre ?? 'Sin embarcación'}
                        </td>
                        <td className="text-ink-muted/85 px-4 py-3">{it.socioNombre ?? '—'}</td>
                        <td className="text-ink-muted/85 px-4 py-3">{it.tipo}</td>
                        <td className="text-ink-muted/85 px-4 py-3">
                          {it.horarioIso ? formatArgentinaDate(it.horarioIso) : '—'}
                        </td>
                        <td className="text-ink-muted/85 px-4 py-3">{it.operarioNombre ?? '—'}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                              it.cancelado ? 'bg-danger-bg text-danger' : 'bg-foam text-mark-slate'
                            }`}
                          >
                            {it.cancelado ? 'Cancelado' : it.estadoLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={historialPage}
                totalItems={historialItems.length}
                pageSize={HISTORIAL_PAGE_SIZE}
                onPageChange={setHistorialPage}
              />
            </div>
          )}
        </>
      )}

      <TareaModal
        key={modal?.mode === 'edit' ? `edit-${modal.tarea.id}` : 'create'}
        open={modal !== null}
        mode={modal}
        operarios={operarios}
        embarcaciones={embarcaciones}
        canEditAll={canEditAll}
        onClose={() => setModal(null)}
        onDelete={borrarTarea}
      />
    </div>
  );
}
