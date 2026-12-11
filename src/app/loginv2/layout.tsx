import { NOINDEX } from '@/lib/seo';

// Borrador del login nuevo (/loginv2): no se indexa.
export const metadata = NOINDEX;

export default function LoginV2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/landing/marina-aerea.jpg"
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(180deg, rgb(23 88 97 / 0.9) 0%, rgb(102 158 157 / 0.78) 60%, rgb(171 194 179 / 0.7) 100%)',
        }}
      />
      {children}
    </div>
  );
}
