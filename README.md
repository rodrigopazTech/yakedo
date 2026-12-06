# Yakedo

Yakedo es un punto de venta web gratuito para comercios de México. Cobra con CoDi, sin comisión por transacción, a través de la API de Pey, y también en efectivo.

Es una aplicación web (React, Vite y TypeScript, con Firebase), pensada primero para escritorio y tablet horizontal. Este repositorio es público: no debe contener secretos ni variables de entorno con valores reales.

La spec aprobada del núcleo está en [`openspec/changes/nucleo-yakedo`](openspec/changes/nucleo-yakedo). Rodrigo la aprobó el 21 de noviembre de 2026 a las 23:13 (America/Mexico_City).

## Decisión de Stack y Justificación

* **App Web (React 19 + Vite + TypeScript):** Se optó por una aplicación web responsiva diseñada primero para tablet horizontal y escritorio, descartando Capacitor/APK nativo. Esto garantiza que los jueces del Hackatón México y cualquier usuario puedan acceder a la demo de inmediato mediante una URL pública sin fricciones de instalación o firmas de binarios.
* **Firebase (BaaS y Serverless):**
  * **Auth:** Autenticación por SMS (teléfono a 10 dígitos) y acceso con Google. *Nota:* Para el entorno de producción, el envío de SMS reales requiere una cuenta con plan Blaze (pago por uso) en Firebase. En desarrollo local, el emulador simula los códigos sin costo.
  * **Firestore:** Base de datos NoSQL en tiempo real con aislamiento de datos por negocio (`/negocios/{negocioId}`) asegurado mediante reglas de seguridad.
  * **Cloud Functions:** Backend serverless en Node.js que actúa como intermediario seguro con la API de Pey, protegiendo las credenciales (`PEY_API_KEY`, `PEY_WEBHOOK_SECRET`) fuera del alcance del navegador.
  * **Firebase Storage:** Almacenamiento seguro de fotografías del catálogo de productos.
  * **Firebase Hosting:** Distribución global de la SPA estática mediante CDN.

## Requisitos

- Node.js 22 o posterior
- npm
- Java 21 o posterior (lo usan los emuladores de Firestore y de Storage)

La CLI de Firebase queda instalada como dependencia de desarrollo. El proyecto por defecto es `yakedo-pos` (`.firebaserc`).

## Instalar

```bash
npm install
npm install --prefix functions
```

## Variables

Copia `.env.example` a `.env.local` y llena la configuración web de Firebase en tu máquina. Los seis valores `VITE_` salen de la consola de Firebase del proyecto `yakedo-pos`. Sin ese archivo la pantalla de prueba igual abre: el cliente solo inicia Firebase cuando los seis están presentes.

```bash
cp .env.example .env.local
```

La llave de Pey (`PEY_API_KEY`) y el secreto del webhook (`PEY_WEBHOOK_SECRET`) se guardan en Firebase Secret Manager. En el repositorio solo aparecen los nombres.

```bash
firebase functions:secrets:set PEY_API_KEY
firebase functions:secrets:set PEY_WEBHOOK_SECRET
```

## Desarrollo

```bash
npm run dev
```

Abre el acceso en `http://127.0.0.1:5173`: bienvenida, teléfono, código SMS, Google y Ajustes. La paleta y Plus Jakarta Sans siguen en `src/estilos.css`.

Con `.env.local` completo, `npm run dev` conecta Auth, Firestore, Functions y Storage a los emuladores de `127.0.0.1`.

## Emuladores

Compila primero, porque Hosting sirve la carpeta `dist`:

```bash
npm run build
npm run emuladores
```

| Servicio   | Dirección              |
| ---------- | ---------------------- |
| Interfaz   | http://127.0.0.1:4000  |
| Hosting    | http://127.0.0.1:5002  |
| Functions  | http://127.0.0.1:5001  |
| Firestore  | 127.0.0.1:8080         |
| Auth       | 127.0.0.1:9099         |
| Storage    | 127.0.0.1:9199         |

Hosting reescribe todas las rutas a `index.html` (SPA). Las reglas de Firestore y de Storage aíslan los datos por comercio.

## Compilar

```bash
npm run build
```

Compila la web (`tsc` y Vite) y las Cloud Functions (`functions/`, salida en `functions/lib`, ignorada por git).

## Publicación (Firebase Hosting)

El sitio productivo se encuentra desplegado en Firebase Hosting en la URL pública accesible para los jueces:

* **URL Pública:** [https://yakedo-pos.web.app](https://yakedo-pos.web.app) (o [https://yakedo-pos.firebaseapp.com](https://yakedo-pos.firebaseapp.com))

Para compilar y publicar los cambios de la web:

```bash
npm run build
firebase deploy --only hosting
```

Para desplegar reglas, índices o funciones completas:

```bash
firebase deploy
```

## Pruebas

```bash
npm test
```

Vitest corre la paleta, el acceso y, si hace falta, levanta el emulador de Auth en `127.0.0.1:9099`. El número de prueba de los jueces no se guarda en el repositorio.

## Cuenta para los jueces

En Firebase Authentication, configura un teléfono ficticio de México y un código fijo de seis números. Entrega ambos por el canal privado de la convocatoria. Antes de la entrega, entra con esa cuenta, confirma su correo y completa el alta del negocio de demostración. Comprueba que la cuenta que recibe el dinero sea la del hackatón y figure como activa en Pey.

Para cargar el catálogo de demostración (las seis categorías y los doce productos de la pantalla de Figma «Tablet H · Catálogo con productos»), define en la terminal `DEMO_UID` con el UID de esa cuenta, `GCLOUD_PROJECT=yakedo-pos` y `DEMO_STORAGE_BUCKET` con el nombre del bucket del proyecto. Desde la raíz, con credenciales de aplicación con acceso a Auth, Firestore y Storage, ejecuta:

```sh
node scripts/demo/catalogo-jueces.mjs --catalogo-real
```

El script verifica que la cuenta tenga teléfono, correo confirmado, negocio y una cuenta de cobro activa. Crea las categorías, los productos y las fotos que faltan con identificadores estables. Puedes repetirlo sin duplicar el catálogo ni cambiar lo que ya existía: si un producto ya está, conserva su precio y sus datos. Para usarlo en local, elige un proyecto cuyo ID empiece por `demo-`, define los tres hosts locales de emuladores (Auth, Firestore y Storage) y omite `--catalogo-real`.
