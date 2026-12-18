'use client';

const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=studio.cambalache.nauticaappmobile';
const APP_STORE_URL = 'https://apps.apple.com/app/id6772193507';

// Botón "Descargar app" con tres links: "Descargar app" abre el App Store si el
// dispositivo es Apple (iPhone/iPad/Mac) y Google Play en cualquier otro (el href
// queda en Play como fallback), y "iOS" / "Android" van directo a cada tienda,
// sin importar desde qué dispositivo se mire la página. No se pueden anidar
// <a>, por eso el contenedor es un <div> con la clase del botón.
export function DownloadAppButton({ className }: { className?: string }) {
  return (
    <div className={className}>
      <a
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (/iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent)) {
            e.preventDefault();
            window.open(APP_STORE_URL, '_blank', 'noopener,noreferrer');
          }
        }}
      >
        Descargar app
      </a>
      <span className="flex items-center gap-3 border-l border-current/25 pl-3 text-xs font-semibold">
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Descargar en el App Store (iOS)"
          className="flex items-center gap-1 opacity-80 transition-opacity hover:opacity-100"
        >
          <IconoApple />
          iOS
        </a>
        <span className="h-4 border-l border-current/25" />
        <a
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Descargar en Google Play (Android)"
          className="flex items-center gap-1 opacity-80 transition-opacity hover:opacity-100"
        >
          <IconoAndroid />
          Android
        </a>
      </span>
    </div>
  );
}

export function IconoApple() {
  return (
    <svg viewBox="0 0 24 24" className="size-[1.1rem]" fill="currentColor">
      <path d="M16.4 12.6c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8s-1.7-.8-2.8-.8c-1.4 0-2.8.9-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7s1.7.7 2.8.7c1.2 0 1.9-1 2.6-2 .8-1.2 1.2-2.3 1.2-2.4 0 0-2.3-.9-2.3-3.2ZM14.3 5.7c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z" />
    </svg>
  );
}

export function IconoAndroid() {
  return (
    <svg viewBox="0 0 24 24" className="size-[1.1rem]" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M6.4 9a5.6 5.6 0 0 1 11.2 0H6.4ZM9.5 6.3a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4Zm5 0a.7.7 0 1 0 0 1.4.7.7 0 0 0 0-1.4Z"
      />
      <path d="M6.4 9.8h11.2v6.9a1 1 0 0 1-1 1H15v2.8a1.1 1.1 0 0 1-2.2 0v-2.8h-1.6v2.8a1.1 1.1 0 0 1-2.2 0v-2.8H7.4a1 1 0 0 1-1-1V9.8ZM4.1 9.9a1.1 1.1 0 0 1 2.2 0v5a1.1 1.1 0 0 1-2.2 0v-5Zm13.6 0a1.1 1.1 0 0 1 2.2 0v5a1.1 1.1 0 0 1-2.2 0v-5Z" />
      <path
        d="m8.3 3.4 1 1.7M15.7 3.4l-1 1.7"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
