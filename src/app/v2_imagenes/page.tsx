import Image from 'next/image';
import { Download } from 'lucide-react';

import { NOINDEX } from '@/lib/seo';

export const metadata = { ...NOINDEX, title: 'Placas de la app · NauticApp' };

const placas = [
  { n: 1, titulo: 'Tu club, en tu celular' },
  { n: 2, titulo: 'Informá tu salida' },
  { n: 3, titulo: 'Entrá con tu QR' },
  { n: 4, titulo: 'Invitá a quien quieras' },
  { n: 5, titulo: 'Mirá el río antes de salir' },
];

// Placas para la ficha de la app en Google Play y App Store: 1080 × 1920 px (9:16).
// Las pantallas son maquetas ilustrativas; se reemplazan por capturas reales de la app.
export default function ImagenesApp() {
  return (
    <main className="min-h-screen bg-[#eef5f2] px-4 py-12 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0b2f35] md:text-4xl">
          Placas de la app
        </h1>
        <p className="mt-3 max-w-2xl text-base font-medium text-[#175861]">
          Cinco placas de 1080 × 1920 px para la ficha de Google Play y App Store. Tocá una para
          abrirla en tamaño completo o descargala.
        </p>

        <ul className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
          {placas.map(({ n, titulo }) => (
            <li key={n} className="flex flex-col gap-3">
              <a
                href={`/placas-app/placa-${n}.png`}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-2xl shadow-lg ring-1 ring-[#0b2f35]/10 transition-transform duration-300 hover:-translate-y-1"
              >
                <Image
                  src={`/placas-app/placa-${n}.png`}
                  alt={titulo}
                  width={1080}
                  height={1920}
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="h-auto w-full"
                />
              </a>
              <a
                href={`/placas-app/placa-${n}.png`}
                download={`nauticapp-placa-${n}.png`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#175861] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b2f35]"
              >
                <Download className="size-4" aria-hidden />
                Placa {n}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
