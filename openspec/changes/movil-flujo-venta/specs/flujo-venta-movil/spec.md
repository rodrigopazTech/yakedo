## Purpose

Define cómo se ve y se recorre el flujo de venta en un celular de 360 a 430 px de ancho, reusando la lógica de cobro de la tablet, y fija el texto de la tarjeta CoDi en ambos tamaños.

## ADDED Requirements

### Requirement: El celular usa el flujo de venta de la tablet

Con un ancho de a lo más 840 px, Yakedo SHALL mostrar el flujo de venta en una columna, con los mismos textos de la tablet. A 1280×800 el layout de tablet SHALL permanecer.

#### Scenario: Catálogo con accesos y barra de ticket

- **WHEN** el celular muestra el catálogo y el ticket tiene productos
- **THEN** el encabezado lleva el logo y buscar
- **AND** una fila ofrece «Pendientes» con contador, «Historial» y «Cobro libre»
- **AND** una barra inferior muestra las piezas, «Ver ticket», el total y el botón de cobrar

#### Scenario: Ticket a pantalla completa

- **WHEN** el comercio toca «Ver ticket»
- **THEN** el ticket ocupa la pantalla, el encabezado solo lleva la flecha de regreso junto a «Ticket actual» y «Vaciar», y el pie ofrece el total y cobrar

#### Scenario: La tablet no se mueve

- **WHEN** el ancho es 1280 px
- **THEN** el catálogo y el ticket siguen lado a lado y los encabezados de tablet conservan sus acciones

### Requirement: Cobro en celular

En celular, elegir cobrar SHALL abrir el método de pago a pantalla completa, con «Efectivo» y «CoDi», y el mismo reloj, QR y cierre que ya usa la tablet.

#### Scenario: Texto de la tarjeta CoDi

- **WHEN** se muestra la tarjeta CoDi, en celular o en tablet, y la cuenta puede cobrar
- **THEN** el texto es «Tu cliente escanea el QR con la app de su banco.»

#### Scenario: Generando QR

- **WHEN** el cobro CoDi se está creando
- **THEN** la tarjeta CoDi muestra «Generando QR…» y no se dibuja un QR todavía

#### Scenario: QR esperando pago

- **WHEN** el QR está esperando el pago en celular
- **THEN** se ven «Cobro con CoDi», «Total a pagar», el QR, «¿Qué bancos sirven?» y la ayuda del banco
- **AND** el botón «Enviar aviso» no está en esa pantalla

#### Scenario: Aviso como enlace secundario

- **WHEN** el código de celular necesita mandar el aviso
- **THEN** el aviso sigue disponible como enlace de poco peso, fuera de la pantalla principal del QR

#### Scenario: Ayuda del banco

- **WHEN** el comercio abre la ayuda por error en el banco
- **THEN** aparece una hoja inferior con «¿Su banco le dijo “Operación no realizada”?», los tres pasos ya definidos, «Mejor cobrar en efectivo» y «Volver al QR»

#### Scenario: Cobro vencido

- **WHEN** el reloj llega a cero
- **THEN** el celular muestra «El cobro venció», «Cobrar otra vez» y «Cobrar en efectivo»

#### Scenario: Ya quedó y efectivo

- **WHEN** el pago se confirma
- **THEN** se muestra «¡Ya quedó!» y «Nueva venta»
- **AND** el efectivo sigue pidiendo el monto, los atajos, el cambio y la confirmación con los textos de la tablet

### Requirement: Encabezados de celular

Los encabezados de las pantallas de cobro en celular SHALL mostrar solo la flecha de regreso, sin la etiqueta de texto que usa la tablet.

#### Scenario: Regresar

- **WHEN** una pantalla de cobro se ve en celular
- **THEN** el control de regreso es la flecha y mide al menos 44 px
