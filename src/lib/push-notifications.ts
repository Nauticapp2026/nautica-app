import { and, desc, eq, inArray, isNull, like, lte, notExists, or, sql } from 'drizzle-orm';

import { db } from '@/lib/db';
import {
  deviceTokens,
  guarderias,
  memberships,
  notificaciones,
  platformNotificaciones,
} from '@/lib/db/schema';

type Audiencia =
  | 'todos'
  | 'con_club'
  | 'sin_club'
  | 'plan_esencial'
  | 'plan_premium'
  | 'plan_elite';

// =============================================================================
// Expo Push Service
//
// Doc: https://docs.expo.dev/push-notifications/sending-notifications/
//
// - Endpoint: POST https://exp.host/--/api/v2/push/send
// - Body: array de mensajes (máx 100 por request).
// - Auth opcional: Bearer EXPO_ACCESS_TOKEN (sin él, rate limits más bajos).
// - Respuesta: array de "tickets", uno por mensaje. Cada ticket tiene
//   `status: 'ok' | 'error'` y, si es error, `details.error`.
//
// Errores típicos:
//   - 'DeviceNotRegistered' → el token está muerto (user desinstaló o
//     desactivó notifs). Borramos el token de device_tokens.
//   - 'InvalidCredentials' → falta EXPO_ACCESS_TOKEN o está mal.
//   - 'MessageTooBig' / 'MessageRateExceeded' → temporal.
// =============================================================================

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const MAX_MESSAGES_PER_REQUEST = 100;
const MAX_NOTIFICACIONES_PER_RUN = 50;

type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  sound?: 'default';
  data?: Record<string, unknown>;
};

type ExpoTicket =
  | { status: 'ok'; id: string }
  | { status: 'error'; message: string; details?: { error?: string } };

type ProcessResult = {
  procesadas: number;
  enviadas: number;
  fallidas: number;
  sinDestinatarios: number;
  tokensBorrados: number;
  detalle: Array<{
    id: string;
    estado: 'enviada' | 'fallida' | 'sin_destinatarios';
    tokens: number;
    error?: string;
  }>;
};

export async function processPendingNotifications(
  opts: { notifId?: string } = {},
): Promise<ProcessResult> {
  // Una notificación programada no puede salir antes de su horario. El margen
  // de 10 minutos evita que un cron que arranca unos segundos antes de la hora
  // la deje pasar de largo hasta la corrida siguiente (varias horas después).
  const cutoff = new Date(Date.now() + 10 * 60 * 1000);
  const enHorario = or(
    isNull(platformNotificaciones.programadaPara),
    lte(platformNotificaciones.programadaPara, cutoff),
  );

  // `intento_iniciado_en IS NULL` excluye las que ya se despacharon una vez,
  // aunque no se sepa cómo terminaron (ver claimNotificacion).
  const sinIntentoPrevio = isNull(platformNotificaciones.intentoIniciadoEn);

  const whereClause = opts.notifId
    ? and(
        eq(platformNotificaciones.id, opts.notifId),
        eq(platformNotificaciones.estado, 'pendiente'),
        sinIntentoPrevio,
        enHorario,
      )
    : and(eq(platformNotificaciones.estado, 'pendiente'), sinIntentoPrevio, enHorario);

  const pendientes = await db
    .select({
      id: platformNotificaciones.id,
      titulo: platformNotificaciones.titulo,
      cuerpo: platformNotificaciones.cuerpo,
      audiencia: platformNotificaciones.audiencia,
    })
    .from(platformNotificaciones)
    .where(whereClause)
    .limit(MAX_NOTIFICACIONES_PER_RUN);

  const result: ProcessResult = {
    procesadas: pendientes.length,
    enviadas: 0,
    fallidas: 0,
    sinDestinatarios: 0,
    tokensBorrados: 0,
    detalle: [],
  };

  for (const notif of pendientes) {
    // Reservar ANTES de mandar cualquier push. Si esta corrida se muere en el
    // medio, los push que ya salieron no se repiten: la fila deja de estar
    // disponible para la corrida siguiente. También evita que el envío inline
    // y el cron se pisen si coinciden en el tiempo.
    if (!(await claimNotificacion(notif.id))) {
      result.procesadas--;
      continue;
    }

    // Todo el trabajo de cada notificación va dentro del try, incluidas las
    // queries de audiencia y tokens. Si alguna excepción escapara de acá, la
    // fila quedaría a medio camino y cortaría la corrida, dejando sin procesar
    // a las que vienen detrás en el mismo lote. Cualquier error la deja
    // 'fallida', que es un estado terminal: no se reintenta (decisión de
    // producto).
    let tokensDelIntento = 0;

    try {
      const userIds = await resolveAudienceUserIds(notif.audiencia);

      if (userIds.length === 0) {
        // No hay miembros que cumplan la audiencia. Marcamos como 'enviada' con
        // 0 destinatarios — no es un error, simplemente no había a quién mandar.
        await markEnviada(notif.id);
        result.sinDestinatarios++;
        result.detalle.push({ id: notif.id, estado: 'sin_destinatarios', tokens: 0 });
        continue;
      }

      const tokens = await db
        .select({ expoPushToken: deviceTokens.expoPushToken })
        .from(deviceTokens)
        .where(inArray(deviceTokens.userId, userIds));
      tokensDelIntento = tokens.length;

      if (tokens.length === 0) {
        // Hay miembros pero ninguno tiene la app instalada / registrada.
        await markEnviada(notif.id);
        result.sinDestinatarios++;
        result.detalle.push({ id: notif.id, estado: 'sin_destinatarios', tokens: 0 });
        continue;
      }

      const messages: ExpoMessage[] = tokens.map((t) => ({
        to: t.expoPushToken,
        title: notif.titulo,
        body: notif.cuerpo,
        sound: 'default',
        data: { notificacionId: notif.id },
      }));

      const tickets = await sendExpoPushes(messages);

      // Limpiar tokens que Expo reportó como muertos.
      const tokensToDelete: string[] = [];
      for (let i = 0; i < tickets.length; i++) {
        const ticket = tickets[i];
        if (
          ticket.status === 'error' &&
          ticket.details?.error === 'DeviceNotRegistered' &&
          messages[i]
        ) {
          tokensToDelete.push(messages[i].to);
        }
      }
      if (tokensToDelete.length > 0) {
        await db.delete(deviceTokens).where(inArray(deviceTokens.expoPushToken, tokensToDelete));
        result.tokensBorrados += tokensToDelete.length;
      }

      const okCount = tickets.filter((t) => t.status === 'ok').length;
      const errors = tickets
        .filter(
          (t): t is { status: 'error'; message: string; details?: { error?: string } } =>
            t.status === 'error',
        )
        .map((t) => t.details?.error ?? t.message)
        .slice(0, 3);

      if (okCount > 0) {
        // Al menos uno se entregó al relay de Expo: estado enviada.
        // (La entrega final FCM/APNS se confirma con receipts, no la chequeamos en v1.)
        await markEnviada(notif.id);
        result.enviadas++;
        result.detalle.push({ id: notif.id, estado: 'enviada', tokens: tokens.length });
      } else {
        const errMsg = errors.join('; ') || 'Todos los pushes fallaron en Expo.';
        await markFallida(notif.id, errMsg);
        result.fallidas++;
        result.detalle.push({
          id: notif.id,
          estado: 'fallida',
          tokens: tokens.length,
          error: errMsg,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await markFallida(notif.id, msg);
      result.fallidas++;
      result.detalle.push({
        id: notif.id,
        estado: 'fallida',
        tokens: tokensDelIntento,
        error: msg,
      });
    }
  }

  return result;
}

async function resolveAudienceUserIds(audiencia: Audiencia): Promise<string[]> {
  // 'todos': cualquier user con device token registrado. No filtramos por
  // membership porque sin_rol también está incluido.
  if (audiencia === 'todos') {
    const rows = await db.selectDistinct({ userId: deviceTokens.userId }).from(deviceTokens);
    return rows.map((r) => r.userId);
  }

  // 'sin_club': users con device token pero sin ninguna membership activa.
  if (audiencia === 'sin_club') {
    const rows = await db
      .selectDistinct({ userId: deviceTokens.userId })
      .from(deviceTokens)
      .where(
        notExists(
          db
            .select({ one: sql`1` })
            .from(memberships)
            .where(
              and(eq(memberships.userId, deviceTokens.userId), eq(memberships.status, 'active')),
            ),
        ),
      );
    return rows.map((r) => r.userId);
  }

  // 'con_club': cualquier user con al menos una membership activa.
  if (audiencia === 'con_club') {
    const rows = await db
      .selectDistinct({ userId: memberships.userId })
      .from(memberships)
      .where(eq(memberships.status, 'active'));
    return rows.map((r) => r.userId);
  }

  // 'plan_X': users con membership activa en guarderías de ese plan.
  const planMap: Record<
    'plan_esencial' | 'plan_premium' | 'plan_elite',
    'esencial' | 'premium' | 'elite'
  > = {
    plan_esencial: 'esencial',
    plan_premium: 'premium',
    plan_elite: 'elite',
  };
  const plan = planMap[audiencia];
  const rows = await db
    .selectDistinct({ userId: memberships.userId })
    .from(memberships)
    .innerJoin(guarderias, eq(guarderias.id, memberships.guarderiaId))
    .where(and(eq(memberships.status, 'active'), eq(guarderias.plan, plan)));
  return rows.map((r) => r.userId);
}

async function sendExpoPushes(messages: ExpoMessage[]): Promise<ExpoTicket[]> {
  const chunks: ExpoMessage[][] = [];
  for (let i = 0; i < messages.length; i += MAX_MESSAGES_PER_REQUEST) {
    chunks.push(messages.slice(i, i + MAX_MESSAGES_PER_REQUEST));
  }

  const tickets: ExpoTicket[] = [];
  for (const chunk of chunks) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
    };
    if (process.env.EXPO_ACCESS_TOKEN) {
      headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
    }
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(chunk),
    });
    if (!res.ok) {
      throw new Error(`Expo Push API ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const json = (await res.json()) as { data?: ExpoTicket[]; errors?: unknown };
    if (!json.data) {
      throw new Error(`Expo Push API respuesta inesperada: ${JSON.stringify(json).slice(0, 200)}`);
    }
    tickets.push(...json.data);
  }
  return tickets;
}

/**
 * Reserva una notificación para esta corrida, sellando `intento_iniciado_en`.
 *
 * El UPDATE condicional es la garantía de "sale una sola vez": Postgres resuelve
 * un `UPDATE ... WHERE intento_iniciado_en IS NULL` de forma atómica, así que si
 * dos procesos intentan reservar la misma fila, solo uno recibe la fila de
 * vuelta. El otro obtiene un array vacío y la saltea.
 *
 * Devuelve false si ya estaba tomada (o si dejó de estar 'pendiente' entre la
 * consulta del lote y este momento).
 */
async function claimNotificacion(id: string): Promise<boolean> {
  const rows = await db
    .update(platformNotificaciones)
    .set({ intentoIniciadoEn: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(platformNotificaciones.id, id),
        eq(platformNotificaciones.estado, 'pendiente'),
        isNull(platformNotificaciones.intentoIniciadoEn),
      ),
    )
    .returning({ id: platformNotificaciones.id });
  return rows.length > 0;
}

async function markEnviada(id: string): Promise<void> {
  await db
    .update(platformNotificaciones)
    .set({
      estado: 'enviada',
      enviadoEn: new Date(),
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(platformNotificaciones.id, id));
}

async function markFallida(id: string, errorMsg: string): Promise<void> {
  await db
    .update(platformNotificaciones)
    .set({
      estado: 'fallida',
      error: errorMsg.slice(0, 1000),
      updatedAt: new Date(),
    })
    .where(eq(platformNotificaciones.id, id));
}

// =============================================================================
// Push directo a un user (no broadcast)
//
// Para flujos transaccionales: el admin marca una solicitud de lavado como
// 'aceptada' y queremos avisarle al socio inmediatamente. No pasa por
// platform_notificaciones (eso es para campañas del super admin), va
// directo al device del user.
//
// Fire-and-forget: si Expo falla, logueamos pero no rompemos la acción
// que la disparó. El usuario igual ve el cambio cuando abre la app.
// =============================================================================

export async function sendPushToUser({
  userId,
  title,
  body,
  data,
}: {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  const tokens = await db
    .select({ expoPushToken: deviceTokens.expoPushToken })
    .from(deviceTokens)
    .where(eq(deviceTokens.userId, userId));

  if (tokens.length === 0) return;

  const messages: ExpoMessage[] = tokens.map((t) => ({
    to: t.expoPushToken,
    title,
    body,
    sound: 'default',
    data,
  }));

  try {
    const tickets = await sendExpoPushes(messages);
    const tokensToDelete: string[] = [];
    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      if (
        ticket.status === 'error' &&
        ticket.details?.error === 'DeviceNotRegistered' &&
        messages[i]
      ) {
        tokensToDelete.push(messages[i].to);
      }
    }
    if (tokensToDelete.length > 0) {
      await db.delete(deviceTokens).where(inArray(deviceTokens.expoPushToken, tokensToDelete));
    }
  } catch (err) {
    // No queremos que un fallo del push tire la server action que lo
    // disparó. Logueamos y seguimos.
    console.error('[sendPushToUser] error enviando push', { userId, err });
  }
}

// =============================================================================
// Push de MARINA (transaccional, disparado desde el mobile).
//
// Drena las notificaciones in-app `marina_*` de una portería que todavía no se
// despacharon por Expo (push_sent_at NULL) y las manda al device de cada
// marinero. Lo llama el mobile (vía /api/marineros/notify) justo después de
// programar/cancelar una salida o de escanear el primer QR. La campanita ya la
// escribió el trigger Postgres (mig mobile 0026); acá solo sale el push.
// =============================================================================

export async function notifyMarinerosPushForPorteria(
  porteriaId: string,
): Promise<{ sent: number }> {
  const rows = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      tipo: notificaciones.tipo,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        like(notificaciones.tipo, 'marina_%'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'porteria_id' = ${porteriaId}`,
      ),
    )
    .limit(200);

  if (rows.length === 0) return { sent: 0 };

  for (const r of rows) {
    const p = (r.payload ?? {}) as Record<string, unknown>;
    const title = typeof p.titulo === 'string' ? p.titulo : 'NauticApp';
    const body = typeof p.cuerpo === 'string' ? p.cuerpo : '';
    await sendPushToUser({ userId: r.userId, title, body, data: { tipo: r.tipo, porteriaId } });
  }

  // Marcar como despachadas (idempotencia: no se vuelven a pushear).
  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(
      inArray(
        notificaciones.id,
        rows.map((r) => r.id),
      ),
    );

  return { sent: rows.length };
}

// =============================================================================
// Push de "embarcación guardada" (transaccional).
//
// El trigger `notificar_embarcacion_guardada` (mobile mig 0021) ya escribe la
// campanita in-app apenas `tareas.estado` pasa a 'guardada', con
// push_sent_at NULL y el payload {tarea_id, porteria_id, embarcacion_nombre}.
// Esta función solo despacha el push a partir de esa fila — no vuelve a
// consultar tareas/porteria. La llaman DOS entrypoints (la tarea se puede
// mover a 'guardada' desde el kanban admin o desde el detalle de tarea del
// operario/marinero mobile, que escribe directo contra Supabase): la server
// action del admin la llama en el mismo proceso, y el mobile pega a
// /api/tareas/notify-guardada que la envuelve. Idempotente vía push_sent_at.
// =============================================================================

export async function sendPushEmbarcacionGuardada(tareaId: string): Promise<void> {
  const [notif] = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.tipo, 'embarcacion_guardada'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'tarea_id' = ${tareaId}`,
      ),
    )
    .orderBy(desc(notificaciones.createdAt))
    .limit(1);

  if (!notif) return;

  const payload = (notif.payload ?? {}) as Record<string, unknown>;
  const embarcacionNombre =
    typeof payload.embarcacion_nombre === 'string' ? payload.embarcacion_nombre : 'Tu embarcación';

  await sendPushToUser({
    userId: notif.userId,
    title: 'Embarcación guardada',
    body: `${embarcacionNombre} fue guardada.`,
    data: { tipo: 'embarcacion_guardada', tareaId, notificacion_id: notif.id },
  });

  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(eq(notificaciones.id, notif.id));
}

// =============================================================================
// Push de "embarcación preparada" al socio (transaccional, solo marina).
//
// El trigger `notificar_embarcacion_preparada` (mig mobile) escribe la campanita
// in-app apenas una tarea de marina (es_marina=true) pasa a 'preparar', con
// push_sent_at NULL y payload {tarea_id, porteria_id, embarcacion_nombre}. Esta
// función solo despacha el push a partir de esa fila. La llama el mobile del
// marinero vía /api/tareas/notify-preparada tras marcar la lancha lista.
// Idempotente vía push_sent_at. Gemela de sendPushEmbarcacionGuardada.
// =============================================================================

export async function sendPushEmbarcacionPreparada(tareaId: string): Promise<void> {
  const [notif] = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.tipo, 'embarcacion_preparada'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'tarea_id' = ${tareaId}`,
      ),
    )
    .orderBy(desc(notificaciones.createdAt))
    .limit(1);

  if (!notif) return;

  const payload = (notif.payload ?? {}) as Record<string, unknown>;
  const embarcacionNombre =
    typeof payload.embarcacion_nombre === 'string' ? payload.embarcacion_nombre : 'Tu embarcación';

  await sendPushToUser({
    userId: notif.userId,
    title: 'Embarcación preparada',
    body: `${embarcacionNombre} está lista para salir.`,
    data: { tipo: 'embarcacion_preparada', tareaId, notificacion_id: notif.id },
  });

  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(eq(notificaciones.id, notif.id));
}

// =============================================================================
// Push de "solicitud de lavado" al staff (transaccional).
//
// La función `_create_tarea_for_solicitud_lavado` (mig 0129) ya escribe una
// campanita por cada operario/marinero destinatario apenas se crea la tarea
// de lavado, con push_sent_at NULL y titulo/cuerpo en el payload (mismo
// patrón que marina_*). El socio la crea desde su mobile directo contra
// Supabase, así que esta función la llama /api/lavado/notify — mismo puente
// que /api/marineros/notify.
// =============================================================================

export async function sendPushLavadoSolicitado(solicitudId: string): Promise<{ sent: number }> {
  const rows = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      tipo: notificaciones.tipo,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.tipo, 'lavado_solicitado'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'solicitud_id' = ${solicitudId}`,
      ),
    )
    .limit(200);

  if (rows.length === 0) return { sent: 0 };

  for (const r of rows) {
    const p = (r.payload ?? {}) as Record<string, unknown>;
    const title = typeof p.titulo === 'string' ? p.titulo : 'NauticApp';
    const body = typeof p.cuerpo === 'string' ? p.cuerpo : '';
    await sendPushToUser({ userId: r.userId, title, body, data: { tipo: r.tipo, solicitudId } });
  }

  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(
      inArray(
        notificaciones.id,
        rows.map((r) => r.id),
      ),
    );

  return { sent: rows.length };
}

// =============================================================================
// Push de pedidos gastro (transaccionales, disparados desde el mobile o la
// server action de la tienda del club).
//
// Las campanitas las escriben los triggers Postgres (mig mobile 0037 para el
// pedido nuevo al dueno, mig mobile 0041 para el cambio de estado al cliente),
// con push_sent_at NULL y el orden_id en el payload. Estas funciones solo
// despachan el push a partir de esa fila. Idempotentes via push_sent_at.
// Para la tienda del club no hay fila de pedido nuevo (el trigger ignora dueno
// null), asi que sendPushOrdenNueva simplemente no encuentra nada y retorna.
// =============================================================================

function formatTotalGastro(valor: unknown): string | null {
  const n = Number(valor);
  if (!Number.isFinite(n)) return null;
  return `$${n.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
}

/** Push al dueno del restaurante cuando entra un pedido nuevo. */
export async function sendPushOrdenNueva(ordenId: string): Promise<void> {
  const [notif] = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.tipo, 'orden_restaurante'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'orden_id' = ${ordenId}`,
      ),
    )
    .orderBy(desc(notificaciones.createdAt))
    .limit(1);

  if (!notif) return;

  const payload = (notif.payload ?? {}) as Record<string, unknown>;
  const restoNombre =
    typeof payload.restaurante_nombre === 'string' ? payload.restaurante_nombre : null;
  const cliente = typeof payload.cliente_nombre === 'string' ? payload.cliente_nombre : null;
  const total = formatTotalGastro(payload.total);

  await sendPushToUser({
    userId: notif.userId,
    title: restoNombre ? `Nuevo pedido en ${restoNombre}` : 'Nuevo pedido en tu restaurante',
    body:
      [cliente ? `De ${cliente}` : null, total].filter(Boolean).join(' - ') || 'Abrilo en la app.',
    data: { tipo: 'orden_restaurante', ordenId, notificacion_id: notif.id },
  });

  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(eq(notificaciones.id, notif.id));
}

/** Push al cliente cuando su pedido pasa a atendido o cancelado. */
export async function sendPushOrdenEstado(ordenId: string): Promise<void> {
  const [notif] = await db
    .select({
      id: notificaciones.id,
      userId: notificaciones.userId,
      payload: notificaciones.payload,
    })
    .from(notificaciones)
    .where(
      and(
        eq(notificaciones.tipo, 'orden_estado'),
        isNull(notificaciones.pushSentAt),
        sql`${notificaciones.payload}->>'orden_id' = ${ordenId}`,
      ),
    )
    .orderBy(desc(notificaciones.createdAt))
    .limit(1);

  if (!notif) return;

  const payload = (notif.payload ?? {}) as Record<string, unknown>;
  const cancelado = payload.estado === 'cancelada';
  const restoNombre =
    typeof payload.restaurante_nombre === 'string' ? payload.restaurante_nombre : null;
  const total = formatTotalGastro(payload.total);

  await sendPushToUser({
    userId: notif.userId,
    title: cancelado ? 'Tu pedido fue cancelado' : 'Tu pedido fue atendido',
    body: [restoNombre, total].filter(Boolean).join(' - ') || 'Mira el detalle en la app.',
    data: { tipo: 'orden_estado', ordenId, notificacion_id: notif.id },
  });

  await db
    .update(notificaciones)
    .set({ pushSentAt: new Date() })
    .where(eq(notificaciones.id, notif.id));
}

export async function registerDeviceToken({
  userId,
  expoPushToken,
  platform,
}: {
  userId: string;
  expoPushToken: string;
  platform: string | null;
}): Promise<void> {
  await db
    .insert(deviceTokens)
    .values({
      userId,
      expoPushToken,
      platform,
    })
    .onConflictDoUpdate({
      target: deviceTokens.expoPushToken,
      set: {
        userId,
        platform,
        lastSeenAt: sql`now()`,
      },
    });
}

export async function unregisterDeviceToken(expoPushToken: string): Promise<void> {
  await db.delete(deviceTokens).where(eq(deviceTokens.expoPushToken, expoPushToken));
}
