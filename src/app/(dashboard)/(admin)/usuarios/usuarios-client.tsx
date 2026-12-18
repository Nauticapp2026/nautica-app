'use client';

import { useState, useTransition, useMemo, useEffect, useRef, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Eye,
  FileText,
  Mail,
  MessageCircle,
  Paperclip,
  Plus,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { createSocioAction, uploadSocioDocumentoAction } from '@/app/actions/socios';
import { normalizarBusqueda } from '@/lib/buscador';
import { formatArgentinaDate } from '@/lib/dates';
import type { SocioTabId } from '@/lib/tab-url';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { ImportSociosModal } from './import-socios-modal';
import { ImportEmbarcacionesModal } from './import-embarcaciones-modal';
import { ASTILLEROS } from './astilleros';

// ─── Types ───────────────────────────────────────────────────────────────────

export type FiltroSocios =
  | 'morosos'
  | 'docs-incompletas'
  | 'facturas-vencidas'
  | 'seguros-por-vencer';

type InvitadoItem = {
  id: string;
  nombre: string;
  apellido: string | null;
  validoHasta: string | null;
};

type AccesoItem = {
  id: string;
  nombre: string | null;
  desde: string | null;
};

type Socio = {
  membresiaId: string;
  profileId: string;
  nombre: string | null;
  apellido: string | null;
  email: string;
  telefono: string | null;
  direccion: string | null;
  deuda: string | null;
  /** Aviso de vencimiento: puntito rojo (vencida) o amarillo (vence hoy). */
  avisoVencimiento?: 'vencida' | 'por_vencer' | null;
  /** Motivo cargado al pasarlo a Inactivo (mig 0156); se muestra al pasar el mouse por el badge. */
  motivoInactivo?: string | null;
  /** Crédito disponible para aplicar (pool FIFO). Mismo número que la ficha. */
  saldoAFavor?: string | null;
  estadoSocio: 'activo' | 'moroso' | null;
  membershipStatus: 'active' | 'inactivo';
  numeroSocio: number | null;
  embarcacion: string | null;
  ubicacion: string | null;
  docsCompletos: boolean;
  /** Días hasta el vencimiento del seguro (negativo = vencido). null = no aplica. */
  seguroVenceEnDias?: number | null;
  datosIncompletos: boolean;
  fechaIngreso: string | null;
  invitados: InvitadoItem[];
  accesosExternos: AccesoItem[];
};

const FILTRO_LABEL: Record<FiltroSocios, string> = {
  morosos: 'Socios con deuda 2+ meses',
  'docs-incompletas': 'Socios con documentación incompleta',
  'facturas-vencidas': 'Socios con facturas vencidas',
  'seguros-por-vencer': 'Socios con el seguro por vencer',
};

function buildWhatsappUrl(telefono: string | null): string | null {
  if (!telefono) return null;
  const digits = telefono.replace(/\D/g, '');
  if (!digits) return null;
  // wa.me requiere número con código de país y sin '+'. Si no empieza con
  // 54 (Argentina), asumimos número local y prepend.
  const normalized = digits.startsWith('54') ? digits : `54${digits}`;
  return `https://wa.me/${normalized}`;
}

const SORT_KEYS = ['numero', 'socio', 'embarcacion', 'ubicacion', 'deuda'] as const;
type SortKey = (typeof SORT_KEYS)[number];
type SortDir = 'asc' | 'desc';

// Preferencia de orden de la tabla de Socios, recordada por navegador.
const ORDEN_STORAGE_KEY = 'socios-orden-v1';

// ─── Constants ───────────────────────────────────────────────────────────────

const TIPO_DOC_OPTS = [
  { value: 'dni', label: 'DNI' },
  { value: 'cuit', label: 'CUIT' },
  { value: 'cuil', label: 'CUIL' },
  { value: 'pasaporte', label: 'Pasaporte' },
  { value: 'cdi', label: 'CDI' },
];

const CONDICION_IVA_OPTS = [
  { value: 'responsable_inscripto', label: 'IVA Responsable Inscripto' },
  { value: 'exento', label: 'IVA Sujeto Exento' },
  { value: 'monotributo', label: 'Responsable Monotributo' },
  { value: 'consumidor_final', label: 'Consumidor Final' },
  { value: 'proveedor_exterior', label: 'Proveedor del Exterior' },
  { value: 'cliente_exterior', label: 'Cliente del Exterior' },
  { value: 'iva_no_alcanzado', label: 'IVA No Alcanzado' },
];

const CONDICION_IIBB_OPTS = [
  { value: 'convenio_multilateral', label: 'Convenio Multilateral' },
  { value: 'local', label: 'Local' },
  { value: 'exento', label: 'Exento' },
  { value: 'no_gravado', label: 'No Gravado' },
  { value: 'no_corresponde', label: 'No Corresponde' },
];

const inputCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

// Inputs de filtro por columna (Nº socio / Nombre / Embarcación), en la barra
// superior al lado del buscador.
const colFilterCls =
  'h-10 w-full rounded-[12px] border border-line-strong bg-white px-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

const EMPTY_FORM = {
  nombre: '',
  apellido: '',
  email: '',
  telefono: '',
  direccion: '',
  direccionNumero: '',
  ciudad: '',
  provincia: '',
  codigoPostal: '',
  contactoEmergencia: '',
  tipoDocumento: '',
  numeroDocumento: '',
  razonSocial: '',
  cuit: '',
  direccionFiscal: '',
  direccionFiscalNumero: '',
  ciudadFiscal: '',
  provinciaFiscal: '',
  condicionIva: '',
  condicionIvaPersonal: '',
  condicionIibb: '',
  emailFacturacion: '',
  embarcacionNombre: '',
  matricula: '',
  astillero: '',
  modelo: '',
  esloraM: '',
};

// ─── Field helper ────────────────────────────────────────────────────────────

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
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>
        {label}
        {required && '*'}
      </label>
      {children}
    </div>
  );
}

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="border-line-faint flex items-center justify-between border-b pb-2">
      <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
        {title}
      </p>
      {action}
    </div>
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

type TipoDocAdjunto = 'carnet_nautico' | 'matricula' | 'seguro';

const TIPO_DOC_ADJUNTO_OPTS: { value: TipoDocAdjunto; label: string }[] = [
  { value: 'carnet_nautico', label: 'Certificado Náutico' },
  { value: 'matricula', label: 'Matrícula' },
  { value: 'seguro', label: 'Seguro' },
];

type AdjuntoInput = { file: File; tipo: TipoDocAdjunto };

function CrearSocioModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  // true = facturar con datos personales (Generales); false = con Datos Impositivos.
  // Default false: por defecto se factura con los Datos Impositivos.
  const [facturaFiscal, setFacturaFiscal] = useState(false);
  // Tilde "Comprobante interno": default del toggle Interno/Fiscal al
  // cargarle servicios a este socio. Default false = Fiscal (ARCA).
  const [comprobanteInterno, setComprobanteInterno] = useState(false);
  const [esloraUnidad, setEsloraUnidad] = useState<'m' | 'ft'>('m');
  const [astilleroSel, setAstilleroSel] = useState('');
  const [adjuntos, setAdjuntos] = useState<AdjuntoInput[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isValid = Boolean(
    form.nombre.trim() &&
    form.apellido.trim() &&
    form.email.trim() &&
    form.telefono.trim() &&
    form.direccion.trim() &&
    form.tipoDocumento &&
    form.numeroDocumento.trim(),
  );

  const set =
    (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  function handleClose() {
    setForm(EMPTY_FORM);
    setFacturaFiscal(false);
    setEsloraUnidad('m');
    setAstilleroSel('');
    setAdjuntos([]);
    setUploadProgress(null);
    setError(null);
    onClose();
  }

  function switchEsloraUnidad(nueva: 'm' | 'ft') {
    if (nueva === esloraUnidad) return;
    setForm((f) => {
      const n = parseFloat(f.esloraM);
      if (!f.esloraM || isNaN(n)) return f;
      const converted = nueva === 'ft' ? n * 3.28084 : n * 0.3048;
      return { ...f, esloraM: converted.toFixed(2) };
    });
    setEsloraUnidad(nueva);
  }

  function addFiles(files: FileList | null) {
    if (!files) return;
    const next: AdjuntoInput[] = [];
    for (const f of Array.from(files)) {
      next.push({ file: f, tipo: 'carnet_nautico' });
    }
    setAdjuntos((prev) => [...prev, ...next]);
  }

  function updateAdjunto(idx: number, patch: Partial<AdjuntoInput>) {
    setAdjuntos((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  }

  function removeAdjunto(idx: number) {
    setAdjuntos((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit() {
    if (!form.nombre || !form.apellido || !form.email || !form.telefono || !form.direccion) {
      setError('Completá los campos obligatorios (*)');
      return;
    }
    setError(null);
    startTransition(async () => {
      const esloraFinal =
        esloraUnidad === 'ft' && form.esloraM
          ? (parseFloat(form.esloraM) * 0.3048).toFixed(2)
          : form.esloraM;
      const res = await createSocioAction({
        ...form,
        esloraM: esloraFinal,
        facturaFiscal,
        comprobanteInterno,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      const socioId = res.socioId!;

      // Subir adjuntos (si hay). Si alguno falla, mostramos error pero el
      // socio ya quedó creado — el admin puede reintentar.
      for (let i = 0; i < adjuntos.length; i++) {
        const a = adjuntos[i];
        setUploadProgress(`Subiendo ${i + 1}/${adjuntos.length}: ${a.file.name}`);
        const fd = new FormData();
        fd.append('socioId', socioId);
        fd.append('tipo', a.tipo);
        fd.append('file', a.file);
        const up = await uploadSocioDocumentoAction(fd);
        if (up.error) {
          setError(`Socio creado, pero falló "${a.file.name}": ${up.error}`);
          setUploadProgress(null);
          router.refresh();
          return;
        }
      }

      setUploadProgress(null);
      handleClose();
      router.refresh();
    });
  }

  if (!open) return null;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">Alta de Socio</h2>
            <p className="text-ink-muted mt-0.5 text-sm">Completá los datos del nuevo socio</p>
          </div>
          <button
            onClick={handleClose}
            className="hover:bg-foam text-ink-muted/60 hover:text-ink-muted rounded-full p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-line-soft border-t" />

        {/* Error banner — visible siempre arriba */}
        {error && (
          <div className="border-danger/25 bg-danger-bg mx-6 mt-4 rounded-[14px] border p-3">
            <p className="text-danger text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Scrollable body */}
        <div className="max-h-[65vh] overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Datos Personales */}
            <div className="space-y-4">
              <SectionHeader title="Datos Personales" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Nombre" required>
                  <input
                    className={inputCls}
                    placeholder="Nombre"
                    value={form.nombre}
                    onChange={set('nombre')}
                  />
                </Field>
                <Field label="Apellido" required>
                  <input
                    className={inputCls}
                    placeholder="Apellido"
                    value={form.apellido}
                    onChange={set('apellido')}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Tipo Documento" required>
                  <select
                    className={inputCls}
                    value={form.tipoDocumento}
                    onChange={set('tipoDocumento')}
                  >
                    <option value="">Seleccione...</option>
                    {TIPO_DOC_OPTS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Número Documento" required>
                  <input
                    className={inputCls}
                    placeholder="32434..."
                    value={form.numeroDocumento}
                    onChange={set('numeroDocumento')}
                  />
                </Field>
              </div>
              <Field label="Condición frente al IVA">
                <select
                  className={inputCls}
                  value={form.condicionIvaPersonal}
                  onChange={set('condicionIvaPersonal')}
                >
                  <option value="">Seleccione...</option>
                  {CONDICION_IVA_OPTS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
                <Field label="Calle" required>
                  <input
                    className={inputCls}
                    placeholder="Av. Libertador"
                    value={form.direccion}
                    onChange={set('direccion')}
                  />
                </Field>
                <Field label="Número">
                  <input
                    className={inputCls}
                    placeholder="1234"
                    value={form.direccionNumero}
                    onChange={set('direccionNumero')}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Ciudad">
                  <input
                    className={inputCls}
                    placeholder="Buenos Aires"
                    value={form.ciudad}
                    onChange={set('ciudad')}
                  />
                </Field>
                <Field label="Provincia">
                  <input
                    className={inputCls}
                    placeholder="CABA"
                    value={form.provincia}
                    onChange={set('provincia')}
                  />
                </Field>
                <Field label="C.P.">
                  <input
                    className={inputCls}
                    placeholder="1425"
                    value={form.codigoPostal}
                    onChange={set('codigoPostal')}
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
                    onChange={set('email')}
                  />
                </Field>
                <Field label="Teléfono" required>
                  <input
                    className={inputCls}
                    placeholder="+54 11..."
                    value={form.telefono}
                    onChange={set('telefono')}
                  />
                </Field>
              </div>
              <Field label="Contacto de emergencia">
                <input
                  className={inputCls}
                  placeholder="Nombre y teléfono"
                  value={form.contactoEmergencia}
                  onChange={set('contactoEmergencia')}
                />
              </Field>
            </div>

            {/* Datos Impositivos */}
            <div className="space-y-4">
              <SectionHeader
                title="Datos Impositivos"
                action={
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={facturaFiscal}
                      onChange={(e) => setFacturaFiscal(e.target.checked)}
                      className="accent-primary h-3.5 w-3.5 cursor-pointer"
                    />
                    <span className="text-ink-muted/85 text-xs">
                      Usar datos personales para facturación
                    </span>
                  </label>
                }
              />
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={comprobanteInterno}
                  onChange={(e) => setComprobanteInterno(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 cursor-pointer"
                />
                <span className="text-ink-muted/85 text-xs">
                  Comprobante interno — los servicios que se le carguen arrancan como Interno (no
                  van por ARCA)
                </span>
              </label>
              {facturaFiscal ? (
                <p className="text-ink-muted/85 text-xs">
                  Se facturará con los datos personales (Generales). Completá la condición frente al
                  IVA en la sección Datos Personales.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Nombre o Razón Social">
                      <input
                        className={inputCls}
                        placeholder="Nombre o Razón Social"
                        value={form.razonSocial}
                        onChange={set('razonSocial')}
                      />
                    </Field>
                    <Field label="CUIT">
                      <input
                        className={inputCls}
                        placeholder="20-12345678-9"
                        value={form.cuit}
                        onChange={set('cuit')}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
                    <Field label="Domicilio fiscal">
                      <input
                        className={inputCls}
                        placeholder="Av. Corrientes"
                        value={form.direccionFiscal}
                        onChange={set('direccionFiscal')}
                      />
                    </Field>
                    <Field label="Número">
                      <input
                        className={inputCls}
                        placeholder="1234"
                        value={form.direccionFiscalNumero}
                        onChange={set('direccionFiscalNumero')}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Ciudad fiscal">
                      <input
                        className={inputCls}
                        placeholder="CABA"
                        value={form.ciudadFiscal}
                        onChange={set('ciudadFiscal')}
                      />
                    </Field>
                    <Field label="Provincia">
                      <input
                        className={inputCls}
                        placeholder="Buenos Aires"
                        value={form.provinciaFiscal}
                        onChange={set('provinciaFiscal')}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Condición frente IVA">
                      <select
                        className={inputCls}
                        value={form.condicionIva}
                        onChange={set('condicionIva')}
                      >
                        <option value="">Seleccione...</option>
                        {CONDICION_IVA_OPTS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Ingresos Brutos">
                      <select
                        className={inputCls}
                        value={form.condicionIibb}
                        onChange={set('condicionIibb')}
                      >
                        <option value="">Seleccione...</option>
                        {CONDICION_IIBB_OPTS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Email de facturación">
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="A dónde se envía el comprobante (opcional)"
                      value={form.emailFacturacion}
                      onChange={set('emailFacturacion')}
                    />
                  </Field>
                </div>
              )}
            </div>

            {/* Datos de Embarcación */}
            <div className="space-y-4">
              <SectionHeader title="Datos de Embarcación" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Nombre de embarcación">
                  <input
                    className={inputCls}
                    placeholder="Sirena"
                    value={form.embarcacionNombre}
                    onChange={set('embarcacionNombre')}
                  />
                </Field>
                <Field label="Matrícula">
                  <input
                    className={inputCls}
                    placeholder="BA-1234"
                    value={form.matricula}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, matricula: e.target.value.toUpperCase() }))
                    }
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Astillero">
                    <select
                      className={inputCls}
                      value={astilleroSel}
                      onChange={(e) => {
                        setAstilleroSel(e.target.value);
                        if (e.target.value !== 'Otro') {
                          setForm((f) => ({ ...f, astillero: e.target.value }));
                        } else {
                          setForm((f) => ({ ...f, astillero: '' }));
                        }
                      }}
                    >
                      <option value="">Seleccione...</option>
                      {ASTILLEROS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                      <option value="Otro">Otro</option>
                    </select>
                    {astilleroSel === 'Otro' && (
                      <input
                        className={`${inputCls} mt-2`}
                        placeholder="Nombre del astillero"
                        value={form.astillero}
                        onChange={set('astillero')}
                      />
                    )}
                  </Field>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Modelo">
                  <input
                    className={inputCls}
                    placeholder="Crucero 35'"
                    value={form.modelo}
                    onChange={set('modelo')}
                  />
                </Field>
                <Field label="Eslora">
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={esloraUnidad === 'm' ? 'ej: 9.50' : 'ej: 31.2'}
                      value={form.esloraM}
                      onChange={set('esloraM')}
                    />
                    <div className="border-line-strong flex shrink-0 overflow-hidden rounded-full border">
                      <button
                        type="button"
                        onClick={() => switchEsloraUnidad('m')}
                        className={`px-3 text-xs font-semibold transition ${
                          esloraUnidad === 'm'
                            ? 'bg-primary text-white'
                            : 'text-nav-ink hover:bg-teal-wash bg-white'
                        }`}
                      >
                        m
                      </button>
                      <button
                        type="button"
                        onClick={() => switchEsloraUnidad('ft')}
                        className={`px-3 text-xs font-semibold transition ${
                          esloraUnidad === 'ft'
                            ? 'bg-primary text-white'
                            : 'text-nav-ink hover:bg-teal-wash bg-white'
                        }`}
                      >
                        ft
                      </button>
                    </div>
                  </div>
                </Field>
              </div>
            </div>

            {/* Adjuntos */}
            <div className="space-y-4">
              <SectionHeader title="Documentación del socio" />
              <p className="text-ink-muted/60 text-xs">
                Certificado náutico, matrícula, seguro u otros documentos.
              </p>

              <label className="border-line-strong hover:border-primary hover:text-primary text-ink-muted/85 flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4" />
                  <span>Seleccionar documentos</span>
                </div>
                <span className="text-ink-muted/60 text-xs">
                  PDF, Word, Excel, imágenes — varios archivos
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                  className="hidden"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              {adjuntos.length > 0 && (
                <div className="space-y-2">
                  {adjuntos.map((a, idx) => (
                    <div
                      key={idx}
                      className="border-line-soft bg-foam flex items-center gap-2 rounded-[12px] border px-3 py-2"
                    >
                      <FileText className="text-sea h-4 w-4 shrink-0" />
                      <span className="text-nav-ink min-w-0 flex-1 truncate text-xs">
                        {a.file.name}
                      </span>
                      <select
                        className="border-line-strong text-ink focus:border-primary h-8 rounded-[6px] border bg-white px-2 text-xs focus:outline-none"
                        value={a.tipo}
                        onChange={(e) =>
                          updateAdjunto(idx, { tipo: e.target.value as TipoDocAdjunto })
                        }
                      >
                        {TIPO_DOC_ADJUNTO_OPTS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeAdjunto(idx)}
                        title="Quitar"
                        className="text-ink-muted/60 hover:bg-danger-bg hover:text-danger rounded-[6px] p-1"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {uploadProgress && <p className="text-ink-muted text-sm">{uploadProgress}</p>}
          </div>
        </div>

        {/* Footer */}
        <div className="border-line-soft border-t p-6">
          <div className="flex gap-3">
            <button
              onClick={handleClose}
              className="border-line-strong text-nav-ink hover:bg-teal-wash flex-1 rounded-full border bg-white py-2.5 text-sm font-medium transition"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={isPending || !isValid}
              className="flex-1 rounded-full py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: 'var(--primary)' }}
            >
              {isPending ? 'Guardando...' : 'Guardar socio'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main client component ───────────────────────────────────────────────────

type Tab = 'socios' | 'invitados';

function SortableTh({
  label,
  sortKey,
  activeKey,
  dir,
  onClick,
  align = 'left',
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey | null;
  dir: SortDir;
  onClick: () => void;
  align?: 'left' | 'center' | 'right';
}) {
  const isActive = activeKey === sortKey;
  const alignCls =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  return (
    <th
      className={`px-4 py-3 ${
        align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1 ${alignCls} hover:text-primary text-xs font-semibold transition ${
          isActive ? 'text-primary' : 'text-primary/70'
        }`}
      >
        {label}
        {isActive ? (
          dir === 'asc' ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  );
}

export function UsuariosClient({
  socios,
  initialFiltro = null,
}: {
  socios: Socio[];
  initialFiltro?: FiltroSocios | null;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importEmbModalOpen, setImportEmbModalOpen] = useState(false);
  // Orden por defecto: Nº de socio ascendente. Antes arrancaba sin ordenar y
  // quedaba el orden que trae el server (alta más reciente primero), que no se
  // entendía desde la UI (pedido cliente 2026-08-18).
  const [sortKey, setSortKey] = useState<SortKey>('numero');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [filtro, setFiltro] = useState<FiltroSocios | null>(initialFiltro);
  // Filtros por columna (Nº socio / Nombre / Embarcación).
  const [colNumero, setColNumero] = useState('');
  const [colNombre, setColNombre] = useState('');
  const [colEmbarcacion, setColEmbarcacion] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /**
   * Abre la ficha del socio, opcionalmente en una solapa puntual.
   *
   * La solapa viaja en la query string porque así es como la ficha decide cuál
   * mostrar en el primer render (ver src/lib/tab-url.ts): el Server Component
   * lee `?tab=` y lo pasa como prop, así no hay parpadeo de "abre Generales y
   * después salta". Pasar un id inválido no rompe — la ficha cae en Generales.
   */
  function abrirFicha(profileId: string, tab?: SocioTabId) {
    router.push(tab ? `/usuarios/${profileId}?tab=${tab}` : `/usuarios/${profileId}`);
  }

  function clearFiltro() {
    setFiltro(null);
    router.replace('/usuarios');
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      // Default por columna: deuda arranca descendente (más deudor primero),
      // el resto ascendente alfabético.
      setSortDir(key === 'deuda' ? 'desc' : 'asc');
    }
  }

  // El orden elegido se recuerda entre visitas (pedido cliente 2026-08-18):
  // antes volvía al default en cada entrada. Va en localStorage — es una
  // preferencia de pantalla, por navegador, no un dato del club.
  const ordenHidratadoRef = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ORDEN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { key?: unknown; dir?: unknown };
        // Se valida contra los valores conocidos: una key vieja o inventada
        // dejaría la tabla ordenando por algo que ya no existe.
        if (SORT_KEYS.includes(parsed.key as SortKey)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setSortKey(parsed.key as SortKey);
        }
        if (parsed.dir === 'asc' || parsed.dir === 'desc') {
          setSortDir(parsed.dir);
        }
      }
    } catch {
      // storage deshabilitado o JSON corrupto: se sigue con el default.
    }
    ordenHidratadoRef.current = true;
  }, []);

  useEffect(() => {
    // No escribir antes de hidratar: pisaría la preferencia guardada con el
    // default en el primer render.
    if (!ordenHidratadoRef.current) return;
    try {
      window.localStorage.setItem(
        ORDEN_STORAGE_KEY,
        JSON.stringify({ key: sortKey, dir: sortDir }),
      );
    } catch {
      // quota / storage deshabilitado: el orden sigue funcionando en la sesión.
    }
  }, [sortKey, sortDir]);

  const filtered = useMemo(() => {
    let base = socios.slice();

    if (filtro === 'morosos') {
      base = base.filter((s) => s.estadoSocio === 'moroso');
    } else if (filtro === 'docs-incompletas') {
      base = base.filter((s) => !s.docsCompletos);
    } else if (filtro === 'facturas-vencidas') {
      // Solo las YA vencidas (puntito rojo), no las que vencen hoy: es el
      // mismo conjunto que cuenta la tarjeta del Dashboard.
      base = base.filter((s) => s.avisoVencimiento === 'vencida');
    } else if (filtro === 'seguros-por-vencer') {
      // Mismo conjunto que la línea del Dashboard: seguros que vencen dentro de
      // la ventana de aviso o que ya vencieron.
      base = base.filter((s) => s.seguroVenceEnDias != null);
    }

    // Tres filtros que se combinan entre sí: Nombre, Nº socio y Embarcación.
    // Antes había además un buscador general "por nombre o email" que se
    // pisaba con el filtro Nombre (pedido del cliente 2026-09-15: "está
    // repetido"). El de Nombre absorbió el email para no perder esa búsqueda.
    const fNom = normalizarBusqueda(colNombre.trim());
    if (fNom) {
      base = base.filter(
        (s) =>
          normalizarBusqueda(`${s.nombre ?? ''} ${s.apellido ?? ''}`).includes(fNom) ||
          normalizarBusqueda(s.email).includes(fNom),
      );
    }
    const fNum = colNumero.trim().toLowerCase();
    if (fNum) {
      base = base.filter((s) =>
        (s.numeroSocio != null ? String(s.numeroSocio) : '').includes(fNum),
      );
    }
    const fEmb = normalizarBusqueda(colEmbarcacion.trim());
    if (fEmb) {
      base = base.filter((s) => normalizarBusqueda(s.embarcacion ?? '').includes(fEmb));
    }

    const cmp = (a: Socio, b: Socio): number => {
      if (sortKey === 'numero') {
        const aNum = a.numeroSocio ?? Infinity;
        const bNum = b.numeroSocio ?? Infinity;
        return aNum - bNum;
      }
      if (sortKey === 'deuda') {
        // Mismo criterio que la columna: deuda en positivo, crédito disponible
        // en negativo. Así el orden coincide con lo que se ve.
        const valor = (s: Socio) => {
          const d = parseFloat(s.deuda ?? '0');
          return d > 0.005 ? d : -parseFloat(s.saldoAFavor ?? '0');
        };
        return valor(a) - valor(b);
      }
      const aStr =
        sortKey === 'socio'
          ? `${a.nombre ?? ''} ${a.apellido ?? ''}`.trim().toLowerCase() || a.email.toLowerCase()
          : sortKey === 'embarcacion'
            ? (a.embarcacion ?? '').toLowerCase()
            : (a.ubicacion ?? '').toLowerCase();
      const bStr =
        sortKey === 'socio'
          ? `${b.nombre ?? ''} ${b.apellido ?? ''}`.trim().toLowerCase() || b.email.toLowerCase()
          : sortKey === 'embarcacion'
            ? (b.embarcacion ?? '').toLowerCase()
            : (b.ubicacion ?? '').toLowerCase();
      // Filas con valor vacío siempre al final, sin importar la dirección.
      if (aStr === '' && bStr !== '') return 1;
      if (bStr === '' && aStr !== '') return -1;
      return aStr.localeCompare(bStr, 'es');
    };

    base.sort((a, b) => {
      const result = cmp(a, b);
      return sortDir === 'asc' ? result : -result;
    });
    return base;
  }, [socios, sortKey, sortDir, filtro, colNumero, colNombre, colEmbarcacion]);

  // Paginación (10 por página). Volver a la página 1 cuando cambia el conjunto
  // filtrado: ajuste de estado en render (la key previa), en vez de setState
  // dentro de useEffect.
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const filterKey = `${filtro ?? ''}|${sortKey ?? ''}|${sortDir}|${colNumero}|${colNombre}|${colEmbarcacion}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paginados = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <>
      <CrearSocioModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <ImportSociosModal open={importModalOpen} onClose={() => setImportModalOpen(false)} />
      <ImportEmbarcacionesModal
        open={importEmbModalOpen}
        onClose={() => setImportEmbModalOpen(false)}
      />

      <div className="p-4 md:p-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="page-title">Socios</h1>
          <p className="page-subtitle mt-1">Gestiona socios del club</p>
        </div>

        <div className="rounded-card shadow-marea bg-white">
          {/* Buscador + filtros por columna + botones */}
          <div className="border-line-faint flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-center">
            {/* Tres filtros, en este orden: Nombre / Nº socio / Embarcación.
                El buscador general que había antes ("nombre o email") se pisaba
                con el filtro Nombre; ahora Nombre es el buscador y también
                encuentra por email. */}
            <div className="relative w-full sm:w-56">
              <Search className="text-ink-muted/60 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
              <input
                value={colNombre}
                onChange={(e) => setColNombre(e.target.value)}
                placeholder="Nombre"
                aria-label="Filtrar por nombre o email"
                className="border-line-strong focus:border-primary focus:ring-primary h-10 w-full rounded-[12px] border bg-white pr-4 pl-10 text-sm focus:ring-1 focus:outline-none"
              />
            </div>
            <input
              value={colNumero}
              onChange={(e) => setColNumero(e.target.value)}
              placeholder="Nº socio"
              aria-label="Filtrar por número de socio"
              className={`${colFilterCls} sm:w-24`}
            />
            <input
              value={colEmbarcacion}
              onChange={(e) => setColEmbarcacion(e.target.value)}
              placeholder="Embarcación"
              aria-label="Filtrar por embarcación"
              className={`${colFilterCls} sm:w-40`}
            />
            <div className="flex flex-col gap-3 sm:ml-auto sm:flex-row">
              <button
                onClick={() => setImportModalOpen(true)}
                className="border-line-strong text-nav-ink hover:bg-teal-wash flex shrink-0 items-center justify-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium transition"
              >
                <Upload className="h-4 w-4" />
                Importar socios
              </button>
              <button
                onClick={() => setImportEmbModalOpen(true)}
                className="border-line-strong text-nav-ink hover:bg-teal-wash flex shrink-0 items-center justify-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium transition"
              >
                <Upload className="h-4 w-4" />
                Importar embarcaciones
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ background: 'var(--primary)' }}
              >
                <Plus className="h-4 w-4" />
                Agregar socio
              </button>
            </div>
          </div>

          {filtro && (
            <div className="border-line-faint bg-foam flex items-center gap-2 border-b px-4 py-2.5 text-xs">
              <span className="text-ink-muted/85">Filtrando:</span>
              <span className="bg-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium text-white">
                {FILTRO_LABEL[filtro]}
                <button
                  type="button"
                  onClick={clearFiltro}
                  aria-label="Quitar filtro"
                  className="rounded-full p-0.5 transition hover:bg-white/15"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            </div>
          )}

          {/* Table */}
          {socios.length === 0 ? (
            <EmptyState
              icon={<Users className="h-7 w-7 opacity-40" />}
              text="No hay socios cargados aún."
            />
          ) : (
            <>
              <div className="scroll-x-hint overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-line-soft text-primary border-b text-left text-xs font-semibold">
                      <th className="w-10 px-4 py-3" />
                      <SortableTh
                        label="Nº Socio"
                        sortKey="numero"
                        activeKey={sortKey}
                        dir={sortDir}
                        onClick={() => toggleSort('numero')}
                        align="center"
                      />
                      <SortableTh
                        label="Nombre"
                        sortKey="socio"
                        activeKey={sortKey}
                        dir={sortDir}
                        onClick={() => toggleSort('socio')}
                      />
                      <SortableTh
                        label="Embarcación"
                        sortKey="embarcacion"
                        activeKey={sortKey}
                        dir={sortDir}
                        onClick={() => toggleSort('embarcacion')}
                      />
                      <SortableTh
                        label="Ubicación"
                        sortKey="ubicacion"
                        activeKey={sortKey}
                        dir={sortDir}
                        onClick={() => toggleSort('ubicacion')}
                      />
                      <th className="px-4 py-3 text-center">Estado</th>
                      <th className="px-4 py-3 text-center">Ingreso</th>
                      <SortableTh
                        label="Saldo"
                        sortKey="deuda"
                        activeKey={sortKey}
                        dir={sortDir}
                        onClick={() => toggleSort('deuda')}
                        align="center"
                      />
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="text-ink-muted/60 px-4 py-12 text-center text-sm"
                        >
                          No se encontraron socios con ese criterio.
                        </td>
                      </tr>
                    ) : (
                      paginados.map((s) => {
                        const nombre = [s.nombre, s.apellido].filter(Boolean).join(' ') || '—';
                        // Deuda y crédito disponible: el mismo par de números que
                        // la card de la ficha del socio, calculados con el mismo
                        // criterio por fila (ver src/lib/deuda-socio.ts). `deuda`
                        // nunca viene negativa: es una suma de pendientes.
                        const deuda = parseFloat(s.deuda ?? '0');
                        const tieneDeuda = deuda > 0.005;
                        // Crédito sin usar. Con deuda pendiente el neto no lo
                        // muestra (queda tapado), así que se informa aparte —
                        // es el mismo importe que Cobranzas ofrece aplicar.
                        const creditoSinUsar = parseFloat(s.saldoAFavor ?? '0');
                        const isExpanded = expandedIds.has(s.profileId);
                        return (
                          <Fragment key={s.membresiaId}>
                            <tr
                              className={`border-line-faint hover:bg-teal-wash cursor-pointer border-t transition ${
                                isExpanded ? 'bg-teal-wash/40' : ''
                              }`}
                              onClick={() => abrirFicha(s.profileId)}
                            >
                              <td className="w-10 px-4 py-3">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpand(s.profileId);
                                  }}
                                  title={isExpanded ? 'Ocultar detalle' : 'Ver invitados y accesos'}
                                  className="hover:text-primary text-ink-muted/60 transition"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </button>
                              </td>
                              <td className="text-ink-muted/60 w-14 px-4 py-3 text-center text-xs font-medium">
                                {s.numeroSocio != null ? `#${s.numeroSocio}` : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-medium" style={{ color: 'var(--primary)' }}>
                                    {nombre}
                                  </p>
                                  {s.datosIncompletos && (
                                    <span title="Datos incompletos" className="shrink-0">
                                      <AlertTriangle className="text-warning h-3.5 w-3.5" />
                                    </span>
                                  )}
                                </div>
                                <p className="text-ink-muted text-xs">{s.email}</p>
                              </td>
                              {/* Atajo a la solapa Embarcación de la ficha (pedido
                                  del cliente 2026-09-15). Sigue abriendo la ficha
                                  como el resto de la fila, solo que en la solapa
                                  que corresponde a lo que el usuario clickeó. */}
                              <td
                                className="text-ink-muted/85 px-4 py-3"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  abrirFicha(s.profileId, 'embarcacion');
                                }}
                                title="Ver la embarcación del socio"
                              >
                                <span className="hover:text-primary hover:underline">
                                  {s.embarcacion ?? '—'}
                                </span>
                              </td>
                              <td className="text-ink-muted/85 px-4 py-3">{s.ubicacion ?? '—'}</td>
                              <td className="px-4 py-3 text-center">
                                {s.membershipStatus === 'inactivo' ? (
                                  <span
                                    title={
                                      s.motivoInactivo
                                        ? `Motivo: ${s.motivoInactivo}`
                                        : 'Inactivo (sin motivo cargado)'
                                    }
                                    className="bg-foam text-ink-muted inline-block cursor-help rounded-full px-3 py-1 text-xs font-medium"
                                  >
                                    Inactivo
                                  </span>
                                ) : s.estadoSocio === 'moroso' ? (
                                  <span className="bg-danger-bg text-danger inline-block rounded-full px-3 py-1 text-xs font-medium">
                                    Moroso
                                  </span>
                                ) : (
                                  <span className="bg-success-bg text-success inline-block rounded-full px-3 py-1 text-xs font-medium">
                                    Activo
                                  </span>
                                )}
                              </td>
                              <td className="text-ink-muted/60 px-4 py-3 text-center text-xs">
                                {s.fechaIngreso ? formatArgentinaDate(s.fechaIngreso) : '—'}
                              </td>
                              {/* El MISMO número que la card de la ficha y que la
                                  última fila de su Cuenta Corriente: el saldo neto,
                                  partido por signo. Deuda, "$0" neutro, o "a favor"
                                  en verde (regla del cliente 2026-09-07). Hasta acá
                                  el "a favor" era el pool disponible para aplicar
                                  (pedido 2026-08-25), que es otro número y no
                                  coincidía con la card. */}
                              <td
                                className="px-4 py-3 text-center font-medium"
                                style={{
                                  color: tieneDeuda
                                    ? 'var(--danger)'
                                    : creditoSinUsar > 0.005
                                      ? 'var(--success)'
                                      : 'var(--ink-muted)',
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  abrirFicha(s.profileId, 'cuenta-corriente');
                                }}
                                title="Ver la cuenta corriente del socio"
                              >
                                <span className="hover:underline">
                                  ${(tieneDeuda ? deuda : creditoSinUsar).toLocaleString('es-AR')}
                                  {!tieneDeuda && creditoSinUsar > 0.005 && (
                                    <span className="text-success ml-1 text-xs font-normal">
                                      a favor
                                    </span>
                                  )}
                                </span>
                                {/* Puntito de vencimiento (pedido del cliente
                                    2026-09-15). Va FUERA del span subrayado: es
                                    un aviso sobre los comprobantes del socio, no
                                    parte del importe. El texto va en `title` y
                                    además en `aria-label`, porque un punto de
                                    color solo no comunica nada a quien no
                                    distingue rojo de amarillo. */}
                                {s.avisoVencimiento && (
                                  <span
                                    title={
                                      s.avisoVencimiento === 'vencida'
                                        ? 'Posee facturas vencidas'
                                        : 'Factura próx. a vencer'
                                    }
                                    aria-label={
                                      s.avisoVencimiento === 'vencida'
                                        ? 'Posee facturas vencidas'
                                        : 'Factura próx. a vencer'
                                    }
                                    className={`ml-1.5 inline-block h-2 w-2 shrink-0 rounded-full align-middle ${
                                      s.avisoVencimiento === 'vencida'
                                        ? 'bg-danger'
                                        : 'bg-amber-400'
                                    }`}
                                  />
                                )}
                              </td>
                              <td
                                className="px-4 py-3 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-3">
                                  <a
                                    href={`mailto:${s.email}`}
                                    title={`Enviar email a ${s.email}`}
                                    aria-label={`Enviar email a ${nombre}`}
                                    className="hover:text-primary text-ink-muted/60 transition"
                                  >
                                    <Mail className="h-4 w-4" />
                                  </a>
                                  {(() => {
                                    const wa = buildWhatsappUrl(s.telefono);
                                    return wa ? (
                                      <a
                                        href={wa}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title={`WhatsApp ${s.telefono}`}
                                        aria-label={`Enviar WhatsApp a ${nombre}`}
                                        className="text-ink-muted/60 transition hover:text-[#25D366]"
                                      >
                                        <MessageCircle className="h-4 w-4" />
                                      </a>
                                    ) : (
                                      <span
                                        title="Sin teléfono cargado"
                                        className="text-line-strong"
                                        aria-hidden
                                      >
                                        <MessageCircle className="h-4 w-4" />
                                      </span>
                                    );
                                  })()}
                                  <Link
                                    href={`/usuarios/${s.profileId}`}
                                    className="text-primary inline-flex items-center gap-1.5 text-xs font-medium transition hover:opacity-70"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    Ver
                                  </Link>
                                </div>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="border-line-faint bg-foam/60 border-t">
                                <td colSpan={8} className="px-6 pt-3 pb-4">
                                  <div className="flex flex-col gap-0">
                                    {/* Invitados autorizados */}
                                    <div className="pb-4">
                                      <p className="text-ink-muted/60 mb-2 text-xs font-semibold">
                                        Invitados autorizados
                                      </p>
                                      {s.invitados.length === 0 ? (
                                        <p className="text-ink-muted/60 text-xs">
                                          Sin invitados registrados
                                        </p>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {s.invitados.map((inv) => (
                                            <div key={inv.id} className="flex items-center gap-2">
                                              <span className="text-nav-ink text-xs">
                                                {[inv.nombre, inv.apellido]
                                                  .filter(Boolean)
                                                  .join(' ')}
                                              </span>
                                              {inv.validoHasta && (
                                                <span className="text-ink-muted/60 text-xs">
                                                  · válido hasta{' '}
                                                  {formatArgentinaDate(new Date(inv.validoHasta))}
                                                </span>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    <div className="border-line-soft border-t pt-4">
                                      <p className="text-ink-muted/60 mb-2 text-xs font-semibold">
                                        Accesos externos recientes
                                      </p>
                                      {s.accesosExternos.length === 0 ? (
                                        <p className="text-ink-muted/60 text-xs">
                                          Sin accesos registrados
                                        </p>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {s.accesosExternos.map((acc) => (
                                            <div key={acc.id} className="flex items-center gap-2">
                                              <span className="text-nav-ink text-xs">
                                                {acc.nombre ?? '—'}
                                              </span>
                                              {acc.desde && (
                                                <span className="text-ink-muted/60 text-xs">
                                                  · desde {formatArgentinaDate(new Date(acc.desde))}
                                                </span>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {filtered.length > 0 && (
                <Pagination
                  page={safePage}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
