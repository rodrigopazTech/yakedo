## Context

Vite inyecta `VITE_FIREBASE_*` al compilar. Si faltan, el JS publicado arranca sin configuración y Auth no entra. Las pruebas y `vite` en desarrollo usan emuladores y no deben exigir esas variables.

## Goals / Non-Goals

**Goals:**

- Impedir un build de producción sin las seis variables, con el nombre de cada una que falte.
- Decir «dispositivo» en los textos que ve la persona.
- Separar falta de internet de los demás fallos de Google y de SMS, sin redactar textos nuevos.

**Non-Goals:**

- No se rota ni se documenta una llave real.
- No se cambian comentarios de código ni el diseño de Figma.
- No se altera el flujo cuando la persona cierra la ventana de Google.

## Decisions

1. Plugin de Vite con `apply: "build"` que solo revisa `mode === "production"`. Así `npm test`, `npm run dev` y los emuladores no pasan por el chequeo.
2. Una variable cuenta como presente solo si, ya sin espacios, tiene texto. El mensaje nombra las que faltan.
3. `auth/network-request-failed` abre el diálogo «Se necesita internet». El resto de esos catch usa «No se pudo enviar el código. Intenta otra vez.» o «No se pudo verificar el código. Intenta otra vez.», según la operación. Cerrar el popup de Google sigue sin mensaje.
4. Con `enableImprovedEmailPrivacy`, `updateEmail` responde `auth/operation-not-allowed`. Confirmar el correo llama a `verifyBeforeUpdateEmail` con `url` `https://yakedo-pos.web.app/`. El correo no cambia hasta que la persona abre el enlace; mientras tanto la sesión sigue con ese correo pendiente y la entrada no se detiene. `auth/email-already-in-use` sigue borrando la sesión nueva. Un error que no es de red muestra «No se pudo guardar el correo. Intenta otra vez.», no el texto del código SMS ni el de internet.

## Risks / Trade-offs

- Un build de producción en CI sin las variables ahora falla a propósito. Hay que definirlas en el entorno, no en el repositorio.
- El fallo genérico de Google reutiliza el texto de verificación del código, porque no hay otra frase genérica aprobada.
