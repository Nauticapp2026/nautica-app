# Manual del Administrador — NauticApp

Guía paso a paso para gestionar tu club o guardería náutica desde el panel web.

---

## Índice

1. [Primeros pasos](#1-primeros-pasos)
2. [Dashboard](#2-dashboard)
3. [Socios](#3-socios)
4. [Carga masiva](#4-carga-masiva)
5. [Solicitudes de membresía](#5-solicitudes-de-membresía)
6. [Tareas](#6-tareas)
7. [Espacios](#7-espacios)
8. [Publicaciones](#8-publicaciones)
9. [Comunicaciones](#9-comunicaciones)
10. [Ventas](#10-ventas)
11. [Cobranzas](#11-cobranzas)
12. [Tesorería](#12-tesorería)
13. [Tarifario](#13-tarifario)
14. [Mi perfil](#14-mi-perfil)
15. [Débito automático (Payway)](#15-débito-automático-payway)
16. [Personal (legajo del personal)](#16-personal-legajo-del-personal)
17. [Proveedores](#17-proveedores)
18. [Bienes de uso](#18-bienes-de-uso)
19. [Cuentas a pagar](#19-cuentas-a-pagar)
20. [Circuito de pagos](#20-circuito-de-pagos)
21. [Directorio](#21-directorio)
22. [NautiShop](#22-nautishop)

---

## 1. Primeros pasos

### Ingresar al panel

1. Abrí el navegador y entrá a **www.nauticapp.club**.
2. Ingresá con tu **email** y **contraseña**.
3. Si es tu primera vez, revisá el email de invitación que recibiste y hacé clic en el enlace para activar tu cuenta.

### Navegar por el panel

El menú lateral izquierdo es la navegación principal. Está ordenado en **carpetas**: hacé clic en el nombre de una carpeta para abrirla o cerrarla. La carpeta de la pantalla en la que estás queda abierta sola, y el menú recuerda cuáles abriste. Si hay solicitudes de socios pendientes, el aviso rojo se ve en la carpeta **Operación** aunque esté cerrada.

- **Dashboard** — resumen operativo del día
- **Operación**
  - **Socios** — listado y perfil de los socios del club
  - **Solicitudes** — pedidos de nuevos socios desde la app mobile
  - **Tareas** — tablero operativo para el equipo (Operarios y Marineros)
  - **Espacios** — amarras, camas y ubicaciones
  - **Tarifario** — precios y servicios
  - **Personal** — legajo, horarios y novedades del personal del club
- **Administración**
  - **Ventas** — emisión y seguimiento de facturas y comprobantes internos
  - **Cobranzas** — registrar cobros y ver el historial de débito automático
  - **Tesorería** — cierre de caja y registro de movimientos
  - **Bienes de uso** — Equipos y Bienes Registrales: mantenimiento, reparaciones y datos contables
  - **Proveedores** — Maestro de Proveedores, con sus datos fiscales, bancarios y documentación
  - **Cuentas a pagar** — comprobantes de proveedores, autorización y saldos
  - **Circuito de pagos** — órdenes de pago a proveedores y pagos efectuados
- **Comunicación**
  - **Publicaciones** — avisos de amarras y camas en NautiShop
  - **Comunicaciones** — anuncios y novedades para socios
- **Directorio** — servicios y astillero del club, para Contactos de la app
- **NautiShop** — publicar embarcaciones, motores, trailers y propiedades
- **Mi perfil** — datos del club, equipo, plan y datos impositivos

En la parte inferior del menú encontrás el botón **¿Necesitás ayuda?** para contactar soporte por WhatsApp.

---

## 2. Dashboard

El Dashboard es la pantalla de inicio. Muestra el estado operativo del club en tiempo real. Los datos **se actualizan automáticamente** sin necesidad de recargar la página: cualquier cambio registrado por un operario, desde la app mobile o desde otra pestaña del panel se refleja en segundos. Cuando volvés a la pestaña tras haberla tenido en segundo plano, también se refresca automáticamente.

### Qué muestra

Arriba de todo, cuatro indicadores del estado del club. Cada uno lleva al detalle:

- **Espacios ocupados** — cuántos lugares de guarda están ocupados sobre el total ("8 / 327"), con el desglose debajo ("8 ocupados · 2 reservados · 317 libres"). Cuenta por el **estado** de cada espacio, el mismo que ves en la pantalla Espacios. Los **bloqueados** quedan fuera del total y se nombran aparte en el desglose (ver "Bloquear un espacio", capítulo 7). Si todavía no cargaste espacios, muestra un guion.
- **Socios activos** — total de socios con estado activo, y debajo cuántas embarcaciones tienen entre todos. Las embarcaciones de un socio eliminado dejan de contarse, igual que él deja de figurar en Socios.
- **Cobrado en el mes** — la plata que **entró** este mes por cuenta corriente, por su fecha de pago. Debajo, cuánto falta cobrar en total: la suma de lo que deben todos los socios activos (solo los que están en rojo; el crédito a favor de uno no tapa la deuda de otro).
- **Saldo de tesorería** — el saldo consolidado de todas las cajas (efectivo, banco, cheques, etc.), el mismo número que la pantalla Tesorería. Debajo, cuánto falta pagar: el saldo de todos los comprobantes de Cuentas a pagar todavía abiertos, estén vencidos o no.

Debajo de los indicadores, **Alertas** y **Socios en el agua** van lado a lado: a la izquierda lo que necesita una acción ya, a la derecha el movimiento normal del día. Van primero porque son lo único urgente de la pantalla. En el celular se apilan, con Alertas arriba. Después siguen **Requiere atención**, la **Cobranza de los últimos meses** y **Comunicaciones recientes**.

### Alertas operativas

Las alertas aparecen cuando hay embarcaciones que salieron y no confirmaron su regreso dentro del horario prometido.

- **Críticas** — sin respuesta del socio (marcadas en rojo).
- **Retorno próximo** — esperando confirmación de arribo.

Cada alerta muestra el nombre del socio, la embarcación, la hora prometida y el teléfono. En las **críticas** se suma la **demora acumulada**.

**Resolver una alerta:**

Las acciones disponibles dependen del tipo de alerta.

**Alertas críticas (sin respuesta del socio):**

1. Si el socio tiene teléfono cargado, aparece el botón **WhatsApp**. Al tocarlo abre la conversación de WhatsApp con el socio (WhatsApp Web o la app de escritorio desde la computadora, o la app desde el celular). Reemplaza al antiguo botón "Llamar", que no funcionaba desde la computadora.
2. Si el socio no responde y necesitás cerrar la salida manualmente, hacé clic en **Cerrar salida**. Esto registra el arribo en ese momento y desactiva la alerta de forma permanente.

**Alertas de retorno próximo:**

1. Tienen una única acción: **Marcar resuelta**, para cerrar la alerta sin registrar arribo. Los botones WhatsApp y Cerrar salida solo aparecen en las alertas **críticas**.

### Socios en el agua

Quién está en el agua **ahora**, en dos grupos:

- **Navegando** — el socio pasó por portería y todavía no registró el arribo. Al lado, la hora a la que dijo que volvía. No tiene límite de días: si salió ayer y no volvió, sigue acá (y además lo vas a ver en Alertas).
- **Por navegar** — salidas cargadas para **hoy** que todavía no pasaron por portería, con la hora de salida prevista.

Cada línea muestra el socio y su embarcación. Si no hay nadie en ninguno de los dos grupos, el bloque te lo dice en vez de desaparecer.

> **Por qué "por navegar" es solo de hoy.** Una salida cargada que nunca se usa no se cancela sola. Sin el recorte por día, el bloque arrastraría salidas viejas para siempre y dejarías de mirarlo.

Este bloque reemplaza al panel de **Operarios / Marineros**, que listaba al personal pero no decía nada del día a día del club. El personal lo seguís viendo y gestionando en **Mi perfil → Equipo** (ver el capítulo 14) y en **Tareas**.

### Requiere atención

Es el índice de pendientes del club: junta en un solo lugar todo lo que está esperando una acción tuya y que, si no, tendrías que ir a buscar sección por sección. Cada línea muestra cuántos hay y te lleva a la pantalla correspondiente. El número del encabezado es el total.

Una línea aparece **solo si tiene algo**. Si no hay nada pendiente, el bloque te lo dice: _"Todo al día. No hay pendientes en el club."_

El color del contador indica la urgencia: **rojo** lo que ya se pasó de fecha, **naranja** lo que está por vencer, **verde azulado** lo que espera una respuesta sin plazo vencido.

- **Socios con deuda de 2+ meses** — socios con movimientos pendientes de cobro desde hace más de dos meses, con el total a cobrar al lado.
- **Comprobantes a pagar** — comprobantes de Cuentas a pagar, sin pagar, que vencen dentro de los próximos 7 días o ya vencieron. Muestra el saldo que falta pagar (descontando los pagos parciales ya aplicados) y cuántos están vencidos. Las notas de crédito y los movimientos negativos no se cuentan: restan deuda, no son algo a pagar.
- **Socios con facturas vencidas** — socios con al menos un comprobante cuyo vencimiento ya pasó.
- **Mantenimientos de bienes de uso** — planes de mantenimiento preventivo agendados para los próximos 7 días o atrasados.
- **Seguros de socios por vencer** — seguros que vencen dentro de los próximos 7 días o que ya vencieron. Te lleva a **Socios** con el filtro **"Socios con el seguro por vencer"** aplicado, donde ves el nombre de cada uno. Más abajo, el detalle de cómo funciona.
- **Solicitudes de socio sin responder** — personas que pidieron entrar al club y esperan tu aprobación.
- **Pedidos de lavado sin tomar** — lavados que pidió un socio desde la app y que ningún operario tomó todavía.
- **Socios con documentación incompleta** — socios a los que les falta subir documentación.

Las alertas de portería **no** aparecen acá: tienen su propia sección, arriba, con el detalle y los botones para resolverlas.

### Seguros por vencer

El aviso de seguros por vencer es una línea del bloque **Requiere atención**: te dice cuántos son y cuántos ya vencieron. Antes era un bloque aparte con la lista completa; ahora el detalle vive en **Socios**, a un clic.

Al tocar la línea vas a **Socios** con el filtro **"Socios con el seguro por vencer"** ya aplicado: ahí están los socios activos cuyo seguro vence en los próximos 7 días o ya venció. Desde la ficha de cada uno, en la pestaña **Documentación**, ves la fecha exacta y la cambiás.

- **La fecha la cargás vos, a mano.** En la ficha del socio, pestaña **Documentación**, al lado de cada seguro tenés **Cargar fecha** (ver más abajo). Un seguro sin fecha no genera el aviso.
- Si el socio tiene más de un seguro cargado, cuenta el **predeterminado** y, si no hay, el **más reciente**. Así, cuando sube un seguro nuevo, el viejo ya vencido deja de generar el aviso.
- Cuando cargás la nueva fecha de vencimiento (o el socio renueva), el socio sale de la lista.
- **El socio también recibe un aviso**: 7 días antes de que venza le llega una notificación en la app (campanita y push) avisándole que su seguro vence y que lo renueve. Se le avisa una sola vez por cada fecha de vencimiento; si renueva y carga una fecha nueva, se le vuelve a avisar cuando corresponda. Si cargás una fecha que ya está dentro de los 7 días, el aviso le llega en la próxima revisión diaria, que corre todos los días a las 8 de la mañana.
- El aviso cuenta **solo seguros**. El certificado náutico tiene su propio vencimiento, que **carga y ve únicamente el socio** (ver más abajo): el club no lo ve.

### Cobranza de los últimos meses

Una barra por mes con lo que entró por cuenta corriente, para ver de un vistazo si el club está cobrando mejor o peor que antes — algo que un número suelto no te dice. Pasando el mouse por cada barra ves el mes y el monto.

La última barra es el **mes en curso**, que todavía está incompleto: va en otro color para que no la leas como una caída. Un mes sin cobranza se dibuja como una barra mínima, no desaparece.

---

## 3. Socios

Desde **Socios** en el menú lateral gestionás el padrón de socios de tu club.

### Ver la lista de socios

La tabla muestra: número de socio (#), nombre, email, embarcación asignada, ubicación, fecha de ingreso, estado y **Saldo**.

- Arriba de la tabla hay **tres filtros**, en este orden: **Nombre**, **Nº socio** y **Embarcación**. Filtran en vivo a medida que escribís y se combinan entre sí (por ejemplo, "Sienra" en Nombre y "Perla" en Embarcación). El de Nombre también encuentra al socio si escribís su **email**.
- Podés ordenar la lista haciendo clic en los encabezados **#**, **Nombre**, **Embarcación** o **Ubicación** (ascendente o descendente).
- La columna **Ingreso** muestra la fecha en que se incorporó el socio al club.
- La columna **Saldo** muestra el saldo de la cuenta del socio: si **debe**, el monto adeudado; si tiene **saldo a favor** (pagó de más o cargó un adelanto), el monto en verde con la etiqueta **"a favor"**; si está en cero, **$0** en gris. Es **el mismo número** que la tarjeta de saldo de su ficha y que la última fila de su Cuenta Corriente. Podés ordenar por esta columna haciendo clic en su encabezado (de mayor deuda a mayor saldo a favor).
- El **número de socio** (#NNN) aparece como un chip junto al nombre. Podés editarlo en el perfil del socio → pestaña **Generales**.
- El **estado** de la membresía se indica con un badge de color:
  - **Verde (Activo)** — socio con membresía vigente, puede acceder a la app.
  - **Gris (Inactivo)** — socio sin acceso a la app (la app mobile lo bloquea al iniciar sesión).
  - **Rojo (Moroso)** — socio con deuda de **2 meses o más** sin cobrar. Un socio con saldo a favor sin aplicar **sigue figurando moroso** hasta que ese saldo se impute a los comprobantes desde Cobranzas: la deuda está viva hasta que lo hagas.
- Si un socio tiene un **ícono de alerta amarillo** junto a su nombre, significa que tiene datos de perfil o documentación incompletos. Hacé clic en su nombre para ver qué falta completar.
- Cada fila tiene un **botón chevron (▾)** a la derecha. Al hacerle clic se despliega un panel con:
  - **Invitados autorizados** — personas registradas por el socio como invitados permanentes. Cada nombre muestra la fecha hasta la que está autorizado (ej: `· válido hasta 30/06/2026`). No incluye accesos externos.
  - **Accesos externos recientes** — últimas entradas registradas por portería como acceso externo. Cada nombre muestra la fecha de la última entrada (ej: `· desde 19/06/2026`). Si la misma persona ingresó varias veces, aparece una sola vez con la entrada más reciente.

### Dar de alta un socio manualmente

1. Hacé clic en **Agregar socio**.
2. Completá los datos en el formulario (las secciones se van desplegando):

   **Datos personales**
   - Nombre y apellido _(requeridos)_
   - Email _(requerido)_
   - Teléfono _(requerido)_
   - Tipo de documento _(requerido)_: DNI / CUIT / CUIL / Pasaporte / CDI
   - Número de documento _(requerido)_
   - Dirección _(requerida)_, ciudad, provincia, código postal
   - Contacto de emergencia
   - Condición frente al IVA

   **Datos impositivos**
   - **Usar datos personales para facturación** — define con qué datos se factura. **Desmarcado (por defecto)** se factura con los **datos impositivos** y se muestran sus campos (Razón social, CUIT, etc.). **Marcado**, se factura con los **datos personales** (nombre y documento) y los campos impositivos se ocultan.
   - Razón social, CUIT, Dirección fiscal, Condición frente al IVA, Ingresos Brutos y Email de facturación _(visibles cuando "Usar datos personales para facturación" está **desmarcado**)_

   **Datos de embarcación** _(opcional al momento del alta)_
   - Nombre de la embarcación
   - Matrícula
   - Astillero
   - Modelo
   - Eslora: ingresá el valor y usá el toggle **m / ft** para elegir la unidad (siempre se guarda en metros)

   **Adjuntos** _(opcional)_
   - Podés subir documentación desde esta sección o hacerlo después desde el perfil del socio.

3. Hacé clic en **Guardar socio**.

### Ver y editar el perfil de un socio

Hacé clic en el nombre del socio en la tabla para abrir su perfil. El perfil tiene diez pestañas:

#### Pestaña Generales

Mostrá y editá los datos personales: nombre, apellido, email, teléfono, documento y dirección.

- **Número de socio** — campo editable para asignar o modificar el número interno del socio. El número aparece como chip (#NNN) en la cabecera del perfil y en la lista de socios.
- **Estado de membresía** — selector en la cabecera del perfil para cambiar el estado: **Activo** o **Inactivo**. Un socio Inactivo no puede acceder a la app (bloqueo al iniciar sesión). Para desvincular al socio del club existe por separado el botón **Eliminar socio** (más abajo, en la pestaña Generales), que lo oculta del listado conservando su historial.
- **Eliminar socio no funciona mientras tenga un espacio ocupado o un servicio contratado vigente.** El sistema avisa, por ejemplo: "Este socio tiene 1 espacio ocupado y 1 servicio vigente. Liberá el espacio y dá de baja el servicio antes de eliminarlo". Es a propósito: un socio eliminado desaparece de todos los listados, pero si conserva su espacio o sus servicios, la facturación mensual le seguiría generando cargos sin que nadie los vea. Liberá el espacio desde **Espacios** (eso también cierra el servicio de guarda asociado) y dá de baja los demás servicios desde la pestaña **Servicios Contratados**, donde además se decide si se cobra el mes completo. Recién después se puede eliminar.

  Al elegir **Inactivo** se abre una ventana para cargar el **motivo** (opcional, hasta 500 caracteres) — por ejemplo "Vendió la embarcación" o "Deuda de 6 meses". Al confirmar, en la cabecera queda visible **"Inactivo desde DD/MM/AAAA · Motivo: …"**, con un botón para **editar el motivo** sin tocar la fecha. En la lista de socios, al pasar el mouse por el badge **Inactivo** se ve el motivo. Al volver a **Activo**, motivo y fecha se borran (describen la baja vigente, no un historial).

- **Se factura / No facturar** — botón en la cabecera del perfil, al lado del estado. Alterna entre los dos valores y define si el socio **aparece o no en los flujos de emisión de comprobantes**:
  - **Se factura** (por defecto, en gris) — el socio aparece normalmente al emitir.
  - **No facturar** (en ámbar) — **deja de aparecer** en Facturación manual, en Facturación por lote y en la emisión automática mensual.

  > **Es una marca aparte del estado, no un estado más.** El socio sigue **Activo**: usa el club, entra a la app, y **se le puede cobrar todo lo que ya debía**. Lo único que se detiene es la emisión de comprobantes nuevos.

  > **La deuda se sigue generando igual.** Sus servicios contratados siguen acumulando cargos por detrás; simplemente no se emiten. Cuando lo vuelvas a poner en **Se factura**, reaparece en Ventas **con todo lo que se acumuló en el medio**. Es útil para un socio en conflicto o en revisión, no para "pausarle" la facturación sin consecuencias.

#### Pestaña Datos Impositivos

Mostrá y editá los datos fiscales del socio: **Nombre o Razón Social**, CUIT, **Domicilio fiscal** (con ciudad y provincia), **email de facturación**, condición frente al IVA e Ingresos Brutos.

El **email de facturación** es la dirección a la que se envía el comprobante. Si se deja vacío, se usa el email de la cuenta del socio (pestaña Generales).

**Usar datos personales para facturación** — checkbox en la parte superior de esta pestaña. Define **con qué datos se emiten los comprobantes** del socio:

- **Desactivado** (valor por defecto): se factura con los **Datos Impositivos** (razón social, CUIT, dirección fiscal y condición frente al IVA de esta pestaña).
- **Activado**: se factura con los **datos personales** del socio (nombre y apellido, tipo y número de documento, dirección y condición frente al IVA cargados en la pestaña **Generales**).

> **Importante:** todos los socios activos aparecen en los flujos de facturación (individual y lote). Este checkbox ya **no** controla si el socio aparece o no en el módulo: solo elige el conjunto de datos con el que se emite.

**Comprobante interno** — checkbox de esta pestaña. Define el valor **por defecto** del campo Comprobante al **Cargar Servicio** a este socio: tildado, los servicios nuevos arrancan como **Interno**; destildado, como **Fiscal (ARCA)**. Es solo el default — en cada carga se puede cambiar.

> Este checkbox solo se puede marcar si el club tiene al menos un medio de pago habilitado para comprobantes internos en **Mi perfil → Datos Impositivos → Gestión de cobranza**. Con la configuración vacía, el tilde queda deshabilitado (igual que la opción Interno al cargar servicios y la emisión de comprobantes internos en Ventas).

**Cobro Automático Payway** — checkbox de esta pestaña. Adhiere al socio al **débito automático**: sus servicios contratados fiscales se cobran todos los meses con la tarjeta de crédito que tenga cargada (ver capítulo 14).

- Requiere que el socio tenga una **tarjeta cargada** en la pestaña **Débito automático**; sin tarjeta el tilde no se puede marcar y la pantalla lo indica.
- Al **tildarlo**, los servicios que se le carguen de ahí en más vienen con el tilde "Incluir en el débito automático" ya marcado (se puede destildar servicio por servicio).
- Al **destildarlo**, el débito automático del socio se frena y queda registrada la **fecha de baja**, visible debajo del checkbox. Si se vuelve a marcar, la fecha se blanquea (arranca un período nuevo de adhesión).

> **Campos requeridos para poder emitir factura ARCA al socio:**
>
> Según el modo elegido, el receptor del comprobante necesita: **razón social / nombre**, **documento** (CUIT para Responsable Inscripto o Monotributo —11 dígitos sin guiones—; DNI válido para Consumidor Final), **condición frente al IVA** (determina si es comprobante A, B o C) y **dirección**.
>
> - Con el checkbox **desactivado** estos datos salen de la pestaña Datos Impositivos.
> - Con el checkbox **activado** salen de la pestaña Generales (incluida la nueva **Condición frente al IVA** de datos personales).
>
> Si alguno de estos datos falta en el modo elegido, la emisión puede fallar o generar un rechazo de ARCA. Completalos antes de intentar facturar al socio.

#### Pestaña Embarcación

Muestra las embarcaciones del socio. Podés editar o eliminar cada una.

Cada embarcación tiene su **propio espacio asignado**. Dentro de la tarjeta de cada embarcación hay un selector de espacio que muestra la amarra o cama actual. Podés asignar o cambiar el espacio directamente desde ahí, sin necesidad de ir a la sección Espacios. Si el socio tiene varias embarcaciones, cada una puede estar en un espacio diferente.

#### Pestaña Servicios Contratados

Lista los servicios que el socio tiene contratados. Es un **contrato**, no un historial de cargos: cada servicio ocupa su propia fila, con su categoría, un badge **Fijo** o **Variable** según su tarifa, el tipo de comprobante (**Interno / Fiscal**), la columna **Bonif.** (el porcentaje de descuento del contrato, si tiene — al pasar el mouse muestra el precio que queda), la columna **Débito autom.** (Sí/No — si el servicio entra al débito automático Payway, ver capítulo 14), el precio con y sin IVA, la fecha de inicio, la fecha de baja (si tiene) y su **estado**:

- **Vigente** — el contrato está activo y se sigue facturando.
- **Concluido** — servicio **Variable** que ya se facturó: los Variables se cobran una sola vez y el contrato se cierra solo. Para volver a cobrarlo, cargalo de nuevo.
- **Dado de baja** — la fecha de baja ya se cumplió.

**Cargar un servicio nuevo no genera ningún cargo en el momento.** Solo registra el contrato; el cargo real lo va a generar la facturación (mensual para los servicios Fijos, una vez para los Variables) cuando corresponda.

**Cargar Servicio:**

1. Hacé clic en **Cargar Servicio**.
2. Elegí el servicio en el buscador (agrupado por categoría, igual que en el Tarifario — solo aparecen tarifas **Activas**).
3. Completá el **Detalle del servicio** (texto libre, opcional) y la **Fecha de inicio** del servicio (obligatoria). La **Fecha de baja** es opcional — dejala vacía si el servicio sigue vigente.
4. Si el servicio elegido es **Variable con tarifa diaria** (en el buscador su precio aparece como "por día"), aparece un campo más: **Cantidad de días** (obligatorio). El cargo va a ser el precio diario multiplicado por esos días — el total se muestra abajo del campo antes de confirmar, y la cantidad queda visible en la fila del contrato (por ej. "5 días").
5. Si el socio tiene un descuento para este servicio, tildá **Bonificación** e ingresá el **porcentaje** (más de 0 y hasta 100; con 100 el servicio queda bonificado por completo). Abajo del campo se muestra el precio que queda. La bonificación es **de este contrato**: la tarifa sigue valiendo lo mismo para el resto de los socios, y se aplica a **cada cargo que se emita** de ese servicio (mensual, proporcional, adelanto o por días). En el comprobante, el concepto lleva el sufijo "(bonif. 20%)" para que quede claro.
6. Elegí el **tipo de comprobante**:
   - **Fiscal (ARCA)** — el cargo se va a facturar por ARCA cuando corresponda (manual o automático).
   - **Interno** — el cargo queda excluido de toda facturación por ARCA; se consolida después en un comprobante interno desde **Ventas** (ver sección Comprobantes internos). La opción solo está disponible si el club tiene medios habilitados en **Mi perfil → Gestión de cobranza**.
7. Si el socio está **adherido al Cobro Automático Payway** (con tarjeta cargada), aparece además el tilde **"Incluir este servicio en el débito automático"**, marcado por defecto. Destildalo si este servicio en particular se va a cobrar por otro medio.

   > Con el comprobante en **Interno**, este tilde queda **bloqueado** si el club no admite **Débito automático** entre los medios de la **Gestión de cobranza (comprobantes internos)** — por ejemplo, si solo admite Efectivo. Para poder tildarlo, habilitá ese medio en Mi perfil → Datos Impositivos.

8. Confirmá. El sistema muestra: _"Servicio contratado. Todavía no aparece en la cuenta corriente — va a impactar recién cuando corresponda facturarlo."_

**Editar un servicio contratado:**

1. Hacé clic en el ícono de **lápiz** de la fila del servicio.
2. En el modal podés modificar: **Fecha de inicio**, **Fecha de baja**, **Detalle del servicio**, la **Bonificación** (tilde y porcentaje — el cambio vale para los cargos que se emitan de ahí en más; los ya emitidos no se tocan), el tipo de **Comprobante** (Interno / Fiscal) y el tilde **"Incluir este servicio en el débito automático"** (solo tiene efecto si el socio está adherido al Cobro Automático Payway con tarjeta cargada; con comprobante **Interno** queda bloqueado si el club no admite Débito automático en la Gestión de cobranza).
3. Si es la **primera vez** que le ponés fecha de baja a ese contrato, aparece un bloque adicional: un checkbox **"Cobrar por esta baja"** con el monto sugerido según la **política de baja anticipada** configurada en la tarifa (mes completo o proporcional al uso) — podés editar ese monto antes de guardar (con techo en el precio de un mes completo). Si lo tildás, el cobro queda **pendiente de facturar** y se incluye en el **próximo comprobante** que se le emita al socio (manual o automático) — recién ahí aparece en la Cuenta Corriente. Si no lo tildás (o si solo estás editando una baja ya cargada antes), no se genera ningún cobro.
4. Hacé clic en **Guardar**.

**Servicio de guarda (espacio):** ponerle fecha de baja a un servicio de guarda **detiene el cargo mensual automático** de ahí en más. El espacio **sigue asignado** (la embarcación queda en su lugar); si querés **liberar el lugar** para otro socio, hacelo desde la sección **Espacios**. Si más adelante le volvés a asignar ese espacio al socio, la baja se limpia sola y vuelve a facturarse.

> **Recordá:** contratar un servicio o asignar un espacio **no genera deuda por sí solo**. La deuda nace recién cuando se **emite el comprobante** (factura o comprobante interno), que toma los servicios vigentes del socio: los Fijos cada mes, los Variables una sola vez, y el proporcional de los días restantes si el servicio arrancó a mitad de mes.

> La baja no borra datos: el historial de movimientos anteriores del servicio se conserva. Para reactivar un servicio que no es de guarda, volvé a cargarlo mediante Cargar Servicio.

#### Pestaña Cuenta Corriente

Muestra los movimientos del socio: facturas, cobros y saldo.

Arriba de la tabla hay tres tarjetas: **Ingresos por venta**, **Cobranzas** y una tercera con el **saldo del socio**, que cambia de nombre según cómo esté la cuenta:

| Tarjeta           | Cuándo aparece         | Color   |
| ----------------- | ---------------------- | ------- |
| **Saldo deudor**  | El socio debe plata    | Naranja |
| **Saldo**         | La cuenta está en cero | Gris    |
| **Saldo a favor** | El socio tiene crédito | Verde   |

Ese número es **el mismo que muestra la última fila de la columna Saldo** de la tabla de abajo: es el saldo contable de la cuenta (todo lo facturado menos todo lo cobrado). Si los dos no coinciden, es un problema — avisanos.

Debajo del monto puede aparecer una aclaración:

- **"$X en cargos pendientes — se cubren aplicando el saldo desde Cobranzas"** — el socio tiene saldo a favor (o cero) pero todavía hay comprobantes sin cobrar. Pasa cuando cargaste un **adelanto** y no lo aplicaste a ninguna factura: la plata está, pero hasta que no la imputes desde Cobranzas los comprobantes siguen figurando pendientes.
- **"+ $X disponibles para aplicar en Cobranzas"** — el socio debe, pero además tiene crédito sin usar que no alcanza a cubrir la deuda.
- **"incluye $X en notas de crédito por aplicar"** — parte de ese crédito son notas de crédito, que no se descuentan solas: hay que tildarlas en una cobranza.

Cuando hay saldo a favor, un link **Ver historial** abre un panel con el detalle de **de dónde salió cada peso de crédito y en qué se aplicó** (por ejemplo, un adelanto que después se usó para pagar una factura puntual).

> Esta pestaña es de **solo lectura** de movimientos. Para registrar un cobro del socio, andá a la sección **Cobranzas** (menú lateral) y usá **Nueva cobranza** — reemplaza al viejo botón "Registrar pago" que tenía esta pestaña. Los consumos tampoco se cargan acá: usá **Cargar Servicio** en la pestaña **Servicios Contratados**.

**Filtros.** Sobre la tabla podés filtrar los movimientos por:

- **Desde / Hasta** — rango de fechas.
- **Estado** — Todos / Cobrado / Anulado (NC) / Parcial / Pendiente.
- **Tipo de comprobante** — Factura A/B/C, Recibo, Comprobante interno, Nota de crédito o Sin comprobante.

Al aplicar **cualquier filtro**, la tercera tarjeta (la del saldo) se **oculta**: su valor es el saldo total del socio y no se corresponde con el subconjunto de movimientos filtrados. Las tarjetas de **Ingresos por venta** y **Cobranzas** se mantienen. Al limpiar los filtros, vuelve a aparecer.

**Exportar.** El botón **Exportar**, arriba a la derecha, abre un menú para elegir el formato — **Excel**, **PDF** o **CSV** — y baja **los movimientos que estás viendo**: respeta los filtros y el orden aplicados, y trae las mismas columnas que la tabla, con los mismos signos. Ver "Formatos de exportación" en la sección Ventas para qué conviene en cada caso.

**Estado de cuenta (imprimir o enviar por mail).** Al lado de Exportar está el botón **Estado de cuenta**, con dos opciones:

- **Imprimir** — abre en una pestaña nueva un PDF con membrete (nombre y CUIT del club, datos del socio, fecha de emisión, período), la tabla de movimientos y un resumen con **Ventas**, **Cobranzas** y el **Saldo** final. Desde ahí lo imprimís o lo guardás. Si el navegador bloquea la pestaña, el PDF se descarga directamente.
- **Enviar por mail** — abre una ventana con el **destinatario** (viene cargado el email de facturación del socio o, si no tiene, el de su cuenta; se puede cambiar) y un **mensaje opcional** que va en el cuerpo del mail. Al confirmar, el socio recibe un mail con el resumen y el **mismo PDF adjunto**.

> Los dos usan **los movimientos que estás viendo en la tabla**, con los filtros aplicados. Si querés mandarle al socio solo un mes, filtrá por fecha primero: el PDF dice qué período cubre. Sin filtros, dice "Todos los movimientos".

**Ordenar por fecha.** Hacé clic en el encabezado **Fecha** para alternar el orden de los movimientos entre **más nuevo primero** (por defecto) y **más antiguo primero**. La flechita del encabezado indica el orden actual.

**Columnas de la tabla.** En orden: **Fecha**, **Tipo de comprobante**, **Nº Comprobante**, **Nº de operación**, **Detalle**, **Vencimiento**, **Situación**, **Ventas**, **Cobranzas**, **Saldo**, **Importe pendiente** y **Estado**.

Cada comprobante ocupa **una sola fila**: si una factura o un comprobante interno se emitió por varios Servicios Contratados a la vez, sus cargos se muestran consolidados en una línea, con el importe total y el detalle indicando el primer servicio y cuántos más incluye (ej. "Guarda mensual (+2)").

- **Vencimiento** — fecha límite de pago del cargo. En las **facturas fiscales** es el vencimiento que se eligió al emitirlas. En los **comprobantes internos** se calcula como la **fecha de emisión más el Plazo de cobro** definido en la tarifa del Tarifario (Contado, 5, 10, 15, 20 o 30 días); si la fila consolida varios servicios con plazos distintos, rige el que vence primero. Ejemplo: un comprobante del 26/06 con plazo de 30 días vence el 26/07. En cargos sin comprobante y en cobranzas muestra "—".
- **Situación** — estado según esa fecha: **En término** (verde) o **Vencida** (rojo). Una fila pasa a **Vencida** el día siguiente al vencimiento (siguiendo el ejemplo, el 27/07). Es **puramente por fecha**: un cargo pagado tarde también puede figurar Vencida. Es independiente de la columna **Estado**, que refleja el estado de pago: **Cobrado** (cubierto por cobranzas), **Parcial** (cobrado en parte), **Pendiente** (sin cobrar), **Vencido** o **Anulado (NC)** (anulado por una nota de crédito). El Estado aplica solo a los **cargos**: en las filas de **recibo** muestra "—", porque un recibo _es_ el cobro (el estado de lo cobrado se ve en la factura que ese recibo pagó).
- **Saldo** — saldo acumulado de la cuenta hasta ese movimiento. Cuando es **a favor del socio** se muestra en **verde y con signo menos** (ej. `-$1,00`); cuando el socio debe, en negro y sin signo. El signo importa para seguir la cuenta: si una fila dice `-$1,00` y la siguiente factura $3,00, el saldo pasa a $2,00 (no a $4,00).
- **Importe pendiente** — cuánto falta cobrar de **ese comprobante puntual**, descontando notas de crédito y pagos parciales ya aplicados. En rojo si falta cobrar algo, en verde si ese comprobante ya está cancelado al 100%. En pagos y anulaciones muestra "—" (no son cargos, no deben nada).

#### Pestaña Accesos Externos

Historial de accesos externos registrados por el socio. Muestra todas las personas que ingresaron al club bajo la autorización del socio como acceso externo.

Cada registro muestra el nombre de la persona, el período autorizado (desde / hasta) y un badge con el **estado del acceso**:

- **Autorizado** — el acceso está vigente, la persona todavía no ingresó.
- **Ingresó** — la persona ya registró entrada en portería.
- **Cancelado** — el acceso fue revocado desde la app.

Aparte del estado, junto al nombre aparece la pastilla **Autorizado a navegar** **solo** en las personas a las que el socio les dio permiso para navegar con su embarcación. Si no la tiene, es un acceso al club nada más.

#### Pestaña Invitados

Lista los invitados autorizados por el socio (los mismos que aparecen al desplegar la fila del socio en la lista de Socios). Cada invitado muestra su nombre, la fecha hasta la que está autorizado, teléfono, DNI y un badge **Invitado** o **Autorizado**.

> No incluye los accesos externos (esos están en la pestaña Accesos Externos).

#### Pestaña Salidas

Historial de salidas y entradas de la embarcación. Las salidas que el socio finalizó desde la app mobile antes de zarpar aparecen con el badge **Finalizada** en rojo.

#### Pestaña Documentación

- **Subir documento** — seleccioná el tipo de documento y adjuntá el archivo. Si el tipo es **Seguro**, aparece al lado un campo **Vence** para cargar la fecha de vencimiento (es opcional: podés subirlo sin fecha y cargarla después).
- Los documentos subidos aparecen listados con tipo, fecha y enlace para verlos.
- Podés eliminar documentos desde esta misma pestaña.

**Vencimiento del seguro.** En cada seguro de la lista ves "Vence el 24/10/2026" con una etiqueta que te dice cuántos días faltan (en ámbar cuando faltan 7 o menos, en rojo si ya venció), o "Sin fecha de vencimiento". Con **Cargar fecha** o **Cambiar** abrís el campo de fecha y confirmás con **Guardar**; **Quitar fecha** la borra. **La fecha del seguro la carga solamente el club**: el socio puede subir o reemplazar su seguro desde la app, pero no puede cargar ni cambiar la fecha. Esa fecha alimenta la línea **Seguros de socios por vencer** del bloque Requiere atención del Dashboard (ver el capítulo 2) y el aviso que recibe el socio.

**Certificado náutico.** Su fecha de vencimiento es **privada del socio**: la carga él desde la app (en Mis documentos) y recibe su propio aviso 7 días antes. En el panel del club **no se muestra ni se puede cargar**, y no aparece en el Dashboard.

#### Pestaña Débito automático

Registrá y gestioná la tarjeta de crédito o débito del socio para el cobro automático mensual. Ver sección 15 para el flujo completo.

---

## 4. Carga masiva

Si tenés muchos socios o embarcaciones para cargar, podés hacerlo importando un archivo Excel.

### Importar socios desde Excel

1. En **Socios**, hacé clic en **Importar socios**.
2. Descargá la plantilla haciendo clic en **Descargar plantilla**. Abrí el archivo `.xlsx` y completá los datos de cada socio en una fila. La plantilla incluye una columna **Número de socio** (opcional); si la completás, se asigna ese número al socio; si la dejás vacía, el sistema asigna el siguiente número disponible automáticamente.
3. Guardá el archivo y volvé al panel. Hacé clic en **Elegir archivo .xlsx**, seleccioná tu archivo y luego en **Ver previsualización**.
4. El sistema mostrará una vista previa con el resultado del análisis:
   - **A crear** (verde) — socios nuevos que se van a agregar.
   - **A vincular** (verde) — emails que ya existen en el sistema; el socio se va a vincular a tu club.
   - **Se saltan** (amarillo) — filas duplicadas o que ya están vinculadas.
   - **Con error** (rojo) — filas con datos inválidos; revisá el detalle para corregirlas.
5. Si el resultado es correcto, hacé clic en **Confirmar importación**.
6. Una vez completada, verás el resumen: Creados, Vinculados, Saltados.

> Si quedaron filas con error, corregí esas filas en el Excel y volvé a importar solo las filas corregidas.

### Importar embarcaciones desde Excel

> Antes de importar embarcaciones, asegurate de que los socios dueños ya estén cargados en el sistema.

1. Hacé clic en **Importar embarcaciones**.
2. Descargá la plantilla y completá los datos. Cada embarcación debe tener el email del socio dueño.
3. Subí el archivo y revisá la vista previa:
   - **A crear** — embarcaciones nuevas.
   - **Se saltan** — embarcaciones ya existentes.
   - **Con error** — filas con datos inválidos o con email de socio no encontrado.
4. Confirmá la importación. Las embarcaciones quedan vinculadas a sus dueños **sin amarra asignada**; podés asignarlas desde la sección Espacios.

---

## 5. Solicitudes de membresía

Cuando un usuario pide unirse al club desde la **app mobile**, la solicitud aparece aquí.

### Ver solicitudes pendientes

1. Entrá a **Solicitudes** desde el menú lateral.
2. La pestaña **Pendientes** muestra los pedidos sin resolver.
3. Cada solicitud muestra: nombre, email, teléfono, fecha del pedido y si el solicitante ya cargó su embarcación en la app.

> Si ves el aviso "No cargó embarcación en la app", pedile al solicitante que registre su embarcación en la app mobile antes de continuar. No es posible aprobar sin embarcación.

### Aprobar una solicitud

1. Verificá los datos del solicitante.
2. Hacé clic en el botón con el tilde (**Aprobar**).
3. El sistema crea automáticamente el perfil de socio con los datos que el usuario cargó en la app, y le envía un email de bienvenida.

### Rechazar una solicitud

1. Hacé clic en el botón con la **X** (**Rechazar**).
2. Escribí un motivo (opcional) — el solicitante lo verá en la app.
3. Hacé clic en **Rechazar** para confirmar.

### Ver solicitudes resueltas

La pestaña **Resueltas** muestra el historial de solicitudes aprobadas y rechazadas, con la fecha de resolución y el motivo de rechazo si corresponde.

---

## 6. Tareas

La sección Tareas tiene dos vistas: **Tablero** (kanban operativo del día a día) e **Historial** (todos los registros, sin filtrar por fecha).

### Estados del tablero

| Columna           | Qué representa                       |
| ----------------- | ------------------------------------ |
| Salida programada | Embarcaciones con salida planificada |
| Sale a navegar    | Embarcación lista para salir         |
| Navegando         | Embarcación actualmente en el agua   |
| Guardada          | Embarcación de regreso y guardada    |
| Lavado            | Solicitudes de lavado                |

> **Sale a navegar** es el paso previo a Navegando: en marina la lancha ya está en el agua y en nave el operario la está bajando y preparando. En el panel web se llama igual en los dos casos. En la app mobile del operario ese mismo estado se sigue llamando **Preparada**.

Arriba del tablero hay una card por columna con la cantidad de tareas activas. Las tareas **canceladas** (ver más abajo) siguen visibles en el tablero con su badge, pero **no suman** en el número de la card.

### Qué muestra cada tarjeta

Cada tarjeta muestra:

- **Nombre del socio** (arriba, en gris).
- **Nombre de la embarcación** (en negrita).
- **Ubicación** — nave y/o número de espacio donde está guardada la embarcación (ej. "Nave A — A-12"). Aparece si el espacio está asignado en el sistema.
- **Para el DD/MM** — solo en tarjetas de lavado: la fecha en que el socio pidió que el lavado esté listo.
- **Descripción / nota** — si la tarea tiene texto.

### Visibilidad según estado

Nada se borra físicamente: una tarea que desaparece del tablero por los criterios de abajo sigue disponible en el **Historial**.

- **Salida programada** — se muestran de hoy en adelante. Las sin fecha o de fecha ya pasada no aparecen en el tablero.
- **Sale a navegar** — se oculta del tablero si la fecha de salida ya pasó y la tarea nunca avanzó a Navegando (queda solo en el Historial).
- **Navegando cancelada** — si el socio revocó la salida desde la app mobile con el barco ya afuera, la tarjeta se marca **Cancelada** (badge rojo) y se sigue viendo el resto del día; se oculta del tablero recién al día siguiente.
- **Navegando — Ya llegó** — cuando el socio confirma "Ya llegué" desde el celular mientras la tarjeta sigue en Navegando, aparece un badge verde **Ya llegó**. Indica que el barco ya volvió y está esperando que el Operario/Marinero lo mueva a Guardada.
- **Guardada** — solo se ven las del **día en curso**: a las **00:00 (medianoche)** la tarjeta desaparece del tablero (pasa a verse solo en el Historial).
- **Lavado lista** — cuando marcás un lavado como **Lista**, la tarjeta se mantiene visible el resto del día y desaparece del tablero al día siguiente.
- **Lavado cancelado** — nunca se muestra en el tablero; solo aparece en el Historial.

### Historial

Muestra **todas** las tareas y solicitudes de lavado, mezcladas en una sola tabla ordenada por fecha (más reciente primero), sin el recorte de "solo hoy/vencidas" del tablero.

- **Filtros**: Operario, Embarcación, y rango de fechas (Desde / Hasta).
- **Columnas**: Embarcación, Titular, Tipo (Salida o Lavado), Horario, Operario/Marinero, Estado (con tag rojo **Cancelado** cuando corresponde).
- Tabla paginada.

### Crear una tarea

1. Hacé clic en el botón **Nueva tarea** (arriba a la derecha de la pantalla).
2. Completá el formulario:
   - **Descripción** _(requerida)_ — qué hay que hacer.
   - **Operario** — a quién se le asigna (opcional; el operario la verá en su lista).
   - **Embarcación** — embarcación relacionada.
   - **Estado** — columna inicial del tablero.
   - **Fecha y hora** — cuándo debe realizarse.
   - **Nota** — información adicional para el operario.
3. Hacé clic en **Crear tarea** (o **Guardar cambios** si estás editando una existente).

### Mover una tarea de estado

Desde la tarjeta de la tarea, usá el selector **Mover a...** para cambiar la columna.

> **Si el socio canceló la salida antes de que el barco navegara** (la tarea todavía estaba en Salida programada o, en nave, en Sale a navegar), la tarjeta queda de **solo lectura**: no aparece el selector "Mover a..." y no se puede arrastrar. Va a desaparecer sola del tablero al día siguiente, sin que haga falta tocarla. Si en cambio la cancelación llegó estando ya en **Navegando** (el barco sí llegó a salir), la tarjeta se sigue pudiendo mover normalmente hasta Guardada.
>
> **Excepción en marina.** Si la salida se cancela con la tarjeta en **Sale a navegar**, la lancha ya está en el agua (a veces desde una salida anterior que nunca se marcó guardada) y el socio ya no va a confirmar que navega. Para que el ciclo pueda cerrarse, esa tarjeta ofrece **una sola acción: Mover a Guardada**, tanto en el tablero como en la app del marinero. No se arrastra y no se puede llevar a Navegando. Nada pasa solo: la marca el marinero o el administrador cuando la lancha está amarrada.

### Asignar o reasignar un operario

En la tarjeta de la tarea, usá el selector **Operario** para asignar o cambiar la persona responsable. La lista incluye tanto a los **Operarios** como a los **Marineros** de tu club.

### Operarios y Marineros por área (a quién le aparecen las tareas)

Cada tarea (lavado, salida, etc.) se asocia automáticamente al **área** del espacio de la embarcación. Las tareas de un área le aparecen solo al personal asignado a esa área:

- Si la embarcación está en un área **Nave**, la tarea es de **Operario**: la ven los operarios asignados a esa área.
- Si está en un área **Marina**, la tarea es de **Marinero**: la ven los marineros asignados a esa área.
- El personal se asigna a cada área desde **Espacios** (ver "Asignar operarios a un área").
- Una tarea **sin** área (ej. una tarea genérica sin embarcación) la ven **todos** los operarios o marineros de la guardería, según corresponda.
- El administrador sigue viendo **todas** las tareas, de ambos tipos.
- Un operario y un marinero **no ven las tareas del otro**: cada uno solo opera las de su tipo (Nave o Marina). El que esté disponible dentro de esa área **toma** la tarea.

### Tareas de lavado

Las solicitudes de lavado que llegan desde la app mobile aparecen en la columna **Lavado**. Cada tarjeta muestra el nombre de la embarcación, su ubicación en el club y la fecha para la que el socio pidió que el lavado esté listo.

- La solicitud puede estar en estado: **Pendiente**, **Aceptada**, **Lista** o **Cancelada**.
- Para cancelar una solicitud de lavado, hacé clic en la opción correspondiente e ingresá el motivo (ej. "No tenemos turno disponible para ese día").
- En una tarea de lavado, la **embarcación** y la **fecha/hora** vienen de la solicitud del socio y **no se pueden editar** desde la web (quedan de solo lectura). Sí podés editar el resto (nota, operario, estado).

---

## 7. Espacios

Aquí gestionás la estructura física de tu club: amarras, camas y sus ocupantes.

### Estructura de espacios

- **Marina** → Peines → Amarras
- **Nave** → Lados → Pisos → Camas

### Buscar un espacio disponible

En la parte superior de la pantalla podés filtrar espacios por:

- **Eslora** y **Manga** del barco (con selector de unidad: Metros / Pies)
- **Tipo**: Marina o Nave
- **Solo disponibles** (casilla de verificación)

Los espacios se muestran con colores:

- **Teal** — disponible
- **Rojo** — ocupado
- **Amarillo** — reservado

### Cuántos espacios hay libres y ocupados

Hay tres lugares donde ves la ocupación:

- Las **tarjetas de arriba** muestran el total del club: espacios totales, ocupados, reservados, disponibles y bloqueados.
- Cada tarjeta de la sección **Áreas** muestra los números de esa área.
- La **barra verde de cada área** (la que abrís y cerrás para ver sus espacios) muestra a la derecha cuántos hay **ocupados** y cuántos **libres**, por ejemplo "12 ocupados · 8 libres". Si hay espacios reservados o bloqueados, se suman al final ("· 2 reservados · 1 bloqueados"). Los números se actualizan solos cuando asignás, liberás o movés un espacio.

### Asignar operarios a un área

En la sección **Áreas** (arriba de Espacios), cada tarjeta de área tiene un botón **Asignar** junto a la lista de personal. Ahí elegís uno o más operarios para esa área. Esos operarios son los que van a ver y poder tomar las tareas de las embarcaciones ubicadas en esa área (lavados, salidas, etc.). También podés asignar operarios **al crear el área** (ver abajo); después los cambiás desde la tarjeta.

> **Marineros vs. Operarios.** Son dos roles de staff distintos, cada uno con su propia lista de personal. En un área **Marina** el botón Asignar te deja elegir entre el personal con rol **Marinero**; en un área **Nave**, entre el personal con rol **Operario**. Los dos operan igual dentro de **Tareas** (crear, mover estado, tomar tareas) — la diferencia es que cada uno solo ve y gestiona las tareas de su tipo de área.

### Crear una nueva área

1. Hacé clic en **Nueva área**.
2. Seleccioná el tipo: **Marina** o **Nave**.
3. Para **Marina**: ingresá el nombre, la cantidad de peines y la cantidad de amarras por peine.
4. Para **Nave**: ingresá el nombre, los lados, los pisos por lado y la cantidad de camas por piso.
5. (Opcional) Tildá los **operarios** que van a atender esa área.
6. Confirmá. Los espacios se crean automáticamente.

### Asignar un espacio a un socio

1. Hacé clic sobre el espacio disponible.
2. Seleccioná el socio y la embarcación.
3. Opcionalmente, asignale una tarifa.
4. Confirmá la asignación.

> Si el espacio tiene una tarifa con eslora/manga, el sistema valida que la embarcación sea compatible antes de confirmar un cambio de espacio. En el alta inicial no bloquea.

También podés asignar un socio a un espacio **sin elegir todavía una embarcación** (para reservarle el lugar antes de que llegue el barco). Ojo: el espacio empieza a facturarse **desde el momento en que le asignás el socio**, no desde que aparece una embarcación ahí — ver la nota al final de esta sección.

### Mover un socio a otro espacio (mudanza)

1. Hacé clic en el espacio ocupado y seleccioná **Cambiar ubicación**.
2. Elegí el espacio destino (puede estar en otra marina o nave).
3. Confirmá. El socio conserva su fecha de asignación original y sus embarcaciones se mueven con él, y el espacio de origen queda libre y disponible para otro socio.

### Liberar un espacio

Sacá al cliente desde la ficha del espacio. Esto detiene la facturación mensual desde el próximo ciclo (no toca los cargos ya generados) y desvincula cualquier embarcación que estuviera ahí.

> **El estado y el ocupante siempre van juntos.** Si el espacio queda con **Estado: Ocupado** sin nadie asignado, el sistema lo baja solo a **Disponible** — si no, quedaría trabado: no se puede reasignar (la ficha del socio solo ofrece los disponibles) y tampoco se factura. Al revés también: si tiene un socio asignado y lo dejás en **Disponible**, el sistema lo sube a **Ocupado**, para que ese lugar no se le ofrezca a otro socio estando ocupado. **Reservado** se respeta en los dos casos: usalo cuando quieras guardarle el lugar a alguien.

Al **borrar una embarcación** que tenía un espacio asignado, el espacio se libera automáticamente en el mismo paso.

> **Un espacio asignado a un socio se factura todos los meses, tenga o no una embarcación real ahí.** No lo dejes "reservado sin uso" por mucho tiempo si no vas a completarlo pronto — mientras tenga un socio asignado, sigue generando el cargo mensual.

### Bloquear un espacio

Un espacio **bloqueado** es uno que el club no puede alquilar por una razón propia: está roto, está en obra, lo usa el dueño. No es lo mismo que **Ocupado** (eso implica un socio y una factura) ni que **Disponible** (no se lo podés dar a nadie).

1. Hacé clic en el espacio y elegí **Estado: Bloqueado**.
2. Escribí el **motivo** en el campo que aparece. Es texto libre y es obligatorio: un espacio bloqueado sin motivo no le dice nada al que lo mire la semana que viene.
3. Guardá.

Al elegir Bloqueado, el formulario se reduce: desaparecen Cliente, Embarcación, Tarifa y las medidas, porque a un espacio fuera de servicio no se le cobra. Vuelven apenas lo sacás de ese estado, con sus valores intactos. El motivo, en cambio, se borra al desbloquear: si volvés a bloquearlo hay que escribirlo de nuevo.

Mientras está bloqueado:

- **Se distingue de un vistazo.** En la pantalla de Espacios, el casillero bloqueado es el único **gris oscuro, con un candado**; los demás son claros (celeste disponible, amarillo reservado, rosa ocupado). El mismo gris oscuro marca "Bloqueado" en la leyenda, en los contadores de cada área y en la lista del buscador.
- **No se puede asignar ni recibir una mudanza.** Si intentás darle el espacio a un socio, el sistema lo rechaza y te dice que lo desbloquees primero.
- **No cuenta en el total de la tarjeta del Dashboard.** Si el club tiene 327 espacios y bloqueás 5, la tarjeta pasa a decir "8 / 322" y abajo aclara "5 bloqueados". El total es lo que el club puede alquilar hoy: si contaran, el porcentaje de ocupación castigaría al club por tener un espacio roto. En la pantalla de Espacios, en cambio, "Total de espacios" sigue contándolos todos, porque ahí el número es el inventario.

> **Bloquear no libera al socio.** Si el espacio tenía un cliente asignado y lo bloqueás, el socio **sigue asignado y se le sigue facturando**. Es a propósito: bloquear es una nota operativa, no una baja. El formulario te avisa cuando pasa. Si lo que querés es dejar de cobrarle, liberá el espacio desde la ficha del socio antes de bloquearlo.

### Reordenar espacios

Podés arrastrar los espacios dentro de un peine o piso para cambiar el orden de visualización. El nuevo orden se guarda automáticamente.

Si nunca reordenaste un piso o peine, los espacios se muestran **de menor a mayor según su número**. Al agregar un espacio nuevo, toma el número siguiente y queda al final de la fila.

### Renombrar peines y pisos

El sistema los crea como "Peine 1", "Piso 1", etc. Para ponerles el nombre que usás en el club, hacé clic en el **lápiz** al lado del nombre, escribí el nuevo y confirmá con **Enter** o el tilde. **Escape** o la cruz cancelan. El cambio impacta en todos los lugares donde aparece ese nombre (ficha del socio, tareas, exportaciones).

### Exportar los espacios

Arriba a la derecha, junto a **Importar áreas**, hay un selector de área y el botón **Exportar**:

1. En el selector elegí **Todas las áreas** o **una sola** (por ejemplo, "Marina Norte").
2. Hacé clic en **Exportar** y elegí el formato: **Excel**, **PDF** o **CSV**.

El archivo trae una fila por espacio, con estas columnas: **Área, Tipo** (Marina o Nave), **Ubicación** (el peine, o el lado y el piso), **Espacio, Estado** (Disponible, Ocupado, Reservado o Bloqueado), **Cliente, Embarcación, Tarifa, Eslora, Manga y Puntual**. Las medidas salen con su unidad (m o ft), la de la tarifa del espacio. Si exportás un área sola, el nombre del archivo lleva el nombre del área.

### Carga masiva de áreas

1. Hacé clic en **Importar áreas**.
2. Descargá la plantilla y completá las áreas a crear (marinas con peines y amarras, o naves con lados, pisos y camas).
3. Subí el archivo, revisá la vista previa y confirmá.
4. Las áreas y sus espacios quedan creados listos para configurar tarifas y asignar ocupantes.

---

## 8. Publicaciones

Desde esta sección publicás amarras y camas disponibles en tu club para que los usuarios de la app mobile las puedan ver. Las publicaciones **no están ligadas a un espacio en particular**: son avisos independientes con su propia foto, descripción y precio.

### Límite según plan

Hoy el cupo es **6 publicaciones**, igual en los tres planes (Esencial, Premium y Élite).

> El cupo lo configura NauticApp desde su panel y puede cambiar sin que se actualice la app. Si el número que ves en pantalla no coincide con el de este manual, **el que vale es el de la pantalla**.

**Es un cupo de publicaciones activas, no un cupo mensual.** No se reinicia a fin de mes: el contador muestra cuántas tenés publicadas ahora sobre el total. Si llegaste al tope y querés publicar otra, **borrá una** — el lugar se libera en el momento.

Al llegar al tope, el sistema te avisa. Si hay un plan superior al tuyo te sugiere cambiarte; si ya estás en Élite, te invita a contactar a NauticApp por un plan a medida.

### Crear una publicación

1. Hacé clic en **Nueva publicación**.
2. Elegí el tipo: **Amarra** o **Cama**.
3. Subí una o más fotos del espacio.
4. Completá los campos:
   - **Dirección / Ubicación** — dirección física o referencia del lugar (ej: "Av. del Puerto 123, Tigre").
   - **Dimensiones** — eslora y manga. Usá el toggle **m / pies** para elegir la unidad (metros o pies); la unidad queda guardada junto con el número.
   - **Precio / mes** y **Expensas / mes** — ambos opcionales.
5. Seleccioná los servicios e instalaciones disponibles (podés elegir varios): Agua potable, Conexión 220V, Abierto 24 hs, Combustible, Seguridad 24 hs, Vestuarios, Confitería, Lavadero, Aire libre, Bajo techo, Con arco.
6. Elegí el estado:
   - **Guardar borrador** — se guarda pero no aparece en la app mobile todavía.
   - **Publicar** — queda visible en la app de inmediato.

### Editar o eliminar una publicación

1. Hacé clic en **EDITAR** en la tarjeta de la publicación.
2. Modificá los campos que necesitás y hacé clic en **Publicar** o **Guardar borrador**.
3. Para eliminarla, hacé clic en **Eliminar** al pie del formulario y confirmá.

> Solo podés editar una publicación dentro de las **24 horas** siguientes a su creación. Pasado ese tiempo el botón de edición se bloquea (cambia a **BLOQUEADO** con un candado) y ya no se puede modificar.

### Filtros y búsqueda

Podés filtrar las publicaciones por tipo (Amarras / Camas), por estado (Publicadas / Borradores) y ordenarlas por fecha o precio.

---

## 9. Comunicaciones

Desde esta sección enviás anuncios y novedades a los socios de tu club.

### Límite según plan

Las comunicaciones tienen un cupo **mensual**, y hoy es el mismo en los tres planes (Esencial, Premium y Élite):

| Tipo                   | Cupo por mes |
| ---------------------- | ------------ |
| **A socios del club**  | 6            |
| **Públicas (landing)** | 3            |

> Igual que en Publicaciones, estos cupos los configura NauticApp y pueden cambiar sin actualizar la app: si la pantalla dice otro número, vale el de la pantalla.

El contador en la parte superior de cada tipo muestra el uso del **mes en curso**; a diferencia de Publicaciones, acá el conteo **sí se reinicia** el primer día de cada mes (cuenta las creadas en el mes, así que borrar una no libera cupo).

### Ver comunicaciones existentes

La pantalla muestra el listado de comunicaciones con título, fecha, categoría, tipo y estado (publicada o borrador).

Podés buscar por título usando la barra de búsqueda.

### Crear una comunicación

1. Hacé clic en **Nueva comunicación**.
2. Completá el formulario:
   - **Título** — asunto del anuncio.
   - **Contenido** — texto del mensaje.
   - **Tipo**: **Socios** (solo los socios de tu club la ven en la app) o **Pública** (visible en la landing pública).
   - **Categoría**: Información / Anuncio / Evento / Mantenimiento / Alerta.
   - **Imágenes** _(opcional)_ — podés adjuntar imágenes en relación 16:9.
3. Elegí una acción:
   - **Guardar borrador** — queda guardada pero no se publica todavía.
   - **Publicar** — se publica de inmediato y los socios la ven en la app.

### Editar o despublicar

Hacé clic en el **ícono de lápiz** de la comunicación para abrirla y editarla. Podés volver a guardarla como borrador si necesitás pausar su visibilidad.

> Solo podés editar una comunicación dentro de las **24 horas** siguientes a su creación. Pasado ese tiempo el lápiz se reemplaza por un **candado** grisado y ya no se puede modificar.

### Pestaña Mails — mandar un mail a los socios de un área

La sección tiene **dos pestañas**: **Tablón de la app** (todo lo anterior: lo que el socio ve dentro de la app) y **Mails**, para mandar un **email** a los socios de una o varias áreas. Sirve para lo operativo y urgente — un corte de agua en una nave, una veda de navegación, trabajos en un peine — donde no alcanza con que quede publicado en el tablón.

**Enviar un mail:**

1. Entrá a la pestaña **Mails**.
2. En **Áreas**, tildá una o más. Al lado de cada nombre se muestra **cuántos espacios** tiene.
3. Debajo aparece **a cuántos socios le va a llegar**. El número se recalcula cada vez que cambiás la selección.
4. Escribí el **Asunto** y el **Mensaje**.
5. Hacé clic en enviar.

> **A quién le llega:** a los socios que **ocupan un espacio** en las áreas elegidas. No es "todos los socios del club": si un socio no tiene espacio asignado en esas áreas, no lo recibe. Por eso conviene mirar el número de destinatarios antes de enviar — si dice 0, el botón queda deshabilitado.

**Enviados.** Debajo del formulario queda el historial: asunto, mensaje, áreas y a cuántos socios se envió cada uno.

> Un mail enviado **no se puede editar ni cancelar** — sale en el momento. Revisá el texto antes de mandarlo.

---

## 10. Ventas

Desde esta sección emitís y gestionás las facturas de tu club.

> Para poder emitir facturas ARCA necesitás tener configurado el **Punto de Venta** y haber confirmado el **Certificado ARCA**. Podés hacerlo desde **Mi perfil → Datos Impositivos**. Si la emisión está bloqueada, el panel muestra un aviso explicando qué falta. Los **comprobantes internos** se pueden emitir aunque el certificado todavía no esté configurado.

### Datos requeridos para emitir facturas ARCA

Para que la emisión no falle, tanto el **club** como cada **socio** deben tener ciertos datos completos:

**Del club** (Mi perfil → Información general):

- CUIT del club
- Condición frente al IVA
- Punto de Venta configurado y Certificado ARCA confirmado

**Del socio** (perfil):

- **Usar datos personales para facturación** — elige con qué datos se emite: desactivado usa los **Datos Impositivos**; activado usa los datos de **Generales**.
- **Razón social / nombre** — nombre que figura en el comprobante (razón social si es por Datos Impositivos; nombre y apellido si es por datos personales).
- **CUIT / documento** — CUIT obligatorio para Responsable Inscripto y Monotributo (11 dígitos). Para Consumidor Final se acepta DNI.
- **Condición frente al IVA** — define si se emite Factura A, B o C. Está en Datos Impositivos y, para datos personales, en Generales.
- **Dirección** — requerida para el encabezado del comprobante (fiscal o personal según el modo).

Si alguno de estos datos falta en el modo elegido, el sistema puede rechazar la emisión o TusFacturas puede devolver un error de ARCA. Completalos antes de intentar facturarle.

### Resumen de facturación

Las tarjetas superiores muestran:

- **Pendientes de cobro** — **cantidad** de comprobantes de deuda (facturas, notas de débito y comprobantes internos) aceptados y todavía sin cobrar. No cuenta las rechazadas por ARCA ni las notas de crédito: por eso coincide con lo que Cobranzas ofrece cobrar.
- **Cobradas este mes** — **cantidad** de comprobantes de deuda que quedaron cobrados en el mes vigente (por fecha de cobro, no de emisión).
- **Vencidas** — cantidad de comprobantes de deuda sin cobrar cuyo vencimiento ya pasó. Es el mismo criterio del puntito rojo de Socios y de la línea **Socios con facturas vencidas** del bloque Requiere atención del Dashboard.
- **Total facturado** — **monto** facturado a ARCA: facturas y notas de débito menos notas de crédito, solo comprobantes aceptados. No entran los comprobantes internos ni los recibos de cobranza. Tiene un desplegable de período: **Mes vigente** (por defecto), **Histórico** o **Personalizado**, que abre dos fechas desde/hasta. El período se toma por fecha de emisión.

Cada tarjeta lleva debajo una línea corta que aclara qué cuenta.

### Emitir una factura individual

1. Hacé clic en **Nuevo comprobante** → **Facturación manual**. El formulario sigue este orden:
2. **Socio y Número de documento** — buscá y seleccioná el socio; el buscador filtra por nombre, número de socio o embarcación (mismo buscador que usás en Cobranzas). El documento (DNI/CUIT/CUIL) se completa solo.
3. **Fecha y Vencimiento** — el vencimiento se sugiere solo **según el tarifario**: fecha + el **Plazo de cobro** de los servicios seleccionados (si tienen plazos distintos, rige el que vence primero). Podés pisarlo a mano cuando haga falta.
4. **Centro emisor y Tipo de comprobante**:
   - **Centro emisor** — por qué punto de venta de ARCA sale el comprobante (ver "Centros emisores" en Mi perfil → Datos Impositivos). El campo aparece siempre, arriba de Tipo de comprobante, preseleccionado en el principal; con un solo centro configurado queda como única opción. Los centros emisores solo intervienen en la facturación por ARCA — los **comprobantes internos no los usan**.
   - **Tipo de comprobante** — se determina automáticamente según la condición IVA del club y del socio:
     - Club Monotributo → siempre **Factura C**.
     - Club Responsable Inscripto + Socio Responsable Inscripto o Monotributista → **Factura A**.
     - Club Responsable Inscripto + cualquier otra condición (Exento, Consumidor Final) → **Factura B**.
5. **Servicios a facturar** — el sistema muestra automáticamente los servicios vigentes del período (mensualidades, proporcionales, variables, cobros por baja) que todavía no tienen comprobante. Marcá los que querés incluir — lo que destildes queda pendiente para la próxima emisión. Podés usar **Todos** o **Ninguno** para seleccionar rápido.
6. **Condición de venta** (Contado, Cuenta corriente, 30 / 60 / 90 días) y **Forma de pago** (Efectivo, Transferencia, Tarjeta de crédito, Mercado Pago, etc.).
7. **Descripción** (opcional) y **Período facturado** — el rango de fechas del servicio que se informa a ARCA en el comprobante (por defecto, el mes en curso).
8. Antes del botón Emitir aparece el **desglose del importe**, siempre completo con sus cuatro líneas, sin importar la letra ni la condición IVA del club:
   - **Importe neto** — el monto gravado, sin el impuesto (en un club **Monotributista**, va acá el importe entero: ese club nunca discrimina IVA, así que no corresponde tratarlo como exento).
   - **Importe exento** — el monto de los conceptos genuinamente exentos / no gravados de un club Responsable Inscripto.
   - **Impuestos (IVA)** — el IVA de los conceptos gravados.
   - **Importe bruto** — la suma de los tres anteriores: el total a emitir.
9. Hacé clic en **Emitir**. La factura se envía a ARCA y queda registrada.

   Si el socio tiene un **contrato Fijo** vigente que ya está facturado este mes, el checkbox **"Adelantar la cuota del mes que viene"** (si aparece) te deja sumar también la cuota del mes siguiente completo, para cobrarla por adelantado. Los ítems de adelanto aparecen sin tildar y con la etiqueta **Adelanto** — vos elegís si los incluís. Una vez emitido, ese mes queda saldado: no se vuelve a facturar cuando llega.

> En el selector aparecen **todos los socios del club**. Lo que define si la emisión sale bien son los **datos fiscales/personales completos** del socio (ver "Datos requeridos para emitir facturas ARCA"); si faltan, ARCA puede rechazar la emisión.

> Además del número que devuelve ARCA, cada comprobante lleva un identificador interno correlativo, visible debajo del número ARCA en la tabla de **Comprobantes ARCA**: **FM-NNNNNN** para lo emitido por Facturación manual (y sus NC), **FL-NNNNNN** para lo emitido por Facturación por lote (y sus NC). La factura automática mensual y los recibos internos (RB-) no llevan este identificador.

### Facturación en lote

Emití facturas para múltiples socios al mismo tiempo.

1. Hacé clic en **Nuevo comprobante** → **Facturación por lote**.
2. El sistema lista los socios con conceptos pendientes. Cada socio puede tener uno o más conceptos expandibles.
   - La **casilla del socio** selecciona o deselecciona todos sus conceptos de una vez.
   - Podés marcar o desmarcar conceptos individuales dentro del socio. Si solo algunos están marcados, la casilla del socio muestra el estado **intermedio** (guión) indicando selección parcial.
3. Revisá el resumen y confirmá. Antes del botón Emitir aparece el mismo **desglose** que en la factura individual, siempre con las cuatro líneas: **Importe neto**, **Importe exento**, **Impuestos (IVA)** e **Importe bruto** del total seleccionado (en un club Monotributista todo el importe figura como neto, no exento — ese club nunca discrimina IVA).

El tipo de comprobante se determina automáticamente para cada socio según la condición IVA del club y de cada socio individualmente (igual que en la factura individual). La condición de venta es siempre **Contado**.

> La facturación por lote y la facturación mensual automática salen siempre por el **centro emisor principal** del club — el punto de venta se elige a mano solo en la Facturación manual.

> La facturación mensual automática corre el día del mes que configuraste en **Mi perfil → Información general** (campo "Día de facturación"). Ese día el sistema emite solo, para cada socio, la **factura fiscal** por sus servicios "Fiscal" **y el comprobante interno** por sus servicios "Interno" (identificador **CA-NNNNNN**).

**¿Qué conceptos entran en la factura automática?** Todos los **servicios vigentes** del socio pendientes de facturar: la mensualidad de cada servicio Fijo contratado (espacio de guarda incluido), el proporcional de los que arrancaron a mitad de mes, los Variables sin cobrar y los cobros por baja anticipada. Los servicios marcados **Interno** no entran en la factura fiscal — salen por su propio comprobante interno automático. No se duplica nada: lo que ya tiene comprobante de este período no se vuelve a incluir.

> **Qué se cobra solo cada mes.** Toda tarifa marcada **Fija** se cobra mensual automático — no solo Espacio de guarda: también Cuota social, Membresía, Expensas ordinarias/extraordinarias y Servicio extra. Para Espacio de guarda alcanza con tener el espacio asignado con tarifa; para el resto, con tener el servicio contratado (**Cargar Servicio**). La recurrencia se corta cuando lo cancelás desde **Servicios Contratados**. Las tarifas **Variables** nunca se repiten solas — se cobran una vez y el contrato se cierra; para volver a cobrarlas hay que cargarlas de nuevo.

### Comprobantes internos

Los comprobantes internos son documentos propios del club, sin intervención de ARCA. No tienen CAE ni validez fiscal — sirven para dejar constancia de un cobro o cargo que no se factura por AFIP.

**Paso 1 — marcar un cargo como Interno:**

Al **Cargar Servicio** (pestaña Servicios Contratados de un socio) eligiendo **Interno** en vez de Fiscal, el servicio queda excluido de toda facturación por ARCA (automática y manual).

**Paso 2 — emitir el comprobante:**

Los servicios Interno se consolidan en un comprobante desde **Ventas → Nuevo comprobante**, o los emite solo el sistema el día de facturación:

- **Comprobante interno manual** — elegís un socio, el sistema te muestra sus servicios Interno pendientes en una lista para tildar (igual que Facturación manual), y emitís un solo comprobante con todos los que selecciones. Numeración **CI-NNNNNN**.
- **Comprobante interno por lote** — igual, pero para todos los socios con servicios Interno pendientes a la vez; genera un comprobante por socio. Numeración **CL-NNNNNN**.
- **Automático** — el día de facturación del club, el sistema emite solo un comprobante interno por socio con sus servicios Interno del período. Numeración **CA-NNNNNN**.

El comprobante generado muestra fecha de emisión, descripción del o los servicios incluidos, precio y datos del cliente — como una factura, pero sin validez fiscal.

Todos aparecen en **Ventas → tab Comprobantes internos** y quedan disponibles para imprimir o enviar por mail.

> Los **recibos de cobranza** (RC- fiscales y RI- internos) **no se muestran en Ventas**: documentan un pago, no una venta, y se ven desde **Cobranzas**.

### Anular un comprobante interno (Nota de Crédito interna)

Si necesitás anular un comprobante interno (CI- o CL-) ya emitido, hay una Nota de Crédito interna — no pasa por ARCA, no tiene CAE ni validez fiscal, es solo para dejar constancia dentro del club.

1. En el tab **Comprobantes internos**, en la fila del comprobante CI-/CL- que querés anular, hacé clic en el ícono de flecha curva (↩) — **"Emitir Nota de Crédito interna"**.
2. Elegí el motivo: **Anulación total**, **Descuento parcial** o **Devolución de servicio**.
3. Si no es anulación total, ingresá el **importe a acreditar** (no puede superar el importe original). La **descripción** es opcional — si la dejás vacía, el sistema arma una automática.
4. Confirmá. Se numera con su propia serie **NCI-NNNNNN** y se ve/imprime desde el mismo visor que el resto de los comprobantes.

> En la Cuenta Corriente del socio, el cargo cubierto por una Nota de Crédito interna se muestra igual que una NC fiscal: **Anulado (NC)**.

### Emitir una nota de crédito o débito

Si necesitás anular parcial o totalmente una factura ya emitida (nota de crédito) o cargarle un importe adicional (nota de débito), tenés dos caminos:

**Camino 1 — desde la fila de la factura:**

1. Andá a **Ventas** en el menú lateral → tab **Comprobantes ARCA**.
2. Encontrá la factura original en la tabla y hacé clic en el ícono de flecha curva (↩) al final de la fila — "Emitir Nota de Crédito o Débito".
3. Elegí **NC** o **ND** y seleccioná el motivo:
   - **Anulación total** _(solo NC)_ — anula la factura completa; el importe se toma automáticamente.
   - **Descuento parcial** — acreditá un monto parcial; ingresás el importe manualmente.
   - **Devolución de servicio** — igual que descuento parcial, con un motivo descriptivo diferente.
4. Confirmá.

**Camino 2 — desde Nuevo comprobante:**

En **Nuevo comprobante → Facturación manual**, el campo **Tipo de comprobante** también ofrece **Nota de crédito** y **Nota de débito**. Al elegir una, el formulario cambia al de la nota, con dos variantes:

- **Sobre un comprobante emitido** — elegís entre las facturas fiscales con CAE del socio; equivale al camino 1.
- **Sin comprobante de origen** — una NC/ND "libre", sin factura asociada (por ejemplo, una bonificación comercial nueva). El tipo (A/B/C) se deriva de la condición IVA del club y del socio, y el importe es siempre manual. Como ARCA exige que toda nota referencie comprobantes **o un rango de fechas**, esta variante pide un **Período asociado** (Desde/Hasta, por defecto los últimos 30 días): la nota queda referida a ese rango en lugar de a una factura puntual. El formulario sigue el mismo formato que la factura: **Fecha**, Centro emisor, Tipo, Motivo e Importe, Descripción, Período asociado y el **desglose** (neto/IVA/bruto según la letra) antes de emitir.

> El botón de la fila solo aparece en facturas tipo A, B o C que ya tienen **CAE** asignado. El CAE es el código que ARCA emite al autorizar una factura — sin él la factura no es válida fiscalmente ni puede tener nota de crédito asociada. En la **nota de débito** el importe es siempre manual (no existe "anulación total": completarlo automáticamente duplicaría el cobro al socio).

> La **nota de débito impacta como una factura**: es deuda nueva del socio. Nace **Pendiente**, suma al saldo de la Cuenta Corriente y se cobra por los mismos circuitos que una factura — aparece en **Cobranzas → Nueva cobranza**, se puede **Marcar como cobrada** desde la fila, y el débito automático/pagos a cuenta la saldan por FIFO. La **nota de crédito**, en cambio, nace ya "Cobrada" (un crédito no queda pendiente de cobro).

> **Tope de las notas de crédito**: entre todas las NC de una misma factura no se puede acreditar más que el **total facturado**. Podés emitir varias NC parciales, pero el formulario muestra cuánto queda **disponible** (total menos lo ya acreditado) y el sistema rechaza cualquier importe que lo supere. Una factura totalmente acreditada ya no admite más NC, y si tiene NC parciales deja de ofrecer "Anulación total" (queda el camino parcial por lo disponible). La misma regla aplica a las **NC internas** sobre comprobantes CI-/CL-.

> La nota de crédito o débito sobre un comprobante emitido sale siempre por el **mismo punto de venta** que la factura original (así las asocia ARCA) — no hay que elegir centro emisor. Lo mismo aplica al **Reenviar** una factura rechazada: se reintenta por el punto de venta del intento original.

### Emitir notas de crédito en lote

Si necesitás **anular varias facturas a la vez** (anulación total), podés hacerlo desde el listado sin entrar una por una:

1. En el tab **Comprobantes ARCA**, tildá la **casilla** al inicio de cada factura que quieras anular. La casilla del encabezado selecciona/deselecciona de una todas las elegibles.
2. Solo se pueden seleccionar facturas **A, B o C con CAE** que **todavía no tengan una nota de crédito**. El resto (recibos, notas de crédito, facturas ya anuladas) tienen la casilla deshabilitada.
3. Al haber al menos una seleccionada aparece una barra con la cantidad y el botón **Emitir NC en lote**.
4. Confirmá en el modal (muestra el total a anular). El sistema emite una **nota de crédito por el total** de cada factura, **una por una**.
5. Al terminar muestra un resumen de **emitidas** y **fallidas** (con el motivo de cada falla). Si una falla, continúa con las demás.

> El lote es solo para **anulación total**. Para una nota de crédito **parcial**, usá la emisión individual (ícono ↩ en la fila). Como cada nota de crédito es una emisión real a ARCA, el proceso puede tardar unos segundos si seleccionás muchas.

### Filtrar y exportar comprobantes

En el tab **Comprobantes ARCA** podés acotar la tabla con los siguientes filtros:

- **Estado**: Todos los estados / Pendiente / Cobrada / Vencida — es el estado de **cobro**.
- **ARCA**: todos / aceptados / rechazados — es el estado del comprobante **ante ARCA**, que es otra cosa: una factura puede estar **aceptada por ARCA y todavía sin cobrar**.
- **Tipo**: Todos / Facturas ARCA / Notas de Crédito
- **Período**: fecha desde y fecha hasta

> **Por qué el filtro de ARCA solo tiene dos valores y no hay "Pendiente".** La emisión es inmediata: cuando apretás emitir, o ARCA devuelve el CAE (queda **Aceptado**) o rechaza y la fila queda **Rechazado**. No existe un estado intermedio de "esperando respuesta", así que no hay nada que filtrar por "pendiente" en esta columna. Lo que sí puede estar pendiente es el **cobro**, y eso se filtra con el primer desplegable.

Para exportar los comprobantes actualmente visibles (respetando los filtros activos), hacé clic en **Exportar** y elegí el formato.

**Formatos de exportación.** El mismo menú está en Ventas, en Cobranzas y en la Cuenta Corriente del socio, y los tres formatos traen **exactamente las mismas columnas y valores que la tabla en pantalla**:

| Formato   | Qué baja                                                                                                        | Cuándo conviene                                           |
| --------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Excel** | Una planilla `.xlsx` con el encabezado fijo y coloreado, filtros en cada columna y los anchos ya ajustados.     | Para trabajar los datos: ordenar, filtrar, cruzar.        |
| **PDF**   | Un A4 apaisado con título, fecha y hora de generación, el encabezado repetido en cada página y "Página X de Y". | Para imprimir, archivar o mandar por mail tal cual se ve. |
| **CSV**   | Texto plano separado por comas, con los acentos bien codificados para Excel.                                    | Para importar en otro sistema (contabilidad, un ERP).     |

> Los importes salen en el Excel **tal como se muestran en pantalla** (por ejemplo `$1.234,50`), como texto y no como número. Si querés sumarlos en Excel, convertí la columna a número desde ahí. Se hizo así a propósito: un CUIT de 11 dígitos tratado como número Excel lo muestra como `2,02E+10`.

El nombre del archivo lleva la fecha del día (por ejemplo `comprobantes-2026-09-15.xlsx`).

**Columnas de la tabla Comprobantes ARCA.** En orden: casilla de selección, Ente emisor, CUIT emisor, Nº Op. SC, Fecha, Tipo de comprobante (solo la sigla FC/NC/ND — la letra va en su propia columna), Letra, Número de comprobante legal (con el folio interno FM-/FL- debajo), Nº Socio, Razón social, CUIT/CUIL, Vencimiento, CAE, Vencimiento del CAE, Período (Desde/Hasta), Neto, Exento, IVA, Total, Estado envío ARCA (Aceptado/Rechazado), Estado de cobro y Acciones.

**Columnas de la tabla Comprobantes internos.** En orden: Ente emisor, CUIT emisor, Número, Tipo, Nº Op. SC, Nº Socio, Razón social, CUIT/CUIL, Fecha, Neto, Exento, IVA, Total y Acciones.

**Acciones por fila (Comprobantes ARCA).** El **lápiz (✏️)** marca la factura como cobrada, el **avión de papel (➤)** envía el comprobante por email al socio con el PDF de ARCA adjunto, y la **flecha de descarga (⬇)** abre el PDF para verlo o descargarlo. En las filas con **Estado envío ARCA = Rechazado** aparece además la **flecha circular (↻)**, que abre **Reenviar comprobante legal rechazado**.

**Ver todos los rechazados juntos.** Si hay comprobantes rechazados, arriba de la tabla aparece un botón rojo **Rechazados** con la cantidad. Abre un panel con **todos** los que rebotaron, **agrupados por causa** — porque casi siempre varios fallan por el mismo motivo y se arreglan de una sola vez. Cada grupo te dice qué pasó y qué hay que hacer.

Dentro del panel:

- En las causas que **se resuelven desde la app** (un dato del socio mal cargado), podés **editar los datos ahí mismo**, sin salir a la ficha de cada socio. El panel muestra **solo los datos con los que se factura** ese socio, según el tilde **Facturar con los datos personales**: con el tilde puesto, tipo y número de documento y su condición IVA; sin el tilde, CUIT, nombre o razón social y su condición IVA. Si querés corregir el otro juego de datos, cambiá el tilde o abrí la **Ficha completa**.
- En las causas que **no dependen de la app** (por ejemplo, un dato que hay que dar de alta en ARCA o en TusFacturas), el panel te lo aclara: reintentar sin resolver eso afuera va a volver a fallar.
- Tildá los comprobantes que querés reenviar y confirmá: se reenvían **uno por uno**, y al final te muestra cuántos salieron y cuántos volvieron a fallar.

> Los comprobantes arrancan **sin tildar**: el reenvío es una acción real ante ARCA, así que elegís explícitamente cuáles mandar.

**Reenviar un comprobante rechazado por ARCA (de a uno).** También podés hacerlo desde la flecha circular (↻) de la fila. El modal muestra el **motivo del rechazo** que devolvió ARCA. Corregí lo que haga falta (normalmente un dato del socio: CUIT, condición frente al IVA, domicilio) y reintentá; el sistema toma los datos del socio frescos, así que la corrección se aplica sola. Podés ajustar la **fecha** y el **vencimiento**. La **condición de venta**, el **medio de pago** y los **cargos incluidos** no se piden de nuevo: se reintenta el mismo comprobante con los datos del intento original, por su mismo punto de venta. La **letra** tampoco se elige: es la que corresponde según las condiciones frente al IVA del club y del socio (si ARCA rechazó la letra, corregí la condición IVA del socio en su ficha).

### Marcar una factura como cobrada

Cuando un socio te abona **una factura puntual** que le emitiste, marcala como cobrada:

1. En el tab **Comprobantes ARCA**, ubicá la factura en la tabla. En la última columna (acciones) hacé clic en el **ícono de lápiz (✏️)** — al pasar el mouse aparece el texto "Marcar como cobrada". Si la factura ya está cobrada, el ícono se ve deshabilitado.
2. Seleccioná el **medio de pago**.
3. Confirmá. La factura pasa de **Pendiente** a **Cobrada** y los cargos vinculados a ella quedan saldados.

> **No la confundas con una cobranza** (sección **Cobranzas** → **Nueva cobranza**): esa registra un **cobro** que descuenta del **saldo** del socio. Esta acción solo cambia el estado de **una factura** y **no modifica el saldo** de la cuenta corriente. Si necesitás que baje la deuda del socio, registrá el cobro desde **Cobranzas** o por débito automático.

---

## 11. Cobranzas

Desde acá registrás los cobros que recibís de tus socios (efectivo, transferencia, tarjeta, cheque, Mercado Pago, etc.) y los aplicás a sus comprobantes pendientes. También es donde ves el historial de cobros por **débito automático** (Payway). Reemplaza al viejo botón "Registrar pago" que tenía la pestaña Cuenta Corriente del socio.

### Cómo se ve la pantalla

La pantalla tiene tres pestañas:

- **Todas** — recibos de cobranza y cobros por débito automático juntos, ordenados por fecha.
- **Cobranzas** — el registro de cobros manuales que fuiste cargando, con el detalle de cada recibo.
- **Débito automático** — el historial de cobros automáticos por Payway (ver capítulo 14).

Arriba de las pestañas hay **filtros comunes a las tres**: un buscador por **socio** (nombre, razón social o número de socio) y un rango de fechas **Desde / Hasta** del cobro. Los contadores de las pestañas y la exportación de Cobranzas respetan los filtros; el botón **Limpiar** los saca de una vez.

Arriba a la derecha está el botón **Nueva cobranza**.

### Registrar una cobranza nueva

1. Hacé clic en **Nueva cobranza**.
2. Elegí **qué tipo de comprobantes vas a cobrar**: **Comprobantes ARCA** (facturas A/B/C y notas de débito) o **Comprobantes internos** (CI-/CL-/CA-) — la misma separación que las pestañas de Ventas. Un recibo no puede mezclar los dos circuitos, así que la lista solo muestra los del tipo elegido. La opción **Comprobantes internos** solo aparece si el club tiene medios habilitados en **Mi perfil → Datos Impositivos → Gestión de cobranza**.
3. Buscá al socio por nombre, número de socio o embarcación, y hacé clic sobre él en la lista.
4. El sistema te muestra **solo los comprobantes pendientes de cobro** de ese socio (total o parcialmente), del tipo elegido en el paso 2. Los comprobantes ya cobrados enteros no aparecen; los que tuvieron un **cobro parcial** aparecen con el **saldo que falta cobrar** (y la aclaración del total original).

   En esa misma lista aparecen también las **notas de crédito sin usar** del socio, con el importe **en negativo**: son un comprobante más, pero en vez de sumar, restan. Cada una muestra su fecha, a qué factura está relacionada (si lo está) y, si ya se usó en parte, cuánto le queda disponible.

5. Tildá los comprobantes que estás cobrando (o usá **Seleccionar todos**). Abajo se muestra el **Total seleccionado**.
6. Hacé clic en **Continuar**. También podés continuar **sin seleccionar ningún comprobante**: en ese caso el monto se registra como **adelanto** y queda como **saldo a favor** en la Cuenta Corriente del socio. Un adelanto **no salda ningún comprobante viejo pendiente por sí solo** — sigue disponible entero hasta que lo usés a mano (tildando un comprobante y marcando "Usar saldo a favor disponible", ver paso 7) o lo consuma el débito automático al cobrar.
7. Si tildaste **un solo comprobante**, revisá o ajustá el **Monto a cobrar** (viene precargado con el saldo pendiente) y la **Fecha** del cobro.
   - Si el monto es **menor** al pendiente, es un **pago parcial**: se aplica a ese comprobante y lo que falte queda pendiente en él para una próxima cobranza.
   - Si el monto es **mayor**, el excedente queda como **saldo a favor** del socio.

   Si tildaste **dos o más comprobantes**, en vez de un monto único aparece un **casillero por cada comprobante** (precargado con su saldo pendiente): escribí ahí cuánto le pagás a cada uno — así elegís vos a qué factura imputa un pago parcial, en vez de que el sistema lo aplique solo del más viejo al más nuevo. El **Total a cobrar** se calcula solo, sumando los casilleros.

   Si tildaste una **nota de crédito**, su importe también es **editable**: podés aplicarla **entera o solo una parte**, igual que cualquier otro comprobante. Viene precargada con todo lo disponible; si aplicás menos, el resto **queda disponible** para una cobranza futura y la fila te lo aclara ("Uso parcial, resto queda disponible"). No podés aplicar más de lo que le queda.

   > Una nota de crédito **no se descuenta sola**, ni siquiera la que está relacionada a una factura: siempre hay que tildarla acá. Y el crédito de una nota **no vuelve como saldo a favor**: si aplicás una nota por más de lo que estás cobrando, ese excedente se perdería, así que el sistema no te deja confirmar y te pide bajar los montos.

   Si el socio tiene **saldo a favor sin usar** (de un adelanto o de un cobro anterior), aparece el tilde **"Usar saldo a favor disponible ($X)"**. Al marcarlo se abre el campo **"Cuánto saldo a favor aplicar"**, precargado pero **editable**: podés usar solo una parte y cobrar el resto. No se puede aplicar más de lo disponible. Se agota solo — una vez usado por completo, deja de ofrecerse en la próxima cobranza.

8. Elegí la **forma de pago**: Efectivo (pesos), Efectivo (dólares), Tarjeta de crédito, Tarjeta de débito, Transferencia bancaria, Cheque, Mercado Pago u Otro. Cada una pide sus propios datos (por ejemplo, Efectivo en dólares pide el tipo de cambio y calcula el equivalente en pesos; si el socio ya tiene una tarjeta cargada para débito automático, podés reutilizarla con un clic). Si estás cobrando **comprobantes internos**, el desplegable muestra **solo los medios habilitados** en la Gestión de cobranza del club (Efectivo habilita también Efectivo en dólares). Si el saldo a favor cubre el total completo, no hace falta cargar ninguna forma de pago.
9. **Podés combinar más de una forma de pago** en el mismo cobro: hacé clic en **Agregar forma de pago** y repetí el paso anterior para cada una. La suma de todas tiene que coincidir con el Monto a cobrar.
10. Hacé clic en **Registrar cobranza**.

### Qué pasa al confirmar

Al registrar la cobranza, el sistema genera un **recibo de cobranza** con numeración propia e **independiente por circuito**: **RC-NNNNNN** para cobros de comprobantes ARCA y **RI-NNNNNN** para cobros de comprobantes internos. Marca como **Cobrados** los comprobantes que quedaron cubiertos enteros (contando cobros parciales anteriores) y actualiza la Cuenta Corriente del socio. Si el pago fue parcial, cada comprobante guarda cuánto se le aplicó y queda pendiente por el resto.

El recibo se puede ver e imprimir con el ícono **Ver** (ojo) de su fila. La plantilla muestra la **Fecha de emisión** y, en pagos parciales, el monto aplicado a cada comprobante.

### Anular una cobranza

1. En la tabla de Cobranzas, hacé clic en **Anular recibo** en la fila del recibo (solo disponible si todavía está **Vigente**).
2. Confirmá.

Al anular: el pago se revierte, los comprobantes que ese recibo había cobrado (enteros o en parte) vuelven a pendiente, y los cargos vuelven a su estado previo. Si el recibo había usado **notas de crédito**, esas notas **vuelven a estar disponibles**. El recibo queda marcado **Anulado**, con su fecha de anulación, y no se puede volver a anular ni se genera ningún comprobante nuevo. El PDF del recibo anulado muestra el **monto en negativo** y la leyenda **ANULADO** (vale igual para RC- y RI-).

En la Cuenta Corriente del socio, la anulación **no borra ni esconde** el cobro original: agrega una fila nueva **"Anulación recibo RC-XXXXXX"** que lo revierte. Es a propósito — la trazabilidad contable exige no borrar movimientos de plata.

> La anulación es siempre por el **total** del recibo — no se puede anular parcialmente una cobranza.

_Dos casos en los que el sistema no te va a dejar anular:_

- **El recibo quedó fuera del período de anulación** que configuró el club (ver **Mi perfil → Datos Impositivos → Período de anulación de recibo**). El botón aparece deshabilitado y el mensaje te dice qué política está puesta.
- **Parte del crédito de ese recibo ya se gastó en otra cobranza.** Pasa con los adelantos: si cargaste un adelanto y después usaste ese saldo a favor para cobrar una factura, anular el adelanto dejaría esa factura cobrada con plata que ya no existe. El sistema lo bloquea y te dice **cuál recibo anular primero** (el que gastó el crédito). El orden correcto es de atrás para adelante: primero se deshace el uso, después el origen.

### Exportar la lista de cobranzas

El botón **Exportar** (arriba a la derecha de la tabla) abre un menú para elegir **Excel**, **PDF** o **CSV**, y baja **los recibos que estás viendo** — respeta los filtros y la búsqueda aplicados. Ver "Formatos de exportación" en la sección Ventas.

Un recibo **anulado** se exporta con importe **$0**, igual que se muestra en la tabla: así, si sumás la columna en Excel, el total coincide con lo realmente cobrado.

### Pestaña Débito automático

Historial de cobros automáticos por Payway (antes vivía en Ventas). Ver el capítulo **15. Débito automático (Payway)** para el detalle completo de estados y cómo reintentar un cobro fallido.

---

## 12. Tesorería

Tesorería es el **libro de caja** del club: muestra, por instrumento (efectivo, transferencia, cheque, tarjeta, Mercado Pago, débito automático), todo lo que entró y salió, con el saldo acumulado después de cada movimiento, y permite cerrar la caja del día en un PDF.

### Cómo se ve la pantalla

La pantalla tiene **dos bloques independientes**: arriba el **Cierre de caja** y abajo el **Registro de Movimientos**. Cada uno tiene sus propios filtros; lo que elegís en uno no cambia el otro.

**Cierre de caja**

- **Filtros.** Un rango de fechas **Desde / Hasta** con el botón **Buscar**, y los **instrumentos**, que vienen todos seleccionados y se pueden apagar de a uno (siempre tiene que quedar al menos uno). Las dos fechas son obligatorias y al entrar vienen en el **día de hoy**. Para cerrar otro período, cambiá Desde y Hasta y hacé clic en **Buscar** (o Enter): recién ahí se recalculan los saldos. Todo lo anterior al Desde queda resumido en el saldo inicial. **Limpiar** vuelve al día de hoy con todos los instrumentos.
- **Saldos por instrumento.** Para cada instrumento elegido: saldo inicial (todo lo anterior al Desde), ingresos y egresos del período y saldo final. La última fila, **Consolidado**, suma todas las cajas. La fila **Efectivo (dólares)** muestra el **saldo en dólares (billetes)** como cifra principal ("USD 100,00") y, debajo, en gris, su **equivalente en pesos**: el monto en dólares suma el de cada movimiento (los recibos cobrados en dólares y los movimientos manuales en dólares). El cierre de caja en PDF lleva esas dos filas en el mismo orden: primero "Efectivo (dólares) · Saldo Dólares" y debajo "· equivalente en pesos". La fila Consolidado sigue siendo en pesos.
- Debajo del cuadro, el período y la cantidad de movimientos que abarca, y el botón **Cierre de caja (PDF)**.

**Registro de Movimientos**

- Arranca mostrando **todos los movimientos registrados** del club, en orden cronológico. Se filtra con el buscador (lupa: detalle, número, rubro u observaciones), un desplegable de **instrumento** (todos o uno) y un rango de fechas **Desde / Hasta**, que acá son opcionales; los filtros se aplican con su propio botón **Buscar**. **Limpiar** vuelve a mostrar todo.
- Una fila por movimiento: fecha, número, detalle, instrumento, rubro / subrubro, monto (en verde los ingresos, en rojo los egresos), **saldo** acumulado en ese momento sobre lo que estás viendo, y el adjunto si lo tiene. El número de un recibo (RC-/RI-) es un **link** que abre el recibo en Ventas; los movimientos manuales llevan código **MIC-** (ingreso de caja) o **MEC-** (egreso de caja).
- Los botones **PDF** y **Excel** del registro exportan **solo los registros** que estás viendo (filtros y búsqueda incluidos), como un listado; no es el cierre de caja.

### De dónde salen los movimientos

- **Cobranzas, solas.** Cada recibo de Cobranzas (RC- o RI-) entra como ingreso en el instrumento con el que se cobró. Si un recibo se cobró con dos formas de pago (por ejemplo, parte en efectivo y parte por transferencia), aparece una línea por cada una. Los cobros por débito automático entran en el instrumento **Débito automático**.
- **Anulaciones.** Cuando anulás un recibo, el ingreso original queda y aparece un **egreso** por el mismo importe en la fecha de la anulación, así el saldo vuelve a cerrar sin borrar historia.
- **Pagos a proveedores, solos.** Cada orden de pago del **Circuito de pagos** (capítulo 20) entra como **egreso** en el instrumento con el que se pagó: la transferencia, en **Transferencia**; los cheques (propios y de terceros), en **Cheque**; el efectivo, en **Efectivo** (o en **Efectivo (dólares)** si el pago es en dólares). Si se pagó con varios medios, hay una línea por cada uno. Llevan el rubro **Proveedores** (subrubro _Pago a proveedor_ o _Anticipo a proveedor_) y el número de la orden (OP-000001), que es un **link** a su detalle. Si el pago se anula, el egreso original queda y aparece el **movimiento contrario** (un ingreso) en la fecha de la anulación, igual que con los recibos.
- **Movimientos manuales.** Retiros, gastos, depósitos o ingresos que no son cobranzas se cargan con el botón **Nuevo movimiento**.

### Cargar un movimiento manual

1. Hacé clic en **Nuevo movimiento** (arriba a la derecha): se abre una ventana con el formulario.
2. Completá los campos: tipo (**Ingreso (Caja)** suma, **Egreso (Caja)** resta), **Fecha de Registración** (nunca posterior a hoy, y hacia atrás hasta donde lo permita el **período de carga** que configuró el club en Mi perfil → Datos Impositivos; el formulario te dice desde qué día se puede), instrumento, **Monto Pesos**, rubro, subrubro, detalle y observaciones. El **comprobante adjunto** (PDF o imagen, hasta 8 MB) es opcional: si lo tenés, cargalo y queda a mano desde la tabla; si no, el movimiento se guarda igual. Rubro y subrubro se eligen de una lista fija (primero el rubro, después el subrubro que le corresponde); no se escriben a mano, así los cierres agrupan siempre igual. Según el **instrumento** aparecen los datos adicionales del medio, los mismos que pide Cobranzas: banco, titular, fecha y nº de operación para una transferencia; tarjeta, últimos 4 dígitos, cuotas y nº de transacción para una tarjeta; número, banco, titular y tipo para un cheque; cuenta y nº de operación para Mercado Pago; banco y CBU para débito automático; monto en dólares y tipo de cambio para dólares (el **Monto Pesos** se calcula solo y queda editable; vale para ingresos y egresos). Esos datos se ven debajo del detalle en la tabla y en una columna del Excel; en los movimientos en dólares la columna Monto muestra también el importe en USD.
3. **Guardar movimiento.** El sistema le asigna un **código correlativo** del club según el tipo: **MIC-0001, MIC-0002…** para los ingresos de caja y **MEC-0001, MEC-0002…** para los egresos (cada serie lleva su propia numeración). Lo muestra en la tabla, con el adjunto si lo cargaste.

**Rubros y subrubros disponibles**

| Rubro                | Subrubros                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| Ingresos varios      | Alquileres, Eventos, Venta de bienes, Intereses, Otros ingresos                                        |
| Sueldos y honorarios | Sueldos, Cargas sociales, Honorarios, Viáticos                                                         |
| Servicios            | Electricidad, Agua, Gas, Internet y telefonía, Seguridad, Limpieza                                     |
| Mantenimiento        | Muelles y marinas, Naves y galpones, Grúas y maquinaria, Lanchas de servicio, Edificio e instalaciones |
| Combustible          | Lanchas de servicio, Vehículos, Grúas y maquinaria                                                     |
| Impuestos y tasas    | Municipales, Provinciales, Nacionales, Prefectura                                                      |
| Proveedores          | Materiales, Repuestos, Insumos, Otros proveedores                                                      |
| Bancos               | Depósito bancario, Extracción bancaria, Comisiones y gastos bancarios                                  |
| Seguros              | Responsabilidad civil, Embarcaciones, Edificio, Personal                                               |
| Caja                 | Retiro de caja, Aporte de caja, Cambio de moneda, Ajuste de caja                                       |
| Otros                | Otros                                                                                                  |

### Modificar o anular un movimiento

En el Registro de Movimientos, cada movimiento manual (MIC-/MEC-) tiene a la derecha los botones **Editar** y **Anular**. Los recibos no: esos se anulan desde Cobranzas, como siempre.

- **Editar** abre el mismo formulario con los datos cargados. Se puede cambiar todo menos el tipo (ingreso/egreso) y el código. Si no cargás un adjunto nuevo, se conserva el que tenía. Al guardar, el sistema graba la **fecha de la modificación**: en el Registro aparece debajo del detalle como "Modificado el 14/10/2026" (si se modifica más de una vez, queda la fecha de la última) y también sale en una columna **Modificación** al exportar el Registro a Excel o PDF.
- **Anular** abre en la misma fila un campo **Motivo de la anulación**, que es obligatorio: tenés que explicar por qué se anula para poder usar **Confirmar**. El movimiento **no se borra**: queda en el registro tachado y con la marca **Anulado**, pero deja de sumar en los saldos y no entra en el cierre de caja. Debajo del detalle se ve la **fecha de anulación** y el **motivo** que escribiste (por ejemplo: "Anulado el 14/10/2026 · Motivo: se cargó dos veces"). Esa misma información sale en una columna **Anulación** al exportar el Registro a Excel o PDF, y el buscador también encuentra el texto del motivo. Los movimientos anulados antes de que existiera este campo muestran solo la fecha.
- Las dos acciones respetan el **período de anulación y modificación de Tesorería** que configuró el club en Mi perfil → Datos Impositivos (misma lógica que el período de anulación de recibos, contado desde la fecha del movimiento). Fuera de ese período los botones aparecen deshabilitados y al pasar el mouse te dice por qué.

### Cierre de caja en PDF

El botón **Cierre de caja (PDF)** abre un desplegable para elegir qué cerrar: **Resumen** genera el reporte de todos los instrumentos del filtro; cada **instrumento** por separado (Efectivo, Transferencia, Cheque…) genera el cierre de esa caja sola, con sus saldos y únicamente sus movimientos.

El documento se llama **Cierre y Movimientos de Caja** y tiene esta estructura:

- **Membrete en todas las hojas**: nombre, CUIT y dirección del club a la izquierda, y la leyenda "Cierre y Movimientos de Caja" a la derecha. Todas las hojas van numeradas ("Página 1 de 3").
- **Primera hoja**: el período, el campo **Instrumento** con lo que elegiste ("Resumen" o el nombre del instrumento) y la cantidad de movimientos. Debajo, la tabla de **saldos** (saldo inicial, ingresos, egresos y saldo final, con los importes alineados bajo su columna) y una última fila **Consolidado · <instrumento elegido>**. Si hay dólares, la fila del instrumento se divide en dos: el **Saldo Dólares** (USD) arriba y su equivalente en pesos debajo.
- **Detalle de movimientos**: fecha, número, tipo, detalle, instrumento, rubro, subrubro, ingreso y egreso. No lleva columna de saldo. Al final, los **totales de Ingresos y Egresos** (y en dólares, si corresponde). Los movimientos anulados no aparecen.
- **Última hoja solamente**: los espacios para **Nombre y Apellido** y **FIRMA** del **Responsable de Tesorería** (a la izquierda) y del **Responsable Aprobador** (a la derecha), un recuadro de **Observaciones** abajo a la izquierda, y abajo a la derecha la **Fecha** del día (sale sola) y el **Lugar** (la ciudad cargada en Mi perfil del club). Las firmas y las observaciones se completan a mano al imprimir.

Para el cierre diario, dejá el filtro en el día (es como arranca la pantalla) y descargalo al terminar la jornada. El saldo final de un día es el saldo inicial del siguiente, sin cargar nada a mano.

Para bajar una lista de movimientos (sin el cuadro de saldos) usá los botones **PDF** y **Excel** del bloque Registro de Movimientos: exportan exactamente lo que estás viendo ahí, con sus filtros y búsqueda.

---

## 13. Tarifario

Desde aquí definís los precios de los servicios que ofrece tu club.

### Ver las tarifas

Las tarifas están agrupadas por categoría. Podés filtrar usando los botones: **Todas**, **Espacio de guarda**, **Cuota social**, **Membresía**, **Expensas ordinarias**, **Expensas extraordinarias** y **Servicio extra**.

Cada tarifa muestra su concepto, un badge **Fijo** o **Variable** (fijo = precio único; variable = se cobra según el metraje de la embarcación) — si la Variable es de **tarifa diaria**, el badge dice **Variable · Diaria** —, el período de vigencia, el precio y el estado. **Fijo/Variable también define si se repite sola todos los meses**: las Fijas sí, las Variables se cobran una sola vez (ver "¿Qué conceptos entran en la factura automática?" más abajo). En la columna de precio se muestran dos valores:

- **Precio c/IVA** — el total que se le cobra al socio, calculado automáticamente sumando la alícuota al precio de lista (precio × (1 + alícuota)).
- **Precio s/IVA** — el precio de lista que cargaste (sin impuesto). La línea "s/IVA" solo aparece cuando la alícuota es mayor a 0; si la tarifa es **Exento / No gravado** (0 %), no se muestra.

**Estados de una tarifa:** **Activa**; **Vencida** (en ámbar, si pasó su fecha de vencimiento); **Pausada**; o **Inactiva**. Con el botón **Pausar** dejás de aplicar una tarifa sin borrarla, y con **Reactivar** la volvés a habilitar — si hay socios con ese servicio contratado, el sistema te los muestra a modo informativo antes de confirmar, pero **no bloquea** la pausa (a esos socios no les afecta, siguen facturándose igual; solo deja de poder contratarse de nuevo mientras esté pausada). Cambiar el **Estado** a "Inactivo" desde Editar es más restrictivo: **si hay socios con el servicio contratado, no se puede** — hay que darlos de baja primero.

**Para generar cargos nuevos, una tarifa tiene que estar Activa Y vigente al día de hoy.** Si no cumple las dos cosas, deja de generarlos: el cron mensual la salta, no se puede cargar por "Cargar Servicio" y no aparece en los selectores para asignarla a un espacio o socio nuevo. Eso incluye:

- las **Pausadas** e **Inactivas**, y
- las **Vencidas** — aunque el estado siga diciendo "Activa", si la fecha de **Vencimiento** ya pasó (o la **Vigencia desde** todavía no llegó), no genera cargos. Es la causa más fácil de pasar por alto cuando un servicio "dejó de facturarse solo": revisá primero las fechas de vigencia de su tarifa.

> Esto **no borra la deuda ya generada**: los cargos que existían se siguen facturando y cobrando normalmente. Solo deja de crear cargos nuevos.

### Crear una tarifa

1. Hacé clic en **Nueva tarifa**.
2. Seleccioná la **Categoría**: Espacio de guarda, Cuota social, Membresía, Expensas ordinarias, Expensas extraordinarias o Servicio extra.
3. Indicá si el servicio es **Fijo** (precio único) o **Variable** (se cobra según el metraje de la embarcación). Si elegís **Variable**, aparece un campo más, **Tipo de tarifa**:
   - **Tarifa mensual** — el precio se cobra tal cual, una sola vez (como hasta ahora).
   - **Tarifa diaria** — el precio que cargás es **por día**. Al cargarle el servicio a un socio, el sistema pide la **cantidad de días** y cobra precio × días.

   > **Importante:** el campo "Cantidad de días" solo existe en **Cargar Servicio** (ficha del socio → Servicios Contratados). Si creás una tarifa de categoría "Espacio de guarda" que sea Variable con tarifa diaria y la asignás desde **Espacios → Asignar espacio**, ahí no se piden los días y se cobraría el precio de un solo día. Para tarifas diarias, usá siempre **Cargar Servicio**.

4. Ingresá el **Precio (sin IVA)** y la **Alícuota de IVA**: **Exento / No gravado**, **10,5 %** o **21 %**. El sistema suma el IVA automáticamente para calcular lo que se le cobra al socio.

   > Si tu club es **Monotributista**, el campo IVA queda **bloqueado en "Exento / No gravado"**: un Monotributista emite siempre Factura C, sin IVA, así que sus tarifas no llevan alícuota y al socio se le cobra el precio tal cual lo cargás.

5. Configurá el **Plazo de cobro** (días) y la **Vigencia**:
   - El **Plazo de cobro** (Contado, 5, 10, 15, 20 o 30 días) define la **fecha de vencimiento** de los cargos de esa tarifa en la Cuenta Corriente del socio: vencimiento = fecha de la factura + el plazo elegido.
   - **Vigencia desde** — fecha a partir de la cual la tarifa está activa.
   - **Vencimiento** — fecha hasta la que aplica.
   - No pueden existir dos tarifas del mismo concepto con fechas superpuestas.
6. Si el servicio es **Fijo**, opcionalmente tildá **"Establecer política de baja anticipada"**. Al tildarlo aparecen dos opciones (queda seleccionada "proporcional" por defecto, podés cambiarla):
   - **Cobrar mes completo.**
   - **Cobrar días proporcionales de uso.**

   Esta política actúa en dos momentos:
   - **Al dar de baja** el servicio desde la ficha de un socio: sugiere el monto del cobro por baja (ver "Editar un servicio contratado" en la sección Socios).
   - **Al alta**, si elegiste **mes completo**: un servicio que arranca a mitad de mes se cobra el **mes entero** en su primer ciclo, sin proporcional. Con la política proporcional (o sin política configurada), el primer mes se cobra **proporcional** a los días desde la fecha de inicio.

   Para tarifas **Variables** este campo no aplica y no se muestra.

7. Hacé clic en **Guardar tarifa**.

### Editar una tarifa

Hacé clic en el ícono de edición (lápiz) en la fila de la tarifa. Podés cambiar el precio (sin IVA), el concepto, la alícuota de IVA, las fechas de vigencia o desactivarla cambiando el **Estado** a "Inactivo" (bloqueado si hay socios con el servicio contratado — cancelalo en esos socios primero).

### Ajuste masivo de precios

Si necesitás actualizar varios precios a la vez:

1. Hacé clic en **Ajuste masivo**. Se abre un modal donde elegís:
   - **Categoría** — Todos o una categoría específica (el ajuste aplica solo a esa categoría).
   - **Tipo**: Porcentaje o Monto fijo.
   - **Acción** (si es Porcentaje): Aumentar o Descontar.
   - **Valor** — el porcentaje o monto a aplicar.
   - **Vigencia desde** — fecha a partir de la cual rige el nuevo precio.
2. Hacé clic en **Aplicar** y confirmá.

> **Ajustes programados a futuro.** Si en **Vigencia desde** elegís una fecha **futura**, el precio **no cambia en el momento**: el ajuste queda **programado** y el sistema lo aplica solo el día indicado. Hasta entonces la tarifa sigue cobrándose al precio actual y muestra un cartelito ámbar con el precio y la fecha programada (ej. "$X desde DD/MM"). Si la fecha es **hoy o pasada**, el cambio se aplica al instante. Solo puede haber un ajuste programado por tarifa: si cargás otro, reemplaza al anterior.

### Historial de cambios

Cada tarifa tiene un acordeón **Historial de cambios** donde podés ver los precios anteriores, la variación porcentual, la fecha del cambio, el origen (manual o ajuste masivo) y quién lo realizó.

---

## 14. Mi perfil

Desde **Mi perfil** administrás los datos de tu club y las integraciones. Tiene hasta **seis pestañas**:

| Pestaña                 | Qué hay ahí                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| **Información general** | Datos del club, día de facturación, horarios de atención y fotos                               |
| **Datos impositivos**   | Punto de venta, certificado ARCA, centros emisores, gestión de cobranza y período de anulación |
| **Reglamento**          | Reglamento del club con sus términos y condiciones: carga, actualizaciones y quién lo aceptó   |
| **Equipo**              | Personal del club con acceso al panel o a la app                                               |
| **Plan**                | Plan actual y cambio de plan                                                                   |
| **Payway**              | Credenciales para el débito automático (ver capítulo 14)                                       |

> **La pestaña "Datos impositivos" no está desde el primer día.** Aparece recién cuando el club tiene **los datos básicos completos** (nombre, dirección y email) **y el Punto de Venta ya configurado**. Hasta entonces todo ese contenido se ve **dentro de Información general**, debajo de las fotos del club — así que si este manual te manda a "Mi perfil → Datos Impositivos" y no ves esa pestaña, buscá la sección al final de Información general.

### Pestaña: Información general

Datos básicos del club y configuración de facturación.

**Datos del club:**

- **Nombre del club / guardería** _(requerido)_
- **CUIT** _(requerido)_
- **Tipo**: Club Náutico / Marina Privada / Guardería Náutica / Puerto Deportivo / Otro
- **Dirección, Ciudad, Provincia, Código Postal** _(requeridos)_
- **Teléfono operativo** _(requerido)_
- **Email operativo** _(requerido)_
- **Día de facturación** — configura cuándo corre la facturación automática mensual. Tenés dos opciones:
  - **Día fijo (1 al 28)** — ingresá el número del día del mes en que querés que se genere la facturación.
  - **Primer día hábil del mes** — marcá la casilla "Primer día hábil del mes" para que la facturación corra el primer día hábil de cada mes. Si el 1º es sábado, corre el lunes 3; si es domingo, corre el lunes 2; si es día de semana, corre el 1º. Al marcar esta opción, el campo de día numérico se oculta.

**Horarios de atención:**
Para cada día de la semana podés configurar:

- Horario de apertura y cierre.
- Activar el toggle **Cerrado** si el club no abre ese día.

**Fotos del club:**
Podés subir fotos que se muestran en el perfil público del club.

Hacé clic en **Guardar cambios** al terminar.

**Morosidad de socios:**

Debajo de los datos del club hay un cuadro propio, **Morosidad de socios**, con su botón **Guardar configuración**. Sirve para decidir a partir de cuándo un socio se considera moroso y frenarle la creación de salidas.

1. Tildá **Bloquear las salidas de socios morosos**. Si lo dejás sin tildar, el club no bloquea a nadie (es como arrancan todos los clubes).
2. En **Días de vencida** escribí un número entre 0 y 365. Un socio es moroso cuando tiene una factura vencida hace **más** de esos días. Con **0**, es moroso desde el día siguiente al vencimiento; con **30**, recién cuando la factura lleva más de 30 días vencida.
3. Hacé clic en **Guardar configuración**.

Qué pasa con un socio moroso: cuando intenta informar una salida desde la app, **no se crea la salida ni se le da el QR**. En su lugar le aparece el aviso "Tenés deuda vencida con el club. Acercate a administración para regularizar tu situación.". En cuanto el pago se registra y la factura queda cobrada, puede volver a informar su salida, sin que tengas que hacer nada más. El personal del club puede seguir creando salidas por el socio desde su lado.

También en la portería: cuando el guardia escanea desde la app de Seguridad el QR de un socio moroso (el QR permanente del socio, el de una salida que ya tenía informada, o el de un invitado de ese socio), la pantalla muestra **Socio con deuda vencida** con la indicación de derivarlo a administración, y **no le permite confirmar el ingreso**. Eso alcanza también a las salidas que el socio había informado antes de volverse moroso. Las visitas y los accesos externos (técnicos, proveedores) no se controlan. Para que el guardia vea este aviso tiene que tener la versión actualizada de la app.

Cuenta como deuda lo mismo que marca el punto rojo de la lista de Socios: facturas, notas de débito y comprobantes con fecha de vencimiento que todavía no se cobraron. No cuentan las anuladas, las rechazadas ni los recibos. La deuda se mira solo dentro de este club: si el socio también está en otro club, la deuda de ese otro no lo bloquea acá. Los comprobantes internos (CI-) no guardan fecha de vencimiento, así que por ahora no entran en este cálculo.

> Esta regla es independiente de la etiqueta **Moroso** (deuda de 2 meses o más) que se ve en la lista de Socios: esa no cambia con este ajuste.

**Solicitud de acceso externo (ART):**

Más abajo, el cuadro **Solicitud de acceso externo** sirve para avisar de antemano que el club pide la ART a las personas que ingresan por acceso externo (técnicos, proveedores, visitas).

1. Tildá **Solicitar ART**.
2. Si querés, completá **Condición específica** con lo que exige el club. Por ejemplo: "Debe incluir cláusula de no repetición a nombre de…". Es opcional: si lo dejás vacío, solo se avisa que se va a pedir la ART.
3. Hacé clic en **Guardar configuración**.

Desde ese momento el aviso se ve en dos lugares: cuando el **socio crea el acceso externo** desde la app, arriba del formulario, y en el **QR que recibe la persona externa** (tanto en el link que le comparte el socio como en la pantalla con el código), para que ya sepa que se la van a pedir para ingresar. El aviso aparece solo en los accesos externos; las salidas en barco y sus invitados no lo llevan. Si destildás **Solicitar ART**, el aviso desaparece de inmediato, también en los accesos que ya estaban creados. El club sigue siendo quien controla la ART en la entrada: la app solo la avisa.

**Datos Impositivos:**

Configurá aquí el Punto de Venta para poder emitir facturas electrónicas. Mientras falte completar los datos básicos del club o el Punto de Venta, esta sección se ve **acá mismo, debajo de las fotos**; cuando las dos cosas estén listas pasa a su **pestaña propia "Datos impositivos"** (ver el cuadro al principio del capítulo).

_Paso 1 — Configurar el Punto de Venta:_

1. Completá los datos:
   - **Nº de referencia** _(requerido)_ — el número de Punto de Venta, que debe existir previamente en ARCA (Servicios → Administrador de Relaciones → POS de Facturación Electrónica).
   - **Razón social** _(requerida)_
   - **CUIT** _(requerido)_
   - **Condición frente al IVA** _(requerida)_ — la de tu club.
   - **Condición Ingresos Brutos** _(opcional)_
   - **Fecha de inicio de actividades** _(requerida)_
2. Hacé clic en **Guardar cambios**.

Una vez creado, el **número de Punto de Venta no se puede cambiar** (identifica el POS en ARCA). El resto de los datos (razón social, CUIT, condición IVA, fecha de inicio) son editables: modificalos y hacé clic en **Guardar cambios** cuando necesites actualizarlos. Este primer punto de venta queda registrado como tu **Centro emisor principal**.

> Si el POS ya tiene facturas emitidas, TusFacturas puede bloquear la edición del CUIT y la condición frente al IVA. En ese caso el sistema mostrará el mensaje de error devuelto por TusFacturas.

_Paso 2 — Certificado de enlace con ARCA:_

El certificado permite que el sistema emita facturas directamente a ARCA en nombre de tu club.

1. Hacé clic en **Solicitar certificado ARCA**. TusFacturas va a enviar las instrucciones al mail del administrador de la cuenta de TusFacturas.
2. Instalá el certificado en el portal de ARCA siguiendo las instrucciones recibidas.
3. Volvé al panel y hacé clic en **Confirmar instalación** para habilitar la emisión.

> Hasta que no confirmes la instalación del certificado, el botón "Nuevo comprobante" aparece deshabilitado.

_Centros emisores (varios puntos de venta):_

Si tu club factura desde **más de un punto de venta** de ARCA (por ejemplo, dos sucursales), podés cargarlos todos en la sección **Centros emisores**, debajo del formulario de datos impositivos:

1. Hacé clic en **Agregar centro emisor**.
2. Completá:
   - **Nombre** _(requerido)_ — cómo lo querés ver en los listados (ej. "Sucursal río").
   - **Número de punto de venta** _(requerido)_ — igual que el primero, debe existir previamente en ARCA (Servicios → Administrador de Relaciones → POS de Facturación Electrónica).
3. Hacé clic en **Agregar**. Los datos impositivos (razón social, CUIT, condición IVA) se reusan de los ya cargados — todos los centros emisores del club comparten el mismo CUIT, por lo que también comparten el certificado ARCA.

Sobre cada centro de la lista podés:

- **Renombrarlo** (ícono de lápiz) — el número no se puede cambiar.
- **Hacer principal** — el centro **principal** es el que usa la **facturación mensual automática**, la **facturación por lote** y todo flujo que no elige punto de venta a mano.

Cómo se comporta la emisión con varios centros:

- En **Facturación manual** (y en las NC/ND "sin comprobante de origen") aparece el dropdown **Centro emisor** para elegir por cuál sale, preseleccionado en el principal (con un solo centro queda como única opción).
- Las **NC/ND sobre un comprobante emitido**, el **Reenviar** de rechazadas y la descarga de **PDF** usan siempre el punto de venta del comprobante original.
- En la tabla de Ventas, el punto de venta de cada comprobante se ve en el prefijo del **Número de comprobante legal** (formato PPPPP-NNNNNNNN).

**Dar de baja un centro emisor.** Si dejás de usar un punto de venta, tocá **Dar de baja** en su fila. Deja de aparecer al emitir, pero **los comprobantes que ya emitió quedan intactos** y se pueden seguir consultando, reimprimiendo y reenviando por ese mismo punto de venta — por eso el centro nunca se borra del todo (la trazabilidad ante ARCA lo exige). Queda marcado como **De baja** y podés **Reactivarlo** cuando quieras.

El badge **De baja** muestra al lado la **fecha en que se dio de baja** (y pasando el mouse por encima, la fecha con hora). Los centros que se dieron de baja antes de que existiera este registro aparecen como **"De baja · sin fecha"**: la baja es válida igual, solo que no quedó guardado el día.

Dos casos en los que el sistema no te va a dejar darlo de baja:

- **Es el principal** — es el que usa la facturación mensual automática. Designá otro como principal y recién entonces dalo de baja.
- **Es el único activo** — el club quedaría sin poder facturar.

> Si intentás agregar un centro emisor con un número que ya usaste y diste de baja, el sistema te avisa para que lo **reactives** en vez de crearlo de nuevo.

_Gestión de cobranza (comprobantes internos):_

Debajo del formulario de datos impositivos está la sección **Gestión de cobranza (comprobantes internos)**: los **medios de pago que el club admite para cobrar comprobantes internos** (Efectivo, Tarjeta de crédito, Tarjeta de débito, Débito automático, Transferencia, Cheque, Mercado Pago). Como los comprobantes internos no son comprobantes legales, lo ideal es admitir **solo Efectivo** — que es como viene configurado de entrada.

Esta configuración gobierna toda la pata de internos de la app:

- **Sin ningún medio tildado**, los comprobantes internos quedan **deshabilitados**: no se puede marcar el tilde "Comprobante interno" en Datos Impositivos del socio, ni cargar servicios con facturación Interno, ni emitir comprobantes internos desde Ventas, y la opción "Comprobantes internos" desaparece de Nueva cobranza.
- En **Cobranzas**, al cobrar comprobantes internos el desplegable **Forma de cobro** muestra **solo los medios habilitados acá** (para los comprobantes ARCA se sigue mostrando la lista completa).
- Tildar **Débito automático** habilita además que los servicios **Interno** de socios adheridos entren al cobro automático por Payway (ver capítulo 14) — sin este tilde, el débito automático cobra únicamente servicios fiscales.

Elegí los medios y hacé clic en **Guardar configuración**.

_Período de anulación de recibo:_

Debajo de la Gestión de cobranza está la sección **Período de anulación de recibo**: hasta cuándo se puede anular un recibo de cobranza. Sirve para que no se anulen recibos de períodos ya cerrados.

Elegí una de las cinco opciones y hacé clic en **Guardar configuración**:

| Opción                | Qué recibos se pueden anular                                                        |
| --------------------- | ----------------------------------------------------------------------------------- |
| **Mismo día**         | Solo los emitidos hoy. Al terminar el día, ya no se pueden anular.                  |
| **Misma semana**      | Solo los de la semana en curso (de lunes a domingo).                                |
| **Mismo mes**         | Solo los del mes en curso. Al cambiar de mes, los del mes anterior quedan cerrados. |
| **Mes anterior**      | Los del mes en curso y los del anterior. En agosto se puede anular julio, no junio. |
| **Sin restricciones** | Cualquier recibo, sin importar la fecha. Es como viene configurado de entrada.      |

Los recibos que quedan fuera del período **siguen visibles en Cobranzas y se pueden consultar e imprimir** — lo único que no se puede es anularlos. En la tabla, el botón de anular aparece deshabilitado y al pasar el mouse te dice por qué.

> El límite se calcula con la **fecha del recibo** y el calendario argentino. Cambiar la configuración no afecta anulaciones ya hechas.

_Período de carga de movimientos de Tesorería:_

Debajo está la sección **Período de carga de movimientos de Tesorería**: hasta qué fecha hacia atrás se puede cargar un movimiento manual en Tesorería (ver sección 12). Sirve para que no se toquen cajas ya cerradas. Hacia adelante no hay opción: **nunca se puede cargar con fecha posterior a hoy**.

| Opción                | Qué fechas admite el movimiento                                               |
| --------------------- | ----------------------------------------------------------------------------- |
| **Solo hoy**          | Únicamente la fecha del día.                                                  |
| **Misma semana**      | Desde el lunes de la semana en curso.                                         |
| **Mismo mes**         | Desde el 1° del mes en curso.                                                 |
| **Mes anterior**      | Desde el 1° del mes anterior. En agosto se puede cargar julio, pero no junio. |
| **Sin restricciones** | Cualquier fecha pasada. Es como viene configurado de entrada.                 |

Elegí una opción y hacé clic en **Guardar configuración**. Los movimientos ya cargados no cambian.

_Período de anulación y modificación de movimientos de Tesorería:_

Debajo está la sección **Período de anulación y modificación de movimientos de Tesorería**: hasta cuándo se puede anular o modificar un movimiento manual ya cargado en el Registro de Movimientos, contado desde la fecha del movimiento. Son las mismas cinco opciones del período de anulación de recibos (Mismo día, Misma semana, Mismo mes, Mes anterior, Sin restricciones) y viene en Sin restricciones de entrada. Los movimientos que queden fuera siguen visibles; solo se deshabilitan sus botones Editar y Anular.

### Pestaña: Reglamento

Acá cargás el **reglamento del club con todos los términos y condiciones de contratación**. Los socios lo leen y lo aceptan desde la app.

**Cargar el reglamento por primera vez**

1. Completá el **Título** (por ejemplo: "Reglamento de uso y contratación 2026").
2. Elegí el **archivo PDF** (hasta 8 MB). Tiene que ser un PDF de verdad: otros formatos, o un archivo que solo cambió de extensión, se rechazan.
3. Hacé clic en **Publicar reglamento**.

Desde ese momento los socios activos ven en la app un aviso en el inicio ("El club cargó su reglamento") y una insignia en la opción **Reglamento del club** del menú. Entran, lo leen y tildan **Leí y acepto el reglamento del club**.

**Subir una actualización**

Cuando el reglamento cambia, no hace falta borrar nada: usá **Subir una actualización**, con el nuevo título y el nuevo PDF, y si querés completá **Qué cambió** para que el socio vea qué se modificó. Al publicar:

- Se crea una **versión nueva** (la 2, la 3, y así). Las versiones anteriores **quedan guardadas** en el **Historial de versiones**, con su PDF y con la cantidad de aceptaciones que tuvo cada una.
- **Todos los socios tienen que volver a aceptar** la versión nueva. En la app vuelven a ver el aviso, ahora con "El club actualizó su reglamento" y lo que escribiste en "Qué cambió".

**Quién aceptó**

El cuadro **Aceptaciones de la versión vigente** lista a los socios activos del club y marca quién ya aceptó (con la fecha) y quién está **Pendiente**. Podés buscar por nombre o email y filtrar por **Pendientes** o **Aceptaron**. Arriba, el resumen te dice cuántos socios aceptaron del total.

**Cosas para tener en cuenta**

- Una aceptación **no se puede borrar ni modificar**: queda como constancia de que el socio aceptó esa versión en esa fecha.
- Solo los **socios activos** del club ven y aceptan el reglamento. Si un socio está en más de un club, ve el de cada club por separado.
- El aviso en la app no bloquea el uso de los servicios del club: es un recordatorio hasta que el socio acepta.
- Para ver el reglamento y el aviso, el socio tiene que tener la versión actualizada de la app.

### Pestaña: Equipo

Gestioná el personal del club que tiene acceso al panel web o a la app mobile.

**Agregar un miembro del equipo:**

1. Hacé clic en **Agregar miembro**.
2. Completá los datos:
   - **Nombre y Apellido** _(requeridos)_
   - **Email** _(requerido)_ — será el usuario de acceso.
   - **Rol** _(requerido)_:
     - **Admin** — acceso total al panel web.
     - **Administrativo** — mismos permisos que Admin.
     - **Operario** — ve y resuelve las tareas de embarcaciones guardadas en **Nave** (guarda en seco).
     - **Marinero** — igual que Operario, pero para embarcaciones en **Marina** (amarras en agua): ve y resuelve las tareas de sus áreas de marina.
     - **Portería / Seguridad** — opera exclusivamente desde la app mobile (ingreso y egreso de embarcaciones).
     - **Operador de tienda** — entra al panel web y ve **solo la Tienda** (Datos, Productos y Pedidos). No ve socios, cobranzas ni ninguna otra sección. Sirve para que quien atiende la tienda del club pueda cargar productos y atender pedidos sin acceso al resto.
   - **DNI**, **Teléfono**, **Sede** _(opcionales)_
3. Hacé clic en **Guardar**. El nuevo miembro recibe un email de invitación para activar su cuenta.

**Editar o eliminar un miembro:**
Usá los íconos de edición y eliminación en la tarjeta del miembro.

**Dar de baja a un Operador de tienda:** eliminá al miembro desde su tarjeta (ver la advertencia de abajo), o cambiale el rol por otro con **Editar**. Un operador de tienda no puede crear ni modificar a otros miembros: eso es solo de los administradores.

> ⚠️ **Eliminar un miembro del equipo borra su cuenta de TODA la plataforma**, no solo de tu club. Si el usuario pertenece a otros clubes, también pierde el acceso ahí. Es una acción **destructiva e irreversible**; el sistema te pide confirmación antes de ejecutarla. (No se puede eliminar a un Super Admin desde acá.)

### Pestaña: Plan

Muestra tu plan actual y te permite cambiarlo.

Los tres planes disponibles son **Esencial**, **Premium** y **Élite**. Cada uno incluye un conjunto diferente de funcionalidades.

**Cambiar de plan:**

1. Hacé clic en **Cambiar a [nombre del plan]** bajo el plan deseado.
2. Confirmá el cambio en el modal. El sistema te indica la fecha exacta en que se aplicará.
3. El cambio **no es inmediato**: se programa para el **primer día del mes siguiente**. Hasta esa fecha seguís con tu plan actual.

Si confirmaste un cambio y querés cancelarlo antes de que se aplique, aparece un aviso ámbar en la parte superior de la pestaña con el detalle del cambio pendiente y un botón **Cancelar cambio**.

---

## 15. Débito automático (Payway)

El débito automático permite cobrar los servicios contratados directamente desde la tarjeta de crédito del socio, sin necesidad de que el socio realice ninguna acción. El cobro se genera automáticamente el día de facturación de tu club.

### ¿Cómo funciona?

1. El admin configura las credenciales de Payway de tu club (una sola vez).
2. El admin registra la tarjeta de cada socio que quiera adherirse.
3. El admin marca el tilde **Cobro Automático Payway** en la pestaña **Datos Impositivos** del socio (con tarjeta ya cargada). Desde ahí, los servicios que se le carguen vienen incluidos en el débito por defecto, y cada Servicio Contratado se puede incluir o excluir individualmente.
4. Cada mes, el sistema emite el comprobante y cobra automáticamente los servicios incluidos.
5. Si un cobro falla, el admin puede reintentarlo desde Cobranzas → Débito automático.

> **Qué entra al débito y qué no.** Se cobran los cargos de los **Servicios Contratados con el tilde de débito** de socios **adheridos**. Los cargos que no salen de un servicio contratado (una nota de débito, un cobro por baja anticipada suelto) quedan afuera y se cobran a mano desde **Cobranzas**. Los servicios **Interno** solo entran si el club tildó **Débito automático** en su Gestión de cobranza — y aún así se cobran en un **pago separado** de los fiscales: los dos circuitos nunca se mezclan en un mismo cobro.

_El detalle completo, para cuando hay que explicar por qué a alguien no se le cobró:_

El débito **no cobra "el saldo" del socio**: va cargo por cargo, y solo entran los que cumplen **todo** esto.

Para que el socio entre:

- El club tiene las **credenciales de Payway** cargadas.
- El socio está **adherido** (tilde **Cobro Automático Payway**). Tener la tarjeta guardada no alcanza: la adhesión es explícita.
- La **membresía está activa**. Un socio dado de baja del club no se debita, aunque le queden el tilde y la tarjeta.

Y de sus cargos, entran los que:

- Salen de un **Servicio Contratado con el tilde de débito**. Sin ese tilde, ese contrato no se debita nunca.
- **No están ya cubiertos** por cobros anteriores.
- **No están bloqueados por una factura rechazada por ARCA.** Misma regla que Cobranzas: sin comprobante válido no se cobra. Hay que reenviar la factura primero.

Al importe se le descuenta lo que ya está acreditado: **notas de crédito**, **pagos parciales** y el **saldo a favor** que sobre.

> Si el débito "no cobró nada" y parece un error, lo primero a revisar es el **día de facturación del club** (el cobro corre ese día, no todos los días) y si los contratos tienen realmente el **tilde de débito** puesto. Son las dos causas más frecuentes.

### Paso 1 — Configurar Payway en tu club

> Necesitás tener una cuenta en **Payway (Decidir)** y tus claves pública y privada. Si no las tenés, contactá a Payway para darlas de alta.

> **Requisito previo:** el débito automático requiere que Payway habilite la funcionalidad "Store Credential / MIT" en tu cuenta. Solicitalo a tu ejecutivo de cuentas o al soporte de Payway antes de empezar. Sin esta habilitación el sistema no puede generar los tokens para cobrar mensualmente.

1. Andá a **Mi perfil** en el menú lateral.
2. Hacé clic en la pestaña **Payway**.
3. Ingresá tu **Public Key** y tu **Private Key**.
4. Hacé clic en **Conectar Payway** (si ya estaba configurado, el botón dice **Actualizar claves**).

Una vez configurado, el tab muestra el mensaje **"Payway está conectado."**.

Para desconectar Payway, usá el botón **Desconectar** en esa misma pantalla. Esto no elimina las tarjetas de los socios, pero los cobros automáticos dejarán de procesarse.

### Paso 2 — Registrar la tarjeta de un socio

1. Andá a **Socios** y abrí el perfil del socio.
2. Hacé clic en la pestaña **Débito automático**.
3. Completá los datos de la tarjeta:
   - Número de tarjeta
   - Mes y año de vencimiento
   - Código de seguridad (CVV)
   - Nombre del titular (tal como figura en la tarjeta)
4. Hacé clic en **Registrar tarjeta**.

Una vez registrada, el tab muestra la tarjeta activa con los últimos 4 dígitos y la marca.

**Para reemplazar una tarjeta:** hacé clic en **Reemplazar** y completá los nuevos datos. El proceso es el mismo que el alta.

**Para dar de baja el débito automático:** destildá **Cobro Automático Payway** en la pestaña **Datos Impositivos** del socio (queda registrada la fecha de baja). También podés hacer clic en **Eliminar tarjeta** al pie de la pestaña Débito automático — sin tarjeta activa no se procesa ningún cobro. En los dos casos los movimientos pendientes siguen en la cuenta del socio.

### Paso 3 — Adherir al socio y sus servicios

Con la tarjeta cargada, marcá el tilde **Cobro Automático Payway** en la pestaña **Datos Impositivos** del socio. A partir de ahí:

- Todo **servicio nuevo** que se le cargue viene con el tilde **"Incluir este servicio en el débito automático"** marcado por defecto (se puede destildar en la carga).
- Los servicios ya contratados **no** se adhieren solos: prendeles el tilde uno por uno desde **Editar** en Servicios Contratados (la columna **Débito autom.** muestra Sí/No para cada uno).

### Paso 4 — Cobros mensuales automáticos

No hace falta hacer nada más. El día de facturación configurado en tu club, el sistema:

1. Emite el comprobante automáticamente a cada socio con servicios pendientes de facturar, lo que genera los cargos del mes.
2. Cobra por débito automático los cargos de los **servicios con el tilde de débito** de cada socio **adherido** con tarjeta activa. Fiscales e internos van en cobros separados (los internos solo si el club los habilitó, ver arriba).

Cuando el cobro se aprueba, se registra un pago **Pago — Débito automático** en la cuenta corriente del socio, los cargos cobrados quedan **Cobrados** y los comprobantes cubiertos enteros pasan a **Cobrada**.

**El socio recibe su recibo.** Cada cobro aprobado genera un **recibo de cobranza** con la misma numeración que los cobros hechos a mano (**RC-** para el circuito ARCA, **RI-** para el interno), y se le **envía por email al socio** automáticamente. El recibo también le queda visible **en la app mobile**, junto con sus facturas y comprobantes, y en el panel aparece en la tabla de **Cobranzas** como cualquier otro.

> Si el envío del mail falla (por ejemplo, el socio no tiene email cargado), **el cobro no se cae**: el recibo queda generado igual y se puede ver e imprimir desde Cobranzas.

> **No se cobra de más.** Si el socio tenía **saldo a favor** o pagos parciales previos, ese crédito se descuenta del débito del mes. Y si un cargo ya quedó cubierto por un pago anterior, no se vuelve a cobrar.

### Ver el historial de cobros

1. Andá a **Cobranzas** en el menú lateral.
2. Hacé clic en la pestaña **Débito automático**.

Vas a ver:

- **Total cobrado** en el período.
- **Cantidad de cobros aprobados y rechazados.**
- **Tabla con cada cobro**: socio, fecha, monto, estado y detalle del error si lo hubo.

#### Estados posibles

| Estado    | Significado                                                                        |
| --------- | ---------------------------------------------------------------------------------- |
| Aprobado  | El cobro fue procesado correctamente.                                              |
| Rechazado | Payway rechazó el cobro (fondos insuficientes, tarjeta vencida, etc.).             |
| Error     | No se pudo conectar con Payway o hubo un error técnico.                            |
| Pendiente | El cobro está en proceso (transitorio, no debería verse por más de unos segundos). |

### Reintentar un cobro fallido

Si un cobro aparece como **Rechazado** o **Error**:

1. En la tabla de **Débito automático**, buscá el cobro fallido.
2. Hacé clic en **Reintentar**.
3. El sistema vuelve a correr el **débito automático del socio hoy**, con las mismas reglas del cobro mensual: cargos pendientes de sus servicios con el tilde de débito, con el crédito previo descontado. Requiere que el socio siga adherido y con tarjeta activa.
4. Si sale aprobado, se registra el pago y el saldo del socio baja automáticamente.

> Si el cobro vuelve a fallar, probablemente la tarjeta tiene un problema. Comunicarte con el socio para actualizar los datos.

**Ver todos los rechazados juntos.** Si hay cobros rechazados, arriba de la tabla aparece un botón rojo **Rechazados** con la cantidad. Abre un panel con todos, **agrupados por causa**, y en cada grupo te dice **qué conviene hacer** y si **reintentar tiene sentido**:

- Reintentar puede funcionar en **Sin fondos suficientes**, **Supera el límite de la tarjeta** y los rechazos **sin detalle**.
- Reintentar **va a volver a fallar** en **Tarjeta vencida**, **Tarjeta inválida**, **Código de seguridad inválido**, **Tarjeta bloqueada, retenida o denunciada**, **Operación no permitida para esa tarjeta** y cuando **el banco emisor rechazó el pago**: hay que pedirle al socio una tarjeta nueva y reemplazarla en su ficha.
- **Problema de credenciales con Payway** no es del socio: es la configuración del club (**Mi perfil → Payway**).

Tildá los socios que querés reintentar y confirmá. El reintento se agrupa **por socio**: vuelve a correr el débito completo de ese socio, no un cobro puntual, así que si tenía varios cargos fallidos se resuelven todos juntos.

> Los cobros arrancan **sin tildar**: reintentar es un cargo real a una tarjeta, así que elegís explícitamente a quiénes.

### Preguntas frecuentes sobre débito automático

**¿El socio recibe alguna notificación del cobro?**
Sí. Cada cobro aprobado le manda el **recibo por email**, y le queda visible en la app mobile junto con sus otros comprobantes. Aparte, Payway notifica el consumo al banco del socio por su cuenta.

**¿Qué pasa si el socio tiene deuda de meses anteriores?**
Se cobra todo lo pendiente de sus **servicios con el tilde de débito**, no solo el mes corriente — siempre descontando lo que ya haya pagado. La deuda que no salió de esos servicios (por ejemplo una nota de débito) no entra: se cobra desde Cobranzas.

**¿Se puede configurar un tope de monto?**
No. Se cobra el pendiente completo de los servicios incluidos, sin tope.

**¿Qué pasa si el socio no tiene movimientos pendientes ese mes?**
No se genera ningún cobro. El débito automático solo se dispara si el socio tiene cargos pendientes de servicios incluidos — no importa si tiene o no espacio asignado.

---

## 16. Personal (legajo del personal)

En **Personal** (la pantalla se titula **Legajo Personal**) llevás el legajo de cada persona que trabaja en el club, sus horarios y las novedades del mes para liquidar sueldos. Es información sensible (CUIL, CBU, salud, grupo familiar): **solo la ven y la editan los administradores** (Administrador, Administrativo y Contable).

> El legajo es **una ficha propia**, no una cuenta de usuario. Hay personal que no usa el sistema, y el legajo se conserva aunque cambie o se elimine su cuenta. Si la persona sí tiene usuario, podés **vincularlo** (ver más abajo).

### Dar de alta un legajo

1. Entrá a **Personal** y hacé clic en **Nuevo legajo**.
2. Completá lo mínimo: nombres, apellidos, tipo y número de documento, fecha de ingreso y, si querés, el puesto. El DNI se controla (6 a 9 números) y no puede repetirse dentro del club.
3. Si la persona ya usa el sistema, elegí su usuario en **Vincular con su usuario**. Podés copiar su email y teléfono al legajo.
4. **Crear legajo**. El sistema le asigna un **número de legajo** correlativo y te lleva a su ficha.

El resto de los datos se completa después por solapas. Mientras falten datos, el legajo muestra **“Legajo incompleto: faltan N datos”** con un acceso directo a la solapa de cada uno. No impide guardar nada.

### La lista de legajos

Muestra número, nombre, documento, puesto, ingreso, estado y si el legajo está completo. Podés buscar por nombre, documento, puesto o número, y filtrar por estado (Activo, Licencia, Suspendido, Baja).

Con el botón **Exportar** (arriba a la derecha de la lista) descargás en **Excel**, **PDF** o **CSV** los legajos que estás viendo: respeta el **estado** elegido y la búsqueda. Por ejemplo, con el filtro en "Baja" se descarga solo el personal dado de baja; con "Todos los estados", todos. El archivo lleva número, apellido y nombre, documento, puesto, área, ingreso, estado y si el legajo está completo.

### Solapas de la ficha

- **Datos personales** — **todos los campos son obligatorios**: nombres, documento, **CUIL/CUIT** (se valida el dígito verificador), nacimiento, género, domicilio (con localidad y **provincia**, que se elige de la lista de las 24 jurisdicciones del país), teléfono y email (la copia del documento se adjunta en Documentación). Abajo, el **usuario del sistema** vinculado (opcional).
- **Laboral y horario** — **son obligatorios** la fecha de ingreso, la fecha de alta en ARCA (la constancia se adjunta, pero no es obligatoria), el tipo de contratación, el puesto, las tareas, el área y **a quién reporta** (una o varias personas; solo se exime al primer legajo del club, que no tiene a quién reportar). También se cargan sedes, ubicaciones, bienes de uso asignados, convenio y categoría, y **estado**. Si el estado es **Baja** se pide la fecha de egreso. **Un legajo dado de baja no admite cargar horas, licencias ni vacaciones** (ni el horario laboral): las solapas Licencias y vacaciones, Horas y novedades y el horario quedan deshabilitados con un aviso. Si la persona vuelve a trabajar, se cambia el estado en esta misma solapa y se habilitan de nuevo. Más abajo, el **horario laboral**: tildás los días que trabaja, cargás el horario de cada uno y el tipo de hora (normales, extras al 50% o al 100%, adicionales, nocturnas, feriado trabajado). Un día puede tener más de un tramo, y un tramo que termina antes de lo que empezó cruza la medianoche (22:00 a 06:00 son 8 horas). **Copiar el lunes a martes–viernes** agiliza la carga.
- **Seguridad social y financiero** — obra social, ART, apto médico (con su archivo y vencimiento), fecha del último examen, banco, tipo de cuenta y **CBU/CVU** (22 dígitos, se validan los dígitos verificadores) con su constancia.
- **Educación y familia** — nivel educativo, estado civil y el **grupo familiar a cargo** (parentesco, documento, nacimiento, si cobra asignación familiar o extensión de obra social).
- **Documentación** — copia del documento, alta ARCA, apto médico y constancia de CBU, más la documentación operativa (licencia de conducir, autoelevadores) y náutica (habilitación de Marina Mercante, brevet, libreta de embarco). En la operativa y la náutica tildás **Posee** solo si la persona la necesita para su puesto; cada documento admite **vencimiento** y archivo.
- **Licencias y vacaciones** — por año, los días que le corresponden, los períodos tomados (con fecha desde y hasta) y cuántos **restan**. Debajo, el historial de **licencias**: tipo, fecha de alta, fecha de incorporación (el primer día de vuelta), quién la aprobó y el certificado. Una licencia sin fecha de incorporación figura **En curso**.
- **Horas y novedades** — cargás las horas reales de cada día (desde, hasta y tipo de hora) y novedades como enfermedad, licencia, vacaciones, ausencia o feriado. Las horas se calculan solas. **No se puede cargar nada anterior a la fecha de ingreso ni posterior a la de egreso.** Navegás de mes en mes.
- **Historial** — quién cambió qué y cuándo (el CBU figura enmascarado).

### Archivos adjuntos

Se aceptan **PDF, JPG, PNG y WebP de hasta 8 MB**. El sistema verifica el contenido real del archivo, no solo la extensión. Se guardan en un espacio privado y el enlace **Ver** es temporal.

### Listas desplegables

Las listas (puestos, áreas, sedes, convenios, obras sociales, bancos, tipos de licencia, etc.) traen opciones sugeridas. Si falta una, elegí **＋ Agregar … nuevo** al final de la lista: queda disponible para todo el club. La sede sugiere el nombre del club y las ubicaciones, las áreas de **Espacios**.

### Vincular un usuario

En **Datos personales → Usuario del sistema** podés vincular o desvincular el usuario. Solo lo reconoce: **no cambia su acceso ni su rol** (eso sigue en Mi perfil → Equipo). Si das de baja un legajo vinculado a un usuario activo, el sistema te avisa que desactives su acceso en **Mi perfil → Equipo**: no lo hace solo.

### Planilla de Horarios Semanal

La vista **Planilla de Horarios Semanal** reemplaza a la planilla de turnos en Excel: por empleado y por día muestra las horas cargadas; donde no hay, el **horario previsto**; y marca las **vacaciones** y **licencias**. Cambiás de semana con las flechas y podés **exportar** a Excel, PDF o CSV.

### Novedades del mes (para liquidación)

La vista **Novedades del mes** (**Resumen de Horario Laboral de Empleados**) resume por empleado los días trabajados, las horas por tipo de hora y los días de enfermedad, licencia, vacaciones, ausencia y feriado. Es lo que necesita el área de liquidación: lo **exportás** (Excel, PDF o CSV); el sistema no lo envía solo. Un mismo día no se cuenta dos veces. Las horas salen de lo cargado día por día en **Horas y novedades**; los días del mes que **no tienen nada cargado** (y no son de vacaciones ni de licencia) se completan con el **horario laboral** del legajo (solapa **Laboral y horario**), dentro de su período de ingreso y egreso. Así, con tener cargado el horario ya figuran los días y las horas del mes; si el empleado trabajó distinto, lo cargado en Horas y novedades prevalece sobre el horario.

### Preguntas frecuentes sobre el legajo

**¿Puedo borrar un legajo?**
No. Se conserva por obligación de guardar la documentación laboral. Cuando la persona deja de trabajar, cambiá el estado a **Baja** y cargá la fecha de egreso.

**¿Los socios o el personal de campo ven estos datos?**
No. Solo los administradores del club. Los operarios, marineros y el personal de portería no tienen acceso a **Personal**.

---

## 17. Proveedores

En **Proveedores** llevás el **Maestro de Proveedores** del club: sus datos fiscales, de ubicación, contables y bancarios, y la documentación que deben presentar para trabajar en el recinto. Es información sensible (CUIT, CBU, retenciones): **solo la ven y la editan los administradores** (Administrador, Administrativo y Contable).

> Para no desalentar a los clubes chicos, **para dar de alta** un proveedor alcanza con la razón social (el CUIT es opcional en ese momento). Lo demás se completa por solapas cuando lo necesites.

### Dar de alta un proveedor

1. Entrá a **Proveedores** y hacé clic en **Nuevo proveedor**.
2. Escribí la **razón social** y, si ya lo tenés, el **CUIT**. En el alta el CUIT no se controla: se controla en la solapa **Información fiscal**, que es donde también se marca si es un proveedor del exterior.
3. **Crear proveedor**. El sistema le asigna un **código** correlativo (P-0001, P-0002…) y te lleva a su ficha.

No puede haber dos proveedores con el mismo CUIT ni con el mismo código dentro del club.

### La lista de proveedores

Muestra código, razón social (y nombre comercial), CUIT, área, teléfono, estado y la situación de su documentación (requisitos pendientes o vencidos). Podés buscar por código, razón social, nombre comercial o CUIT, filtrar por estado y por área, y **exportar** lo que estás viendo con el botón **Exportar** (arriba a la derecha): el **Excel** y el **CSV** llevan **todos los datos** de cada proveedor (fiscales, domicilios, certificado de retenciones, datos contables, cuentas bancarias, contacto y notas) y el **PDF**, solo las columnas principales para que se pueda leer.

### Solapas de la ficha

- **Identificación y fiscal** — código (editable), estado (Activo / Inactivo), razón social, nombre comercial, tipo de sujeto (Persona física, SRL, SA, SAS) y **área o sector** (para buscarlo y filtrarlo). **Todos los datos de identificación son obligatorios.** En **Información fiscal**: el tilde **Es un proveedor del exterior** (si lo marcás, el CUIT no se controla y pasa a ser una identificación fiscal opcional; si no, el CUIT es obligatorio y se controla el dígito verificador, con o sin guiones), el CUIT, la condición frente al IVA, Ingresos Brutos (condición y **número de Ingresos Brutos**) y actividad principal (podés elegir más de una) —los mismos datos impositivos que se cargan para un socio—, el adjunto del **legajo impositivo**. Más abajo hay dos secciones separadas: **Pasible de Retenciones**, donde marcás los impuestos sobre los que corresponde efectuar retenciones (IVA, Ganancias, Ingresos Brutos, SUSS), y **Certificado de exclusión de retenciones**: si el proveedor lo tiene, se piden el **Tipo de Impuesto** al que corresponde el certificado (IVA, Ganancias, Ingresos Brutos o SUSS), la fecha desde, la fecha hasta y el **% de exclusión** (de 0 a 100), y se puede adjuntar el certificado.
- **Ubicación y contacto** — dirección fiscal y dirección comercial (calle, número e interior), código postal, ciudad, país y provincia (lista de provincias argentinas; para otros países se escribe). **Todos los campos son obligatorios**, incluido el interior de cada dirección (si no tiene, escribí "-"): hasta completarlos no se puede guardar. Con **Copiar la dirección fiscal** se repite la fiscal en la comercial. En **Contacto y operación**: contacto principal, teléfono / celular, **correo electrónico de facturación** (para enviarle órdenes de compra y comprobantes de pago) y notas.
- **Contable y financiero** — cuenta contable asociada (una o varias), moneda predeterminada, condiciones de pago (Contado, 30 días, 60 días…) y forma de pago preferida. En **Datos bancarios** podés cargar **varias cuentas** para el mismo proveedor: banco, tipo de cuenta, **CBU** (22 dígitos; se validan los dígitos verificadores), alias, número de cuenta y titular.
- **Documentación requerida** — los requisitos que el proveedor debe presentar para ingresar o trabajar en el recinto (constancia de ARCA, ART, seguro de responsabilidad civil, etc.). Enumerás los que necesites: cada uno puede ser **obligatorio u opcional**, llevar **vencimiento** y archivo adjunto. Al adjuntar el archivo el requisito pasa a **presentado**. Al agregar un requisito nuevo el archivo es opcional: si elegiste uno y te arrepentís, usá **Quitar archivo** antes de agregarlo. La lista de proveedores avisa cuántos requisitos obligatorios faltan o están vencidos.

### Listas desplegables

El área, la actividad, la cuenta contable, la condición y forma de pago y los requisitos traen opciones sugeridas. Si falta una, elegí **＋ Agregar otra opción…** al final de la lista: queda disponible para todo el club.

### Archivos adjuntos

Se aceptan **PDF, JPG, PNG y WebP de hasta 8 MB**. El sistema verifica el contenido real del archivo, no solo la extensión. Se guardan en un espacio privado y el enlace **Ver** es temporal.

### Eliminar o inactivar un proveedor

Un proveedor cargado por error se puede **eliminar** desde la solapa Identificación y fiscal. Si ya tiene reparaciones o mantenimientos registrados en **Bienes de uso**, no se puede borrar (se perdería el historial): pasalo a **Inactivo**. Los proveedores inactivos dejan de ofrecerse al registrar una nueva reparación.

---

## 18. Bienes de uso

En **Bienes de uso** (**Equipos y Bienes Registrales**) registrás los equipos del club (camionetas, autoelevadores, grúas, máquinas, lanchas de servicio…): sus datos técnicos, dónde y cuándo se usan, quién puede usarlos, su mantenimiento y reparaciones, y sus datos contables (valor, fechas, vida útil, método y proveedor). **Solo lo ven y lo editan los administradores.**

### Dar de alta un bien

1. Entrá a **Bienes de uso** y hacé clic en **Nuevo bien**.
2. Completá el **nombre o descripción**, la **fecha de incorporación** y, si querés, el tipo de bien y la forma de adquisición.
3. **Crear bien**. El **Nº de ID** lo asigna el sistema (número correlativo por club) y te lleva a su ficha.

### La pantalla de consulta

La lista muestra, para cada bien: ID, fecha de incorporación, estado, vida útil, fecha y motivo de baja, forma de adquisición, tipo, rubro, subrubro, Nº de guardería, nombre, marca, serie, año de fabricación, patente, ubicación actual, lugar de utilización, horario, empleados autorizados y seguro (con aviso si la póliza está vencida). Podés buscar por ID, nombre, marca, serie, patente o ubicación, filtrar por estado, tipo y rubro, y **exportar** a Excel, PDF o CSV.

### Solapa Datos generales

- **Identificación** — fecha de incorporación, **estado** (Activo, Inactivo, En reparación, Otro), forma de adquisición (Propia, Alquilado, Leasing, Donación, Otro), **vida útil**, tipo de bien, rubro, subrubro, Nº de guardería, nombre, marca, número de serie, año de fabricación y patente. **Son obligatorios** el tipo de bien, el rubro, el subrubro, la forma de adquisición, la vida útil y la marca (y, además, la fecha de incorporación, el estado y el nombre).
- **Ubicación y utilización** — ubicación actual y lugar de utilización (más de una opción; las áreas de **Espacios** figuran como ubicaciones) y los **empleados autorizados** a utilizarlo (personal con legajo en **Personal**). **Todos los campos son obligatorios**: al menos una ubicación, un lugar de utilización y un empleado autorizado (si el club todavía no cargó personal, primero hay que cargarlo en **Personal**).
- **Seguro** — aseguradora, número de póliza, vencimiento, detalle de la cobertura y el **comprobante** adjunto.
- **Horario de utilización** — los días y franjas en que se usa, con la posibilidad de agregar más de un tramo por día. Si el bien no tiene horario fijo, tildá **No aplica**.
- **Baja del bien** — ver más abajo.

### Solapa Datos contables

Datos para la contabilidad del bien:

- **Valor de origen** y **moneda**.
- **Fecha Inicio Marcha** — cuándo el bien empezó a funcionar.
- **Fecha Inicio Amortización** — desde cuándo se amortiza.
- **Vida útil** (lista; es obligatoria y es el mismo dato que figura en Datos generales: se puede cambiar desde cualquiera de las dos solapas).
- **Método** (lista: Lineal, Saldo decreciente, Unidades producidas; es obligatorio).
- **Proveedor** — a quién se le compró el bien. Se elige de la lista de **Proveedores** del club (ver capítulo 17); si no se compró a un proveedor cargado, queda en "Sin proveedor".

El sistema no calcula cuotas ni cronogramas de amortización: esta solapa guarda los datos para que la contabilidad los tenga a mano.

### Solapa Mantenimiento y reparaciones

- **Avisos y responsables** — los **correos electrónicos** a los que llegan los avisos de los planes de mantenimiento preventivo (hasta 10) y los **responsables de mantenimiento** (personal con legajo).
- **Plan de mantenimiento preventivo** — una lista de revisiones periódicas: qué se revisa, cada cuántos **días, meses u horas de uso**, la fecha del último mantenimiento y la **fecha del próximo**. Si dejás vacía la próxima fecha pero cargaste la última, se calcula sola (días y meses). Cada plan muestra si está **próximo** (7 días o menos) o **vencido**.
- **Avisos por mail** — todos los días el sistema revisa los planes activos: manda un mail a los correos de mantenimiento **cuando faltan 7 días o menos** y otro **el día del mantenimiento**. No repite el mismo aviso. Si cambiás la fecha del plan, avisa de nuevo para la fecha nueva. Los bienes dados de baja no avisan.
- **Registro de intervenciones** — las reparaciones y mantenimientos hechos: fecha, tipo, descripción, **repuestos usados**, quién la hizo (un proveedor cargado en **Proveedores**), costo y comprobante. Si indicás **Cumple el plan preventivo**, el plan pasa a figurar con esa fecha como último mantenimiento y se **agenda el siguiente** automáticamente.
- **Historial de fallas** — averías reportadas, acción correctiva y fecha de resolución (sin fecha = sigue abierta).
- **Insumos y cambios periódicos** — aceites, filtros, neumáticos y demás insumos, con la fecha del último cambio y cada cuánto se cambian; muestra cuándo toca el próximo.
- **Registro de inspecciones** — checklists diarios de los operadores, pruebas de seguridad y de emisiones, con su resultado (sin observaciones, con observaciones, no apto) y comprobante.

### Dar de baja un bien

En **Datos generales → Baja del bien** elegí la **fecha de baja** (no puede ser anterior a la incorporación ni futura), el **motivo** (de una lista: venta, fin de vida útil, siniestro, robo…) y un detalle opcional. El bien queda **Inactivo**, se conserva con todo su historial. Con **Reactivar bien** se borra la baja y vuelve a Activo.

Un bien cargado por error se puede **eliminar**; si ya tiene planes, intervenciones, fallas o inspecciones, no se puede borrar: dalo de baja.

### Archivos adjuntos y listas

Los adjuntos (comprobante del seguro, comprobantes de reparaciones e inspecciones) son **PDF, JPG, PNG o WebP de hasta 8 MB**, en un espacio privado. Las listas (tipo, rubro, subrubro, marca, ubicación, aseguradora, tipos de intervención, falla, insumo e inspección, motivo de baja) traen sugerencias y se amplían con **＋ Agregar otra opción…**.

### Preguntas frecuentes sobre bienes de uso

**¿Los operarios pueden ver estos datos?**
No. Solo los administradores. Los empleados autorizados a usar un bien son un dato informativo del legajo, no les da acceso al sistema.

**¿Cómo registro la reparación hecha por un proveedor?**
Primero cargá al proveedor en **Proveedores**. Después, en **Mantenimiento y reparaciones → Registro de intervenciones**, elegilo en **Realizada por** y cargá el costo.

---

## 19. Cuentas a pagar

En **Cuentas a pagar** cargás los **comprobantes de tus proveedores** (facturas, notas de crédito y de débito, legales o no legales), los autorizás para que se puedan pagar y consultás cuánto se debe. **Solo lo ven y lo operan los administradores** (Administrador, Administrativo y Contable). Los pagos se hacen en el **Circuito de pagos** (capítulo 20).

> Solo se puede cargar un comprobante de un **proveedor que exista en el Maestro de Proveedores** (capítulo 17). Si no está, primero dalo de alta ahí.

### Estados de un comprobante

| Estado | Significa                            | Cómo se llega                                                |
| ------ | ------------------------------------ | ------------------------------------------------------------ |
| **H**  | Ingresado, todavía no se puede pagar | Al cargarlo, o cuando se anula su pago, o con **Volver a H** |
| **A**  | Autorizado, listo para pagar         | **Pasar a A** (queda registrado quién lo autorizó y cuándo)  |
| **P**  | Pagado                               | Automático, cuando un pago lo cancela por completo           |
| **X**  | Anulado                              | **Anular** (queda registrada la fecha)                       |

Para pagar un comprobante tiene que estar en **A**. Un comprobante **solo se puede modificar en estado H** y mientras no tenga pagos aplicados; un comprobante **pagado no se puede anular** (primero hay que anular el pago en el Circuito de pagos, y el comprobante vuelve a H).

### Cargar un comprobante

1. Entrá a **Cuentas a pagar** → **Nuevo comprobante**.
2. **Proveedor:** buscalo por código, razón social o CUIT y elegilo. La razón social, el CUIT y la condición ante el IVA se traen solos del maestro. **Hasta que no elijas el proveedor, el tipo de comprobante queda bloqueado**, porque las opciones dependen de su condición frente al IVA (ver abajo).
3. **Datos del comprobante:** fecha de emisión, tipo de comprobante (lista con el código oficial de ARCA: _Factura A – 001_, _Factura B – 006_, _Nota de Crédito A – 003_… y, para lo que no tiene validez fiscal, **Movimiento positivo (no legal) – X1** y **Movimiento negativo (no legal) – T1**: el positivo suma como una factura y el negativo resta como una nota de crédito), punto de venta (hasta 5 dígitos) y número (hasta 8 dígitos); los ceros a la izquierda se completan solos. La **fecha de contabilización** es la de hoy y no se cambia.
4. **Condición de pago, instrumento de pago y concepto (imputación contable)** vienen del proveedor, pero se pueden cambiar con la lista desplegable (y agregar opciones nuevas con **＋ Agregar otra opción…**). El **vencimiento** se calcula según la condición de pago (por ejemplo, _30 días_) y se puede corregir.
5. **Moneda:** _PES_ (pesos) o _DOL_ (dólares). Con dólares el **tipo de cambio** es obligatorio; con pesos no se habilita.
6. **Apertura de importes:**
   - **Neto gravado, alícuota e IVA** (21 %, 10,5 %, 27 %…): se pueden agregar **varias líneas**. El IVA se calcula solo y se puede corregir unos centavos; si difiere más de $ 1 del cálculo, no deja guardar.
   - **Neto no gravado**, **operaciones exentas** e **impuestos internos / otros tributos**.
   - **Percepciones de Ingresos Brutos:** jurisdicción y monto; se pueden agregar varias.
   - **Monotributo:** solo se habilita en facturas, notas de crédito y notas de débito **C**. En esos tipos **el resto de los importes queda deshabilitado**.
   - El **importe total** es la suma de todo lo anterior y se calcula solo.
7. Las **notas de crédito se cargan en positivo**: el sistema las muestra y las resta como negativas.
8. **Adjunto** (opcional, también se puede agregar después) y observaciones. **Cargar comprobante.**

**Qué tipo de comprobante se puede cargar según el proveedor.** El sistema solo ofrece (y solo acepta) los tipos que corresponden a la condición frente al IVA que el proveedor tiene en el Maestro de Proveedores, para que no se carguen comprobantes incorrectos:

| Condición del proveedor   | Comprobantes que se pueden cargar                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| **Responsable Inscripto** | Facturas, notas de crédito y de débito **A, B, M o E**                                            |
| **Monotributo**           | Facturas, notas de crédito y de débito **C o E**                                                  |
| **Exento**                | Facturas, notas de crédito y de débito **C o E**                                                  |
| Otras condiciones         | IVA no alcanzado y consumidor final, igual que Exento (C o E); proveedor del exterior, solo E     |
| Sin condición cargada     | Solo los movimientos **X1 y T1**, hasta que se complete la condición en el Maestro de Proveedores |

Los movimientos no legales **X1 (positivo) y T1 (negativo)** se pueden cargar a cualquier proveedor. Si cambiás de proveedor y el tipo elegido no le corresponde, el tipo se borra y hay que elegirlo de nuevo. Al **modificar** un comprobante ya cargado, el tipo solo se vuelve a controlar si lo cambiás (un comprobante viejo no queda bloqueado porque después cambió la condición del proveedor).

Cada comprobante recibe un número correlativo propio del club (**CP-000001**, **CP-000002**…). El sistema **no permite cargar dos veces el mismo comprobante de un proveedor** (mismo tipo, punto de venta y número); si un comprobante se anuló, se puede volver a cargar. La fecha de emisión no puede ser futura.

### La consulta de comprobantes

La pantalla principal muestra, por comprobante: adjunto, número, proveedor (código, CUIT y razón social), fecha del comprobante, tipo, fecha de ingreso, número, monto neto, IVA, percepciones de IIBB, otros impuestos, monotributo, monto bruto, estado de pago (_Pendiente_ o _Pagado_), fecha de pago, imputación contable, **estado del comprobante** (H, A, P o X) y **saldo a pagar**.

- El **saldo a pagar** es lo que falta pagar del comprobante (total o parcial). Si está pagado, o anulado, muestra **0**.
- Las **facturas y notas de débito** se muestran **positivas**; las **notas de crédito y los anticipos a proveedores**, **negativos**.
- **Todos los campos filtran**: la lupa busca por proveedor, CUIT, número de proveedor, número de comprobante o imputación; además filtrás por estado, estado de pago y, en **Más filtros**, por tipo, imputación contable, adjunto, rangos de fecha (comprobante, ingreso y pago) y de monto bruto. Debajo se ve el **saldo a pagar de lo que estás viendo**, útil para analizar la cuenta de un proveedor.
- **Exportar** baja lo que estás viendo en **Excel** (todas las columnas), **PDF** (las columnas principales) o CSV.

### Autorizar, volver atrás, modificar y anular

- **Uno o varios a la vez:** tildá los comprobantes en la consulta y usá **Pasar a A (autorizar)** o **Volver a H**. Los que no estén en el estado correcto se saltean y el sistema te avisa cuántos.
- **Desde el detalle** (clic en el número, _CP-000001_) también podés **Pasar a A**, **Volver a H**, **Modificar** (solo en H) y **Anular** (en H o A, sin pagos aplicados). En el detalle se ve el **historial**: quién hizo cada cambio de estado y cuándo.
- **Adjuntar el comprobante** después de cargarlo: en el detalle, **Adjuntar archivo** (o **Reemplazar archivo**). Se aceptan **PDF, JPG, PNG y WebP de hasta 8 MB**, en un espacio privado; el enlace es temporal.

### Anticipos a proveedores

Un **anticipo** es plata entregada a un proveedor antes de tener el comprobante. Se paga desde el **Circuito de pagos** (**Nuevo pago → Anticipo a proveedor**) y aparece en Cuentas a pagar como un comprobante **negativo**, ya en estado **A**, con su saldo a favor. Se puede aplicar a comprobantes a pagar, sin ser obligatorio. No se modifica ni se anula desde acá: se anula anulando el pago que lo generó.

---

## 20. Circuito de pagos

El **Circuito de pagos** es donde se **pagan** los comprobantes de Cuentas a pagar y donde ves los **pagos efectuados**. **Solo lo operan los administradores.** Cada pago genera una **orden de pago** con su propio número correlativo (**OP-000001**, **OP-000002**…).

### Hacer un pago

Entrá a **Circuito de pagos → Nuevo pago**.

1. **Cabecera:** la fecha de emisión es la de hoy (automática). Elegí el **proveedor** del Maestro de Proveedores y la **moneda** (con dólares, el tipo de cambio es obligatorio).
2. **Comprobantes a cancelar:** se muestra la **cuenta corriente del proveedor** (facturas, notas de crédito, notas de débito y anticipos con saldo, en la moneda del pago). **Solo se pueden pagar los comprobantes en estado A**; los que están en H aparecen bloqueados (hay que pasarlos a A en Cuentas a pagar). Tildá los que querés pagar:
   - **Monto original / saldo pendiente:** el total del comprobante y lo que faltaba pagar antes de este pago.
   - **Monto a aplicar:** cuánto de ese comprobante se cancela ahora (por defecto, el saldo completo; se puede poner menos para un **pago parcial**).
   - **Descuento / ajuste:** un valor positivo es un descuento (por ejemplo, por pago anticipado: se paga menos); uno negativo es un recargo o diferencia de cambio (se paga más). Solo en facturas y notas de débito.
   - En un mismo pago se pueden **pagar varios comprobantes** y **compensar facturas y notas de débito contra notas de crédito y anticipos**. Aplicar un anticipo no es obligatorio.
3. **Medios de pago:** se puede pagar con **uno o varios** medios; la suma tiene que **coincidir con el total a pagar**. **Lo que falta** completa el monto con el saldo restante. Cada medio pide sus datos:

   | Medio                      | Datos que pide                                                                                                                                                                      |
   | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | **Transferencia bancaria** | Cuenta bancaria de origen (propia), CBU / alias de destino (podés elegir una de las cuentas del proveedor), número de referencia o transacción y gasto bancario asociado (opcional) |
   | **Cheque propio**          | Banco emisor, número de cheque, fecha de emisión y fecha de vencimiento (si es pago diferido)                                                                                       |
   | **Cheque de terceros**     | ID del cheque en cartera (para el endoso), banco original, número de cheque y fecha de vencimiento                                                                                  |
   | **Caja efectivo**          | No pide datos                                                                                                                                                                       |

4. **Registrar pago.** El sistema genera la **orden de pago** y lleva a su detalle, donde se puede **descargar en PDF**.

Qué pasa con los comprobantes: los que quedan **cancelados por completo pasan a P (pagado)** en forma automática, con la fecha de pago; los **pagos parciales** siguen en A con el saldo que falta. Si las notas de crédito y los anticipos aplicados igualan a las facturas, el pago se compensa por completo y **no hace falta ningún medio de pago**. Las notas de crédito y los anticipos no se pueden pagar solos.

### Anticipo a proveedor

En **Nuevo pago** elegí **Anticipo a proveedor**: es un pago sin comprobantes previos. Elegí proveedor, moneda y los medios de pago. El anticipo queda como **saldo a favor** del proveedor (un comprobante negativo en estado A en Cuentas a pagar) y se puede aplicar después en un pago de comprobantes.

### Pagos efectuados

La pantalla principal del Circuito de pagos lista los pagos con: fecha de pago, número de proveedor, CUIT, razón social, **comprobantes cancelados**, monto pagado, **forma de pago** (los medios usados), **número de orden de pago**, **estado** (_Pagado_ o _Anulado_) y **fecha de anulación**. Se puede filtrar por cualquiera de esos campos (proveedor, orden de pago, comprobante, forma de pago, estado y rangos de fecha de pago y de anulación) y **exportar a Excel o PDF**. Un clic en el número de orden abre el detalle.

### Anular un pago

Con el botón **Anular** (en la lista o en el detalle, con confirmación). **Solo se anula el pago**: los comprobantes que cancelaba vuelven a **estado H** para empezar de nuevo el circuito (los anticipos aplicados recuperan su saldo y quedan en A). Queda la fecha de anulación. Si el pago era un anticipo y ese anticipo ya se aplicó a otro pago, primero hay que anular ese otro pago.

### Qué pasa en Tesorería

Cada pago genera automáticamente sus **egresos en el libro de caja de Tesorería** (capítulo 12), uno por cada medio de pago y en el instrumento correspondiente (transferencia, cheque o efectivo; un pago en dólares en efectivo va a la caja de **Efectivo (dólares)**, con su monto en USD). Si **anulás el pago**, Tesorería registra el **movimiento contrario** en la fecha de la anulación: el egreso original no se borra. Un pago que se compensa por completo entre comprobantes, sin medios de pago, no genera movimientos de caja.

La **imputación contable** se carga solo al ingresar el comprobante en Cuentas a pagar; no se pide ni se muestra en el pago.

### Preguntas frecuentes sobre cuentas a pagar y pagos

**¿Por qué no puedo seleccionar un comprobante en el pago?**
Porque no está en estado **A**. Pasalo a A desde **Cuentas a pagar**.

**Cargué un comprobante con un error y ya está autorizado. ¿Cómo lo corrijo?**
Volvelo a **H** (si no tiene pagos), modificalo y autorizalo de nuevo. Si ya está pagado, anulá el pago: el comprobante vuelve a H.

**¿Las notas de crédito se cargan en negativo?**
No: se cargan en positivo. El sistema las muestra y las resta como negativas.

**¿Los pagos impactan en Tesorería?**
Sí. Cada medio de pago genera un **egreso** en el instrumento correspondiente de **Tesorería**, y si el pago se anula, se da vuelta con un movimiento contrario en la fecha de la anulación.

---

## 21. Directorio

El **Directorio** es el lugar para registrar servicios y tu astillero desde el panel, con las mismas reglas que en la app: lo que cargues acá se ve igual en la sección **Contactos** de la app.

> Lo que cargás queda **a tu nombre**, igual que si lo cargaras desde tu celular: cada servicio es de la persona que lo registró (no de todo el club). Solo ves y editás los tuyos.

### Agregar un servicio

1. En el menú lateral, entrá a **Directorio** y hacé clic en **Agregar servicio**.
2. Completá el **nombre**, la **categoría**, el **proveedor / empresa** y el **teléfono**. El mail, el precio por hora, la ubicación (dirección exacta o zona), la descripción y las fotos son opcionales.
3. Hacé clic en **Enviar**.

El servicio queda **En revisión**: no se ve en la app hasta que NauticApp lo apruebe. Cuando lo aprueban, cambia a **Aprobado** y aparece el botón **Ver perfil**, que abre la página pública del negocio (la misma que se comparte por WhatsApp).

### Registrar tu astillero

El astillero tiene un formulario más corto: un solo nombre, sin precio por hora, con el **WhatsApp** como dato obligatorio (entre 10 y 13 dígitos) y un campo de **horarios**. Podés registrar **un solo astillero**.

1. Hacé clic en **Registrar mi astillero**.
2. Completá el nombre, el WhatsApp y, si querés, la ubicación, los horarios, la descripción y hasta 10 fotos (la primera es la portada).
3. Hacé clic en **Enviar**.

Las embarcaciones del astillero se publican desde **NautiShop** (sección 22) o desde la app, y aparecen en el perfil del astillero.

**Publicar mis embarcaciones también en NautiShop.** En la tarjeta del astillero hay un interruptor. Apagado (el valor de arranque), las embarcaciones se ven solo en el perfil del astillero. Encendido, además salen en NautiShop, con una sola carga.

### Editar y eliminar

- **Editar** cambia los datos; no vuelve a pedir aprobación. Un servicio no se puede convertir en astillero, ni un astillero pasar a otra categoría: en ese caso creá uno nuevo.
- **Eliminar** borra el servicio y no se puede deshacer. Si es el astillero, las embarcaciones que publicaste pasan a figurar como de **dueño directo**.

---

## 22. NautiShop

**NautiShop** es el lugar para publicar desde el panel las **embarcaciones, motores, trailers, accesorios y propiedades** que se ven en NautiShop, con las mismas categorías, campos y reglas que en la app. (No confundir con **Publicaciones**, que es para las camas y amarras del club, ni con **Tienda**, que es la carta del bar o restaurante.)

> Lo que publicás queda **a tu nombre**, igual que si lo publicaras desde tu celular, y lo ves también en **Mis publicaciones** de la app. Solo ves y editás las tuyas. Salen **al instante**, sin aprobación previa, y duran **90 días**.

### Publicar una embarcación o una propiedad

1. En el menú lateral, entrá a **NautiShop** y hacé clic en **Publicar embarcación** o **Publicar propiedad**. Motores, trailers y accesorios se publican como embarcación, en la categoría **Motores y trailers**.
2. **El tipo:** elegí la categoría y, adentro, el tipo (por ejemplo, Lanchas y cruceros a motor → Day cruiser). Los campos de más abajo cambian según el tipo.
3. **Lo básico:** si vendés o alquilás, el título (hasta 80 caracteres), el precio y la moneda (en venta arranca en dólares y en alquiler en pesos), si es "a convenir", si acepta permuta y, en una embarcación en venta, si es nueva o usada. En una propiedad también están la financiación y las expensas; en un alquiler, el período. La **ubicación** es obligatoria.
4. **Las fotos:** hasta 10, JPG, PNG o WebP (las fotos HEIC del iPhone no se pueden subir desde la web: convertilas o subilas desde la app). La primera es la portada; pasando el mouse sobre otra foto podés elegirla como portada. Podés sumar un link a un video.
5. **Los detalles:** todo opcional. Medidas, motor, equipamiento o comodidades, y los **papeles**. Los campos ya no traen textos de ejemplo adentro: el nombre del campo dice qué va. En el material del casco, la opción que antes decía "Fibra" ahora dice **"Fibra (PRFV)"**, que es el nombre correcto; las publicaciones viejas que guardaron "Fibra" quedan elegidas igual al editarlas. Con matrícula, título de propiedad y libre de deuda (o escritura, impuestos al día y libre de gravámenes en una propiedad) aparece el sello **Papeles al día**. En una embarcación **nueva** en venta, en lugar de los papeles se declaran la **garantía** y el **plazo de entrega**.
6. **Contacto:** alcanza con uno de WhatsApp, teléfono o email (el WhatsApp y el email arrancan con los de tu perfil). Marcá la declaración y hacé clic en **Publicar**.

Si tenés un **astillero** registrado en el Directorio, las embarcaciones se publican solas como **Astillero** (no se elige) y podés marcar **Destacar en mi perfil**. Si no, elegís **Dueño directo** o **Broker**. Si el interruptor "Publicar mis embarcaciones también en NautiShop" de tu astillero está apagado, se ven solo en el perfil del astillero.

**La potencia del motor, si publicás como astillero.** En lugar de una sola **Potencia**, el formulario te pide **potencia mínima** y **potencia máxima**: el astillero ofrece el mismo modelo con distintas motorizaciones, así que no hay un número único. En la página pública sale como un rango ("40–115 HP"); si cargás una sola de las dos, sale como "desde 40 HP" o "hasta 115 HP". Un dueño directo o un broker siguen cargando un solo número.

### Administrar lo que publicaste

En la lista, cada publicación muestra su estado (**Activa**, **Pausada**, **Vendida** o **Alquilada**, y **Vencida**) y hasta cuándo dura.

- **Editar** cambia los datos. El **tipo** no se puede cambiar una vez publicada.
- **Pausar / Reactivar:** una publicación pausada no se ve en NautiShop.
- **Marcar vendida** (o **alquilada**) la saca del listado; **Volver a publicar** la reactiva.
- **Renovar 90 días:** a los 90 días la publicación vence y deja de verse. El botón aparece en las vencidas.
- **Eliminar** la borra y no se puede deshacer; si solo querés que no se vea, usá Pausar.
- **Ver** abre la página pública de la publicación (la que se comparte por WhatsApp).

Las publicaciones creadas con una versión muy vieja de la app, sin tipo, solo se pueden editar desde la app.

---

## Preguntas frecuentes

**¿Cómo agrego una embarcación a un socio que ya existe?**
Entrá al perfil del socio → pestaña **Embarcación** → hacé clic en el botón de agregar embarcación.

**¿Qué pasa si importo socios con emails que ya están en el sistema?**
El sistema los detecta como "A vincular" (no los duplica). Los vincula a tu club manteniendo su cuenta existente.

**¿Puedo asignar un espacio sin tarifa?**
Sí. La tarifa es opcional al momento de asignar. Podés cargarla después; cuando lo hagas, el sistema genera el movimiento mensual correspondiente con cálculo proporcional desde la fecha de asignación.

**¿La facturación automática mensual aplica a todos los socios?**
Sí: emite a todo socio con servicios vigentes pendientes de facturar, tenga o no facturas anteriores. Si el socio ya tiene facturas, la nueva hereda el tipo de comprobante y la condición de venta de la última; si es la primera, se derivan de su condición frente al IVA. Los comprobantes fiscales requieren además que el club tenga TusFacturas y el certificado ARCA configurados.

**¿Cómo contacto a soporte?**
Desde el menú lateral, hacé clic en **¿Necesitás ayuda?** para abrir el chat de soporte por WhatsApp.
