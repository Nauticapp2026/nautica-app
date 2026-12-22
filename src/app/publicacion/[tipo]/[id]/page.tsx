import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Anchor, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

import { APP_URL } from '@/lib/seo';
import {
  esTipoPublicacion,
  mensajeWhatsAppPublicacion,
  urlPublicacion,
  urlWhatsApp,
} from '@/lib/marketplace/publicacion';
import { getPublicacionPublica } from '@/lib/marketplace/publicacion-publica';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Promise<{ tipo: string; id: string }>;

/**
 * Un id que no es UUID haría explotar la query en Postgres; se corta antes y
 * se responde 404, que es lo que corresponde a un link inventado.
 */
async function cargar(params: Params) {
  const { tipo, id } = await params;
  if (!esTipoPublicacion(tipo) || !UUID.test(id)) return null;
  return getPublicacionPublica(tipo, id);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const pub = await cargar(params);
  if (!pub) return { title: 'Publicación no disponible · NauticApp' };

  // Esto es lo que se ve al pegar el link en WhatsApp: título, precio y foto.
  const descripcion =
    pub.descripcion?.trim().slice(0, 200) ||
    [pub.etiquetaTipo, pub.operacion, pub.ubicacion].filter(Boolean).join(' · ');

  return {
    title: `${pub.titulo} · ${pub.precio} · NauticApp`,
    description: descripcion,
    openGraph: {
      title: `${pub.titulo} — ${pub.precio}`,
      description: descripcion,
      type: 'website',
      url: `${APP_URL}/publicacion/${pub.tipo}/${pub.id}`,
      images: pub.imagenes.length > 0 ? [{ url: pub.imagenes[0] }] : undefined,
    },
  };
}

export default async function PublicacionPublicaPage({ params }: { params: Params }) {
  const pub = await cargar(params);
  if (!pub) notFound();

  const { whatsapp, telefono, email } = pub.contacto;
  const soloDigitos = (n: string) => n.replace(/\D/g, '');
  // Texto exacto pedido por el cliente; el link es el de esta misma publicación.
  const mensajeWhatsApp = mensajeWhatsAppPublicacion(
    pub.titulo,
    urlPublicacion(pub.tipo, pub.id, APP_URL),
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="text-primary text-sm font-semibold">
        NauticApp
      </Link>

      {/* Fotos */}
      {pub.imagenes.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="bg-foam rounded-card shadow-marea overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pub.imagenes[0]}
              alt={pub.titulo}
              className="max-h-[420px] w-full object-cover"
            />
          </div>
          {pub.imagenes.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {pub.imagenes.slice(1, 9).map((url) => (
                <div key={url} className="bg-foam aspect-square overflow-hidden rounded-[12px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Encabezado */}
      <div className="rounded-card shadow-marea mt-4 bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-teal-tint text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
            {pub.etiquetaTipo}
          </span>
          <span className="bg-teal-tint text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
            {pub.operacion}
          </span>
          {pub.vendedor && (
            <span className="bg-teal-tint text-primary rounded-full px-2.5 py-1 text-xs font-semibold">
              {pub.vendedor}
            </span>
          )}
        </div>

        <h1 className="text-ink mt-3 text-2xl font-bold">{pub.titulo}</h1>
        <p className="text-primary mt-1 text-xl font-bold">{pub.precio}</p>

        {pub.ubicacion && (
          <p className="text-ink-muted mt-2 flex items-center gap-1.5 text-sm">
            <MapPin className="h-4 w-4" />
            {pub.ubicacion}
          </p>
        )}

        {pub.descripcion && (
          <p className="text-ink mt-4 text-sm whitespace-pre-line">{pub.descripcion}</p>
        )}
      </div>

      {/* Ficha */}
      {pub.fichas.length > 0 && (
        <div className="rounded-card shadow-marea mt-4 bg-white p-5">
          <h2 className="text-primary text-sm font-bold">Características</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {pub.fichas.map((f) => (
              <div
                key={f.label}
                className="border-line-faint flex justify-between gap-4 border-b py-2"
              >
                <dt className="text-ink-muted text-sm">{f.label}</dt>
                <dd className="text-ink text-right text-sm font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Embarcación nueva en venta: garantía y entrega, en vez de papeles */}
      {pub.garantiaEntrega && pub.garantiaEntrega.length > 0 && (
        <div className="rounded-card shadow-marea mt-4 bg-white p-5">
          <h2 className="text-primary text-sm font-bold">Garantía y entrega</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {pub.garantiaEntrega.map((f) => (
              <div
                key={f.label}
                className="border-line-faint flex justify-between gap-4 border-b py-2"
              >
                <dt className="text-ink-muted text-sm">{f.label}</dt>
                <dd className="text-ink text-right text-sm font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {pub.videoUrl && (
        <div className="rounded-card shadow-marea mt-4 bg-white p-5">
          <h2 className="text-primary text-sm font-bold">Video</h2>
          <a
            href={pub.videoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary mt-2 block text-sm break-all underline"
          >
            {pub.videoUrl}
          </a>
        </div>
      )}

      {/* Contacto */}
      <div className="rounded-card shadow-marea mt-4 bg-white p-5">
        <h2 className="text-primary text-sm font-bold">Contacto</h2>
        {whatsapp || telefono || email ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {whatsapp && (
              <a
                href={urlWhatsApp(whatsapp, mensajeWhatsApp)}
                target="_blank"
                rel="noreferrer"
                className="bg-primary hover:bg-primary-hover flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
            {telefono && (
              <a
                href={`tel:${soloDigitos(telefono)}`}
                className="border-line-strong text-nav-ink hover:bg-teal-wash flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"
              >
                <Phone className="h-4 w-4" />
                {telefono}
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="border-line-strong text-nav-ink hover:bg-teal-wash flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"
              >
                <Mail className="h-4 w-4" />
                {email}
              </a>
            )}
          </div>
        ) : (
          <p className="text-ink-muted mt-2 text-sm">
            Quien publicó no dejó datos de contacto. Escribile desde la app de NauticApp.
          </p>
        )}
      </div>

      {pub.astillero && (
        <div className="rounded-card shadow-marea mt-4 bg-white p-5">
          <h2 className="text-primary text-sm font-bold">Vendedor</h2>
          <Link
            href={`/negocio/${pub.astillero.id}`}
            className="border-line-strong text-nav-ink hover:bg-teal-wash mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"
          >
            <Anchor className="h-4 w-4" />
            Ver astillero
          </Link>
        </div>
      )}

      <p className="text-ink-muted mt-6 text-center text-xs">
        Publicación de un usuario de NauticApp. NauticApp no participa de la operación ni verifica
        lo publicado.
      </p>
    </main>
  );
}
