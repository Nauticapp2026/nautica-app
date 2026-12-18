'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, Info, Loader2, X } from 'lucide-react';

import { reintentarCobroPaywayAction } from '@/app/actions/payway';
import { formatArgentinaDate } from '@/lib/dates';
import { clasificarRechazoPayway, type CausaRechazoPayway } from './payway-rechazos';
import type { CobroPayway } from './payway-cobros-list';

type ResultadoRetry =
  | { estado: 'reintentando' }
  | { estado: 'ok' }
  | { estado: 'error'; mensaje: string };

function fmtMoney(centavos: number): string {
  return `$${(centavos / 100).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Los cobros rechazados de Payway, agrupados por causa, con reintento en tanda.
 *
 * Diferencia clave con el modal de comprobantes rechazados: acá NO hay nada que
 * editar. La causa está en la tarjeta o en el banco del socio, no en datos
 * nuestros — por eso cada grupo dice si reintentar sirve o si hay que avisarle
 * al socio.
 *
 * El reintento se agrupa POR SOCIO a propósito: reintentarCobroPaywayAction usa
 * el cobro sólo para saber de quién es y vuelve a correr el débito completo del
 * socio para hoy. Si un socio tiene dos cobros rechazados, reintentar los dos
 * dispararía el débito dos veces sobre la misma persona.
 */
export function PaywayRechazadosModal({
  cobros,
  onClose,
}: {
  cobros: CobroPayway[];
  onClose: () => void;
}) {
  const router = useRouter();
  // Arranca vacío: cobrar una tarjeta mueve plata real.
  const [seleccion, setSeleccion] = useState<Set<string>>(() => new Set());
  const [resultados, setResultados] = useState<Record<string, ResultadoRetry>>({});
  const [enviando, setEnviando] = useState(false);

  // Un cobro por socio: el más reciente, que es el que representa su deuda
  // vigente. Los demás del mismo socio se muestran pero no se reintentan aparte.
  const porSocio = useMemo(() => {
    const m = new Map<string, { socioId: string; socioNombre: string; cobros: CobroPayway[] }>();
    for (const c of [...cobros].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
      const g = m.get(c.socioId) ?? {
        socioId: c.socioId,
        socioNombre: c.socioNombre,
        cobros: [],
      };
      g.cobros.push(c);
      m.set(c.socioId, g);
    }
    return m;
  }, [cobros]);

  // Agrupados por causa, usando el rechazo más reciente de cada socio: es el que
  // dice por qué está trabado hoy.
  const grupos = useMemo(() => {
    const m = new Map<
      string,
      {
        causa: CausaRechazoPayway;
        socios: Array<{ socioId: string; socioNombre: string; cobro: CobroPayway; otros: number }>;
      }
    >();
    for (const g of porSocio.values()) {
      const ultimo = g.cobros[0];
      const causa = clasificarRechazoPayway(ultimo.errorMensaje);
      const entry = m.get(causa.id) ?? { causa, socios: [] };
      entry.socios.push({
        socioId: g.socioId,
        socioNombre: g.socioNombre,
        cobro: ultimo,
        otros: g.cobros.length - 1,
      });
      m.set(causa.id, entry);
    }
    return [...m.values()].sort((a, b) => b.socios.length - a.socios.length);
  }, [porSocio]);

  function toggle(socioId: string) {
    setSeleccion((prev) => {
      const next = new Set(prev);
      if (next.has(socioId)) next.delete(socioId);
      else next.add(socioId);
      return next;
    });
  }

  function toggleGrupo(socios: Array<{ socioId: string }>) {
    const elegibles = socios.filter((s) => resultados[s.socioId]?.estado !== 'ok');
    const todos = elegibles.length > 0 && elegibles.every((s) => seleccion.has(s.socioId));
    setSeleccion((prev) => {
      const next = new Set(prev);
      for (const s of elegibles) {
        if (todos) next.delete(s.socioId);
        else next.add(s.socioId);
      }
      return next;
    });
  }

  async function reintentar() {
    const objetivos = [...porSocio.values()].filter(
      (g) => seleccion.has(g.socioId) && resultados[g.socioId]?.estado !== 'ok',
    );
    if (objetivos.length === 0) return;

    const ok = confirm(
      objetivos.length === 1
        ? '¿Reintentar el débito de 1 socio? Si la tarjeta aprueba, se le cobra de verdad.'
        : `¿Reintentar el débito de ${objetivos.length} socios? A los que aprueben se les cobra de verdad.`,
    );
    if (!ok) return;

    setEnviando(true);
    try {
      for (const g of objetivos) {
        setResultados((prev) => ({ ...prev, [g.socioId]: { estado: 'reintentando' } }));
        const res = await reintentarCobroPaywayAction(g.cobros[0].id);
        setResultados((prev) => ({
          ...prev,
          [g.socioId]: res.error ? { estado: 'error', mensaje: res.error } : { estado: 'ok' },
        }));
      }
      router.refresh();
    } finally {
      setEnviando(false);
    }
  }

  const seleccionados = [...porSocio.values()].filter(
    (g) => seleccion.has(g.socioId) && resultados[g.socioId]?.estado !== 'ok',
  ).length;
  const aprobados = Object.values(resultados).filter((r) => r.estado === 'ok').length;
  const fallaron = Object.values(resultados).filter((r) => r.estado === 'error').length;

  return (
    <div className="bg-deep/45 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="rounded-modal flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between p-6 pb-4">
          <div>
            <h2 className="text-deep text-lg font-bold">Cobros rechazados</h2>
            <p className="text-ink-muted/85 mt-0.5 text-sm">
              {porSocio.size} socio{porSocio.size === 1 ? '' : 's'} con el débito trabado, agrupados
              por motivo.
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

        <div className="border-teal-tint bg-teal-tint text-primary mx-6 mt-4 flex gap-2 rounded-[14px] border p-3 text-xs">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            El reintento vuelve a correr el débito del socio con lo que tenga pendiente{' '}
            <span className="font-semibold">hoy</span>, no el monto del cobro que falló. Si el socio
            ya pagó por otro medio, no se le cobra de nuevo. Se reintenta un débito por socio.
          </p>
        </div>

        <div className="space-y-4 overflow-y-auto p-6">
          {grupos.map((g) => (
            <section
              key={g.causa.id}
              className="border-line-soft overflow-hidden rounded-[12px] border"
            >
              <header className="border-line-soft bg-foam border-b px-4 py-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      g.causa.reintentarSirve ? 'text-warning' : 'text-danger'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                      {g.causa.titulo}
                      <span className="bg-danger-bg text-danger ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
                        {g.socios.length}
                      </span>
                      {!g.causa.reintentarSirve && (
                        <span className="bg-teal-tint text-primary ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
                          reintentar no sirve
                        </span>
                      )}
                    </p>
                    <p className="text-ink-muted mt-1 text-xs">{g.causa.queHacer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleGrupo(g.socios)}
                    disabled={enviando}
                    className="border-line-soft hover:bg-teal-wash text-ink-muted ml-auto shrink-0 rounded-[12px] border bg-white px-2 py-1 text-xs font-medium disabled:opacity-50"
                  >
                    Todos
                  </button>
                </div>
              </header>

              <ul className="divide-line-faint divide-y">
                {g.socios.map((s) => {
                  const res = resultados[s.socioId];
                  return (
                    <li key={s.socioId} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <input
                        type="checkbox"
                        className="accent-primary disabled:opacity-30"
                        checked={seleccion.has(s.socioId)}
                        disabled={enviando || res?.estado === 'ok'}
                        onChange={() => toggle(s.socioId)}
                      />
                      <span className="min-w-0 flex-1 truncate" style={{ color: 'var(--ink)' }}>
                        {s.socioNombre}
                        {s.otros > 0 && (
                          <span className="text-ink-muted/60 ml-1.5 text-xs">
                            +{s.otros} intento{s.otros === 1 ? '' : 's'} anterior
                            {s.otros === 1 ? '' : 'es'}
                          </span>
                        )}
                      </span>
                      <span className="text-ink-muted shrink-0">{fmtMoney(s.cobro.monto)}</span>
                      <span className="text-ink-muted/60 w-24 shrink-0 text-xs">
                        {formatArgentinaDate(s.cobro.createdAt)}
                      </span>
                      <span className="w-36 shrink-0 text-right text-xs">
                        {res?.estado === 'reintentando' ? (
                          <span className="text-ink-muted/85 inline-flex items-center gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Cobrando…
                          </span>
                        ) : res?.estado === 'ok' ? (
                          <span className="text-success inline-flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Cobrado
                          </span>
                        ) : res?.estado === 'error' ? (
                          <span className="text-danger" title={res.mensaje}>
                            No se pudo
                          </span>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        {(aprobados > 0 || fallaron > 0) && (
          <div className="border-line-soft bg-foam text-nav-ink mx-6 mb-3 rounded-[14px] border px-3 py-2 text-sm">
            {aprobados > 0 && (
              <span className="text-success font-semibold">{aprobados} cobrado(s). </span>
            )}
            {fallaron > 0 && (
              <span className="text-danger font-semibold">
                {fallaron} no se pudieron — pasá el mouse por el resultado para ver el motivo.
              </span>
            )}
          </div>
        )}

        <div className="border-line-soft flex items-center justify-between gap-3 border-t p-6">
          <p className="text-ink-muted/85 text-xs">
            {seleccionados} socio{seleccionados === 1 ? '' : 's'} seleccionado
            {seleccionados === 1 ? '' : 's'}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={enviando}
              className="border-line-strong text-ink hover:bg-teal-wash rounded-full border bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={reintentar}
              disabled={enviando || seleccionados === 0}
              className="bg-primary hover:bg-primary-hover rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {enviando ? 'Cobrando…' : `Reintentar (${seleccionados})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
