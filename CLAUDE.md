# CLAUDE.md

Instrucciones para Claude Code al trabajar en este repo. La descripción general del proyecto, setup y stack están en `README.md`.

---

## Reglas críticas

### 1. Multi-tenancy: todo se scopea por `guarderia_id`

Esta es la regla más importante. **Cada consulta, server action o route handler que toca datos de la app debe filtrar por la guardería del usuario actual.** Saltarla genera un bug grave: un usuario viendo o modificando datos de otra guardería.

- Para joins indirectos (ej. `pisos` → `lados` → `guarderia_id`), filtrar vía la tabla intermedia. Nunca asumir que un id "pertenece" al usuario sin verificar el scope.
- RLS en Supabase es la última línea de defensa, no la primera. Filtrar también en el código.
- Antes de escribir una query nueva, preguntarse: "¿qué pasa si un admin de la guardería A llama esto con un id de la guardería B?"

**Excepción**: el panel `/super-admin/` es cross-tenant a propósito. Ver regla 6.

### 2. Roles: admin vs operario

- **Admin** (`administrador_general`, `administrativo` o `contable`): acceso total dentro de su guardería (dashboard, configuración, usuarios, espacios, tarifario, facturación, comunicaciones, tareas).
- **Operario**: tareas asignadas y operativa básica.
- **Seguridad**: portería/acceso. Opera desde la app mobile únicamente — no tiene pantallas propias en este repo web.
- **Operador de tienda** (`operador_tienda`, mig 0183): entra al panel web y ve **solo `/tienda`** (Datos, Productos, Pedidos). No está en `ADMIN_ROLES`: lo habilita `TIENDA_ROLES` (`src/config/roles.ts`) en la página y en las acciones de `actions/tienda.ts`. `/tienda` vive en `(dashboard)/`, fuera de `(admin)/`, a propósito: el layout de `(admin)` lo manda a `/tienda` y el menú lo filtra (`SECCIONES_POR_ROL` en el sidebar). Lo crea y lo da de baja el admin del club desde Mi perfil → Equipo.

**Importante**: los roles `administrador_general`, `administrativo` y `contable` pertenecen al grupo `ADMIN_ROLES` y tienen exactamente los mismos permisos. Todo gate que chequea `isAdmin` debe aceptar los tres. Ver `src/config/roles.ts` para la lista completa y los grupos (`ADMIN_ROLES`, `STAFF_ROLES`).

Enforcement:

- `middleware.ts` redirige según rol.
- Server actions verifican rol antes de mutar.
- Las rutas `(dashboard)/(admin)/` están protegidas por layout.

Nunca confiar solo en ocultar UI — validar siempre del lado del server.

### 3. Mutations vía Server Actions

Todas las mutaciones van por Server Actions en `src/app/actions/`. No crear route handlers para mutar (los `api/` que existen son para webhooks o crons, no para CRUD de la app).

### 4. Validación con Zod en los bordes

Cualquier input que venga del cliente (form, query string, body) se valida con Zod en el server action o route handler antes de tocar la DB.

### 5. Zona horaria Argentina

Todo lo que se muestre al usuario con hora/fecha tiene que estar en TZ `America/Argentina/Buenos_Aires`. Postgres guarda en UTC; convertir al formatear. (Ya pasó: alertas del dashboard mostraban UTC en lugar de hora local — fix `f202efb`.)

### 5.1. Archivos `'use server'` solo exportan async functions

Los archivos en `src/app/actions/` empiezan con `'use server'`. Next.js 16 con Turbopack solo permite **exportar async functions** desde esos archivos. Si exportás una const, un type, un objeto o cualquier valor no-async, el typecheck pasa pero **runtime crashea** con:

> A "use server" file can only export async functions, found object.

Y el cliente ve solo "This page couldn't load. A server error occurred."

Si necesitás compartir constantes / types / enums entre el cliente y un server action, ponelos en un archivo separado sin `'use server'` (ej. `src/app/(dashboard)/tareas/constants.ts`) y que ambos los importen de ahí.

### 6. Super admin (cross-tenant)

`super_admin` es un nivel de **plataforma**, no de guardería. Modelado con `profiles.is_super_admin` (boolean) + función SQL `public.is_super_admin()` para bypass en RLS. El valor `'super_admin'` en el enum `rol` es algo distinto (rol dentro de una guardería) y prácticamente no se usa.

- Para gating en server: usar `requireSuperAdmin()` de `src/lib/auth/session.ts`. No exige `getActiveMarina` (un super admin no necesita estar en ninguna guardería).
- Server actions del panel viven en `src/app/actions/super-admin/`, todas empiezan con `await requireSuperAdmin()` y validan con Zod.
- Tablas globales (no scopeadas) — `pricing_plans`, `platform_settings`, `platform_publicidades`, `terminos_versiones`. Si agregás otra, sus policies son: SELECT público (si la lee la landing) o solo super admin, INSERT/UPDATE/DELETE solo `is_super_admin()`.
- Routing: el panel está en `/super-admin/` (fuera del `(dashboard)`). Reusa el `Sidebar` con `variant="super-admin"`. Si querés agregar una sección, agregá item al nav en `src/components/shared/sidebar.tsx` (dentro del módulo, no como prop — los icons de lucide no cruzan el boundary server→client). **Prefectura** es otro flag de plataforma, `profiles.is_prefectura` (mig 0183), no un rol de club: ve **solo Salidas** de todos los clubes, en consulta. Vive en `/prefectura/salidas` (layout propio con `requireSalidasAccess()`, que acepta super admin o Prefectura) y comparte consulta y pantalla con `/super-admin/salidas` (`lib/salidas-plataforma.ts`); el Excel (`api/super-admin/salidas/export`) también usa `requireSalidasAccess()`. El resto del panel sigue con `requireSuperAdmin()`. Se crea y se quita desde super admin → Usuarios; `getPostLoginRedirect` y `getPostSignupAccess` lo mandan a Salidas. Secciones actuales (en el orden del nav): Inicio, Guarderías, Usuarios, Salidas, Comunicaciones, Publicidades, Notificaciones, Moderación, Negocios, Pricing, Términos. **Salidas** es la única sección que cruza datos de todos los clubes a propósito (listado para Prefectura, con Excel server-side vía exceljs).

### 7. Design system — respetar tokens shadcn

- `--primary` en `src/app/globals.css` está apuntado al brand teal `#175861`. Botones default y bg-primary toman ese color, **no inventar otro hex** ni hardcodear `#175861` cuando podés usar `bg-primary`.
- **No overridear `focus-visible:border-*` ni `focus-visible:ring-*`** de inputs. El ring neutro default es la decisión de diseño. Si necesitás un `<select>` nativo en un lugar donde el shadcn `Select` es overkill (ej. dentro de filas de tabla), copiá las mismas clases de tokens del Input (`border-input focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]`).
- Para botones destructivos: `Button variant="outline"` + `className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"`.
- Headers de página: `<h1 className="page-title">` y `<p className="page-subtitle">`. Las clases están en globals.css.

### 7.1. Estética "Marea" (panel web, super admin y pantallas de acceso)

Es el mismo lenguaje visual de la app mobile (`lib/marea.ts` del repo mobile y su sección "Estética Marea"). Se aplicó a todo el panel menos la landing y el recibo imprimible (ver excepciones). Es solo piel: no cambia contenido, orden ni funcionalidad.

**Un solo origen de colores.** La paleta vive en `src/app/globals.css` (bloque "Marea"). En el código va como clase (`bg-primary`, `bg-deep`, `bg-foam`, `text-ink`, `text-ink-muted`, `border-line-strong`…) o, dentro de un `style`, como `var(--ink)`. **No se escribe un hex a mano** (si cambia un valor, se cambia en `globals.css` y en `lib/marea.ts` de mobile). Tokens: `primary`/`primary-hover`, `deep`, `sea`, `sage`, `foam`, `mark-slate`, `teal-tint`, `teal-wash`; texto y líneas `ink`, `ink-muted`, `nav-ink`, `line-strong` (borde de controles), `line-soft` (divisor fino dentro de una tarjeta), `line-faint` (separador de filas); estados `success`/`danger`/`warning` (+ `-bg`) y `alert-badge` (contador de pendientes).

**Formas y reglas de uso:**

- Tarjetas: `rounded-card` (20px) + `shadow-marea`, fondo blanco, **sin borde gris**. Modales: `rounded-modal` (24px), velo `bg-deep/45`. Menús y desplegables flotantes: `shadow-marea-lift`.
- Botones (shadcn `Button`, `botonPrimario`/`botonSecundario` de `form-ui.tsx`): en píldora (`rounded-full`). Secundario = `outline` con `border-line-strong text-nav-ink hover:bg-teal-wash`. Inputs y selects: `rounded-[12px]`.
- **Alto de los campos: 40 px (`h-10`)**, el del design system (tarjeta Formulario). Vale para `Input`, `Select`, `Textarea` (alto mínimo aparte), los `inputCls`/`selectCls` propios de cada pantalla, los filtros y los `<input type="date">`. El borde de los controles es `border-line-strong` (`--input` apunta a ese mismo token). Un botón o un cuadrado de filtro que va **en la misma fila** que un campo también mide `h-10` (`h-10 w-10` si es cuadrado), para que no quede desalineado. **No se usa** `h-9`, `h-11` ni `h-12` en un campo de formulario. Excepciones deliberadas: los campos compactos de 32 px dentro de filas de tabla, los de ancho fijo con `!h-9 !w-*` (Personal, Proveedores, Bienes de uso), la píldora de estado de la ficha del socio y las pantallas de acceso (login, crear cuenta, onboarding), que son 48 px.
- Pestañas y filtros: **píldoras**, nunca subrayado (`border-b-2`). Activa `bg-deep text-white`; inactiva blanca con `border-line-strong text-nav-ink hover:bg-teal-wash`.
- Tablas: encabezado en `text-primary`, sin mayúsculas ni `bg-gray-*`; filas separadas con `border-line-faint`; hover `hover:bg-teal-wash`.
- Chips y etiquetas: `rounded-full`, fondo `teal-tint` con texto `primary`. Un chip de estado usa `success`/`danger`/`warning` y **siempre lleva una palabra** (nunca solo color).
- `sage` no va como texto sobre blanco; `sea` no va para texto chico (usar `ink-muted`); `mark-slate` (gris del isotipo) es solo para piezas de marca y tampoco va como texto: el texto gris de un chip o etiqueta es `ink-muted` (`mark-slate` sobre `foam` tiene contraste 4,0, menos del 4,5 que pide el texto chico). Fondo de pantalla: `bg-foam`.
- Colores de Tailwind crudos (`red-*`, `amber-*`, `green-*`, `gray-*`, `purple-*`…) no se usan: se reemplazan por el token que corresponda.

**Excepciones deliberadas (no "arreglarlas"):**

- Botones destructivos: siguen con la receta de la regla 7 (`border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700`); no se migran a tokens.
- Modo oscuro: **no se usa**. `.dark` queda en `globals.css` inactivo, no se borra.
- La escala de grises genérica de shadcn (`--muted`, `--border`, etc.) se dejó como estaba.
- El logo sigue siendo el PNG (`public/landing/logoHeader.png`), no vectores.
- Los QR públicos (`qr/*`) dejan `PRIMARY`/`HEADER` como hex: la librería que dibuja el QR no entiende variables CSS.
- Colores propios con significado: las tres tarjetas de plan (Esencial/Premium/Élite), los avatares de colores de Equipo, los colores de cada columna del tablero de Tareas y las celdas por tipo de novedad de la planilla de Personal.
- Fuera del alcance: la landing (`/` y `v2`) y el recibo imprimible `ventas/recibo/[id]`.

Al agregar una pantalla nueva: partir de `Card`/`rounded-card shadow-marea`, `Button`, `Input` y las pestañas en píldora; no copiar clases de pantallas viejas con `rounded-2xl`, `border-gray-*` o `uppercase tracking-wide`.

### 8. Documentación del socio: el aislamiento vive en el código, no en la RLS

`documentos.vencimiento` tiene dos dueños distintos: el **seguro** lo carga solo el club (a mano, desde la ficha del socio) y el **certificado náutico** (`carnet_nautico`) lo carga y lo ve **solo el socio**; el club nunca lo lee. Como el web lee `documentos` con Drizzle / service role (la RLS no aplica), esa separación depende del código: toda consulta del lado del club que toque `documentos.vencimiento` **filtra `tipo = 'seguro'`** (ver `src/lib/documentacion-vencimientos.ts`) y `usuarios/[id]/page.tsx` descarta la fecha de cualquier otro tipo antes de mandarla al cliente. Lo inverso (el socio escribiendo la fecha del seguro desde la app) lo impide un trigger en la base (mig 0171). Antes de agregar una pantalla o query nueva sobre documentos, preguntarse: "¿esto le puede mostrar al club la fecha del certificado náutico?".

### 9. Módulos de administración (Personal, Proveedores, Bienes de uso, Cuentas a pagar, Circuito de pagos): solo admins, piezas compartidas

Legajo del personal (`/personal`), maestro de proveedores (`/proveedores`) y Bienes de uso (`/bienes-de-uso`) manejan datos sensibles (CUIL, CBU, retenciones, salud, costos): **solo `ADMIN_ROLES`**, validado en la página y en cada server action con `contextoAdmin()` (`src/lib/auth/contexto-admin.ts`, que devuelve el `guarderia_id` y el usuario). Cada id que llega del cliente se verifica contra ese `guarderia_id` antes de usarlo. Sus tablas tienen RLS de lectura solo para el admin del club; las escrituras van por Drizzle.

Piezas compartidas: adjuntos en el bucket privado `documentos` con `src/lib/archivos-privados.ts` (`legajos/`, `proveedores/`, `bienes/`; formato por magic bytes, ≤8 MB, links firmados de 1 h; nunca URL pública); listas desplegables que el club amplía (`src/lib/catalogos-club.ts` y la tabla `legajo_catalogo`, cuyo nombre es histórico: el `tipo` es texto libre y sirve a los tres módulos); componentes de formulario en `src/components/shared/form-ui.tsx`; validaciones de CUIT/CBU en `src/lib/legajo/validaciones.ts`. La tabla `proveedores` ya existía (mig 0088, sin uso): `nombre` es la razón social y `email` el correo de facturación.

**Cuentas a pagar** (`/cuentas-a-pagar`, tablas `cp_comprobantes*`, mig 0179) y **Circuito de pagos** (`/circuito-de-pagos`, `cp_pagos*`, mig 0180) siguen la misma regla (`contextoAdmin()`, scope por `guarderia_id`, adjuntos en `cuentas-a-pagar/` del bucket privado). Reglas de negocio que viven en el código: los importes se guardan siempre en positivo y el signo sale del tipo (FC/ND +, NC/anticipo −, `signoDe`); el saldo NO se guarda, es `total − Σ aplicaciones de pagos vigentes` (`aplicadoPorComprobante`); estados H→A manual, A→P automático al cancelar un pago, anular un pago devuelve el comprobante a H; el pago bloquea con `FOR UPDATE` los comprobantes que usa. Tesorería **deriva** de `cp_pago_medios` (no copia filas): cada medio de pago es un egreso en su instrumento (`instrumentoDeMedio`) y un pago anulado agrega el ingreso contrario en la fecha de anulación (`cargarLineasTesoreria`); no hay nada que sincronizar al anular.

---

## Convenciones de código

- **Schema de DB**: `src/lib/db/schema.ts` es la fuente de verdad de tipos. `pnpm db:generate` está roto — las migraciones SQL se escriben a mano en `supabase/migrations/` y se aplican desde el SQL Editor de Supabase o con un script `scripts/apply-X.mjs`. La carpeta `supabase/migrations/` también guarda triggers y funciones PL/pgSQL, no solo policies.
- **Supabase clients**: usar el correcto según contexto.
  - `src/lib/supabase/server.ts` — server components y server actions.
  - `src/lib/supabase/client.ts` — client components.
  - `src/lib/supabase/admin.ts` — solo para casos que requieran service role (cuidado).
- **Auth helpers**: `src/lib/auth/session.ts` para obtener usuario + rol + guardería actual.
- **Errores**: usar los tipados de `src/lib/auth/errors.ts` cuando aplique.
- **Tipos**: schema de DB es la fuente de verdad. Inferir tipos desde Drizzle (`InferSelectModel`, `InferInsertModel`).
- **UI**: componentes shadcn/ui en `src/components/ui/`, propios reusables en `src/components/shared/`.
- **Toasts**: usar `sonner` (`toast.success` / `toast.error`) después de cada server action. Mantener el inline para accesibilidad.
- **Uploads de archivos**: van por Server Action con `FormData`. El bodySizeLimit está seteado a 10 MB en `next.config.ts`. Si el archivo puede pasar de 10 MB, migrar a upload directo a Storage con Signed URL.
- **Palabras reservadas en nombres de columna**: evitarlas. Postgres reserva `offset`, `order`, `user`, etc. — aunque Drizzle teóricamente las quotea, en la práctica el comportamiento es errático (caso real: `espacios.offset` se renombró a `espacios.orden` en mig `0025` porque el UPDATE silenciosamente no aplicaba). Convención del repo: usar `orden` para columnas de ordenamiento (ver `marinas.orden`, `pisos.orden`, `naves.orden`, `espacios.orden`).
- **Debug de persistencia**: si un UPDATE devuelve éxito pero la UI no refleja el cambio (incluso después de refresh), **revisar primero todos los `.sort()` / `map` / `filter` en el page.tsx** antes de teorizar sobre Drizzle/RLS/cache. El caso típico es un sort post-query que pisa el orden de la query.
- **Auditoría desde Drizzle**: Drizzle usa el pooler de Supabase, que no propaga la sesión de auth. `auth.uid()` devuelve NULL en triggers si se llama desde Drizzle. Para pasar el user_id a triggers de auditoría, usar `set_config('app.current_user_id', id, true)` dentro de la misma transacción.
- **Policies RLS de embarcaciones no están en git**: las policies de INSERT/UPDATE de la tabla `embarcaciones` viven solo en el dashboard de Supabase, no en `supabase/migrations/`. Si aparece un error de RLS en embarcaciones, revisar `pg_policies` directamente en el SQL Editor antes de buscar en el repo.

---

## Flujo de trabajo

### Deploy

Se trabaja **directo en `main`**: commit local y, **solo cuando el usuario lo indica** ("commit y push", "subilo"), `git push`. Vercel deploya producción en cada push a `main` — no hay paso manual de deploy. No crear ramas ni PRs por iniciativa propia; si el usuario quiere una preview aparte, lo pide.

**Excepción: tareas de Cambalache OS (`/tarea`).** Lo que se trabaja con el comando `/tarea` (tareas marcadas "Para agente" en Cambalache OS) va en una rama `tarea-<código>` y un PR, **nunca directo a `main`**. El agente no mergea ni pasa la tarea a hecha: el PR lo revisa y lo mergea una persona, y el preview de Vercel del PR sirve para probarlo antes de que llegue a producción. Todo lo demás sigue directo a `main`.

Consecuencia: **un push es un deploy**. Antes de pushear, lo de la sección siguiente tiene que estar hecho, y los commits que muevan plata o datos (facturación, cobranzas, migraciones) tienen que dejar dicho en su mensaje qué se verificó y qué no.

Las migraciones SQL se aplican a producción **antes** del push que las necesita (con un script `--use-system-ca` desde la raíz, o el SQL Editor), así el deploy nunca corre contra una base sin la columna.

### Commits

Estilo conventional commits en español: `feat(area): descripcion`, `fix(area): descripcion`, etc. Ver `git log` para ejemplos.

Husky + lint-staged corren prettier y eslint en cada commit. Si un hook falla, arreglar la causa — nunca usar `--no-verify`.

### Manuales

Los manuales que se entregan a los clientes viven en `docs/` (`manual-admin.md`, `manual-super-admin.md`, `manual-payway.md`) y **se actualizan en el mismo cambio que la feature**, no después. Al tocar comportamiento documentado:

1. Editar el `.md` correspondiente.
2. Regenerar con `node scripts/generate-pdfs.mjs` (procesa los tres; usa Chrome headless — no usar `md-to-pdf`).
3. Revertir con `git checkout --` los `.pdf`/`.html` cuyo `.md` no cambió: el render mete churn de metadata aunque el contenido sea idéntico.

Regla del usuario, permanente: una feature sin su manual actualizado no está terminada.

### Antes de pushear

1. `pnpm typecheck` y `pnpm lint` en verde (lint-staged solo mira los archivos tocados; un cambio de tipo puede romper otro archivo).
2. Verificar el cambio andando, no solo el diff: con el dev server local (`NODE_OPTIONS=--use-system-ca pnpm dev`, el usuario hace el login) o, si no se puede, decirlo explícitamente en el mensaje del commit y al usuario.
3. Si toca features sensibles (auth, roles, multi-tenancy, facturación), probar el caso feliz **y** el caso de borde.

---

## Integraciones externas

- **Supabase** — Auth, Postgres, RLS. Único proyecto (prod).
- **Resend** — Emails transaccionales (aprobación de socios, invitaciones, etc.). Cliente en `src/lib/email/resend.ts`. Los mails de Supabase Auth (confirmación, reset) son un canal aparte, configurado directo en el dashboard de Supabase.
- **App mobile** — repo separado pero **comparte la misma DB Supabase**. La comunicación entre web y mobile es vía tablas compartidas y triggers Postgres. Antes de cambiar una tabla compartida (`solicitudes_lavado`, `porteria_invitados`, `actividad_porteria`, `tareas`, `notificaciones`, etc.), pensar si rompe algo del lado mobile. Suman a esa lista, desde oct-2026: `documentos` (la app escribe el vencimiento del certificado náutico), `reglamentos_club` y `reglamento_aceptaciones` (el PDF del reglamento NO se lee con una policy de storage: la app lo pide a `POST /api/reglamento/url` con su JWT, mismo patrón que `/api/facturas/pdf`), las columnas `guarderias.acceso_externo_art*` y `guarderias.dias_morosidad`, y el trigger `porteria_bloquear_moroso_trg` con las funciones `estoy_moroso` y `socio_moroso_para_seguridad`. **Un trigger que puede rechazar inserts sobre `porteria` tiene que fallar abierto** (ante un error inesperado deja pasar): un trigger roto sobre esa tabla ya dejó a todos los socios sin poder informar salidas (2026-09-11, hotfix mobile `0034`).
- **Publicar en NautiShop desde el panel** (`/nautishop`, solo `ADMIN_ROLES` vía `contextoAdmin()`) escribe en tablas que son de la mobile (`marketplace_embarcaciones`, `marketplace_propiedades`) y en el bucket `marketplace-imagenes`. Las categorías, campos y papeles salen de `src/lib/marketplace/config-publicacion.ts`, que es una **copia** de `lib/marketplace-config.ts` de la mobile: si allá cambia, se copia de nuevo (no se edita a mano). Las reglas del formulario están en `src/lib/marketplace/publicar.ts` (compartidas cliente/servidor) y las acciones en `actions/nautishop.ts`: todo se scopea por `owner_id` = el perfil del admin (nunca por club) y `en_nautishop` **no se escribe** (lo mantienen triggers). No hay aprobación previa: salen activas al instante y vencen a los 90 días.
- **Expo Push** — notificaciones push a iOS/Android. Tokens en tabla `device_tokens`. Envío en `src/lib/push-notifications.ts`. Cron en `api/cron/notificaciones-push` **tres veces por día** (11/17/23 UTC = 8/14/20 ART): esas tres corridas son los turnos Mañana/Tarde/Noche de las push programadas (`super-admin/notificaciones/turnos.ts` — si cambiás el horario en `vercel.json`, cambialo ahí también). Una push fallida **no se reintenta** (decisión de producto).
- **tusfacturas.app** — emisión de facturas AFIP. Cliente y mappers en `src/lib/tusfacturas/`. Las credenciales `TUSFACTURAS_*` son las master de NauticaApp (solo para el alta del POS); cada guardería factura con sus propias credenciales que TusFacturas devuelve al alta.
- **Vercel Cron** — cinco jobs: `api/cron/mensuales` (auto-emisión + débito automático Payway, una vez por día para los clubes cuyo día de facturación es hoy), `api/cron/notificaciones-push` (3 corridas por día, ver arriba), `api/cron/historial-plan-mensual` y `api/cron/vencimientos-documentos` (todos los días 11 UTC = 8 ART: avisa al socio, con campanita y push, que su seguro o su certificado náutico vence en 7 días o menos; idempotente por el índice único de `notificaciones`, mig 0171) y `api/cron/mantenimiento-bienes` (mismo horario: manda por mail —Resend— los avisos de los planes de mantenimiento preventivo de Bienes de uso, uno "previo" a ≤7 días y otro "el día"; idempotente por `bien_uso_avisos`; `?dryRun=1` solo informa a quién avisaría). Si tocás ese código, considerar idempotencia (pueden correrse dos veces).
- **Pre-launch gate** — Basic Auth sobre toda la web, en `src/middleware.ts`. **Está apagado desde el 2026-09-16** (se borraron las env vars `PRELAUNCH_GATE_USER` y `PRELAUNCH_GATE_PASSWORD` en Vercel; la web es pública). El código queda: para reactivarlo alcanza con volver a setear las dos vars y redeployar. Rutas excluidas del gate cuando está activo: `/auth/*`, `/api/cron/*`, `/api/webhooks/*`, `/api/devices/*`, `/api/mareas/*`, `/api/reglamento/*`, `/api/delete-account`, `/eliminar-cuenta`, `/privacidad`, `/terminos*`, `/publicacion/*`, `/negocio/*`.
- **Buscadores (SEO)** — `src/app/robots.ts` y `src/app/sitemap.ts` generan `/robots.txt` y `/sitemap.xml`; la lista de rutas privadas y el `NOINDEX` viven en `src/lib/seo.ts`. Solo se indexan la landing, `/socio` (página para socios; `/v2/socio` redirige a ella), `/terminos`, `/privacidad` y `/eliminar-cuenta`. Si agregás una sección nueva a la app (una ruta top-level dentro de `(dashboard)`), sumala a `RUTAS_PRIVADAS`; si agregás un árbol de rutas nuevo fuera de los layouts que ya exportan `NOINDEX`, exportalo desde su layout.
- **Gate de Términos y Condiciones** — el gate que obliga a aceptar T&C vive en el layout de `(dashboard)`, no en middleware. Esto es intencional: middleware corre en Edge Runtime y no puede consultar la DB (Drizzle/Supabase no son compatibles con Edge). Si necesitás agregar un gate similar que requiera consultar la DB, hacerlo en el layout del grupo de rutas correspondiente, no en `middleware.ts`.

---

## Antes de proponer cambios

- **Leer el código existente primero.** Hay patrones establecidos (server actions, scoping, validación) — seguirlos en lugar de inventar nuevos.
- **No agregar abstracciones especulativas.** Si hay tres usos similares, repetir está bien; abstraer recién cuando hay un patrón claro.
- **No agregar dependencias sin justificación.** El stack ya cubre la mayoría de los casos.
- **Cambios destructivos** (drop de columnas, borrar features, romper APIs públicas) → confirmar con el usuario antes.

---

## Comandos frecuentes

```bash
pnpm dev              # desarrollo
pnpm typecheck        # antes de pushear, idealmente
pnpm lint
pnpm db:generate      # tras cambios en schema.ts (actualmente roto en Windows — las migraciones van a mano)
pnpm db:studio        # inspeccionar la DB
node scripts/generate-pdfs.mjs   # regenera los manuales de docs/
```

**Windows + certificado de Supabase.** En esta máquina Node no confía en la CA que firma el certificado de Supabase: el dev server arranca pero el login falla con "Ocurrió un error inesperado" (`UNABLE_TO_VERIFY_LEAF_SIGNATURE` en el log), y cualquier script contra la DB falla igual. Correr con la CA del sistema:

```bash
NODE_OPTIONS=--use-system-ca pnpm dev
node --env-file=.env.local --use-system-ca scripts/lo-que-sea.mjs
```

Los scripts contra la DB se corren desde la raíz del repo (para que resuelva `postgres`) y **se borran después** si son temporales.
