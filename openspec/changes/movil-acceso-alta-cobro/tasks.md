# Tasks

## 1. Contenedor y área segura

- [x] 1.1 En `max-width: 840px`, poner `.n-app` en `min-width: 0` y `overflow-x: hidden`, y respetar `env(safe-area-inset-*)` en el padding de las pantallas del alcance. Verificar que por encima de 840 px el mínimo de 1280 px sigue en la regla base.
- [x] 1.2 Confirmar que el `meta viewport` permite los insets (`viewport-fit=cover`) sin cambiar la escala de la tablet. Verificar el `index.html`.

## 2. Acceso

- [x] 2.1 Apilar la bienvenida, el número, el código SMS, el correo y confirmar correo: marca compacta arriba y formulario al ancho, con padding de 16 a 20 px. Verificar en 390 y 430 que el formulario no arranca fuera de la pantalla.
- [x] 2.2 Encoger las casillas del código para que quepan desde 360 px, con alto de al menos 44 px, y que los errores de código incorrecto y vencido se lean completos. Verificar que en 1280×800 las casillas siguen en 64×72.

## 3. Alta, estado, ajustes y ya quedó

- [x] 3.1 Hacer fluido el alta (CLABE válida y errores) y el estado de cuenta (pendiente, activa y error): sin columna fija de 560 px ni tarjeta fija de 520 px en el corte de celular. Verificar que en 1280×800 esas medidas se conservan.
- [x] 3.2 Ajustar ajustes (nombre, cambiar CLABE, cerrar sesión) y «¡Ya quedó!» para 390 px: botón y monto dentro del ancho, controles de al menos 44 px. Verificar que no hay scroll horizontal.

## 4. Cobro

- [x] 4.1 Pulir cobro QR, mosaico y sin internet en 390 y 430: QR activo completo arriba del pliegue de 844 px, «Mejor cobrar en un solo pago» accesible y el botón de ajustes sin encimarse. Verificar que el apilado de 840 px se conserva y que en 1280×800 el QR sigue en su composición horizontal.

## 5. Verificación

- [x] 5.1 Correr `npm test` y `npm run build`, y tomar capturas Playwright a 390×844, 430×932 y 1280×800 de cada pantalla tocada, con emulador o mocks, revisando que nada se sale, no hay texto tapado ni scroll horizontal, y que la tablet se ve igual.
