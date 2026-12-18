'use client';

import { useActionState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { login, type ActionResult } from '@/app/actions/auth';
import { PasswordInput } from '@/components/shared/password-input';

const inputCls =
  'w-full rounded-[12px] border border-line-strong px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary';

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(login, null);

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="rounded-modal bg-white p-8 shadow-2xl md:p-10">
        <div className="mb-6 flex justify-center">
          <Image src="/logo-nauticapp.png" alt="NauticApp" width={200} height={69} priority />
        </div>

        <p className="mb-5 text-center text-sm font-semibold" style={{ color: 'var(--primary)' }}>
          Ingreso para clubes náuticos
        </p>

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              Email
            </label>
            <input
              name="email"
              type="email"
              placeholder="tu@email.com"
              required
              className={inputCls}
            />
            {state?.fieldErrors?.email && (
              <p className="text-danger text-sm">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              Contraseña
            </label>
            <PasswordInput name="password" placeholder="••••••••" required className={inputCls} />
            {state?.fieldErrors?.password && (
              <p className="text-danger text-sm">{state.fieldErrors.password[0]}</p>
            )}
          </div>

          {state?.error && <p className="text-danger text-sm">{state.error}</p>}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 w-full rounded-full py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--primary)' }}
          >
            {pending ? 'Ingresando...' : 'Ingresar'}
          </button>

          <div className="space-y-1 pt-1 text-center">
            <p className="text-sm">
              <span className="text-ink-muted/85">¿No tienes cuenta? </span>
              <Link
                href="/onboarding"
                className="font-medium underline transition hover:opacity-80"
                style={{ color: 'var(--ink-muted)' }}
              >
                Regístrese
              </Link>
            </p>
            <p className="text-sm">
              <Link
                href="/forgot-password"
                className="underline transition hover:opacity-80"
                style={{ color: 'var(--ink-muted)' }}
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </p>
          </div>
        </form>
      </div>

      <div className="rounded-modal bg-primary p-6 text-center shadow-2xl md:px-10 md:py-7">
        <p className="text-sm font-semibold text-white">¿Sos socio o usuario? Bajate la app</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a
            href="https://apps.apple.com/app/id6772193507"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold transition hover:bg-white/85"
          >
            <svg viewBox="0 0 24 24" className="size-[1.1rem]" fill="currentColor">
              <path d="M16.4 12.6c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8s-1.7-.8-2.8-.8c-1.4 0-2.8.9-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7s1.7.7 2.8.7c1.2 0 1.9-1 2.6-2 .8-1.2 1.2-2.3 1.2-2.4 0 0-2.3-.9-2.3-3.2ZM14.3 5.7c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z" />
            </svg>
            iOS
          </a>
          <a
            href="https://play.google.com/store/apps/details?id=studio.cambalache.nauticaappmobile"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold transition hover:bg-white/85"
          >
            <svg viewBox="0 0 24 24" className="size-[1.1rem]" fill="currentColor">
              <path d="M6.4 9a5.6 5.6 0 0 1 11.2 0H6.4Z" />
              <path d="M6.4 9.8h11.2v6.9a1 1 0 0 1-1 1H15v2.8a1.1 1.1 0 0 1-2.2 0v-2.8h-1.6v2.8a1.1 1.1 0 0 1-2.2 0v-2.8H7.4a1 1 0 0 1-1-1V9.8ZM4.1 9.9a1.1 1.1 0 0 1 2.2 0v5a1.1 1.1 0 0 1-2.2 0v-5Zm13.6 0a1.1 1.1 0 0 1 2.2 0v5a1.1 1.1 0 0 1-2.2 0v-5Z" />
            </svg>
            Android
          </a>
        </div>
      </div>
    </div>
  );
}
