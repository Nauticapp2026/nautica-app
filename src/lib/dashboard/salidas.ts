/**
 * Socios en el agua: quién está navegando ahora y quién sale hoy.
 *
 * Usa la misma lectura de `porteria` que el panel de Salidas de super admin
 * (`estadoSalida` en `super-admin/salidas/salidas-client.tsx`): importa si la
 * embarcación está AFUERA, no el estado interno del QR.
 *
 *   · Navegando  — el socio pasó por portería (`socio_ingreso_en`) y todavía no
 *                  arribó. Sin ventana de tiempo: si salió ayer y no volvió,
 *                  sigue en el agua (y además lo levantan las alertas).
 *   · Por navegar — salida cargada que todavía no pasó por portería y cuya
 *                  fecha de salida es HOY (hora argentina).
 *
 * La ventana de "por navegar" no es decorativa: las salidas no se vencen solas.
 * Sin el filtro por día, una salida que se cargó y nunca se usó queda listada
 * para siempre (en producción había una del 14-jun-2026 todavía "programada").
 */

import { and, asc, eq, isNull, ne, or, sql } from 'drizzle-orm';

import { db } from '@/lib/db';
import { embarcaciones, porteria, profiles } from '@/lib/db/schema';

const TZ_AR = 'America/Argentina/Buenos_Aires';

/**
 * La zona va como literal, nunca como parámetro: dos placeholders distintos no
 * son la misma expresión para Postgres. Es una constante nuestra.
 */
const EN_HORA_AR = sql.raw(`at time zone '${TZ_AR}'`);

/** Tope defensivo: un club no tiene cientos de barcos afuera a la vez. */
const LIMITE = 100;

export type SalidaEnCurso = {
  id: string;
  socio: string;
  embarcacion: string | null;
  /** ISO. Cuándo salió o cuándo sale. */
  desde: string | null;
  /** ISO. A qué hora dijo que volvía. */
  hasta: string | null;
};

export type EnElAgua = {
  navegando: SalidaEnCurso[];
  porNavegar: SalidaEnCurso[];
};

function nombreSocio(nombre: string | null, apellido: string | null, email: string | null): string {
  return [nombre, apellido].filter(Boolean).join(' ') || email || 'Socio';
}

function nombreEmbarcacion(nombre: string | null, matricula: string | null): string | null {
  if (!nombre && !matricula) return null;
  if (!matricula) return nombre;
  return `${nombre ?? ''} (${matricula})`.trim();
}

export async function listarEnElAgua(guarderiaId: string): Promise<EnElAgua> {
  const salioHoy = sql`(${porteria.desde} ${EN_HORA_AR})::date = (now() ${EN_HORA_AR})::date`;
  const yaPasoPorPorteria = sql`${porteria.socioIngresoEn} is not null`;

  const filas = await db
    .select({
      id: porteria.id,
      desde: porteria.desde,
      hasta: porteria.hasta,
      ingresoEn: porteria.socioIngresoEn,
      socioNombre: profiles.nombre,
      socioApellido: profiles.apellido,
      socioEmail: profiles.email,
      embarcacionNombre: embarcaciones.nombre,
      embarcacionMatricula: embarcaciones.matricula,
    })
    .from(porteria)
    .leftJoin(profiles, eq(profiles.id, porteria.socioId))
    .leftJoin(embarcaciones, eq(embarcaciones.id, porteria.embarcacionId))
    .where(
      and(
        eq(porteria.guarderiaId, guarderiaId),
        eq(porteria.tipo, 'salida'),
        // `estado` tiene default pero es nullable en el schema: una fila con
        // NULL no es una salida cancelada, así que entra igual.
        or(isNull(porteria.estado), ne(porteria.estado, 'revocado')),
        isNull(porteria.arribadaEn),
        or(yaPasoPorPorteria, salioHoy),
      ),
    )
    .orderBy(asc(porteria.desde))
    .limit(LIMITE);

  const navegando: SalidaEnCurso[] = [];
  const porNavegar: SalidaEnCurso[] = [];

  for (const f of filas) {
    const item: SalidaEnCurso = {
      id: f.id,
      socio: nombreSocio(f.socioNombre, f.socioApellido, f.socioEmail),
      embarcacion: nombreEmbarcacion(f.embarcacionNombre, f.embarcacionMatricula),
      desde: f.desde ? f.desde.toISOString() : null,
      hasta: f.hasta ? f.hasta.toISOString() : null,
    };
    if (f.ingresoEn) navegando.push(item);
    else porNavegar.push(item);
  }

  return { navegando, porNavegar };
}
