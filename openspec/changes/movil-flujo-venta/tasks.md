## 1. Textos y layout de celular

- [ ] 1.1 Cambiar `TEXTO_CODI_AYUDA` a «Tu cliente escanea el QR con la app de su banco.» y actualizar la prueba de `vistaCobrar`. Se verifica con `npm test`.
- [ ] 1.2 Agregar en el catálogo la fila de accesos y la barra inferior, y el ticket a pantalla completa, solo por debajo de 840 px. Se verifica que a 1280 px esas piezas sigan con `display: none` o fuera del flujo de tablet, con una prueba de CSS y el marcado.
- [ ] 1.3 Reacomodar método de pago, QR, hoja de ayuda, vencido, «¡Ya quedó!» y efectivo dentro de `max-width: 840px`, y dejar el aviso como enlace `¿No puede escanear?`. Se verifica con la prueba de layout y que `enviarAviso` siga en un solo lugar.

## 2. Verificación

- [ ] 2.1 Agregar pruebas del layout de celular (corte 840, barra, accesos, aviso oculto en el QR, hoja inferior). Se verifica con `npm test`.
- [ ] 2.2 Correr `npm run build` y la suite completa. Se verifica que el build y las pruebas terminen en cero.
- [ ] 2.3 Tomar capturas Playwright a 390×844 y 430×932 de las nueve pantallas, y a 1280×800 de catálogo, método de pago y QR. Se verifica que queden en los artifacts y que no haya scroll horizontal ni botones de menos de 44 px en el flujo de celular.
