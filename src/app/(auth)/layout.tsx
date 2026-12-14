import { NOINDEX } from '@/lib/seo';

// Login, alta, recuperar contraseña: nada que indexar.
export const metadata = NOINDEX;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-screen items-center justify-center p-4"
      style={{
        background: 'linear-gradient(180deg, var(--primary) 0%, var(--sea) 60%, var(--sage) 100%)',
      }}
    >
      {children}
    </div>
  );
}
