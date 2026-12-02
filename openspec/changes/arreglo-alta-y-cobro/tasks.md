## 1. CoDi

- [x] 1.1 Quitar «Aviso al celular» y «Le llega el cobro en la app de su banco» de las pantallas. La ayuda de CoDi queda en «Tu cliente lo escanea desde la app de su banco.».
- [x] 1.2 Insignia «Sin comisión» con padding 6px 12px, radio 999, fondo blanco y texto de marca sobre la tarjeta azul.

## 2. Alta y correo

- [x] 2.1 «Cerrar sesión» en correo, confirma correo, alta, estado y la carga. «Entendido» no guarda el error. «Cambiar correo» regresa al correo.
- [x] 2.2 Anotar el correo pendiente, revisar el Google nuevo y reenviar con `sendOobCode`. Reglas que niegan `correosPendientes` al cliente.
- [x] 2.3 `auth.languageCode = "es-419"` justo después de `getAuth(app)`.

## 3. Latencia

- [x] 3.1 `escucharPendientes` con `onSnapshot` y un solo cobro activo. Abrir Pendientes no llama `recargarPedidos`.
- [x] 3.2 Log de tiempos en `webhookPey` sin secretos ni datos personales, y sin `minInstances`.

## 4. Verificación

- [x] 4.1 Pruebas de la decisión, el hash, el reenvío, las reglas, el log y el listener.
- [x] 4.2 `npm test`, `npm run lint` y `npm run build`.
