import { getActiveMarina } from '@/lib/auth/session';
import { db } from '@/lib/db';
import {
  areas,
  documentos,
  embarcaciones,
  espacios,
  facturacion,
  invitados,
  lados,
  memberships,
  movimientosCuentaCorriente,
  porteria,
  porteriaInvitados,
  profiles,
} from '@/lib/db/schema';
import { and, desc, eq, inArray, isNull, notExists, sql } from 'drizzle-orm';
import { getAvisoVencimientoBatch } from '@/lib/vencimientos-socio';
import { listarSegurosPorVencer } from '@/lib/documentacion-vencimientos';
import { UsuariosClient, type FiltroSocios } from './usuarios-client';

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { filtro } = await searchParams;
  const initialFiltro: FiltroSocios | null =
    filtro === 'morosos' ||
    filtro === 'docs-incompletas' ||
    filtro === 'facturas-vencidas' ||
    filtro === 'seguros-por-vencer'
      ? filtro
      : null;

  const ctx = await getActiveMarina();
  if (!ctx) return null;

  const gId = ctx.activeMembership.guarderiaId;

  const socios = await db
    .select({
      membresiaId: memberships.id,
      profileId: profiles.id,
      nombre: profiles.nombre,
      apellido: profiles.apellido,
      email: profiles.email,
      telefono: profiles.telefono,
      direccion: profiles.direccion,
      tipoDocumento: profiles.tipoDocumento,
      numeroDocumento: profiles.numeroDocumento,
      condicionIva: profiles.condicionIva,
      membershipStatus: memberships.status,
      motivoInactivo: memberships.motivoInactivo,
      numeroSocio: memberships.numeroSocio,
      membresiaCreatedAt: memberships.createdAt,
    })
    .from(memberships)
    .innerJoin(profiles, eq(profiles.id, memberships.userId))
    .where(
      and(
        eq(memberships.guarderiaId, gId),
        eq(memberships.rol, 'socio'),
        inArray(memberships.status, ['active', 'inactivo']),
      ),
    )
    .orderBy(desc(memberships.createdAt));

  const profileIds = socios.map((s) => s.profileId);

  const [embarcacionesList, movimientosList, espaciosList, docsList, invitadosList, accesosList] =
    await Promise.all([
      profileIds.length > 0
        ? db
            .select({ profileId: embarcaciones.profileId, nombre: embarcaciones.nombre })
            .from(embarcaciones)
            .where(
              and(
                inArray(embarcaciones.profileId, profileIds as string[]),
                eq(embarcaciones.guarderiaId, gId),
              ),
            )
        : Promise.resolve([] as { profileId: string | null; nombre: string }[]),

      // Deuda + estado moroso se calculan desde movimientos en lugar de leer
      // profiles.deuda / profiles.estado_socio (esos campos están sin
      // sincronización con movimientos y suelen estar stale).
      profileIds.length > 0
        ? db
            .select({
              socioId: movimientosCuentaCorriente.socioId,
              estado: movimientosCuentaCorriente.estado,
              debe: movimientosCuentaCorriente.debe,
              haber: movimientosCuentaCorriente.haber,
              fecha: movimientosCuentaCorriente.fecha,
            })
            .from(movimientosCuentaCorriente)
            .where(inArray(movimientosCuentaCorriente.socioId, profileIds as string[]))
        : Promise.resolve(
            [] as {
              socioId: string;
              estado: 'pagado' | 'no_pagado' | 'facturado' | null;
              debe: string | null;
              haber: string | null;
              fecha: Date | null;
            }[],
          ),

      // Ubicación asignada del socio: espacio que tiene a este profile como
      // ocupante. Traemos también el nombre del área para mostrar "Marina /
      // A5" o "Galpón / B3" según corresponda. Si el socio no tiene espacio
      // asignado, la columna queda en —.
      profileIds.length > 0
        ? db
            .select({
              ocupanteId: espacios.ocupanteId,
              nomenclatura: espacios.nomenclatura,
              areaNombre: areas.nombre,
              ladoNombre: lados.nombre,
            })
            .from(espacios)
            .leftJoin(areas, eq(areas.id, espacios.areaId))
            .leftJoin(lados, eq(lados.id, espacios.ladoId))
            .where(
              and(
                eq(espacios.guarderiaId, gId),
                inArray(espacios.ocupanteId, profileIds as string[]),
              ),
            )
        : Promise.resolve(
            [] as {
              ocupanteId: string | null;
              nomenclatura: string | null;
              areaNombre: string | null;
              ladoNombre: string | null;
            }[],
          ),

      // Documentos por socio. Un socio se considera completo si tiene al menos
      // un documento de cada uno de los 3 tipos requeridos (mismo criterio que
      // dashboard/page.tsx).
      profileIds.length > 0
        ? db
            .select({ profileId: documentos.profileId, tipo: documentos.tipo })
            .from(documentos)
            .where(inArray(documentos.profileId, profileIds as string[]))
        : Promise.resolve([] as { profileId: string; tipo: string | null }[]),

      profileIds.length > 0
        ? db
            .select({
              socioId: invitados.socioId,
              id: invitados.id,
              nombre: invitados.nombre,
              apellido: invitados.apellido,
              estado: invitados.estado,
              validoHasta: invitados.validoHasta,
            })
            .from(invitados)
            // Excluir SOLO los accesos externos (van a su propia sección). El
            // puente `porteria_invitados` también existe cuando el invitado se
            // sumó a una salida normal, así que filtrar por su mera existencia
            // escondía invitados válidos. Mismo criterio que la ficha del socio.
            .where(
              and(
                inArray(invitados.socioId, profileIds as string[]),
                eq(invitados.guarderiaId, gId),
                eq(invitados.estado, 'activo'),
                notExists(
                  db
                    .select({ x: sql`1` })
                    .from(porteriaInvitados)
                    .innerJoin(porteria, eq(porteria.id, porteriaInvitados.porteriaId))
                    .where(
                      and(
                        eq(porteriaInvitados.invitadoId, invitados.id),
                        eq(porteria.tipo, 'acceso_externo'),
                      ),
                    ),
                ),
              ),
            )
        : Promise.resolve(
            [] as {
              socioId: string | null;
              id: string;
              nombre: string;
              apellido: string | null;
              estado: 'activo' | 'inactivo' | null;
              validoHasta: Date | null;
            }[],
          ),

      profileIds.length > 0
        ? db
            .select({
              socioId: porteria.socioId,
              id: porteria.id,
              desde: porteria.desde,
              motivo: porteria.motivo,
              invitadoNombre: invitados.nombre,
              invitadoApellido: invitados.apellido,
            })
            .from(porteria)
            .leftJoin(porteriaInvitados, eq(porteriaInvitados.porteriaId, porteria.id))
            .leftJoin(invitados, eq(invitados.id, porteriaInvitados.invitadoId))
            .where(
              and(
                inArray(porteria.socioId, profileIds as string[]),
                eq(porteria.guarderiaId, gId),
                eq(porteria.tipo, 'acceso_externo'),
              ),
            )
            .orderBy(desc(porteria.createdAt))
        : Promise.resolve(
            [] as {
              socioId: string | null;
              id: string;
              desde: Date | null;
              motivo: string | null;
              invitadoNombre: string | null;
              invitadoApellido: string | null;
            }[],
          ),
    ]);

  const embByProfile: Record<string, string> = {};
  for (const e of embarcacionesList) {
    if (e.profileId && !embByProfile[e.profileId]) embByProfile[e.profileId] = e.nombre;
  }

  // Ubicación: si tiene espacio asignado, mostrar "{area} · {nomenclatura}"
  // (e.g. "Marina Norte · A5" o "Galpón B · B3"). Si tiene varios espacios,
  // tomamos el primero (el caso múltiple no es común).
  const ubicacionByProfile: Record<string, string> = {};
  for (const e of espaciosList) {
    if (!e.ocupanteId || ubicacionByProfile[e.ocupanteId]) continue;
    const partes = [e.areaNombre, e.ladoNombre, e.nomenclatura].filter(Boolean);
    ubicacionByProfile[e.ocupanteId] = partes.join(' · ') || '—';
  }

  // Saldo neto por socio (Σdebe − Σhaber sobre TODOS los movimientos) y flag
  // moroso (al menos un cargo no_pagado con fecha >= 2 meses atrás).
  //
  // El saldo es EL MISMO número que la card de la ficha y que la última fila de
  // su Cuenta Corriente — regla del cliente (2026-09-07): la lista, la card y la
  // columna Saldo tienen que decir lo mismo. Positivo = deuda, negativo = a
  // favor. Es el neto contable y no un derivado del estado de cada cargo ni del
  // pool FIFO: esos son otros ejes (qué cargo está cubierto, qué crédito puede
  // aplicar Cobranzas) y se ven adentro de la ficha.
  const now = new Date();
  const dosMesesAtras = new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());

  const saldoNetoBySocio = new Map<string, number>();
  const morososSet = new Set<string>();
  for (const m of movimientosList) {
    saldoNetoBySocio.set(
      m.socioId,
      (saldoNetoBySocio.get(m.socioId) ?? 0) +
        parseFloat(m.debe ?? '0') -
        parseFloat(m.haber ?? '0'),
    );
    if (m.estado === 'no_pagado' && m.fecha && m.fecha <= dosMesesAtras) {
      morososSet.add(m.socioId);
    }
  }

  const invitadosBySocio = new Map<
    string,
    { id: string; nombre: string; apellido: string | null; validoHasta: string | null }[]
  >();
  for (const inv of invitadosList) {
    if (!inv.socioId) continue;
    if (!invitadosBySocio.has(inv.socioId)) invitadosBySocio.set(inv.socioId, []);
    invitadosBySocio.get(inv.socioId)!.push({
      id: inv.id,
      nombre: inv.nombre,
      apellido: inv.apellido,
      validoHasta: inv.validoHasta?.toISOString() ?? null,
    });
  }

  const accesosBySocio = new Map<
    string,
    { id: string; nombre: string | null; desde: string | null }[]
  >();
  // Clave de deduplicación por socio: evitar mostrar la misma persona dos veces.
  // El query viene ordenado DESC por createdAt, así la primera ocurrencia es la más reciente.
  const accesoNombresSeen = new Map<string, Set<string>>();
  for (const acc of accesosList) {
    if (!acc.socioId) continue;
    if (!accesosBySocio.has(acc.socioId)) accesosBySocio.set(acc.socioId, []);
    if (!accesoNombresSeen.has(acc.socioId)) accesoNombresSeen.set(acc.socioId, new Set());
    const arr = accesosBySocio.get(acc.socioId)!;
    const nombre =
      [acc.invitadoNombre, acc.invitadoApellido].filter(Boolean).join(' ') || acc.motivo || null;
    const key = nombre?.toLowerCase().trim() ?? acc.id;
    if (accesoNombresSeen.get(acc.socioId)!.has(key)) continue;
    accesoNombresSeen.get(acc.socioId)!.add(key);
    if (arr.length < 5) {
      arr.push({ id: acc.id, nombre, desde: acc.desde?.toISOString() ?? null });
    }
  }

  const TIPOS_REQUERIDOS = new Set(['carnet_nautico', 'matricula', 'seguro']);
  const tiposPorSocio = new Map<string, Set<string>>();
  for (const r of docsList) {
    if (!tiposPorSocio.has(r.profileId)) tiposPorSocio.set(r.profileId, new Set());
    if (r.tipo && TIPOS_REQUERIDOS.has(r.tipo)) {
      tiposPorSocio.get(r.profileId)!.add(r.tipo);
    }
  }

  // Puntito al lado del saldo: rojo si tiene alguna factura vencida, amarillo si
  // vence hoy (pedido del cliente 2026-09-15). Se calcula por FECHA y no por
  // `facturacion.estado`, que tiene el valor 'vencida' en el enum pero nadie lo
  // escribe nunca. Ver src/lib/vencimientos-socio.ts.
  const avisoPorSocio = await getAvisoVencimientoBatch(profileIds, gId);

  // Seguros por vencer, para el filtro que linkea el Dashboard. Se usa
  // `listarSegurosPorVencer` y NO una query nueva sobre `documentos`: esa
  // función ya filtra `tipo = 'seguro'`, que es lo único que el club puede ver
  // (regla 8 del CLAUDE.md — el certificado náutico es del socio).
  const segurosPorVencer = await listarSegurosPorVencer(gId);
  const seguroVenceBySocio = new Map(segurosPorVencer.map((x) => [x.socioId, x.dias]));

  const sociosData = socios.map((s) => {
    // Un solo número, partido por signo para la columna (deuda o a favor).
    // Antes "a favor" mostraba el pool FIFO (disponible para aplicar) y la
    // deuda un derivado del estado por fila: no coincidían con la card ni con
    // la columna Saldo de la ficha. Regla del cliente 2026-09-07: los tres
    // lugares dicen lo mismo, el neto.
    const saldoNeto = saldoNetoBySocio.get(s.profileId) ?? 0;
    const deuda = Math.max(0, saldoNeto);
    const saldoAFavor = Math.max(0, -saldoNeto);
    const tipos = tiposPorSocio.get(s.profileId);
    const docsCompletos = (tipos?.size ?? 0) >= TIPOS_REQUERIDOS.size;
    const tieneEmbarcacion = Boolean(s.profileId && embByProfile[s.profileId]);
    const datosIncompletos =
      !s.nombre?.trim() ||
      !s.apellido?.trim() ||
      !s.telefono?.trim() ||
      !s.tipoDocumento ||
      !s.numeroDocumento?.trim() ||
      !s.direccion?.trim() ||
      !s.condicionIva ||
      !tieneEmbarcacion;
    return {
      ...s,
      deuda: deuda.toFixed(2),
      // Crédito sin usar (pool FIFO). Puede convivir con deuda: un adelanto
      // targeteado a un comprobante nuevo no cancela una deuda vieja. Es el
      // mismo número que Cobranzas ofrece aplicar.
      saldoAFavor: saldoAFavor.toFixed(2),
      avisoVencimiento: avisoPorSocio.get(s.profileId) ?? null,
      // Moroso solo si además le queda deuda: si pagó (aunque sea con "Registrar
      // pago", que deja los cargos viejos en no_pagado), deuda = 0 y deja de
      // figurar como moroso. Un adelanto SIN aplicar no lo saca de moroso — la
      // deuda sigue viva hasta que el club lo aplique, mismo criterio que la ficha.
      estadoSocio: (morososSet.has(s.profileId) && deuda > 0.001 ? 'moroso' : 'activo') as
        | 'moroso'
        | 'activo',
      membershipStatus: s.membershipStatus as 'active' | 'inactivo',
      numeroSocio: s.numeroSocio,
      embarcacion: s.profileId ? (embByProfile[s.profileId] ?? null) : null,
      ubicacion: s.profileId ? (ubicacionByProfile[s.profileId] ?? null) : null,
      docsCompletos,
      // Días hasta el vencimiento del seguro (negativo = ya venció). `null` si
      // no está por vencer o no tiene fecha cargada.
      seguroVenceEnDias: seguroVenceBySocio.get(s.profileId) ?? null,
      datosIncompletos,
      fechaIngreso: s.membresiaCreatedAt?.toISOString() ?? null,
      invitados: invitadosBySocio.get(s.profileId) ?? [],
      accesosExternos: accesosBySocio.get(s.profileId) ?? [],
    };
  });

  return <UsuariosClient socios={sociosData} initialFiltro={initialFiltro} />;
}
