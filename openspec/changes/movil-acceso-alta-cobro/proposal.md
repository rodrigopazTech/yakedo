## Why

Yakedo se diseñó para tablet horizontal de 1280×800. En el video del hackatón Rodrigo lo va a abrir como app de celular, y hoy el acceso, el alta y el cobro se salen del ancho: el contenedor exige 1280 px y el formulario queda fuera de la pantalla.

## What Changes

- La app admite celular de 360 a 430 px de ancho en las pantallas que ya se resuelven con CSS y layout, sin pantallas nuevas y sin cambiar los textos visibles.
- En anchos de celular (hasta 840 px, el mismo corte que ya usa el cobro QR y el mosaico) el contenedor deja de forzar `min-width: 1280px`. En tablet de 1280×800 el layout se queda igual.
- Acceso, alta con CLABE, estado de cuenta, ajustes y «¡Ya quedó!» se apilan o se vuelven fluidos. El cobro QR, el mosaico de cuenta dividida y la pantalla sin internet se pulen a 390 y 430.
- Los objetivos táctiles quedan en al menos 44 px, no hay scroll horizontal y se respeta `env(safe-area-inset-*)`.

## Capabilities

### New Capabilities

- `interfaz-celular`: layout de celular (360 a 430 px de ancho) para acceso, alta, estado de cuenta, ajustes, «¡Ya quedó!», cobro QR, mosaico de cuenta dividida y sin internet, sin alterar la tablet de 1280×800.

### Modified Capabilities

Ninguna. `openspec/specs` no tiene capacidades publicadas. El núcleo dejó el diseño para celular fuera de su alcance; este cambio lo cubre solo en las pantallas de CSS.

## Impact

Cambia `src/estilos.css` y, si hace falta para el área segura o un apilado, el marcado de esas pantallas. No cambia textos, Cloud Functions, endpoints de Pey, reglas de Firestore ni secretos. Quedan fuera la venta con catálogo y ticket, el método de pago, el efectivo, armar la división, el historial y editar el catálogo: no se rediseñan y no se deben romper.
