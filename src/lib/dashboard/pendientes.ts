/**
 * Datos del bloque "Requiere atención" y de la ocupación de espacios del dashboard
 * (solo servidor). Todas las consultas reciben el `guarderia_id` del admin actual y
 * filtran por él (CLAUDE.md regla 1).
 *
 * Cada contador junta lo que YA está vencido y lo que vence dentro de la ventana de
 * aviso, porque en el bloque se muestran como una sola línea con dos tonos.
 */

import { and, count, eq, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';

import { aplicadoPorComprobante } from '@/lib/cuentas-a-pagar/consultas';
import { redondear, signoDe } from '@/lib/cuentas-a-pagar/constantes';
import { addDiasYmd, todayArg } from '@/lib/dates';
import { db } from '@/lib/db';
import {
  bienUsoPlanes,
  bienesUso,
  cpComprobantes,
  documentos,
  espacios,
  memberships,
  profiles,
  solicitudesLavado,
  solicitudesMembership,
} from '@/lib/db/schema';

/** Días de anticipación con los que un vencimiento entra al bloque de pendientes. */
export const DIAS_AVISO_PENDIENTES = 7;

// ─── Ocupación de espacios ──────────────────────────────────────────────────

export type Ocupacion = {
  /** Espacios ALQUILABLES: no incluye los bloqueados. */
  total: number;
  ocupados: number;
  reservados: number;
  disponibles: number;
  /** Fuera de servicio por decisión del club (rotos, en obra, los usa el dueño). */
  bloqueados: number;
  /** 0–100, redondeado. 0 si el club todavía no cargó espacios. */
  porcentaje: number;
};

/**
 * Ocupación del club por estado del espacio. Mismo criterio que la pantalla
 * /espacios: manda `espacios.estado`, no `ocupanteId` (un espacio puede estar
 * reservado sin ocupante asignado). `estado` es nullable: NULL cuenta como
 * disponible, igual que el default de la columna.
 */
export async function contarOcupacion(guarderiaId: string): Promise<Ocupacion> {
  const filas = await db
    .select({ estado: espacios.estado, cantidad: count() })
    .from(espacios)
    .where(eq(espacios.guarderiaId, guarderiaId))
    .groupBy(espacios.estado);

  let ocupados = 0;
  let reservados = 0;
  let disponibles = 0;
  let bloqueados = 0;
  for (const f of filas) {
    if (f.estado === 'ocupado') ocupados += f.cantidad;
    else if (f.estado === 'reservado') reservados += f.cantidad;
    else if (f.estado === 'bloqueado') bloqueados += f.cantidad;
    else disponibles += f.cantidad;
  }

  // Los bloqueados quedan FUERA del total: el total es lo que el club puede
  // alquilar hoy. Si contaran, el porcentaje de ocupación castigaría al club
  // por tener un espacio roto. Ojo con el `else` de arriba, que es el cajón de
  // sastre: antes de la mig 0182 un estado nuevo caía en "disponible".
  const total = ocupados + reservados + disponibles;
  return {
    total,
    ocupados,
    reservados,
    disponibles,
    bloqueados,
    porcentaje: total === 0 ? 0 : Math.round((ocupados / total) * 100),
  };
}

// ─── Pendientes ─────────────────────────────────────────────────────────────

/** Un contador partido en "ya vencido" y "vence dentro de la ventana de aviso". */
export type VencimientoSplit = { vencidos: number; proximos: number };

export type Pendientes = {
  /** Socios que pidieron entrar al club y nadie respondió. */
  solicitudesSocio: number;
  /** Lavados que pidió un socio desde la app y ningún operario tomó. */
  lavados: number;
  cuentasAPagar: VencimientoSplit & {
    /** Suma del saldo pendiente de esos comprobantes, en pesos. */
    monto: number;
  };
  mantenimientos: VencimientoSplit;
};

export async function contarPendientes(guarderiaId: string): Promise<Pendientes> {
  const hoy = todayArg();
  const limite = addDiasYmd(hoy, DIAS_AVISO_PENDIENTES);

  const [[{ solicitudes }], [{ lavados }], cuentasAPagar, mantenimientos] = await Promise.all([
    db
      .select({ solicitudes: count() })
      .from(solicitudesMembership)
      .where(
        and(
          eq(solicitudesMembership.guarderiaId, guarderiaId),
          eq(solicitudesMembership.estado, 'pendiente'),
        ),
      ),

    db
      .select({ lavados: count() })
      .from(solicitudesLavado)
      .where(
        and(
          eq(solicitudesLavado.guarderiaId, guarderiaId),
          eq(solicitudesLavado.estado, 'pendiente'),
        ),
      ),

    contarCuentasAPagar(guarderiaId, hoy, limite),
    contarMantenimientos(guarderiaId, hoy, limite),
  ]);

  return { solicitudesSocio: solicitudes, lavados, cuentasAPagar, mantenimientos };
}

/**
 * Comprobantes de Cuentas a pagar abiertos (H ingresado / A autorizado) con
 * vencimiento hasta `limite`. El saldo no se guarda: es el total menos lo que
 * aplicaron los pagos vigentes del Circuito de pagos. Solo se cuentan los de
 * signo positivo (factura y nota de débito): una nota de crédito o un anticipo
 * restan deuda, no son algo "a pagar".
 */
async function contarCuentasAPagar(
  guarderiaId: string,
  hoy: string,
  limite: string,
): Promise<VencimientoSplit & { monto: number }> {
  const filas = await db
    .select({
      id: cpComprobantes.id,
      tipo: cpComprobantes.tipoComprobante,
      total: cpComprobantes.total,
      vencimiento: cpComprobantes.fechaVencimiento,
    })
    .from(cpComprobantes)
    .where(
      and(
        eq(cpComprobantes.guarderiaId, guarderiaId),
        inArray(cpComprobantes.estado, ['H', 'A']),
        isNotNull(cpComprobantes.fechaVencimiento),
        lte(cpComprobantes.fechaVencimiento, limite),
      ),
    );

  const positivos = filas.filter((f) => signoDe(f.tipo) === 1);
  const aplicado = await aplicadoPorComprobante(
    guarderiaId,
    positivos.map((f) => f.id),
  );

  const res = { vencidos: 0, proximos: 0, monto: 0 };
  for (const f of positivos) {
    const saldo = redondear(Number(f.total) - (aplicado.get(f.id) ?? 0));
    if (saldo <= 0) continue;
    res.monto += saldo;
    if ((f.vencimiento as string) < hoy) res.vencidos++;
    else res.proximos++;
  }
  res.monto = redondear(res.monto);
  return res;
}

/**
 * Planes de mantenimiento preventivo activos con fecha agendada hasta `limite`.
 * Un bien dado de baja ya no se mantiene (mismo criterio que el cron de avisos).
 */
async function contarMantenimientos(
  guarderiaId: string,
  hoy: string,
  limite: string,
): Promise<VencimientoSplit> {
  const filas = await db
    .select({ proxima: bienUsoPlanes.proximaFecha })
    .from(bienUsoPlanes)
    .innerJoin(bienesUso, eq(bienesUso.id, bienUsoPlanes.bienId))
    .where(
      and(
        eq(bienUsoPlanes.guarderiaId, guarderiaId),
        eq(bienUsoPlanes.activo, true),
        isNull(bienesUso.fechaBaja),
        isNotNull(bienUsoPlanes.proximaFecha),
        lte(bienUsoPlanes.proximaFecha, limite),
      ),
    );

  const res = { vencidos: 0, proximos: 0 };
  for (const f of filas) {
    if ((f.proxima as string) < hoy) res.vencidos++;
    else res.proximos++;
  }
  return res;
}

// ─── Documentación de socios ────────────────────────────────────────────────

/**
 * Un socio está completo cuando tiene al menos un documento de cada tipo. El
 * enum `tipo_documento_adjunto` tiene exactamente estos tres —carnet náutico,
 * matrícula y seguro—, así que alcanza con contar los distintos que subió.
 */
const TIPOS_DOCUMENTO_REQUERIDOS = 3;

/**
 * Socios activos a los que les falta algún tipo de documento. Agrupa en la base
 * (antes traía una fila por cada par socio × documento del club y los contaba en
 * memoria, miles de filas para mostrar un número).
 *
 * Lee `documentos.tipo` y nada más: la fecha de vencimiento del certificado
 * náutico es privada del socio y el club no la ve (CLAUDE.md regla 8).
 */
export async function contarSociosDocsIncompletos(guarderiaId: string): Promise<number> {
  const incompletos = db
    .select({ socioId: profiles.id })
    .from(memberships)
    .innerJoin(profiles, eq(profiles.id, memberships.userId))
    .leftJoin(documentos, eq(documentos.profileId, profiles.id))
    .where(
      and(
        eq(memberships.guarderiaId, guarderiaId),
        eq(memberships.rol, 'socio'),
        eq(memberships.status, 'active'),
      ),
    )
    .groupBy(profiles.id)
    .having(sql`count(distinct ${documentos.tipo}) < ${TIPOS_DOCUMENTO_REQUERIDOS}`)
    .as('incompletos');

  const [fila] = await db.select({ total: count() }).from(incompletos);
  return fila?.total ?? 0;
}
