import { NextResponse } from 'next/server';
import { z } from 'zod';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendPushOrdenEstado } from '@/lib/push-notifications';

export const dynamic = 'force-dynamic';

// Lo llama la app mobile (con el JWT del dueño del restaurante) justo después
// de marcar un pedido como atendido o cancelado. La campanita al cliente ya la
// escribió el trigger Postgres (mig mobile 0041); este puente solo despacha el
// push. Idempotente vía push_sent_at. Para la tienda del club el push lo manda
// directo la server action de /tienda, sin pasar por acá.
const postSchema = z.object({
  ordenId: z.string().uuid(),
});

async function getUserIdFromAuth(req: Request): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

export async function POST(req: Request): Promise<Response> {
  const userId = await getUserIdFromAuth(req);
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body inválido.' }, { status: 400 });
  }
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' },
      { status: 400 },
    );
  }

  try {
    await sendPushOrdenEstado(parsed.data.ordenId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/gastro/notify-orden-estado] error', err);
    // No es crítico: la campanita ya salió por el trigger. Devolvemos 200 para
    // que el mobile no reintente en loop.
    return NextResponse.json({ ok: false });
  }
}
