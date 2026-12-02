## Purpose

Tarjeta CoDi legible, Pendientes que se actualizan solos y un log del webhook para medir la espera.

## ADDED Requirements

### Requirement: Tarjeta CoDi

La ayuda de CoDi en el cobro y en el estado de cuenta activa SHALL ser «Tu cliente lo escanea desde la app de su banco.». La app SHALL NOT mostrar «Aviso al celular» ni «Le llega el cobro en la app de su banco». La insignia «Sin comisión» de la tarjeta CoDi SHALL tener padding 6px 12px, radio de píldora, fondo blanco y texto del color de marca, sobre la tarjeta azul.

#### Scenario: Cobro CoDi

- **WHEN** se muestra la tarjeta CoDi habilitada
- **THEN** la ayuda es «Tu cliente lo escanea desde la app de su banco.» y la insignia no queda pegada al borde

#### Scenario: Cuenta activa

- **WHEN** la cuenta ya está activa
- **THEN** el estado muestra «QR en pantalla» y no promete aviso al celular del cliente

### Requirement: Pendientes en vivo

El panel de pendientes SHALL escuchar con `onSnapshot` los pedidos en estado Pendiente. Por pedido SHALL leer como mucho el documento de `cobroActivoId`. SHALL NOT leer todos los cobros ni sus pagos para ese panel. Abrir el panel SHALL NOT volver a ejecutar la carga completa del historial.

#### Scenario: Llega un pago

- **WHEN** el pedido pendiente cambia de estado mientras el panel está abierto
- **THEN** el listener entrega la lista nueva sin que la persona vuelva a abrir el panel

### Requirement: Log del webhook

`webhookPey` SHALL registrar, sin cuerpo, firma, secreto ni datos personales, la hora de recepción en ISO, el header `webhook-timestamp`, el `datePaid` escalar del payload si existe, la duración hasta terminar el manejo y si hubo escritura. SHALL NOT configurar `minInstances`. El arranque en frío queda fuera de esa duración.

#### Scenario: Pago firmado

- **WHEN** llega un webhook POST con firma válida y `datePaid`
- **THEN** el log incluye `recibidoEn`, `webhookTimestamp`, `datePaid`, `duracionMs` y `escrito`, y no incluye el cuerpo ni el secreto

#### Scenario: Arranque en frío

- **WHEN** la función tiene `minInstances` en 0
- **THEN** este cambio no lo modifica
