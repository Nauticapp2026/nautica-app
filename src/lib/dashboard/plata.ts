/**
 * Los números de plata del dashboard (solo servidor): qué entró este mes, qué
 * falta cobrar, qué falta pagar, cuánto hay en las cajas y cómo viene la
 * cobranza de los últimos meses.
 *
 * Scope (CLAUDE.md regla 1): `movimientos_cuenta_corriente` no tiene
 * `guarderia_id` —cuelga del socio—, así que se filtra por los socios del club
 * vía `memberships`. Se usa una subconsulta en vez de un join para que un socio
 * con más de una membresía no duplique importes.
 */

import { and, eq, gte, inArray, sql } from 'drizzle-orm';

import { aplicadoPorComprobante } from '@/lib/cuentas-a-pagar/consultas';
import { redondear, signoDe } from '@/lib/cuentas-a-pagar/constantes';
import { db } from '@/lib/db';
import { cpComprobantes, memberships, movimientosCuentaCorriente } from '@/lib/db/schema';
import { INSTRUMENTO_VALUES, type Instrumento } from '@/lib/tesoreria/instrumentos';
import { listarTesoreria } from '@/lib/tesoreria/movimientos';

const TZ_AR = 'America/Argentina/Buenos_Aires';

/**
 * La zona va SIEMPRE como literal dentro del SQL, nunca interpolada como
 * parámetro: Drizzle emitiría un placeholder distinto en el SELECT y en el
 * GROUP BY ($1 y $6), y para Postgres dos placeholders no son la misma
 * expresión — rechaza la consulta con "column ... must appear in the GROUP BY
 * clause". Es una constante nuestra, no entra nada del usuario.
 */
const EN_HORA_AR = sql.raw(`at time zone '${TZ_AR}'`);

/** Meses que muestra la tendencia de cobranza, el actual incluido. */
export const MESES_TENDENCIA = 6;

export type PuntoCobranza = {
  /** 'YYYY-MM-01' del mes, en hora Argentina. */
  mes: string;
  monto: number;
};

export type ResumenPlata = {
  /** Cobrado en el mes en curso: los haberes de cuenta corriente, por su fecha. */
  cobradoMes: number;
  /** Lo que los socios activos deben en total (saldo neto deudor). */
  totalACobrar: number;
  /** Saldo de los comprobantes de Cuentas a pagar todavía abiertos. */
  totalAPagar: number;
  /** Saldo consolidado de todos los instrumentos de Tesorería. */
  saldoTesoreria: number;
  /** Un punto por mes, del más viejo al actual. Los meses sin cobranza van en 0. */
  tendencia: PuntoCobranza[];
};

export async function resumenPlata(guarderiaId: string): Promise<ResumenPlata> {
  const [cobranza, totalACobrar, totalAPagar, saldoTesoreria] = await Promise.all([
    cobranzaPorMes(guarderiaId),
    deudaDeSocios(guarderiaId),
    saldoCuentasAPagar(guarderiaId),
    saldoDeTesoreria(guarderiaId),
  ]);

  return {
    cobradoMes: cobranza.at(-1)?.monto ?? 0,
    totalACobrar,
    totalAPagar,
    saldoTesoreria,
    tendencia: cobranza,
  };
}

/**
 * Cobranza de los últimos `MESES_TENDENCIA` meses, uno por punto. Agrupa por mes
 * calendario argentino (la columna es timestamptz, guardada en UTC) y completa
 * con ceros los meses en los que no entró nada, para que la serie no tenga
 * huecos.
 */
async function cobranzaPorMes(guarderiaId: string): Promise<PuntoCobranza[]> {
  const sociosDelClub = db
    .select({ id: memberships.userId })
    .from(memberships)
    .where(and(eq(memberships.guarderiaId, guarderiaId), eq(memberships.rol, 'socio')));

  const mesDe = sql`date_trunc('month', ${movimientosCuentaCorriente.fecha} ${EN_HORA_AR})`;
  // El límite vuelve a timestamptz con un segundo `at time zone`: si se dejara
  // como timestamp local, Postgres lo compararía contra la columna (timestamptz)
  // interpretándolo en UTC y la ventana se correría tres horas.
  const primerMes = sql`(date_trunc('month', (now() ${EN_HORA_AR})) - ${sql.raw(`interval '${MESES_TENDENCIA - 1} months'`)}) ${EN_HORA_AR}`;

  const filas = await db
    .select({
      mes: sql<string>`to_char(${mesDe}, 'YYYY-MM-DD')`,
      monto: sql<string>`coalesce(sum(${movimientosCuentaCorriente.haber}), 0)`,
    })
    .from(movimientosCuentaCorriente)
    .where(
      and(
        inArray(movimientosCuentaCorriente.socioId, sociosDelClub),
        gte(movimientosCuentaCorriente.fecha, sql`${primerMes}`),
      ),
    )
    .groupBy(mesDe)
    .orderBy(mesDe);

  const porMes = new Map(filas.map((f) => [f.mes, redondear(Number(f.monto))]));

  // Esqueleto de los últimos N meses, para que la serie siempre tenga el mismo
  // largo aunque el club no haya cobrado nada.
  const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: TZ_AR }));
  const puntos: PuntoCobranza[] = [];
  for (let i = MESES_TENDENCIA - 1; i >= 0; i--) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    puntos.push({ mes: clave, monto: porMes.get(clave) ?? 0 });
  }
  return puntos;
}

/**
 * Lo que el club tiene para cobrar: la suma de los saldos deudores de sus
 * socios activos. Se mira el saldo NETO de cada uno (todo el debe menos todo el
 * haber) y se suman solo los positivos — un socio con crédito a favor no
 * descuenta la deuda de los demás. Mismo criterio que la card de morosos.
 */
async function deudaDeSocios(guarderiaId: string): Promise<number> {
  const filas = await db
    .select({
      socioId: movimientosCuentaCorriente.socioId,
      neto: sql<string>`sum(coalesce(${movimientosCuentaCorriente.debe}, 0) - coalesce(${movimientosCuentaCorriente.haber}, 0))`,
    })
    .from(movimientosCuentaCorriente)
    .innerJoin(memberships, eq(memberships.userId, movimientosCuentaCorriente.socioId))
    .where(
      and(
        eq(memberships.guarderiaId, guarderiaId),
        eq(memberships.rol, 'socio'),
        eq(memberships.status, 'active'),
      ),
    )
    .groupBy(movimientosCuentaCorriente.socioId);

  let total = 0;
  for (const f of filas) {
    const neto = Number(f.neto);
    if (neto > 0.001) total += neto;
  }
  return redondear(total);
}

/**
 * Saldo de los comprobantes abiertos (H ingresado / A autorizado), con o sin
 * vencimiento cargado. Solo los de signo positivo: una nota de crédito o un
 * anticipo restan deuda, no son algo a pagar.
 */
async function saldoCuentasAPagar(guarderiaId: string): Promise<number> {
  const filas = await db
    .select({
      id: cpComprobantes.id,
      tipo: cpComprobantes.tipoComprobante,
      total: cpComprobantes.total,
    })
    .from(cpComprobantes)
    .where(
      and(eq(cpComprobantes.guarderiaId, guarderiaId), inArray(cpComprobantes.estado, ['H', 'A'])),
    );

  const positivos = filas.filter((f) => signoDe(f.tipo) === 1);
  const aplicado = await aplicadoPorComprobante(
    guarderiaId,
    positivos.map((f) => f.id),
  );

  let total = 0;
  for (const f of positivos) {
    const saldo = Number(f.total) - (aplicado.get(f.id) ?? 0);
    if (saldo > 0) total += saldo;
  }
  return redondear(total);
}

/**
 * Saldo consolidado de Tesorería a hoy. Reusa el cálculo de la pantalla para no
 * tener dos versiones de la verdad; eso implica cargar todos los movimientos del
 * club, así que es la consulta más cara del dashboard.
 */
async function saldoDeTesoreria(guarderiaId: string): Promise<number> {
  const { consolidado } = await listarTesoreria(guarderiaId, {
    desde: null,
    hasta: null,
    instrumentos: INSTRUMENTO_VALUES as Instrumento[],
  });
  return consolidado.saldoFinal;
}
