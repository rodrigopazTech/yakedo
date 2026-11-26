## ADDED Requirements

### Requirement: Reparto exacto del ticket

Yakedo SHALL dividir el total en dos o más importes positivos de centavos enteros que sumen exactamente el ticket.

#### Scenario: Repartir y ajustar los importes

- **WHEN** se divide un ticket de 12200 centavos en tres pagos
- **THEN** los importes iniciales son 4067, 4067 y 4066
- **AND** al editar uno de los dos primeros el último absorbe la diferencia.

### Requirement: Cobro secuencial y recuperación

Yakedo SHALL emitir el QR por el importe de la parte pendiente y conservar cada confirmación en el mismo pedido.

#### Scenario: Recarga o vencimiento tras el primer pago

- **WHEN** se confirma el primer pago de diez centavos de un ticket de veinte y se recarga la página
- **THEN** la primera parte aparece pagada y se retoma la segunda
- **AND** si vence el QR se puede emitir otro para la misma parte.

### Requirement: Ticket consolidado e idempotencia

Yakedo SHALL cerrar el ticket cuando la suma confirmada cubra el total y contabilizar cada pago una sola vez.

#### Scenario: Reenvío del webhook

- **WHEN** llegan las dos confirmaciones de diez centavos y Pey reenvía una
- **THEN** Historial muestra un ticket pagado de veinte centavos, dos pagos CoDi y cero saldo pendiente.
