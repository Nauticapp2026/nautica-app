'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Smartphone } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getPostSignupAccess } from '@/app/actions/auth';
import { PasswordChecks, PasswordInput } from '@/components/shared/password-input';

const inputCls =
  'h-12 w-full rounded-[12px] border border-line-strong bg-white px-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

type DoneState = null | 'mobile' | 'no_membership';

export default function CrearCuentaPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<DoneState>(null);

  // Para roles que no usan la web (mobile / sin membership), cerramos la sesión
  // web en cuanto llegamos a la pantalla final. Así no queda una sesión colgada
  // que les permita navegar a /dashboard u otras rutas. El gate server-side
  // (DashboardLayout → /no-access) sigue siendo la línea de defensa real.
  useEffect(() => {
    if (done === 'mobile' || done === 'no_membership') {
      const supabase = createClient();
      supabase.auth.signOut().catch(() => null);
    }
  }, [done]);

  const isValid = password.length >= 8 && password === confirm;

  async function handleSubmit() {
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setLoading(false);
      setError('No se pudo configurar la contraseña. El enlace puede haber expirado.');
      return;
    }

    // Decidimos a dónde mandarlo según su rol/membership.
    const access = await getPostSignupAccess();
    setLoading(false);
    if (access.kind === 'web') {
      router.replace(access.redirectTo);
      router.refresh();
      return;
    }
    if (access.kind === 'mobile') {
      setDone('mobile');
      return;
    }
    if (access.kind === 'no_membership') {
      setDone('no_membership');
      return;
    }
    // no_session: algo raro, redirigimos a login
    router.replace('/login');
  }

  if (done === 'mobile') {
    return (
      <div className="rounded-modal w-full max-w-md bg-white p-8 shadow-xl">
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: 'var(--teal-tint)' }}
          >
            <Smartphone className="h-8 w-8" style={{ color: 'var(--primary)' }} />
          </div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
            ¡Listo!
          </h1>
          <p className="text-ink-muted text-sm">
            Descargá la app <strong>NauticApp</strong> en tu celular y entrá con tu email y la
            contraseña que acabás de crear.
          </p>
          <p className="text-ink-muted/60 text-xs">
            Esta versión web está reservada para el equipo administrativo de la guardería.
          </p>
        </div>
      </div>
    );
  }

  if (done === 'no_membership') {
    return (
      <div className="rounded-modal w-full max-w-md bg-white p-8 shadow-xl">
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: 'var(--teal-tint)' }}
          >
            <CheckCircle className="h-8 w-8" style={{ color: 'var(--primary)' }} />
          </div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
            ¡Contraseña configurada!
          </h1>
          <p className="text-ink-muted text-sm">
            Tu cuenta está lista. En cuanto un administrador te agregue a su guardería vas a poder
            ingresar.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-modal w-full max-w-md bg-white p-8 shadow-xl">
      <h1 className="mb-1 text-xl font-bold" style={{ color: 'var(--ink)' }}>
        Configurá tu contraseña
      </h1>
      <p className="text-ink-muted/60 mb-6 text-sm">
        Elegí una contraseña para acceder a NauticApp.
      </p>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
            Nueva contraseña
          </label>
          <PasswordInput
            className={inputCls}
            placeholder="Mínimo 8 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--ink)' }}>
            Confirmar contraseña
          </label>
          <PasswordInput
            className={inputCls}
            placeholder="Repetí la contraseña"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </div>

        <PasswordChecks password={password} confirm={confirm} />

        {error && <p className="text-danger text-sm">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={!isValid || loading}
          className="mt-2 h-12 w-full rounded-[14px] text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{ background: 'var(--primary)' }}
        >
          {loading ? 'Guardando...' : 'Confirmar contraseña'}
        </button>
      </div>
    </div>
  );
}
