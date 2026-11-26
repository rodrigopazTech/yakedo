## Why

Dos personas deben poder pagar sus partes por CoDi sin convertir la venta en dos tickets. La demo parte de dos productos de $0.10 MXN.

## What Changes

- Entrada «Dividir cuenta» desde el ticket de venta.
- Reparto por monto con partes iguales editables y ajuste del último pago.
- Un QR por parte, recuperación del progreso al recargar y ticket consolidado en Historial.

## Capabilities

### New Capabilities

- `cuenta-dividida` cubre el reparto y la confirmación secuencial de pagos por QR.

### Modified Capabilities

Ninguna especificación principal publicada requiere cambios.

## Impact

El cambio amplía el pedido, el callable de QR, la transacción del webhook, las reglas y los totales diarios. ROD-379 y la preparación del negocio de los jueces se gestionan por separado.
