## Context

El ticket ya contiene los artículos y el total en centavos. El webhook firmado y la consulta de respaldo ya comparten la transacción que registra cada pago.

## Goals / Non-Goals

La demo cubre el reparto por monto y el pago por QR de todas las partes. El reparto por productos, los avisos y los pagos mixtos del prototipo quedan fuera de este cambio.

## Decisions

- Guardar los importes al crear un único pedido. La asignación de centavos residuales sigue el orden de las partes y el último importe absorbe las ediciones.
- Usar el índice de la parte y el identificador único del intento. El servidor comprueba el reparto, calcula el importe, reutiliza el QR activo y comprueba de nuevo la parte al guardar el intento.
- Registrar la confirmación y el estado del pedido en la misma transacción. Un reenvío con el mismo identificador de evento o transacción conserva el saldo. Un pago distinto de una parte cubierta sigue el tratamiento existente de pago duplicado.
- Recuperar el pedido desde Firestore. La pestaña guarda su identificador para regresar después de una recarga. Pendientes permite retomar desde otra sesión.
- Sumar los ingresos CoDi en la fecha de cada confirmación y registrar la venta una vez en la fecha de cierre.

## Risks / Trade-offs

La integración usa las respuestas simuladas de Pey para las pruebas. La prestación depende de que el negocio tenga CoDi activo. La emisión de un QR externo y su persistencia en Firestore son operaciones separadas. Se muestra el código después de guardar e identificar el intento.

## Referencia visual

El frame 154:4972 sitúa la acción junto a «Cobro libre». Los frames 137:18933 y 137:18981 utilizan un panel derecho de 400 px en la tablet de 1280 px. El frame 137:19044 centra el recibo de 560 px. Las capturas de esta carpeta muestran la venta de $0.20 MXN en dos partes. El número del ticket se asigna al empezar a cobrar.

## Verificación de la demo

El recorrido en Chrome a 1280 × 800 usó Auth y Firestore en emuladores, la pantalla real de venta y el generador de QR con respuestas de Pey simuladas. Las confirmaciones entraron por el procesador del webhook. Se comprobó que el segundo QR conservaba su identificador después de recargar. Tras acelerar su reloj y recibir un estado vencido, se reintentó únicamente esa parte. El historial terminó con dos pagos CoDi, $0.20 vendido y un ticket.

| Pantalla | Referencia | Evidencia |
| --- | --- | --- |
| Ticket actual | 154:4972 | [Entrada junto a Cobro libre](capturas/01-ticket.png) |
| Dividir por monto | 137:18933 | [Importes editables y resumen](capturas/02-dividir-por-monto.png) |
| Pago intermedio | 137:18981 | [QR del pago 2 y saldo de $0.10](capturas/03-segundo-pago.png) |
| Cuenta completa | 137:19044 | [Ticket con las dos confirmaciones](capturas/04-ticket-consolidado.png) |
| Historial | Flujo existente | [Detalle y totales](capturas/05-historial.png) |

Se revisaron el ancho del resumen lateral, la jerarquía de los importes, el temporizador, las pastillas de estado y la alineación de las acciones. La demo usa dos partes y productos de prueba sin foto. La captura de Figma ilustra tres pagos y contempla acciones de efectivo y aviso adicionales.

La suite de 89 pruebas se ejecuta con `npm test`. El proyecto usa los puertos locales de emuladores definidos en `firebase.json`. También se verificaron `npm run lint`, `npm run build` y `openspec validate cuenta-dividida --strict`.
