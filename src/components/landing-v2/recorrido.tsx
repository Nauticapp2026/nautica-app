'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Reveal } from './motion';

type Pin = { x: number; y: number; title: string; text: string };
type Escena = { id: string; tab: string; src: string; alt: string; pins: Pin[] };

const escenas: Escena[] = [
  {
    id: 'marina',
    tab: 'En el agua',
    src: '/landing/marina-aerea.jpg',
    alt: 'Vista aérea de la marina de un club náutico con embarcaciones amarradas',
    pins: [
      {
        x: 38,
        y: 60,
        title: 'Amarras y camas',
        text: 'Cada espacio del club, ocupado o libre, con su socio y su cobro.',
      },
      {
        x: 52,
        y: 46,
        title: 'Estado de embarcaciones',
        text: 'Qué barco está en el agua, cuál salió y cuál volvió.',
      },
      {
        x: 78,
        y: 68,
        title: 'Portería y acceso',
        text: 'Ingresos, invitados y salidas registrados desde la app.',
      },
    ],
  },
  {
    id: 'guarderia',
    tab: 'En la guardería',
    src: '/landing/guarderia-nave.jpg',
    alt: 'Interior de una guardería náutica con embarcaciones en estantes',
    pins: [
      {
        x: 26,
        y: 44,
        title: 'Cada barco, en su lugar',
        text: 'Ubicación de cada embarcación en la nave, siempre actualizada.',
      },
      {
        x: 62,
        y: 70,
        title: 'Tareas del operario',
        text: 'Lo que hay que hacer hoy, asignado y visible en tiempo real.',
      },
      {
        x: 88,
        y: 34,
        title: 'Pedidos de los socios',
        text: 'Lo que el socio pide desde la app llega directo al equipo.',
      },
    ],
  },
];

export function Recorrido() {
  const [escena, setEscena] = useState(0);
  const [pin, setPin] = useState(0);
  const actual = escenas[escena];
  const activo = actual.pins[pin];

  return (
    <section className="bg-white pt-12 pb-4 md:pt-16">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal className="text-center">
          <h2 className="text-3xl leading-[1.08] font-normal tracking-tight text-[#0b2f35] md:text-5xl">
            Tu club, <span className="font-extrabold text-[#175861]">de punta a punta.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-[#175861] md:text-lg">
            Del agua a la guardería, todo lo que pasa en el club queda registrado.
          </p>
        </Reveal>

        <div className="mt-8 flex justify-center gap-2">
          {escenas.map((e, i) => (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                setEscena(i);
                setPin(0);
              }}
              aria-pressed={i === escena}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-300 ${
                i === escena
                  ? 'bg-[#0b2f35] text-white'
                  : 'bg-[#eef5f2] text-[#175861] hover:bg-[#ABC2B3]'
              }`}
            >
              {e.tab}
            </button>
          ))}
        </div>

        <Reveal direction="zoom" className="mt-6">
          <div className="relative aspect-[5/8] w-full overflow-hidden rounded-[2rem] bg-[#0b2f35] shadow-[0_40px_60px_-30px_rgb(11_47_53/0.5)] md:aspect-[16/8]">
            {escenas.map((e, i) => (
              <Image
                key={e.id}
                src={e.src}
                alt={e.alt}
                fill
                sizes="(max-width: 1152px) 100vw, 1152px"
                className={`v2-kenburns object-cover transition-opacity duration-700 ${
                  i === escena ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b2f35]/70 via-transparent to-transparent" />

            {actual.pins.map((p, i) => (
              <button
                key={p.title}
                type="button"
                aria-label={p.title}
                onMouseEnter={() => setPin(i)}
                onFocus={() => setPin(i)}
                onClick={() => setPin(i)}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                <span
                  className={`relative flex size-8 items-center justify-center rounded-full border-2 border-white shadow-lg transition-all duration-300 md:size-10 ${
                    i === pin ? 'v2-pulse scale-110 bg-[#ABC2B3]' : 'bg-[#175861] hover:scale-110'
                  }`}
                >
                  <span
                    className={`size-2.5 rounded-full ${i === pin ? 'bg-[#0b2f35]' : 'bg-white'}`}
                  />
                </span>
              </button>
            ))}

            <div
              key={`${escena}-${pin}`}
              className="v2-rise absolute right-3 bottom-3 left-3 rounded-2xl bg-[#0b2f35]/85 p-4 text-white backdrop-blur-sm md:right-auto md:bottom-6 md:left-6 md:max-w-sm md:p-5"
            >
              <p className="text-base font-semibold md:text-lg">{activo.title}</p>
              <p className="mt-1 text-sm leading-snug text-white/85">{activo.text}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
