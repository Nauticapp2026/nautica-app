import { redirect } from 'next/navigation';

// Forzar dynamic rendering para que siempre traiga data fresca después de un
// reorder de espacios (evita caches RSC).
export const dynamic = 'force-dynamic';
import { and, asc, eq, sql } from 'drizzle-orm';

import { getActiveMarina } from '@/lib/auth/session';
import { db } from '@/lib/db';
import {
  areaMarineros,
  areaOperarios,
  areas,
  embarcaciones,
  espacios,
  lados,
  marinas,
  memberships,
  naves,
  pisos,
  profiles,
  servicios,
} from '@/lib/db/schema';

import {
  EspaciosClient,
  type AreaView,
  type EmbarcacionOpt,
  type EspacioCell,
  type ServicioEspacio,
  type SocioOpt,
} from './espacios-client';

export default async function EspaciosPage() {
  const ctx = await getActiveMarina();
  if (!ctx) return null;

  const isAdmin =
    ctx.profile.isSuperAdmin ||
    ctx.activeMembership.rol === 'administrador_general' ||
    ctx.activeMembership.rol === 'administrativo';
  if (!isAdmin) redirect('/dashboard');

  const guarderiaId = ctx.activeMembership.guarderiaId;

  const [
    areasRows,
    marinasRows,
    navesRows,
    ladosRows,
    pisosRows,
    espaciosRows,
    sociosRows,
    serviciosRows,
    embarcacionesRows,
    operariosRows,
    areaOperariosRows,
    marinerosRows,
    areaMarinerosRows,
  ] = await Promise.all([
    db
      .select({ id: areas.id, nombre: areas.nombre })
      .from(areas)
      .where(eq(areas.guarderiaId, guarderiaId))
      .orderBy(asc(areas.createdAt)),

    db
      .select({
        id: marinas.id,
        areaId: marinas.areaId,
        nombre: marinas.nombre,
        orden: marinas.orden,
      })
      .from(marinas)
      .where(eq(marinas.guarderiaId, guarderiaId))
      .orderBy(asc(marinas.orden)),

    db
      .select({ id: naves.id, areaId: naves.areaId, nombre: naves.nombre })
      .from(naves)
      .where(eq(naves.guarderiaId, guarderiaId))
      .orderBy(asc(naves.orden)),

    db
      .select({
        id: lados.id,
        naveId: lados.naveId,
        nombre: lados.nombre,
        cantidadPisos: lados.cantidadPisos,
      })
      .from(lados)
      .where(eq(lados.guarderiaId, guarderiaId)),

    // pisos no tiene guarderia_id directo — lo derivamos por lados.
    // Join + filter para que el server solo traiga pisos de esta guardería.
    db
      .select({ id: pisos.id, ladoId: pisos.ladoId, nombre: pisos.nombre, orden: pisos.orden })
      .from(pisos)
      .innerJoin(lados, eq(lados.id, pisos.ladoId))
      .where(eq(lados.guarderiaId, guarderiaId)),

    db
      .select({
        id: espacios.id,
        areaId: espacios.areaId,
        naveId: espacios.naveId,
        ladoId: espacios.ladoId,
        pisoId: espacios.pisoId,
        marinaId: espacios.marinaId,
        nomenclatura: espacios.nomenclatura,
        estado: espacios.estado,
        motivoBloqueo: espacios.motivoBloqueo,
        ocupanteId: espacios.ocupanteId,
        servicioId: espacios.servicioId,
        eslora: espacios.eslora,
        manga: espacios.manga,
        puntual: espacios.puntual,
      })
      .from(espacios)
      .where(eq(espacios.guarderiaId, guarderiaId))
      // 1) `orden`: el reorden manual del admin (drag-and-drop) manda.
      // 2) Número de la nomenclatura: cuando `orden` empata —el caso normal,
      //    porque hasta el 2026-09-22 nada lo seteaba y quedaban todos en 0—
      //    la lista salía en orden arbitrario (el `createdAt` también empata
      //    entre los espacios del mismo insert masivo). Con este criterio
      //    quedan correlativos de menor a mayor, que es lo que pidió el
      //    cliente. Los que no tienen dígitos van al final, por nombre.
      .orderBy(
        asc(espacios.orden),
        sql`nullif(regexp_replace(coalesce(${espacios.nomenclatura}, ''), '[^0-9]', '', 'g'), '')::bigint asc nulls last`,
        asc(espacios.nomenclatura),
        asc(espacios.createdAt),
      ),

    db
      .select({
        id: profiles.id,
        nombre: profiles.nombre,
        apellido: profiles.apellido,
        email: profiles.email,
      })
      .from(memberships)
      .innerJoin(profiles, eq(profiles.id, memberships.userId))
      .where(
        and(
          eq(memberships.guarderiaId, guarderiaId),
          eq(memberships.rol, 'socio'),
          eq(memberships.status, 'active'),
        ),
      )
      .orderBy(asc(profiles.apellido), asc(profiles.nombre)),

    db
      .select({
        id: servicios.id,
        nombre: servicios.nombre,
        precio: servicios.precio,
        alicuotaIva: servicios.alicuotaIva,
        eslora: servicios.eslora,
        manga: servicios.manga,
        puntual: servicios.puntual,
        unidadMetraje: servicios.unidadMetraje,
      })
      .from(servicios)
      .where(
        and(
          eq(servicios.guarderiaId, guarderiaId),
          eq(servicios.tipo, 'espacio_guarda'),
          eq(servicios.estado, 'activo'),
        ),
      )
      .orderBy(asc(servicios.nombre)),

    // Embarcaciones de la guardería: id + nombre para el selector del modal
    // Editar espacio, profileId + esloraM para la validación de tamaño en
    // "Cambiar ubicación", y espacioId para saber qué barco está en cada espacio.
    db
      .select({
        id: embarcaciones.id,
        profileId: embarcaciones.profileId,
        nombre: embarcaciones.nombre,
        esloraM: embarcaciones.esloraM,
        espacioId: embarcaciones.espacioId,
      })
      .from(embarcaciones)
      .where(eq(embarcaciones.guarderiaId, guarderiaId)),

    // Operarios de la guardería (para asignarlos a áreas).
    db
      .select({
        id: profiles.id,
        nombre: profiles.nombre,
        apellido: profiles.apellido,
        email: profiles.email,
      })
      .from(memberships)
      .innerJoin(profiles, eq(profiles.id, memberships.userId))
      .where(
        and(
          eq(memberships.guarderiaId, guarderiaId),
          eq(memberships.rol, 'operario'),
          eq(memberships.status, 'active'),
        ),
      )
      .orderBy(asc(profiles.apellido), asc(profiles.nombre)),

    // Asignaciones operario ↔ área de la guardería.
    db
      .select({ areaId: areaOperarios.areaId, operarioId: areaOperarios.operarioId })
      .from(areaOperarios)
      .where(eq(areaOperarios.guarderiaId, guarderiaId)),

    // Marineros de la guardería (para asignarlos a áreas marina).
    db
      .select({
        id: profiles.id,
        nombre: profiles.nombre,
        apellido: profiles.apellido,
        email: profiles.email,
      })
      .from(memberships)
      .innerJoin(profiles, eq(profiles.id, memberships.userId))
      .where(
        and(
          eq(memberships.guarderiaId, guarderiaId),
          eq(memberships.rol, 'marinero'),
          eq(memberships.status, 'active'),
        ),
      )
      .orderBy(asc(profiles.apellido), asc(profiles.nombre)),

    // Asignaciones marinero ↔ área de la guardería.
    db
      .select({ areaId: areaMarineros.areaId, marineroId: areaMarineros.marineroId })
      .from(areaMarineros)
      .where(eq(areaMarineros.guarderiaId, guarderiaId)),
  ]);

  // Mapa área → operarioIds asignados.
  const operariosPorArea = new Map<string, string[]>();
  for (const r of areaOperariosRows) {
    const arr = operariosPorArea.get(r.areaId) ?? [];
    arr.push(r.operarioId);
    operariosPorArea.set(r.areaId, arr);
  }

  // Mapa área → marineroIds asignados.
  const marinerosPorArea = new Map<string, string[]>();
  for (const r of areaMarinerosRows) {
    const arr = marinerosPorArea.get(r.areaId) ?? [];
    arr.push(r.marineroId);
    marinerosPorArea.set(r.areaId, arr);
  }

  const toNum = (v: string | null) => (v != null ? Number(v) : null);

  // Mapa: espacioId → embarcación asignada a ese espacio.
  const embarcacionPorEspacio = new Map<
    string,
    { id: string; nombre: string; profileId: string }
  >();
  for (const e of embarcacionesRows) {
    if (e.espacioId && e.profileId) {
      embarcacionPorEspacio.set(e.espacioId, {
        id: e.id,
        nombre: e.nombre,
        profileId: e.profileId,
      });
    }
  }

  // Mapa auxiliar: marinaId -> espacios ordenados por nomenclatura numérica
  const espaciosPorMarina = new Map<string, EspacioCell[]>();
  const espaciosPorPiso = new Map<string, EspacioCell[]>();

  for (const e of espaciosRows) {
    const emb = embarcacionPorEspacio.get(e.id);
    const cell: EspacioCell = {
      id: e.id,
      nomenclatura: e.nomenclatura ?? '',
      estado: (e.estado ?? 'disponible') as EspacioCell['estado'],
      motivoBloqueo: e.motivoBloqueo,
      ocupanteId: e.ocupanteId,
      servicioId: e.servicioId,
      eslora: toNum(e.eslora),
      manga: toNum(e.manga),
      puntual: toNum(e.puntual),
      embarcacionId: emb?.id ?? null,
      embarcacionNombre: emb?.nombre ?? null,
    };
    if (e.marinaId) {
      const arr = espaciosPorMarina.get(e.marinaId) ?? [];
      arr.push(cell);
      espaciosPorMarina.set(e.marinaId, arr);
    } else if (e.pisoId) {
      const arr = espaciosPorPiso.get(e.pisoId) ?? [];
      arr.push(cell);
      espaciosPorPiso.set(e.pisoId, arr);
    }
  }

  // No re-sort por nomenclatura — la query ya viene ordenada por
  // `orden` ASC, `createdAt` ASC. Re-sortear acá pisaba el reorder
  // manual del admin (drag-and-drop seteaba `orden` pero este sort
  // lo ignoraba).

  // Armar vista por área
  const areasView: AreaView[] = areasRows.map((a) => {
    const marinasDelArea = marinasRows.filter((m) => m.areaId === a.id);
    const navesDelArea = navesRows.filter((n) => n.areaId === a.id);
    const operarioIds = operariosPorArea.get(a.id) ?? [];
    const marineroIds = marinerosPorArea.get(a.id) ?? [];

    if (marinasDelArea.length > 0) {
      const peines = marinasDelArea.map((m) => ({
        marinaId: m.id,
        nombre: m.nombre,
        espacios: espaciosPorMarina.get(m.id) ?? [],
      }));
      return {
        id: a.id,
        nombre: a.nombre,
        tipo: 'marina' as const,
        peines,
        lados: [],
        operarioIds,
        marineroIds,
      };
    }

    if (navesDelArea.length > 0) {
      const ladosArea: AreaView['lados'] = [];
      for (const n of navesDelArea) {
        const ladosDeNave = ladosRows.filter((l) => l.naveId === n.id);
        for (const l of ladosDeNave) {
          const pisosDeLado = pisosRows
            .filter((p) => p.ladoId === l.id)
            .sort((x, y) => (x.orden ?? 0) - (y.orden ?? 0));
          ladosArea.push({
            ladoId: l.id,
            nombre: l.nombre,
            pisos: pisosDeLado.map((p) => ({
              pisoId: p.id,
              nombre: p.nombre,
              espacios: espaciosPorPiso.get(p.id) ?? [],
            })),
          });
        }
      }
      return {
        id: a.id,
        nombre: a.nombre,
        tipo: 'nave' as const,
        peines: [],
        lados: ladosArea,
        operarioIds,
        marineroIds,
      };
    }

    // Área vacía (sin marinas ni naves cargadas todavía)
    return {
      id: a.id,
      nombre: a.nombre,
      tipo: 'marina' as const,
      peines: [],
      lados: [],
      operarioIds,
      marineroIds,
    };
  });

  const operarios: SocioOpt[] = operariosRows.map((o) => ({
    id: o.id,
    nombre: [o.nombre, o.apellido].filter(Boolean).join(' ').trim() || o.email,
  }));

  const marineros: SocioOpt[] = marinerosRows.map((o) => ({
    id: o.id,
    nombre: [o.nombre, o.apellido].filter(Boolean).join(' ').trim() || o.email,
  }));

  const socios: SocioOpt[] = sociosRows.map((s) => ({
    id: s.id,
    nombre: [s.nombre, s.apellido].filter(Boolean).join(' ').trim() || s.email,
  }));

  const serviciosEspacios: ServicioEspacio[] = serviciosRows.map((s) => ({
    id: s.id,
    nombre: s.nombre,
    precio: s.precio != null ? Number(s.precio) : 0,
    eslora: toNum(s.eslora),
    manga: toNum(s.manga),
    puntual: toNum(s.puntual),
    unidadMetraje: s.unidadMetraje ?? null,
  }));

  // Mapa socioId → eslora máxima en metros entre sus embarcaciones. Se
  // usa para validar tamaño al mudar a un ocupante en "Cambiar ubicación".
  const esloraMaxPorSocio: Record<string, number> = {};
  for (const e of embarcacionesRows) {
    if (!e.profileId) continue;
    const v = e.esloraM != null ? Number(e.esloraM) : 0;
    if (v <= 0) continue;
    const actual = esloraMaxPorSocio[e.profileId] ?? 0;
    if (v > actual) esloraMaxPorSocio[e.profileId] = v;
  }

  const embarcacionesList: EmbarcacionOpt[] = embarcacionesRows
    .filter((e) => e.profileId != null)
    .map((e) => ({ id: e.id, nombre: e.nombre, profileId: e.profileId! }));

  return (
    <EspaciosClient
      areas={areasView}
      socios={socios}
      operarios={operarios}
      marineros={marineros}
      serviciosEspacios={serviciosEspacios}
      esloraMaxPorSocio={esloraMaxPorSocio}
      embarcaciones={embarcacionesList}
    />
  );
}
