# Spec Delta

## ADDED Requirements

### Requirement: Salir del aviso al celular
En pedir el número, en el aviso enviado y al reenviar, la app SHALL mostrar un botón secundario «Cambiar método de pago» que regresa a la pantalla de método con el mismo ticket y el mismo total.

#### Scenario: Volver antes de enviar
- **GIVEN** el mismo ticket y su total en la pantalla para pedir el número
- **WHEN** el comercio toca «Cambiar método de pago»
- **THEN** ve otra vez «Efectivo» y «CoDi» con ese ticket y ese total, y no se crea un aviso

#### Scenario: Volver con el aviso ya enviado
- **GIVEN** un aviso enviado de ese ticket
- **WHEN** el comercio toca «Cambiar método de pago» en el aviso enviado o en reenviar
- **THEN** regresa a la pantalla de método con el mismo ticket y el mismo total

### Requirement: Vencer el aviso al cambiar de método
Al salir de un aviso vigente, Yakedo SHALL marcarlo vencido con la misma consulta `GET /transaction/:id` que usa el reloj al llegar a cero. No SHALL llamar un endpoint para cancelar el push.

#### Scenario: Pey todavía lo tiene pendiente
- **GIVEN** un aviso vigente cuyo `GET /transaction/:id` responde PENDING
- **WHEN** el comercio cambia de método
- **THEN** ese aviso queda vencido, el ticket sigue Pendiente y se puede cobrar con QR o en efectivo

#### Scenario: El aviso ya se pagó
- **GIVEN** un aviso vigente cuyo `GET /transaction/:id` responde PAID
- **WHEN** el comercio intenta cambiar de método
- **THEN** la venta se cierra con ese pago y no se abre otro cobro

### Requirement: Pago tardío de un aviso vencido
Un webhook del aviso que ya se marcó vencido SHALL registrarse como hoy se registra un cobro vencido: cierra la venta si el ticket sigue pendiente y queda como «Pago duplicado» si ya estaba pagado. El total del ticket SHALL contarse una sola vez.

#### Scenario: El aviso se paga y el ticket sigue abierto
- **GIVEN** un aviso marcado vencido y el ticket todavía Pendiente
- **WHEN** llega el webhook de ese aviso
- **THEN** el ticket pasa a Pagado una sola vez y el historial muestra ese intento como pagado

#### Scenario: Ya se cobró por otro medio
- **GIVEN** un ticket Pagado en efectivo o con otro cobro CoDi, cuyo aviso se marcó vencido
- **WHEN** llega el webhook de ese aviso
- **THEN** el ticket sigue Pagado con el mismo total, el segundo pago queda como «Pago duplicado» y el historial lo muestra con «Devuélvelo desde la app de tu banco.»

### Requirement: Cambiar el aviso de una parte
En una cuenta dividida, si una parte está en aviso, el comercio SHALL poder cambiar esa parte a QR CoDi o a efectivo sin mover las otras partes ni el total del ticket.

#### Scenario: Una parte en aviso
- **GIVEN** una cuenta dividida con una parte en aviso y las demás intactas
- **WHEN** el comercio toca «Cambiar método de pago» en esa parte
- **THEN** puede cobrar esa parte con QR o en efectivo por su mismo importe, y las otras partes no cambian

### Requirement: El aviso pesa menos que el QR y el efectivo
En la pantalla de método y en el QR, QR CoDi y efectivo SHALL ser las acciones principales. «Mandar aviso al celular» SHALL ser un enlace o botón de menos peso.

#### Scenario: Elegir cómo cobrar
- **WHEN** el comercio está en la pantalla de método o viendo el QR
- **THEN** ve «Efectivo» y el QR CoDi como acciones principales y «Mandar aviso al celular» como opción secundaria
