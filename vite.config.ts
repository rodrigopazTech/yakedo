import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vitest/config";
import {
  mensajeVariablesFirebaseFaltantes,
  variablesFirebaseFaltantes,
} from "./src/chequeo/exigir-firebase.ts";

/** Solo corre en `vite build` de producción. Dev, tests y emuladores no pasan por aquí. */
function exigirConfiguracionFirebase(): Plugin {
  let faltantes: string[] = [];
  return {
    name: "exigir-configuracion-firebase",
    apply: "build",
    configResolved(config) {
      faltantes = config.mode === "production" ? variablesFirebaseFaltantes(config.env) : [];
    },
    buildStart() {
      if (faltantes.length === 0) return;
      this.error(mensajeVariablesFirebaseFaltantes(faltantes));
    },
  };
}

const authDelNavegador = fileURLToPath(
  new URL("./node_modules/@firebase/auth/dist/esm/index.js", import.meta.url),
);

export default defineConfig({
  plugins: [react(), exigirConfiguracionFirebase()],
  resolve: {
    alias: {
      // Vitest corre en Node y esa compilación no trae el teléfono.
      // La app es web: las pruebas usan el mismo paquete del navegador.
      "firebase/auth": authDelNavegador,
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        landing: fileURLToPath(new URL("./landing.html", import.meta.url)),
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["./src/pruebas/emuladores.ts"],
    hookTimeout: 120_000,
    testTimeout: 30_000,
    fileParallelism: false,
  },
});
