## Purpose

Publica los términos y el aviso de privacidad de Yakedo para quien entra o visita la landing, sin pedir sesión.

## ADDED Requirements

### Requirement: Página de términos

Yakedo SHALL mostrar en `/terminos` términos y condiciones en español mexicano, sin sesión, con botón para regresar y fecha de actualización del 2 de diciembre de 2026.

#### Scenario: Visita pública

- **WHEN** alguien abre `/terminos` sin haber iniciado sesión
- **THEN** ve los términos, la fecha de actualización y un botón para regresar

### Requirement: Aviso de privacidad

Yakedo SHALL mostrar en `/privacidad` un aviso de privacidad con responsable, datos que se recaban, finalidades, transferencias, derechos ARCO, cambios al aviso y fecha de actualización del 2 de diciembre de 2026.

#### Scenario: Datos del responsable

- **WHEN** alguien abre `/privacidad`
- **THEN** el aviso nombra a Rodrigo Cristóbal Paz Jiménez y el correo contactorodrigopaz@gmail.com

### Requirement: Descripción fiel del servicio

Las páginas SHALL describir el punto de venta web gratuito, el acceso por SMS y por Google con Firebase Authentication, y que Firebase guarda los datos del negocio, el catálogo, las ventas, los tickets y la CLABE para recibir pagos.

#### Scenario: Datos que se nombran

- **WHEN** se leen las páginas
- **THEN** mencionan el acceso por número de teléfono y Google, y la CLABE guardada para recibir pagos

### Requirement: Cobro CoDi sin custodia

Las páginas SHALL decir que el cobro CoDi se genera por la API de Pey, que Pey procesa el cobro, que el dinero va a la cuenta del comercio y que Yakedo no custodia fondos.

#### Scenario: Destino del dinero

- **WHEN** se lee cómo se cobra con CoDi
- **THEN** queda claro que Pey procesa el cobro y que Yakedo no custodia fondos

### Requirement: Sin aval ni promesa de disponibilidad

Las páginas SHALL decir que el proyecto está en etapa de hackatón. SHALL abstenerse de prometer disponibilidad y de afirmar que Pey, Banxico o CoDi respaldan, avalan o certifican a Yakedo.

#### Scenario: Lectura de los límites

- **WHEN** se leen las páginas
- **THEN** no prometen que el servicio esté disponible ni presentan un respaldo de Pey, Banxico o CoDi

### Requirement: Enlaces existentes

Yakedo SHALL enlazar los textos «Términos» y «Aviso de privacidad» del acceso y de la landing a `/terminos` y `/privacidad`.

#### Scenario: Desde el acceso

- **WHEN** la pantalla de acceso muestra «Términos» y «Aviso de privacidad»
- **THEN** esos textos llevan a `/terminos` y `/privacidad`

#### Scenario: Desde la landing

- **WHEN** alguien está en `/landing`
- **THEN** puede abrir las mismas dos rutas desde el pie

### Requirement: Rutas en Hosting

Firebase Hosting SHALL entregar `/terminos` y `/privacidad` con el rewrite de la aplicación de una sola página ya existente.

#### Scenario: Recarga directa

- **WHEN** Hosting recibe `/terminos` o `/privacidad`
- **THEN** responde con `index.html` y la app muestra la página correspondiente

### Requirement: Tablet horizontal y móvil

Las páginas SHALL leerse en tablet horizontal y en móvil, con el botón de regresar visible, usando los estilos ya existentes.

#### Scenario: Pantalla angosta

- **WHEN** se abre una página legal en móvil
- **THEN** el texto cabe en el ancho y el botón de regresar sigue visible
