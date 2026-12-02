/** Nombres que el cliente de Firebase necesita en un build de producción. */

export const VARIABLES_FIREBASE = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
] as const

export function variablesFirebaseFaltantes(
  env: Record<string, string | undefined>,
): string[] {
  return VARIABLES_FIREBASE.filter((nombre) => !env[nombre]?.trim())
}

export function mensajeVariablesFirebaseFaltantes(faltantes: readonly string[]): string {
  const lista = faltantes.map((nombre) => `- ${nombre}`).join("\n")
  return [
    "El build de producción no puede seguir: faltan variables de Firebase.",
    "Sin ellas, el acceso por SMS y por Google no funciona.",
    lista,
    "Defínelas en el entorno del build o en .env.production. No subas valores reales.",
  ].join("\n")
}
