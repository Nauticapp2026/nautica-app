'use client';

import { useMemo, useState } from 'react';
import { Receipt, Search, X } from 'lucide-react';

import { normalizarBusqueda } from '@/lib/buscador';
import { argYmd, formatArgentinaDate } from '@/lib/dates';
import { EmptyState } from '@/components/shared/empty-state';
import { CobranzaTabla, type CobranzaRow } from './cobranza-tabla';
import type { PeriodoAnulacion } from '@/lib/periodo-anulacion';
import { PaywayCobrosList, type CobroPayway } from './payway-cobros-list';
import { escribirTabEnUrl, type CobranzasTab } from '@/lib/tab-url';

type TabKey = CobranzasTab;

// Fila de la vista unificada "Todas": recibos manuales (RC-) y cobros por
// débito automático juntos, ordenados por fecha. Para el detalle completo de
// cada origen están las otras dos pestañas.
type FilaTodas = {
  id: string;
  fecha: string | null;
  socio: string;
  origen: 'Recibo' | 'Débito automático';
  referencia: string;
  monto: number;
  estadoLabel: string;
  estadoCls: string;
};

function fmtMoney(value: number): string {
  return `$${value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const PAYWAY_ESTADO: Record<string, { label: string; cls: string }> = {
  aprobado: { label: 'Aprobado', cls: 'bg-teal-tint text-primary' },
  rechazado: { label: 'Rechazado', cls: 'bg-danger-bg text-danger' },
  error: { label: 'Error', cls: 'bg-warning-bg text-warning' },
  pendiente: { label: 'Pendiente', cls: 'bg-warning-bg text-warning' },
};

export function CobranzasTabsClient({
  cobranzas,
  cobrosPayway,
  periodoAnulacion,
  initialTab = 'todas',
}: {
  cobranzas: CobranzaRow[];
  cobrosPayway: CobroPayway[];
  /** Hasta cuándo el club permite anular un recibo (Configuración). */
  periodoAnulacion: PeriodoAnulacion;
  // Pestaña inicial desde el ?tab= (refrescar mantiene la vista).
  initialTab?: TabKey;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  // Filtros comunes a las tres pestañas (pedido del cliente 2026-09-16): socio
  // (nombre, razón social o nº de socio) y rango de fechas del cobro. Se
  // aplican ANTES de armar cada tabla, así los contadores de las pestañas y la
  // exportación de Cobranzas muestran lo mismo que se ve.
  const [busqueda, setBusqueda] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const hayFiltros = Boolean(busqueda.trim() || desde || hasta);

  function cambiarTab(t: TabKey) {
    setActiveTab(t);
    escribirTabEnUrl(t, 'todas');
  }

  function limpiarFiltros() {
    setBusqueda('');
    setDesde('');
    setHasta('');
  }

  // Día calendario argentino del cobro contra el rango elegido (también en
  // días): un cobro de las 23:30 del 5 en Buenos Aires es del 5, no del 6.
  function enRango(iso: string | null): boolean {
    const dia = argYmd(iso);
    if (!dia) return !desde && !hasta;
    if (desde && dia < desde) return false;
    if (hasta && dia > hasta) return false;
    return true;
  }

  const q = normalizarBusqueda(busqueda);

  const cobranzasFiltradas = useMemo(
    () =>
      cobranzas.filter((c) => {
        if (
          q &&
          !normalizarBusqueda(
            `${c.socioNombre} ${c.socioRazonSocial} ${c.numeroSocio ?? ''}`,
          ).includes(q)
        ) {
          return false;
        }
        return enRango(c.fecha);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- enRango solo depende de desde/hasta
    [cobranzas, q, desde, hasta],
  );

  const cobrosFiltrados = useMemo(
    () =>
      cobrosPayway.filter((c) => {
        if (q && !normalizarBusqueda(c.socioNombre).includes(q)) return false;
        return enRango(c.createdAt);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- enRango solo depende de desde/hasta
    [cobrosPayway, q, desde, hasta],
  );

  const filasTodas = useMemo<FilaTodas[]>(() => {
    const deRecibos = cobranzasFiltradas.map<FilaTodas>((c) => ({
      id: `rc-${c.id}`,
      fecha: c.fecha,
      socio: c.socioRazonSocial,
      origen: 'Recibo',
      referencia: c.codigo ?? '—',
      // Anulado: el cobro quedó revertido — monto efectivo $0 (igual que la
      // tabla de Cobranzas).
      monto: c.anulada ? 0 : parseFloat(c.importe || '0'),
      estadoLabel: c.anulada ? 'Anulado' : 'Vigente',
      estadoCls: c.anulada ? 'bg-danger-bg text-danger' : 'bg-success-bg text-success',
    }));
    const dePayway = cobrosFiltrados.map<FilaTodas>((c) => ({
      id: `pw-${c.id}`,
      fecha: c.createdAt,
      socio: c.socioNombre,
      origen: 'Débito automático',
      referencia: '—',
      monto: c.monto / 100,
      estadoLabel: PAYWAY_ESTADO[c.estado]?.label ?? c.estado,
      estadoCls: PAYWAY_ESTADO[c.estado]?.cls ?? 'bg-foam text-mark-slate',
    }));
    return [...deRecibos, ...dePayway].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
  }, [cobranzasFiltradas, cobrosFiltrados]);

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'todas', label: 'Todas', count: filasTodas.length },
    { key: 'cobranzas', label: 'Cobranzas', count: cobranzasFiltradas.length },
    { key: 'payway', label: 'Débito automático', count: cobrosFiltrados.length },
  ];

  // Mismas clases que los filtros de la pestaña Débito automático.
  const inputCls =
    'h-10 rounded-[12px] border border-line-strong bg-white px-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="text-ink-muted/60 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por socio (nombre, razón social o Nº)"
            aria-label="Buscar por socio"
            className={`${inputCls} w-full pl-9`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-ink-muted/85 text-xs font-medium" htmlFor="cobranzas-desde">
            Desde
          </label>
          <input
            id="cobranzas-desde"
            type="date"
            value={desde}
            max={hasta || undefined}
            onChange={(e) => setDesde(e.target.value)}
            className={inputCls}
          />
          <label className="text-ink-muted/85 text-xs font-medium" htmlFor="cobranzas-hasta">
            Hasta
          </label>
          <input
            id="cobranzas-hasta"
            type="date"
            value={hasta}
            min={desde || undefined}
            onChange={(e) => setHasta(e.target.value)}
            className={inputCls}
          />
          {hayFiltros && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="border-line-strong hover:bg-teal-wash text-ink-muted inline-flex h-10 items-center gap-1 rounded-full border bg-white px-3 text-sm font-medium transition"
            >
              <X className="h-4 w-4" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => cambiarTab(t.key)}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
              activeTab === t.key
                ? 'border-deep bg-deep text-white'
                : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
            }`}
          >
            {t.label}
            <span className="bg-foam text-mark-slate ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {activeTab === 'todas' &&
        (filasTodas.length === 0 ? (
          <EmptyState
            icon={<Receipt className="text-ink-muted/60 h-6 w-6" />}
            text={
              hayFiltros
                ? 'Ningún cobro coincide con los filtros.'
                : 'Todavía no hay cobros registrados.'
            }
            description={
              hayFiltros
                ? 'Probá con otro socio u otro rango de fechas.'
                : 'Acá se ven juntos los recibos de cobranza y los cobros por débito automático.'
            }
            className="rounded-card shadow-marea bg-white"
          />
        ) : (
          <div className="scroll-x-hint rounded-card shadow-marea overflow-x-auto bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs font-medium">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Socio</th>
                  <th className="px-4 py-3">Origen</th>
                  <th className="px-4 py-3">Nº de recibo</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {filasTodas.map((f) => (
                  <tr key={f.id} className="border-line-faint border-b last:border-0">
                    <td className="text-nav-ink px-4 py-3">
                      {f.fecha ? formatArgentinaDate(f.fecha) : '—'}
                    </td>
                    <td className="text-ink px-4 py-3 font-medium">{f.socio}</td>
                    <td className="text-nav-ink px-4 py-3">{f.origen}</td>
                    <td className="text-nav-ink px-4 py-3">{f.referencia}</td>
                    <td className="text-ink px-4 py-3 text-right font-semibold">
                      {fmtMoney(f.monto)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${f.estadoCls}`}
                      >
                        {f.estadoLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {activeTab === 'cobranzas' && (
        <CobranzaTabla
          cobranzas={cobranzasFiltradas}
          periodoAnulacion={periodoAnulacion}
          filtradoExterno={hayFiltros}
        />
      )}
      {activeTab === 'payway' && (
        <PaywayCobrosList cobros={cobrosFiltrados} filtradoExterno={hayFiltros} />
      )}
    </div>
  );
}
