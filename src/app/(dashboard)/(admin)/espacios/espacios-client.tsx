'use client';

import { useCallback, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Anchor,
  Building2,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { toast } from 'sonner';

import {
  addEspacioToMarinaAction,
  addEspacioToPisoAction,
  addPisoAction,
  createAreaAction,
  deleteAreaAction,
  deleteEspacioAction,
  deletePeineAction,
  deletePisoAction,
  moveEspacioToMarinaAction,
  moveEspacioToPisoAction,
  moveOcupanteAction,
  renamePeineAction,
  renamePisoAction,
  reorderEspaciosAction,
  setAreaMarinerosAction,
  setAreaOperariosAction,
  updateEspacioAction,
  type CreateAreaInput,
} from '@/app/actions/espacios';
import { EmptyState } from '@/components/shared/empty-state';
import { ExportarMenu } from '@/components/shared/exportar-menu';
import { exportarTabla, type FormatoExportacion } from '@/lib/exportar-tabla';
import { ImportAreasModal } from './import-areas-modal';

export type EstadoEspacio = 'ocupado' | 'reservado' | 'disponible' | 'bloqueado';

export type EspacioCell = {
  id: string;
  nomenclatura: string;
  estado: EstadoEspacio;
  ocupanteId: string | null;
  servicioId: string | null;
  eslora: number | null;
  manga: number | null;
  puntual: number | null;
  embarcacionId: string | null;
  embarcacionNombre: string | null;
  /** Por qué está fuera de servicio. Solo con estado = 'bloqueado'. */
  motivoBloqueo: string | null;
};

export type AreaView = {
  id: string;
  nombre: string;
  tipo: 'marina' | 'nave';
  peines: { marinaId: string; nombre: string; espacios: EspacioCell[] }[];
  lados: {
    ladoId: string;
    nombre: string;
    pisos: { pisoId: string; nombre: string; espacios: EspacioCell[] }[];
  }[];
  operarioIds: string[];
  marineroIds: string[];
};

export type SocioOpt = { id: string; nombre: string };

export type EmbarcacionOpt = { id: string; nombre: string; profileId: string };

export type ServicioEspacio = {
  id: string;
  nombre: string;
  precio: number;
  eslora: number | null;
  manga: number | null;
  puntual: number | null;
  unidadMetraje: 'metros' | 'pies' | null;
};

type Filtro = 'marina' | 'nave';

export type LugarEspacio =
  | { tipo: 'marina'; peine: string }
  | { tipo: 'nave'; lado: string; piso: string };

const ESTADO_CLS: Record<EstadoEspacio, string> = {
  ocupado: 'bg-danger-bg text-danger border-danger/25',
  reservado: 'bg-warning-bg text-warning border-warning/25',
  disponible: 'bg-teal-tint text-primary border-transparent',
  // Fondo oscuro con texto blanco: es el único casillero oscuro de la grilla, así se ve de un
  // vistazo cuál no juega. Es el mismo ink-muted de la leyenda, el contador y la tarjeta de
  // totales. Lleva además un candado (ver IconoBloqueado), para no depender solo del color.
  bloqueado: 'bg-ink-muted text-white border-ink-muted gap-1',
};

// Saca el espacio de su container actual y lo inserta en el target en
// targetIndex (o al final si targetIndex < 0 o fuera de rango). Solo
// usado en el preview optimista del DnD cross-container.
function moveEspacioEnAreas(
  areas: AreaView[],
  espacioId: string,
  targetKey: string,
  targetIndex: number,
): AreaView[] {
  let espacio: EspacioCell | undefined;
  const without = areas.map((a) => ({
    ...a,
    peines: a.peines.map((p) => {
      const idx = p.espacios.findIndex((e) => e.id === espacioId);
      if (idx < 0) return p;
      espacio = p.espacios[idx];
      return { ...p, espacios: p.espacios.filter((_, i) => i !== idx) };
    }),
    lados: a.lados.map((l) => ({
      ...l,
      pisos: l.pisos.map((pi) => {
        const idx = pi.espacios.findIndex((e) => e.id === espacioId);
        if (idx < 0) return pi;
        espacio = pi.espacios[idx];
        return { ...pi, espacios: pi.espacios.filter((_, i) => i !== idx) };
      }),
    })),
  }));
  if (!espacio) return areas;

  const [targetTipo, targetId] = targetKey.split(':');
  const insertarEn = (list: EspacioCell[]) => {
    const out = [...list];
    const idx = targetIndex < 0 || targetIndex > out.length ? out.length : targetIndex;
    out.splice(idx, 0, espacio as EspacioCell);
    return out;
  };
  return without.map((a) => ({
    ...a,
    peines: a.peines.map((p) =>
      targetTipo === 'peine' && p.marinaId === targetId
        ? { ...p, espacios: insertarEn(p.espacios) }
        : p,
    ),
    lados: a.lados.map((l) => ({
      ...l,
      pisos: l.pisos.map((pi) =>
        targetTipo === 'piso' && pi.pisoId === targetId
          ? { ...pi, espacios: insertarEn(pi.espacios) }
          : pi,
      ),
    })),
  }));
}

// Reordena los espacios de un container según newOrder (array de ids).
// Mantiene la referencia a los EspacioCell originales.
function applyReorderEnAreas(
  areas: AreaView[],
  containerKey: string,
  newOrder: string[],
): AreaView[] {
  const [tipo, id] = containerKey.split(':');
  const reordered = (espacios: EspacioCell[]) => {
    const byId = new Map(espacios.map((e) => [e.id, e]));
    const out: EspacioCell[] = [];
    for (const eid of newOrder) {
      const e = byId.get(eid);
      if (e) out.push(e);
    }
    return out;
  };
  return areas.map((a) => ({
    ...a,
    peines: a.peines.map((p) =>
      tipo === 'peine' && p.marinaId === id ? { ...p, espacios: reordered(p.espacios) } : p,
    ),
    lados: a.lados.map((l) => ({
      ...l,
      pisos: l.pisos.map((pi) =>
        tipo === 'piso' && pi.pisoId === id ? { ...pi, espacios: reordered(pi.espacios) } : pi,
      ),
    })),
  }));
}

function countEspacios(a: AreaView): {
  total: number;
  ocupado: number;
  reservado: number;
  disponible: number;
  bloqueado: number;
} {
  const acc = { total: 0, ocupado: 0, reservado: 0, disponible: 0, bloqueado: 0 };
  const collect = (arr: EspacioCell[]) => {
    for (const e of arr) {
      acc.total++;
      acc[e.estado]++;
    }
  };
  for (const p of a.peines) collect(p.espacios);
  for (const l of a.lados) for (const pi of l.pisos) collect(pi.espacios);
  return acc;
}

// Resumen de ocupación para el encabezado de cada área (pedido del cliente
// 2026-10-19): "12 ocupados · 8 libres". Los reservados solo se nombran si hay, para
// que la suma cierre con el total sin ensuciar el caso común.
function resumenOcupacion(c: {
  ocupado: number;
  reservado: number;
  disponible: number;
  bloqueado: number;
}): string {
  const partes = [
    `${c.ocupado} ${c.ocupado === 1 ? 'ocupado' : 'ocupados'}`,
    `${c.disponible} ${c.disponible === 1 ? 'libre' : 'libres'}`,
  ];
  if (c.reservado > 0)
    partes.push(`${c.reservado} ${c.reservado === 1 ? 'reservado' : 'reservados'}`);
  if (c.bloqueado > 0) partes.push(`${c.bloqueado} bloqueados`);
  return partes.join(' · ');
}

// Marina asigna personal con rol "marinero"; Nave, con rol "operario" (son
// roles distintos del enum, no una relabeling del mismo rol).
function rolAreaLabel(tipo: 'marina' | 'nave', plural = true): string {
  if (tipo === 'marina') return plural ? 'Marineros' : 'Marinero';
  return plural ? 'Operarios' : 'Operario';
}

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

export function EspaciosClient({
  areas,
  socios,
  operarios,
  marineros,
  serviciosEspacios,
  esloraMaxPorSocio,
  embarcaciones,
}: {
  areas: AreaView[];
  socios: SocioOpt[];
  operarios: SocioOpt[];
  marineros: SocioOpt[];
  serviciosEspacios: ServicioEspacio[];
  esloraMaxPorSocio: Record<string, number>;
  embarcaciones: EmbarcacionOpt[];
}) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>('marina');
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AreaView | null>(null);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [confirmDeleteEspacio, setConfirmDeleteEspacio] = useState<EspacioCell | null>(null);
  const [deletingEspacio, startDeleteEspacio] = useTransition();
  const [deleteEspacioError, setDeleteEspacioError] = useState<string | null>(null);

  const [editEspacio, setEditEspacio] = useState<{
    cell: EspacioCell;
    areaNombre: string;
    lugar: LugarEspacio;
  } | null>(null);

  const [cambiarUbicacion, setCambiarUbicacion] = useState<{
    cell: EspacioCell;
    origenLabel: string;
    ocupanteNombre: string;
  } | null>(null);

  // ─── Búsqueda de espacios para asignar a un cliente ─────────────────────────
  const [searchEslora, setSearchEslora] = useState('');
  const [searchManga, setSearchManga] = useState('');
  const [searchUnidad, setSearchUnidad] = useState<'m' | 'ft'>('m');
  const [searchTipoBusqueda, setSearchTipoBusqueda] = useState<'' | 'marina' | 'nave'>('');
  const [searchSoloDisponibles, setSearchSoloDisponibles] = useState(true);

  // Mapa: servicioId → unidad de medida ('metros' | 'pies' | null). Si una
  // tarifa está cargada en pies, los espacios que la usan tienen su eslora
  // / manga en pies. El filtro respeta esa unidad: si el admin busca en
  // metros, solo aparecen espacios con tarifa en metros, sin conversión.
  const unidadPorServicio = useMemo(() => {
    const m = new Map<string, 'metros' | 'pies' | null>();
    for (const s of serviciosEspacios) m.set(s.id, s.unidadMetraje);
    return m;
  }, [serviciosEspacios]);

  // Lista plana de todos los espacios con su contexto (área + lugar). Sirve
  // de input al buscador de espacios.
  const espaciosFlat = useMemo(() => {
    const list: {
      cell: EspacioCell;
      areaId: string;
      areaNombre: string;
      tipo: 'marina' | 'nave';
      lugar: LugarEspacio;
      lugarLabel: string;
    }[] = [];
    for (const a of areas) {
      for (const p of a.peines) {
        for (const e of p.espacios) {
          list.push({
            cell: e,
            areaId: a.id,
            areaNombre: a.nombre,
            tipo: 'marina',
            lugar: { tipo: 'marina', peine: p.nombre },
            lugarLabel: `${a.nombre} · ${p.nombre} · ${e.nomenclatura}`,
          });
        }
      }
      for (const l of a.lados) {
        for (const pi of l.pisos) {
          for (const e of pi.espacios) {
            list.push({
              cell: e,
              areaId: a.id,
              areaNombre: a.nombre,
              tipo: 'nave',
              lugar: { tipo: 'nave', lado: l.nombre, piso: pi.nombre },
              lugarLabel: `${a.nombre} · ${l.nombre} · ${pi.nombre} · ${e.nomenclatura}`,
            });
          }
        }
      }
    }
    return list;
  }, [areas]);

  const hayFiltroActivo =
    searchEslora.trim() !== '' || searchManga.trim() !== '' || searchTipoBusqueda !== '';

  const searchResults = useMemo(() => {
    if (!hayFiltroActivo) return [];
    const esloraMin = parseFloat(searchEslora.replace(',', '.'));
    const mangaMin = parseFloat(searchManga.replace(',', '.'));
    const unidadBuscada: 'metros' | 'pies' = searchUnidad === 'm' ? 'metros' : 'pies';

    return espaciosFlat.filter((e) => {
      if (searchTipoBusqueda && e.tipo !== searchTipoBusqueda) return false;
      if (searchSoloDisponibles && e.cell.estado !== 'disponible') return false;
      // El espacio debe tener tarifa asignada y la unidad de la tarifa
      // tiene que matchear con la unidad seleccionada en el filtro.
      const unidadEspacio = e.cell.servicioId ? unidadPorServicio.get(e.cell.servicioId) : null;
      if (!unidadEspacio || unidadEspacio !== unidadBuscada) return false;
      if (Number.isFinite(esloraMin)) {
        if (e.cell.eslora == null || e.cell.eslora < esloraMin) return false;
      }
      if (Number.isFinite(mangaMin)) {
        if (e.cell.manga == null || e.cell.manga < mangaMin) return false;
      }
      return true;
    });
  }, [
    espaciosFlat,
    hayFiltroActivo,
    searchEslora,
    searchManga,
    searchUnidad,
    searchTipoBusqueda,
    searchSoloDisponibles,
    unidadPorServicio,
  ]);

  function limpiarBusqueda() {
    setSearchEslora('');
    setSearchManga('');
    setSearchUnidad('m');
    setSearchTipoBusqueda('');
    setSearchSoloDisponibles(true);
  }

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggleCollapsed = (areaId: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(areaId)) next.delete(areaId);
      else next.add(areaId);
      return next;
    });

  const [confirmDeleteContenedor, setConfirmDeleteContenedor] = useState<{
    tipo: 'peine' | 'piso';
    id: string;
    nombre: string;
    espaciosCount: number;
    ocupadosCount: number;
  } | null>(null);
  const [deletingContenedor, startDeleteContenedor] = useTransition();
  const [deleteContenedorError, setDeleteContenedorError] = useState<string | null>(null);

  // Drag-and-drop global de espacios. Un único DndContext envuelve todas las
  // áreas para permitir mover entre áreas distintas (cross-area). El handler
  // distingue:
  //  - Drop sobre otro espacio del mismo contenedor → reorder dentro del contenedor.
  //  - Drop sobre otro espacio de otro contenedor → mover al contenedor del otro.
  //  - Drop sobre el contenedor (piso/peine vacío o area gris) → mover al contenedor.
  // Copia local de areas que el DnD muta optimistamente durante el drag
  // (mover entre containers en onDragOver) para que el SortableContext del
  // destino "vea" el espacio y abra el hueco visual. Se resyncroniza con
  // los datos del server cuando el prop areas cambia (post-refresh) usando
  // el patrón "store previous prop" recomendado por React docs en lugar
  // de un useEffect, que dispara la regla react-hooks/set-state-in-effect.
  const [localAreas, setLocalAreas] = useState<AreaView[]>(areas);
  const [prevAreas, setPrevAreas] = useState<AreaView[]>(areas);
  if (areas !== prevAreas) {
    setPrevAreas(areas);
    setLocalAreas(areas);
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [movingId, setMovingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Para sortable con items chicos en flex-wrap dentro de varios containers
  // priorizamos colisiones con OTROS items por sobre el container droppable.
  // Esto evita que al soltar cerca del padding del container el over.id sea
  // el container y el reorder no se aplique. Fallback a closestCorners.
  const collisionDetection: CollisionDetection = useCallback((args) => {
    const isItemId = (id: string | number) => {
      const s = String(id);
      return s.startsWith('nave:') || s.startsWith('marina:');
    };

    const pointer = pointerWithin(args);
    const pointerItems = pointer.filter((c) => isItemId(c.id));
    if (pointerItems.length > 0) return pointerItems;
    if (pointer.length > 0) return pointer;

    const closest = closestCorners(args);
    const closestItems = closest.filter((c) => isItemId(c.id));
    if (closestItems.length > 0) return closestItems;
    return closest;
  }, []);

  // Mapas: espacioId → containerKey ("piso:xxx" o "peine:xxx") y containerKey
  // → lista ordenada de espacioIds. Se calculan a partir de las areas.
  const { espacioToContainer, containerToEspacios, espacioById } = useMemo(() => {
    const e2c = new Map<string, string>();
    const c2e = new Map<string, string[]>();
    const byId = new Map<string, EspacioCell>();
    for (const a of localAreas) {
      for (const p of a.peines) {
        const key = `peine:${p.marinaId}`;
        c2e.set(
          key,
          p.espacios.map((e) => e.id),
        );
        for (const e of p.espacios) {
          e2c.set(e.id, key);
          byId.set(e.id, e);
        }
      }
      for (const l of a.lados) {
        for (const pi of l.pisos) {
          const key = `piso:${pi.pisoId}`;
          c2e.set(
            key,
            pi.espacios.map((e) => e.id),
          );
          for (const e of pi.espacios) {
            e2c.set(e.id, key);
            byId.set(e.id, e);
          }
        }
      }
    }
    return { espacioToContainer: e2c, containerToEspacios: c2e, espacioById: byId };
  }, [localAreas]);

  // Snapshot del origen del drag: qué espacio se está arrastrando y desde
  // qué container salió. Lo usamos en onDragEnd para decidir si fue reorder
  // intra-container o cross-container.
  const [dragOrigin, setDragOrigin] = useState<{
    activeEspId: string;
    sourceKey: string;
  } | null>(null);

  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveId(id);
    const [, activeEspId] = id.split(':');
    const sourceKey = espacioToContainer.get(activeEspId);
    if (sourceKey) setDragOrigin({ activeEspId, sourceKey });
  };

  const onDragCancel = () => {
    setActiveId(null);
    setDragOrigin(null);
    setLocalAreas(areas); // revertir cualquier preview optimista
  };

  // onDragOver: mueve el espacio en localAreas a su container destino para
  // que el SortableContext del destino lo vea y abra el hueco visual. Sin
  // esto el usuario no ve dónde va a caer el espacio al cambiar de
  // peine/piso.
  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeParts = String(active.id).split(':');
    const overParts = String(over.id).split(':');
    if (activeParts.length !== 2 || overParts.length !== 2) return;
    const [activeTipo, activeEspId] = activeParts;
    const [overTipo, overId] = overParts;
    if (activeTipo !== 'nave' && activeTipo !== 'marina') return;

    const sourceKey = espacioToContainer.get(activeEspId);
    if (!sourceKey) return;

    let targetKey: string;
    let targetIndex: number;
    if (overTipo === 'nave' || overTipo === 'marina') {
      // Drop sobre otro espacio: insertar en su posición.
      const k = espacioToContainer.get(overId);
      if (!k) return;
      targetKey = k;
      const items = containerToEspacios.get(targetKey) ?? [];
      targetIndex = items.indexOf(overId);
    } else if (overTipo === 'piso' || overTipo === 'peine') {
      // Drop sobre el container vacío o el padding: append al final.
      targetKey = `${overTipo}:${overId}`;
      targetIndex = -1;
    } else {
      return;
    }

    if (sourceKey === targetKey) return; // mismo container: lo maneja sortable

    // Validar compatibilidad nave↔piso, marina↔peine.
    const sourceContainerTipo = sourceKey.split(':')[0];
    const targetContainerTipo = targetKey.split(':')[0];
    if (sourceContainerTipo !== targetContainerTipo) return;

    setLocalAreas((prev) => moveEspacioEnAreas(prev, activeEspId, targetKey, targetIndex));
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const origin = dragOrigin;
    setDragOrigin(null);
    if (!origin) return;

    // Buscar el container actual del espacio en localAreas (refleja todos
    // los onDragOver previos al drop).
    let currentKey: string | null = null;
    let currentItems: string[] = [];
    outer: for (const a of localAreas) {
      for (const p of a.peines) {
        if (p.espacios.some((e) => e.id === origin.activeEspId)) {
          currentKey = `peine:${p.marinaId}`;
          currentItems = p.espacios.map((e) => e.id);
          break outer;
        }
      }
      for (const l of a.lados) {
        for (const pi of l.pisos) {
          if (pi.espacios.some((e) => e.id === origin.activeEspId)) {
            currentKey = `piso:${pi.pisoId}`;
            currentItems = pi.espacios.map((e) => e.id);
            break outer;
          }
        }
      }
    }
    if (!currentKey) return;

    if (currentKey === origin.sourceKey) {
      // Reorder intra-container. onDragOver no toca localAreas para mismo
      // container, así que calculamos el nuevo orden con arrayMove sobre
      // el over.id del drop.
      const { over } = event;
      if (!over || event.active.id === over.id) return;
      const overParts = String(over.id).split(':');
      if (overParts.length !== 2) return;
      const [overTipo, overId] = overParts;
      if (overTipo !== 'nave' && overTipo !== 'marina') return;

      const fromIdx = currentItems.indexOf(origin.activeEspId);
      const toIdx = currentItems.indexOf(overId);
      if (fromIdx < 0 || toIdx < 0) return;
      const newOrder = arrayMove(currentItems, fromIdx, toIdx);

      // Mantener localAreas en sync con el orden persistido para que no
      // haya parpadeo entre el drop y el refresh del server.
      setLocalAreas((prev) => applyReorderEnAreas(prev, currentKey!, newOrder));

      setMovingId(origin.activeEspId);
      void reorderEspaciosAction(newOrder).then((res) => {
        setMovingId(null);
        if (res.error) {
          console.error('[reorderEspaciosAction]', res.error);
          alert(`No se pudo reordenar: ${res.error}`);
          setLocalAreas(areas); // revert
          return;
        }
        router.refresh();
      });
      return;
    }

    // Cross-container: localAreas ya tiene el espacio en el container
    // destino y en la posición correcta. Persistir.
    const [targetTipo, targetId] = currentKey.split(':');
    setMovingId(origin.activeEspId);
    const movePromise =
      targetTipo === 'piso'
        ? moveEspacioToPisoAction(origin.activeEspId, targetId)
        : moveEspacioToMarinaAction(origin.activeEspId, targetId);

    void movePromise.then(async (moveRes) => {
      if (moveRes.error) {
        setMovingId(null);
        console.error('[moveEspacio]', moveRes.error);
        alert(`No se pudo mover el espacio: ${moveRes.error}`);
        setLocalAreas(areas); // revert
        return;
      }
      const reorderRes = await reorderEspaciosAction(currentItems);
      setMovingId(null);
      if (reorderRes.error) {
        console.error('[reorderEspaciosAction]', reorderRes.error);
        alert(`No se pudo reordenar tras mover: ${reorderRes.error}`);
        setLocalAreas(areas); // revert
        return;
      }
      router.refresh();
    });
  };

  const onDelete = () => {
    if (!confirmDelete) return;
    setDeleteError(null);
    startDelete(async () => {
      const res = await deleteAreaAction(confirmDelete.id);
      if (res.error) setDeleteError(res.error);
      else {
        setConfirmDelete(null);
        router.refresh();
      }
    });
  };

  const onDeleteEspacio = () => {
    if (!confirmDeleteEspacio) return;
    setDeleteEspacioError(null);
    startDeleteEspacio(async () => {
      const res = await deleteEspacioAction(confirmDeleteEspacio.id);
      if (res.error) {
        setDeleteEspacioError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Espacio eliminado.');
        setConfirmDeleteEspacio(null);
        router.refresh();
      }
    });
  };

  const onDeleteContenedor = () => {
    if (!confirmDeleteContenedor) return;
    setDeleteContenedorError(null);
    startDeleteContenedor(async () => {
      const res =
        confirmDeleteContenedor.tipo === 'peine'
          ? await deletePeineAction(confirmDeleteContenedor.id)
          : await deletePisoAction(confirmDeleteContenedor.id);
      if (res.error) setDeleteContenedorError(res.error);
      else {
        setConfirmDeleteContenedor(null);
        router.refresh();
      }
    });
  };

  // ─── Exportar espacios (pedido del cliente 2026-10-19) ──────────────────────
  // Todas las áreas o una sola. Sale en Excel, PDF o CSV con el mismo menú que
  // Ventas y Cobranzas. Las medidas van con la unidad de la tarifa del espacio
  // (metros o pies), igual que las ve el admin al editarlo.
  const [exportArea, setExportArea] = useState<string>('todas');

  async function exportarEspacios(formato: FormatoExportacion) {
    const area = exportArea === 'todas' ? null : areas.find((a) => a.id === exportArea);
    const lista = espaciosFlat.filter((e) => !area || e.areaId === area.id);
    const nombreSocio = new Map(socios.map((s) => [s.id, s.nombre]));
    const servicioPorId = new Map(serviciosEspacios.map((sv) => [sv.id, sv]));
    const ESTADO: Record<EstadoEspacio, string> = {
      ocupado: 'Ocupado',
      reservado: 'Reservado',
      disponible: 'Disponible',
      bloqueado: 'Bloqueado',
    };
    const medida = (v: number | null, unidad: 'metros' | 'pies' | null | undefined) => {
      if (v == null) return '';
      const n = String(v).replace('.', ',');
      return unidad ? `${n} ${unidad === 'metros' ? 'm' : 'ft'}` : n;
    };

    const filas = lista.map((e) => {
      const sv = e.cell.servicioId ? servicioPorId.get(e.cell.servicioId) : undefined;
      const ubicacion =
        e.lugar.tipo === 'marina' ? e.lugar.peine : `${e.lugar.lado} · ${e.lugar.piso}`;
      return [
        e.areaNombre,
        e.tipo === 'marina' ? 'Marina' : 'Nave',
        ubicacion,
        e.cell.nomenclatura,
        ESTADO[e.cell.estado],
        e.cell.ocupanteId ? (nombreSocio.get(e.cell.ocupanteId) ?? '—') : '',
        e.cell.embarcacionNombre ?? '',
        sv?.nombre ?? '',
        medida(e.cell.eslora, sv?.unidadMetraje),
        medida(e.cell.manga, sv?.unidadMetraje),
        medida(e.cell.puntual, sv?.unidadMetraje),
      ];
    });

    const slug = area
      ? area.nombre
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      : '';
    await exportarTabla(formato, {
      nombre: slug ? `espacios-${slug}` : 'espacios',
      titulo: area ? `Espacios · ${area.nombre}` : 'Espacios · Todas las áreas',
      columnas: [
        'Área',
        'Tipo',
        'Ubicación',
        'Espacio',
        'Estado',
        'Cliente',
        'Embarcación',
        'Tarifa',
        'Eslora',
        'Manga',
        'Puntual',
      ],
      filas,
    });
  }

  const totales = useMemo(() => {
    const t = { total: 0, ocupado: 0, reservado: 0, disponible: 0, bloqueado: 0 };
    for (const a of areas) {
      const c = countEspacios(a);
      t.total += c.total;
      t.ocupado += c.ocupado;
      t.reservado += c.reservado;
      t.disponible += c.disponible;
      t.bloqueado += c.bloqueado;
    }
    return t;
  }, [areas]);

  const areasFiltradas = useMemo(
    () => localAreas.filter((a) => a.tipo === filtro),
    [localAreas, filtro],
  );

  const totalesFiltrados = useMemo(() => {
    const t = { total: 0, ocupado: 0, reservado: 0, disponible: 0, bloqueado: 0 };
    for (const a of areasFiltradas) {
      const c = countEspacios(a);
      t.total += c.total;
      t.ocupado += c.ocupado;
      t.reservado += c.reservado;
      t.disponible += c.disponible;
      t.bloqueado += c.bloqueado;
    }
    return t;
  }, [areasFiltradas]);

  return (
    <div className="p-4 md:p-8">
      <header className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="page-title">Gestión de espacios</h1>
          <p className="page-subtitle mt-1">
            Creá áreas con peines y amarras, asigná clientes y embarcaciones
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select
            value={exportArea}
            onChange={(e) => setExportArea(e.target.value)}
            aria-label="Área a exportar"
            title="Elegí qué área exportar"
            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 text-nav-ink h-10 max-w-[200px] rounded-[12px] border bg-white px-3 text-sm outline-none focus-visible:ring-[3px]"
          >
            <option value="todas">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
          <ExportarMenu onExportar={exportarEspacios} disabled={areas.length === 0} />
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="border-line-strong text-nav-ink hover:bg-teal-wash flex items-center justify-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium transition"
          >
            <Upload className="h-4 w-4" />
            Importar áreas
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="bg-primary hover:bg-primary-hover flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nueva área
          </button>
        </div>
      </header>

      <ImportAreasModal open={importModalOpen} onClose={() => setImportModalOpen(false)} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total de espacios" value={totales.total} accent="var(--deep)" />
        <StatCard label="Ocupados" value={totales.ocupado} accent="var(--danger)" />
        <StatCard label="Reservados" value={totales.reservado} accent="var(--warning)" />
        <StatCard label="Disponibles" value={totales.disponible} accent="var(--success)" />
        <StatCard label="Bloqueados" value={totales.bloqueado} accent="var(--ink-muted)" />
      </div>

      {/* Buscador de espacios para asignar a un cliente */}
      <section className="rounded-card shadow-marea mb-6 bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="text-primary h-4 w-4" />
            <h2 className="text-deep text-[15px] font-bold">Buscar espacio</h2>
          </div>
          {hayFiltroActivo && (
            <button
              type="button"
              onClick={limpiarBusqueda}
              className="text-primary text-xs font-semibold hover:underline"
            >
              Limpiar
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="text-nav-ink mb-1 block text-xs font-semibold">
              Eslora del barco
            </label>
            <input
              className={inputCls}
              inputMode="decimal"
              placeholder={searchUnidad === 'm' ? 'Ej: 10' : 'Ej: 30'}
              value={searchEslora}
              onChange={(e) => setSearchEslora(e.target.value)}
            />
          </div>
          <div>
            <label className="text-nav-ink mb-1 block text-xs font-semibold">Manga del barco</label>
            <input
              className={inputCls}
              inputMode="decimal"
              placeholder="Opcional"
              value={searchManga}
              onChange={(e) => setSearchManga(e.target.value)}
            />
          </div>
          <div>
            <label className="text-nav-ink mb-1 block text-xs font-semibold">Unidad</label>
            <select
              className={inputCls}
              value={searchUnidad}
              onChange={(e) => setSearchUnidad(e.target.value as 'm' | 'ft')}
            >
              <option value="m">Metros</option>
              <option value="ft">Pies</option>
            </select>
          </div>
          <div>
            <label className="text-nav-ink mb-1 block text-xs font-semibold">Tipo</label>
            <select
              className={inputCls}
              value={searchTipoBusqueda}
              onChange={(e) => setSearchTipoBusqueda(e.target.value as '' | 'marina' | 'nave')}
            >
              <option value="">Cualquiera</option>
              <option value="marina">Marina</option>
              <option value="nave">Nave</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="border-line-strong text-ink flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border bg-white px-4 text-sm">
              <input
                type="checkbox"
                checked={searchSoloDisponibles}
                onChange={(e) => setSearchSoloDisponibles(e.target.checked)}
                className="accent-primary h-4 w-4"
              />
              Solo disponibles
            </label>
          </div>
        </div>

        {hayFiltroActivo && (
          <div className="mt-5">
            <p className="text-ink-muted/85 mb-2 text-xs">
              {searchResults.length === 0
                ? 'No se encontraron espacios que cumplan los criterios.'
                : `${searchResults.length} espacio${searchResults.length === 1 ? '' : 's'} encontrado${searchResults.length === 1 ? '' : 's'}.`}
            </p>
            {searchResults.length > 0 && (
              <div className="scroll-x-hint border-line-faint overflow-x-auto rounded-[14px] border">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="text-primary text-left text-xs font-semibold">
                      <th className="px-4 py-3">Ubicación</th>
                      <th className="px-4 py-3 text-right">Eslora</th>
                      <th className="px-4 py-3 text-right">Manga</th>
                      <th className="px-4 py-3 text-center">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((r) => (
                      <tr key={r.cell.id} className="border-line-faint hover:bg-teal-wash border-t">
                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--primary)' }}>
                          {r.lugarLabel}
                        </td>
                        <td className="text-ink-muted px-4 py-3 text-right">
                          {r.cell.eslora != null
                            ? `${r.cell.eslora} ${searchUnidad === 'm' ? 'm' : 'pies'}`
                            : '—'}
                        </td>
                        <td className="text-ink-muted px-4 py-3 text-right">
                          {r.cell.manga != null
                            ? `${r.cell.manga} ${searchUnidad === 'm' ? 'm' : 'pies'}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                              r.cell.estado === 'disponible'
                                ? 'bg-success-bg text-success'
                                : r.cell.estado === 'reservado'
                                  ? 'bg-warning-bg text-warning'
                                  : r.cell.estado === 'bloqueado'
                                    ? 'bg-ink-muted text-white'
                                    : 'bg-danger-bg text-danger'
                            }`}
                          >
                            {r.cell.estado === 'disponible'
                              ? 'Disponible'
                              : r.cell.estado === 'reservado'
                                ? 'Reservado'
                                : r.cell.estado === 'bloqueado'
                                  ? 'Bloqueado'
                                  : 'Ocupado'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setEditEspacio({
                                cell: r.cell,
                                areaNombre: r.areaNombre,
                                lugar: r.lugar,
                              })
                            }
                            className="border-line-strong text-primary hover:bg-teal-wash inline-flex items-center gap-1 rounded-full border bg-white px-3 py-1.5 text-xs font-bold"
                          >
                            Editar / Asignar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-card shadow-marea mb-6 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="text-primary h-4 w-4" />
          <h2 className="text-deep text-[15px] font-bold">Areas ({areas.length})</h2>
        </div>
        {areas.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-7 w-7 opacity-40" />}
            text="Todavía no hay áreas cargadas."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {areas.map((a) => (
              <AreaCard
                key={a.id}
                area={a}
                counts={countEspacios(a)}
                operarios={operarios}
                marineros={marineros}
                onDelete={() => {
                  setDeleteError(null);
                  setConfirmDelete(a);
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-card shadow-marea mb-6 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <Anchor className="text-primary h-4 w-4" />
          <h2 className="text-deep text-[15px] font-bold">Filtros de visualización</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FiltroButton
            label="Marina"
            icon={<Building2 className="h-4 w-4" />}
            active={filtro === 'marina'}
            onClick={() => setFiltro('marina')}
          />
          <FiltroButton
            label="Nave"
            icon={<Anchor className="h-4 w-4" />}
            active={filtro === 'nave'}
            onClick={() => setFiltro('nave')}
          />
        </div>
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-5 text-sm">
        <LeyendaItem color="bg-danger" label={`Ocupado (${totalesFiltrados.ocupado})`} />
        <LeyendaItem color="bg-amber-400" label={`Reservado (${totalesFiltrados.reservado})`} />
        <LeyendaItem color="bg-sea" label={`Disponible (${totalesFiltrados.disponible})`} />
        <LeyendaItem color="bg-ink-muted" label={`Bloqueado (${totalesFiltrados.bloqueado})`} />
      </div>

      {areasFiltradas.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={
              filtro === 'marina' ? (
                <Anchor className="h-7 w-7 opacity-40" />
              ) : (
                <Building2 className="h-7 w-7 opacity-40" />
              )
            }
            text={`No hay áreas de tipo ${filtro === 'marina' ? 'marina' : 'nave'} cargadas.`}
          />
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
        >
          <div className="space-y-4">
            {areasFiltradas.map((a) =>
              a.tipo === 'marina' ? (
                <MarinaSection
                  key={a.id}
                  area={a}
                  collapsed={collapsed.has(a.id)}
                  movingId={movingId}
                  onToggleCollapsed={() => toggleCollapsed(a.id)}
                  onEditEspacio={(cell, lugar) =>
                    setEditEspacio({ cell, areaNombre: a.nombre, lugar })
                  }
                  onDeleteEspacio={(cell) => {
                    setDeleteEspacioError(null);
                    setConfirmDeleteEspacio(cell);
                  }}
                  onDeletePeine={(p) => {
                    setDeleteContenedorError(null);
                    setConfirmDeleteContenedor({
                      tipo: 'peine',
                      id: p.marinaId,
                      nombre: p.nombre,
                      espaciosCount: p.espacios.length,
                      ocupadosCount: p.espacios.filter((e) => e.estado === 'ocupado').length,
                    });
                  }}
                  onAddEspacio={async (marinaId) => {
                    const res = await addEspacioToMarinaAction(marinaId);
                    if (!res.error) router.refresh();
                  }}
                />
              ) : (
                <NaveSection
                  key={a.id}
                  area={a}
                  collapsed={collapsed.has(a.id)}
                  movingId={movingId}
                  onToggleCollapsed={() => toggleCollapsed(a.id)}
                  onEditEspacio={(cell, lugar) =>
                    setEditEspacio({ cell, areaNombre: a.nombre, lugar })
                  }
                  onDeleteEspacio={(cell) => {
                    setDeleteEspacioError(null);
                    setConfirmDeleteEspacio(cell);
                  }}
                  onDeletePiso={(pi) => {
                    setDeleteContenedorError(null);
                    setConfirmDeleteContenedor({
                      tipo: 'piso',
                      id: pi.pisoId,
                      nombre: pi.nombre,
                      espaciosCount: pi.espacios.length,
                      ocupadosCount: pi.espacios.filter((e) => e.estado === 'ocupado').length,
                    });
                  }}
                  onAddEspacio={async (pisoId) => {
                    const res = await addEspacioToPisoAction(pisoId);
                    if (!res.error) router.refresh();
                  }}
                />
              ),
            )}
          </div>
          {/* Fantasma que sigue al cursor exacto durante el drag. Mejora la
              precisión visual y la detección de colisión vs. mover el item
              original (que con rectSortingStrategy se animaba "atrás" del
              cursor). */}
          <DragOverlay dropAnimation={null}>
            {activeId
              ? (() => {
                  const cell = espacioById.get(activeId.split(':')[1] ?? '');
                  if (!cell) return null;
                  return (
                    <div
                      className={`shadow-marea-lift inline-flex h-8 min-w-[2.5rem] cursor-grabbing items-center justify-center rounded-[10px] border px-2 text-xs font-bold ${ESTADO_CLS[cell.estado]}`}
                    >
                      {cell.estado === 'bloqueado' && <IconoBloqueado />}
                      {cell.nomenclatura}
                    </div>
                  );
                })()
              : null}
          </DragOverlay>
        </DndContext>
      )}

      {modalOpen && (
        <NuevaAreaModal
          operarios={operarios}
          marineros={marineros}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            router.refresh();
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDeleteModal
          area={confirmDelete}
          pending={deleting}
          error={deleteError}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={onDelete}
        />
      )}

      {confirmDeleteEspacio && (
        <ConfirmDeleteEspacioModal
          espacio={confirmDeleteEspacio}
          pending={deletingEspacio}
          error={deleteEspacioError}
          onCancel={() => setConfirmDeleteEspacio(null)}
          onConfirm={onDeleteEspacio}
        />
      )}

      {confirmDeleteContenedor && (
        <ConfirmDeleteContenedorModal
          contenedor={confirmDeleteContenedor}
          pending={deletingContenedor}
          error={deleteContenedorError}
          onCancel={() => setConfirmDeleteContenedor(null)}
          onConfirm={onDeleteContenedor}
        />
      )}

      {editEspacio && (
        <EditarEspacioModal
          cell={editEspacio.cell}
          areaNombre={editEspacio.areaNombre}
          lugar={editEspacio.lugar}
          socios={socios}
          serviciosEspacios={serviciosEspacios}
          embarcaciones={embarcaciones}
          onClose={() => setEditEspacio(null)}
          onSaved={() => {
            setEditEspacio(null);
            router.refresh();
          }}
          onDelete={() => {
            setDeleteEspacioError(null);
            setConfirmDeleteEspacio(editEspacio.cell);
            setEditEspacio(null);
          }}
          onCambiarUbicacion={() => {
            const lugar = editEspacio.lugar;
            const breadcrumb =
              lugar.tipo === 'marina'
                ? `${editEspacio.areaNombre} · ${lugar.peine} · ${editEspacio.cell.nomenclatura}`
                : `${editEspacio.areaNombre} · ${lugar.lado} · ${lugar.piso} · ${editEspacio.cell.nomenclatura}`;
            const ocupante = socios.find((s) => s.id === editEspacio.cell.ocupanteId);
            setCambiarUbicacion({
              cell: editEspacio.cell,
              origenLabel: breadcrumb,
              ocupanteNombre: ocupante?.nombre ?? 'Cliente',
            });
            setEditEspacio(null);
          }}
        />
      )}

      {cambiarUbicacion &&
        (() => {
          const ocupanteId = cambiarUbicacion.cell.ocupanteId;
          const esloraMaxM = ocupanteId ? (esloraMaxPorSocio[ocupanteId] ?? 0) : 0;
          // Eslora del espacio destino expresada en metros. Si el espacio
          // no tiene tarifa asignada (unidad desconocida), asumimos metros.
          // Si no tiene eslora cargada, devuelve null (no se valida).
          const esloraDestinoM = (cell: EspacioCell): number | null => {
            if (cell.eslora == null) return null;
            const unidad = cell.servicioId
              ? (unidadPorServicio.get(cell.servicioId) ?? 'metros')
              : 'metros';
            return unidad === 'pies' ? cell.eslora * 0.3048 : cell.eslora;
          };
          return (
            <CambiarUbicacionModal
              cell={cambiarUbicacion.cell}
              origenLabel={cambiarUbicacion.origenLabel}
              ocupanteNombre={cambiarUbicacion.ocupanteNombre}
              destinos={espaciosFlat
                .filter(
                  (e) =>
                    e.cell.id !== cambiarUbicacion.cell.id &&
                    e.cell.estado === 'disponible' &&
                    !e.cell.ocupanteId,
                )
                .filter((e) => {
                  if (esloraMaxM <= 0) return true;
                  const m = esloraDestinoM(e.cell);
                  if (m == null) return true;
                  return m + 0.01 >= esloraMaxM;
                })
                .map((e) => ({ id: e.cell.id, label: e.lugarLabel }))}
              onClose={() => setCambiarUbicacion(null)}
              onSaved={() => {
                setCambiarUbicacion(null);
                router.refresh();
              }}
            />
          );
        })()}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="rounded-card shadow-marea bg-white p-4">
      <p className="text-ink-muted text-xs">{label}</p>
      <p className="mt-1 text-[26px] font-extrabold" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );
}

function AreaCard({
  area,
  counts,
  operarios,
  marineros,
  onDelete,
}: {
  area: AreaView;
  counts: {
    total: number;
    ocupado: number;
    reservado: number;
    disponible: number;
    bloqueado: number;
  };
  operarios: SocioOpt[];
  marineros: SocioOpt[];
  onDelete: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // El personal de un área depende de su tipo: marina → marineros; nave →
  // operarios. La lista, los ids asignados y la acción de guardado cambian con eso.
  const esMarina = area.tipo === 'marina';
  const personal = esMarina ? marineros : operarios;
  const personalIds = esMarina ? area.marineroIds : area.operarioIds;

  // Solo conservamos los ids que siguen siendo personal activo de la guardería.
  // Un asignado que dejó de serlo (cambió de rol, se desactivó o salió del club)
  // queda huérfano: no tiene checkbox para destildarlo pero viajaba en el payload
  // y el server lo rechazaba. Lo descartamos acá.
  const validIds = useMemo(() => new Set(personal.map((o) => o.id)), [personal]);
  const [sel, setSel] = useState<string[]>(() => personalIds.filter((id) => validIds.has(id)));
  const [saving, startSaving] = useTransition();

  // Re-sync si cambian los datos del server (post-refresh).
  const [prevIds, setPrevIds] = useState(personalIds);
  if (personalIds !== prevIds) {
    setPrevIds(personalIds);
    setSel(personalIds.filter((id) => validIds.has(id)));
  }

  const nombrePorId = useMemo(() => new Map(personal.map((o) => [o.id, o.nombre])), [personal]);
  const asignados = personalIds
    .map((id) => nombrePorId.get(id))
    .filter((n): n is string => Boolean(n));

  function toggle(id: string) {
    setSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function guardar() {
    startSaving(async () => {
      const res = esMarina
        ? await setAreaMarinerosAction(area.id, sel)
        : await setAreaOperariosAction(area.id, sel);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`${rolAreaLabel(area.tipo)} actualizados`);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="bg-foam rounded-[16px] p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-deep text-sm font-bold">{area.nombre}</p>
          <p className="text-ink-muted/85 mt-0.5 text-xs">{counts.total} Espacios</p>
        </div>
        <button
          type="button"
          onClick={onDelete}
          title="Eliminar área"
          className="bg-danger-bg text-danger rounded-full p-1.5 hover:opacity-80"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <CountChip color="bg-danger" label={`Ocupado (${counts.ocupado})`} />
        <CountChip color="bg-amber-400" label={`Reservado (${counts.reservado})`} />
        <CountChip color="bg-sea" label={`Disponible (${counts.disponible})`} />
        {counts.bloqueado > 0 && (
          <CountChip color="bg-ink-muted" label={`Bloqueado (${counts.bloqueado})`} />
        )}
      </div>

      {/* Operarios del área */}
      <div className="border-line-faint relative mt-3 border-t pt-3">
        <div className="flex items-center justify-between">
          <span className="text-ink-muted/85 flex items-center gap-1.5 text-xs font-semibold">
            <Users className="h-3.5 w-3.5" />
            {rolAreaLabel(area.tipo)}
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-nav-ink border-line-strong hover:bg-teal-wash rounded-full border bg-white px-3 py-1 text-xs font-bold transition"
          >
            Asignar
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {asignados.length === 0 ? (
            <span className="text-ink-muted/60 text-xs">
              Sin {rolAreaLabel(area.tipo).toLowerCase()} asignados
            </span>
          ) : (
            asignados.map((n) => (
              <span key={n} className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-xs">
                {n}
              </span>
            ))
          )}
        </div>

        {open && (
          <div className="border-line-soft shadow-marea-lift absolute top-full right-0 left-0 z-20 mt-1 rounded-[16px] border bg-white p-2">
            {personal.length === 0 ? (
              <p className="text-ink-muted/60 px-2 py-3 text-xs">
                No hay {rolAreaLabel(area.tipo).toLowerCase()} en esta guardería.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto">
                {personal.map((o) => (
                  <label
                    key={o.id}
                    className="hover:bg-teal-wash flex cursor-pointer items-center gap-2 rounded-[12px] px-2 py-1.5 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={sel.includes(o.id)}
                      onChange={() => toggle(o.id)}
                      className="accent-primary h-4 w-4 cursor-pointer"
                    />
                    <span className="text-ink truncate">{o.nombre}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="border-line-faint mt-2 flex justify-end gap-2 border-t pt-2">
              <button
                type="button"
                onClick={() => {
                  setSel(personalIds);
                  setOpen(false);
                }}
                className="text-nav-ink hover:bg-teal-wash rounded-full px-3 py-1 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardar}
                disabled={saving}
                className="rounded-full px-3 py-1 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-40"
                style={{ background: 'var(--primary)' }}
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CountChip({ color, label }: { color: string; label: string }) {
  return (
    <span className="text-ink-muted flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-sm ${color}`} />
      {label}
    </span>
  );
}

function FiltroButton({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition-colors ${
        active
          ? 'bg-primary text-white'
          : 'border-line-strong text-nav-ink hover:bg-teal-wash border bg-white'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function LeyendaItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="text-ink-muted flex items-center gap-2">
      <span className={`h-3 w-3 rounded-sm ${color}`} />
      {label}
    </span>
  );
}

function MarinaSection({
  area,
  collapsed,
  movingId,
  onToggleCollapsed,
  onEditEspacio,
  onDeleteEspacio,
  onDeletePeine,
  onAddEspacio,
}: {
  area: AreaView;
  collapsed: boolean;
  movingId: string | null;
  onToggleCollapsed: () => void;
  onEditEspacio: (cell: EspacioCell, lugar: LugarEspacio) => void;
  onDeleteEspacio: (cell: EspacioCell) => void;
  onDeletePeine: (peine: AreaView['peines'][number]) => void;
  onAddEspacio: (marinaId: string) => Promise<void>;
}) {
  return (
    <section className="rounded-card shadow-marea bg-white">
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className={`bg-deep hover:bg-deep/90 flex w-full items-center gap-2 px-5 py-3 text-left text-sm font-bold text-white transition-colors ${
          collapsed ? 'rounded-card' : 'rounded-t-card'
        }`}
      >
        <ChevronDown className={`h-4 w-4 transition-transform ${collapsed ? '-rotate-90' : ''}`} />
        <Building2 className="h-4 w-4" />
        {area.nombre}
        <span className="text-sage ml-auto pl-3 text-xs font-normal">
          {resumenOcupacion(countEspacios(area))}
        </span>
      </button>
      {collapsed ? null : (
        <div className="space-y-5 p-5">
          {area.peines.length === 0 ? (
            <p className="text-ink-muted/60 py-4 text-center text-xs">Sin peines cargados.</p>
          ) : (
            area.peines.map((p) => (
              <div key={p.marinaId}>
                <div className="text-ink-muted/85 mb-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <Anchor className="h-3.5 w-3.5 shrink-0" />
                    <NombreEditable
                      nombre={p.nombre}
                      ariaLabel={`el peine ${p.nombre}`}
                      iconoClassName="h-3.5 w-3.5"
                      onGuardar={(nuevo) => renamePeineAction(p.marinaId, nuevo)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePeine(p)}
                    title={`Eliminar ${p.nombre}`}
                    className="bg-danger-bg text-danger rounded-full p-1.5 hover:opacity-80"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <DroppablePeine
                  marinaId={p.marinaId}
                  espacios={p.espacios}
                  movingId={movingId}
                  onEditEspacio={(cell) => onEditEspacio(cell, { tipo: 'marina', peine: p.nombre })}
                  onDeleteEspacio={onDeleteEspacio}
                  onAddEspacio={() => onAddEspacio(p.marinaId)}
                />
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

function NaveSection({
  area,
  collapsed,
  movingId,
  onToggleCollapsed,
  onEditEspacio,
  onDeleteEspacio,
  onDeletePiso,
  onAddEspacio,
}: {
  area: AreaView;
  collapsed: boolean;
  movingId: string | null;
  onToggleCollapsed: () => void;
  onEditEspacio: (cell: EspacioCell, lugar: LugarEspacio) => void;
  onDeleteEspacio: (cell: EspacioCell) => void;
  onDeletePiso: (piso: AreaView['lados'][number]['pisos'][number]) => void;
  onAddEspacio: (pisoId: string) => Promise<void>;
}) {
  const router = useRouter();
  const [pendingAddPiso, startAddPiso] = useTransition();

  const onAddPiso = (ladoId: string) => {
    startAddPiso(async () => {
      const res = await addPisoAction(ladoId);
      if (!res.error) router.refresh();
    });
  };

  return (
    <section className="rounded-card shadow-marea bg-white">
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className={`bg-deep hover:bg-deep/90 flex w-full items-center gap-2 px-5 py-3 text-left text-sm font-bold text-white transition-colors ${
          collapsed ? 'rounded-card' : 'rounded-t-card'
        }`}
      >
        <ChevronDown className={`h-4 w-4 transition-transform ${collapsed ? '-rotate-90' : ''}`} />
        <Anchor className="h-4 w-4" />
        {area.nombre}
        <span className="text-sage ml-auto pl-3 text-xs font-normal">
          {resumenOcupacion(countEspacios(area))}
        </span>
      </button>
      {collapsed ? null : (
        <div className="p-5">
          {area.lados.length === 0 ? (
            <p className="text-ink-muted/60 py-4 text-center text-xs">Sin lados cargados.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {area.lados.map((l) => (
                <div key={l.ladoId}>
                  <div className="text-ink-muted/85 mb-2 flex items-center gap-2 text-xs">
                    <Anchor className="h-3.5 w-3.5" />
                    {l.nombre}
                  </div>
                  {l.pisos.map((pi) => (
                    <DroppablePiso
                      key={pi.pisoId}
                      pisoId={pi.pisoId}
                      nombre={pi.nombre}
                      espacios={pi.espacios}
                      movingId={movingId}
                      onEditEspacio={(cell) =>
                        onEditEspacio(cell, {
                          tipo: 'nave',
                          lado: l.nombre,
                          piso: pi.nombre,
                        })
                      }
                      onDeleteEspacio={onDeleteEspacio}
                      onDeletePiso={() => onDeletePiso(pi)}
                      onAddEspacio={() => onAddEspacio(pi.pisoId)}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => onAddPiso(l.ladoId)}
                    disabled={pendingAddPiso}
                    className="border-line-strong hover:border-primary hover:text-primary text-ink-muted/85 mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-dashed bg-white px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {pendingAddPiso ? 'Agregando...' : 'Agregar piso'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Nombre con lápiz al lado: al tocarlo se convierte en un input. Enter o el
 * tilde guardan, Escape o la cruz cancelan. Lo usan las cabeceras de peine y
 * de piso (pedido del cliente 2026-09-22: poder renombrarlos).
 *
 * El guardado lo hace el padre vía `onGuardar` (llama a la server action);
 * acá solo se maneja la edición. Si el nombre no cambió o quedó vacío, se
 * cancela sin llamar al server.
 */
function NombreEditable({
  nombre,
  ariaLabel,
  onGuardar,
  textoClassName,
  iconoClassName = 'h-3 w-3',
}: {
  nombre: string;
  ariaLabel: string;
  onGuardar: (nuevoNombre: string) => Promise<{ error?: string }>;
  textoClassName?: string;
  iconoClassName?: string;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(nombre);
  const [pending, startTransition] = useTransition();

  function empezar() {
    setValor(nombre);
    setEditando(true);
  }

  function cancelar() {
    setEditando(false);
    setValor(nombre);
  }

  function guardar() {
    const nuevo = valor.trim();
    if (!nuevo || nuevo === nombre) {
      cancelar();
      return;
    }
    startTransition(async () => {
      const res = await onGuardar(nuevo);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setEditando(false);
      toast.success('Nombre actualizado.');
      router.refresh();
    });
  }

  if (!editando) {
    return (
      <span className="inline-flex min-w-0 items-center gap-1">
        <span className={`truncate ${textoClassName ?? ''}`}>{nombre}</span>
        <button
          type="button"
          onClick={empezar}
          aria-label={`Renombrar ${ariaLabel}`}
          title={`Renombrar ${ariaLabel}`}
          className="bg-foam text-primary hover:bg-teal-tint rounded-full p-1 transition-colors"
        >
          <Pencil className={iconoClassName} />
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <input
        autoFocus
        value={valor}
        disabled={pending}
        maxLength={60}
        aria-label={`Nuevo nombre de ${ariaLabel}`}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            guardar();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelar();
          }
        }}
        // Mismas clases de tokens que el Input de shadcn (CLAUDE.md regla 7),
        // en tamaño compacto para la cabecera.
        className="border-input focus-visible:border-ring focus-visible:ring-ring/50 text-ink h-6 w-40 rounded-[10px] border bg-white px-1.5 text-xs focus-visible:ring-[3px] focus-visible:outline-none disabled:opacity-50"
      />
      <button
        type="button"
        onClick={guardar}
        disabled={pending}
        aria-label="Guardar nombre"
        title="Guardar"
        className="text-primary hover:bg-teal-tint rounded-full p-1 disabled:opacity-50"
      >
        {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
      </button>
      <button
        type="button"
        onClick={cancelar}
        disabled={pending}
        aria-label="Cancelar"
        title="Cancelar"
        className="hover:bg-foam text-ink-muted/60 rounded-full p-1 disabled:opacity-50"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function DroppablePiso({
  pisoId,
  nombre,
  espacios,
  movingId,
  onEditEspacio,
  onDeleteEspacio,
  onDeletePiso,
  onAddEspacio,
}: {
  pisoId: string;
  nombre: string;
  espacios: EspacioCell[];
  movingId: string | null;
  onEditEspacio: (cell: EspacioCell) => void;
  onDeleteEspacio: (cell: EspacioCell) => void;
  onDeletePiso: () => void;
  onAddEspacio: () => Promise<void>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `piso:${pisoId}` });
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <NombreEditable
          nombre={nombre}
          ariaLabel={`el piso ${nombre}`}
          textoClassName="text-[11px] text-ink-muted/60"
          onGuardar={(nuevo) => renamePisoAction(pisoId, nuevo)}
        />
        <button
          type="button"
          onClick={onDeletePiso}
          title={`Eliminar ${nombre}`}
          className="bg-danger-bg text-danger rounded-full p-1 hover:opacity-80"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <div
        ref={setNodeRef}
        className={`min-h-[2.5rem] rounded-[14px] border p-1.5 transition-colors ${
          isOver ? 'border-primary bg-teal-tint/40' : 'border-dashed border-transparent'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {espacios.length === 0 ? (
            <p className="text-ink-muted/60 px-1 py-1 text-[11px]">Sin espacios.</p>
          ) : (
            <SortableContext
              items={espacios.map((e) => `nave:${e.id}`)}
              strategy={rectSortingStrategy}
            >
              {espacios.map((e) => (
                <SortableEspacio
                  key={e.id}
                  cell={e}
                  tipo="nave"
                  isMoving={movingId === e.id}
                  onEdit={() => onEditEspacio(e)}
                  onDelete={() => onDeleteEspacio(e)}
                />
              ))}
            </SortableContext>
          )}
          <AddEspacioButton onAdd={onAddEspacio} />
        </div>
      </div>
    </div>
  );
}

function DroppablePeine({
  marinaId,
  espacios,
  movingId,
  onEditEspacio,
  onDeleteEspacio,
  onAddEspacio,
}: {
  marinaId: string;
  espacios: EspacioCell[];
  movingId: string | null;
  onEditEspacio: (cell: EspacioCell) => void;
  onDeleteEspacio: (cell: EspacioCell) => void;
  onAddEspacio: () => Promise<void>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `peine:${marinaId}` });
  return (
    <div
      ref={setNodeRef}
      className={`min-h-[2.5rem] rounded-[14px] border p-1.5 transition-colors ${
        isOver ? 'border-primary bg-teal-tint/40' : 'border-dashed border-transparent'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {espacios.length === 0 ? (
          <p className="text-ink-muted/60 px-1 py-1 text-[11px]">Sin espacios.</p>
        ) : (
          <SortableContext
            items={espacios.map((e) => `marina:${e.id}`)}
            strategy={rectSortingStrategy}
          >
            {espacios.map((e) => (
              <SortableEspacio
                key={e.id}
                cell={e}
                tipo="marina"
                isMoving={movingId === e.id}
                onEdit={() => onEditEspacio(e)}
                onDelete={() => onDeleteEspacio(e)}
              />
            ))}
          </SortableContext>
        )}
        <AddEspacioButton onAdd={onAddEspacio} />
      </div>
    </div>
  );
}

/** Candado chico dentro del casillero bloqueado: la marca que no depende del color. */
function IconoBloqueado() {
  return <Lock className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden />;
}

function SortableEspacio({
  cell,
  tipo,
  isMoving,
  onEdit,
  onDelete,
}: {
  cell: EspacioCell;
  tipo: 'nave' | 'marina';
  isMoving: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  // Prefijo del id distingue origen para que el handler global del DndContext
  // valide que se arrastra solo entre containers del mismo tipo (nave→piso,
  // marina→peine). Cross-tipo se ignora.
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `${tipo}:${cell.id}`,
  });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    // Con DragOverlay el "fantasma" sigue al cursor, así que ocultamos el
    // item original mientras se arrastra para no duplicar visualmente.
    opacity: isDragging ? 0 : 1,
    zIndex: isDragging ? 10 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className="group relative">
      <button
        type="button"
        onClick={onEdit}
        title={`Editar espacio ${cell.nomenclatura} — arrastrá para mover o reordenar`}
        disabled={isMoving}
        className={`inline-flex h-8 min-w-[2.5rem] cursor-grab items-center justify-center rounded-[10px] border px-2 text-xs font-bold transition-colors hover:brightness-95 active:cursor-grabbing disabled:cursor-wait ${ESTADO_CLS[cell.estado]}`}
        {...listeners}
        {...attributes}
      >
        {isMoving ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <>
            {cell.estado === 'bloqueado' && <IconoBloqueado />}
            {cell.nomenclatura}
          </>
        )}
      </button>
      <button
        type="button"
        onClick={(ev) => {
          ev.stopPropagation();
          onDelete();
        }}
        title={`Eliminar espacio ${cell.nomenclatura}`}
        aria-label={`Eliminar espacio ${cell.nomenclatura}`}
        className="bg-danger hover:bg-danger/90 absolute -top-1.5 -right-1.5 hidden h-4 w-4 items-center justify-center rounded-full text-white shadow transition-colors group-hover:flex"
      >
        <X className="h-3 w-3" strokeWidth={3} />
      </button>
    </div>
  );
}

function AddEspacioButton({ onAdd }: { onAdd: () => Promise<void> }) {
  const [pending, startAdd] = useTransition();
  return (
    <button
      type="button"
      onClick={() => startAdd(async () => onAdd())}
      disabled={pending}
      title="Agregar espacio"
      aria-label="Agregar espacio"
      className="border-line-strong hover:border-primary hover:text-primary text-ink-muted/60 inline-flex h-8 min-w-[2.5rem] items-center justify-center rounded-[10px] border border-dashed bg-white px-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="h-3.5 w-3.5" />
    </button>
  );
}

type LadoInput = {
  nombre: string;
  cantidadPisos: string;
  cantidadCamas: string;
  confirmado: boolean;
};

function NuevaAreaModal({
  operarios,
  marineros,
  onClose,
  onSaved,
}: {
  operarios: SocioOpt[];
  marineros: SocioOpt[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tipo, setTipo] = useState<'marina' | 'nave'>('marina');
  const [nombre, setNombre] = useState('');
  // Personal a asignar al crear: marina → marineros; nave → operarios. Se guarda
  // en operarioIds (createAreaAction lo rutea a la tabla correcta según el tipo).
  const [operarioIds, setOperarioIds] = useState<string[]>([]);
  const personalModal = tipo === 'marina' ? marineros : operarios;

  // Al cambiar el tipo, la lista de personal cambia: reseteamos la selección.
  function cambiarTipo(t: 'marina' | 'nave') {
    setTipo(t);
    setOperarioIds([]);
  }

  // Marina fields
  const [cantidadPeines, setCantidadPeines] = useState<string>('');
  const [cantidadAmarras, setCantidadAmarras] = useState<string>('');

  // Nave fields
  const [lados, setLados] = useState<LadoInput[]>([
    { nombre: 'A', cantidadPisos: '', cantidadCamas: '', confirmado: false },
  ]);

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const addLado = () => {
    const nextLetter = String.fromCharCode(65 + lados.length); // A, B, C...
    setLados((prev) => [
      ...prev,
      { nombre: nextLetter, cantidadPisos: '', cantidadCamas: '', confirmado: false },
    ]);
  };

  const updateLado = (idx: number, patch: Partial<LadoInput>) => {
    setLados((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const removeLado = (idx: number) => {
    setLados((prev) => prev.filter((_, i) => i !== idx));
  };

  const submit = () => {
    setError(null);
    if (!nombre.trim()) {
      setError('Ingresá el nombre del área.');
      return;
    }

    let payload: CreateAreaInput;
    if (tipo === 'marina') {
      const peines = Number(cantidadPeines);
      const amarras = Number(cantidadAmarras);
      if (!Number.isInteger(peines) || peines < 1) {
        setError('La cantidad de peines debe ser un entero ≥ 1.');
        return;
      }
      if (!Number.isInteger(amarras) || amarras < 0) {
        setError('La cantidad de amarras debe ser un entero ≥ 0.');
        return;
      }
      payload = {
        tipo: 'marina',
        nombre: nombre.trim(),
        cantidadPeines: peines,
        cantidadAmarras: amarras,
        operarioIds,
      };
    } else {
      if (lados.length === 0) {
        setError('Agregá al menos un lado.');
        return;
      }
      const ladosInput: { nombre: string; cantidadPisos: number; cantidadCamas: number }[] = [];
      for (let i = 0; i < lados.length; i++) {
        const l = lados[i];
        if (!l.nombre.trim()) {
          setError(`Lado #${i + 1}: ingresá el nombre.`);
          return;
        }
        const pisos = Number(l.cantidadPisos);
        const camas = Number(l.cantidadCamas);
        if (!Number.isInteger(pisos) || pisos < 1) {
          setError(`Lado "${l.nombre}": cantidad de pisos debe ser entero ≥ 1.`);
          return;
        }
        if (!Number.isInteger(camas) || camas < 0) {
          setError(`Lado "${l.nombre}": cantidad de camas debe ser entero ≥ 0.`);
          return;
        }
        ladosInput.push({ nombre: l.nombre.trim(), cantidadPisos: pisos, cantidadCamas: camas });
      }
      payload = { tipo: 'nave', nombre: nombre.trim(), lados: ladosInput, operarioIds };
    }

    startTransition(async () => {
      const res = await createAreaAction(payload);
      if (res.error) setError(res.error);
      else onSaved();
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <h2 className="text-deep text-lg font-bold">Nueva área</h2>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="border-line-soft border-t" />

        <div className="space-y-4 p-6">
          <div className="flex gap-5">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={tipo === 'marina'}
                onChange={() => cambiarTipo('marina')}
              />
              Marina
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" checked={tipo === 'nave'} onChange={() => cambiarTipo('nave')} />
              Nave
            </label>
          </div>

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">
              Nombre del área*
            </label>
            <input
              className={inputCls}
              placeholder="Ej: Galpón 1 Lado A"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">
              {rolAreaLabel(tipo)} <span className="text-ink-muted/60 font-normal">(opcional)</span>
            </label>
            {personalModal.length === 0 ? (
              <p className="text-ink-muted/60 text-xs">
                No hay {rolAreaLabel(tipo).toLowerCase()} en esta guardería.
              </p>
            ) : (
              <div className="border-line-soft max-h-32 space-y-1 overflow-y-auto rounded-[14px] border p-2">
                {personalModal.map((o) => (
                  <label
                    key={o.id}
                    className="hover:bg-teal-wash flex cursor-pointer items-center gap-2 rounded-[12px] px-2 py-1 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={operarioIds.includes(o.id)}
                      onChange={() =>
                        setOperarioIds((prev) =>
                          prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id],
                        )
                      }
                      className="accent-primary h-4 w-4 cursor-pointer"
                    />
                    <span className="text-ink truncate">{o.nombre}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-ink-muted/60 mt-1 text-xs">
              Los {rolAreaLabel(tipo).toLowerCase()} verán y podrán tomar las tareas de esta área.
              Después podés cambiarlos desde la tarjeta del área.
            </p>
          </div>

          {tipo === 'marina' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">
                  Cantidad de peines
                </label>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  placeholder="0"
                  value={cantidadPeines}
                  onChange={(e) => setCantidadPeines(e.target.value)}
                />
              </div>
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">
                  Cantidad de amarras
                </label>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  placeholder="0"
                  value={cantidadAmarras}
                  onChange={(e) => setCantidadAmarras(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="space-y-3">
                {lados.map((l, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-[1fr_1fr_auto_auto] items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto_auto]"
                  >
                    <div>
                      <label className="text-nav-ink mb-1 block text-xs font-semibold">Lado</label>
                      <input
                        className={inputCls}
                        placeholder="A"
                        value={l.nombre}
                        onChange={(e) => updateLado(idx, { nombre: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-nav-ink mb-1 block text-xs font-semibold">Pisos</label>
                      <input
                        className={inputCls}
                        type="number"
                        min={1}
                        placeholder="0"
                        value={l.cantidadPisos}
                        onChange={(e) => updateLado(idx, { cantidadPisos: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-nav-ink mb-1 block text-xs font-semibold">Camas</label>
                      <input
                        className={inputCls}
                        type="number"
                        min={0}
                        placeholder="0"
                        value={l.cantidadCamas}
                        onChange={(e) => updateLado(idx, { cantidadCamas: e.target.value })}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateLado(idx, { confirmado: !l.confirmado })}
                      title={l.confirmado ? 'Lado marcado como listo' : 'Marcar como listo'}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border ${
                        l.confirmado
                          ? 'border-success/30 bg-success-bg text-success'
                          : 'border-line-strong hover:bg-teal-wash text-ink-muted/60 bg-white'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLado(idx)}
                      disabled={lados.length === 1}
                      title="Quitar lado"
                      className="border-line-strong text-danger hover:bg-danger-bg flex h-10 w-10 items-center justify-center rounded-full border bg-white disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-end">
                <button
                  type="button"
                  onClick={addLado}
                  className="text-primary flex items-center gap-1 text-sm font-semibold hover:underline"
                >
                  Agregar lado
                  <Plus className="h-3.5 w-3.5" />
                </button>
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
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Guardando…' : 'Guardar área'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({
  area,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  area: AreaView;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [confirmText, setConfirmText] = useState('');
  const canConfirm = confirmText === 'ELIMINAR' && !pending;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="p-6">
          <h2 className="text-deep text-lg font-bold">Eliminar área</h2>
          <p className="text-ink-muted mt-2 text-sm">
            ¿Seguro querés eliminar <strong>{area.nombre}</strong>? Se borran también todos los
            peines, lados, pisos y espacios asociados. Esta acción no se puede deshacer.
          </p>
          <div className="mt-4">
            <label htmlFor="confirm-area-text" className="text-nav-ink text-sm">
              Para confirmar, escribí <strong>ELIMINAR</strong>:
            </label>
            <input
              id="confirm-area-text"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoFocus
              autoComplete="off"
              placeholder="ELIMINAR"
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 placeholder:text-ink-muted/60 mt-2 w-full rounded-[12px] border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
            />
          </div>
          {error && <p className="text-danger mt-3 text-sm">{error}</p>}
        </div>
        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm}
            className="bg-danger hover:bg-danger/90 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteEspacioModal({
  espacio,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  espacio: EspacioCell;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="p-6">
          <h2 className="text-deep text-lg font-bold">Eliminar espacio</h2>
          <p className="text-ink-muted mt-2 text-sm">
            ¿Seguro querés eliminar el espacio <strong>{espacio.nomenclatura}</strong>? Esta acción
            no se puede deshacer.
          </p>
          {error && <p className="text-danger mt-3 text-sm">{error}</p>}
        </div>
        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="bg-danger hover:bg-danger/90 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteContenedorModal({
  contenedor,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  contenedor: {
    tipo: 'peine' | 'piso';
    nombre: string;
    espaciosCount: number;
    ocupadosCount: number;
  };
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const tipoLabel = contenedor.tipo === 'peine' ? 'peine' : 'piso';
  const [confirmText, setConfirmText] = useState('');
  const canConfirm = confirmText === 'ELIMINAR' && !pending;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="p-6">
          <h2 className="text-deep text-lg font-bold">Eliminar {tipoLabel}</h2>
          <p className="text-ink-muted mt-2 text-sm">
            ¿Seguro querés eliminar el {tipoLabel} <strong>{contenedor.nombre}</strong>? Se van a
            borrar también <strong>{contenedor.espaciosCount}</strong>{' '}
            {contenedor.espaciosCount === 1 ? 'espacio' : 'espacios'}
            {contenedor.ocupadosCount > 0
              ? ` (${contenedor.ocupadosCount} con ocupante asignado)`
              : ''}
            . Esta acción no se puede deshacer.
          </p>
          <div className="mt-4">
            <label htmlFor="confirm-contenedor-text" className="text-nav-ink text-sm">
              Para confirmar, escribí <strong>ELIMINAR</strong>:
            </label>
            <input
              id="confirm-contenedor-text"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoFocus
              autoComplete="off"
              placeholder="ELIMINAR"
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 placeholder:text-ink-muted/60 mt-2 w-full rounded-[12px] border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
            />
          </div>
          {error && <p className="text-danger mt-3 text-sm">{error}</p>}
        </div>
        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!canConfirm}
            className="bg-danger hover:bg-danger/90 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}

const ESTADO_LABEL: Record<EstadoEspacio, string> = {
  disponible: 'Disponible',
  ocupado: 'Ocupado',
  reservado: 'Reservado',
  bloqueado: 'Bloqueado',
};

function EditarEspacioModal({
  cell,
  areaNombre,
  lugar,
  socios,
  serviciosEspacios,
  embarcaciones,
  onClose,
  onSaved,
  onDelete,
  onCambiarUbicacion,
}: {
  cell: EspacioCell;
  areaNombre: string;
  lugar: LugarEspacio;
  socios: SocioOpt[];
  serviciosEspacios: ServicioEspacio[];
  embarcaciones: EmbarcacionOpt[];
  onClose: () => void;
  onSaved: () => void;
  onDelete: () => void;
  onCambiarUbicacion: () => void;
}) {
  const breadcrumb =
    lugar.tipo === 'marina'
      ? `${areaNombre} / ${lugar.peine}`
      : `${areaNombre} / ${lugar.lado} / ${lugar.piso}`;
  const [ocupanteId, setOcupanteId] = useState<string>(cell.ocupanteId ?? '');
  const [embarcacionId, setEmbarcacionId] = useState<string>(cell.embarcacionId ?? '');
  const [nomenclatura, setNomenclatura] = useState<string>(cell.nomenclatura);
  const [estado, setEstado] = useState<EstadoEspacio>(cell.estado);
  const [motivoBloqueo, setMotivoBloqueo] = useState<string>(cell.motivoBloqueo ?? '');
  // Un espacio bloqueado no se le alquila a nadie: el formulario se reduce a la
  // nomenclatura, el estado y el motivo (pedido de diseño, 2026-12-17).
  const bloqueado = estado === 'bloqueado';
  const [servicioId, setServicioId] = useState<string>(cell.servicioId ?? '');
  const [eslora, setEslora] = useState<string>(cell.eslora != null ? String(cell.eslora) : '');
  const [manga, setManga] = useState<string>(cell.manga != null ? String(cell.manga) : '');
  const [puntual, setPuntual] = useState<string>(cell.puntual != null ? String(cell.puntual) : '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onTarifaChange = (id: string) => {
    setServicioId(id);
    if (!id) return;
    const s = serviciosEspacios.find((x) => x.id === id);
    if (!s) return;
    if (eslora === '' && s.eslora != null) setEslora(String(s.eslora));
    if (manga === '' && s.manga != null) setManga(String(s.manga));
    if (puntual === '' && s.puntual != null) setPuntual(String(s.puntual));
  };

  const submit = () => {
    setError(null);
    if (!nomenclatura.trim()) {
      setError('La nomenclatura es obligatoria.');
      return;
    }
    if (estado === 'bloqueado' && !motivoBloqueo.trim()) {
      setError('Escribí por qué se bloquea el espacio.');
      return;
    }
    const toNum = (s: string): number | null => {
      if (s.trim() === '') return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    };

    startTransition(async () => {
      const res = await updateEspacioAction({
        id: cell.id,
        ocupanteId: ocupanteId || null,
        embarcacionId: embarcacionId || null,
        nomenclatura: nomenclatura.trim(),
        estado,
        motivoBloqueo: estado === 'bloqueado' ? motivoBloqueo.trim() : null,
        servicioId: servicioId || null,
        eslora: toNum(eslora),
        manga: toNum(manga),
        puntual: toNum(puntual),
      });
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Espacio actualizado.');
        onSaved();
      }
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">Editar espacio {cell.nomenclatura}</h2>
            <p className="text-ink-muted mt-0.5 text-sm">{breadcrumb}</p>
          </div>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {!bloqueado && (
            <>
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">
                  Cliente (socio)
                </label>
                <select
                  className={inputCls}
                  value={ocupanteId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setOcupanteId(newId);
                    // Si la embarcación actual no pertenece al nuevo socio, resetear.
                    const sigueValida = embarcaciones.some(
                      (b) => b.id === embarcacionId && b.profileId === newId,
                    );
                    if (!sigueValida) setEmbarcacionId('');
                  }}
                >
                  <option value="">Seleccione una opción…</option>
                  {socios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {(() => {
                const embsDelSocio = ocupanteId
                  ? embarcaciones.filter((b) => b.profileId === ocupanteId)
                  : [];
                if (embsDelSocio.length === 0) return null;
                return (
                  <div>
                    <label className="text-nav-ink mb-1 block text-sm font-semibold">
                      Embarcación
                    </label>
                    <select
                      className={inputCls}
                      value={embarcacionId}
                      onChange={(e) => setEmbarcacionId(e.target.value)}
                    >
                      <option value="">Sin embarcación asignada</option>
                      {embsDelSocio.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })()}
            </>
          )}

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">
              Nomenclatura{' '}
              <span className="text-ink-muted/60 font-normal">(Nombre del espacio)</span>
            </label>
            <input
              className={inputCls}
              value={nomenclatura}
              onChange={(e) => setNomenclatura(e.target.value)}
            />
          </div>

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Estado</label>
            <div className="flex flex-wrap gap-2">
              {(['disponible', 'ocupado', 'reservado', 'bloqueado'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setEstado(st)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    estado === st
                      ? 'bg-primary text-white'
                      : 'border-line-strong text-nav-ink hover:bg-teal-wash border bg-white'
                  }`}
                >
                  {ESTADO_LABEL[st]}
                </button>
              ))}
            </div>
          </div>

          {bloqueado && (
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">Motivo</label>
              <input
                className={inputCls}
                value={motivoBloqueo}
                onChange={(e) => setMotivoBloqueo(e.target.value)}
                placeholder="Está rota, la usa el dueño, en obra…"
                autoFocus
              />
              {cell.ocupanteId && (
                <p className="bg-warning-bg text-warning mt-2 rounded-[12px] px-3 py-2 text-xs">
                  Este espacio tiene un socio asignado. Al bloquearlo sigue asignado y se le sigue
                  facturando: si no querés eso, liberalo antes desde la ficha del socio.
                </p>
              )}
            </div>
          )}

          {!bloqueado && (
            <>
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">Tarifa</label>
                <select
                  className={inputCls}
                  value={servicioId}
                  onChange={(e) => onTarifaChange(e.target.value)}
                >
                  <option value="">Tarifa</option>
                  {serviciosEspacios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} —{' '}
                      {s.precio.toLocaleString('es-AR', {
                        style: 'currency',
                        currency: 'ARS',
                        maximumFractionDigits: 0,
                      })}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-nav-ink mb-1 block text-xs font-semibold">Eslora</label>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    step="0.01"
                    value={eslora}
                    onChange={(e) => setEslora(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-nav-ink mb-1 block text-xs font-semibold">Manga</label>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    step="0.01"
                    value={manga}
                    onChange={(e) => setManga(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-nav-ink mb-1 block text-xs font-semibold">Puntual</label>
                  <input
                    className={inputCls}
                    type="number"
                    min={0}
                    step="0.01"
                    value={puntual}
                    onChange={(e) => setPuntual(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {cell.ocupanteId && (
            <div className="text-center">
              <button
                type="button"
                onClick={onCambiarUbicacion}
                className="text-primary hover:text-primary-hover text-sm font-semibold underline"
              >
                Cambiar ubicación
              </button>
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={onDelete}
              className="text-danger text-sm font-semibold underline hover:opacity-80"
            >
              Eliminar
            </button>
          </div>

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
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CambiarUbicacionModal({
  cell,
  origenLabel,
  ocupanteNombre,
  destinos,
  onClose,
  onSaved,
}: {
  cell: EspacioCell;
  origenLabel: string;
  ocupanteNombre: string;
  destinos: { id: string; label: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [destinoId, setDestinoId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    if (!destinoId) {
      setError('Seleccioná un espacio destino.');
      return;
    }
    startTransition(async () => {
      const res = await moveOcupanteAction({ origenId: cell.id, destinoId });
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Cliente mudado al nuevo espacio.');
        onSaved();
      }
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">Cambiar ubicación</h2>
            <p className="text-ink-muted mt-0.5 text-sm">{ocupanteNombre}</p>
          </div>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">
              Ubicación actual
            </label>
            <p className="text-ink-muted text-sm">{origenLabel}</p>
          </div>

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Nueva ubicación</label>
            {destinos.length === 0 ? (
              <p className="text-ink-muted/85 text-sm">
                No hay espacios disponibles para mudar al cliente.
              </p>
            ) : (
              <select
                className={inputCls}
                value={destinoId}
                onChange={(e) => setDestinoId(e.target.value)}
              >
                <option value="">Seleccione un espacio disponible…</option>
                {destinos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}
          </div>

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
            disabled={pending || destinos.length === 0}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Mudando…' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
