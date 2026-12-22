'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';

import {
  cambiarEstadoPublicacionAction,
  eliminarPublicacionAction,
  renovarPublicacionAction,
} from '@/app/actions/nautishop';
import { EmptyState } from '@/components/shared/empty-state';
import { botonPrimario, botonSecundario, useAccion } from '@/components/shared/form-ui';
import type { MiAstillero } from '@/lib/marketplace/mi-astillero';
import type { TipoPublicacion } from '@/lib/marketplace/publicacion';

export type FilaPublicacion = {
  tipo: TipoPublicacion;
  id: string;
  titulo: string;
  tipoLabel: string;
  operacion: string;
  operacionLabel: string;
  precioTexto: string;
  zona: string;
  estado: string;
  venceEl: string;
  vencida: boolean;
  imagen: string | null;
  editable: boolean;
};

const botonPeligro =
  'inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60';

const pill = (activa: boolean) =>
  `rounded-full border px-4 py-2 text-sm font-medium transition ${
    activa
      ? 'bg-deep border-deep text-white'
      : 'border-line-strong text-nav-ink hover:bg-teal-wash bg-white'
  }`;

const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date(iso));

export function NautishopClient({
  filas,
  astillero,
}: {
  filas: FilaPublicacion[];
  astillero: MiAstillero | null;
}) {
  const [tab, setTab] = useState<TipoPublicacion>('embarcacion');
  const embarcaciones = filas.filter((f) => f.tipo === 'embarcacion');
  const propiedades = filas.filter((f) => f.tipo === 'propiedad');
  const visibles = tab === 'embarcacion' ? embarcaciones : propiedades;

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">NautiShop</h1>
          <p className="page-subtitle mt-1">
            Publicá embarcaciones, motores, trailers y propiedades, igual que desde la app.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/nautishop/embarcacion/nueva" className={botonPrimario}>
            <span className="inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              Publicar embarcación
            </span>
          </Link>
          <Link href="/nautishop/propiedad/nueva" className={botonSecundario}>
            <span className="inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              Publicar propiedad
            </span>
          </Link>
        </div>
      </div>

      <div className="text-ink-muted space-y-1 text-sm">
        <p>
          Lo que publiques queda a tu nombre y sale al instante en NautiShop, sin aprobación previa.
          Dura 90 días y lo ves también en &quot;Mis publicaciones&quot; de tu app.
        </p>
        {astillero && (
          <p>
            Tenés un astillero registrado ({astillero.nombre}): tus embarcaciones se publican como
            Astillero y salen en tu perfil
            {astillero.publicarEnNautishop ? ' y también en NautiShop' : ''}.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('embarcacion')}
          className={pill(tab === 'embarcacion')}
        >
          Embarcaciones ({embarcaciones.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('propiedad')}
          className={pill(tab === 'propiedad')}
        >
          Propiedades ({propiedades.length})
        </button>
      </div>

      {visibles.length === 0 ? (
        <div className="rounded-card shadow-marea bg-white">
          <EmptyState
            icon={<ShoppingBag className="h-7 w-7 opacity-40" />}
            text={
              tab === 'embarcacion'
                ? 'Todavía no publicaste ninguna embarcación.'
                : 'Todavía no publicaste ninguna propiedad.'
            }
            description="Empezá con el botón de arriba."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {visibles.map((f) => (
            <TarjetaPublicacion key={`${f.tipo}-${f.id}`} f={f} />
          ))}
        </div>
      )}
    </div>
  );
}

function TarjetaPublicacion({ f }: { f: FilaPublicacion }) {
  const { pending, ejecutar } = useAccion();
  const [confirmando, setConfirmando] = useState(false);

  const vendida = f.estado === 'vendida';
  const pausada = f.estado === 'pausada';
  const vencida = f.vencida && f.estado === 'activa';
  const esVenta = f.operacion === 'venta';
  const visible = f.estado === 'activa' && !f.vencida;

  const estado = vencida
    ? { texto: 'Vencida', cls: 'bg-warning-bg text-warning' }
    : vendida
      ? { texto: esVenta ? 'Vendida' : 'Alquilada', cls: 'bg-teal-tint text-ink-muted' }
      : pausada
        ? { texto: 'Pausada', cls: 'bg-warning-bg text-warning' }
        : { texto: 'Activa', cls: 'bg-success-bg text-success' };

  const cambiar = (nuevo: 'activa' | 'pausada' | 'vendida', ok: string) =>
    ejecutar(() => cambiarEstadoPublicacionAction(f.tipo, f.id, nuevo), ok);

  return (
    <section className="rounded-card shadow-marea bg-white p-4 md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="bg-foam h-20 w-20 shrink-0 overflow-hidden rounded-[12px]">
            {f.imagen && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.imagen} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-ink truncate text-base font-bold">{f.titulo}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${estado.cls}`}>
                {estado.texto}
              </span>
            </div>
            <p className="text-ink-muted mt-1 text-sm">
              {f.tipoLabel} · {f.operacionLabel}
              {f.zona ? ` · ${f.zona}` : ''}
            </p>
            <p className="text-ink mt-0.5 text-sm font-semibold">{f.precioTexto}</p>
            <p className="text-ink-muted mt-0.5 text-xs">
              {vencida
                ? `Venció el ${fechaCorta(f.venceEl)}: ya no se ve en NautiShop. Renovala para volver a mostrarla.`
                : `Vence el ${fechaCorta(f.venceEl)}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {visible && (
            <a
              href={`/publicacion/${f.tipo}/${f.id}`}
              target="_blank"
              rel="noreferrer"
              className={`${botonSecundario} inline-flex items-center gap-1.5`}
            >
              <ExternalLink className="h-4 w-4" />
              Ver
            </a>
          )}
          {f.editable ? (
            <Link
              href={`/nautishop/${f.tipo}/${f.id}`}
              className={`${botonSecundario} inline-flex items-center gap-1.5`}
            >
              <Pencil className="h-4 w-4" />
              Editar
            </Link>
          ) : null}
        </div>
      </div>

      {!f.editable && (
        <p className="text-ink-muted mt-3 text-xs">
          Esta publicación se creó con una versión vieja de la app: solo se puede editar desde la
          app.
        </p>
      )}

      <div className="border-line-faint mt-4 flex flex-wrap gap-2 border-t pt-4">
        {vencida && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              ejecutar(
                () => renovarPublicacionAction(f.tipo, f.id),
                'Listo: sigue activa 90 días más.',
              )
            }
            className={botonPrimario}
          >
            Renovar 90 días
          </button>
        )}
        {!vendida && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              pausada
                ? cambiar('activa', 'Publicación reactivada.')
                : cambiar('pausada', 'Publicación pausada: no se ve en NautiShop.')
            }
            className={botonSecundario}
          >
            {pausada ? 'Reactivar' : 'Pausar'}
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            vendida
              ? cambiar('activa', 'Publicación activa de nuevo.')
              : cambiar('vendida', esVenta ? 'Marcada como vendida.' : 'Marcada como alquilada.')
          }
          className={botonSecundario}
        >
          {vendida ? 'Volver a publicar' : esVenta ? 'Marcar vendida' : 'Marcar alquilada'}
        </button>
        {!confirmando && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirmando(true)}
            className={botonPeligro}
          >
            <Trash2 className="h-4 w-4" />
            Eliminar
          </button>
        )}
      </div>

      {confirmando && (
        <div className="bg-foam mt-4 flex flex-col gap-3 rounded-[12px] p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink text-sm">
            ¿Eliminar &quot;{f.titulo}&quot;? No se puede deshacer. Si solo querés que no se vea,
            usá &quot;Pausar&quot;.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmando(false)}
              className={botonSecundario}
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                ejecutar(
                  () => eliminarPublicacionAction(f.tipo, f.id),
                  'Publicación eliminada.',
                  () => setConfirmando(false),
                )
              }
              className={botonPeligro}
            >
              Sí, eliminar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
