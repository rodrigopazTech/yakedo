## 1. Textos y layout de celular

- [x] 1.1 Cambiar `TEXTO_CODI_AYUDA` a «Tu cliente escanea el QR con la app de su banco.» y actualizar la prueba de `vistaCobrar`. Se verifica con `npm test`.
- [x] 1.2 Agregar en el catálogo la fila de accesos y la barra inferior, y el ticket a pantalla completa, solo por debajo de 840 px. Se verifica que a 1280 px esas piezas sigan con `display: none` o fuera del flujo de tablet, con una prueba de CSS y el marcado.
- [x] 1.3 Reacomodar método de pago, QR, hoja de ayuda, vencido, «¡Ya quedó!» y efectivo dentro de `max-width: 840px`, y dejar el aviso como enlace `¿No puede escanear?`. Se verifica con la prueba de layout y que `enviarAviso` siga en un solo lugar.

## 2. Verificación

- [x] 2.1 Agregar pruebas del layout de celular (corte 840, barra, accesos, aviso oculto en el QR, hoja inferior). Se verifica con `npm test`.
- [x] 2.2 Correr `npm run build` y la suite completa. Se verifica que el build y las pruebas terminen en cero.
- [x] 2.3 Tomar capturas Playwright a 390×844 y 430×932 de las nueve pantallas, y a 1280×800 de catálogo, método de pago y QR. Se verifica que queden en los artifacts y que no haya scroll horizontal ni botones de menos de 44 px en el flujo de celular.

## 3. Correcciones y cuenta dividida

- [x] 3.1 El QR de celular usa el mismo `QrCoDi` y el recuadro de 220 px del cobro del PR #18, sin encogerse, con el reloj justo debajo. Se verifica en la captura de 390×844 que el recuadro es cuadrado y completo.
- [x] 3.2 La fila de ayuda del banco queda con ícono a la izquierda, texto a la izquierda y chevron a la derecha. Los encabezados del flujo usan `EncabezadoMovil`. Los pasos del ticket comparten columna.
- [x] 3.3 En celular, la cuenta dividida muestra un QR a la vez y el historial usa filas de dos líneas sin chip de método. La tablet conserva el mosaico. Se verifica con capturas a 390, 430 y 1280.
