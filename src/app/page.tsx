import { redirect } from 'next/navigation';
import { getCurrentUser, getPostLoginRedirect } from '@/lib/auth/session';
import { Header } from '@/components/landing-v2/header';
import { Hero } from '@/components/landing-v2/hero';
import { Recorrido } from '@/components/landing-v2/recorrido';
import { ComoFunciona } from '@/components/landing-v2/como-funciona';
import { GestionFeatures } from '@/components/landing-v2/gestion-features';
import { Navega } from '@/components/landing-v2/navega';
// import { Ecosistema } from '@/components/landing-v2/ecosistema'; // oculto momentáneamente (Ecosistema Nautishop + Sumá tu negocio)
import { Pricing } from '@/components/landing-v2/pricing';
import { PorQue } from '@/components/landing-v2/por-que';
import { Footer } from '@/components/landing-v2/footer';
import { WhatsappFlotante } from '@/components/landing-v2/whatsapp-flotante';

import './v2/v2.css';

// El estilo de la landing cuelga de la clase `.v2` (ver v2/v2.css), así que el
// wrapper va acá y no en el layout raíz: no afecta a ninguna otra ruta.
export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(await getPostLoginRedirect());

  return (
    <div className="v2">
      <Header />
      <main>
        <Hero dosEntradas />
        <ComoFunciona linkSocio="/v2/socio" />
        {/* Resta el aire de abajo de ComoFunciona: ese aire separaba de otra sección. */}
        <div className="-mt-12 md:-mt-28">
          <Recorrido />
        </div>
        <GestionFeatures />
        <Navega />
        {/* <Ecosistema /> — oculto momentáneamente (Ecosistema Nautishop + Sumá tu negocio) */}
        <Pricing />
        <PorQue />
      </main>
      <Footer />
      <WhatsappFlotante />
    </div>
  );
}
