## 1. Páginas públicas

- [x] 1.1 Publicar `/terminos` y `/privacidad` en español mexicano, con fecha 2 de diciembre de 2026, botón Regresar y los estilos existentes. Verificar con la prueba de rutas que se reconocen sin sesión.
- [x] 1.2 Enlazar «Términos» y «Aviso de privacidad» del acceso y del pie de `/landing` a `/terminos` y `/privacidad`. Verificar que esos `href` están en el código.

## 2. Integración

- [x] 2.1 Confirmar que el rewrite de Hosting sigue enviando `**` a `/index.html`, y correr `npm test` y `npm run build`. Verificar que ambos comandos terminan sin error.
