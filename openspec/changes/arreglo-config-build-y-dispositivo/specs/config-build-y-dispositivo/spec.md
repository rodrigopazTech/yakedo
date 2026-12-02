## Purpose

Evita publicar Yakedo sin la configuración web de Firebase y alinea los textos visibles con «dispositivo».

## ADDED Requirements

### Requirement: Build de producción con Firebase

El build de producción SHALL fallar si falta o está vacía cualquiera de `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` o `VITE_FIREBASE_APP_ID`. El mensaje SHALL estar en español y SHALL nombrar cada variable ausente. Las pruebas, el servidor de desarrollo y un build que no sea de producción SHALL poder correr sin esas variables.

#### Scenario: Falta una variable

- **WHEN** se ejecuta el build en modo production y `VITE_FIREBASE_API_KEY` no tiene valor
- **THEN** el build termina con error y el mensaje nombra `VITE_FIREBASE_API_KEY`

#### Scenario: Las seis están definidas

- **WHEN** se ejecuta el build en modo production y las seis variables tienen un valor no vacío
- **THEN** el chequeo no detiene el build

#### Scenario: Pruebas y desarrollo

- **WHEN** se ejecutan las pruebas o el servidor de desarrollo sin esas variables
- **THEN** el chequeo del build de producción no se aplica

### Requirement: Ejemplo sin secretos

El repositorio SHALL incluir `.env.example` con los seis nombres `VITE_FIREBASE_*` y valores vacíos. SHALL NOT contener valores reales de Firebase.

#### Scenario: Archivo de ejemplo

- **WHEN** se lee `.env.example`
- **THEN** las seis variables aparecen sin valor

### Requirement: Textos de dispositivo

En el acceso y en la venta, los textos visibles SHALL decir «dispositivo» en lugar de «tablet», con concordancia. `TEXTO_SIN_RED` SHALL ser «Para entrar, este dispositivo tiene que estar conectado.». `TEXTO_INTERNET_APOYO` SHALL ser «Para vender y cobrar, este dispositivo tiene que estar conectado.». La bienvenida SHALL decir «desde este dispositivo». La landing SHALL decir «tu tablet, celular o computadora» en los dos lugares que ofrecen desde dónde abrirlo, y el texto alternativo de la foto SHALL seguir siendo «Dueña de cafetería en México cobrando con tablet a una clienta con celular».

#### Scenario: Acceso sin internet

- **WHEN** se muestra el aviso de internet del acceso
- **THEN** el apoyo dice «Para entrar, este dispositivo tiene que estar conectado.»

#### Scenario: Bienvenida

- **WHEN** se muestra la bienvenida del acceso
- **THEN** el apoyo incluye «desde este dispositivo»

#### Scenario: Landing

- **WHEN** se leen la bajada y el bloque de pantalla de la landing
- **THEN** ambos dicen «tu tablet, celular o computadora» y la foto conserva «cobrando con tablet a una clienta con celular»

### Requirement: Red distinta de otros fallos

Ante `auth/network-request-failed` en el acceso con Google o por SMS, la interfaz SHALL mostrar el texto de internet ya existente. Ante otro error de esos mismos catch, SHALL mostrar el texto genérico ya existente y SHALL NOT inventar una frase nueva. Cerrar la ventana de Google SHALL seguir sin mensaje.

#### Scenario: Sin red al entrar con Google

- **WHEN** Google falla con `auth/network-request-failed`
- **THEN** se muestra el diálogo de internet

#### Scenario: Otro fallo de Google

- **WHEN** Google falla con un error distinto de la red y distinto de cerrar la ventana
- **THEN** se muestra «No se pudo verificar el código. Intenta otra vez.»

#### Scenario: Sin red al pedir el SMS

- **WHEN** el envío del SMS falla con `auth/network-request-failed`
- **THEN** se muestra el diálogo de internet y no el texto de fallo de envío

### Requirement: Confirmar el correo con enlace

Con la protección de enumeración de correos activa, confirmar «¿Es tu correo?» SHALL llamar a `verifyBeforeUpdateEmail` con `actionCodeSettings.url` igual a `https://yakedo-pos.web.app/`. SHALL NOT usar `updateEmail` para ese paso. Tras enviar el enlace, la interfaz SHALL mostrar «Te mandamos un enlace a tu correo para confirmarlo» y SHALL dejar continuar la entrada con ese correo pendiente de confirmar. `auth/email-already-in-use` SHALL seguir el manejo ya existente. Un error distinto de `auth/network-request-failed` en ese catch SHALL mostrar «No se pudo guardar el correo. Intenta otra vez.» y SHALL NOT mostrar el texto de internet ni el del código SMS.

#### Scenario: Enlace enviado

- **WHEN** la persona confirma un correo que se puede enlazar
- **THEN** se envía el enlace a `https://yakedo-pos.web.app/`, ve «Te mandamos un enlace a tu correo para confirmarlo» y puede entrar con el correo aún sin confirmar

#### Scenario: El correo ya es de otra cuenta

- **WHEN** Firebase responde `auth/email-already-in-use`
- **THEN** se conserva el resultado de cuenta ya existente y no se muestra el texto de internet

#### Scenario: Otro fallo al confirmar

- **WHEN** confirmar el correo falla con `auth/operation-not-allowed` u otro error que no es `auth/network-request-failed`
- **THEN** se muestra «No se pudo guardar el correo. Intenta otra vez.» y no «Se necesita internet» ni «No se pudo verificar el código. Intenta otra vez.»

#### Scenario: Sin red al confirmar

- **WHEN** confirmar el correo falla con `auth/network-request-failed`
- **THEN** se muestra el diálogo de internet
