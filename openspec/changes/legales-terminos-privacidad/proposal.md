## Why

Quien entra a Yakedo ve «Términos» y «Aviso de privacidad», pero esos textos no llevan a ninguna página. Hace falta publicar ambos documentos antes de que alguien use la cuenta.

## What Changes

- Página pública `/terminos` con términos y condiciones en español mexicano.
- Página pública `/privacidad` con aviso de privacidad al estilo de la LFPDPPP.
- Enlaces desde el acceso y desde el pie de `/landing`.
- Sin cambio en Firebase Hosting: el rewrite SPA existente ya sirve esas rutas.

## Capabilities

### New Capabilities

- `paginas-legales`: páginas públicas de términos y aviso de privacidad, y los enlaces que llegan a ellas.

### Modified Capabilities

Ninguna. `openspec/specs` no tiene capacidades publicadas.

## Impact

Cambia el enrutado de la app web, el aviso del acceso y el pie de la landing. No cambia Auth, Firestore, Pey ni secretos.

Pregunta abierta: no hay domicilio del responsable. El aviso usa solo el nombre y el correo indicados.
