import { permanentRedirect } from 'next/navigation';

// La página del socio vive en /socio (indexable). Esta dirección quedó de cuando
// era un borrador: se mantiene para que los enlaces viejos no se rompan.
export default function SocioV2() {
  permanentRedirect('/socio');
}
