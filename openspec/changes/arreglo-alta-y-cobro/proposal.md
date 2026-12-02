## Why

El alta deja a la persona sin salida si falla el correo o si recarga en «Da de alta tu negocio». Un Google nuevo con el mismo correo pendiente duplica la cuenta. La tarjeta CoDi promete un aviso al celular que no existe y la insignia «Sin comisión» va pegada al borde. Pendientes no se entera solo de un cobro, y el pago del QR tarda el arranque en frío de la función.

## What Changes

- Quitar de la app la promesa de aviso CoDi al celular del cliente. La ayuda de CoDi queda en «Tu cliente lo escanea desde la app de su banco.».
- La insignia «Sin comisión» de la tarjeta CoDi lleva padding 6px 12px, radio 999 y contraste blanco sobre azul.
- En correo, confirma correo, alta, estado y la carga del negocio hay «Cerrar sesión». «Entendido» cierra el error de correo sin guardarlo. «Cambiar correo» regresa al paso del correo.
- Un correo pedido desde el teléfono se anota en `correosPendientes/{sha256}`. Si un Google nuevo, sin negocio, entra con ese correo, se borra ese usuario de Google, se cierra la sesión y se muestra el diálogo propuesto «Confirma tu correo».
- Pendientes escucha con `onSnapshot` los pedidos en estado Pendiente y, como mucho, el cobro activo. El panel ya no relanza la cascada al abrirse.
- `webhookPey` escribe un log de tiempos. No se pone `minInstances`.
- `auth.languageCode = "es-419"` para que los correos de Firebase salgan en español.

## Capabilities

### New Capabilities

- `alta-salida-y-correo`: salida del alta, correo pendiente frente a Google y correos en español.
- `cobro-latencia`: insignia CoDi, Pendientes en vivo y log de tiempos del webhook.

### Modified Capabilities

Ninguna. `openspec/specs` no tiene capacidades publicadas.

## Impact

Hacen falta el deploy de Cloud Functions (callables nuevas y el log del webhook) y el de reglas (`correosPendientes` cerrado al cliente), más Hosting para el cliente. `WEB_API_KEY` queda vacía hasta que Rodrigo ponga la web API key pública; sin ella el reenvío responde que no se pudo. No se agregan endpoints de Pey ni `minInstances`.
