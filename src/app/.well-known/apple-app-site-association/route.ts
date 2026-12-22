// Links universales de iOS: le dice a Apple que la app NauticApp puede abrir
// las páginas públicas `/publicacion/*` y `/negocio/*` (las que se comparten por WhatsApp).
//
// Apple pide este archivo en `https://www.nauticapp.club/.well-known/apple-app-site-association`,
// sin extensión, como JSON, con 200 y SIN redirecciones. Por eso es un route handler y no un
// archivo de `public/`: así sale con `Content-Type: application/json`.
//
// `VC4668WNPQ` es el Team ID de Apple (está en `eas.json` del repo mobile, `submit.production.ios`)
// y `studio.cambalache.nauticaappmobile` el bundle id. Si alguno cambia, se cambia acá y en
// `associatedDomains` de la app.
//
// Solo funciona cuando la app instalada declara el dominio (`applinks:www.nauticapp.club`), o
// sea desde un build nuevo de la mobile: publicar este archivo antes no rompe nada.

export const dynamic = 'force-static';

const APP_ID = 'VC4668WNPQ.studio.cambalache.nauticaappmobile';
const RUTAS = ['/publicacion/*', '/negocio/*'];

const ARCHIVO = {
  applinks: {
    details: [
      {
        // `appID` + `paths` lo leen los iOS viejos; `appIDs` + `components`, iOS 13 en adelante.
        appID: APP_ID,
        paths: RUTAS,
        appIDs: [APP_ID],
        components: RUTAS.map((ruta) => ({ '/': ruta })),
      },
    ],
  },
};

export function GET() {
  return new Response(JSON.stringify(ARCHIVO), {
    headers: {
      'Content-Type': 'application/json',
      // Apple lo cachea del lado de su CDN; que el navegador no lo guarde de más.
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
