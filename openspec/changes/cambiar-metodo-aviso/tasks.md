# Tasks

## 1. Soltar el aviso

- [x] 1.1 Reusar la consulta del reloj para marcar vencido el aviso vigente, limpiar el cobro activo y permitir otro QR o efectivo. Verificación: pruebas de cambio de método, de aviso ya pagado y de que no se llama un endpoint distinto de `GET /transaction/:id`.
- [x] 1.2 Registrar el webhook tardío como hoy: cierra el ticket pendiente una vez, o queda «Pago duplicado» si ya estaba pagado, visible en el historial. Verificación: pruebas del pago tardío y de la etiqueta del intento.

## 2. Cuenta dividida

- [x] 2.1 Aceptar el aviso de una parte y poder cambiar esa parte a QR o a efectivo sin tocar las demás. Verificación: prueba de la parte en aviso, del QR siguiente y del efectivo de esa parte.

## 3. Pantallas

- [x] 3.1 Botón secundario «Cambiar método de pago» en pedir número, aviso enviado y reenviar, y enlace «Mandar aviso al celular» de menos peso en el método y en el QR. Verificación: el texto está en la pantalla y los estilos nuevos quedan junto al aviso.
- [x] 3.2 La misma salida dentro de la cuenta dividida, y la tablet no cobra otra vez si el aviso tardío cierra el ticket. Verificación: la pantalla de la parte ofrece QR y efectivo, y un pedido que pasa a Pagado sale del cobro.

## 4. Cierre

- [x] 4.1 `npm run build`, la suite completa y `openspec validate cambiar-metodo-aviso --strict`. Verificación: los tres comandos terminan bien.
- [x] 4.2 Capturas Playwright a 1280×800 y 390×844 del aviso con el botón, del regreso al método y del QR. Verificación: archivos en artifacts, sin elementos encimados ni fuera de su recuadro.
