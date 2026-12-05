# Design

## Context

El aviso usa `POST /codi/pn` y el documento `cobrosPn`. Al reenviar, el intento anterior queda `abandonado` y su pago no cierra el ticket (`no-esperado`). El reloj, en cambio, consulta `GET /transaction/:id` y, si sigue pendiente, marca el cobro `vencido` con `marcarCobroVencido`. `unificarCobro` hace lo mismo sobre los cobros vigentes y limpia `cobroActivoId`.

Un cobro `vencido` con el ticket todavía Pendiente se paga normal si llega el webhook. Si el ticket ya está Pagado, ese pago queda `duplicado` y el total no cambia. El historial ya etiqueta ese intento como «Pago duplicado».

Pey no ofrece cancelar el push. Marcar vencido en Yakedo no impide que el banco lo cobre mientras siga vigente allá.

## Goals / Non-Goals

**Goals:**

- Reusar `consultarAviso` (la misma rama que `vencerReloj`) para soltar el aviso antes de que el reloj llegue a cero, y limpiar `cobroActivoId` como ya hace `fijarPlan`.
- Dejar el QR y el efectivo disponibles para el mismo ticket, y para una sola parte si la cuenta está dividida.
- Si el aviso vencido se paga tarde, no sumar el ticket dos veces y mostrarlo en el historial.

**Non-Goals:**

- Un endpoint nuevo de Pey, o dejar de aceptar el webhook.
- Rediseñar el CSS global del cobro. Los estilos nuevos viven junto a las pantallas del aviso.

## Decisions

- Callable `cambiarMetodoAviso`. Consulta la transacción y, si está PAID, aplica el pago con la misma resolución del reloj. Si no, marca vencido y suelta el cobro activo. No se duplica el cuerpo de `consultarAviso`.
- El alta del aviso acepta `parte` en una cuenta dividida y solo abandona los intentos de esa parte. El importe sale de `montos[parte]`, no del cliente.
- El efectivo de una parte se anota en una función, porque las reglas impiden que el cliente escriba `confirmaciones`. Una confirmación en efectivo no suma como CoDi.
- «Mandar aviso al celular» no crea un QR. El formulario, el aviso enviado y el reenvío muestran «Cambiar método de pago» como botón secundario.
- Mientras el comercio está en método, QR o efectivo, la tablet escucha el pedido. Si el aviso tardío lo deja Pagado, la pantalla pasa a «¡Ya quedó!» y no deja cobrar otra vez.

## Risks / Trade-offs

- [El push sigue cobrable en el banco] → Si el comercio ya cobró por otro medio, el webhook queda «Pago duplicado», el total no cambia y el historial pide devolverlo. Si el ticket sigue abierto, ese pago lo cierra una sola vez.
- [El comercio está en un QR nuevo cuando llega el aviso viejo] → La escucha del pedido cierra la pantalla. Un segundo pago de ese QR nuevo también queda duplicado.
- [Efectivo y webhook al mismo tiempo] → La transacción de efectivo responde «ya-pagado» si el aviso ganó la carrera.

## Migration Plan

Publicar Cloud Functions antes que el cliente que llama `cambiarMetodoAviso`. Si se revierte el cliente, el aviso vuelve a quedarse sin salida; los cobros ya vencidos siguen resolviéndose con el webhook actual.

## Open Questions

Ninguna que cambie el comportamiento acordado. El texto «Mandar aviso al celular» sale de esta petición; no está en un frame de Figma.
