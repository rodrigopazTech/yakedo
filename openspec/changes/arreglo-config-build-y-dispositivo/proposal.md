## Why

Un build de producción salió sin las variables `VITE_FIREBASE_*`. El acceso por SMS y por Google dejó de funcionar, y varios textos todavía dicen «tablet».

## What Changes

- El build de producción falla, con un mensaje en español, si falta alguna de las seis variables web de Firebase.
- En el acceso y en la venta, los textos visibles dicen «dispositivo» en lugar de «tablet». La landing dice «tu tablet, celular o computadora» y conserva el alt de la foto con tablet.
- Un fallo `auth/network-request-failed` en Google o en el SMS muestra el texto de internet. Cualquier otro error de esos catch muestra el texto genérico que ya existía.
- «Confirmar» en «¿Es tu correo?» manda el enlace con `verifyBeforeUpdateEmail` (la protección de enumeración de correos rechaza `updateEmail`) y deja entrar con el correo pendiente de confirmar.

## Capabilities

### New Capabilities

- `config-build-y-dispositivo`: chequeo del build de producción y textos de dispositivo.

### Modified Capabilities

Ninguna. `openspec/specs` no tiene capacidades publicadas.

## Impact

Cambia el build de Vite, los textos de acceso, venta y landing, y el manejo de errores de Auth. Confirmar el correo usa el enlace de Firebase hacia `https://yakedo-pos.web.app/`. No cambia reglas de Firestore, Pey ni secretos. `.env.example` ya tenía los nombres con valores vacíos; no se agregan valores reales.
