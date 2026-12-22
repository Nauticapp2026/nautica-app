import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// Pre-launch gate: muro de Basic Auth para que solo personas autorizadas
// vean el sitio antes del lanzamiento público. Activado por env vars; si
// alguna falta, el gate queda desactivado (kill switch para "destrabar"
// el sitio borrando las vars en Vercel sin deploy).
const REALM = 'NauticApp';

function checkPrelaunchGate(request: NextRequest): 'ok' | 'unauthorized' | 'disabled' {
  const expectedUser = process.env.PRELAUNCH_GATE_USER;
  const expectedPass = process.env.PRELAUNCH_GATE_PASSWORD;

  if (!expectedUser || !expectedPass) return 'disabled';

  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Basic ')) return 'unauthorized';

  try {
    const decoded = atob(auth.slice(6));
    const idx = decoded.indexOf(':');
    if (idx === -1) return 'unauthorized';
    const user = decoded.slice(0, idx);
    const pass = decoded.slice(idx + 1);
    return user === expectedUser && pass === expectedPass ? 'ok' : 'unauthorized';
  } catch {
    return 'unauthorized';
  }
}

export async function middleware(request: NextRequest) {
  // Webhooks y crons llamados desde fuera del browser tienen su propia
  // autenticación (CRON_SECRET, secret en query param). El gate de Basic
  // Auth no aplica para ellos — los rompería.
  // /api/devices: endpoint que consume la app mobile para registrar/eliminar
  // su Expo Push Token. Su propia auth es Bearer JWT de Supabase, no Basic.
  // /api/mareas: endpoint que consume la app mobile para la pantalla Clima
  // > Mareas. Devuelve datos publicos del SHN (no sensibles); no requiere
  // auth y Basic Auth lo romperia.
  // /api/alturas: idem para Clima > Altura de Rios. Devuelve la altura de rios
  // de Prefectura, ya normalizada. Los datos son publicos; el token de ArcGIS
  // queda del lado del server y nunca sale en la respuesta.
  // /api/payway: endpoint que consume la app mobile para que el socio registre
  // su tarjeta de debito automatico. Auth propia: Bearer JWT de Supabase.
  // /api/marineros/notify, /api/lavado/notify, /api/tareas/notify-guardada,
  // /api/tareas/notify-preparada: puentes que consume la app mobile para
  // despachar push transaccionales (marina, solicitud de lavado, tarea guardada,
  // embarcación preparada). Auth propia: Bearer JWT de Supabase. Sin esta
  // excepción el gate los bloquea con 401 y el push nunca sale (la campanita
  // in-app igual llega porque la escribe el trigger).
  // /api/tareas/confirmar-navegando: el socio (mobile) confirma que está
  // navegando en marina → mueve su tarea a 'navegando' (la RLS no se lo permite
  // directo). Auth propia: Bearer JWT; valida que la tarea sea de su salida.
  // /api/facturas/pdf: endpoint que consume la app mobile para regenerar el
  // link fresco del PDF de un comprobante fiscal del socio (el guardado en
  // `archivo` vence). Auth propia: Bearer JWT de Supabase; valida socio_id.
  // /api/reglamento/url: endpoint que consume la app mobile para abrir el PDF del
  // reglamento del club (link firmado). Auth propia: Bearer JWT de Supabase; valida
  // que el usuario sea miembro activo del club dueño del reglamento.
  // /auth/*: páginas puente que abre el mail de Supabase (confirm signup,
  // callback OAuth/OTP/PKCE). El socio que se autorregistra desde mobile
  // llega acá desde el mail — si lo bloqueamos con Basic Auth, no puede
  // confirmar su cuenta. El propio link del mail ya está firmado por
  // Supabase, no necesita gate adicional.
  const { pathname } = request.nextUrl;
  const isPublicAPI =
    pathname.startsWith('/api/cron') ||
    pathname.startsWith('/api/webhooks') ||
    pathname.startsWith('/api/devices') ||
    pathname.startsWith('/api/mareas') ||
    pathname.startsWith('/api/alturas') ||
    pathname.startsWith('/api/payway') ||
    pathname.startsWith('/api/marineros/notify') ||
    pathname.startsWith('/api/lavado/notify') ||
    pathname.startsWith('/api/tareas/notify-guardada') ||
    pathname.startsWith('/api/tareas/notify-preparada') ||
    pathname.startsWith('/api/tareas/confirmar-navegando') ||
    pathname.startsWith('/api/facturas/pdf') ||
    pathname.startsWith('/api/reglamento') ||
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/api/delete-account') ||
    pathname.startsWith('/eliminar-cuenta') ||
    pathname.startsWith('/privacidad') ||
    pathname.startsWith('/terminos') ||
    // /publicacion/*: la página pública de un aviso del marketplace, que es lo
    // que se abre al tocar Compartir en la app. El link se manda por WhatsApp
    // a gente de afuera; con el gate activo les pediría un usuario y una
    // contraseña que no tienen.
    pathname.startsWith('/publicacion/') ||
    // /negocio/<id>: el perfil público de un negocio del directorio; el link va
    // en el mensaje de WhatsApp que arma la app, así que lo abre gente de afuera.
    pathname.startsWith('/negocio/') ||
    // /.well-known/*: los archivos con los que iOS y Android verifican que la app puede abrir
    // nuestros links (apple-app-site-association, assetlinks.json). Los pide Apple/Google, sin
    // usuario ni contraseña.
    pathname.startsWith('/.well-known/') ||
    // Para los buscadores (app/robots.ts y app/sitemap.ts). Si el gate se
    // vuelve a activar, estos dos tienen que seguir respondiendo.
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml';

  if (!isPublicAPI) {
    const gate = checkPrelaunchGate(request);
    if (gate === 'unauthorized') {
      return new NextResponse('Authentication required', {
        status: 401,
        headers: { 'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"` },
      });
    }
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match todas las rutas excepto:
     * - _next/static (assets estáticos)
     * - _next/image (optimización de imágenes)
     * - favicon.ico
     * - archivos con extensión (imágenes, fuentes, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
