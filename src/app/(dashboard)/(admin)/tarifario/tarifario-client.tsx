'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  History,
  Pause,
  Play,
  Plus,
  Tag,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  ajusteMasivoTarifasAction,
  createTarifaAction,
  getHistorialTarifaAction,
  getSociosConServicioAction,
  pausarTarifaAction,
  reactivarTarifaAction,
  updateTarifaAction,
  type AjusteMasivoData,
  type HistorialEntry,
  type SocioConServicio,
} from '@/app/actions/tarifario';
import { ivaContenido, precioSinIva } from '@/lib/iva';
import { EmptyState } from '@/components/shared/empty-state';

export type TipoTarifa =
  | 'espacio_guarda'
  | 'cuota_social'
  | 'membresia'
  | 'expensas_ordinarias'
  | 'expensas_extraordinarias'
  | 'servicio_extra';
export type EstadoTarifa = 'activo' | 'inactivo' | 'pausado';

export type MedidaTarifa =
  | 'hasta_16'
  | 'hasta_18'
  | 'hasta_19'
  | 'hasta_21'
  | 'hasta_23'
  | 'hasta_25'
  | 'hasta_29'
  | 'hasta_32'
  | 'hasta_35'
  | 'hasta_40'
  | 'hasta_42'
  | 'hasta_44'
  | 'hasta_46'
  | 'hasta_50'
  | 'hasta_55'
  | 'hasta_60'
  | 'hasta_65'
  | 'hasta_70'
  | 'hasta_74'
  | 'hasta_86'
  | 'hasta_105';

export type LocacionTarifa = 'camas' | 'amarra';
export type UnidadMetraje = 'metros' | 'pies';
export type PoliticaBajaAnticipada = 'mes_completo' | 'proporcional';

export type Tarifa = {
  id: string;
  nombre: string;
  tipo: TipoTarifa;
  tipoCobro: 'fijo' | 'variable';
  // Solo para Variable: si el precio es por día o por mes. Null en Fijo.
  tarifaVariable: 'diaria' | 'mensual' | null;
  precio: number;
  estado: EstadoTarifa;
  medida: MedidaTarifa | null;
  locacion: LocacionTarifa | null;
  unidadMetraje: UnidadMetraje | null;
  eslora: number | null;
  manga: number | null;
  puntual: number | null;
  vigenciaDesde: string;
  vigenciaHasta: string;
  alicuotaIva: number;
  plazoPagoDias: number;
  politicaBajaAnticipada: PoliticaBajaAnticipada | null;
  // Ajuste de precio programado a futuro (Ajuste masivo con vigencia futura),
  // todavía sin aplicar. El cron lo aplica en `fechaAplicacion`.
  ajusteProgramado: { precioNuevo: number; fechaAplicacion: string } | null;
};

const MEDIDAS: MedidaTarifa[] = [
  'hasta_16',
  'hasta_18',
  'hasta_19',
  'hasta_21',
  'hasta_23',
  'hasta_25',
  'hasta_29',
  'hasta_32',
  'hasta_35',
  'hasta_40',
  'hasta_42',
  'hasta_44',
  'hasta_46',
  'hasta_50',
  'hasta_55',
  'hasta_60',
  'hasta_65',
  'hasta_70',
  'hasta_74',
  'hasta_86',
  'hasta_105',
];

function medidaLabel(m: MedidaTarifa): string {
  return `Hasta ${m.replace('hasta_', '')}`;
}

type FiltroCategoria = 'todas' | TipoTarifa;

const CATEGORIAS: { key: FiltroCategoria; label: string }[] = [
  { key: 'todas', label: 'Todas' },
  { key: 'espacio_guarda', label: 'Espacio de guarda' },
  { key: 'cuota_social', label: 'Cuota social' },
  { key: 'membresia', label: 'Membresía' },
  { key: 'expensas_ordinarias', label: 'Expensas ordinarias' },
  { key: 'expensas_extraordinarias', label: 'Expensas extraordinarias' },
  { key: 'servicio_extra', label: 'Servicio extra' },
];

const TIPO_LABELS: Record<TipoTarifa, string> = {
  espacio_guarda: 'Espacio de guarda',
  cuota_social: 'Cuota social',
  membresia: 'Membresía',
  expensas_ordinarias: 'Expensas ordinarias',
  expensas_extraordinarias: 'Expensas extraordinarias',
  servicio_extra: 'Servicio extra',
};

const GRUPO_ORDER: TipoTarifa[] = [
  'espacio_guarda',
  'cuota_social',
  'membresia',
  'expensas_ordinarias',
  'expensas_extraordinarias',
  'servicio_extra',
];

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

function formatARS(n: number): string {
  return n.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  // iso = "YYYY-MM-DD"
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

type ModalState = { mode: 'create' } | { mode: 'edit'; tarifa: Tarifa } | null;

export function TarifarioClient({
  tarifas,
  clubMonotributo,
}: {
  tarifas: Tarifa[];
  // true si la guardería es Monotributista: emite Factura C sin discriminar
  // IVA, así que la alícuota queda bloqueada en "Exento / No gravado".
  clubMonotributo: boolean;
}) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<FiltroCategoria>('todas');
  const [modal, setModal] = useState<ModalState>(null);
  const [ajusteOpen, setAjusteOpen] = useState(false);

  const [pausando, startPausar] = useTransition();
  const [pausarConfirm, setPausarConfirm] = useState<{
    tarifa: Tarifa;
    socios: SocioConServicio[];
  } | null>(null);
  const [loadingSocios, setLoadingSocios] = useState(false);

  const grupos = useMemo(() => {
    const filtered = filtro === 'todas' ? tarifas : tarifas.filter((t) => t.tipo === filtro);
    const map = new Map<TipoTarifa, Tarifa[]>();
    for (const t of filtered) {
      if (!map.has(t.tipo)) map.set(t.tipo, []);
      map.get(t.tipo)!.push(t);
    }
    return GRUPO_ORDER.filter((tipo) => map.has(tipo)).map((tipo) => ({
      tipo,
      tarifas: map.get(tipo)!,
    }));
  }, [tarifas, filtro]);

  // Antes de pausar, mostramos quiénes tienen este servicio contratado hoy.
  // Pausar no les afecta (siguen facturándose igual) — es solo información
  // para que el admin sepa a quiénes no les va a poder ofrecer de nuevo esta
  // tarifa mientras esté pausada.
  async function handlePausar(t: Tarifa) {
    setLoadingSocios(true);
    const res = await getSociosConServicioAction(t.id);
    setLoadingSocios(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setPausarConfirm({ tarifa: t, socios: res.socios ?? [] });
  }

  function confirmarPausar() {
    if (!pausarConfirm) return;
    const t = pausarConfirm.tarifa;
    startPausar(async () => {
      const res = await pausarTarifaAction(t.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`"${t.nombre}" quedó en pausa.`);
      setPausarConfirm(null);
      router.refresh();
    });
  }

  function handleReactivar(t: Tarifa) {
    startPausar(async () => {
      const res = await reactivarTarifaAction(t.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`"${t.nombre}" reactivada.`);
      router.refresh();
    });
  }

  return (
    <div className="p-4 md:p-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Tarifario</h1>
          <p className="page-subtitle mt-1">Gestiona y actualiza las tarifas de servicios</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setAjusteOpen(true)}
            className="border-primary text-primary hover:bg-teal-wash flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors"
          >
            Ajuste masivo
          </button>
          <button
            type="button"
            onClick={() => setModal({ mode: 'create' })}
            className="bg-primary hover:bg-primary-hover flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nueva tarifa
          </button>
        </div>
      </header>

      <section className="mb-6">
        <div
          className="mb-3 flex items-center gap-2 text-sm font-semibold"
          style={{ color: 'var(--primary)' }}
        >
          <Tag className="h-4 w-4" />
          Filtrar por categoría
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS.map((cat) => {
            const active = filtro === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setFiltro(cat.key)}
                className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                  active
                    ? 'bg-primary font-semibold text-white'
                    : 'hover:bg-teal-wash text-ink-muted bg-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {grupos.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<Tag className="h-7 w-7 opacity-40" />}
            text={
              tarifas.length === 0
                ? 'Todavía no hay tarifas cargadas.'
                : 'Sin tarifas en esta categoría.'
            }
          />
        </div>
      ) : (
        grupos.map(({ tipo, tarifas: list }) => (
          <section key={tipo} className="mb-8">
            <h3
              className="mb-3 flex items-center gap-2 text-base font-bold"
              style={{ color: 'var(--ink)' }}
            >
              <Tag className="text-primary h-4 w-4" />
              {TIPO_LABELS[tipo]}
            </h3>
            <TablaTarifas
              items={list}
              clubMonotributo={clubMonotributo}
              onEdit={(t) => setModal({ mode: 'edit', tarifa: t })}
              onPausar={handlePausar}
              onReactivar={handleReactivar}
              accionDisabled={pausando || loadingSocios}
            />
          </section>
        ))
      )}

      {modal && (
        <TarifaModal
          state={modal}
          clubMonotributo={clubMonotributo}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            router.refresh();
          }}
        />
      )}

      {ajusteOpen && (
        <AjusteMasivoModal
          totalTarifas={tarifas.length}
          onClose={() => setAjusteOpen(false)}
          onApplied={() => {
            setAjusteOpen(false);
            router.refresh();
          }}
        />
      )}

      {pausarConfirm && (
        <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="rounded-modal w-full max-w-sm bg-white p-6 shadow-xl">
            <p className="mb-1 text-base font-bold" style={{ color: 'var(--ink)' }}>
              Pausar &quot;{pausarConfirm.tarifa.nombre}&quot;
            </p>
            {pausarConfirm.socios.length === 0 ? (
              <p className="text-ink-muted mb-5 text-sm">
                Ningún socio tiene este servicio contratado hoy.
              </p>
            ) : (
              <>
                <p className="text-ink-muted mb-3 text-sm">
                  <strong>{pausarConfirm.socios.length}</strong> socio
                  {pausarConfirm.socios.length === 1 ? '' : 's'} tiene
                  {pausarConfirm.socios.length === 1 ? '' : 'n'} este servicio contratado hoy. No se
                  ven afectados: siguen facturándose igual.
                </p>
                <ul className="border-line-faint bg-foam text-nav-ink mb-5 max-h-40 space-y-1 overflow-y-auto rounded-xl border p-3 text-sm">
                  {pausarConfirm.socios.map((s) => (
                    <li key={s.id}>
                      {[s.nombre, s.apellido].filter(Boolean).join(' ').trim() || 'Sin nombre'}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-ink-muted mb-5 text-sm">
              Mientras esté pausada, no se va a poder contratar de nuevo a otros socios.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPausarConfirm(null)}
                disabled={pausando}
                className="border-line-strong hover:bg-teal-wash text-ink-muted flex-1 rounded-full border py-2.5 text-sm font-medium transition disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarPausar}
                disabled={pausando}
                className="flex-1 rounded-full py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                style={{ background: 'var(--primary)' }}
              >
                {pausando ? 'Pausando...' : 'Pausar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TablaTarifas({
  items,
  clubMonotributo,
  onEdit,
  onPausar,
  onReactivar,
  accionDisabled,
}: {
  items: Tarifa[];
  // Club Monotributista: emite Factura C sin IVA — el precio se muestra solo,
  // sin leyendas c/IVA / s/IVA / Exento.
  clubMonotributo: boolean;
  onEdit: (t: Tarifa) => void;
  onPausar: (t: Tarifa) => void;
  onReactivar: (t: Tarifa) => void;
  accionDisabled: boolean;
}) {
  return (
    <div className="rounded-card shadow-marea overflow-hidden bg-white">
      <div className="scroll-x-hint overflow-x-auto">
        <table className="w-full min-w-[560px] table-fixed text-sm">
          {/* Anchos fijos para que las 3 tablas (Cuota, Servicios, Espacios) queden alineadas verticalmente. */}
          <colgroup>
            <col className="w-[44%]" />
            <col className="w-[18%]" />
            <col className="w-[16%]" />
            <col className="w-[10%]" />
            <col className="w-[12%]" />
          </colgroup>
          <thead>
            <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs">
              <th className="px-5 py-3 font-semibold">Concepto</th>
              <th className="px-5 py-3 font-semibold">Vigencia</th>
              <th className="px-5 py-3 font-semibold">Precio actual</th>
              <th className="px-5 py-3 font-semibold">Estado</th>
              <th className="px-5 py-3 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id} className="border-line-faint border-b last:border-b-0">
                <td className="px-5 py-3" style={{ color: 'var(--ink)' }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{t.nombre}</span>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        t.tipoCobro === 'fijo'
                          ? 'bg-teal-wash text-primary'
                          : 'bg-warning-bg text-warning'
                      }`}
                    >
                      {t.tipoCobro === 'fijo'
                        ? 'Fijo'
                        : t.tarifaVariable === 'diaria'
                          ? 'Variable · Diaria'
                          : 'Variable'}
                    </span>
                  </div>
                </td>
                <td className="text-ink-muted/85 px-5 py-3 text-xs">
                  {formatDate(t.vigenciaDesde)} – {formatDate(t.vigenciaHasta)}
                </td>
                <td className="px-5 py-3" style={{ color: 'var(--ink)' }}>
                  {/* El precio cargado ES el precio final que paga el socio.
                      La alícuota solo define cuánto de ese monto se discrimina
                      como IVA al emitir el comprobante (ver lib/iva.ts). */}
                  <span className="block text-sm font-medium">{formatARS(t.precio)}</span>
                  {!clubMonotributo &&
                    (t.alicuotaIva > 0 ? (
                      <span className="text-ink-muted/85 block text-xs">
                        {formatARS(precioSinIva(t.precio, t.alicuotaIva))}
                        <span className="text-ink-muted/60 ml-1">neto + IVA {t.alicuotaIva}%</span>
                      </span>
                    ) : (
                      <span className="text-ink-muted/60 block text-xs">Exento / No gravado</span>
                    ))}
                  {t.ajusteProgramado && (
                    <span className="bg-warning-bg text-warning mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                      <Clock className="h-3 w-3" />
                      {formatARS(t.ajusteProgramado.precioNuevo)} desde{' '}
                      {formatDate(t.ajusteProgramado.fechaAplicacion)}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <EstadoBadge estado={t.estado} vigenciaHasta={t.vigenciaHasta} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    {t.estado === 'pausado' ? (
                      <button
                        type="button"
                        onClick={() => onReactivar(t)}
                        disabled={accionDisabled}
                        title="Reactivar tarifa"
                        className="text-success hover:bg-success-bg rounded-[12px] p-1.5 disabled:opacity-40"
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPausar(t)}
                        disabled={accionDisabled}
                        title="Pausar tarifa"
                        className="text-sea hover:bg-teal-wash rounded-[12px] p-1.5 disabled:opacity-40"
                      >
                        <Pause className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEdit(t)}
                      title="Editar tarifa"
                      className="text-sea hover:bg-teal-wash rounded-[12px] p-1.5"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EstadoBadge({ estado, vigenciaHasta }: { estado: EstadoTarifa; vigenciaHasta: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const vencida = estado === 'activo' && vigenciaHasta < today;

  const cls =
    estado === 'pausado'
      ? 'bg-teal-tint text-primary'
      : vencida
        ? 'bg-warning-bg text-warning'
        : estado === 'activo'
          ? 'bg-success-bg text-success'
          : 'bg-foam text-mark-slate';

  const label =
    estado === 'pausado'
      ? 'Pausada'
      : vencida
        ? 'Vencida'
        : estado === 'activo'
          ? 'Activa'
          : 'Inactiva';

  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function TarifaModal({
  state,
  clubMonotributo,
  onClose,
  onSaved,
}: {
  state: NonNullable<ModalState>;
  clubMonotributo: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = state.mode === 'edit';
  const initial = isEdit ? state.tarifa : null;

  const [tipoCobro, setTipoCobro] = useState<'fijo' | 'variable'>(initial?.tipoCobro ?? 'fijo');
  const [tarifaVariable, setTarifaVariable] = useState<'diaria' | 'mensual'>(
    initial?.tarifaVariable ?? 'mensual',
  );
  const [tipo, setTipo] = useState<TipoTarifa | ''>(initial?.tipo ?? '');
  const [nombre, setNombre] = useState(initial?.nombre ?? '');
  const [precio, setPrecio] = useState<string>(initial ? String(initial.precio) : '');
  // Club Monotributista: la alícuota se fuerza a 0 siempre (también al editar
  // una tarifa vieja que hubiera quedado con IVA cargado).
  const [alicuotaIva, setAlicuotaIva] = useState<number>(
    clubMonotributo ? 0 : (initial?.alicuotaIva ?? 21),
  );
  const [plazoPagoDias, setPlazoPagoDias] = useState<number>(initial?.plazoPagoDias ?? 0);
  const [politicaBajaAnticipada, setPoliticaBajaAnticipada] =
    useState<PoliticaBajaAnticipada | null>(initial?.politicaBajaAnticipada ?? null);
  // El modal ya no deja elegir Activo/Inactivo — Inactivar se sacó de la
  // edición (solo quedan Activo y Pausado, este último vía los botones
  // Pausar/Reactivar). Se preserva el estado actual de la tarifa tal cual
  // al guardar, para no reactivar sin querer una tarifa ya inactiva.
  const estado: 'activo' | 'inactivo' = initial?.estado === 'inactivo' ? 'inactivo' : 'activo';
  const [vigenciaDesde, setVigenciaDesde] = useState<string>(initial?.vigenciaDesde ?? '');
  const [vigenciaHasta, setVigenciaHasta] = useState<string>(initial?.vigenciaHasta ?? '');

  // Cuota mensual
  const [medida, setMedida] = useState<MedidaTarifa | ''>(initial?.medida ?? '');

  // Espacios
  const [locacion, setLocacion] = useState<LocacionTarifa>(initial?.locacion ?? 'camas');
  const [unidadMetraje, setUnidadMetraje] = useState<UnidadMetraje>(
    initial?.unidadMetraje ?? 'metros',
  );
  const [eslora, setEslora] = useState<string>(
    initial?.eslora != null ? String(initial.eslora) : '',
  );
  const [manga, setManga] = useState<string>(initial?.manga != null ? String(initial.manga) : '');
  const [puntual, setPuntual] = useState<string>(
    initial?.puntual != null ? String(initial.puntual) : '',
  );

  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const esloraNum = Number(eslora);
  const conversion =
    Number.isFinite(esloraNum) && eslora !== ''
      ? unidadMetraje === 'metros'
        ? `${(esloraNum * 3.28084).toFixed(2)} pies`
        : `${(esloraNum / 3.28084).toFixed(2)} metros`
      : unidadMetraje === 'metros'
        ? '0 pies'
        : '0 metros';

  const handleSubmit = () => {
    setError(null);
    if (!tipo) {
      setError('Elegí una categoría.');
      return;
    }
    if (!nombre.trim()) {
      setError('El concepto es obligatorio.');
      return;
    }
    const precioNum = Number(precio);
    if (!Number.isFinite(precioNum) || precioNum < 0) {
      setError('El precio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!vigenciaDesde) {
      setError('La fecha de inicio de vigencia es obligatoria.');
      return;
    }
    if (!vigenciaHasta) {
      setError('La fecha de vencimiento es obligatoria.');
      return;
    }
    if (vigenciaDesde > vigenciaHasta) {
      setError('La fecha de inicio debe ser anterior o igual al vencimiento.');
      return;
    }

    const toNumOrNull = (s: string): number | null => {
      if (s.trim() === '') return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    };

    let payload;
    if (tipo === 'espacio_guarda') {
      payload = {
        tipo: 'espacio_guarda' as const,
        tipoCobro,
        tarifaVariable: tipoCobro === 'variable' ? tarifaVariable : null,
        nombre: nombre.trim(),
        precio: precioNum,
        alicuotaIva: alicuotaIva as 0 | 10.5 | 21,
        plazoPagoDias: plazoPagoDias as 0 | 5 | 10 | 15 | 20 | 30,
        politicaBajaAnticipada,
        locacion,
        unidadMetraje,
        eslora: toNumOrNull(eslora),
        manga: toNumOrNull(manga),
        puntual: toNumOrNull(puntual),
        vigenciaDesde,
        vigenciaHasta,
      };
    } else {
      payload = {
        tipo: tipo as
          | 'cuota_social'
          | 'membresia'
          | 'expensas_ordinarias'
          | 'expensas_extraordinarias'
          | 'servicio_extra',
        tipoCobro,
        tarifaVariable: tipoCobro === 'variable' ? tarifaVariable : null,
        nombre: nombre.trim(),
        precio: precioNum,
        alicuotaIva: alicuotaIva as 0 | 10.5 | 21,
        plazoPagoDias: plazoPagoDias as 0 | 5 | 10 | 15 | 20 | 30,
        politicaBajaAnticipada,
        vigenciaDesde,
        vigenciaHasta,
      };
    }

    startTransition(async () => {
      const res = isEdit
        ? await updateTarifaAction({ ...payload, id: state.tarifa.id, estado })
        : await createTarifaAction(payload);
      if (res.error) setError(res.error);
      else onSaved();
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">
              {isEdit ? 'Editar tarifa' : 'Nueva tarifa'}
            </h2>
            <p className="text-ink-muted mt-0.5 text-sm">
              {isEdit ? 'Modificá los datos de la tarifa' : 'Completá los datos de la nueva tarifa'}
            </p>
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
              Tipo de servicio
            </label>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={tipoCobro === 'fijo'}
                  onChange={() => setTipoCobro('fijo')}
                />
                Servicio fijo
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={tipoCobro === 'variable'}
                  onChange={() => setTipoCobro('variable')}
                />
                Servicio variable
              </label>
            </div>
          </div>

          {tipoCobro === 'variable' && (
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                Tipo de tarifa
              </label>
              <div className="flex gap-5">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={tarifaVariable === 'diaria'}
                    onChange={() => setTarifaVariable('diaria')}
                  />
                  Tarifa diaria
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={tarifaVariable === 'mensual'}
                    onChange={() => setTarifaVariable('mensual')}
                  />
                  Tarifa mensual
                </label>
              </div>
              {tarifaVariable === 'diaria' && (
                <p className="text-ink-muted/60 mt-1 text-xs">
                  El precio es por día: al cargar el servicio a un socio se pide la cantidad de días
                  y se cobra precio × días.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Categoría</label>
            <select
              className={inputCls}
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoTarifa)}
            >
              <option value="">Seleccione una opción…</option>
              <option value="espacio_guarda">Espacio de guarda</option>
              <option value="cuota_social">Cuota social</option>
              <option value="membresia">Membresía</option>
              <option value="expensas_ordinarias">Expensas ordinarias</option>
              <option value="expensas_extraordinarias">Expensas extraordinarias</option>
              <option value="servicio_extra">Servicio extra</option>
            </select>
          </div>

          {tipo === 'espacio_guarda' && (
            <>
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">Locación</label>
                <div className="flex gap-5">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={locacion === 'camas'}
                      onChange={() => setLocacion('camas')}
                    />
                    Camas
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={locacion === 'amarra'}
                      onChange={() => setLocacion('amarra')}
                    />
                    Amarra
                  </label>
                </div>
              </div>

              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">
                  ¿Cómo desea cargar el metraje?
                </label>
                <div className="flex gap-5">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={unidadMetraje === 'metros'}
                      onChange={() => setUnidadMetraje('metros')}
                    />
                    Metros
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={unidadMetraje === 'pies'}
                      onChange={() => setUnidadMetraje('pies')}
                    />
                    Pies
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-nav-ink mb-1 block text-xs font-semibold">
                    Eslora ({unidadMetraje})
                  </label>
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
              <p className="text-ink-muted/85 -mt-2 text-xs">{conversion}</p>
            </>
          )}

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Concepto</label>
            <input
              className={inputCls}
              placeholder={
                tipo === 'espacio_guarda' ? 'Ej: Amarra 10m' : 'Ej: Mantenimiento mensual'
              }
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>

          {/* Club Monotributista: emite Factura C sin IVA — el campo IVA no se
          muestra (la alícuota queda forzada a 0) y el precio va sin leyendas. */}
          <div className={`grid gap-3 ${clubMonotributo ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                Precio
                {!clubMonotributo && (
                  <span className="text-ink-muted/60 font-normal"> (final, IVA incluido)</span>
                )}
              </label>
              <input
                className={inputCls}
                type="number"
                min={0}
                step="0.01"
                placeholder="Precio"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
              />
              {/* El socio paga siempre este precio. La alícuota solo define
                  cuánto se discrimina como IVA dentro del comprobante. */}
              {!clubMonotributo && alicuotaIva > 0 && Number(precio) > 0 && (
                <p className="text-ink-muted/85 mt-1 text-xs">
                  Neto {formatARS(precioSinIva(Number(precio), alicuotaIva))} + IVA{' '}
                  {formatARS(ivaContenido(Number(precio), alicuotaIva))}
                </p>
              )}
            </div>
            {!clubMonotributo && (
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">IVA</label>
                <select
                  className={inputCls}
                  value={alicuotaIva}
                  onChange={(e) => setAlicuotaIva(Number(e.target.value))}
                >
                  <option value={0}>Exento / No gravado</option>
                  <option value={10.5}>10,5%</option>
                  <option value={21}>21%</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">
              Plazo de cobro{' '}
              <span className="text-ink-muted/60 font-normal">(fecha de factura)</span>
            </label>
            <select
              className={inputCls}
              value={plazoPagoDias}
              onChange={(e) => setPlazoPagoDias(Number(e.target.value))}
            >
              <option value={0}>Contado</option>
              <option value={5}>5 días</option>
              <option value={10}>10 días</option>
              <option value={15}>15 días</option>
              <option value={20}>20 días</option>
              <option value={30}>30 días</option>
            </select>
          </div>

          {tipoCobro !== 'variable' && (
            <div>
              <label className="text-nav-ink flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={politicaBajaAnticipada !== null}
                  onChange={(e) =>
                    setPoliticaBajaAnticipada(e.target.checked ? 'proporcional' : null)
                  }
                />
                Establecer política de baja anticipada
              </label>
              {politicaBajaAnticipada !== null && (
                <div className="mt-1.5 ml-6 space-y-1.5">
                  <label className="text-nav-ink flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={politicaBajaAnticipada === 'mes_completo'}
                      onChange={() => setPoliticaBajaAnticipada('mes_completo')}
                    />
                    Cobrar mes completo.
                  </label>
                  <label className="text-nav-ink flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={politicaBajaAnticipada === 'proporcional'}
                      onChange={() => setPoliticaBajaAnticipada('proporcional')}
                    />
                    Cobrar días proporcionales de uso.
                  </label>
                  <p className="text-ink-muted/85 text-xs">
                    Esta política también aplica cuando el servicio se contrata a mitad de mes: con
                    &quot;mes completo&quot; el primer mes se cobra entero, sin proporcional.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                Vigencia desde
              </label>
              <input
                className={inputCls}
                type="date"
                required
                value={vigenciaDesde}
                onChange={(e) => setVigenciaDesde(e.target.value)}
              />
            </div>
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">Hasta</label>
              <input
                className={inputCls}
                type="date"
                required
                value={vigenciaHasta}
                onChange={(e) => setVigenciaHasta(e.target.value)}
              />
            </div>
          </div>

          {error && <p className="text-danger text-sm">{error}</p>}

          {isEdit && <HistorialAccordion servicioId={state.tarifa.id} />}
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
            onClick={handleSubmit}
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? 'Guardando…' : 'Guardar tarifa'}
          </button>
        </div>
      </div>
    </div>
  );
}

const ORIGEN_LABELS: Record<HistorialEntry['origen'], string> = {
  manual: 'Edición manual',
  masivo_porcentaje: 'Ajuste masivo (%)',
  masivo_monto: 'Ajuste masivo (monto)',
};

const FECHA_FMT = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function HistorialAccordion({ servicioId }: { servicioId: string }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<HistorialEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && entries === null && !loading) {
      setLoading(true);
      setError(null);
      try {
        const res = await getHistorialTarifaAction(servicioId);
        if (res.error) setError(res.error);
        else setEntries(res.entries ?? []);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="border-line-soft bg-foam rounded-[14px] border">
      <button
        type="button"
        onClick={handleToggle}
        className="text-ink flex w-full items-center justify-between gap-2 px-4 py-3 text-sm font-semibold"
      >
        <span className="flex items-center gap-2">
          <History className="text-sea h-4 w-4" />
          Historial de cambios
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="border-line-soft border-t px-4 py-3">
          {loading && <p className="text-ink-muted/85 text-xs">Cargando…</p>}
          {error && <p className="text-danger text-xs">{error}</p>}
          {!loading && !error && entries && entries.length === 0 && (
            <p className="text-ink-muted/85 text-xs">Esta tarifa todavía no registró cambios.</p>
          )}
          {!loading && !error && entries && entries.length > 0 && (
            <ul className="space-y-2">
              {entries.map((e) => {
                const ant = e.precioAnterior;
                const nuevo = e.precioNuevo;
                const delta =
                  ant != null && nuevo != null && ant !== 0 ? ((nuevo - ant) / ant) * 100 : null;
                return (
                  <li
                    key={e.id}
                    className="flex flex-col gap-0.5 rounded-[12px] bg-white px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-ink font-semibold">
                        {ant != null ? formatARS(ant) : '—'}{' '}
                        <span className="text-ink-muted/60">→</span>{' '}
                        {nuevo != null ? formatARS(nuevo) : '—'}
                      </span>
                      {delta != null && (
                        <span
                          className={`font-semibold ${delta >= 0 ? 'text-success' : 'text-danger'}`}
                        >
                          {delta >= 0 ? '+' : ''}
                          {delta.toFixed(1)}%
                        </span>
                      )}
                    </div>
                    <div className="text-ink-muted/85 flex flex-wrap items-center gap-x-3">
                      <span>{FECHA_FMT.format(new Date(e.createdAt))}</span>
                      <span>·</span>
                      <span>{ORIGEN_LABELS[e.origen] ?? e.origen}</span>
                      {e.usuarioNombre && (
                        <>
                          <span>·</span>
                          <span>{e.usuarioNombre}</span>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const CATEGORIAS_AJUSTE = [
  { value: 'todos', label: 'Todos' },
  { value: 'espacio_guarda', label: 'Espacio de guarda' },
  { value: 'cuota_social', label: 'Cuota social' },
  { value: 'membresia', label: 'Membresía' },
  { value: 'expensas_ordinarias', label: 'Expensas ordinarias' },
  { value: 'expensas_extraordinarias', label: 'Expensas extraordinarias' },
  { value: 'servicio_extra', label: 'Servicio extra' },
] as const;

function AjusteMasivoModal({
  totalTarifas,
  onApplied,
  onClose,
}: {
  totalTarifas: number;
  onApplied: () => void;
  onClose: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [categoria, setCategoria] = useState<string>('todos');
  const [tipo, setTipo] = useState<'' | AjusteMasivoData['tipo']>('');
  const [direccion, setDireccion] = useState<'aumento' | 'descuento'>('aumento');
  const [valor, setValor] = useState<string>('');
  const [vigenciaDesde, setVigenciaDesde] = useState<string>(today);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const valorNum = Number(valor);
  const sobrepasa100 = tipo === 'porcentaje' && direccion === 'descuento' && valorNum > 100;
  const valido =
    Boolean(tipo) &&
    Number.isFinite(valorNum) &&
    valorNum >= 0 &&
    valor !== '' &&
    !sobrepasa100 &&
    Boolean(vigenciaDesde);

  const categoriaLabel = CATEGORIAS_AJUSTE.find((c) => c.value === categoria)?.label ?? 'Todos';
  // Vigencia a futuro: el cambio no se aplica ahora, se programa para esa fecha.
  const esFuturo = Boolean(vigenciaDesde) && vigenciaDesde > today;

  const previewTexto =
    tipo === 'porcentaje'
      ? `${direccion === 'aumento' ? 'un aumento' : 'un descuento'} de ${valor}%`
      : `el monto fijo $${valor} (reemplaza el precio actual)`;

  const handleAplicar = () => {
    setError(null);
    if (sobrepasa100) {
      setError('El descuento no puede superar el 100%.');
      return;
    }
    if (!valido) {
      setError('Completá todos los campos.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    if (!tipo || !Number.isFinite(valorNum)) return;
    setError(null);
    startTransition(async () => {
      const payload: AjusteMasivoData =
        tipo === 'porcentaje'
          ? {
              tipo: 'porcentaje',
              direccion,
              valor: valorNum,
              categoria: categoria as AjusteMasivoData['categoria'],
              vigenciaDesde,
            }
          : {
              tipo: 'monto',
              valor: valorNum,
              categoria: categoria as AjusteMasivoData['categoria'],
              vigenciaDesde,
            };
      const res = await ajusteMasivoTarifasAction(payload);
      if (res.error) {
        setError(res.error);
        setConfirmOpen(false);
      } else {
        toast.success(
          res.programado
            ? `Ajuste programado para el ${formatDate(vigenciaDesde)}.`
            : 'Ajuste aplicado.',
        );
        onApplied();
      }
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="border-line-faint flex items-center justify-between border-b p-6">
          <h2 className="text-deep text-lg font-bold">Ajuste masivo de tarifas</h2>
          <button
            type="button"
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 rounded-full p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-6">
          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Categoría</label>
            <select
              className={inputCls}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            >
              {CATEGORIAS_AJUSTE.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                Tipo de ajuste
              </label>
              <select
                className={inputCls}
                value={tipo}
                onChange={(e) => {
                  const next = e.target.value as '' | AjusteMasivoData['tipo'];
                  setTipo(next);
                  if (next !== 'porcentaje') setDireccion('aumento');
                  setError(null);
                }}
              >
                <option value="">Seleccionar…</option>
                <option value="porcentaje">Porcentaje</option>
                <option value="monto">Monto fijo</option>
              </select>
            </div>

            {tipo === 'porcentaje' && (
              <div>
                <label className="text-nav-ink mb-1 block text-sm font-semibold">Acción</label>
                <select
                  className={inputCls}
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value as 'aumento' | 'descuento')}
                >
                  <option value="aumento">Aumentar</option>
                  <option value="descuento">Descontar</option>
                </select>
              </div>
            )}
          </div>

          {tipo && (
            <div>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                {tipo === 'porcentaje' ? 'Porcentaje (%)' : 'Monto ($)'}
              </label>
              <input
                className={inputCls}
                type="number"
                min={0}
                step={tipo === 'porcentaje' ? '0.1' : '0.01'}
                placeholder={tipo === 'porcentaje' ? 'Ej: 10' : 'Ej: 500'}
                value={valor}
                onChange={(e) => {
                  setValor(e.target.value);
                  setError(null);
                }}
              />
            </div>
          )}

          <div>
            <label className="text-nav-ink mb-1 block text-sm font-semibold">Vigencia desde</label>
            <input
              className={inputCls}
              type="date"
              value={vigenciaDesde}
              onChange={(e) => setVigenciaDesde(e.target.value)}
            />
          </div>

          {error && <p className="text-danger text-sm">{error}</p>}
        </div>

        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={onClose}
            className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleAplicar}
            disabled={!valido || totalTarifas === 0 || pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            Aplicar
          </button>
        </div>
      </div>

      {confirmOpen && tipo && (
        <div className="bg-deep/45 fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="p-6">
              <h2 className="text-deep text-lg font-bold">Confirmar ajuste masivo</h2>
              <p className="text-ink-muted mt-2 text-sm">
                Se va a aplicar <strong>{previewTexto}</strong> a{' '}
                <strong>
                  {categoriaLabel === 'Todos' ? 'todas las categorías' : categoriaLabel}
                </strong>
                {esFuturo ? (
                  <>
                    . El cambio queda <strong>programado</strong> y el precio se actualiza recién el{' '}
                    <strong>{formatDate(vigenciaDesde)}</strong>. Hasta entonces se sigue cobrando
                    el precio actual.
                  </>
                ) : (
                  <>
                    {' '}
                    con vigencia desde <strong>{formatDate(vigenciaDesde)}</strong>. El precio se
                    actualiza ahora. Esta acción no se puede deshacer.
                  </>
                )}
              </p>
            </div>
            <div className="border-line-soft flex justify-end gap-3 border-t p-6">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={pending}
                className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={pending}
                className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? 'Aplicando…' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
