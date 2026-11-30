import Image from 'next/image';
import {
  BriefcaseBusiness,
  CalendarClock,
  Check,
  CloudSun,
  Contact,
  HandCoins,
  IdCard,
  Newspaper,
  ReceiptText,
  Ship,
  Smartphone,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';

import { DownloadAppButton } from './download-app-button';
import { Reveal } from './motion';

const features = [
  'Ventas.',
  'Venta de amarras y camas.',
  'Sistema de roles.',
  'Visualización de tareas en tiempo real.',
  'Estado de embarcaciones.',
  'Comunicación.',
  'Control de ingresos.',
  'Integración de restaurante o buffet.',
  'Notificaciones automáticas.',
];

const administracion = [
  { icon: IdCard, name: 'Personal', text: 'Legajo de cada empleado, con sus documentos.' },
  { icon: Truck, name: 'Proveedores', text: 'Un maestro único con todos los datos fiscales.' },
  {
    icon: ReceiptText,
    name: 'Cuentas a pagar',
    text: 'Facturas y saldos al día, siempre a la vista.',
  },
  {
    icon: HandCoins,
    name: 'Circuito de pagos',
    text: 'Pagos con sus medios y la tesorería actualizada.',
  },
  { icon: Wrench, name: 'Bienes de uso', text: 'Inventario y avisos de mantenimiento preventivo.' },
];

const app = [
  { icon: CalendarClock, text: 'Salida programada' },
  { icon: Users, text: 'Invitados' },
  { icon: Ship, text: 'Mi club' },
  { icon: CloudSun, text: 'Clima' },
  { icon: Contact, text: 'Contactos' },
  { icon: Newspaper, text: 'Novedades' },
];

export function GestionFeatures() {
  return (
    <section className="overflow-hidden bg-[#eef5f2] py-24 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 md:grid-cols-2 md:px-8 lg:gap-20">
        <Reveal direction="zoom">
          <div className="relative aspect-[5/6] w-full overflow-hidden rounded-[2rem] shadow-[0_40px_60px_-30px_rgb(11_47_53/0.5)]">
            <Image
              src="/landing/gestion-features-v2.jpg"
              alt="Panel de gestión de NauticApp en una laptop frente a la marina"
              fill
              className="v2-parallax object-cover object-[50%_45%]"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
        </Reveal>

        <div>
          <Reveal>
            <h2 className="text-3xl leading-[1.08] font-normal tracking-tight text-balance text-[#0b2f35] md:text-5xl">
              Sistema de gestión <span className="font-extrabold">administrativa integral.</span>
            </h2>
          </Reveal>
          <ul className="mt-8 grid gap-x-3 gap-y-0.5 sm:grid-cols-2">
            {features.map((feature, i) => (
              <li key={feature}>
                <Reveal direction="right" delay={i * 50}>
                  <div className="group flex items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors duration-300 hover:bg-white">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#175861] transition-colors duration-500 group-hover:bg-[#669E9D]">
                      <Check className="size-3.5 text-white" strokeWidth={2.5} aria-hidden />
                    </span>
                    <span className="text-[0.95rem] leading-snug font-medium text-[#0b2f35]">
                      {feature}
                    </span>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-6xl px-4 md:mt-20 md:px-8">
        <Reveal>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#175861] text-white">
              <BriefcaseBusiness className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <h3 className="text-2xl font-normal tracking-tight text-[#0b2f35] md:text-3xl">
              Administración
            </h3>
            <span className="rounded-full bg-[#ABC2B3] px-3 py-1 text-xs font-bold tracking-wide text-[#0b2f35] uppercase">
              Nuevo
            </span>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
          {administracion.map(({ icon: Icon, name, text }, i) => (
            <Reveal key={name} delay={i * 80} direction="zoom" className="flex">
              <div className="v2-lift w-full rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#0b2f35]/5">
                <Icon className="size-7 text-[#175861]" strokeWidth={1.75} aria-hidden />
                <p className="mt-4 text-base leading-snug font-semibold text-[#0b2f35]">{name}</p>
                <p className="mt-1.5 text-sm leading-snug text-[#175861]">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-6xl px-4 md:mt-20 md:px-8">
        <Reveal direction="zoom">
          <div className="grid items-center gap-8 rounded-[2rem] bg-[#0b2f35] p-7 text-white md:grid-cols-2 md:gap-12 md:p-12">
            <div>
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#ABC2B3] text-[#0b2f35]">
                <Smartphone className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <h3 className="mt-5 text-3xl leading-[1.08] font-normal tracking-tight md:text-4xl">
                La app para <span className="font-extrabold text-[#ABC2B3]">tus socios.</span>
              </h3>
              <DownloadAppButton className="v2-btn mt-8 bg-[#ABC2B3] text-[#0b2f35] hover:bg-white" />
            </div>
            <ul className="grid grid-cols-2 gap-3">
              {app.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="group flex cursor-default items-center gap-3 rounded-2xl bg-white/10 px-4 py-3.5 text-sm font-medium transition-all duration-300 ease-out hover:-translate-y-1 hover:bg-[#ABC2B3] hover:text-[#0b2f35] hover:shadow-lg"
                >
                  <Icon
                    className="size-5 shrink-0 text-[#ABC2B3] transition-all duration-300 group-hover:scale-110 group-hover:text-[#175861]"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
