# Spec Delta

## Purpose

La interfaz de Yakedo se puede usar en un celular de 360 a 430 px de ancho en las pantallas que ya se arman con CSS, sin cambiar la tablet horizontal de 1280×800.

## ADDED Requirements

### Requirement: Ancho de celular

En un viewport de 360 a 430 px de ancho, la app SHALL mostrar completas, sin scroll horizontal, estas pantallas: bienvenida del acceso (SMS o Google), número, código SMS con sus errores, correo, confirmar correo, alta con CLABE válida y con errores, estado de cuenta pendiente, activa y con error, ajustes (nombre, cambiar CLABE y cerrar sesión), «¡Ya quedó!», cobro QR, mosaico de cuenta dividida y sin internet. SHALL NOT crear pantallas nuevas para ese ancho.

#### Scenario: Celular de 390

- **WHEN** se abre cualquiera de esas pantallas en un viewport de 390×844
- **THEN** el contenido cabe en el ancho, no hay scroll horizontal y los textos visibles siguen igual

#### Scenario: Celular de 430

- **WHEN** se abre cualquiera de esas pantallas en un viewport de 430×932
- **THEN** el contenido cabe en el ancho y no hay scroll horizontal

### Requirement: La tablet no cambia

En un viewport de 1280×800 la app SHALL conservar el layout horizontal actual. El mínimo de 1280 px SHALL aplicar solo cuando el ancho es mayor que el corte de celular de 840 px. En 840 px o menos, ese mínimo SHALL NOT forzar desborde.

#### Scenario: Tablet horizontal

- **WHEN** se abre la app en 1280×800
- **THEN** el acceso sigue en dos columnas, el alta conserva su columna de marca y su tarjeta, y el cobro conserva su composición horizontal

#### Scenario: Corte de celular

- **WHEN** el ancho es de 840 px o menos
- **THEN** el contenedor de la app no impone 1280 px de ancho mínimo

### Requirement: Acceso apilado

En celular, el acceso SHALL apilar una marca compacta arriba y el formulario a todo el ancho, con padding de 16 a 20 px. Eso cubre la bienvenida, el número, el código SMS (incluido el error de código incorrecto, el de código vencido y la espera para pedir otro), el correo y confirmar correo.

#### Scenario: Bienvenida en 390

- **WHEN** se muestra la bienvenida en 390 px de ancho
- **THEN** la marca queda arriba, el formulario ocupa el ancho con padding de 16 a 20 px y se ven «Entrar con tu número» y «Continuar con Google»

#### Scenario: Errores del código

- **WHEN** el código SMS es incorrecto o ya venció en un celular de 360 a 430 px
- **THEN** el aviso de error se lee completo dentro del formulario, sin salirse del ancho

### Requirement: Alta y estado fluidos

En celular, el alta con CLABE y el estado de cuenta SHALL usar el ancho disponible en lugar de una columna fija de 560 px y una tarjeta fija de 520 px. La CLABE válida, sus errores, y los estados pendiente, activa y error SHALL seguir visibles.

#### Scenario: CLABE con error

- **WHEN** el alta muestra un error de CLABE en 390 px de ancho
- **THEN** el formulario y el aviso caben en el ancho y la marca, si se muestra, queda arriba y compacta

#### Scenario: Cuenta activa

- **WHEN** el estado de cuenta está activa en 430 px de ancho
- **THEN** la pastilla, los datos y la acción principal se leen sin desborde horizontal

### Requirement: Ajustes y ya quedó

En celular, ajustes SHALL mostrar el nombre, cambiar CLABE y cerrar sesión dentro del ancho, con padding de 16 a 20 px. «¡Ya quedó!» SHALL mostrar el monto y su acción principal sin salirse del recuadro.

#### Scenario: Ajustes en 390

- **WHEN** se abre ajustes en 390×844
- **THEN** se pueden alcanzar el nombre, cambiar CLABE y cerrar sesión sin scroll horizontal

#### Scenario: Ya quedó

- **WHEN** se muestra «¡Ya quedó!» en 390 px de ancho
- **THEN** el título, el monto y el botón principal caben en el ancho

### Requirement: Cobro ya apilado, pulido en celular

El cobro QR, el mosaico de cuenta dividida y la pantalla sin internet SHALL seguir apilándose desde 840 px. En 390 y 430 px, el QR activo SHALL verse completo arriba del pliegue, «Mejor cobrar en un solo pago» SHALL quedar accesible y el botón de ajustes SHALL NOT encimarse con otro control.

#### Scenario: QR arriba del pliegue

- **WHEN** hay un cobro QR activo en 390×844
- **THEN** el código se ve completo sin bajar la página

#### Scenario: Un solo pago y ajustes

- **WHEN** el mosaico de cuenta dividida se muestra en 430×932
- **THEN** se puede tocar «Mejor cobrar en un solo pago» y el botón de ajustes no tapa ese control ni el QR

### Requirement: Toque, scroll y área segura

En esas pantallas de celular, cada control que se toca SHALL medir al menos 44 px en su lado más corto. SHALL NOT haber scroll horizontal. El padding SHALL respetar `env(safe-area-inset-*)`.

#### Scenario: Objetivo táctil

- **WHEN** se mide un botón de esas pantallas en 360 px de ancho
- **THEN** su alto o su ancho, el que sea el lado corto, es de al menos 44 px

#### Scenario: Área segura

- **WHEN** el dispositivo reporta un inset de área segura
- **THEN** el contenido de esas pantallas no queda debajo de ese inset

### Requirement: Pantallas fuera de este cambio

La venta con catálogo y ticket, el método de pago, el efectivo, armar la división, el historial y editar el catálogo SHALL conservar su layout de tablet. Este cambio SHALL NOT rediseñarlas.

#### Scenario: Venta en celular

- **WHEN** se abre la venta con catálogo en un ancho menor a 840 px
- **THEN** no hay un layout nuevo de celular para esa pantalla
