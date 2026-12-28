# Manual del Super Admin — NauticApp

Guía paso a paso para gestionar la plataforma NauticApp desde el panel de super administración.

> Este panel es de uso exclusivo del equipo de NauticApp. Permite gestionar todas las guarderías, usuarios globales, contenido de la app y configuración de planes, de forma transversal a todos los clubes.

---

## Índice

1. [Acceso al panel](#1-acceso-al-panel)
2. [Inicio — Métricas de plataforma](#2-inicio--métricas-de-plataforma)
3. [Guarderías](#3-guarderías)
4. [Usuarios](#4-usuarios)
5. [Comunicaciones](#5-comunicaciones)
6. [Publicidades](#6-publicidades)
7. [Moderación](#7-moderación)
8. [Negocios](#8-negocios)
9. [Salidas](#9-salidas)
10. [Notificaciones push](#10-notificaciones-push)
11. [Pricing](#11-pricing)
12. [Términos y Condiciones](#12-términos-y-condiciones)

---

## 1. Acceso al panel

1. Ingresá a **www.nauticapp.club** con tu cuenta de super admin.
2. El panel super admin se encuentra en **/super-admin**. Si tu cuenta tiene el flag de super admin activado, el sistema te redirige automáticamente.
3. La navegación lateral muestra las secciones, en este orden: Inicio, Guarderías, Usuarios, **Salidas**, Comunicaciones, Publicidades, Notificaciones, Moderación, Pricing y Términos.

---

## 2. Inicio — Métricas de plataforma

La pantalla de inicio muestra el estado global de la plataforma en cinco tarjetas:

| Tarjeta            | Qué mide                                                         |
| ------------------ | ---------------------------------------------------------------- |
| Guarderías activas | Clubes con acceso habilitado al dashboard                        |
| Cuentas            | Total de cuentas de usuario en la plataforma                     |
| Super admins       | Cantidad de usuarios con flag de super admin                     |
| Espacios totales   | Suma de todos los espacios (amarras + camas) de todos los clubes |
| Embarcaciones      | Total de embarcaciones registradas en la plataforma              |

---

## 3. Guarderías

Vista y administración de todos los clubes registrados en la plataforma.

### Ver la lista de guarderías

La tabla muestra por cada guardería: nombre, slug, ubicación, plan, estado, cantidad de usuarios, espacios, embarcaciones, tarifa mensual, facturado este mes y fecha de alta.

- Usá la barra de búsqueda para filtrar por nombre, slug o ciudad.
- El contador muestra "X de Y guarderías" con el resultado del filtro.

### Ver el historial de plan de una guardería

Hacé clic en el ícono de expansión (flecha) a la izquierda del nombre de la guardería. Se despliega una tabla con el historial de cambios de plan:

- **Desde** — fecha desde la que aplica ese plan.
- **Plan** — nombre del plan (esencial / premium / elite).
- **Rate** — precio por espacio en ese momento.
- **Espacios** — cantidad de espacios activos al momento del cambio.
- **Tarifa mensual** — importe resultante.

### Activar o desactivar una guardería

El botón de estado en la columna **Estado** muestra **Activa** (verde) o **Pendiente** (amarillo).

**Para activar:**

1. Hacé clic en el botón **Pendiente** de la guardería.
2. El sistema pide confirmación: "¿Activar la guardería [nombre]? Sus usuarios van a poder ingresar al dashboard."
3. Confirmá. La guardería queda activa de inmediato.

**Para desactivar:**

1. Hacé clic en el botón **Activa**.
2. Confirmá. Los usuarios del club no van a poder acceder al dashboard hasta que se reactive. La app mobile no se ve afectada.

### Eliminar una guardería

> Esta acción es **irreversible**. Borra todos los datos de la guardería: espacios, embarcaciones, facturación, comunicaciones y configuración. Las cuentas de los usuarios **no** se borran — pueden seguir teniendo acceso a otras guarderías.

1. Hacé clic en el botón **Eliminar** (rojo) en la fila de la guardería.
2. Leé el resumen de lo que se va a borrar: memberships, espacios y embarcaciones.
3. Confirmá para proceder.

### Resetear una guardería (dejarla de cero)

Para **clubes de prueba**: borra toda la operación pero el club sigue existiendo con su configuración, como recién salido del onboarding. Sirve para volver a empezar una demo o una carga sin crear el club de nuevo.

1. Hacé clic en **Resetear** (ámbar) en la fila de la guardería.
2. Leé el detalle y **escribí el nombre exacto del club** para confirmar. Sin el nombre exacto no hace nada.
3. Al terminar, un resumen te dice cuántos socios, comprobantes, movimientos y archivos se borraron.

| Se borra                                                                                                                                                                                                                                                                                                                                                                                                                                       | Se conserva                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Socios **y sus cuentas**, embarcaciones, toda la estructura de espacios (áreas, marinas, naves, pisos, espacios), tarifario, servicios contratados, cuenta corriente, comprobantes, cobranzas, débitos Payway y tarjetas, tareas, salidas, lavados, invitados y accesos, solicitudes, comunicaciones, mails masivos y publicaciones (con sus archivos). **También el punto de venta, los centros emisores y las credenciales de TusFacturas.** | El club y su configuración: razón social, CUIT y condición IVA, plan e historial de plan, horarios, credenciales Payway, fotos, período de anulación. El **equipo** completo (admins, operarios, seguridad) y sus invitaciones pendientes. |

**La numeración vuelve a 1**: el próximo recibo es RC-000001 / RI-000001, el próximo comprobante interno CI-000001, y el próximo socio es el #1.

**Después del reset, el club tiene que volver a configurar Datos Impositivos** (punto de venta y certificado). Es a propósito: las credenciales de TusFacturas que un club tiene guardadas son las que le devolvió la **cuenta madre** al dar de alta su punto de venta. Si la madre cambió (por ejemplo, pasó a la cuenta de prueba), un club que conservara las viejas seguiría facturando contra la cuenta anterior. Al soltarlas, el alta nueva sale contra la madre vigente.

> **No se puede resetear un club si alguno de sus socios también es socio de otro club.** La cuenta corriente cuelga del socio, no del club, y borrarla le borraría también la del otro club. El botón avisa quién es y no hace nada.

> **Facturas ARCA:** el reset borra el registro local de las facturas aunque ARCA las tenga aceptadas. Por eso es una herramienta para clubes de **prueba**. En un club real con facturas emitidas, no usarlo.

> Esta acción es **irreversible**. Si querés borrar el club entero, usá **Eliminar**.

---

## 4. Usuarios

Vista global de todas las cuentas de la plataforma, con gestión de roles y accesos.

### Ver la lista de usuarios

La tabla muestra por cada usuario: email, nombre, guarderías a las que pertenece con su rol, estado de super admin, estado de **Prefectura**, y versión de Términos y Condiciones aceptada.

- Usá la barra de búsqueda para filtrar por email o nombre.

### Gestionar los roles de un usuario en sus guarderías

En la columna **Memberships** se muestra cada guardería donde el usuario tiene acceso, con su rol actual.

**Cambiar el rol en una guardería:**

1. En la fila del usuario, encontrá la guardería correspondiente.
2. Usá el selector de rol para cambiar entre los roles disponibles.
3. El cambio se guarda automáticamente.

**Quitar a un usuario de una guardería:**

1. Hacé clic en la **X** junto a la guardería correspondiente.
2. El usuario pierde el acceso a ese club. Su cuenta global permanece activa.

### Asignar o quitar el flag de super admin

La columna **Super admin** muestra **Sí** (azul) o **No** (outline).

- Hacé clic en el botón para alternar el estado.
- No podés quitarte el flag de super admin a vos mismo.

### Usuarios de Prefectura

Un **usuario de Prefectura** ve **solamente Salidas** (las de todos los clubes, para consultar y descargar el Excel). No ve ninguna otra sección del panel ni pertenece a un club. Cuando entra, va directo a Salidas.

**Crear uno nuevo:**

1. Arriba de la tabla, hacé clic en **Nuevo usuario de Prefectura**.
2. Completá nombre, apellido y email, y hacé clic en **Enviar invitación**.
3. La persona recibe un mail para crear su contraseña y entra a Salidas.

**Dar o quitar el acceso a una cuenta que ya existe:** en la columna **Prefectura** hacé clic en el botón (**Sí** / **No**). Un super admin ya puede ver Salidas, por eso en su fila el botón está deshabilitado.

**Dar de baja a un usuario de Prefectura:** quitale el acceso con el mismo botón, o eliminá la cuenta con **Eliminar**.

### Ver el estado de Términos aceptados

La columna **Términos** muestra la versión que el usuario aceptó y la fecha.

- Si la versión aceptada es **anterior a la vigente**, el texto aparece en ámbar como advertencia.
- Si el usuario **nunca aceptó** los T&C, aparece un guión en rojo.

### Eliminar un usuario

> Borra la cuenta y **todas** sus memberships en todas las guarderías de la plataforma.

1. Hacé clic en **Eliminar** en la fila del usuario.
2. Confirmá la acción. No podés eliminar tu propia cuenta desde este panel.

---

## 5. Comunicaciones

Anuncios a nivel plataforma, visibles para todos los usuarios de la app mobile o en la landing pública de NauticApp. Es distinto de las comunicaciones de cada club, que son solo para los socios de ese club.

### Ver comunicaciones existentes

Las comunicaciones aparecen en tarjetas con: título, texto de vista previa, categoría, tipo (socios / pública), estado (publicada o borrador), fecha y autor.

Podés buscar por título usando la barra de búsqueda.

### Crear una comunicación

1. Hacé clic en **Nueva comunicación**.
2. Completá el formulario:
   - **Título** _(requerido, máx. 200 caracteres)_
   - **Contenido** _(opcional, máx. 5000 caracteres)_
   - **Tipo** _(requerido)_:
     - **Socios** — visible para usuarios de la app mobile con club.
     - **Pública** — visible en la landing pública de NauticApp.
   - **Categoría** _(requerida)_: Información / Anuncio / Evento / Mantenimiento / Alerta.
   - **Imágenes** _(opcional)_ — relación de aspecto 16:9, resolución recomendada 1200×675 px.
3. Elegí una acción:
   - **Guardar borrador** — queda guardada sin publicar.
   - **Publicar** — se publica de inmediato.

### Editar una comunicación

Hacé clic en el ícono de edición (lápiz) en la tarjeta. Podés modificar cualquier campo y volver a guardar como borrador o republicar.

---

## 6. Publicidades

Banners que la app mobile muestra en sus slots de publicidad. Cada slot tiene un tamaño fijo y la app filtra los banners por tamaño para llenar el espacio correcto.

### Tamaños disponibles

| Tamaño                   | Uso                                     |
| ------------------------ | --------------------------------------- |
| **Cuadrada — 350×300**   | Slot de banner cuadrado                 |
| **Horizontal — 353×119** | Slot de banner horizontal (tipo banner) |

> La imagen del banner debe tener exactamente esas dimensiones para mostrarse correctamente.

### Ver publicidades existentes

Las publicidades aparecen en tarjetas con: imagen en miniatura, título, texto, link, tamaño, secciones donde aparece, rango de fechas (si aplica), estado y autor.

### Crear una publicidad

1. Hacé clic en **Nueva publicidad**.
2. Completá el formulario:
   - **Título** _(requerido, máx. 200 caracteres)_
   - **Texto** _(opcional, máx. 5000 caracteres)_
   - **Tamaño** _(requerido)_: Cuadrada 350×300 o Horizontal 353×119.
   - **Secciones** _(opcional, selección múltiple)_ — pantallas de la app donde se muestra:
     Home, NautiShop, Mi Club, Contactos, Solicitud de Lavado, Acceso Externo, QR, Marketplace · Embarcación, Marketplace · Propiedad.

     > Si no marcás ninguna sección, el banner aparece en **todas las pantallas** del tamaño elegido.

   - **Fecha de inicio / Fecha de fin** _(opcionales)_ — período en el que se muestra. Si ambas están vacías, se muestra sin restricción de fechas.
   - **Link** _(opcional)_ — URL a donde redirige al tocar el banner.
   - **Imágenes** — subí la imagen del banner.

3. Elegí una acción:
   - **Guardar borrador** — queda guardada sin publicar.
   - **Publicar** — se activa de inmediato en la app.

### Editar o eliminar una publicidad

- **Editar**: hacé clic en el lápiz. Podés modificar cualquier campo.
- **Eliminar**: dentro del modal de edición, hacé clic en el botón **Borrar** (rojo) y confirmá.

---

## 7. Moderación

Revisá el contenido que no escribiste vos: lo que publican los clubes y lo que publican los usuarios en el marketplace.

### Cómo funciona

La pantalla tiene tres pestañas:

- **Comunicaciones** y **Publicaciones** — contenido de los clubes (NautiShop). Lo revisás por tu cuenta y eliminás lo que no corresponda.
- **Denunciadas** — publicaciones del marketplace que un usuario reportó desde la app. Acá no salís a buscar: la lista es el trabajo pendiente, y el número al lado del nombre de la pestaña dice cuántas esperan.

### Filtrar contenido

- **Buscar por texto** — filtra por título o contenido (comunicaciones), por dirección (publicaciones) o por título, dueño y ubicación (denunciadas).
- **Filtrar por club** — el selector desplegable muestra solo los clubes que tienen contenido en esa pestaña. No aparece en Denunciadas: el marketplace no pertenece a ningún club.
- **Limpiar filtros** — el botón con ícono de filtro los resetea.

### Revisar una comunicación

Cada tarjeta muestra: club, título, preview del texto, categoría, tipo (Socios / Pública), estado (publicada o borrador), imágenes adjuntas, fecha y autor.

Hacé clic en **Ver** para abrir el modal de detalle con el contenido completo y las imágenes en tamaño real.

### Revisar una publicación

Cada tarjeta muestra: club, tipo (Amarra / Cama), estado, imágenes, ubicación, medidas y autor.

Hacé clic en **Ver** para abrir el modal con eslora, manga, precio, expensas, servicios e imágenes completas.

### Eliminar contenido

1. En la tarjeta o dentro del modal de detalle, hacé clic en **Eliminar**.
2. El sistema pide confirmación: "¿Eliminar?".
3. Confirmá. El contenido se borra de inmediato y deja de ser visible en la app mobile.

> Esta acción es **irreversible**. Solo eliminá contenido que incumpla las normas de la plataforma.

### Revisar una publicación denunciada

La pestaña **Denunciadas** muestra una tarjeta por publicación, no una por denuncia: si tres personas reportan el mismo aviso, es un solo caso con tres denuncias adentro. Lo que tenés que decidir es si el aviso se baja, no si cada persona tenía razón.

Cada tarjeta muestra la foto, el título, el precio, la ubicación y quién publicó, más un chip con el estado:

| Chip             | Qué significa                                                        |
| ---------------- | -------------------------------------------------------------------- |
| **Visible**      | La publicación sigue a la vista de todos en la app.                  |
| **Pausada**      | Ya la bajaste (o la pausó el dueño). No aparece en la app.           |
| **Vencida**      | Pasaron los 90 días; dejó de verse sola, sin que nadie hiciera nada. |
| **Ya no existe** | El dueño la borró. Queda la denuncia sola, sin nada que moderar.     |

Debajo está cada denuncia con su motivo (Datos falsos, Publicación duplicada, Posible estafa u Otro), el comentario que escribió quien denunció, su nombre y la fecha.

**Ver publicación** abre el aviso como lo ve cualquiera que reciba el link compartido desde la app. Es la forma de juzgar el caso con el aviso entero delante.

### Decidir sobre una denuncia

Hay dos salidas, y conviene tener clara la diferencia:

- **Pausar publicación** — saca el aviso de la app de inmediato. El link compartido también deja de funcionar. **Las denuncias quedan en la lista**: pausar no las descarta, para que quede registro de por qué la bajaste. **El dueño recibe un aviso** en la campanita de la app ("Pausamos tu publicación"), que lo lleva a Mis publicaciones: del lado de él su aviso se ve pausado igual que si lo hubiera pausado él, así que sin ese aviso no tendría forma de enterarse.
- **Descartar sin pausar** — la denuncia no corresponde. Borra todas las denuncias de esa publicación y la deja donde está, visible.

El flujo habitual de un caso real es **pausar primero y descartar después**, cuando ya no necesitás el registro.

> Pausar **no borra** la publicación ni la cuenta de quien la hizo: es contenido de un usuario y se puede volver a activar. Borrar una publicación es una decisión aparte, que hoy no se hace desde el panel.

> Una publicación pausada o vencida **no se puede ver** por el link público: muestra "página no encontrada". Es a propósito — si la bajaste, el link que alguien ya compartió por WhatsApp tiene que dejar de abrir.

---

## 8. Negocios

Los **negocios que cargan los usuarios desde la app**: restaurantes, servicios y astilleros. Acá se aprueban. Un negocio recién cargado **nace pendiente y no se ve en la app** hasta que lo apruebes: esta pantalla es el filtro entre lo que alguien escribió y lo que ven todos los socios.

> No confundir con **Moderación** (capítulo 7). Allá se revisan comunicaciones y publicaciones del marketplace, que nacen visibles y se bajan si hace falta. Acá es al revés: nada se ve hasta que vos decís que sí.

### Las tres pestañas

- **Restaurantes** — restaurantes, parrillas y paradores que cargó un usuario desde la app. Las **tiendas de los clubes** no aparecen acá: nacen aprobadas y las maneja cada club desde su propio panel.
- **Servicios** — el resto del directorio: asistencia mecánica, varaderos, tapicería, lonería, pintura, carpintería, gestorías, combustible, servicios técnicos.
- **Astilleros** — los astilleros, aparte. Técnicamente son un servicio más (la categoría "astilleros"), pero se revisan distinto: un astillero además **publica embarcaciones en NautiShop** y tiene **perfil público propio**, así que aprobarlo pesa más que aprobar un taller.

El número al lado del nombre de cada pestaña dice **cuántos negocios de esa clase esperan aprobación**. Si los tres están en cero, no tenés nada pendiente.

### Filtrar

- **Buscador** — por nombre del negocio, nombre del dueño o su email.
- **Estado** — **Pendientes** (lo que arranca elegido: es el trabajo por hacer), **Aprobados** o **Todos**.
- El botón del embudo tachado, a la derecha, **limpia los dos filtros** y vuelve a Pendientes.

Los filtros se aplican a la pestaña en la que estás. Al cambiar de pestaña, el buscador se vacía.

### Qué muestra cada tarjeta

Un restaurante muestra el nombre, la descripción, su categoría, si el **dueño lo desactivó** y los datos de contacto. Un servicio o un astillero muestran el nombre del servicio, la empresa que lo presta, la descripción, la categoría, el teléfono, el email y el precio por hora, si lo cargó. En las dos, a la derecha está la **fecha en que se cargó** y la etiqueta **Pendiente** o **Aprobado**.

### Aprobar un negocio

Con **Aprobar**, el negocio pasa a verse en la app y **el dueño recibe el aviso en la campanita**. Es el único paso que hace falta: no hay que publicarlo aparte.

Antes de aprobar, mirá que el nombre y la descripción sean de un negocio real y no una prueba, que el teléfono y el email tengan forma de serlo, y que la categoría sea la que le corresponde. Un servicio cargado como astillero termina en la pestaña de astilleros y con perfil público: si está mal clasificado, conviene no aprobarlo y pedirle al dueño que lo corrija desde la app.

### Eliminar un negocio

**Eliminar** borra el negocio. Es para lo que es basura o una prueba, no para bajar algo que dejó de gustar: si el dueño ya no quiere mostrarlo, lo desactiva él desde la app.

> **No se puede deshacer.** Pide confirmación antes de borrar. Si eliminás un astillero, se va también su perfil público: los links a `/negocio/…` que alguien haya compartido dejan de abrir.

---

## 9. Salidas

Registro de **todas las salidas de embarcaciones de todos los clubes** de la plataforma, en una sola pantalla. Está pensada para responder pedidos de **Prefectura**: quién salió, cuándo, con cuánta gente a bordo y si volvió.

Es la única sección donde los datos de los clubes se ven **cruzados** a propósito; el resto del panel respeta la separación por club. Los **usuarios de Prefectura** (ver el capítulo 4) ven esta misma pantalla, y solo esta, con los mismos filtros y el mismo botón de Excel.

### Filtrar

- **Buscador** — por socio, embarcación o matrícula.
- **Club** — el desplegable lista todos los clubes con salidas registradas.
- **Estado** — Navegando / Arribó / Programada / Cancelada.
- **Desde / Hasta** — rango de fechas.

El botón de limpiar resetea todos los filtros de una.

### Columnas

Club, Socio, Embarcación, Matrícula, **Salida**, **Regreso previsto**, **Arribo**, **A bordo**, Teléfono y Estado.

- **A bordo** — las personas que viajan. Cada nombre puede venir con un acompañante o varios: se muestra como **"Pedro + 5"**, que significa Pedro más 5 personas más con él. Si no declaró acompañantes, va solo el nombre.
- **Arribo** — queda vacío mientras la embarcación está navegando.
- **Estado** — **Navegando** (salió y no volvió), **Arribó**, **Programada** (cargada pero todavía no zarpó) y **Cancelada** (la salida se dio de baja antes de zarpar).

> Los horarios se muestran en hora de Argentina.

### Descargar el Excel

El botón **Descargar Excel** baja la planilla con **los mismos filtros** que tenés aplicados en pantalla — es lo que se le entrega a Prefectura.

> La tabla en pantalla muestra **solo las salidas más recientes** cuando hay muchas (te lo avisa arriba de la tabla), pero **el Excel trae todas** las que cumplen los filtros. Si vas a entregar el listado, descargá el Excel; no cuentes las filas de la pantalla.

---

## 10. Notificaciones push

Enviá notificaciones push a los usuarios de la app mobile de toda la plataforma, segmentadas por audiencia.

### Cómo funcionan

Podés enviarla **en el momento** o **programarla** para un día y turno.

Sale a todos los dispositivos de la audiencia elegida que tengan la app instalada y hayan dado permiso de notificaciones.

> **Una notificación se envía una sola vez.** Si la entrega falla, queda marcada **Fallida** y **no se reintenta**: si la querés mandar igual, creá una nueva. Es a propósito — un reintento automático puede terminar en la pantalla del usuario dos veces.

### Métricas de estado (notificaciones de plataforma)

Las tarjetas superiores muestran un resumen de las notificaciones de plataforma enviadas desde este panel:

| Tarjeta     | Qué mide                                                    |
| ----------- | ----------------------------------------------------------- |
| Total       | Cantidad total de notificaciones creadas                    |
| Programadas | Creadas con fecha futura, esperando su turno de envío       |
| Pendientes  | Ya les llegó el momento de salir y todavía no se entregaron |
| Enviadas    | Notificaciones entregadas correctamente                     |
| Fallidas    | Notificaciones con error de entrega (no se reintentan)      |

> **Programada** y **Pendiente** no son lo mismo: una programada para el mes que viene está esperando su fecha y todo está bien. Una pendiente ya debería haber salido.

### Métricas de engagement (notificaciones transaccionales)

La segunda fila de tarjetas muestra el comportamiento de los usuarios con las notificaciones transaccionales (las que la app envía automáticamente — alertas, tareas, aprobaciones, etc.):

| Tarjeta        | Qué mide                                                        |
| -------------- | --------------------------------------------------------------- |
| Total enviadas | Total de notificaciones transaccionales generadas en la app     |
| Leídas         | Cuántas fueron marcadas como leídas por el usuario              |
| Tocadas        | Cuántas generaron una acción de toque (click) en el dispositivo |
| Tasa de toque  | Porcentaje de notificaciones tocadas sobre el total enviadas    |

### Ver notificaciones enviadas

Las notificaciones aparecen en tarjetas con: título, cuerpo, estado (Programada / Pendiente / Enviada / Fallida), audiencia, fecha y autor. Las programadas que todavía no salieron muestran **"Programada para \<fecha y hora\>"**. Si una notificación falló, se muestra el mensaje de error.

### Enviar una notificación

1. Hacé clic en **Nueva notificación**.
2. Completá el formulario:
   - **Título** _(requerido, máx. 200 caracteres)_ — aparece como cabecera del push en el dispositivo.
   - **Cuerpo** _(requerido, máx. 2000 caracteres)_ — texto del mensaje.
   - **Audiencia** _(requerida)_:

     | Opción                            | A quiénes llega                                  |
     | --------------------------------- | ------------------------------------------------ |
     | Todos los usuarios                | Todos los que tienen la app instalada            |
     | Solo los que tienen club          | Usuarios vinculados a al menos una guardería     |
     | Solo los que usan la app sin club | Usuarios registrados pero sin guardería asignada |
     | Solo plan Esencial                | Usuarios en clubes con plan Esencial             |
     | Solo plan Premium                 | Usuarios en clubes con plan Premium              |
     | Solo plan Élite                   | Usuarios en clubes con plan Élite                |

3. Si la querés **programar**, tildá la opción de programar y elegí:
   - **Día** — la fecha de envío.
   - **Turno** — **Mañana (8:00)**, **Tarde (14:00)** o **Noche (20:00)**, en hora de Argentina.

   Sin tildar nada, la entrega es **inmediata**.

4. Hacé clic en **Enviar notificación** (o **Programar**, según lo que hayas elegido).

> **Por qué turnos y no una hora exacta.** El sistema despacha las programadas en tres corridas por día (8, 14 y 20 hs de Argentina). Elegir "Tarde" significa "en la corrida de las 14", no las 14:00 al segundo. Si necesitás precisión de minutos, mandala a mano en el momento.

### Eliminar una notificación del historial

Hacé clic en el ícono de basura (rojo) en la tarjeta de la notificación.

- Si la notificación **ya salió**, solo se borra del historial del panel; no revoca lo que ya llegó a los dispositivos.
- Si está **programada y todavía no salió**, borrarla **cancela el envío** — el sistema te lo avisa en la confirmación.

---

## 11. Pricing

Editor de planes y features que se muestra en la landing pública, en el onboarding y en el panel de cada club.

### Editar los planes

Cada plan (Esencial, Premium, Élite) tiene dos campos editables:

- **Nombre visible** — el nombre que ven los usuarios (máx. 40 caracteres).
- **Rate (ARS por espacio)** — precio por espacio de guarda por mes. El precio que aparece en la landing se calcula como `rate × capacidad`, donde la capacidad la elige el visitante con el slider.

**Para guardar cambios:**

1. Modificá el nombre o el rate del plan.
2. Hacé clic en **Guardar** en la tarjeta de ese plan.

### Editar las capacidades del slider

El slider de la landing permite al visitante seleccionar una capacidad (cantidad de espacios) para ver el precio estimado. Podés controlar qué valores aparece como pasos.

1. En el campo de texto, ingresá los valores separados por coma (ej: `200, 500, 700, 1000, 1500, 2000`).
2. Hacé clic en **Guardar capacidades**.

> Mínimo 2 valores. Solo números enteros positivos.

### Editar las features por plan

La tabla de features muestra todas las funcionalidades en filas agrupadas por categoría, con una columna por plan.

**Valores posibles en cada celda:**

| Valor                       | Qué muestra en la landing                               |
| --------------------------- | ------------------------------------------------------- |
| _(vacío)_                   | El plan no incluye esa feature (no aparece en la lista) |
| `✓`                         | "Incluido" sin detalle adicional                        |
| Texto libre (ej. `2 / mes`) | Se muestra como "[Nombre de la feature]: 2 / mes"       |

**Para editar una celda:**

1. Hacé clic en el campo de texto de la celda que querés modificar.
2. Escribí el valor, o usá los botones rápidos:
   - **✓** — marca la feature como incluida.
   - **—** — deja la celda vacía (feature no incluida).
3. Guardá con el botón correspondiente (cada celda guarda de forma independiente).

> Los cambios se reflejan de inmediato en la landing pública, en el onboarding y en la pestaña Plan del panel de cada club.

---

## 12. Términos y Condiciones

Gestión del historial de versiones de los Términos y Condiciones de NauticApp.

### Cómo funciona el sistema de versiones

- Solo existe **una versión vigente** en cada momento: la de número más alto.
- Al publicar una nueva versión, **todos los usuarios** de la plataforma deben aceptarla en su próximo ingreso al dashboard. Hasta que no acepten, el acceso al panel está bloqueado.
- El historial muestra todas las versiones publicadas desde el inicio.

### Ver versiones anteriores

En la sección **Términos y Condiciones**, cada versión publicada aparece como una tarjeta con:

- Número de versión y badge **Vigente** (si es la actual).
- Fecha y hora de publicación.
- Link **Ver contenido** para desplegar el texto completo de esa versión.

### Publicar una nueva versión

1. Hacé clic en **Publicar nueva versión**.
2. Se abre el editor con dos paneles:
   - **Izquierda** — editor de texto con soporte para markdown básico.
   - **Derecha** — vista previa en tiempo real del texto formateado.
3. Redactá el contenido. Podés usar:
   - `#`, `##`, `###` para títulos.
   - `**texto**` para negrita.
   - `- ítem` para listas.
   - Líneas vacías para separar párrafos.
4. Cuando el texto tenga al menos 50 caracteres, el botón **Publicar versión [número]** se habilita.
5. Hacé clic en el botón. El sistema pide confirmación: "¿Publicar la versión [número]? Todos los usuarios van a tener que aceptarla en su próximo ingreso."
6. Confirmá. La versión queda publicada de inmediato y el gate de aceptación se activa para todos los usuarios.

> No es posible editar ni despublicar una versión ya publicada. Si hay un error, publicá una versión corregida con el número siguiente.
