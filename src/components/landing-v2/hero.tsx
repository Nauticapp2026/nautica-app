import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Building2, ChevronDown, Smartphone } from 'lucide-react';

import { DownloadAppButton, IconoAndroid, IconoApple } from './download-app-button';
import { SplitWords } from './motion';

// `dosEntradas`: variante de prueba (solo /v2) con dos tarjetas, club y socio.
export function Hero({ dosEntradas = false }: { dosEntradas?: boolean }) {
  return (
    <section className="relative isolate flex min-h-[82svh] items-center overflow-hidden bg-[#0b2f35] text-white">
      {/* Foto de respaldo: se ve mientras carga el video, si falla, o con "reducir movimiento". */}
      <Image
        src="/landing/hero-vuelo-poster.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="v2-hero-bg object-cover"
      />
      <video
        className="v2-hero-video absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/landing/hero-vuelo-poster.jpg"
        aria-hidden
      >
        <source src="/landing/hero-vuelo.mp4" type="video/mp4" />
      </video>
      {/* Velo más liviano que antes para que se vean las camas y amarras; el texto sigue legible. */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b2f35]/75 via-[#0b2f35]/45 to-[#0b2f35]/80" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-28 pb-16 md:px-8 md:pb-16">
        <h1 className="max-w-4xl text-5xl leading-[1.02] font-extrabold tracking-tight text-balance md:text-7xl lg:text-[5.5rem]">
          <SplitWords text="Digitalizamos" />
          <br />
          <SplitWords text="la experiencia" />
          <br />
          <span className="text-[#ABC2B3]">
            <SplitWords text="náutica" />
          </span>
        </h1>

        <p
          className="v2-rise mt-8 max-w-2xl text-lg leading-relaxed font-medium text-white/90 md:text-xl"
          style={{ '--v2-delay': '1.1s' } as React.CSSProperties}
        >
          La plataforma definitiva para administrar clubes náuticos y potenciar la vida en el río.
          Tecnología para el club. Confort para quienes navegan.
        </p>

        {dosEntradas ? (
          <div
            className="v2-rise mt-10 grid max-w-3xl gap-3 md:grid-cols-2"
            style={{ '--v2-delay': '1.35s' } as React.CSSProperties}
          >
            <div className="flex flex-col rounded-3xl bg-[#ABC2B3] p-5 text-[#0b2f35] shadow-xl">
              <span className="flex w-fit items-center gap-2 text-xs font-bold tracking-wide uppercase">
                <Building2 className="size-4" aria-hidden />
                Soy un club náutico
              </span>
              <p className="mt-2 text-sm leading-snug font-medium text-[#0b2f35]/80">
                Administrá amarras, socios y cobros desde la web.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link
                  href="/onboarding"
                  className="v2-btn bg-[#0b2f35] text-white hover:bg-[#175861]"
                >
                  Registrá tu club
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/login"
                  className="text-sm font-semibold underline underline-offset-4 hover:opacity-70"
                >
                  Ya tengo cuenta
                </Link>
              </div>
            </div>

            <div className="flex flex-col rounded-3xl border border-white/30 bg-white/10 p-5 shadow-xl backdrop-blur-md">
              <span className="flex w-fit items-center gap-2 text-xs font-bold tracking-wide uppercase">
                <Smartphone className="size-4" aria-hidden />
                Soy socio o usuario
              </span>
              <p className="mt-2 text-sm leading-snug font-medium text-white/85">
                Tu club en el celular: bajate la app, no hace falta nada más.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href="https://apps.apple.com/app/id6772193507"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-[#0b2f35] transition-colors hover:bg-[#ABC2B3]"
                >
                  <IconoApple />
                  iOS
                </a>
                <a
                  href="https://play.google.com/store/apps/details?id=studio.cambalache.nauticaappmobile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-[#0b2f35] transition-colors hover:bg-[#ABC2B3]"
                >
                  <IconoAndroid />
                  Android
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="v2-rise mt-10 flex flex-col gap-3 sm:flex-row"
            style={{ '--v2-delay': '1.35s' } as React.CSSProperties}
          >
            <Link href="/onboarding" className="v2-btn bg-[#ABC2B3] text-[#0b2f35] hover:bg-white">
              Registrá tu club
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <DownloadAppButton className="v2-btn border border-white/40 text-white hover:bg-white/10" />
          </div>
        )}
      </div>

      <div
        className="v2-rise absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 md:block"
        style={{ '--v2-delay': '2s' } as React.CSSProperties}
      >
        <ChevronDown className="v2-cue size-6 text-white/70" aria-hidden />
      </div>
    </section>
  );
}
