## 1. Build

- [x] 1.1 Fallar el build de producción si falta alguna variable `VITE_FIREBASE_*`, con un mensaje en español que nombre las que faltan. Verificar que `npm test` y el modo que no es production no exigen esas variables.
- [x] 1.2 Confirmar que `.env.example` lista las seis variables con valor vacío y sin secretos.

## 2. Textos

- [x] 2.1 Cambiar los textos visibles de «tablet» a «dispositivo» con concordancia, incluidos `TEXTO_SIN_RED`, `TEXTO_INTERNET_APOYO` y la bienvenida. Verificar con búsqueda en `src` que los comentarios no se reescriben.

## 3. Errores de acceso

- [x] 3.1 En los catch de Google y de SMS, mostrar el texto de internet solo ante `auth/network-request-failed` y el texto genérico ya existente ante los demás errores.

## 4. Correo pendiente

- [x] 4.1 Sustituir `updateEmail` y `sendEmailVerification` en `guardarCorreo` por `verifyBeforeUpdateEmail` con la url `https://yakedo-pos.web.app/`. Conservar `auth/email-already-in-use`.
- [x] 4.2 Tras enviar el enlace, mostrar «Te mandamos un enlace a tu correo para confirmarlo» y continuar como correo pendiente, sin bloquear la entrada. Los demás errores de ese catch que no sean de red dicen «No se pudo guardar el correo. Intenta otra vez.».

## 5. Verificación

- [x] 5.1 Correr `npm test`, `npm run lint` y `npm run build` con variables de prueba, y comprobar que el build sin esas variables falla.
