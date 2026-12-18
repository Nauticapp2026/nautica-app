# Náutica App

SaaS multi-tenant para guarderías náuticas: gestión de espacios y embarcaciones, socios, tareas operativas, tarifario, facturación electrónica (AFIP vía tusfacturas.app), administración (tesorería, personal, proveedores, bienes de uso, cuentas a pagar), comunicaciones, notificaciones push y QR para invitados.

**Stack:** Next.js 16 · React 19 · TypeScript · Supabase (Auth + Postgres + RLS) · Drizzle ORM · Tailwind 4 · shadcn/ui · Vercel

---

## Features

### Operación

- **Multi-tenant** — cada club opera en su propio silo. Toda la data está scopeada por `guarderia_id` con RLS en Supabase.
- **Onboarding guiado** — wizard de 10 pasos: alta de cuenta, datos del club, horarios, equipo, espacios, elección de plan, info de pago, demo con Calendly y aceptación de T&C.
- **Dashboard operativo** — alertas, pendientes, ocupación de espacios, métricas de cobranza y tendencia; socios por navegar y navegando. Todo en zona horaria Argentina.
- **Espacios y embarcaciones** — estructura jerárquica (marinas/naves → pisos → espacios), asignación de embarcaciones, reordenamiento drag-and-drop, mudanzas entre espacios. Cuatro estados: disponible, ocupado, reservado y **bloqueado** (fuera de servicio, con motivo libre; no se puede asignar ni recibir una mudanza, y queda fuera del total alquilable del dashboard).
- **Socios** — alta individual o carga masiva (`.xlsx`), perfil completo con embarcaciones, historial de movimientos y facturación. Baja con motivo y fecha; avisos de facturas vencidas y de documentación por vencer en la lista.
- **Solicitudes de membresía** — flujo mobile → web: el socio solicita desde la app, el admin valida y aprueba; notificación por email vía Resend.
- **Tareas** — admin crea y asigna; operario ve y resuelve. Vinculadas a salidas/entradas y lavados.
- **Tarifario** — definición de tarifas por servicio y unidad (metros / pies).
- **Personal** — legajo del personal del club: datos personales, laborales, de seguridad e higiene, familia, documentación, licencias y planilla de horas. Datos sensibles: solo `ADMIN_ROLES`.

### Administración y finanzas

- **Ventas y facturación** — movimientos mensuales automáticos (Vercel Cron), emisión de facturas A/B/C contra AFIP vía tusfacturas.app, saldo a favor, certificado AFIP, múltiples centros emisores (puntos de venta) por club.
- **Cuenta corriente y cobranzas** — registro de cobros aplicados a comprobantes, saldo a favor FIFO, notas de crédito, anulación con período configurable por club; **estado de cuenta** del socio imprimible y enviable por mail (PDF adjunto). Débito automático con Payway.
- **Tesorería** — libro de caja por instrumento, rubros y subrubros, movimientos manuales, MIC/MEC, operaciones en dólares, cierre de caja en PDF, anulación con motivo y fecha.
- **Proveedores** — maestro de proveedores con datos impositivos, CBU, retenciones y documentación adjunta.
- **Bienes de uso** — maquinarias y bienes del club, con planes de mantenimiento preventivo y avisos por mail (cron propio).
- **Cuentas a pagar** — comprobantes de proveedores (FC/ND/NC/anticipos). El importe se guarda siempre en positivo y el signo sale del tipo; el saldo no se guarda, se calcula.
- **Circuito de pagos** — pagos a proveedores con varios medios por pago, aplicación a comprobantes y anulación. Tesorería **deriva** de los medios de pago, no copia filas.
- **Exportación** — Ventas, Cobranzas, Cuenta Corriente y Espacios exportan a Excel (`.xlsx`, exceljs), PDF (jspdf) y CSV, siempre con las mismas columnas que la tabla en pantalla.

### Comunicación y contenido

- **Comunicaciones** — envío masivo a socios del club.
- **Publicaciones (NautiShop)** — avisos de amarras y camas que publica el club.
- **Tienda** — restaurante propio del club: carta, productos, ofertas del día y bandeja de pedidos.
- **Notificaciones push** — Expo Push a iOS/Android, segmentadas por plan (esencial / premium / elite). Envío inmediato o programado por día y turno (8/14/20 hs); cron tres veces por día.
- **Marketplace de usuarios** — las publicaciones las cargan los usuarios desde la app (embarcaciones, propiedades, servicios). El web aporta dos piezas: la **moderación de denuncias** en super admin y una **página pública por aviso** (`/publicacion/<tipo>/<id>`), que es lo que abre el botón Compartir de la app. La página sirve solo avisos activos y no vencidos, y lleva `noindex` (muestra los datos de contacto que cargó el dueño).
- **Reglamento del club** — PDF que el club publica y el socio acepta desde la app.

### Plataforma

- **Planes** — tres planes DB-driven (Esencial, Premium, Élite) con features y cupos configurables desde el panel super admin.
- **Super admin** — panel cross-tenant: guarderías, usuarios globales, salidas de todos los clubes (listado para Prefectura con Excel), comunicaciones, publicidades, notificaciones, moderación (contenido de clubes + denuncias del marketplace), negocios (aprobación de restaurantes y servicios), pricing y Términos y Condiciones.
- **QR público** — vistas de embarcación e invitado para escaneo en el muelle, sin login.
- **Mareas y altura de ríos** — `/api/mareas` (scraper del Servicio de Hidrografía Naval) y `/api/alturas` (altura de ríos de Prefectura vía ArcGIS).
- **Términos y Condiciones** — versiones publicables desde super admin; gate en el layout del dashboard hasta que el usuario acepta la versión vigente.
- **Política de privacidad** — página pública en `/privacidad`.
- **Responsive** — sidebar con drawer en mobile; pantallas pensadas para uso desde celular en muelle.

---

## Roles

| Rol                     | Acceso                                                          |
| ----------------------- | --------------------------------------------------------------- |
| `administrador_general` | Acceso total dentro de su guardería                             |
| `administrativo`        | Igual que `administrador_general` (mismos permisos)             |
| `contable`              | Igual que `administrador_general` (mismos permisos)             |
| `operario`              | Tareas asignadas y operativa básica                             |
| `marinero`              | Operativa de marina (mobile)                                    |
| `seguridad`             | Portería — opera desde la app mobile, sin pantallas web propias |
| `comunicaciones`        | Staff operativo                                                 |
| `mantenimiento`         | Staff operativo                                                 |
| `restaurantes`          | Staff operativo                                                 |
| `socio`                 | App mobile únicamente                                           |
| `invitado`              | Asignable como membership; sin pantallas web                    |
| `proveedor`             | Asignable como membership; sin pantallas web                    |

> **Ojo:** `administrador_general`, `administrativo` y `contable` forman el grupo `ADMIN_ROLES` y tienen **exactamente los mismos permisos**. Todo gate que chequea `isAdmin` acepta los tres.

El **super admin** no es un rol de guardería sino un flag en `profiles.is_super_admin`. Tiene acceso al panel `/super-admin/` y bypass de RLS.

Definidos en `src/config/roles.ts` (`ADMIN_ROLES`, `STAFF_ROLES`, `MEMBERSHIP_ROLES`).

---

## Navegación del panel

```
Dashboard
Operación        Socios · Solicitudes · Tareas · Espacios · Tarifario · Personal
Administración   Ventas · Cobranzas · Tesorería · Bienes de uso · Proveedores ·
                 Cuentas a pagar · Circuito de pagos
Comunicación     Publicaciones · Comunicaciones
Tienda
Mi perfil
```

---

## Estructura

```
src/
├── app/
│   ├── (auth)/                 # login, signup, accept-invite, reset-password
│   ├── (onboarding)/           # wizard de alta de guardería (10 pasos)
│   ├── (dashboard)/
│   │   ├── (admin)/            # dashboard, usuarios, solicitudes-socio, espacios,
│   │   │                       # tarifario, personal, ventas, cobranzas, tesoreria,
│   │   │                       # bienes-de-uso, proveedores, cuentas-a-pagar,
│   │   │                       # circuito-de-pagos, publicaciones, comunicaciones,
│   │   │                       # tienda, configuracion
│   │   └── tareas/             # accesible por admin y operario
│   ├── super-admin/            # panel cross-tenant: guarderias, usuarios, salidas,
│   │                           # comunicaciones, publicidades, notificaciones,
│   │                           # moderacion, negocios, pricing, terminos
│   ├── api/
│   │   ├── cron/               # mensuales, notificaciones-push, historial-plan-mensual,
│   │   │                       # vencimientos-documentos, mantenimiento-bienes
│   │   ├── devices/register/   # registro de tokens push (mobile)
│   │   ├── mareas/             # scraper SHN
│   │   ├── alturas/            # altura de ríos de Prefectura (ArcGIS)
│   │   ├── facturas/pdf/       # link fresco del PDF de un comprobante (mobile)
│   │   ├── reglamento/url/     # link firmado del PDF del reglamento (mobile)
│   │   ├── gastro/             # notificaciones de pedidos de restaurante
│   │   ├── lavado/ marineros/ tareas/   # puentes de push transaccional (mobile)
│   │   ├── payway/             # alta de tarjeta de débito automático (mobile)
│   │   ├── delete-account/     # baja de cuenta (requisito de las tiendas)
│   │   └── webhooks/tusfacturas/
│   ├── qr/                     # vistas QR públicas (embarcación / invitado)
│   ├── publicacion/[tipo]/[id]/ # página pública de un aviso del marketplace
│   ├── terminos/               # T&C público + flujo de aceptación
│   ├── privacidad/             # política de privacidad
│   ├── eliminar-cuenta/        # instructivo público de baja de cuenta
│   ├── actions/                # server actions (auth, espacios, tareas, facturación,
│   │                           # tesorería, legajo, proveedores, bienes-uso,
│   │                           # cuentas-a-pagar, pagos, onboarding, etc.)
│   │   └── super-admin/        # actions del panel super admin
│   └── page.tsx                # landing pública con pricing
│
├── components/
│   ├── ui/                     # shadcn/ui
│   ├── shared/                 # sidebar, marina-switcher, user-menu, form-ui,
│   │                           # markdown-view, exportar-menu, etc.
│   └── landing/                # secciones de la home pública
│
├── lib/
│   ├── supabase/               # clients server / browser / admin
│   ├── db/                     # drizzle schema + conexión
│   ├── auth/                   # session helpers, errors, términos, contexto-admin
│   ├── email/                  # resend client + templates
│   ├── tusfacturas/            # client + mappers para AFIP
│   ├── facturacion/ pagos/ tesoreria/ cuentas-a-pagar/
│   ├── legajo/ proveedores/ bienes-uso/
│   ├── marketplace/            # vocabulario, reportes y página pública de avisos
│   ├── dashboard/              # métricas, pendientes, salidas
│   ├── pricing/                # config de planes + historial
│   ├── payway/                 # débito automático
│   ├── archivos-privados.ts    # bucket privado + links firmados
│   ├── push-notifications.ts   # Expo Push API
│   ├── seo.ts                  # rutas privadas + NOINDEX
│   └── shn.ts / arcgis-alturas.ts   # mareas y altura de ríos
│
├── config/
│   └── roles.ts                # definición de roles y grupos
│
└── middleware.ts               # auth + redirección por rol + pre-launch gate
```

---

## Setup local

### Prerrequisitos

- Node.js 20+
- pnpm 9+
- Acceso al proyecto Supabase y credenciales de tusfacturas.app

### Pasos

```bash
git clone git@github.com:Nauticapp2026/nautica-app.git
cd nautica-app
pnpm install

cp .env.example .env.local
# completar .env.local con los valores (ver sección siguiente)

pnpm dev
```

App en `http://localhost:3000`.

> **Los valores no se pueden recuperar de Vercel.** Las variables están creadas con el tipo _Sensitive_, que Vercel no deja volver a leer: `vercel env pull` las devuelve como el literal `[SENSITIVE]`. Hay que tomarlas del dashboard de Supabase (y la password de la base de donde esté anotada: resetearla rompe producción hasta que se actualicen `DATABASE_URL` y `DIRECT_URL` en Vercel).

> **Windows:** si el login falla con "Ocurrió un error inesperado" y el log dice `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, Node no confía en la CA del certificado de Supabase. Arrancá con `NODE_OPTIONS=--use-system-ca pnpm dev` (y los scripts contra la DB con `node --use-system-ca ...`).

---

## Variables de entorno

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Drizzle (Postgres)
DATABASE_URL=          # pooler puerto 6543 (serverless)
DIRECT_URL=            # direct puerto 5432 (migraciones)

# App
NEXT_PUBLIC_APP_URL=   # con www en prod (ej. https://www.nauticapp.club)
NEXT_PUBLIC_SOPORTE_TEL=

# Crons (Vercel los manda en el header Authorization)
CRON_SECRET=

# Pre-launch gate (Basic Auth). APAGADO desde 2026-09-16: las dos vars se
# borraron en Vercel y la web es pública. Para reactivarlo, volver a setearlas.
PRELAUNCH_GATE_USER=
PRELAUNCH_GATE_PASSWORD=

# Resend (emails transaccionales)
RESEND_API_KEY=

# TusFacturas / AFIP — credenciales master, solo para el alta del POS.
# Cada guardería factura con las suyas, que TusFacturas devuelve al alta.
TUSFACTURAS_USERTOKEN=
TUSFACTURAS_APIKEY=
TUSFACTURAS_APITOKEN=
TUSFACTURAS_RUBRO_GRUPO=Servicios
TUSFACTURAS_WEBHOOK_SECRET=

# Payway (débito automático)
PAYWAY_SANDBOX=
NEXT_PUBLIC_PAYWAY_SANDBOX=

# ArcGIS (altura de ríos de Prefectura)
ARCGIS_CLIENT_ID=
ARCGIS_CLIENT_SECRET=
ARCGIS_USERNAME=
ARCGIS_PASSWORD=
ARCGIS_ALTURAS_LAYER_URL=

# Expo Push Notifications (opcional — aumenta rate limits)
EXPO_ACCESS_TOKEN=
```

> **Dos variables que están en Vercel y este repo no lee:** `EXPO_PUBLIC_API_URL`
> (es de la app mobile) y `TUSFACTURAS_PUNTO_VENTA` (quedó de arrastre; el punto
> de venta sale de `guarderia_centros_emisores`). No hacen falta en `.env.local`.

> **Nota sobre `NEXT_PUBLIC_APP_URL`**: debe incluir `www` en producción. TusFacturas rechaza el alta del POS si la URL hace redirect (307) — y el dominio sin www redirige al con www.

---

## Scripts

```bash
pnpm dev              # desarrollo local
pnpm build            # build de prod
pnpm typecheck        # tsc --noEmit
pnpm lint             # eslint
pnpm format           # prettier --write
pnpm format:check     # prettier --check

pnpm db:studio        # UI de Drizzle para inspeccionar la DB

node scripts/generate-pdfs.mjs   # regenera los manuales de docs/ (html + pdf) a partir de los .md
```

> `pnpm db:generate` está roto en este repo — las migraciones se escriben a mano en `supabase/migrations/` y se aplican desde el SQL Editor de Supabase.

---

## Migraciones

Las migraciones van en `supabase/migrations/` con el formato `XXXX_descripcion.sql`. Incluyen DDL, RLS policies, triggers y funciones PL/pgSQL. Se aplican manualmente desde el SQL Editor de Supabase (no con `drizzle-kit migrate`).

Se aplican a producción **antes** del push que las necesita, así el deploy nunca corre contra una base sin la columna.

---

## Deploy

Deploy automático en Vercel: **todo push a `main` va a producción**. No hay paso manual de deploy.

Se trabaja **directo en `main`**: commit local y `git push` cuando corresponda. No se crean ramas ni PRs por costumbre; si hace falta una preview aparte, se pide.

**Excepción:** las tareas de Cambalache OS (comando `/tarea`) van en una rama `tarea-<código>` y un PR, nunca directo a `main`. El PR lo revisa y lo mergea una persona.

Como un push es un deploy, antes de pushear:

1. `pnpm typecheck` y `pnpm lint` en verde.
2. Verificar el cambio andando, no solo el diff. Si no se pudo, decirlo explícitamente en el mensaje del commit.
3. Si toca auth, roles, multi-tenancy o facturación, probar el caso feliz **y** el de borde.

Los manuales de `docs/` se actualizan en el mismo cambio que la feature, no después.

---

## Integraciones

| Servicio            | Propósito                                                                                                                                                                                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Supabase**        | Auth, Postgres, RLS, Storage (bucket privado `documentos`)                                                                                                                                                                                                                                |
| **Resend**          | Emails transaccionales (invitaciones, aprobación de socios, avisos de mantenimiento)                                                                                                                                                                                                      |
| **tusfacturas.app** | Facturación electrónica AFIP (facturas A/B/C)                                                                                                                                                                                                                                             |
| **Payway**          | Débito automático de cobranzas                                                                                                                                                                                                                                                            |
| **Expo Push**       | Notificaciones push a iOS/Android                                                                                                                                                                                                                                                         |
| **Vercel Cron**     | Cinco jobs: movimientos mensuales + débito automático, push programadas (3 corridas/día), historial de plan, vencimientos de documentos, mantenimiento de bienes de uso                                                                                                                   |
| **SHN**             | Scraper de mareas del Servicio de Hidrografía Naval                                                                                                                                                                                                                                       |
| **Prefectura**      | Altura de ríos vía ArcGIS (el token queda del lado del server)                                                                                                                                                                                                                            |
| **Calendly**        | Agenda de demo en el onboarding (paso 8)                                                                                                                                                                                                                                                  |
| **App mobile**      | Repo separado que comparte la misma DB Supabase. Tablas compartidas: `solicitudes_lavado`, `porteria`, `porteria_invitados`, `actividad_porteria`, `tareas`, `notificaciones`, `device_tokens`, `documentos`, `reglamentos_club`, `reglamento_aceptaciones`, `marketplace_*`, `gastro_*`. |

> **Antes de tocar una tabla compartida**, pensar si rompe algo del lado mobile. Un trigger que puede rechazar inserts sobre `porteria` tiene que **fallar abierto**: uno roto ya dejó a todos los socios sin poder informar salidas.

---

## Convenciones

- Server Actions en `src/app/actions/` para todas las mutaciones. Los `api/` solo para webhooks, crons y los puentes que consume la app mobile.
- Los archivos `'use server'` **solo exportan async functions**. Una const o un type exportado desde ahí pasa el typecheck y crashea en runtime.
- Tipos inferidos desde el schema de Drizzle (`InferSelectModel`, `InferInsertModel`).
- Validación con Zod en todos los bordes (server actions, route handlers).
- Auth y permisos: `middleware.ts` + helpers de `src/lib/auth/session.ts`. Los módulos de administración usan `contextoAdmin()`.
- Zona horaria Argentina (`America/Argentina/Buenos_Aires`) en todo lo que se muestre al usuario.
- Diseño: estética "Marea", con los tokens de `globals.css`. No se escriben hex a mano. Ver `CLAUDE.md` regla 7.1.
- Husky + lint-staged corren lint/prettier en cada commit.

Las reglas completas para trabajar en el repo están en [`CLAUDE.md`](CLAUDE.md).
