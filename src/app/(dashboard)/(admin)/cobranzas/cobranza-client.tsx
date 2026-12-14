'use client';

import { useCallback, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, Search, X } from 'lucide-react';

import {
  Field,
  inputCls,
  montoToNumberStr,
  sanitizeMontoInput,
} from '@/components/shared/forma-pago';
import { buscarSocios } from '@/lib/buscador';
import { formatArgentinaDate } from '@/lib/dates';
import {
  getComprobantesPendientesAction,
  getSaldoAFavorAction,
  registrarCobranzaAction,
  type ComprobantePendiente,
  type NotaCreditoSuelta,
} from '@/app/actions/cobranzas';
import {
  FormasDePago,
  nuevaForma,
  tiposCobranzaPermitidos,
  type FormaCobranza,
  type TarjetaGuardada,
} from './cobranza-formas';

export type SocioOption = {
  id: string;
  nombre: string;
  numeroSocio: number | null;
  embarcaciones: string[];
};

const TIPO_COMPROBANTE_LABEL: Record<string, string> = {
  factura_a: 'Factura A',
  factura_b: 'Factura B',
  factura_c: 'Factura C',
  nota_debito_a: 'Nota de débito A',
  nota_debito_b: 'Nota de débito B',
  nota_debito_c: 'Nota de débito C',
  // Los pendientes de cobro con tipo 'recibo' son siempre CI-/CL-/CA- (un
  // RC- nunca queda pendiente): el documento se llama "Comprobante interno".
  recibo: 'Comprobante interno',
};

function fmtMoney(amount: number): string {
  return `$${amount.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`;
}

function todayISODate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CobranzaClient({
  socios,
  mediosInternos,
}: {
  socios: SocioOption[];
  // Medios de pago habilitados para comprobantes internos (Configuración de
  // cobranzas en Mi Perfil). Vacío = la pata de internos no aparece.
  mediosInternos: string[];
}) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div>
      <button
        onClick={() => setModalOpen(true)}
        className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        style={{ background: 'var(--primary)' }}
      >
        <Plus className="h-4 w-4" />
        Nueva cobranza
      </button>

      {modalOpen && (
        <NuevaCobranzaModal
          socios={socios}
          mediosInternos={mediosInternos}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}

type Step = 'socio' | 'comprobantes' | 'pago';

function NuevaCobranzaModal({
  socios,
  mediosInternos,
  onClose,
}: {
  socios: SocioOption[];
  mediosInternos: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('socio');
  const internosHabilitados = mediosInternos.length > 0;

  // Qué va a cobrar el club: comprobantes fiscales (ARCA) o internos. Misma
  // separación que las pestañas de Ventas — un recibo no puede mezclar los dos
  // circuitos, así que se elige de entrada y la lista no los muestra juntos.
  // Sin internos habilitados, el selector no aparece y solo se cobran ARCA.
  const [canal, setCanal] = useState<'fiscal' | 'interno'>('fiscal');

  // Paso socio
  const [query, setQuery] = useState('');
  const [socio, setSocio] = useState<SocioOption | null>(null);
  const [tarjetaGuardada, setTarjetaGuardada] = useState<TarjetaGuardada>(null);

  // Paso comprobantes
  const [comprobantes, setComprobantes] = useState<ComprobantePendiente[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loadingComps, setLoadingComps] = useState(false);
  // Saldo a favor disponible del socio (adelantos/excedentes sin usar) — se
  // ofrece como opción para cubrir parte del cobro (pedido 2026-08-06).
  const [saldoDisponible, setSaldoDisponible] = useState(0);
  const [usarSaldoAFavor, setUsarSaldoAFavor] = useState(false);
  // Notas de crédito sueltas del socio (crédito emitido sin factura asignada) y
  // la factura que el club eligió para cada una.
  const [notasCredito, setNotasCredito] = useState<NotaCreditoSuelta[]>([]);
  // Notas de credito tildadas en el listado. La factura a la que van la
  // resuelve ncAsignadas; el club no la elige.
  const [ncSeleccionadas, setNcSeleccionadas] = useState<Set<string>>(new Set());
  // Cuánto se aplica de cada nota. Al tildarla arranca en todo su disponible y
  // se puede bajar: la nota se aplica total o parcial, como cualquier
  // comprobante (pedido del cliente 2026-09-02). El resto sigue disponible para
  // la próxima cobranza.
  const [ncMontos, setNcMontos] = useState<Record<string, string>>({});
  // Cuánto del saldo a favor aplicar. Editable: el club puede usar solo una
  // parte del crédito disponible y cobrar el resto (pedido 2026-08-10). Al
  // tildar arranca en el máximo aplicable y se puede bajar; nunca puede superar
  // ni el disponible ni el total a cobrar.
  const [saldoAFavorInput, setSaldoAFavorInput] = useState('');

  // Paso pago
  const [fecha, setFecha] = useState(todayISODate);
  const [montoAPagar, setMontoAPagar] = useState('');
  // Reparto por comprobante: cuánto del pago va a cada uno. Se usa siempre que
  // haya comprobantes tildados — el club ve y edita ítem por ítem, y elige a qué
  // factura imputa el parcial en vez de que aplique del más viejo al más nuevo.
  const [montosPorComp, setMontosPorComp] = useState<Record<string, string>>({});
  const [formas, setFormas] = useState<FormaCobranza[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const sociosFiltrados = useMemo(() => buscarSocios(socios, query).slice(0, 50), [socios, query]);

  // Solo los comprobantes del canal elegido: interno = CI-/CL-/CA- (tipo
  // 'recibo'); fiscal = facturas A/B/C y notas de débito.
  const comprobantesCanal = useMemo(
    () => comprobantes.filter((c) => (c.tipoFactura === 'recibo') === (canal === 'interno')),
    [comprobantes, canal],
  );

  // Comprobantes tildados, en el orden en que se muestran (del más viejo al
  // más nuevo).
  const seleccionados = useMemo(
    () => comprobantesCanal.filter((c) => selected.has(c.id)),
    [comprobantesCanal, selected],
  );
  // Item por item SIEMPRE que haya comprobantes tildados (pedido 2026-08-27:
  // "mismo criterio de visualizacion, sin importar cuantos se hayan tildado").
  // Antes solo con 2+; con uno solo se mostraba un resumen agrupado. El modo
  // simple queda para la cobranza sin comprobantes (adelanto).
  const modoReparto = seleccionados.length >= 1;

  // Las NC solo aplican al canal fiscal (las internas anulan comprobantes
  // internos, que se cobran por el otro canal).
  const notasCreditoCanal = useMemo(
    () =>
      notasCredito.filter(
        (n) => (n.tipoFactura === 'nota_credito_interna') === (canal === 'interno'),
      ),
    [notasCredito, canal],
  );

  // Notas tildadas y su total. NO se atan a ninguna factura: el total resta de
  // lo que hay que cobrar, igual que el saldo a favor, y el server lo reparte
  // entre los comprobantes elegidos con el mismo criterio que la plata.
  const ncAplicadas = useMemo(
    () => notasCreditoCanal.filter((n) => ncSeleccionadas.has(n.id)),
    [notasCreditoCanal, ncSeleccionadas],
  );

  /** Lo que le queda por aplicar a la nota (lo calcula el server). */
  function ncDisponibleDe(n: NotaCreditoSuelta): number {
    return parseFloat(n.importeDisponible ?? n.importe ?? '0');
  }

  /** Lo que se aplica de esta nota en esta cobranza. */
  function ncMontoDe(n: NotaCreditoSuelta): number {
    const crudo = ncMontos[n.id];
    if (crudo == null) return ncDisponibleDe(n);
    return parseFloat(montoToNumberStr(crudo)) || 0;
  }

  function setNcMonto(id: string, valor: string) {
    setNcMontos((prev) => ({ ...prev, [id]: sanitizeMontoInput(valor) }));
  }

  const totalNc = useMemo(
    () => ncAplicadas.reduce((acc, n) => acc + ncMontoDe(n), 0),
    // ncMontoDe depende de ncMontos; se lista para que el total se recalcule al
    // editar un monto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ncAplicadas, ncMontos],
  );

  /** Una nota con más monto del que le queda disponible bloquea el registro. */
  const ncExcedeDisponible = ncAplicadas.some(
    (n) => ncMontoDe(n) > ncDisponibleDe(n) + 0.01 || ncMontoDe(n) <= 0,
  );

  // Total a APLICAR a los comprobantes: su pendiente completo, sin descontar la
  // nota de crédito. La NC no reduce la deuda a saldar — es una de las fuentes
  // que la cubre, igual que el efectivo y el saldo a favor. Restarla acá dejaba
  // dos cuentas incompatibles: los casilleros sumaban el pendiente completo pero
  // el total esperaba la parte en efectivo, así que la NC terminaba cobrándose
  // de más o aplicándose a nada (pedido 2026-08-26).
  const totalSeleccionado = useMemo(
    () =>
      seleccionados.reduce((acc, c) => acc + parseFloat(c.importePendiente ?? c.importe ?? '0'), 0),
    [seleccionados],
  );

  // useCallback con deps vacías: solo lee su argumento, así que es estable y
  // puede figurar en el array de dependencias de los useMemo que la usan.
  const pendienteDe = useCallback(
    (c: ComprobantePendiente): number => parseFloat(c.importePendiente ?? c.importe ?? '0'),
    [],
  );

  // Cobrando internos, el dropdown de formas solo muestra los medios que el
  // club habilitó en la Configuración de cobranzas. Fiscal: lista completa.
  const tiposPermitidos = canal === 'interno' ? mediosInternos : null;
  // Puede ser 0 si el club solo habilitó medios sin cobro manual (ej. solo
  // Débito automático): en ese caso Registrar queda deshabilitado (el aviso
  // lo muestra FormasDePago).
  const hayMediosManuales = tiposCobranzaPermitidos(tiposPermitidos).length > 0;

  // montoNum = total a aplicar a los comprobantes (casilleros de reparto, o el
  // campo único en modo simple). El saldo a favor cubre hasta ese total; lo
  // que sobra (montoEfectivo) es lo que hay que cobrar con formas de pago.
  const montoNum = parseFloat(montoToNumberStr(montoAPagar)) || 0;
  const creditoPedido = usarSaldoAFavor ? parseFloat(montoToNumberStr(saldoAFavorInput)) || 0 : 0;
  // No se puede aplicar más crédito del que el socio tiene. Que el pedido supere
  // el total a cobrar no es un error (significa "cubrilo todo"): se acota solo.
  const creditoExcedeDisponible = creditoPedido > saldoDisponible + 0.01;
  // La NC cubre parte del total aplicado, antes que el saldo a favor. Lo que
  // queda después de NC + saldo a favor es la plata real a cobrar.
  const ncUsable = Math.min(totalNc, montoNum);
  const montoCredito = usarSaldoAFavor
    ? Math.min(creditoPedido, saldoDisponible, Math.max(0, montoNum - ncUsable))
    : 0;
  const montoEfectivo = Math.max(0, montoNum - ncUsable - montoCredito);
  const totalCargado = useMemo(
    () => formas.reduce((acc, f) => acc + (parseFloat(montoToNumberStr(f.monto)) || 0), 0),
    [formas],
  );
  const cuadra = Math.abs(totalCargado - montoEfectivo) < 0.01;
  // Con NC tildadas no puede haber excedente: la plata de más queda como saldo
  // a favor, pero el resto de una NC se pierde (la nota se consume entera y su
  // crédito no vuelve al pool — el server además lo rechaza). totalSeleccionado
  // ya descuenta la NC, así que todo lo que supere ese número es excedente.
  // Dos formas de que se pierda plata de una nota de crédito, ambas bloqueadas
  // (el resto de una NC no vuelve como saldo a favor, a diferencia del efectivo):
  //  - la NC es MAYOR que el total a aplicar;
  //  - o se aplica MÁS que el pendiente, y el excedente arrastraría plata de la NC.
  const ncMayorQueTotal = totalNc > montoNum + 0.01;
  const ncConExcedente = ncAplicadas.length > 0 && montoNum > totalSeleccionado + 0.01;
  const ncExcede = ncMayorQueTotal || ncConExcedente;
  // En modo reparto ningún comprobante puede recibir más de lo que debe (el
  // excedente no tiene dónde ir: un comprobante no se sobre-cobra).
  const repartoValido = useMemo(() => {
    if (!modoReparto) return true;
    return seleccionados.every((c) => {
      const monto = parseFloat(montoToNumberStr(montosPorComp[c.id] ?? '0')) || 0;
      return monto >= 0 && monto <= pendienteDe(c) + 0.01;
    });
  }, [modoReparto, seleccionados, montosPorComp, pendienteDe]);
  // Con el total ya cubierto por saldo a favor no hace falta ninguna forma de
  // pago (montoEfectivo = 0); si falta plata real, sí.
  const pagoValido =
    montoNum > 0 &&
    cuadra &&
    (montoEfectivo <= 0.005 || (formas.length > 0 && hayMediosManuales)) &&
    repartoValido &&
    !creditoExcedeDisponible &&
    !ncExcede &&
    !ncExcedeDisponible;

  function handleSelectSocio(s: SocioOption) {
    setSocio(s);
    setError(null);
    setLoadingComps(true);
    setSaldoDisponible(0);
    setUsarSaldoAFavor(false);
    setSaldoAFavorInput('');
    setStep('comprobantes');
    startTransition(async () => {
      const [res, saldoRes] = await Promise.all([
        getComprobantesPendientesAction(s.id),
        getSaldoAFavorAction(s.id),
      ]);
      setLoadingComps(false);
      if (res.error) {
        setError(res.error);
        setComprobantes([]);
        return;
      }
      setComprobantes(res.comprobantes ?? []);
      setNotasCredito(res.notasCredito ?? []);
      setNcSeleccionadas(new Set());
      setNcMontos({});
      setTarjetaGuardada(res.tarjeta ?? null);
      setSelected(new Set());
      setSaldoDisponible(saldoRes.disponible ?? 0);
    });
  }

  function toggleNotaCredito(id: string) {
    const destildar = ncSeleccionadas.has(id);
    setNcSeleccionadas((prev) => {
      const next = new Set(prev);
      if (destildar) next.delete(id);
      else next.add(id);
      return next;
    });
    // Al tildar arranca en todo el disponible (el caso más común: usarla
    // entera); al destildar se limpia para que no quede un monto viejo.
    const nota = notasCreditoCanal.find((n) => n.id === id);
    setNcMontos((prev) => {
      const next = { ...prev };
      if (destildar || !nota) delete next[id];
      else next[id] = ncDisponibleDe(nota).toFixed(2);
      return next;
    });
  }

  function toggleComprobante(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) =>
      prev.size === comprobantesCanal.length
        ? new Set()
        : new Set(comprobantesCanal.map((c) => c.id)),
    );
  }

  // Cuánto de un total a aplicar queda cubierto en efectivo (formas de pago)
  // una vez descontado el saldo a favor que el admin eligió usar.
  function efectivoDe(total: number): number {
    // Mismo orden que arriba: primero la NC, después el saldo a favor, y lo que
    // queda es efectivo.
    const nc = Math.min(totalNc, total);
    const resto = Math.max(0, total - nc);
    const credito = usarSaldoAFavor
      ? Math.min(parseFloat(montoToNumberStr(saldoAFavorInput)) || 0, saldoDisponible, resto)
      : 0;
    return Math.max(0, resto - credito);
  }

  function irAPago() {
    // Pre-llenar el monto a pagar y la única forma de pago (se mantienen
    // sincronizados mientras haya una sola forma — ver
    // `handleMontoAPagarChange`). Si el admin agrega más formas para partir el
    // pago, cada una se edita por separado. Si ya venía crédito a favor tildado
    // (volvió Atrás y siguió), la forma arranca por el efectivo, no por el total.
    //
    // Reparto: cada comprobante arranca con su saldo pendiente entero, pero si
    // el admin ya había escrito un monto para ese comprobante se respeta —
    // volver Atrás a corregir la selección no debe borrar el reparto cargado.
    const montos: Record<string, string> = {};
    for (const c of seleccionados) {
      montos[c.id] = montosPorComp[c.id] ?? pendienteDe(c).toFixed(2);
    }
    setMontosPorComp(montos);
    // El monto a cobrar es la suma del reparto (no el total pendiente), para que
    // coincida con los casilleros cuando vienen de una edición previa.
    const suma = seleccionados.reduce(
      (acc, c) => acc + (parseFloat(montoToNumberStr(montos[c.id] ?? '0')) || 0),
      0,
    );
    const inicial = suma > 0 ? suma.toFixed(2) : '';
    setMontoAPagar(inicial);
    const efectivo = efectivoDe(suma);
    setFormas([
      { ...nuevaForma(tiposPermitidos), monto: efectivo > 0.005 ? efectivo.toFixed(2) : '' },
    ]);
    setError(null);
    setStep('pago');
  }

  function sincronizarConMonto(montoEfectivoStr: string) {
    // Con una sola forma de pago no tiene sentido pedirle al admin que
    // escriba el mismo importe dos veces — se sigue el monto efectivo a
    // cobrar (total menos el saldo a favor aplicado).
    setFormas((prev) => (prev.length === 1 ? [{ ...prev[0], monto: montoEfectivoStr }] : prev));
  }

  function handleMontoAPagarChange(value: string) {
    const limpio = sanitizeMontoInput(value);
    setMontoAPagar(limpio);
    const efectivo = efectivoDe(parseFloat(montoToNumberStr(limpio)) || 0);
    sincronizarConMonto(efectivo > 0.005 ? efectivo.toFixed(2) : '');
  }

  function handleToggleSaldoAFavor() {
    const next = !usarSaldoAFavor;
    setUsarSaldoAFavor(next);
    // Al tildar arranca en el máximo aplicable (lo más común es usar todo el
    // crédito); el admin lo puede bajar. Al destildar se limpia.
    // El máximo aplicable es lo que queda DESPUÉS de la nota de crédito: la NC
    // cubre primero, el saldo a favor completa.
    const restoTrasNc = Math.max(0, montoNum - Math.min(totalNc, montoNum));
    const credito = next ? Math.min(saldoDisponible, restoTrasNc) : 0;
    setSaldoAFavorInput(next && credito > 0 ? credito.toFixed(2) : '');
    const efectivo = Math.max(0, restoTrasNc - credito);
    sincronizarConMonto(efectivo > 0.005 ? efectivo.toFixed(2) : '');
  }

  function handleSaldoAFavorChange(value: string) {
    const limpio = sanitizeMontoInput(value);
    setSaldoAFavorInput(limpio);
    const restoTrasNc = Math.max(0, montoNum - Math.min(totalNc, montoNum));
    const credito = Math.min(
      parseFloat(montoToNumberStr(limpio)) || 0,
      saldoDisponible,
      restoTrasNc,
    );
    const efectivo = Math.max(0, restoTrasNc - credito);
    sincronizarConMonto(efectivo > 0.005 ? efectivo.toFixed(2) : '');
  }

  function handleMontoCompChange(compId: string, value: string) {
    const limpio = sanitizeMontoInput(value);
    const next = { ...montosPorComp, [compId]: limpio };
    setMontosPorComp(next);
    // El monto a cobrar es la suma de lo asignado a cada comprobante.
    const suma = seleccionados.reduce(
      (acc, c) => acc + (parseFloat(montoToNumberStr(next[c.id] ?? '0')) || 0),
      0,
    );
    const totalStr = suma > 0 ? suma.toFixed(2) : '';
    setMontoAPagar(totalStr);
    const efectivo = efectivoDe(suma);
    sincronizarConMonto(efectivo > 0.005 ? efectivo.toFixed(2) : '');
  }

  function handleRegistrar() {
    if (!socio) return;
    setError(null);
    startTransition(async () => {
      const res = await registrarCobranzaAction({
        socioId: socio.id,
        comprobanteIds: [...selected],
        fecha,
        montoAPagar: montoEfectivo.toFixed(2),
        montoSaldoAFavor: montoCredito > 0.005 ? montoCredito.toFixed(2) : undefined,
        formas: formas.map((f) => ({
          tipo: f.tipo,
          monto: montoToNumberStr(f.monto),
          datos: f.datos,
        })),
        canal,
        // Con 2+ comprobantes el club reparte a mano; con uno solo lo resuelve
        // el server (aplica todo al único comprobante).
        aplicaciones: modoReparto
          ? seleccionados.map((c) => ({
              comprobanteId: c.id,
              monto: montoToNumberStr(montosPorComp[c.id] ?? '0'),
            }))
          : undefined,
        notasCredito: ncAplicadas.length
          ? ncAplicadas.map((n) => ({ notaId: n.id, monto: ncMontoDe(n).toFixed(2) }))
          : undefined,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      toast.success('Cobranza registrada');
      onClose();
      router.refresh();
    });
  }

  return (
    <Overlay>
      <div className="rounded-modal flex max-h-[90vh] w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-[18px] font-bold" style={{ color: 'var(--ink)' }}>
              Nueva cobranza
            </h2>
            <p className="text-ink-muted mt-0.5 text-sm">
              {step === 'socio' ? 'Elegí el socio a cobrar' : `Socio: ${socio?.nombre ?? ''}`}
            </p>
          </div>
          <button onClick={onClose} className="hover:bg-foam text-ink-muted/60 rounded-full p-1">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="border-line-soft border-t" />

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {/* Paso 1: tipo de cobranza + elegir socio */}
          {step === 'socio' && (
            <>
              {/* Sin medios habilitados para internos (Configuración de
                  cobranzas), la opción no aparece: solo se cobran ARCA. */}
              {internosHabilitados && (
                <div>
                  <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                    ¿Qué tipo de comprobantes vas a cobrar?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: 'fiscal', label: 'Comprobantes ARCA' },
                        { value: 'interno', label: 'Comprobantes internos' },
                      ] as const
                    ).map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => {
                          setCanal(o.value);
                          setSelected(new Set());
                        }}
                        className={`rounded-full border px-3 py-2.5 text-sm font-medium transition ${
                          canal === o.value
                            ? 'border-primary bg-teal-wash text-primary'
                            : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="relative">
                <Search className="text-ink-muted/60 absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                <input
                  autoFocus
                  className={`${inputCls} pl-9`}
                  placeholder="Buscar por nombre, nº de socio o embarcación…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="border-line-soft divide-line-faint max-h-[50vh] divide-y overflow-y-auto rounded-[14px] border">
                {sociosFiltrados.length === 0 ? (
                  <p className="text-ink-muted/60 p-4 text-center text-sm">Sin resultados.</p>
                ) : (
                  sociosFiltrados.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleSelectSocio(s)}
                      className="hover:bg-teal-wash flex w-full flex-col items-start px-4 py-3 text-left transition"
                    >
                      <span className="text-ink text-sm font-medium">{s.nombre}</span>
                      <span className="text-ink-muted/60 text-xs">
                        {s.numeroSocio != null ? `Socio #${s.numeroSocio}` : 'Sin nº'}
                        {s.embarcaciones.length > 0 ? ` · ${s.embarcaciones.join(', ')}` : ''}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {/* Paso 2: comprobantes */}
          {step === 'comprobantes' && (
            <>
              {loadingComps ? (
                <p className="text-ink-muted/60 py-8 text-center text-sm">Cargando comprobantes…</p>
              ) : comprobantesCanal.length === 0 ? (
                <div className="space-y-2 py-8 text-center">
                  <p className="text-ink-muted/60 text-sm">
                    Este socio no tiene comprobantes {canal === 'interno' ? 'internos' : 'ARCA'}{' '}
                    pendientes de cobro.
                  </p>
                  <p className="text-ink-muted/60 text-xs">
                    Podés continuar igual para registrar un adelanto: el monto queda como saldo a
                    favor en su cuenta corriente.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <button
                      onClick={toggleAll}
                      className="text-primary text-xs font-medium hover:underline"
                    >
                      {selected.size === comprobantesCanal.length
                        ? 'Deseleccionar todos'
                        : 'Seleccionar todos'}
                    </button>
                    <span className="text-ink-muted/60 text-xs">
                      {selected.size} de {comprobantesCanal.length}
                    </span>
                  </div>
                  <div className="border-line-soft divide-line-faint divide-y rounded-[14px] border">
                    {comprobantesCanal.map((c) => (
                      <label
                        key={c.id}
                        className="hover:bg-teal-wash flex cursor-pointer items-center gap-3 px-4 py-3 transition"
                      >
                        <input
                          type="checkbox"
                          checked={selected.has(c.id)}
                          onChange={() => toggleComprobante(c.id)}
                          className="accent-primary h-4 w-4"
                        />
                        <div className="flex flex-1 flex-col">
                          <span className="text-ink text-sm font-medium">
                            {c.codigo ?? 'Sin código'}
                            <span className="text-ink-muted/60 ml-2 text-xs font-normal">
                              {TIPO_COMPROBANTE_LABEL[c.tipoFactura ?? ''] ?? c.tipoFactura}
                            </span>
                          </span>
                          <span className="text-ink-muted/60 text-xs">
                            {c.emision ? formatArgentinaDate(c.emision) : '—'}
                            {c.estado === 'vencida' ? ' · Vencida' : ''}
                            {c.cobradoParcial
                              ? ` · Cobro parcial — total ${fmtMoney(parseFloat(c.importe ?? '0'))}`
                              : ''}
                          </span>
                        </div>
                        {/* Se muestra (y se cobra) el saldo pendiente, no el total. */}
                        <span className="text-ink text-sm font-semibold">
                          {fmtMoney(parseFloat(c.importePendiente ?? c.importe ?? '0'))}
                        </span>
                      </label>
                    ))}

                    {/* Notas de crédito sueltas: un ítem más del listado, con el
                        importe en NEGATIVO. No se atan a ninguna factura —
                        tildarlas resta del total a cobrar, igual que el saldo a
                        favor. */}
                    {notasCreditoCanal.map((n) => {
                      const disponible = ncDisponibleDe(n);
                      const tildada = ncSeleccionadas.has(n.id);
                      const aplicado = ncMontoDe(n);
                      const parcial = tildada && aplicado > 0 && aplicado < disponible - 0.005;
                      return (
                        <div
                          key={n.id}
                          className="hover:bg-teal-wash flex items-center gap-3 px-4 py-3 transition"
                        >
                          <input
                            type="checkbox"
                            checked={tildada}
                            onChange={() => toggleNotaCredito(n.id)}
                            className="accent-primary h-4 w-4 shrink-0 cursor-pointer"
                          />
                          <div className="flex min-w-0 flex-1 flex-col">
                            <span className="text-ink text-sm font-medium">
                              {n.codigo ?? 'Sin código'}
                              <span className="text-ink-muted/60 ml-2 text-xs font-normal">
                                {TIPO_COMPROBANTE_LABEL[n.tipoFactura ?? ''] ?? 'Nota de crédito'}
                              </span>
                            </span>
                            <span className="text-ink-muted/60 text-xs">
                              {n.emision ? formatArgentinaDate(n.emision) : '—'}
                              {/* Referencia documental: no ata la aplicación —
                                  la nota puede usarse en cualquier factura. */}
                              {n.facturaOriginalCodigo
                                ? ` · Relacionada a ${n.facturaOriginalCodigo}`
                                : ''}
                              {/* Si ya se usó en parte, se avisa: el disponible
                                  no es el importe de la nota. */}
                              {disponible < parseFloat(n.importe ?? '0') - 0.005
                                ? ` · Quedan ${fmtMoney(disponible)} de ${fmtMoney(parseFloat(n.importe ?? '0'))}`
                                : ''}
                              {parcial ? ` · Uso parcial, resto queda disponible` : ''}
                            </span>
                          </div>
                          {/* El monto es editable: la nota se puede aplicar
                              total o parcial, como cualquier comprobante
                              (pedido del cliente 2026-09-02). Tope: lo que le
                              queda disponible. */}
                          {tildada ? (
                            <div className="flex shrink-0 items-center gap-1">
                              <span
                                className="text-sm font-semibold"
                                style={{ color: 'var(--primary)' }}
                              >
                                −$
                              </span>
                              <input
                                value={ncMontos[n.id] ?? ''}
                                onChange={(e) => setNcMonto(n.id, e.target.value)}
                                inputMode="decimal"
                                className={`h-9 w-28 rounded-[12px] border bg-white px-2 text-right text-sm font-semibold focus:outline-none ${
                                  aplicado > disponible + 0.01
                                    ? 'border-danger/40 text-danger focus:border-danger'
                                    : 'text-primary focus:border-primary border-line-strong'
                                }`}
                              />
                            </div>
                          ) : (
                            <span
                              className="shrink-0 text-sm font-semibold"
                              style={{ color: 'var(--primary)' }}
                            >
                              −{fmtMoney(disponible)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {/* El total del preview es la suma de las filas visibles:
                      pendientes MENOS las NC tildadas (que se listan en
                      negativo). Antes mostraba el total sin descontar la NC y
                      el numero recien cerraba en el paso siguiente (pedido
                      2026-08-27). */}
                  <div className="bg-foam flex items-center justify-between rounded-[14px] px-4 py-3">
                    <span className="text-ink-muted text-sm font-medium">
                      {totalNc > 0 ? 'Total a cobrar' : 'Total seleccionado'}
                    </span>
                    <span className="text-ink text-[18px] font-bold">
                      {fmtMoney(Math.max(0, totalSeleccionado - totalNc))}
                    </span>
                  </div>
                </>
              )}
            </>
          )}

          {/* Paso 3: pago */}
          {step === 'pago' && (
            <>
              {/* En modo reparto el detalle por comprobante ya muestra los
                  totales; el resumen de arriba sería redundante. */}
              {!modoReparto && (
                <div className="bg-foam flex items-center justify-between rounded-[14px] px-4 py-3">
                  <span className="text-ink-muted text-sm font-medium">Total seleccionado</span>
                  <span className="text-ink text-base font-bold">
                    {fmtMoney(totalSeleccionado)}
                  </span>
                </div>
              )}

              {/* Usar saldo a favor: cubre hasta el total a aplicar y reduce
                  lo que hace falta cobrar con formas de pago (pedido 2026-08-06). */}
              {selected.size > 0 && saldoDisponible > 0 && (
                <div className="border-line-soft rounded-[14px] border">
                  <label className="hover:bg-teal-wash flex cursor-pointer items-center gap-3 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={usarSaldoAFavor}
                      onChange={handleToggleSaldoAFavor}
                      className="accent-primary h-4 w-4"
                    />
                    <div className="flex-1">
                      <span className="text-ink text-sm font-medium">
                        Usar saldo a favor disponible
                      </span>
                      <span className="text-ink-muted/60 ml-1 text-sm">
                        ({fmtMoney(saldoDisponible)})
                      </span>
                    </div>
                    {usarSaldoAFavor && montoCredito > 0 && (
                      <span className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
                        −{fmtMoney(montoCredito)}
                      </span>
                    )}
                  </label>
                  {/* Monto editable: se puede aplicar solo una parte del crédito
                      y cobrar el resto. Tope = lo disponible. */}
                  {usarSaldoAFavor && (
                    <div className="border-line-faint border-t px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-ink flex-1 text-xs font-semibold">
                          Cuánto saldo a favor aplicar
                        </span>
                        <input
                          inputMode="decimal"
                          placeholder="0,00"
                          value={saldoAFavorInput}
                          onChange={(e) => handleSaldoAFavorChange(e.target.value)}
                          className={`text-ink h-10 w-28 rounded-[12px] border bg-white px-3 text-right text-sm focus:ring-1 focus:outline-none ${
                            creditoExcedeDisponible
                              ? 'border-danger/40 focus:border-danger focus:ring-danger'
                              : 'focus:border-primary focus:ring-primary border-line-strong'
                          }`}
                        />
                      </div>
                      {creditoExcedeDisponible ? (
                        <p className="text-danger mt-1.5 text-xs">
                          El saldo a favor disponible es {fmtMoney(saldoDisponible)}. No se puede
                          aplicar más que eso.
                        </p>
                      ) : (
                        creditoPedido > montoNum + 0.01 && (
                          <p className="text-warning mt-1.5 text-xs">
                            El total a cobrar es {fmtMoney(montoNum)}: se aplican{' '}
                            {fmtMoney(montoCredito)} y el resto del crédito queda disponible.
                          </p>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

              {modoReparto ? (
                <>
                  {/* Reparto por comprobante: el club decide cuánto le paga a
                      cada factura tildada (pedido del cliente 2026-08-05). */}
                  <div>
                    <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                      Cuánto cobrás de cada comprobante
                    </p>
                    <div className="border-line-soft divide-line-faint divide-y rounded-[14px] border">
                      {seleccionados.map((c) => {
                        const pend = pendienteDe(c);
                        const monto = parseFloat(montoToNumberStr(montosPorComp[c.id] ?? '0')) || 0;
                        const excede = monto > pend + 0.01;
                        return (
                          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                            <div className="flex flex-1 flex-col">
                              <span className="text-ink text-sm font-medium">
                                {c.codigo ?? 'Sin código'}
                                <span className="text-ink-muted/60 ml-2 text-xs font-normal">
                                  {TIPO_COMPROBANTE_LABEL[c.tipoFactura ?? ''] ?? c.tipoFactura}
                                </span>
                              </span>
                              <span className="text-ink-muted/60 text-xs">
                                debe {fmtMoney(pend)}
                              </span>
                            </div>
                            <input
                              inputMode="decimal"
                              placeholder="0,00"
                              value={montosPorComp[c.id] ?? ''}
                              onChange={(e) => handleMontoCompChange(c.id, e.target.value)}
                              className={`text-ink h-10 w-24 rounded-[12px] border bg-white px-3 text-right text-sm focus:ring-1 focus:outline-none ${
                                excede
                                  ? 'border-danger/40 focus:border-danger focus:ring-danger'
                                  : 'focus:border-primary focus:ring-primary border-line-strong'
                              }`}
                            />
                          </div>
                        );
                      })}
                      {/* Las notas de crédito tildadas van como una línea más
                          del listado, en negativo: son una fuente que cubre
                          parte del total, igual que el efectivo (pedido
                          2026-08-26). No se editan acá — se tildan o destildan
                          en el paso anterior. */}
                      {ncAplicadas.map((n) => (
                        <div key={n.id} className="flex items-center gap-3 px-4 py-3">
                          <div className="flex flex-1 flex-col">
                            <span
                              className="text-sm font-medium"
                              style={{ color: 'var(--primary)' }}
                            >
                              {n.codigo ?? 'Sin código'}
                              <span className="text-ink-muted/60 ml-2 text-xs font-normal">
                                Nota de crédito
                              </span>
                            </span>
                            <span className="text-ink-muted/60 text-xs">
                              {n.facturaOriginalCodigo
                                ? `Relacionada a ${n.facturaOriginalCodigo} · cubre parte del total`
                                : 'cubre parte del total'}
                            </span>
                          </div>
                          <span
                            className="w-24 text-right text-sm font-semibold"
                            style={{ color: 'var(--primary)' }}
                          >
                            −{fmtMoney(parseFloat(n.importe ?? '0'))}
                          </span>
                        </div>
                      ))}
                    </div>
                    {!repartoValido && (
                      <p className="text-danger mt-1.5 text-xs">
                        Algún comprobante tiene un monto mayor a lo que debe. Ajustalo para
                        continuar.
                      </p>
                    )}
                    {ncMayorQueTotal && (
                      <p className="text-danger mt-1.5 text-xs">
                        La nota de crédito ({fmtMoney(totalNc)}) es mayor que el total a aplicar (
                        {fmtMoney(montoNum)}): sobrarían {fmtMoney(totalNc - montoNum)} que se
                        perderían. Sumá comprobantes o destildá la nota.
                      </p>
                    )}
                    {ncConExcedente && !ncMayorQueTotal && (
                      <p className="text-danger mt-1.5 text-xs">
                        Estás aplicando {fmtMoney(montoNum - totalSeleccionado)} más que lo que
                        deben los comprobantes. Con una nota de crédito incluida ese excedente no
                        puede quedar como saldo a favor: se perdería. Bajá los montos.
                      </p>
                    )}
                  </div>
                  <Field label="Fecha">
                    <input
                      type="date"
                      className={inputCls}
                      value={fecha}
                      onChange={(e) => setFecha(e.target.value)}
                    />
                  </Field>
                  <div className="bg-foam flex items-center justify-between rounded-[14px] px-4 py-3">
                    <span className="text-ink-muted text-sm font-medium">
                      {montoCredito > 0 ? 'A cobrar en efectivo' : 'Total a cobrar'}
                    </span>
                    <span className="text-ink text-base font-bold">{fmtMoney(montoEfectivo)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Monto a cobrar">
                      <input
                        className={inputCls}
                        inputMode="decimal"
                        placeholder="0,00"
                        value={montoAPagar}
                        onChange={(e) => handleMontoAPagarChange(e.target.value)}
                      />
                    </Field>
                    <Field label="Fecha">
                      <input
                        type="date"
                        className={inputCls}
                        value={fecha}
                        onChange={(e) => setFecha(e.target.value)}
                      />
                    </Field>
                  </div>

                  {selected.size === 0 ? (
                    <p className="text-warning text-xs">
                      Cobranza sin comprobantes: el monto se registra como adelanto y queda como
                      saldo a favor en la cuenta corriente del socio.
                    </p>
                  ) : (
                    <>
                      {/* Con NC tildadas el excedente NO queda a favor: el
                          resto de una nota se perdería, así que se bloquea. */}
                      {ncMayorQueTotal ? (
                        <p className="text-danger text-xs">
                          La nota de crédito ({fmtMoney(totalNc)}) es mayor que el total a aplicar (
                          {fmtMoney(montoNum)}): sobrarían {fmtMoney(totalNc - montoNum)} que se
                          perderían. Subí el monto o destildá la nota.
                        </p>
                      ) : ncConExcedente ? (
                        <p className="text-danger text-xs">
                          El excedente de {fmtMoney(montoNum - totalSeleccionado)} no puede quedar
                          como saldo a favor porque hay una nota de crédito incluida: se perdería.
                          Bajá el monto a {fmtMoney(totalSeleccionado)}.
                        </p>
                      ) : (
                        montoNum > totalSeleccionado + 0.01 && (
                          <p className="text-warning text-xs">
                            El excedente de {fmtMoney(montoNum - totalSeleccionado)} queda como
                            saldo a favor.
                          </p>
                        )
                      )}
                      {montoNum > 0 && montoNum < totalSeleccionado - 0.01 && (
                        <p className="text-warning text-xs">
                          Pago parcial: se aplica al comprobante seleccionado; lo que falte queda
                          pendiente en ese comprobante.
                        </p>
                      )}
                    </>
                  )}
                </>
              )}

              {usarSaldoAFavor && montoNum > 0.005 && montoEfectivo <= 0.005 ? (
                <p
                  className="bg-teal-tint rounded-[14px] px-4 py-3 text-sm"
                  style={{ color: 'var(--primary)' }}
                >
                  Cubierto por completo con saldo a favor — no hace falta ninguna forma de pago.
                </p>
              ) : (
                <>
                  <div className="border-line-faint border-t pt-3">
                    <p className="text-ink-muted/85 mb-2 text-xs font-semibold">Formas de pago</p>
                    <FormasDePago
                      formas={formas}
                      setFormas={setFormas}
                      montoAPagar={montoEfectivo.toFixed(2)}
                      tarjetaGuardada={tarjetaGuardada}
                      tiposPermitidos={tiposPermitidos}
                    />
                  </div>

                  <div
                    className={`flex items-center justify-between rounded-[14px] px-4 py-3 ${
                      cuadra ? 'bg-foam' : 'bg-warning-bg'
                    }`}
                  >
                    <span className="text-ink-muted text-sm font-medium">Cargado</span>
                    <span className="text-ink text-sm font-bold">
                      {fmtMoney(totalCargado)}
                      {!cuadra && (
                        <span className="text-warning ml-2 text-xs font-normal">
                          ≠ {fmtMoney(montoEfectivo)}
                        </span>
                      )}
                    </span>
                  </div>
                </>
              )}
            </>
          )}

          {error && <p className="text-danger text-sm">{error}</p>}
        </div>

        {/* Footer */}
        <div className="border-line-soft border-t p-6">
          <div className="flex gap-3">
            {step === 'comprobantes' && (
              <>
                <button
                  onClick={() => {
                    setStep('socio');
                    setError(null);
                  }}
                  className="border-line-strong text-nav-ink hover:bg-teal-wash flex-1 rounded-full border bg-white py-2.5 text-sm font-medium transition"
                >
                  Atrás
                </button>
                {/* Sin selección también se puede continuar: cobranza sin
                    comprobante = adelanto (saldo a favor). */}
                <button
                  onClick={irAPago}
                  className="flex-1 rounded-full py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: 'var(--primary)' }}
                >
                  {selected.size === 0 ? 'Continuar sin comprobantes' : 'Continuar'}
                </button>
              </>
            )}
            {step === 'pago' && (
              <>
                <button
                  onClick={() => {
                    setStep('comprobantes');
                    setError(null);
                  }}
                  className="border-line-strong text-nav-ink hover:bg-teal-wash flex-1 rounded-full border bg-white py-2.5 text-sm font-medium transition"
                >
                  Atrás
                </button>
                <button
                  onClick={handleRegistrar}
                  disabled={isPending || !pagoValido}
                  className="flex-1 rounded-full py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: 'var(--primary)' }}
                >
                  {isPending ? 'Guardando...' : 'Registrar cobranza'}
                </button>
              </>
            )}
            {step === 'socio' && (
              <button
                onClick={onClose}
                className="border-line-strong text-nav-ink hover:bg-teal-wash flex-1 rounded-full border bg-white py-2.5 text-sm font-medium transition"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      {children}
    </div>
  );
}
