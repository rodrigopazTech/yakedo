## Context

El núcleo de venta vive en `Nucleo`, `pantallas` de cobro y `estilos.css`. El cobro (crear QR, reloj, webhook, efectivo) ya está en esas piezas. `.n-app` exige `min-width: 1280px`. Hay un corte `max-width: 840px` para cuenta dividida, sin internet y el QR, que no cubre catálogo ni ticket.

## Goals / Non-Goals

**Goals:**

- Un solo layout de celular para el flujo de los nueve frames, activado con el corte de 840 px.
- Reusar componentes, textos y funciones de cobro.

**Non-Goals:**

- Rediseñar acceso, alta, ajustes o historial completo.
- Quitar el aviso al celular ni crear endpoints de Pey.
- Tocar el archivo de Figma.

## Decisions

1. El corte es `@media (max-width: 840px)`, el mismo que ya está en `estilos.css`. Dentro de ese corte, `.n-app` pierde el `min-width` de 1280. Por encima, las reglas nuevas no aplican.
2. El ticket de celular es el mismo `aside.n-ticket`. En celular arranca oculto y pasa a pantalla completa con la clase `n-ticket-abierto`, que pone «Ver ticket». No hay un segundo componente de ticket.
3. Catálogo, métodos, efectivo y «¡Ya quedó!» se reacomodan con CSS y un poco de marcado (fila de accesos, barra inferior, flecha del ticket). La fila de accesos y la barra inferior no se pintan en tablet (`display: none` fuera del corte).
4. En el QR, el formulario de aviso se oculta en celular salvo que se abra el enlace «¿No puede escanear?». La lógica de `enviarAviso` no se copia.
5. `DialogoAyuda` pasa a hoja inferior solo dentro del corte. Los textos salen de `vistaAyuda`, que ya coincide con el nodo 31:466.
6. `TEXTO_CODI_AYUDA` cambia en el dominio, así la tarjeta queda igual en celular y en tablet. Las otras frases parecidas (estado de la cuenta, ajustes) no son esa tarjeta y se quedan.

## Risks / Trade-offs

- [Otra rama quite el `min-width` con otras reglas] → El corte queda en 840 px y el `min-width: 0` solo vive en ese media query, para poder fusionar sin pelear el escritorio.
- [El frame 243:730 vuelve a mostrar «Dividir cuenta»] → En celular se ve ese botón y se oculta «Cobro libre» del ticket, porque ya está en la fila de accesos. En tablet siguen los dos.
- [La advertencia larga del QR no está en el frame 236:162] → Sigue en la pantalla, debajo de la indicación, porque la spec de cobro la exige. Puede hacer falta un poco de scroll vertical.
- [Las pastillas de acceso miden 40 px en Figma] → En código el mínimo es 44 px.

## Migration Plan

No hay datos que migrar. Si el layout de celular estorba, se revierten las reglas del media query y el texto de la tarjeta.

## Open Questions

Ninguna que cambie el spec. Las ramas `cambio/movil-acceso-alta-cobro` y `cambio/cambiar-metodo-aviso` no existen en `origin` al abrir este cambio.
