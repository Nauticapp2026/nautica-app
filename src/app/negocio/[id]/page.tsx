import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, MapPin, MessageCircle, Navigation } from 'lucide-react';

import { APP_URL } from '@/lib/seo';
import { getNegocioPublico } from '@/lib/marketplace/negocio-publico';
import {
  mensajeWhatsAppNegocio,
  urlComoLlegar,
  urlNegocio,
  urlWhatsApp,
} from '@/lib/marketplace/publicacion';

import { Carpetas } from './carpetas';
import { Galeria } from './galeria';
import { TarjetaEmbarcacion } from './tarjeta-embarcacion';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Promise<{ id: string }>;

/** Un id que no es UUID haría explotar la query; se corta antes y es 404. */
async function cargar(params: Params) {
  const { id } = await params;
  if (!UUID.test(id)) return null;
  return getNegocioPublico(id);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const n = await cargar(params);
  if (!n) return { title: 'Negocio no disponible · NauticApp' };

  // Lo que se ve al pegar el link en WhatsApp: nombre, descripción y portada.
  const descripcion =
    n.descripcion?.slice(0, 200) || [n.categoria, n.ubicacion].filter(Boolean).join(' · ');

  return {
    title: `${n.nombre} · ${n.categoria} · NauticApp`,
    description: descripcion,
    openGraph: {
      title: `${n.nombre} — ${n.categoria}`,
      description: descripcion,
      type: 'website',
      url: urlNegocio(n.id, APP_URL),
      images: n.imagenes.length > 0 ? [{ url: n.imagenes[0] }] : undefined,
    },
  };
}

export default async function NegocioPublicoPage({ params }: { params: Params }) {
  const n = await cargar(params);
  if (!n) notFound();

  const whatsapp = urlWhatsApp(
    n.telefono,
    mensajeWhatsAppNegocio(
      { nombreServicio: n.nombre, proveedorEmpresa: n.proveedorEmpresa },
      urlNegocio(n.id, APP_URL),
    ),
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="text-primary text-sm font-semibold">
        NauticApp
      </Link>

      {n.imagenes.length > 0 && (
        <div className="mt-4">
          <Galeria imagenes={n.imagenes} nombre={n.nombre} />
        </div>
      )}

      <div className="rounded-card shadow-marea mt-4 bg-white p-5">
        <span className="bg-teal-tint text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
          {n.categoria}
        </span>

        <h1 className="text-ink mt-3 text-2xl font-bold">{n.nombre}</h1>

        {n.descripcion && (
          <p className="text-ink mt-3 text-sm whitespace-pre-line">{n.descripcion}</p>
        )}

        {n.horarios && (
          <p className="text-ink mt-4 flex items-start gap-1.5 text-sm">
            <Clock className="text-ink-muted mt-0.5 h-4 w-4 shrink-0" />
            <span className="whitespace-pre-line">{n.horarios}</span>
          </p>
        )}

        {n.ubicacion && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-ink-muted flex items-center gap-1.5 text-sm">
              <MapPin className="h-4 w-4 shrink-0" />
              {n.ubicacion}
            </p>
            <a
              href={urlComoLlegar(n.ubicacion)}
              target="_blank"
              rel="noreferrer"
              className="text-primary flex items-center gap-1.5 text-sm font-semibold underline"
            >
              <Navigation className="h-4 w-4" />
              Cómo llegar
            </a>
          </div>
        )}

        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          className="bg-primary hover:bg-primary-hover mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
        >
          <MessageCircle className="h-4 w-4" />
          Escribir por WhatsApp
        </a>
      </div>

      {n.esAstillero && n.destacadas.length > 0 && (
        <section className="mt-6">
          <h2 className="text-primary text-sm font-bold">Destacadas</h2>
          <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
            {n.destacadas.map((e) => (
              <TarjetaEmbarcacion key={e.id} e={e} className="w-64 shrink-0 snap-start" />
            ))}
          </div>
        </section>
      )}

      {n.esAstillero && (
        <section className="mt-6">
          <h2 className="text-primary text-sm font-bold">En venta y alquiler</h2>
          <Carpetas embarcaciones={n.embarcaciones} />
        </section>
      )}

      <p className="text-ink-muted mt-6 text-center text-xs">
        Negocio del directorio de NauticApp. NauticApp no participa de las operaciones ni verifica
        lo publicado.
      </p>
    </main>
  );
}
