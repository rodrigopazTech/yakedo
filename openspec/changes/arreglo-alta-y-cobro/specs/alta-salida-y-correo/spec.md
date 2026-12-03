## Purpose

Salida del alta y del error de correo, y cruce entre un correo pendiente del teléfono y un Google nuevo.

## ADDED Requirements

### Requirement: Salida del alta

Las pantallas de correo, confirmación de correo, alta del negocio, estado de la cuenta y la carga del negocio SHALL mostrar «Cerrar sesión». Ese control SHALL abrir la confirmación de cierre que ya existe y SHALL NOT cambiar el paso a la venta antes de confirmar. «Entendido» en el fallo de guardar el correo o en el fallo de red SHALL cerrar solo el diálogo. «Cambiar correo» SHALL volver al paso del correo con el valor escrito y sin error guardado. Recargar SHALL NOT restaurar ese diálogo.

#### Scenario: Error de correo

- **WHEN** falla «Confirmar» en el correo y la persona toca «Entendido»
- **THEN** el diálogo desaparece y puede volver a confirmar o cambiar el correo

#### Scenario: Alta sin negocio

- **WHEN** la persona está en «Da de alta tu negocio» y toca «Cerrar sesión» y confirma
- **THEN** cierra la sesión y vuelve a la bienvenida

### Requirement: Correo pendiente contra Google nuevo

Al pedir el enlace de confirmación, el sistema SHALL guardar `correosPendientes/{sha256 del correo normalizado}` con el uid del teléfono, mediante una función, y el cliente SHALL NOT poder leer ni escribir esa colección. Si entra un usuario de Google sin negocio y ese correo está pendiente en otra cuenta que todavía no lo tiene, el sistema SHALL borrar ese usuario de Google, cerrar la sesión y mostrar el diálogo con título «Confirma tu correo» y el cuerpo «Ese correo está esperando confirmación en tu cuenta con teléfono. Abre el enlace que te mandamos o entra con tu teléfono.». Los botones SHALL ser «Reenviar correo» y «Entrar con mi teléfono». Si el teléfono ya no existe o ya tiene ese correo, SHALL borrar el documento pendiente y SHALL NOT borrar al usuario de Google. `auth/email-already-in-use` SHALL seguir borrando la sesión actual y SHALL NOT anotar el pendiente.

#### Scenario: Google nuevo con correo pendiente

- **WHEN** un Google recién creado, sin negocio, tiene el correo que un teléfono dejó pendiente
- **THEN** se borra ese usuario de Google, se cierra la sesión y se muestra «Confirma tu correo»

#### Scenario: El teléfono ya confirmó

- **WHEN** el usuario de teléfono ya tiene ese correo
- **THEN** se limpia el documento pendiente y el Google sigue su alta

#### Scenario: Cliente sin permiso

- **WHEN** un cliente autenticado o anónimo lee o escribe `correosPendientes`
- **THEN** las reglas lo rechazan

### Requirement: Reenvío y idioma

«Reenviar correo» SHALL repetir el envío con `accounts:sendOobCode` y `VERIFY_AND_CHANGE_EMAIL` hacia `https://yakedo-pos.web.app/`, usando un custom token del uid de teléfono. SHALL NOT usar `generateVerifyAndChangeEmailLink` para mandar el correo. Si faltan menos de 60 segundos del último envío, SHALL responder éxito sin mandar otro. Si no hay documento o el envío falla, SHALL responder que no se pudo. El cliente de Auth SHALL fijar `languageCode` en `es-419` justo después de obtener Auth. La web API key SHALL vivir en `WEB_API_KEY` con default vacío y SHALL NOT guardarse en el repositorio.

#### Scenario: Reenvío reciente

- **WHEN** se pide reenviar antes de 60 segundos del último envío
- **THEN** no se manda otro correo y la respuesta es de éxito

#### Scenario: Sin web API key

- **WHEN** `WEB_API_KEY` está vacía y se pide reenviar
- **THEN** no se manda el correo y la respuesta dice que no se pudo
