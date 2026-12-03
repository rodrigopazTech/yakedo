## Context

El alta y el cobro CoDi ya están en producción de pruebas. La sesión vive en `browserLocalPersistence`. Confirmar el correo usa `verifyBeforeUpdateEmail` hacia `https://yakedo-pos.web.app/`. El webhook de Pey entra por `webhookPey` y escribe el pago dentro de una transacción.

## Goals / Non-Goals

**Goals:**

- Que nadie se quede atrapado en el alta o en el error de correo.
- Que un Google nuevo no abra otro negocio si ese correo ya espera confirmación en el teléfono.
- Que Pendientes se actualice solo, y que el log del webhook mida lo que sí controlamos.

**Non-Goals:**

- No se configura `minInstances`. El arranque en frío (~3 s con 0 instancias) lo decide Rodrigo; cuesta dinero.
- No se parte la transacción del pago para «escribir pagado primero»: el cliente ve el documento cuando la transacción termina.
- No se inventan endpoints de Pey ni un servidor de correo propio.

## Decisions

### Salida del alta

El diálogo de error vive solo en memoria. Al primer evento de Auth se limpia. «Entendido» en el fallo de correo o de red solo cierra el diálogo. «Cerrar sesión» en un paso que no es la venta abre el diálogo que ya existía (`¿Cerrar sesión?`) sin cambiar el paso a «dentro», porque ese cambio metía a la persona al alta sin confirmación.

### Correo pendiente

`correosPendientes/{sha256 del correo en minúsculas}` guarda `{ uid, correo, creadoEn, ultimoEnvioEn }`. Las reglas niegan lectura y escritura al cliente. Lo escribe `anotarCorreoPendiente`, solo con sesión de teléfono, después de que `verifyBeforeUpdateEmail` tuvo éxito. No pisa el documento de otro uid.

`revisarCorreoGoogle` lee el correo del token, no del cliente. `decidirCorreoGoogle`: con negocio, sin pendiente o pendiente de sí mismo → seguir. Si el usuario de teléfono ya no existe o ya tiene ese correo → borrar el documento y seguir. Si no → borrar el usuario de Google recién creado y responder `{ pendiente: true }`. El cliente cierra sesión y muestra el diálogo. No se devuelve el uid del teléfono.

### Reenvío

`firebase-admin` 14.5 sí tiene `generateVerifyAndChangeEmailLink(email, newEmail)`. No alcanza: solo devuelve el enlace (`returnOobLink: true`), pide el correo actual de la cuenta y Yakedo no tiene mailer. El teléfono todavía no tiene correo.

El reenvío usa `createCustomToken` del uid de teléfono, `accounts:signInWithCustomToken` y `accounts:sendOobCode` con `requestType: "VERIFY_AND_CHANGE_EMAIL"`, `newEmail` y `continueUrl: https://yakedo-pos.web.app/`. La web API key pública va en el parámetro `WEB_API_KEY` (default vacío, no es secreto de Pey). `reenviarCorreoPendiente` puede llamarse sin sesión. Si el último envío tiene menos de 60 s, responde éxito sin mandar otro. Si no hay documento o el envío falla, `{ ok: false }`.

### Pendientes y webhook

`escucharPendientes` usa `onSnapshot` con `where("estado", "==", "Pendiente")` y, si hay `cobroActivoId`, un solo `getDoc` de ese cobro. Un contador ignora la respuesta vieja. El historial sigue con `leerPedidos`. Abrir el panel no vuelve a cargar todo.

El log de `webhookPey` es un JSON con `msg`, `recibidoEn` (ISO), `webhookTimestamp`, `datePaid` (solo el escalar, si viene), `duracionMs`, `escrito` y `resultado`. Sin cuerpo, firma, secreto, CLABE, correo ni nombres. `escrito` es falso en `incompleto`, `repetido`, `firma` y `metodo`. La duración mide el handler; el arranque en frío ocurre antes y no entra en `duracionMs`.

### Idioma de los correos

`auth.languageCode = "es-419"` queda justo después de `getAuth(app)`.

## Risks / Trade-offs

- Sin `WEB_API_KEY` el reenvío no manda el correo. El primer enlace sí lo manda el cliente con `verifyBeforeUpdateEmail`.
- Borrar el usuario de Google es irreversible para esa sesión nueva. Solo ocurre si no tiene negocio y el correo sigue pendiente en otra cuenta.
- El contador del QR en el panel sigue dependiendo de un re-render; el estado pagado sí llega por el listener.

## Open Questions

- ¿Rodrigo aprueba los textos nuevos del diálogo «Confirma tu correo» y el de reintento?
- ¿Sube `minInstances` de `webhookPey`? Este cambio no lo toca.
- ¿Qué valor público pone en `WEB_API_KEY`?
