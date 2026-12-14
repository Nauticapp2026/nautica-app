import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getActiveMarina } from '@/lib/auth/session';
import { db } from '@/lib/db';
import {
  alertas,
  comunicaciones,
  documentos,
  embarcaciones,
  espacios,
  facturacion,
  memberships,
  movimientosCuentaCorriente,
  porteria,
  profiles,
} from '@/lib/db/schema';
import { and, asc, count, desc, eq, gte, inArray, lte, sql, sum } from 'drizzle-orm';

import { contarSociosConFacturasVencidas } from '@/lib/vencimientos-socio';
import { listarSegurosPorVencer } from '@/lib/documentacion-vencimientos';
import { DIAS_AVISO_VENCIMIENTO, fechaLegible, textoVencimiento } from '@/lib/documentacion-fechas';
import { todayArg } from '@/lib/dates';
import { AlertasOperativasList, type AlertaOperativa } from './alertas-operativas';
import { EmptyState } from '@/components/shared/empty-state';
import {
  AlertTriangle,
  Anchor,
  Bell,
  CalendarClock,
  FileText,
  MessageSquare,
  Plus,
  Ship,
  TrendingUp,
  Users,
} from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────

const TZ_AR = 'America/Argentina/Buenos_Aires';

function formatDate() {
  const now = new Date();
  const weekday = now.toLocaleDateString('es-AR', { timeZone: TZ_AR, weekday: 'long' });
  const day = now.toLocaleDateString('es-AR', { timeZone: TZ_AR, day: 'numeric' });
  const month = now.toLocaleDateString('es-AR', { timeZone: TZ_AR, month: 'long' });
  const year = now.toLocaleDateString('es-AR', { timeZone: TZ_AR, year: 'numeric' });
  return `${weekday[0].toUpperCase()}${weekday.slice(1)}, ${day} ${month[0].toUpperCase()}${month.slice(1)} ${year}`;
}

function formatCurrency(value: string | null): string {
  const n = parseFloat(value ?? '0');
  if (n === 0) return '$0';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace('.0', '')}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatShortDate(date: Date | null): string {
  if (!date) return '';
  return date.toLocaleDateString('es-AR', {
    timeZone: TZ_AR,
    day: 'numeric',
    month: 'short',
  });
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function MetricCard({
  icon,
  iconCls,
  value,
  label,
  sublabel,
  href,
}: {
  icon: React.ReactNode;
  /** Clases de fondo y color del ícono, según el tema del indicador (marca, plata, problema). */
  iconCls: string;
  value: string;
  label: string;
  sublabel?: string;
  href?: string;
}) {
  const inner = (
    <>
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-[14px] ${iconCls}`}>
        {icon}
      </div>
      <p className="text-deep text-[26px] font-extrabold">{value}</p>
      <p className="text-ink-muted mt-0.5 text-[13px]">{label}</p>
      {sublabel && (
        <p className="bg-danger-bg text-danger mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold">
          {sublabel}
        </p>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="rounded-card shadow-marea hover:shadow-marea-lift focus-visible:ring-primary block bg-white p-5 transition focus:outline-none focus-visible:ring-2"
      >
        {inner}
      </Link>
    );
  }

  return <div className="rounded-card shadow-marea bg-white p-5">{inner}</div>;
}

const TIPO_LABEL: Record<string, string> = {
  socios: 'Socios',
  publica: 'Pública',
};

const TIPO_CLS: Record<string, string> = {
  socios: 'bg-teal-tint text-primary',
  publica: 'bg-sage/40 text-deep',
};

const ROL_LABELS: Record<string, string> = {
  administrador_general: 'Admin',
  administrativo: 'Administrativo',
  operario: 'Operario',
  marinero: 'Marinero',
  contable: 'Contable',
  mantenimiento: 'Mantenimiento',
  comunicaciones: 'Comunicaciones',
  restaurantes: 'Restaurantes',
  socio: 'Socio',
  invitado: 'Invitado',
  proveedor: 'Proveedor',
  seguridad: 'Portería / Seguridad',
};

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  const ctx = await getActiveMarina();
  if (!ctx) return null;

  // Operarios no tienen vista de dashboard: van directo a Tareas.
  if (!ctx.profile.isSuperAdmin && ctx.activeMembership.rol === 'operario') {
    redirect('/tareas');
  }

  const gId = ctx.activeMembership.guarderiaId;
  const rolLabel = ROL_LABELS[ctx.activeMembership.rol] ?? ctx.activeMembership.rol;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  // Umbral de morosidad: socios con al menos un cargo no pagado anterior a
  // esta fecha entran como "deuda 2+ meses".
  const dosMesesAtras = new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());

  const [
    [{ totalEmbarcaciones }],
    [{ totalSocios }],
    [{ totalIngresos }],
    operariosList,
    comunicacionesList,
    alertasOperativasRows,
    morososRows,
    docsRows,
  ] = await Promise.all([
    // Solo embarcaciones cuyo dueño sigue siendo socio activo del club. Eliminar
    // un socio es baja blanda (la membresía pasa a 'removed' y sus barcos quedan
    // en la tabla), así que sin este cruce la card contaba barcos de socios que
    // ya no aparecen en ningún listado (caso Club Tester, 2026-09-25: 3 vs 2).
    db
      .select({ totalEmbarcaciones: count() })
      .from(embarcaciones)
      .innerJoin(
        memberships,
        and(
          eq(memberships.userId, embarcaciones.profileId),
          eq(memberships.guarderiaId, embarcaciones.guarderiaId),
          eq(memberships.rol, 'socio'),
          eq(memberships.status, 'active'),
        ),
      )
      .where(eq(embarcaciones.guarderiaId, gId)),

    db
      .select({ totalSocios: count() })
      .from(memberships)
      .where(
        and(
          eq(memberships.guarderiaId, gId),
          eq(memberships.rol, 'socio'),
          eq(memberships.status, 'active'),
        ),
      ),

    db
      .select({ totalIngresos: sum(facturacion.importe) })
      .from(facturacion)
      .where(
        and(
          eq(facturacion.guarderiaId, gId),
          eq(facturacion.estado, 'pagada'),
          gte(facturacion.emision, startOfMonth),
          lte(facturacion.emision, endOfMonth),
        ),
      ),

    db
      .select({
        id: memberships.id,
        nombre: profiles.nombre,
        apellido: profiles.apellido,
        email: profiles.email,
        rol: memberships.rol,
      })
      .from(memberships)
      .innerJoin(profiles, eq(profiles.id, memberships.userId))
      .where(
        and(
          eq(memberships.guarderiaId, gId),
          inArray(memberships.rol, ['operario', 'marinero']),
          eq(memberships.status, 'active'),
        ),
      ),

    db
      .select({
        id: comunicaciones.id,
        titulo: comunicaciones.titulo,
        tipo: comunicaciones.tipo,
        fecha: comunicaciones.fecha,
      })
      .from(comunicaciones)
      .where(and(eq(comunicaciones.guarderiaId, gId), eq(comunicaciones.publicar, true)))
      .orderBy(desc(comunicaciones.createdAt))
      .limit(3),

    db
      .select({
        id: alertas.id,
        tipo: alertas.tipo,
        estado: alertas.estado,
        mensaje: alertas.mensaje,
        createdAt: alertas.createdAt,
        porteriaId: alertas.porteriaId,
        socioId: alertas.socioId,
        socioNombre: profiles.nombre,
        socioApellido: profiles.apellido,
        socioEmail: profiles.email,
        socioTelefono: profiles.telefono,
        desde: porteria.desde,
        hasta: porteria.hasta,
        arribadaEn: porteria.arribadaEn,
        embarcacionNombre: embarcaciones.nombre,
        embarcacionMatricula: embarcaciones.matricula,
      })
      .from(alertas)
      .leftJoin(porteria, eq(porteria.id, alertas.porteriaId))
      .leftJoin(embarcaciones, eq(embarcaciones.id, porteria.embarcacionId))
      .leftJoin(espacios, eq(espacios.id, embarcaciones.espacioId))
      .leftJoin(
        profiles,
        sql`${profiles.id} = COALESCE(${alertas.socioId}, ${porteria.socioId}, ${embarcaciones.profileId}, ${espacios.ocupanteId})`,
      )
      .where(and(eq(alertas.guarderiaId, gId), eq(alertas.estado, 'pendiente')))
      .orderBy(asc(alertas.tipo), desc(alertas.createdAt))
      .limit(500),

    // Socios morosos (2+ meses): cualquier cargo no_pagado de >= 2 meses
    // identifica al socio. Quedamos con sus IDs distintos.
    db
      .selectDistinct({ socioId: movimientosCuentaCorriente.socioId })
      .from(movimientosCuentaCorriente)
      .innerJoin(memberships, eq(memberships.userId, movimientosCuentaCorriente.socioId))
      .where(
        and(
          eq(memberships.guarderiaId, gId),
          eq(memberships.rol, 'socio'),
          eq(memberships.status, 'active'),
          eq(movimientosCuentaCorriente.estado, 'no_pagado'),
          lte(movimientosCuentaCorriente.fecha, dosMesesAtras),
        ),
      ),

    // Para calcular socios con documentación incompleta. Traemos cada
    // (socioId, tipo de documento) y agrupamos en JS — un socio se considera
    // completo si tiene al menos un documento de cada uno de los 3 tipos.
    db
      .select({
        profileId: profiles.id,
        tipo: documentos.tipo,
      })
      .from(memberships)
      .innerJoin(profiles, eq(profiles.id, memberships.userId))
      .leftJoin(documentos, eq(documentos.profileId, profiles.id))
      .where(
        and(
          eq(memberships.guarderiaId, gId),
          eq(memberships.rol, 'socio'),
          eq(memberships.status, 'active'),
        ),
      ),
  ]);

  // Socios morosos + monto total a cobrar. `morososRows` son CANDIDATOS: tienen
  // un cargo no_pagado de 2+ meses. Pero solo son morosos de verdad si su saldo
  // NETO (todo el debe - todo el haber) sigue positivo. Sin el neto, un socio
  // que pagó con "Registrar pago" (haber con estado 'pagado', cargos viejos
  // quedan no_pagado) figuraba moroso para siempre. Mismo criterio que la card
  // "Saldo" y el filtro de /usuarios.
  const candidatosMorososIds = morososRows.map((r) => r.socioId);
  const morososIds: string[] = [];
  let deudaAcum = 0;
  if (candidatosMorososIds.length > 0) {
    const saldos = await db
      .select({
        socioId: movimientosCuentaCorriente.socioId,
        totalDebe: sum(movimientosCuentaCorriente.debe),
        totalHaber: sum(movimientosCuentaCorriente.haber),
      })
      .from(movimientosCuentaCorriente)
      .where(inArray(movimientosCuentaCorriente.socioId, candidatosMorososIds))
      .groupBy(movimientosCuentaCorriente.socioId);
    for (const s of saldos) {
      const neto = parseFloat(s.totalDebe ?? '0') - parseFloat(s.totalHaber ?? '0');
      if (neto > 0.001) {
        morososIds.push(s.socioId);
        deudaAcum += neto;
      }
    }
  }
  const deudaTotal = String(deudaAcum);

  // Socios con documentación incompleta: un socio se considera completo si
  // tiene al menos un documento de cada uno de los 3 tipos.
  const TIPOS_REQUERIDOS = new Set(['carnet_nautico', 'matricula', 'seguro']);
  const tiposPorSocio = new Map<string, Set<string>>();
  for (const r of docsRows) {
    if (!tiposPorSocio.has(r.profileId)) tiposPorSocio.set(r.profileId, new Set());
    if (r.tipo && TIPOS_REQUERIDOS.has(r.tipo)) {
      tiposPorSocio.get(r.profileId)!.add(r.tipo);
    }
  }
  let sociosDocsIncompletos = 0;
  for (const tipos of tiposPorSocio.values()) {
    if (tipos.size < TIPOS_REQUERIDOS.size) sociosDocsIncompletos++;
  }

  // Socios con al menos una factura YA vencida (pedido del cliente 2026-09-15).
  // Es otra cosa que "moroso": moroso mira el saldo neto y pide 2+ meses de
  // antigüedad; esto mira el VENCIMIENTO de cada comprobante, así que avisa el
  // día después de que venció, mucho antes de que el socio sea moroso.
  const sociosFacturasVencidas = await contarSociosConFacturasVencidas(gId);

  // Seguros que vencen en los próximos 7 días o ya vencieron (pedido del cliente
  // 2026-10-19). Solo SEGUROS: el certificado náutico es del socio y no se le muestra al club.
  const segurosPorVencer = await listarSegurosPorVencer(gId);
  const hoyArg = todayArg();

  const alertasOperativas: AlertaOperativa[] = alertasOperativasRows.map((r) => ({
    id: r.id,
    tipo: r.tipo as 'retorno_proximo' | 'sin_respuesta',
    mensaje: r.mensaje,
    createdAt: r.createdAt.toISOString(),
    porteriaId: r.porteriaId,
    socioNombre:
      [r.socioNombre, r.socioApellido].filter(Boolean).join(' ') || r.socioEmail || 'Sin socio',
    socioTelefono: r.socioTelefono,
    desde: r.desde ? r.desde.toISOString() : null,
    hasta: r.hasta ? r.hasta.toISOString() : null,
    arribadaEn: r.arribadaEn ? r.arribadaEn.toISOString() : null,
    embarcacion: r.embarcacionMatricula
      ? `${r.embarcacionNombre ?? ''} (${r.embarcacionMatricula})`.trim()
      : r.embarcacionNombre,
  }));

  return (
    <div className="space-y-6 p-4 md:p-8">
      {/* Header */}
      <div>
        <h1 className="page-title">Bienvenido, {rolLabel}</h1>
        <p className="page-subtitle mt-1">{formatDate()}</p>
      </div>

      {/* Metric cards */}
      {/* Seis tarjetas: 3 por fila en desktop. Con 5 columnas la sexta quedaba
          sola en una segunda fila. */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {/* Ícono por tema: operación en teal, plata en salvia, problemas en rojo y naranja. */}
        <MetricCard
          icon={<Ship className="h-5 w-5" />}
          iconCls="bg-primary text-white"
          value={String(totalEmbarcaciones)}
          label="Embarcaciones en guardería"
        />
        <MetricCard
          icon={<Users className="h-5 w-5" />}
          iconCls="bg-sea text-deep"
          value={String(totalSocios)}
          label="Socios activos"
        />
        <MetricCard
          icon={<TrendingUp className="h-5 w-5" />}
          iconCls="bg-sage text-deep"
          value={formatCurrency(totalIngresos)}
          label="Ingresos del mes"
        />
        <MetricCard
          icon={<AlertTriangle className="h-5 w-5" />}
          iconCls="bg-danger-bg text-danger"
          value={String(morososIds.length)}
          label="Socios con deuda 2+ meses"
          sublabel={`${formatCurrency(deudaTotal)} a cobrar`}
          href="/usuarios?filtro=morosos"
        />
        <MetricCard
          icon={<CalendarClock className="h-5 w-5" />}
          iconCls="bg-warning-bg text-warning"
          value={String(sociosFacturasVencidas)}
          label="Socios con facturas vencidas"
          href="/usuarios?filtro=facturas-vencidas"
        />
        <MetricCard
          icon={<FileText className="h-5 w-5" />}
          iconCls="bg-teal-tint text-primary"
          value={String(sociosDocsIncompletos)}
          label="Socios con documentación incompleta"
          href="/usuarios?filtro=docs-incompletas"
        />
      </div>

      {/* Alertas + Operarios */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Alertas operativas — monitoreo de retorno de embarcaciones */}
        <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Bell className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            <h2 className="text-deep text-[15px] font-bold">Alertas</h2>
          </div>
          <AlertasOperativasList alertas={alertasOperativas} />
        </div>

        {/* Operarios / Marineros */}
        <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Anchor className="h-4 w-4" style={{ color: 'var(--primary)' }} />
              <h2 className="text-deep text-[15px] font-bold">Operarios / Marineros</h2>
            </div>
          </div>
          {operariosList.length === 0 ? (
            <EmptyState
              icon={<Ship className="h-7 w-7 opacity-40" />}
              text="No hay operarios ni marineros cargados."
            />
          ) : (
            <div className="space-y-2">
              {operariosList.map((o) => {
                const nombre = [o.nombre, o.apellido].filter(Boolean).join(' ') || o.email;
                const inicial = (o.nombre?.[0] ?? o.email?.[0] ?? '?').toUpperCase();
                return (
                  <div
                    key={o.id}
                    className="bg-foam flex items-center gap-3 rounded-[14px] px-4 py-3"
                  >
                    <div className="bg-sea text-deep flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                      {inicial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium" style={{ color: 'var(--ink)' }}>
                        {nombre}
                      </p>
                      <p className="text-ink-muted/60 truncate text-xs">{o.email}</p>
                    </div>
                    <span className="bg-teal-tint text-primary shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium">
                      {ROL_LABELS[o.rol] ?? o.rol}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Documentación con vencimiento próximo — solo seguros, fecha cargada por el club */}
      <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
        <div className="mb-1 flex items-center gap-2">
          <FileText className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          <h2 className="text-deep text-[15px] font-bold">Documentación con vencimiento próximo</h2>
        </div>
        <p className="text-ink-muted/85 mb-4 text-xs">
          Seguros de socios que vencen en los próximos {DIAS_AVISO_VENCIMIENTO} días o que ya
          vencieron. La fecha se carga en la ficha de cada socio, en Documentación.
        </p>
        {segurosPorVencer.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-7 w-7 opacity-40" />}
            text={`No hay seguros por vencer en los próximos ${DIAS_AVISO_VENCIMIENTO} días.`}
          />
        ) : (
          <div className="space-y-2">
            {segurosPorVencer.map((s) => {
              const nombre = [s.nombre, s.apellido].filter(Boolean).join(' ') || s.email || 'Socio';
              const vencido = s.dias < 0;
              return (
                <Link
                  key={s.documentoId}
                  href={`/usuarios/${s.socioId}?tab=documentacion`}
                  className="bg-foam hover:bg-teal-tint flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] px-4 py-3 transition"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" style={{ color: 'var(--ink)' }}>
                      {nombre}
                    </p>
                    <p className="text-ink-muted/85 text-xs">
                      Seguro · vence el {fechaLegible(s.vencimiento)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      vencido ? 'bg-danger-bg text-danger' : 'bg-warning-bg text-warning'
                    }`}
                  >
                    {textoVencimiento(s.vencimiento, hoyArg)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Comunicaciones recientes */}
      <div className="rounded-card shadow-marea bg-white p-4 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          <h2 className="text-deep text-[15px] font-bold">Comunicaciones recientes</h2>
        </div>
        {comunicacionesList.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-7 w-7 opacity-40" />}
            text="No hay comunicaciones publicadas aún."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {comunicacionesList.map((c) => {
              const tipoKey = c.tipo ?? 'socios';
              return (
                <div key={c.id} className="bg-foam rounded-[14px] px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                        {c.titulo}
                      </p>
                      <p className="text-ink-muted/60 mt-0.5 text-xs">{formatShortDate(c.fecha)}</p>
                    </div>
                    <span
                      className={`mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        TIPO_CLS[tipoKey] ?? 'bg-foam text-ink-muted'
                      }`}
                    >
                      {TIPO_LABEL[tipoKey] ?? tipoKey}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
