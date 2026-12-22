'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Building2,
  Check,
  CreditCard,
  Edit3,
  FileText,
  FilterX,
  Minus,
  Plus,
  Receipt,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { publicarReglamentoAction } from '@/app/actions/reglamento';
import { MAX_NOVEDADES_REGLAMENTO, MAX_TITULO_REGLAMENTO } from '@/lib/reglamento';

import {
  agregarCentroEmisorAction,
  confirmarCertificadoAfipAction,
  createMiembroEquipoAction,
  deletePaywayCredsAction,
  deleteMiembroEquipoAction,
  marcarCentroEmisorPrincipalAction,
  renombrarCentroEmisorAction,
  saveMediosCobroInternosAction,
  savePeriodoAnulacionReciboAction,
  savePeriodoCargaTesoreriaAction,
  saveAccesoExternoArtAction,
  saveDiasMorosidadAction,
  savePeriodoEdicionTesoreriaAction,
  savePuntoVentaAction,
  savePaywayCredsAction,
  solicitarCertificadoAfipAction,
  toggleBajaCentroEmisorAction,
  updateGuarderiaFeaturesAction,
  updateGuarderiaGeneralAction,
  cancelPendingPlanAction,
  updateGuarderiaPlanAction,
  updateMiembroEquipoAction,
  uploadGuarderiaImagenAction,
  type CreateMiembroEquipoData,
  type GuarderiaFeatures,
  type HorarioInput,
  type SavePuntoVentaData,
  type SavePaywayCredsData,
  type UpdateGuarderiaGeneralData,
  type UpdateMiembroEquipoData,
} from '@/app/actions/configuracion';
import { normalizarBusqueda } from '@/lib/buscador';
import { formatArgentinaDate, formatArgentinaDateTime } from '@/lib/dates';
import { MEDIOS_PAGO } from '@/lib/medios-pago';
import { PERIODO_ANULACION_OPCIONES, type PeriodoAnulacion } from '@/lib/periodo-anulacion';
import { PERIODO_CARGA_OPCIONES, type PeriodoCarga } from '@/lib/tesoreria/periodo-carga';
import { PERIODO_EDICION_OPCIONES, type PeriodoEdicion } from '@/lib/tesoreria/periodo-edicion';
import { EmptyState } from '@/components/shared/empty-state';
import { ImagesUploader } from '@/components/shared/images-uploader';

export type TabKey = 'info' | 'impositivos' | 'reglamento' | 'equipo' | 'plan' | 'payway';

export type ReglamentoVersionUI = {
  id: string;
  version: number;
  titulo: string;
  novedades: string | null;
  archivoNombre: string;
  publicadoEn: string;
  url: string | null;
  aceptaciones: number;
};

export type ReglamentoSocioUI = {
  profileId: string;
  nombre: string | null;
  apellido: string | null;
  email: string | null;
  aceptadoEn: string | null;
};

export type ReglamentoData = { versiones: ReglamentoVersionUI[]; socios: ReglamentoSocioUI[] };

export type PaywayData = SavePaywayCredsData;

const TABS: { key: TabKey; label: string; icon: typeof Bell }[] = [
  { key: 'info', label: 'Información general', icon: Building2 },
  { key: 'impositivos', label: 'Datos impositivos', icon: Receipt },
  { key: 'reglamento', label: 'Reglamento', icon: FileText },
  { key: 'equipo', label: 'Equipo', icon: Users },
  { key: 'plan', label: 'Plan', icon: CreditCard },
  { key: 'payway', label: 'Payway', icon: CreditCard },
];

const TIPO_OPTS = [
  { value: 'club_nautico', label: 'Club Náutico' },
  { value: 'marina_privada', label: 'Marina Privada' },
  { value: 'guarderia_nautica', label: 'Guardería Náutica' },
  { value: 'puerto_deportivo', label: 'Puerto Deportivo' },
  { value: 'otro', label: 'Otro' },
] as const;

const DIAS_LABELS: Record<HorarioInput['dia'], string> = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

export type InfoGeneralData = UpdateGuarderiaGeneralData;

type CondicionIvaValue =
  | 'monotributo'
  | 'responsable_inscripto'
  | 'consumidor_final'
  | 'exento'
  | 'cliente_exterior'
  | 'iva_no_alcanzado'
  | 'proveedor_exterior';

export type CentroEmisor = {
  id: string;
  nombre: string;
  puntoDeVenta: number;
  esPrincipal: boolean;
  // false = dado de baja: no se ofrece al emitir, pero sus comprobantes
  // emitidos siguen intactos (trazabilidad ARCA).
  activo: boolean;
  /** Cuando se dio de baja. null si esta activo, o si la baja es previa a mig 0154. */
  bajaAt: string | null;
};

export type PuntoVentaData = {
  puntoDeVenta: number | null;
  razonSocial: string;
  cuit: string;
  condicionIva: CondicionIvaValue;
  condicionIibb: string;
  direccion: string; // read-only, viene de Datos de la Guardería
  fechaInicio: string; // 'YYYY-MM-DD' o ''
  certificadoAfipOk: boolean;
};

const CONDICION_IVA_OPTS: { value: CondicionIvaValue; label: string }[] = [
  { value: 'monotributo', label: 'Monotributo' },
  { value: 'responsable_inscripto', label: 'Responsable Inscripto' },
  { value: 'consumidor_final', label: 'Consumidor Final' },
  { value: 'exento', label: 'Exento' },
  { value: 'cliente_exterior', label: 'Cliente Exterior' },
  { value: 'iva_no_alcanzado', label: 'IVA No Alcanzado' },
];

const CONDICION_IIBB_OPTS: { value: string; label: string }[] = [
  { value: '', label: '— Sin especificar —' },
  { value: 'convenio_multilateral', label: 'Convenio Multilateral' },
  { value: 'local', label: 'Local' },
  { value: 'exento', label: 'Exento' },
  { value: 'no_gravado', label: 'No Gravado' },
  { value: 'no_corresponde', label: 'No corresponde' },
];

export type Rol = CreateMiembroEquipoData['rol'];

export type MiembroEquipo = {
  profileId: string;
  nombre: string | null;
  apellido: string | null;
  email: string;
  telefono: string | null;
  dni: string | null;
  sede: string | null;
  rol: Rol;
  estadoMiembro: 'activo' | 'inactivo' | null;
  isSuperAdmin: boolean;
};

export type PlanSlug = 'esencial' | 'premium' | 'elite';

export type PlanFeatureLine = { text: string; bold: boolean };

export type PlanInfo = {
  slug: PlanSlug;
  name: string;
  rate: number;
  features: PlanFeatureLine[];
};

const PLAN_ACCENT: Record<PlanSlug, string> = {
  esencial: '#677B85',
  premium: '#669E9D',
  elite: '#ABC2B3',
};

const ROL_LABELS: Record<Rol, string> = {
  super_admin: 'Super Admin',
  administrador_general: 'Admin',
  administrativo: 'Administrativo',
  operario: 'Operario',
  marinero: 'Marinero',
  contable: 'Contable',
  mantenimiento: 'Mantenimiento',
  comunicaciones: 'Comunicaciones',
  restaurantes: 'Restaurantes',
  operador_tienda: 'Operador de tienda',
  socio: 'Socio',
  invitado: 'Invitado',
  proveedor: 'Proveedor',
  seguridad: 'Portería / Seguridad',
};

const ROL_OPTS = Object.entries(ROL_LABELS).map(([value, label]) => ({
  value: value as Rol,
  label,
}));

// Roles del equipo: los mismos aplican al crear y al filtrar.
const ROL_OPTS_ALTA: { value: Rol; label: string }[] = [
  { value: 'administrador_general', label: ROL_LABELS.administrador_general },
  { value: 'administrativo', label: ROL_LABELS.administrativo },
  { value: 'operario', label: ROL_LABELS.operario },
  { value: 'marinero', label: ROL_LABELS.marinero },
  { value: 'seguridad', label: ROL_LABELS.seguridad },
  { value: 'operador_tienda', label: ROL_LABELS.operador_tienda },
];

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

export function ConfiguracionClient({
  infoGeneral,
  miembros,
  currentUserId,
  features,
  puntoVenta,
  mediosCobroInternos,
  periodoAnulacionRecibo,
  periodoCargaTesoreria,
  periodoEdicionTesoreria,
  diasMorosidad,
  accesoExternoArt,
  reglamento,
  centrosEmisores,
  payway,
  planes,
  currentPlan,
  pendingPlan,
  initialTab = 'info',
  initialAltaEquipoOpen = false,
}: {
  infoGeneral: InfoGeneralData;
  miembros: MiembroEquipo[];
  currentUserId: string;
  features: GuarderiaFeatures;
  puntoVenta: PuntoVentaData;
  mediosCobroInternos: string[];
  periodoAnulacionRecibo: PeriodoAnulacion;
  periodoCargaTesoreria: PeriodoCarga;
  periodoEdicionTesoreria: PeriodoEdicion;
  diasMorosidad: number | null;
  accesoExternoArt: { requiereArt: boolean; condicion: string };
  reglamento: ReglamentoData;
  centrosEmisores: CentroEmisor[];
  payway: PaywayData;
  planes: PlanInfo[];
  currentPlan: PlanSlug;
  pendingPlan: PlanSlug | null;
  initialTab?: TabKey;
  initialAltaEquipoOpen?: boolean;
}) {
  const router = useRouter();

  const infoGeneralCompleta = !!(
    infoGeneral.nombre.trim() &&
    infoGeneral.direccion.trim() &&
    infoGeneral.email.trim()
  );
  const posConfigurado = puntoVenta.puntoDeVenta != null;
  const showImpositivosTab = infoGeneralCompleta && posConfigurado;

  const visibleTabs = TABS.filter((t) => t.key !== 'impositivos' || showImpositivosTab);

  const [activeTab, setActiveTab] = useState<TabKey>(
    initialTab === 'impositivos' && !showImpositivosTab ? 'info' : initialTab,
  );

  // Limpiar la query string después de consumirla, así un reload no reabre el modal.
  useEffect(() => {
    if (initialTab !== 'info' || initialAltaEquipoOpen) {
      router.replace('/configuracion');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="p-4 md:p-8">
      <header className="mb-6">
        <h1 className="page-title">Mi perfil</h1>
        <p className="page-subtitle mt-1">Administra la configuración de tu guardería náutica</p>
      </header>

      <div className="mb-6 overflow-x-auto">
        <div className="flex min-w-max items-center gap-2 whitespace-nowrap">
          {visibleTabs.map(({ key, label, icon: Icon }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                  isActive
                    ? 'border-deep bg-deep text-white'
                    : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'info' && (
        <>
          <InfoGeneralForm initial={infoGeneral} />
          <div className="mt-6">
            <MorosidadSection initial={diasMorosidad} />
          </div>
          <div className="mt-6">
            <AccesoExternoArtSection initial={accesoExternoArt} />
          </div>
          {!showImpositivosTab && (
            <div className="mt-6">
              <PuntoVentaTab
                initial={puntoVenta}
                centros={centrosEmisores}
                mediosCobroInternos={mediosCobroInternos}
                periodoAnulacionRecibo={periodoAnulacionRecibo}
                periodoCargaTesoreria={periodoCargaTesoreria}
                periodoEdicionTesoreria={periodoEdicionTesoreria}
              />
            </div>
          )}
        </>
      )}
      {activeTab === 'impositivos' && (
        <PuntoVentaTab
          initial={puntoVenta}
          centros={centrosEmisores}
          mediosCobroInternos={mediosCobroInternos}
          periodoAnulacionRecibo={periodoAnulacionRecibo}
          periodoCargaTesoreria={periodoCargaTesoreria}
          periodoEdicionTesoreria={periodoEdicionTesoreria}
        />
      )}
      {activeTab === 'reglamento' && <ReglamentoTab data={reglamento} />}
      {activeTab === 'equipo' && (
        <EquipoTab
          miembros={miembros}
          currentUserId={currentUserId}
          initialModalOpen={initialAltaEquipoOpen}
        />
      )}
      {activeTab === 'plan' && (
        <PlanTab planes={planes} currentPlan={currentPlan} pendingPlan={pendingPlan} />
      )}
      {activeTab === 'payway' && <PaywayTab initial={payway} />}
    </div>
  );
}

// Plazo para considerar moroso a un socio y bloquear la creación de salidas
// (mig 0166). El corte real vive en la base (trigger sobre porteria); acá solo se
// configura. Sin tildar = el club no usa el bloqueo.
const DIAS_MOROSIDAD_SUGERIDO = 30;

function MorosidadSection({ initial }: { initial: number | null }) {
  const router = useRouter();
  const [activo, setActivo] = useState(initial !== null);
  const [dias, setDias] = useState<string>(String(initial ?? DIAS_MOROSIDAD_SUGERIDO));
  const [pending, startTransition] = useTransition();

  function guardar() {
    let valor: number | null = null;
    if (activo) {
      const n = Number(dias);
      if (dias.trim() === '' || !Number.isInteger(n) || n < 0 || n > 365) {
        toast.error('Ingresá un número entero de días entre 0 y 365.');
        return;
      }
      valor = n;
    }
    startTransition(async () => {
      const res = await saveDiasMorosidadAction(valor);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        valor === null ? 'Bloqueo por morosidad desactivado.' : 'Plazo de morosidad guardado.',
      );
      router.refresh();
    });
  }

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <h2 className="text-deep text-[15px] font-bold">Morosidad de socios</h2>
      <p className="text-ink-muted/85 mt-1 mb-4 text-sm">
        Elegí a partir de cuántos días de vencida una factura vuelve moroso a un socio. Un socio
        moroso no puede crear una salida desde la app: en lugar del QR ve un aviso para que se
        acerque a administración. Apenas regulariza el pago, vuelve a poder salir. Si no lo activás,
        no se bloquea a nadie.
      </p>

      <label className="mb-3 flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="accent-primary h-4 w-4 cursor-pointer rounded"
          checked={activo}
          onChange={(e) => setActivo(e.target.checked)}
        />
        <span className="text-nav-ink text-sm">Bloquear las salidas de socios morosos</span>
      </label>

      {activo && (
        <Field label="Días de vencida">
          <input
            className={inputCls}
            type="number"
            min={0}
            max={365}
            step={1}
            value={dias}
            onChange={(e) => setDias(e.target.value)}
          />
          <p className="text-ink-muted/85 mt-1 text-xs">
            El socio es moroso cuando tiene una factura vencida hace más de estos días. Con 0, es
            moroso desde el día siguiente al vencimiento. Cuentan facturas, notas de débito y
            comprobantes con fecha de vencimiento que todavía no se cobraron.
          </p>
        </Field>
      )}

      <div className="pt-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </section>
  );
}

// Solicitud de ART a los accesos externos (mig 0169). La leyenda la ve el socio al
// crear el acceso y la persona externa en el QR que recibe (web y mobile leen
// estas dos columnas de guarderias).
function AccesoExternoArtSection({
  initial,
}: {
  initial: { requiereArt: boolean; condicion: string };
}) {
  const router = useRouter();
  const [requiere, setRequiere] = useState(initial.requiereArt);
  const [condicion, setCondicion] = useState(initial.condicion);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const res = await saveAccesoExternoArtAction({ requiereArt: requiere, condicion });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(requiere ? 'Solicitud de ART guardada.' : 'Solicitud de ART desactivada.');
      router.refresh();
    });
  }

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <h2 className="text-deep text-[15px] font-bold">Solicitud de acceso externo</h2>
      <p className="text-ink-muted/85 mt-1 mb-4 text-sm">
        Si pedís ART a las personas que ingresan por acceso externo (técnicos, proveedores,
        visitas), activalo acá. El socio ve el aviso cuando crea el acceso, y la persona externa lo
        ve en el QR que recibe, así ya sabe que se lo van a pedir para ingresar.
      </p>

      <label className="mb-3 flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="accent-primary h-4 w-4 cursor-pointer rounded"
          checked={requiere}
          onChange={(e) => setRequiere(e.target.checked)}
        />
        <span className="text-nav-ink text-sm">Solicitar ART</span>
      </label>

      {requiere && (
        <Field label="Condición específica (opcional)">
          <textarea
            className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 min-h-[88px] w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
            maxLength={500}
            value={condicion}
            onChange={(e) => setCondicion(e.target.value)}
            placeholder="Ej: Debe incluir cláusula de no repetición a nombre de…"
          />
          <p className="text-ink-muted/85 mt-1 text-xs">
            Se muestra tal cual junto al aviso. Si lo dejás vacío, solo se avisa que se va a pedir
            la ART.
          </p>
        </Field>
      )}

      <div className="pt-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </section>
  );
}

function InfoGeneralForm({ initial }: { initial: InfoGeneralData }) {
  const [data, setData] = useState<InfoGeneralData>(initial);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const onField = <K extends keyof InfoGeneralData>(key: K, value: InfoGeneralData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const onHorario = (
    dia: HorarioInput['dia'],
    patch: Partial<Pick<HorarioInput, 'horarios' | 'cerrado'>>,
  ) => {
    setData((prev) => ({
      ...prev,
      horarios: prev.horarios.map((h) => (h.dia === dia ? { ...h, ...patch } : h)),
    }));
    setFeedback(null);
  };

  const onSubmit = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateGuarderiaGeneralAction(data);
      if (res.error) {
        setFeedback({ type: 'error', msg: res.error });
        toast.error(res.error);
      } else {
        setFeedback({ type: 'success', msg: 'Cambios guardados.' });
        toast.success('Cambios guardados.');
      }
    });
  };

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <h2 className="mb-6 text-base font-bold" style={{ color: 'var(--ink)' }}>
        Información general
      </h2>

      <div className="space-y-4">
        <Field label="Nombre del club / guardería" required>
          <input
            className={inputCls}
            value={data.nombre}
            onChange={(e) => onField('nombre', e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Tipo de establecimiento" required>
            <select
              className={inputCls}
              value={data.tipo}
              onChange={(e) => onField('tipo', e.target.value as InfoGeneralData['tipo'])}
            >
              {TIPO_OPTS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Dirección" required>
          <input
            className={inputCls}
            value={data.direccion}
            onChange={(e) => onField('direccion', e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Ciudad" required>
            <input
              className={inputCls}
              value={data.ciudad}
              onChange={(e) => onField('ciudad', e.target.value)}
            />
          </Field>
          <Field label="Provincia" required>
            <input
              className={inputCls}
              value={data.provincia}
              onChange={(e) => onField('provincia', e.target.value)}
            />
          </Field>
          <Field label="Código Postal" required>
            <input
              className={inputCls}
              value={data.codigoPostal}
              onChange={(e) => onField('codigoPostal', e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Teléfono operativo" required>
            <input
              className={inputCls}
              value={data.telefono}
              onChange={(e) => onField('telefono', e.target.value)}
            />
          </Field>
          <Field label="Email operativo" required>
            <input
              className={inputCls}
              type="email"
              value={data.email}
              onChange={(e) => onField('email', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Día de facturación" required>
          <label className="mb-2 flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary h-4 w-4 cursor-pointer rounded"
              checked={data.facturacionPrimerHabil}
              onChange={(e) => onField('facturacionPrimerHabil', e.target.checked)}
            />
            <span className="text-nav-ink text-sm">Primer día hábil del mes</span>
          </label>
          {!data.facturacionPrimerHabil && (
            <input
              className={inputCls}
              type="number"
              min={1}
              max={28}
              value={data.diaFacturacion}
              onChange={(e) => onField('diaFacturacion', parseInt(e.target.value, 10) || 1)}
            />
          )}
          <p className="text-ink-muted/85 mt-1 text-xs">
            {data.facturacionPrimerHabil
              ? 'Se facturará el primer lunes del mes (o el martes si hay feriado). Cubre los meses en que el 1º cae sábado o domingo.'
              : 'Día del mes (1 a 28) en que se generan los movimientos mensuales y se emiten las facturas automáticas. La primera factura de cada socio se emite manualmente; las siguientes se generan ese día automáticamente.'}
          </p>
        </Field>

        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          {data.horarios.map((h) => (
            <div key={h.dia}>
              <label className="text-nav-ink mb-1 block text-sm font-semibold">
                {DIAS_LABELS[h.dia]}
              </label>
              <div className="flex items-center gap-2">
                <input
                  className={`${inputCls} ${h.cerrado ? 'bg-foam text-ink-muted/60' : ''}`}
                  placeholder="09:00 - 18:00"
                  value={h.horarios ?? ''}
                  disabled={h.cerrado}
                  onChange={(e) => onHorario(h.dia, { horarios: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => onHorario(h.dia, { cerrado: !h.cerrado })}
                  title={h.cerrado ? 'Marcar como abierto' : 'Marcar como cerrado'}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border transition-colors ${
                    h.cerrado
                      ? 'border-line-strong bg-foam text-ink-muted'
                      : 'border-line-strong text-primary hover:bg-teal-wash bg-white'
                  }`}
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <label className="text-nav-ink mb-2 block text-sm font-semibold">
            Fotos de la guardería
          </label>
          <ImagesUploader
            urls={data.imagenes}
            onChange={(next) => onField('imagenes', next)}
            upload={async (file) => {
              const fd = new FormData();
              fd.append('file', file);
              return uploadGuarderiaImagenAction(fd);
            }}
            onError={(msg) => setFeedback({ type: 'error', msg })}
          />
        </div>

        {feedback && (
          <p className={`text-sm ${feedback.type === 'error' ? 'text-danger' : 'text-success'}`}>
            {feedback.msg}
          </p>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={onSubmit}
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </section>
  );
}

// Reglamento del club (mig 0170): el club sube el PDF con sus términos y condiciones de
// contratación y cada socio lo lee y lo acepta desde la app. Una actualización es una
// versión nueva: las anteriores quedan como historial y todos vuelven a aceptar.
const fmtFechaReglamento = (iso: string) =>
  new Date(iso).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' });

function ReglamentoTab({ data }: { data: ReglamentoData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formKey, setFormKey] = useState(0);
  const [titulo, setTitulo] = useState('');
  const [novedades, setNovedades] = useState('');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'pendientes' | 'aceptaron'>('todos');
  const [busqueda, setBusqueda] = useState('');

  const vigente = data.versiones[0] ?? null;
  const aceptaron = data.socios.filter((s) => s.aceptadoEn).length;
  const pendientes = data.socios.length - aceptaron;

  const sociosFiltrados = useMemo(() => {
    const q = normalizarBusqueda(busqueda.trim());
    return data.socios.filter((s) => {
      if (filtroEstado === 'pendientes' && s.aceptadoEn) return false;
      if (filtroEstado === 'aceptaron' && !s.aceptadoEn) return false;
      if (!q) return true;
      return normalizarBusqueda(`${s.nombre ?? ''} ${s.apellido ?? ''} ${s.email ?? ''}`).includes(
        q,
      );
    });
  }, [data.socios, filtroEstado, busqueda]);

  function publicar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!archivo) {
      toast.error('Elegí el PDF del reglamento.');
      return;
    }
    const fd = new FormData();
    fd.set('titulo', titulo);
    fd.set('novedades', novedades);
    fd.set('archivo', archivo);
    startTransition(async () => {
      const res = await publicarReglamentoAction(fd);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.version === 1
          ? 'Reglamento publicado. Los socios ya pueden leerlo y aceptarlo desde la app.'
          : `Versión ${res.version} publicada. Los socios van a tener que volver a aceptar.`,
      );
      setTitulo('');
      setNovedades('');
      setArchivo(null);
      setFormKey((k) => k + 1);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
        <h2 className="text-deep text-[15px] font-bold">Reglamento del club</h2>
        <p className="text-ink-muted/85 mt-1 mb-4 text-sm">
          Cargá el reglamento con todos los términos y condiciones de contratación. Los socios lo
          leen y lo aceptan desde la app. Si lo actualizás, subí una versión nueva: todos los socios
          tienen que volver a aceptarla.
        </p>

        {vigente ? (
          <div className="border-line-soft rounded-[14px] border p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                  {vigente.titulo}
                </p>
                <p className="text-ink-muted/85 text-xs">
                  Versión {vigente.version} vigente · publicada el{' '}
                  {fmtFechaReglamento(vigente.publicadoEn)}
                </p>
              </div>
              {vigente.url && (
                <a
                  href={vigente.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border-line-strong hover:bg-teal-wash text-nav-ink rounded-full border px-4 py-2 text-sm font-medium"
                >
                  Ver PDF
                </a>
              )}
            </div>
            {vigente.novedades && (
              <p className="text-ink-muted mt-3 text-sm">
                <span className="font-semibold">Qué cambió: </span>
                {vigente.novedades}
              </p>
            )}
            <p className="text-nav-ink mt-3 text-sm">
              {aceptaron} de {data.socios.length}{' '}
              {data.socios.length === 1 ? 'socio activo aceptó' : 'socios activos aceptaron'} esta
              versión.
            </p>
          </div>
        ) : (
          <p className="border-line-strong text-ink-muted/85 rounded-[14px] border border-dashed p-4 text-sm">
            Todavía no cargaste el reglamento. Subilo abajo y los socios van a poder leerlo y
            aceptarlo desde la app.
          </p>
        )}
      </section>

      <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
        <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
          {vigente ? 'Subir una actualización' : 'Cargar el reglamento'}
        </h3>
        <p className="text-ink-muted/85 mt-1 mb-4 text-sm">
          {vigente
            ? `Se publica como versión ${vigente.version + 1}. La versión actual queda guardada en el historial. Los socios van a ver un aviso en la app para leer y aceptar la nueva.`
            : 'Subí el reglamento en PDF (hasta 8 MB).'}
        </p>

        <form key={formKey} onSubmit={publicar} className="space-y-4">
          <Field label="Título" required>
            <input
              className={inputCls}
              value={titulo}
              maxLength={MAX_TITULO_REGLAMENTO}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Reglamento de uso y contratación 2026"
            />
          </Field>
          <Field label="Archivo PDF" required>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="file:bg-foam hover:file:bg-teal-tint text-nav-ink file:text-nav-ink block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:px-4 file:py-2.5 file:text-sm file:font-medium"
            />
          </Field>
          {vigente && (
            <Field label="Qué cambió (opcional)">
              <textarea
                className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 min-h-[88px] w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                maxLength={MAX_NOVEDADES_REGLAMENTO}
                value={novedades}
                onChange={(e) => setNovedades(e.target.value)}
                placeholder="Ej: Se actualizaron las tarifas por mora y el horario de retiro de embarcaciones."
              />
              <p className="text-ink-muted/85 mt-1 text-xs">
                Se le muestra al socio cuando tiene que volver a aceptar.
              </p>
            </Field>
          )}
          <button
            type="submit"
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Publicando…' : vigente ? 'Publicar nueva versión' : 'Publicar reglamento'}
          </button>
        </form>
      </section>

      {vigente && (
        <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
          <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
            Aceptaciones de la versión {vigente.version}
          </h3>
          <p className="text-ink-muted/85 mt-1 mb-4 text-sm">
            {pendientes === 0
              ? 'Todos los socios activos aceptaron la versión vigente.'
              : `Faltan aceptar ${pendientes} ${pendientes === 1 ? 'socio' : 'socios'}.`}
          </p>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <input
              className={inputCls}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o email"
            />
            <select
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-10 rounded-[12px] border bg-transparent px-3 text-sm outline-none focus-visible:ring-[3px] sm:w-56"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
            >
              <option value="todos">Todos</option>
              <option value="pendientes">Pendientes</option>
              <option value="aceptaron">Aceptaron</option>
            </select>
          </div>

          {sociosFiltrados.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7 opacity-40" />}
              text="No hay socios con ese filtro."
            />
          ) : (
            <div className="scroll-x-hint border-line-soft overflow-x-auto rounded-[14px] border">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs font-medium">
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {sociosFiltrados.map((s) => (
                    <tr key={s.profileId} className="border-line-faint border-b last:border-0">
                      <td className="text-ink px-4 py-3">
                        {[s.apellido, s.nombre].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="text-ink-muted px-4 py-3">{s.email ?? '—'}</td>
                      <td className="px-4 py-3">
                        {s.aceptadoEn ? (
                          <span className="text-primary">
                            Aceptó el {fmtFechaReglamento(s.aceptadoEn)}
                          </span>
                        ) : (
                          <span className="text-warning">Pendiente</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {data.versiones.length > 0 && (
        <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
          <h3 className="mb-4 text-sm font-bold" style={{ color: 'var(--ink)' }}>
            Historial de versiones
          </h3>
          <div className="scroll-x-hint border-line-soft overflow-x-auto rounded-[14px] border">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-line-soft text-ink-muted/85 border-b text-left text-xs font-medium">
                  <th className="px-4 py-3">Versión</th>
                  <th className="px-4 py-3">Título</th>
                  <th className="px-4 py-3">Publicada</th>
                  <th className="px-4 py-3 text-right">Aceptaciones</th>
                  <th className="px-4 py-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody>
                {data.versiones.map((v, i) => (
                  <tr key={v.id} className="border-line-faint border-b last:border-0">
                    <td className="text-ink px-4 py-3 whitespace-nowrap">
                      {v.version}
                      {i === 0 && (
                        <span className="bg-teal-tint text-primary ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium">
                          Vigente
                        </span>
                      )}
                    </td>
                    <td className="text-nav-ink px-4 py-3">{v.titulo}</td>
                    <td className="text-ink-muted px-4 py-3 whitespace-nowrap">
                      {fmtFechaReglamento(v.publicadoEn)}
                    </td>
                    <td className="text-nav-ink px-4 py-3 text-right">{v.aceptaciones}</td>
                    <td className="px-4 py-3 text-right">
                      {v.url ? (
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary font-medium hover:underline"
                        >
                          Ver
                        </a>
                      ) : (
                        <span className="text-line-strong">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function EquipoTab({
  miembros,
  currentUserId,
  initialModalOpen = false,
}: {
  miembros: MiembroEquipo[];
  currentUserId: string;
  initialModalOpen?: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(initialModalOpen);
  const [filterNombre, setFilterNombre] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterRol, setFilterRol] = useState<'' | Rol>('');
  const [editTarget, setEditTarget] = useState<MiembroEquipo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MiembroEquipo | null>(null);

  const filtered = useMemo(() => {
    const nq = normalizarBusqueda(filterNombre.trim());
    const eq = normalizarBusqueda(filterEmail.trim());
    return miembros.filter((m) => {
      const fullName = normalizarBusqueda(`${m.nombre ?? ''} ${m.apellido ?? ''}`);
      if (nq && !fullName.includes(nq)) return false;
      if (eq && !normalizarBusqueda(m.email).includes(eq)) return false;
      if (filterRol && m.rol !== filterRol) return false;
      return true;
    });
  }, [miembros, filterNombre, filterEmail, filterRol]);

  const clearFilters = () => {
    setFilterNombre('');
    setFilterEmail('');
    setFilterRol('');
  };

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-deep text-[15px] font-bold">Gestión de Equipo</h2>
          <p className="text-ink-muted mt-1 text-sm">
            Administra los miembros de tu equipo y sus roles
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-primary hover:bg-primary-hover flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
          Agregar miembro
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
        <input
          className={inputCls}
          placeholder="Buscar por nombre"
          value={filterNombre}
          onChange={(e) => setFilterNombre(e.target.value)}
        />
        <input
          className={inputCls}
          placeholder="Buscar por email"
          value={filterEmail}
          onChange={(e) => setFilterEmail(e.target.value)}
        />
        <select
          className={inputCls}
          value={filterRol}
          onChange={(e) => setFilterRol(e.target.value as '' | Rol)}
        >
          <option value="">Buscar por rol</option>
          {ROL_OPTS_ALTA.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={clearFilters}
          className="border-line-strong hover:bg-teal-wash text-nav-ink inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium"
        >
          <FilterX className="h-4 w-4" />
          Limpiar filtros
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7 opacity-40" />}
          text={
            miembros.length === 0
              ? 'Aún no hay miembros en el equipo.'
              : 'Sin resultados con los filtros actuales.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((m) => (
            <MiembroCard
              key={m.profileId}
              m={m}
              canEdit={!m.isSuperAdmin}
              canDelete={m.profileId !== currentUserId && !m.isSuperAdmin}
              onEdit={() => setEditTarget(m)}
              onDelete={() => setDeleteTarget(m)}
            />
          ))}
        </div>
      )}

      <AltaEquipoModal open={modalOpen} onClose={() => setModalOpen(false)} />
      {editTarget && (
        <EditarMiembroModal
          miembro={editTarget}
          isSelf={editTarget.profileId === currentUserId}
          onClose={() => setEditTarget(null)}
        />
      )}
      {deleteTarget && (
        <ConfirmDeleteMiembroModal miembro={deleteTarget} onClose={() => setDeleteTarget(null)} />
      )}
    </section>
  );
}

const AVATAR_COLORS = ['#F97066', '#2E90FA', '#F38744', '#7A5AF8', '#15B79E', '#EE46BC'];

function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function MiembroCard({
  m,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  m: MiembroEquipo;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const fullName =
    `${m.nombre ?? ''} ${m.apellido ?? ''}`.trim() || m.email.split('@')[0] || m.email;
  const initial = (m.nombre?.[0] ?? m.email[0] ?? '?').toUpperCase();
  const isActive = m.estadoMiembro === 'activo';

  return (
    <div className="border-line-soft rounded-[14px] border bg-white p-4">
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
          style={{ backgroundColor: avatarColor(m.profileId) }}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {fullName}
              </p>
              <p className="text-ink-muted text-xs">{ROL_LABELS[m.rol]}</p>
            </div>
            {isActive && (
              <span className="bg-success-bg text-success shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold">
                Activo
              </span>
            )}
          </div>
          <p className="text-ink-muted/85 mt-2 truncate text-xs">✉ {m.email}</p>
          {m.telefono && <p className="text-ink-muted/85 mt-1 truncate text-xs">☎ {m.telefono}</p>}
        </div>
      </div>
      {(canEdit || canDelete) && (
        <div className="border-line-faint mt-3 flex justify-end gap-1 border-t pt-2">
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              title="Editar miembro"
              className="text-sea hover:bg-teal-wash rounded-[12px] p-1.5"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Eliminar miembro"
              className="text-danger hover:bg-danger-bg rounded-full p-1.5"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const EMPTY_MIEMBRO_FORM: CreateMiembroEquipoData = {
  nombre: '',
  apellido: '',
  email: '',
  rol: 'socio',
  dni: '',
  telefono: '',
  sede: '',
};

function AltaEquipoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState<CreateMiembroEquipoData>(EMPTY_MIEMBRO_FORM);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof CreateMiembroEquipoData>(
    key: K,
    value: CreateMiembroEquipoData[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleClose = () => {
    setForm(EMPTY_MIEMBRO_FORM);
    setError(null);
    onClose();
  };

  const handleSubmit = () => {
    if (!form.nombre.trim() || !form.apellido.trim() || !form.email.trim()) {
      setError('Completá nombre, apellido y email.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await createMiembroEquipoAction(form);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Miembro agregado.');
        handleClose();
        router.refresh();
      }
    });
  };

  if (!open) return null;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
              Alta de Equipo
            </h2>
            <p className="text-ink-muted mt-0.5 text-sm">Completá los datos del nuevo miembro</p>
          </div>
          <button
            onClick={handleClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        <div className="max-h-[65vh] overflow-y-auto p-6">
          <p className="mb-4 text-sm font-bold" style={{ color: 'var(--ink)' }}>
            Datos Personales
          </p>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nombre" required>
                <input
                  className={inputCls}
                  placeholder="Nombre"
                  value={form.nombre}
                  onChange={(e) => set('nombre', e.target.value)}
                />
              </Field>
              <Field label="Apellido" required>
                <input
                  className={inputCls}
                  placeholder="Apellido"
                  value={form.apellido}
                  onChange={(e) => set('apellido', e.target.value)}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Email" required>
                <input
                  className={inputCls}
                  type="email"
                  placeholder="email@ejemplo.com"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                />
              </Field>
              <Field label="Rol" required>
                <select
                  className={inputCls}
                  value={form.rol}
                  onChange={(e) => set('rol', e.target.value as Rol)}
                >
                  {ROL_OPTS_ALTA.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="DNI">
                <input
                  className={inputCls}
                  placeholder="32434..."
                  value={form.dni}
                  onChange={(e) => set('dni', e.target.value)}
                />
              </Field>
              <Field label="Teléfono">
                <input
                  className={inputCls}
                  placeholder="+54 11..."
                  value={form.telefono}
                  onChange={(e) => set('telefono', e.target.value)}
                />
              </Field>
            </div>
            <Field label="Sede">
              <input
                className={inputCls}
                placeholder="Sede principal"
                value={form.sede}
                onChange={(e) => set('sede', e.target.value)}
              />
            </Field>
            {error && <p className="text-danger text-sm">{error}</p>}
          </div>
        </div>

        <div className="border-line-soft flex justify-end gap-3 border-t p-6">
          <button
            type="button"
            onClick={handleClose}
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
            {pending ? 'Guardando…' : 'Guardar miembro'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Roles que puede asignar el admin al editar (mismos que el alta + permitir
// dejar el rol actual del miembro tal cual aunque sea legacy).
const ROL_OPTS_EDIT = ROL_OPTS_ALTA;

function EditarMiembroModal({
  miembro,
  isSelf,
  onClose,
}: {
  miembro: MiembroEquipo;
  isSelf: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    nombre: miembro.nombre ?? '',
    apellido: miembro.apellido ?? '',
    rol: miembro.rol,
    dni: miembro.dni ?? '',
    telefono: miembro.telefono ?? '',
    sede: miembro.sede ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Si el rol actual del miembro no está en las opciones del select (ej.
  // legacy 'contable', 'comunicaciones', etc.), lo agrego al inicio así no
  // se pierde al editar.
  const rolOpts = useMemo(() => {
    const baseValues = new Set(ROL_OPTS_EDIT.map((o) => o.value));
    if (!baseValues.has(miembro.rol)) {
      return [{ value: miembro.rol, label: ROL_LABELS[miembro.rol] }, ...ROL_OPTS_EDIT];
    }
    return ROL_OPTS_EDIT;
  }, [miembro.rol]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = () => {
    if (!form.nombre.trim() || !form.apellido.trim()) {
      setError('Nombre y apellido son obligatorios.');
      return;
    }
    setError(null);
    const data: UpdateMiembroEquipoData = {
      profileId: miembro.profileId,
      nombre: form.nombre,
      apellido: form.apellido,
      rol: form.rol,
      dni: form.dni,
      telefono: form.telefono,
      sede: form.sede,
    };
    startTransition(async () => {
      const res = await updateMiembroEquipoAction(data);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Miembro actualizado.');
        onClose();
        router.refresh();
      }
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
              Editar miembro
            </h2>
            <p className="text-ink-muted mt-0.5 text-sm">{miembro.email}</p>
          </div>
          <button
            onClick={onClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        <div className="max-h-[65vh] overflow-y-auto p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nombre" required>
                <input
                  className={inputCls}
                  value={form.nombre}
                  onChange={(e) => set('nombre', e.target.value)}
                />
              </Field>
              <Field label="Apellido" required>
                <input
                  className={inputCls}
                  value={form.apellido}
                  onChange={(e) => set('apellido', e.target.value)}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Email">
                <input
                  className={`${inputCls} bg-foam text-ink-muted/85 cursor-not-allowed`}
                  value={miembro.email}
                  disabled
                  readOnly
                />
              </Field>
              <Field label="Rol" required>
                <select
                  className={inputCls}
                  value={form.rol}
                  onChange={(e) => set('rol', e.target.value as Rol)}
                >
                  {rolOpts.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {isSelf && (
              <p className="text-warning text-xs">
                Estás editando tu propio miembro. No te podés cambiar a un rol no administrativo (te
                quedarías sin acceso al panel).
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="DNI">
                <input
                  className={inputCls}
                  value={form.dni}
                  onChange={(e) => set('dni', e.target.value)}
                />
              </Field>
              <Field label="Teléfono">
                <input
                  className={inputCls}
                  value={form.telefono}
                  onChange={(e) => set('telefono', e.target.value)}
                />
              </Field>
            </div>
            <Field label="Sede">
              <input
                className={inputCls}
                value={form.sede}
                onChange={(e) => set('sede', e.target.value)}
              />
            </Field>
            {error && <p className="text-danger text-sm">{error}</p>}
          </div>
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
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteMiembroModal({
  miembro,
  onClose,
}: {
  miembro: MiembroEquipo;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const fullName = `${miembro.nombre ?? ''} ${miembro.apellido ?? ''}`.trim() || miembro.email;

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteMiembroEquipoAction(miembro.profileId);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Miembro eliminado.');
        onClose();
        router.refresh();
      }
    });
  };

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="p-6 pb-4">
          <h2 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
            Eliminar miembro
          </h2>
          <p className="text-ink-muted mt-2 text-sm">
            Vas a eliminar la cuenta de <span className="font-semibold">{fullName}</span> de toda la
            plataforma. Si el usuario pertenece a otros clubes, también va a perder acceso ahí. Esta
            acción no se puede deshacer.
          </p>
          {error && <p className="text-danger mt-3 text-sm">{error}</p>}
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
            onClick={handleConfirm}
            disabled={pending}
            className="rounded-full border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
          >
            {pending ? 'Eliminando…' : 'Eliminar cuenta'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-nav-ink mb-1 block text-sm font-semibold">
        {label}
        {required && '*'}
      </label>
      {children}
    </div>
  );
}

const FEATURES_META: {
  key: keyof GuarderiaFeatures;
  title: string;
  desc: string;
}[] = [
  {
    key: 'activarNotificaciones',
    title: 'Activar notificaciones a socios',
    desc: 'Enviá alertas automáticas por email y SMS',
  },
  {
    key: 'activarClimaYMareas',
    title: 'Activar clima y mareas',
    desc: 'Mostrá información meteorológica en tiempo real',
  },
  {
    key: 'activarReservasOnline',
    title: 'Activar reservas online',
    desc: 'Permitir que socios reserven espacios y servicios',
  },
  {
    key: 'activarPagosOnline',
    title: 'Activar pagos online',
    desc: 'Integrá con Mercado Pago y otros medios de pago',
  },
  {
    key: 'activarMenuGastronomico',
    title: 'Activar menú gastronómico',
    desc: 'Gestioná pedidos del buffet o restaurante',
  },
];

function NotificacionesTab({ initial }: { initial: GuarderiaFeatures }) {
  const [state, setState] = useState<GuarderiaFeatures>(initial);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const toggle = (key: keyof GuarderiaFeatures) => {
    const prev = state;
    const next = { ...state, [key]: !state[key] };
    setState(next);
    setError(null);
    startTransition(async () => {
      const res = await updateGuarderiaFeaturesAction(next);
      if (res.error) {
        setState(prev);
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success('Notificación actualizada.');
      }
    });
  };

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-deep text-[15px] font-bold">Configuraciones Generales</h2>
        <p className="text-ink-muted mt-1 text-sm">
          Activa o desactiva funcionalidades de tu guardería
        </p>
      </div>

      <div className="space-y-3">
        {FEATURES_META.map((f) => (
          <div
            key={f.key}
            className="rounded-card shadow-marea flex items-start justify-between gap-4 bg-white p-5"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                {f.title}
              </p>
              <p className="text-ink-muted mt-0.5 text-sm">{f.desc}</p>
            </div>
            <Toggle checked={state[f.key]} onChange={() => toggle(f.key)} />
          </div>
        ))}
      </div>

      {error && <p className="text-danger mt-3 text-sm">{error}</p>}
    </section>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-primary' : 'bg-line-strong'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function PlanTab({
  planes,
  currentPlan,
  pendingPlan,
}: {
  planes: PlanInfo[];
  currentPlan: PlanSlug;
  pendingPlan: PlanSlug | null;
}) {
  const router = useRouter();
  const [confirmTarget, setConfirmTarget] = useState<PlanInfo | null>(null);
  const [pending, startTransition] = useTransition();

  const lastDayOfMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 0);
    return d.toLocaleDateString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: '2-digit',
    });
  }, []);

  const firstDayNextMonth = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 1);
    return d.toLocaleDateString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: '2-digit',
    });
  }, []);

  const pendingPlanInfo = pendingPlan ? planes.find((p) => p.slug === pendingPlan) : null;

  const handleChange = (target: PlanInfo) => {
    if (target.slug === currentPlan) return;
    startTransition(async () => {
      const res = await updateGuarderiaPlanAction(target.slug);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `Cambio a ${target.name} programado. Entrará en vigencia el ${firstDayNextMonth}.`,
        );
        setConfirmTarget(null);
        router.refresh();
      }
    });
  };

  const handleCancelPending = () => {
    startTransition(async () => {
      const res = await cancelPendingPlanAction();
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('Cambio de plan cancelado.');
        router.refresh();
      }
    });
  };

  const currentName = planes.find((p) => p.slug === currentPlan)?.name ?? currentPlan;

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <div className="mb-6">
        <h2 className="text-deep text-[15px] font-bold">Plan del club</h2>
        <p className="text-ink-muted mt-1 text-sm">
          Estás en el plan <span className="text-primary font-semibold">{currentName}</span>. Podés
          cambiar a otro plan en cualquier momento. Los precios son por lugar de guarda al mes.
        </p>
      </div>

      {pendingPlanInfo && (
        <div className="border-warning/20 bg-warning-bg mb-5 flex items-center justify-between rounded-[14px] border px-4 py-3 text-sm">
          <span className="text-warning">
            Cambio a <span className="font-semibold">{pendingPlanInfo.name}</span> programado.
            Entrará en vigencia el <span className="font-semibold">{firstDayNextMonth}</span>.
          </span>
          <button
            type="button"
            onClick={handleCancelPending}
            disabled={pending}
            className="text-warning hover:text-warning ml-4 shrink-0 text-xs font-semibold underline disabled:opacity-60"
          >
            Cancelar cambio
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {planes.map((plan) => (
          <PlanCard
            key={plan.slug}
            plan={plan}
            isCurrent={plan.slug === currentPlan}
            isPending={plan.slug === pendingPlan}
            onSelect={() => setConfirmTarget(plan)}
          />
        ))}
      </div>

      {confirmTarget && (
        <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="rounded-modal flex w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="p-6 pb-4">
              <h3 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
                Cambiar a plan {confirmTarget.name}
              </h3>
              <p className="text-ink-muted mt-2 text-sm">
                Tu plan cambiará a <span className="font-semibold">{confirmTarget.name}</span> ($
                {confirmTarget.rate.toLocaleString('es-AR')} / lugar de guarda al mes) y entrará en
                vigencia el{' '}
                <span className="font-semibold">
                  primer día del mes siguiente ({firstDayNextMonth})
                </span>
                .
              </p>
            </div>
            <div className="border-line-soft flex justify-end gap-3 border-t p-6">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={pending}
                className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleChange(confirmTarget)}
                disabled={pending}
                className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? 'Guardando…' : 'Confirmar cambio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function PlanCard({
  plan,
  isCurrent,
  isPending,
  onSelect,
}: {
  plan: PlanInfo;
  isCurrent: boolean;
  isPending: boolean;
  onSelect: () => void;
}) {
  const accent = PLAN_ACCENT[plan.slug];
  const features = plan.features;
  const disabled = isCurrent || isPending;

  return (
    <div
      className={`flex flex-col rounded-[14px] border bg-white p-5 ${
        isCurrent
          ? 'border-primary ring-primary ring-1'
          : isPending
            ? 'border-warning ring-warning/30 ring-1'
            : 'border-line-soft'
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold" style={{ color: accent }}>
          {plan.name}
        </h3>
        {isCurrent && (
          <span className="bg-teal-tint text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
            Plan actual
          </span>
        )}
        {isPending && !isCurrent && (
          <span className="bg-warning-bg text-warning rounded-full px-2 py-0.5 text-xs font-semibold">
            Cambio pendiente
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
        ${plan.rate.toLocaleString('es-AR')}
        <span className="text-ink-muted/85 ml-1 text-xs font-normal">/ espacio / mes</span>
      </p>

      <ul className="mt-4 flex-1 space-y-2">
        {features.map((f) => (
          <li key={f.text} className="text-nav-ink flex items-start gap-2 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
            <span className={f.bold ? 'font-semibold' : undefined}>{f.text}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        className={`mt-5 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
          disabled
            ? 'bg-foam text-ink-muted/60 cursor-not-allowed'
            : 'bg-primary hover:bg-primary-hover text-white'
        }`}
      >
        {isCurrent ? 'Tu plan actual' : isPending ? 'Cambio pendiente' : `Cambiar a ${plan.name}`}
      </button>
    </div>
  );
}

function PuntoVentaTab({
  initial,
  centros,
  mediosCobroInternos,
  periodoAnulacionRecibo,
  periodoCargaTesoreria,
  periodoEdicionTesoreria,
}: {
  initial: PuntoVentaData;
  centros: CentroEmisor[];
  mediosCobroInternos: string[];
  periodoAnulacionRecibo: PeriodoAnulacion;
  periodoCargaTesoreria: PeriodoCarga;
  periodoEdicionTesoreria: PeriodoEdicion;
}) {
  const [data, setData] = useState<PuntoVentaData>(initial);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const yaConfigurado = initial.puntoDeVenta != null;

  const onField = <K extends keyof PuntoVentaData>(key: K, value: PuntoVentaData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const onSubmit = () => {
    setFeedback(null);
    if (!data.puntoDeVenta || data.puntoDeVenta <= 0) {
      setFeedback({ type: 'error', msg: 'Ingresá un centro emisor válido.' });
      return;
    }
    if (!data.razonSocial.trim()) {
      setFeedback({ type: 'error', msg: 'La razón social es obligatoria.' });
      return;
    }
    if (!data.cuit.trim()) {
      setFeedback({ type: 'error', msg: 'El CUIT es obligatorio.' });
      return;
    }
    if (!data.fechaInicio) {
      setFeedback({ type: 'error', msg: 'Elegí la fecha de inicio de actividades.' });
      return;
    }
    startTransition(async () => {
      const res = await savePuntoVentaAction({
        puntoDeVenta: data.puntoDeVenta!,
        razonSocial: data.razonSocial,
        cuit: data.cuit,
        condicionIva: data.condicionIva as SavePuntoVentaData['condicionIva'],
        condicionIibb: data.condicionIibb as SavePuntoVentaData['condicionIibb'],
        fechaInicio: data.fechaInicio,
      });
      if (res.error) setFeedback({ type: 'error', msg: res.error });
      else
        setFeedback({
          type: 'success',
          msg: yaConfigurado
            ? 'Datos actualizados en TusFacturas.'
            : 'Centro emisor sincronizado con TusFacturas.',
        });
    });
  };

  const condicionIvaLabel =
    CONDICION_IVA_OPTS.find((o) => o.value === data.condicionIva)?.label ?? null;

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <h2 className="mb-2 text-base font-bold" style={{ color: 'var(--ink)' }}>
        Datos Impositivos
      </h2>

      {yaConfigurado && (
        <div className="border-teal-tint bg-success-bg text-primary mb-6 rounded-[14px] border px-4 py-3 text-sm">
          El número del centro emisor principal no se puede cambiar una vez creado. Podés actualizar
          el resto de los datos impositivos y, si facturás desde más de un punto de venta, agregar
          otros centros emisores más abajo.
        </div>
      )}

      {!yaConfigurado && (
        <div className="border-warning/20 bg-warning-bg text-warning mb-6 rounded-[14px] border px-4 py-3 text-sm">
          <strong>Antes de continuar:</strong> el centro emisor tiene que estar dado de alta
          previamente en ARCA (Servicios → Administrador de Relaciones → POS de Facturación
          Electrónica). Si no existe en ARCA, las facturas van a ser rechazadas al emitirlas.
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Centro emisor" required>
            <input
              className={`${inputCls} ${yaConfigurado ? 'bg-foam text-ink-muted' : ''}`}
              type="number"
              min={1}
              placeholder="1"
              value={data.puntoDeVenta ?? ''}
              disabled={yaConfigurado}
              onChange={(e) =>
                onField('puntoDeVenta', e.target.value ? Number(e.target.value) : null)
              }
            />
          </Field>
          <Field label="Razón social" required>
            <input
              className={inputCls}
              value={data.razonSocial}
              onChange={(e) => onField('razonSocial', e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="CUIT" required>
            <input
              className={inputCls}
              value={data.cuit}
              placeholder="20-12345678-9"
              onChange={(e) => onField('cuit', e.target.value)}
            />
          </Field>
          <Field label="Condición frente al IVA" required>
            <select
              className={inputCls}
              value={data.condicionIva}
              onChange={(e) =>
                onField('condicionIva', e.target.value as PuntoVentaData['condicionIva'])
              }
            >
              {CONDICION_IVA_OPTS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Condición Ingresos Brutos">
            <select
              className={inputCls}
              value={data.condicionIibb}
              onChange={(e) => onField('condicionIibb', e.target.value)}
            >
              {CONDICION_IIBB_OPTS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Domicilio fiscal">
            <div className="border-line-soft bg-foam flex h-10 items-center rounded-[14px] border px-4 text-sm">
              {data.direccion ? (
                <span className="text-ink">{data.direccion}</span>
              ) : (
                <span className="text-ink-muted/60">
                  Sin configurar — completá en Información general
                </span>
              )}
            </div>
          </Field>
        </div>

        <Field label="Fecha de inicio de actividades" required>
          <input
            className={inputCls}
            type="date"
            value={data.fechaInicio}
            onChange={(e) => onField('fechaInicio', e.target.value)}
          />
        </Field>

        {feedback && (
          <p className={`text-sm ${feedback.type === 'error' ? 'text-danger' : 'text-success'}`}>
            {feedback.msg}
          </p>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={onSubmit}
            disabled={pending}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Sincronizando…' : 'Guardar cambios'}
          </button>
        </div>

        <div className="border-line-soft mt-2 border-t pt-6">
          <ConfiguracionCobranzasSection initial={mediosCobroInternos} />
        </div>

        <div className="border-line-soft mt-2 border-t pt-6">
          <PeriodoAnulacionSection initial={periodoAnulacionRecibo} />
        </div>

        <div className="border-line-soft mt-2 border-t pt-6">
          <PeriodoCargaTesoreriaSection initial={periodoCargaTesoreria} />
        </div>

        <div className="border-line-soft mt-2 border-t pt-6">
          <PeriodoEdicionTesoreriaSection initial={periodoEdicionTesoreria} />
        </div>

        {yaConfigurado && <CentrosEmisoresSection centros={centros} />}

        {yaConfigurado && (
          <div className="border-line-soft mt-2 border-t pt-6">
            <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--ink)' }}>
              Certificado de enlace con ARCA
            </h3>
            <CertificadoAfipSection
              ok={data.certificadoAfipOk}
              onChangeOk={(ok) => setData((prev) => ({ ...prev, certificadoAfipOk: ok }))}
              onFeedback={setFeedback}
            />
          </div>
        )}
      </div>
    </section>
  );
}

// Configuración de cobranzas: qué medios de pago admite el club para cobrar
// comprobantes internos. Sin ninguno tildado, la emisión de comprobantes
// internos queda deshabilitada en toda la app (tilde del socio, Cargar
// Servicio, Ventas y Cobranzas).
function ConfiguracionCobranzasSection({ initial }: { initial: string[] }) {
  const router = useRouter();
  const [medios, setMedios] = useState<string[]>(initial);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const toggleMedio = (value: string) => {
    setMedios((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
    setFeedback(null);
  };

  const onGuardar = () => {
    startTransition(async () => {
      const res = await saveMediosCobroInternosAction(medios);
      if (res.error) {
        setFeedback({ type: 'error', msg: res.error });
        toast.error(res.error);
      } else {
        setFeedback({ type: 'success', msg: 'Gestión de cobranza guardada.' });
        toast.success('Gestión de cobranza guardada.');
        router.refresh();
      }
    });
  };

  const todosSeleccionados = medios.length === MEDIOS_PAGO.length;

  const toggleTodos = () => {
    setMedios(todosSeleccionados ? [] : MEDIOS_PAGO.map((m) => m.value));
    setFeedback(null);
  };

  return (
    <div>
      {/* Título pedido por el cliente 2026-08-03 (ex "Configuración de cobranzas"). */}
      <div className="mb-1 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
          Gestión de cobranza (comprobantes internos)
        </h3>
        <button
          type="button"
          onClick={toggleTodos}
          className="text-primary shrink-0 text-sm font-semibold hover:underline"
        >
          {todosSeleccionados ? 'Quitar todos' : 'Seleccionar todos'}
        </button>
      </div>
      <p className="text-ink-muted/85 mb-4 text-sm">
        Medios de pago que el club admite para cobrar comprobantes internos. Al no ser comprobantes
        legales, lo ideal es admitir solo Efectivo.
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
        {MEDIOS_PAGO.map((m) => (
          <label
            key={m.value}
            className="border-line-soft text-ink hover:bg-teal-wash flex cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm"
          >
            <input
              type="checkbox"
              className="accent-primary h-4 w-4"
              checked={medios.includes(m.value)}
              onChange={() => toggleMedio(m.value)}
            />
            {m.label}
          </label>
        ))}
      </div>

      {medios.length === 0 && (
        <div className="border-warning/20 bg-warning-bg text-warning mt-3 rounded-[14px] border px-4 py-3 text-sm">
          Sin ningún medio seleccionado, los comprobantes internos quedan deshabilitados: no se va a
          poder marcar el tilde en Datos Impositivos del socio, cargar servicios con facturación
          Interno, emitir comprobantes internos desde Ventas ni cobrarlos desde Cobranzas.
        </div>
      )}

      {feedback && (
        <p className={`mt-3 text-sm ${feedback.type === 'error' ? 'text-danger' : 'text-success'}`}>
          {feedback.msg}
        </p>
      )}

      <div className="pt-4">
        <button
          type="button"
          onClick={onGuardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </div>
  );
}

/**
 * Hasta cuándo el club puede anular un recibo de cobranza.
 *
 * Mismo criterio visual que "Gestión de cobranza" (pedido del cliente): título,
 * bajada explicando para qué sirve, las opciones y un botón propio de guardado.
 * Es una elección excluyente, así que van radios y no casillas.
 *
 * Las clases de las opciones son LAS MISMAS que las de Gestión de cobranza, a
 * propósito. La primera versión pintaba la opción elegida (borde + fondo celeste
 * + texto teal) y el cliente lo marcó: en ningún otro lado del sistema se rellena
 * la opción seleccionada — el marcador es el radio, y la fila queda neutra (ver
 * también tarifario-client, mismo patrón). Reporte del cliente 2026-09-03.
 *
 * El botón NO se deshabilita cuando el valor no cambió: se veía apagado al entrar
 * y el cliente lo leyó como deshabilitado. Igual que los demás guardar del
 * sistema, solo se apaga mientras guarda.
 */
function PeriodoAnulacionSection({ initial }: { initial: PeriodoAnulacion }) {
  const router = useRouter();
  const [valor, setValor] = useState<PeriodoAnulacion>(initial);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const res = await savePeriodoAnulacionReciboAction(valor);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Período de anulación guardado.');
      router.refresh();
    });
  }

  return (
    <div>
      <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--ink)' }}>
        Período de anulación de recibo
      </h3>
      <p className="text-ink-muted/85 mb-4 text-sm">
        Hasta cuándo se puede anular un recibo de cobranza, para que no se toquen períodos ya
        cerrados. La semana va de lunes a domingo. &quot;Mes anterior&quot; admite el mes en curso y
        el anterior: en agosto se puede anular julio, pero no junio. Los recibos que queden fuera
        siguen visibles en Cobranzas, solo no se pueden anular.
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {PERIODO_ANULACION_OPCIONES.map((o) => (
          <label
            key={o.value}
            className="border-line-soft text-ink hover:bg-teal-wash flex cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm"
          >
            <input
              type="radio"
              name="periodo-anulacion"
              className="accent-primary h-4 w-4"
              checked={valor === o.value}
              onChange={() => setValor(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </div>
  );
}

// Hasta qué fecha hacia atrás se puede cargar un movimiento manual de
// Tesorería (mig 0161). Misma estructura que el período de anulación.
function PeriodoCargaTesoreriaSection({ initial }: { initial: PeriodoCarga }) {
  const router = useRouter();
  const [valor, setValor] = useState<PeriodoCarga>(initial);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const res = await savePeriodoCargaTesoreriaAction(valor);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Período de carga de Tesorería guardado.');
      router.refresh();
    });
  }

  return (
    <div>
      <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--ink)' }}>
        Período de carga de movimientos de Tesorería
      </h3>
      <p className="text-ink-muted/85 mb-4 text-sm">
        Hasta qué fecha hacia atrás se puede cargar un movimiento manual en Tesorería, para que no
        se toquen cajas ya cerradas. Nunca se puede cargar con fecha posterior a hoy. &quot;Mes
        anterior&quot; admite el mes en curso y el anterior: en agosto se puede cargar julio, pero
        no junio.
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-5">
        {PERIODO_CARGA_OPCIONES.map((o) => (
          <label
            key={o.value}
            className="border-line-soft text-ink hover:bg-teal-wash flex cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm"
          >
            <input
              type="radio"
              name="periodo-carga-tesoreria"
              className="accent-primary h-4 w-4"
              checked={valor === o.value}
              onChange={() => setValor(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </div>
  );
}

// Hasta cuándo se puede anular o modificar un movimiento manual de Tesorería
// (mig 0163). Mismas opciones y estructura que el período de anulación.
function PeriodoEdicionTesoreriaSection({ initial }: { initial: PeriodoEdicion }) {
  const router = useRouter();
  const [valor, setValor] = useState<PeriodoEdicion>(initial);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const res = await savePeriodoEdicionTesoreriaAction(valor);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Período de modificación de Tesorería guardado.');
      router.refresh();
    });
  }

  return (
    <div>
      <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--ink)' }}>
        Período de anulación y modificación de movimientos de Tesorería
      </h3>
      <p className="text-ink-muted/85 mb-4 text-sm">
        Hasta cuándo se puede anular o modificar un movimiento manual ya cargado en el Registro de
        Movimientos, contado desde la fecha del movimiento. Misma lógica que el período de anulación
        de recibos: la semana va de lunes a domingo y &quot;Mes anterior&quot; admite el mes en
        curso y el anterior. Los movimientos que queden fuera siguen visibles, solo no se tocan.
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {PERIODO_EDICION_OPCIONES.map((o) => (
          <label
            key={o.value}
            className="border-line-soft text-ink hover:bg-teal-wash flex cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 py-2.5 text-sm"
          >
            <input
              type="radio"
              name="periodo-edicion-tesoreria"
              className="accent-primary h-4 w-4"
              checked={valor === o.value}
              onChange={() => setValor(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={guardar}
          disabled={pending}
          className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </div>
  );
}

// Lista de centros emisores (puntos de venta ARCA) + alta de adicionales.
// El principal es el que usan la auto-emisión mensual y todo flujo que no
// elige centro emisor a mano; el resto queda disponible en el dropdown de
// "Nuevo comprobante" en Ventas.
function CentrosEmisoresSection({ centros }: { centros: CentroEmisor[] }) {
  const router = useRouter();
  const [showAlta, setShowAlta] = useState(false);
  const [nombre, setNombre] = useState('');
  const [numero, setNumero] = useState<number | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [pending, startTransition] = useTransition();

  function handleAgregar() {
    if (!nombre.trim()) {
      toast.error('Poné un nombre al centro emisor (ej. "Sucursal río").');
      return;
    }
    if (!numero || numero <= 0) {
      toast.error('Ingresá un número de centro emisor válido.');
      return;
    }
    startTransition(async () => {
      const res = await agregarCentroEmisorAction({ nombre, puntoDeVenta: numero });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Centro emisor sincronizado con TusFacturas.');
      setShowAlta(false);
      setNombre('');
      setNumero(null);
      router.refresh();
    });
  }

  function handlePrincipal(id: string) {
    startTransition(async () => {
      const res = await marcarCentroEmisorPrincipalAction(id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Centro emisor principal actualizado.');
      router.refresh();
    });
  }

  function handleRenombrar(id: string) {
    startTransition(async () => {
      const res = await renombrarCentroEmisorAction(id, editNombre);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success('Nombre actualizado.');
      setEditandoId(null);
      router.refresh();
    });
  }

  function handleBaja(id: string, darDeBaja: boolean) {
    startTransition(async () => {
      const res = await toggleBajaCentroEmisorAction(id, darDeBaja);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(darDeBaja ? 'Centro emisor dado de baja.' : 'Centro emisor reactivado.');
      router.refresh();
    });
  }

  return (
    <div className="border-line-soft mt-2 border-t pt-6">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
            Centros emisores
          </h3>
          <p className="text-ink-muted/85 text-xs">
            Si facturás desde más de un punto de venta de ARCA, agregalos acá. Al emitir un
            comprobante vas a poder elegir por cuál sale; la facturación mensual automática usa
            siempre el principal.
          </p>
        </div>
        {!showAlta && (
          <button
            type="button"
            onClick={() => setShowAlta(true)}
            className="border-line-strong hover:bg-teal-wash text-nav-ink flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Agregar centro emisor
          </button>
        )}
      </div>

      <div className="border-line-soft overflow-hidden rounded-[14px] border">
        {centros.map((c, i) => (
          <div
            key={c.id}
            className={`flex flex-wrap items-center gap-3 px-4 py-3 ${i > 0 ? 'border-line-faint border-t' : ''}`}
          >
            {editandoId === c.id ? (
              <input
                className="border-line-soft h-9 flex-1 rounded-[12px] border px-3 text-sm"
                value={editNombre}
                autoFocus
                onChange={(e) => setEditNombre(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenombrar(c.id);
                  if (e.key === 'Escape') setEditandoId(null);
                }}
              />
            ) : (
              <p className="flex-1 truncate text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {c.nombre}
              </p>
            )}
            <span className="text-ink-muted/85 text-xs">N.º {c.puntoDeVenta}</span>
            {!c.activo && (
              <span
                className="bg-foam text-ink-muted rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
                title={
                  c.bajaAt
                    ? `Dado de baja el ${formatArgentinaDateTime(c.bajaAt)}`
                    : 'La fecha de esta baja no quedó registrada (es anterior a que se empezara a guardar)'
                }
              >
                {/* La fecha va en la pastilla y no solo en el tooltip: el
                    cliente pidió que quede "visible". Las bajas viejas no
                    tienen fecha guardada y no se inventa una. */}
                De baja
                {c.bajaAt ? ` · ${formatArgentinaDate(c.bajaAt)}` : ' · sin fecha'}
              </span>
            )}
            {c.esPrincipal ? (
              <span className="bg-success-bg text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
                Principal
              </span>
            ) : (
              // Un centro de baja no puede pasar a principal: primero se reactiva.
              c.activo && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handlePrincipal(c.id)}
                  className="text-xs font-medium underline underline-offset-2 disabled:opacity-50"
                  style={{ color: 'var(--primary)' }}
                >
                  Hacer principal
                </button>
              )
            )}
            {editandoId === c.id ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => handleRenombrar(c.id)}
                className="text-xs font-medium underline underline-offset-2 disabled:opacity-50"
                style={{ color: 'var(--primary)' }}
              >
                Guardar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditandoId(c.id);
                  setEditNombre(c.nombre);
                }}
                className="hover:bg-foam text-ink-muted/60 rounded-full p-1"
                title="Renombrar"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            )}
            {/* El principal no se da de baja: lo usa la facturación automática.
                Se avisa con el título en vez de esconder el botón, para que se
                entienda por qué no está disponible. */}
            <button
              type="button"
              disabled={pending || (c.activo && c.esPrincipal)}
              onClick={() => handleBaja(c.id, c.activo)}
              title={
                c.activo && c.esPrincipal
                  ? 'El centro emisor principal no se puede dar de baja. Designá otro como principal primero.'
                  : c.activo
                    ? 'Dar de baja'
                    : 'Reactivar'
              }
              className="text-xs font-medium underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ color: c.activo ? 'var(--danger)' : 'var(--primary)' }}
            >
              {c.activo ? 'Dar de baja' : 'Reactivar'}
            </button>
          </div>
        ))}
      </div>

      {showAlta && (
        <div className="border-line-soft bg-foam mt-3 space-y-3 rounded-[14px] border p-4">
          <div className="border-warning/20 bg-warning-bg text-warning rounded-[14px] border px-4 py-3 text-xs">
            El punto de venta tiene que estar dado de alta previamente en ARCA (Servicios →
            Administrador de Relaciones → POS de Facturación Electrónica). Si no existe en ARCA, las
            facturas emitidas por este centro van a ser rechazadas.
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Nombre" required>
              <input
                className={inputCls}
                placeholder={'Ej. "Sucursal río"'}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </Field>
            <Field label="Número de punto de venta" required>
              <input
                className={inputCls}
                type="number"
                min={1}
                placeholder="2"
                value={numero ?? ''}
                onChange={(e) => setNumero(e.target.value ? Number(e.target.value) : null)}
              />
            </Field>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAgregar}
              disabled={pending}
              className="bg-primary hover:bg-primary-hover rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? 'Sincronizando…' : 'Agregar'}
            </button>
            <button
              type="button"
              onClick={() => setShowAlta(false)}
              disabled={pending}
              className="border-line-strong hover:bg-teal-wash text-nav-ink rounded-full border px-4 py-2.5 text-sm font-medium"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CertificadoAfipSection({
  ok,
  onChangeOk,
  onFeedback,
}: {
  ok: boolean;
  onChangeOk: (ok: boolean) => void;
  onFeedback: (f: { type: 'error' | 'success'; msg: string } | null) => void;
}) {
  const [pendingSolicitar, startSolicitar] = useTransition();
  const [pendingConfirmar, startConfirmar] = useTransition();

  function handleSolicitar() {
    if (
      !window.confirm(
        '¿Solicitar el certificado de enlace con ARCA? TusFacturas va a enviar las instrucciones al mail del administrador de la cuenta.',
      )
    ) {
      return;
    }
    onFeedback(null);
    startSolicitar(async () => {
      const res = await solicitarCertificadoAfipAction();
      if (res.error) {
        onFeedback({ type: 'error', msg: res.error });
        return;
      }
      onFeedback({
        type: 'success',
        msg: 'Solicitud enviada. Revisá el mail del administrador para las instrucciones.',
      });
    });
  }

  function handleConfirmar(nextOk: boolean) {
    onFeedback(null);
    startConfirmar(async () => {
      const res = await confirmarCertificadoAfipAction(nextOk);
      if (res.error) {
        onFeedback({ type: 'error', msg: res.error });
        return;
      }
      onChangeOk(nextOk);
      onFeedback({
        type: 'success',
        msg: nextOk
          ? 'Certificado marcado como instalado. Ya podés emitir facturas.'
          : 'Certificado marcado como pendiente. La emisión de facturas queda bloqueada.',
      });
    });
  }

  return (
    <>
      {ok ? (
        <div className="border-teal-tint bg-success-bg text-primary mb-3 flex items-center gap-2 rounded-[14px] border px-4 py-3 text-sm">
          <span className="font-semibold">✓ Certificado instalado.</span>
          <span>La emisión de facturas está habilitada.</span>
        </div>
      ) : (
        <div className="border-warning/20 bg-warning-bg text-warning mb-3 rounded-[14px] border px-4 py-3 text-sm">
          <strong>Pendiente:</strong> hasta que el certificado esté instalado, la emisión de
          facturas (manual y automática) queda bloqueada.
        </div>
      )}

      <p className="text-ink-muted/85 mb-3 text-xs">
        Pedile a TusFacturas que genere el certificado de enlace y, una vez que sigas las
        instrucciones del mail e instales el certificado en TusFacturas/ARCA, confirmá la
        instalación con el botón de la derecha.
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSolicitar}
          disabled={pendingSolicitar}
          className="border-primary text-primary hover:bg-primary rounded-full border bg-white px-5 py-3 text-sm font-semibold transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendingSolicitar ? 'Solicitando…' : 'Solicitar certificado ARCA'}
        </button>

        {ok ? (
          <button
            type="button"
            onClick={() => handleConfirmar(false)}
            disabled={pendingConfirmar}
            className="rounded-full border border-red-200 bg-white px-5 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendingConfirmar ? 'Guardando…' : 'Marcar como pendiente'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleConfirmar(true)}
            disabled={pendingConfirmar}
            className="bg-primary hover:bg-primary-hover rounded-full px-5 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendingConfirmar ? 'Guardando…' : 'Confirmar instalación'}
          </button>
        )}
      </div>
    </>
  );
}

function TabPlaceholder({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <h2 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>
        {title}
      </h2>
      <p className="text-ink-muted/85 mt-2 text-sm">Próximamente</p>
    </div>
  );
}

function PaywayTab({ initial }: { initial: PaywayData }) {
  const yaConfigurado = !!initial.publicKey;
  const [data, setData] = useState<PaywayData>(initial);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [pendingDelete, startDelete] = useTransition();
  const [showPrivate, setShowPrivate] = useState(false);

  const onField = (key: keyof PaywayData, value: string) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  };

  const onSubmit = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await savePaywayCredsAction(data);
      if (res.error) {
        setFeedback({ type: 'error', msg: res.error });
        toast.error(res.error);
      } else {
        setFeedback({ type: 'success', msg: 'Credenciales Payway guardadas.' });
        toast.success('Credenciales Payway guardadas.');
      }
    });
  };

  const onDelete = () => {
    if (!window.confirm('¿Desconectar Payway? Se eliminarán las claves guardadas.')) return;
    startDelete(async () => {
      const res = await deletePaywayCredsAction();
      if (res.error) {
        toast.error(res.error);
      } else {
        setData({ publicKey: '', privateKey: '' });
        setFeedback(null);
        toast.success('Payway desconectado.');
      }
    });
  };

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-8">
      <h2 className="mb-1 text-base font-bold" style={{ color: 'var(--ink)' }}>
        Payway — débito automático
      </h2>
      <p className="text-ink-muted/85 mb-6 text-sm">
        Ingresá las claves de tu cuenta Payway para habilitar el cobro automático mensual con
        tarjeta a los socios que lo activen.
      </p>

      {yaConfigurado && (
        <div className="border-teal-tint bg-success-bg text-primary mb-6 rounded-[14px] border px-4 py-3 text-sm">
          Payway está conectado. Podés actualizar las claves o desconectarlo.
        </div>
      )}

      {!yaConfigurado && (
        <div className="border-warning/20 bg-warning-bg text-warning mb-6 rounded-[14px] border px-4 py-3 text-sm">
          <strong>Antes de continuar:</strong> necesitás una cuenta activa en{' '}
          <span className="font-medium">Payway (ventasonline.payway.com.ar)</span>. Las claves las
          encontrás en el panel de tu cuenta bajo Integración → Credenciales.
        </div>
      )}

      <div className="space-y-4">
        <Field label="Public Key" required>
          <input
            className={inputCls}
            type="text"
            placeholder="e.g. 1234567890abcdef..."
            value={data.publicKey}
            onChange={(e) => onField('publicKey', e.target.value)}
          />
        </Field>

        <Field label="Private Key" required>
          <div className="relative">
            <input
              className={inputCls}
              type={showPrivate ? 'text' : 'password'}
              placeholder="Tu private key de Payway"
              value={data.privateKey}
              onChange={(e) => onField('privateKey', e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPrivate((v) => !v)}
              className="text-ink-muted/60 hover:text-ink-muted absolute top-1/2 right-3 -translate-y-1/2 text-xs"
            >
              {showPrivate ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </Field>
      </div>

      {feedback && (
        <p className={`mt-4 text-sm ${feedback.type === 'error' ? 'text-danger' : 'text-primary'}`}>
          {feedback.msg}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onSubmit}
          disabled={pending}
          className="bg-primary hover:bg-primary/90 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? 'Guardando…' : yaConfigurado ? 'Actualizar claves' : 'Conectar Payway'}
        </button>

        {yaConfigurado && (
          <button
            type="button"
            onClick={onDelete}
            disabled={pendingDelete}
            className="rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendingDelete ? 'Desconectando…' : 'Desconectar'}
          </button>
        )}
      </div>
    </section>
  );
}
