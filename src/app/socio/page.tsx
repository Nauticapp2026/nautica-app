import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CloudSun,
  QrCode,
  Ship,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { Footer } from '@/components/landing-v2/footer';
import { Header } from '@/components/landing-v2/header';
import { IconoAndroid, IconoApple } from '@/components/landing-v2/download-app-button';
import { Reveal } from '@/components/landing-v2/motion';
import { WhatsappFlotante } from '@/components/landing-v2/whatsapp-flotante';
import { APP_URL } from '@/lib/seo';

const DESCRIPCION =
  'Informá tu salida, entrá con QR, invitá gente y seguí tu embarcación desde el celular. Bajá la app de NauticApp para iOS y Android.';

export const metadata: Metadata = {
  title: 'NauticApp para socios: tu club náutico en el celular',
  description: DESCRIPCION,
  alternates: { canonical: `${APP_URL}/socio` },
  openGraph: {
    title: 'NauticApp para socios: tu club náutico en el celular',
    description: DESCRIPCION,
    url: `${APP_URL}/socio`,
    siteName: 'NauticApp',
    locale: 'es_AR',
    type: 'website',
  },
};

const APP_STORE_URL = 'https://apps.apple.com/app/id6772193507';
const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=studio.cambalache.nauticaappmobile';

const beneficios: { icon: LucideIcon; titulo: string; texto: string }[] = [
  {
    icon: CalendarClock,
    titulo: 'Informar tu salida',
    texto: 'Avisale al club cuándo salís, desde el celular y sin llamar.',
  },
  {
    icon: QrCode,
    titulo: 'Entrar con QR',
    texto: 'Tu código para acceder al club, siempre a mano en la app.',
  },
  {
    icon: Users,
    titulo: 'Invitar gente',
    texto: 'Cargá tus invitados antes de llegar para que la portería ya los espere.',
  },
  {
    icon: Bell,
    titulo: 'Recibir notificaciones',
    texto: 'Las novedades y avisos del club te llegan directo al celular.',
  },
  {
    icon: CloudSun,
    titulo: 'Clima y mareas',
    texto: 'Mirá cómo está el río antes de salir a navegar.',
  },
  {
    icon: Ship,
    titulo: 'Gestionar tu embarcación',
    texto: 'Tu barco, su amarra y tu cuenta, todo en un solo lugar.',
  },
];

function BotonesTienda({ grande = false }: { grande?: boolean }) {
  const base = `flex items-center justify-center gap-2.5 rounded-full font-semibold whitespace-nowrap transition-colors ${
    grande ? 'px-6 py-3.5 text-base' : 'px-6 py-3 text-sm'
  }`;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <a
        href={APP_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} bg-white text-[#0b2f35] hover:bg-[#ABC2B3]`}
      >
        <IconoApple />
        Descargar para iOS
      </a>
      <a
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} border border-white/40 text-white hover:bg-white/10`}
      >
        <IconoAndroid />
        Descargar para Android
      </a>
    </div>
  );
}

// Página para el socio: qué puede hacer con la app y dónde bajarla. Es pública e
// indexable (está en el sitemap); /v2/socio redirige acá.
export default function Socio() {
  return (
    <>
      <Header base="/" />
      <main>
        <section className="relative isolate overflow-hidden bg-[#0b2f35] pt-28 pb-12 text-white md:pt-32 md:pb-14">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 md:grid-cols-2 md:px-8">
            <div>
              <p className="text-sm font-bold tracking-wide text-[#ABC2B3] uppercase">
                Para socios
              </p>
              <h1 className="mt-4 text-5xl leading-[1.02] font-extrabold tracking-tight text-balance md:text-6xl">
                Tu club, <span className="text-[#ABC2B3]">en tu celular.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed font-medium text-white/85 md:text-xl">
                Informá tu salida, entrá con QR, invitá gente y seguí tu embarcación. Todo desde la
                app de NauticApp.
              </p>
              <div className="mt-9">
                <BotonesTienda grande />
              </div>
            </div>

            <Reveal direction="zoom">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] shadow-[0_40px_60px_-30px_rgb(0_0_0/0.6)] md:aspect-[6/5]">
                <Image
                  src="/landing/app-mano.jpg"
                  alt="Socio usando la app NauticApp en el celular"
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-[50%_30%]"
                />
              </div>
            </Reveal>
          </div>
        </section>

        <section className="bg-white py-20 md:py-28">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <Reveal className="text-center">
              <h2 className="text-3xl leading-[1.08] font-normal tracking-tight text-balance text-[#0b2f35] md:text-5xl">
                Todo lo que podés hacer{' '}
                <span className="font-extrabold text-[#175861]">desde la app.</span>
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {beneficios.map(({ icon: Icon, titulo, texto }, i) => (
                <Reveal key={titulo} delay={i * 70} direction="zoom" className="flex">
                  <div className="v2-lift w-full rounded-3xl bg-[#eef5f2] p-6">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-[#175861] text-white">
                      <Icon className="size-6" strokeWidth={1.75} aria-hidden />
                    </span>
                    <p className="mt-5 text-lg font-semibold text-[#0b2f35]">{titulo}</p>
                    <p className="mt-1.5 text-base leading-snug text-[#175861]">{texto}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white pb-20 md:pb-28">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <Reveal direction="zoom">
              <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#175861] p-8 text-center text-white md:p-14">
                <Image
                  src="/landing/navega-lancha.jpg"
                  alt=""
                  fill
                  sizes="(max-width: 1152px) 100vw, 1152px"
                  className="-z-20 object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#175861]/90 via-[#175861]/80 to-[#0b2f35]/90" />
                <h2 className="text-3xl leading-[1.08] font-normal tracking-tight text-balance md:text-5xl">
                  Bajate la app y{' '}
                  <span className="font-extrabold text-[#ABC2B3]">navegá tranquilo.</span>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base font-medium text-white/85 md:text-lg">
                  Disponible para iPhone y Android.
                </p>
                <div className="mt-8 flex justify-center">
                  <BotonesTienda grande />
                </div>
                <p className="mt-8 text-sm text-white/75">
                  ¿Administrás un club?{' '}
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 hover:text-[#ABC2B3]"
                  >
                    Registrá tu club
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsappFlotante />
    </>
  );
}
