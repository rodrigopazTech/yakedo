## Why

Rodrigo presenta Yakedo como app de celular en el video del hackatón (entrega el 12 de diciembre). El punto de venta está armado para tablet horizontal de 1280×800 y en un ancho de 360 a 430 px el flujo de venta no cabe: el ticket queda al lado del catálogo y el cobro se parte.

## What Changes

- El mismo flujo de venta (catálogo, ticket, método de pago, QR, vencido, cierre y efectivo) usa el layout de los frames de celular cuando el ancho es de a lo más 840 px.
- La tablet a 1280×800 conserva su layout.
- La tarjeta CoDi, en celular y en tablet, dice «Tu cliente escanea el QR con la app de su banco.»
- En el QR de celular no aparece el botón de enviar aviso. El aviso al celular sigue existiendo como enlace de poco peso.
- La ayuda por error del banco se presenta como hoja inferior, con los textos que ya usa la tablet.

## Capabilities

### New Capabilities

- `flujo-venta-movil`: layout de celular del flujo de venta, sin duplicar la lógica de cobro, y el texto de la tarjeta CoDi.

### Modified Capabilities

Ninguna. `openspec/specs` no tiene capacidades publicadas.

## Impact

Afecta el CSS del núcleo de venta, el marcado de catálogo, ticket, cobro y QR, y el texto `TEXTO_CODI_AYUDA`. No cambia Cloud Functions, endpoints de Pey ni el reloj del cobro. Las ramas `cambio/movil-acceso-alta-cobro` y `cambio/cambiar-metodo-aviso` no están en el remoto; el corte de celular queda en `max-width: 840px`, que ya usa el CSS de cuenta dividida y sin internet.
