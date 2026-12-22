// Links universales de Android (App Links): le dice a Google que la app NauticApp puede abrir
// las páginas públicas de nauticapp.club. Android lo pide en
// `https://www.nauticapp.club/.well-known/assetlinks.json`, como JSON, con 200 y SIN redirecciones.
//
// Las rutas que se abren en la app (`/publicacion/*` y `/negocio/*`) no se declaran acá: las fija
// la app en sus `intentFilters`. Este archivo solo prueba que el dominio le pertenece a la app.
//
// La huella es la del certificado de la CLAVE DE FIRMA DE LA APP de Google Play (Play Console →
// Probar y lanzar → Integridad de la app → Protegido con Play → Firma de apps), NO la de la clave de
// carga. Si Google cambia la clave de firma (Actualizar clave), hay que cambiarla acá también.
//
// Solo sirve cuando la app instalada declara el dominio, o sea desde un build nuevo de la mobile:
// publicar este archivo antes no rompe nada.

export const dynamic = 'force-static';

const ARCHIVO = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'studio.cambalache.nauticaappmobile',
      sha256_cert_fingerprints: [
        '30:B4:88:05:CD:FF:03:75:09:53:6E:F2:9F:AB:E1:06:9B:D8:AD:18:78:FE:DE:51:36:98:4D:AD:0E:DE:31:05',
      ],
    },
  },
];

export function GET() {
  return new Response(JSON.stringify(ARCHIVO), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
