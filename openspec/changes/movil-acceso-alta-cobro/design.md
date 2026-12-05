## Context

Los estilos viven en un solo archivo, `src/estilos.css`. `.n-app` impone `min-width: 1280px`. El acceso es una fila: marca al 43.75% y formulario con `padding: 0 100px`, así que en 390 px solo se ve la marca y el formulario arranca cerca de 624 px. El alta usa una columna fija de 560 px y una tarjeta de 520 px. Ajustes ya es una columna de `min(680px, 100%)`, pero hereda el mínimo de `.n-app` cuando se pinta dentro de él; «¡Ya quedó!» es absoluto a todo el contenedor y su botón mide 420 px. El cobro QR, el mosaico y sin internet ya se apilan en `@media (max-width: 840px)` y sueltan el mínimo de `.n-app` solo si el contenedor tiene `.div-pantalla`, `.n-sin-red` o `.n-qr`.

## Goals / Non-Goals

**Goals:**

- Un solo corte de celular, `max-width: 840px`, alineado con el que ya existe.
- En ese corte, quitar el mínimo de 1280 px del contenedor de la app y apilar o fluidificar solo las pantallas del alcance.
- Conservar al píxel el layout de 1280×800: las reglas nuevas viven dentro del media query.

**Non-Goals:**

- Rediseñar venta, método de pago, efectivo, armar la división, historial o editar catálogo.
- Cambiar textos, lógica de Auth, Cloud Functions o Pey.

## Decisions

- El corte es `max-width: 840px`. Por debajo, `.n-app` pasa a `min-width: 0` y `overflow-x: hidden`. Por encima, incluso entre 841 y 1279, se conserva el mínimo de 1280 px para no mover la tablet ni el escritorio.
- El acceso y el alta pasan a columna: marca compacta arriba (menos padding, lema más chico, beneficios en fila o recortados en alto) y formulario al 100% con padding de 16 a 20 px. La tarjeta del alta usa `width: 100%` y `max-width: 520px`.
- Las casillas del SMS (64 px × 6 más huecos) no caben en 360 px. En el corte se reducen el ancho de cada casilla y el hueco, sin bajar de 44 px de alto.
- «¡Ya quedó!» limita el monto y el botón a `min(420px, 100%)` y permite scroll vertical si el alto no alcanza. El padding usa `max(16px, env(safe-area-inset-*))`.
- El QR activo cabe arriba del pliegue de 844 px: encabezado de un solo renglón, caja de QR de a lo más 220 px y el cuerpo alineado al inicio, no centrado en vertical. «Mejor cobrar en un solo pago» queda en el flujo, con alto de al menos 44 px. El botón de ajustes del cobro no usa posición que lo encime: se queda en el encabezado, a la derecha.
- En celular el encabezado de cobro QR, mosaico y sin internet es el componente `EncabezadoMovil` (clase `.encabezado-movil`): flecha de 44 px sin la palabra «Regresar», título y subtítulo en dos líneas, y la acción compacta en la misma fila. En tablet la etiqueta del botón sigue visible. El flujo de venta en celular puede reutilizar el componente o la clase.
- `html` recibe `viewport-fit=cover` solo si el `meta viewport` aún no lo trae, para que los insets de área segura tengan efecto. No se agregan dependencias.
- Las pantallas fuera de alcance no reciben reglas nuevas. Si el mínimo de `.n-app` se suelta en todo el contenedor, esas pantallas pueden desbordarse como hoy lo haría un ancho menor a 1280; no se les inventa un layout. Para no romperlas en tablet, el media query no reescribe sus medidas fijas (ticket de 400 px, panel de 480 px).

## Risks / Trade-offs

- [Soltar `min-width` en todo `.n-app` deja la venta angosta en un celular] → Aceptado: esa pantalla está fuera de alcance y no se rediseña. El corte no toca sus reglas.
- [Un QR de 220 px se lee peor que uno de 280] → En 390 px es la única forma de verlo completo arriba del pliegue junto con el monto. En tablet sigue en 280 px.
- [Las casillas más angostas cambian la medida táctil del código] → El alto se queda en al menos 44 px y el campo real sigue cubriendo la fila.

## Migration Plan

Solo CSS y, si falta, el `meta viewport`. No hay datos que migrar. Revertir el media query devuelve la tablet y el desborde de celular.

## Open Questions

Ninguna que cambie el alcance. Los frames de Diseño para venta, pago, efectivo, división, historial y catálogo siguen pendientes y no se improvisan.
