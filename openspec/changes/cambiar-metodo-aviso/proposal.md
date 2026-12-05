# Proposal

## Why

Una vez que el comercio manda el aviso CoDi al celular, solo puede reenviarlo. BBVA falla seguido con ese aviso y no hay forma de volver al QR ni al efectivo con el mismo ticket. El cobro sigue vigente en Pey: no existe un endpoint para cancelar el push.

## What Changes

- En pedir número, aviso enviado y reenviar, un botón secundario «Cambiar método de pago» regresa a la pantalla de método (QR CoDi o efectivo) con el mismo ticket y el mismo total.
- Al cambiar, el aviso vigente se marca vencido reusando la consulta `GET /transaction/:id` y el marcado de `vencerCobro` / `unificarCobro`. No se inventa un endpoint de cancelación.
- Si después llega el webhook de ese aviso, se registra como hoy: cierra la venta si sigue pendiente, o queda como «Pago duplicado» si ya se cobró por otro medio. El total del ticket no se suma dos veces y el historial muestra el intento.
- En la cuenta dividida, un pago que está en aviso puede cambiarse a QR o a efectivo de esa misma parte.
- En la pantalla de método y en el QR, lo principal sigue siendo QR CoDi y efectivo. «Mandar aviso al celular» queda como enlace de menos peso.

## Capabilities

### New Capabilities

Ninguna. El comportamiento pertenece al cobro CoDi que ya existe.

### Modified Capabilities

- `cobro-codi`: salir del aviso sin perder el ticket, vencer ese aviso con la consulta que ya usa el reloj, y no cobrar dos veces si el push se paga tarde. `openspec/specs` todavía no publica esta capacidad; el delta vive en este cambio.

## Impact

- Pantallas de cobro (método, QR y aviso) y la cuenta dividida.
- Callable nuevo para soltar el aviso, y el alta `crearCobroPn` cuando el aviso es de una parte.
- Hay que publicar Cloud Functions. El cliente no puede escribir cobros ni confirmaciones.
- Sin cambios de contrato con Pey: se siguen usando `POST /codi/pn` y `GET /transaction/:id`.
