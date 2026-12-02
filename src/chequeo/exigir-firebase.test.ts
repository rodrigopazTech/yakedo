import { describe, expect, it } from "vitest"
import {
  mensajeVariablesFirebaseFaltantes,
  variablesFirebaseFaltantes,
} from "./exigir-firebase.ts"

const COMPLETA: Record<string, string> = {
  VITE_FIREBASE_API_KEY: "demo",
  VITE_FIREBASE_AUTH_DOMAIN: "demo.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "demo",
  VITE_FIREBASE_STORAGE_BUCKET: "demo.appspot.com",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "000",
  VITE_FIREBASE_APP_ID: "1:000:web:demo",
}

describe("variables de Firebase en el build", () => {
  it("acepta las seis cuando tienen valor", () => {
    expect(variablesFirebaseFaltantes(COMPLETA)).toEqual([])
  })

  it("lista las que faltan, vienen vacías o son solo espacios", () => {
    expect(
      variablesFirebaseFaltantes({
        ...COMPLETA,
        VITE_FIREBASE_API_KEY: "",
        VITE_FIREBASE_APP_ID: "   ",
      }),
    ).toEqual(["VITE_FIREBASE_API_KEY", "VITE_FIREBASE_APP_ID"])
    expect(variablesFirebaseFaltantes({})).toEqual([
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_STORAGE_BUCKET",
      "VITE_FIREBASE_MESSAGING_SENDER_ID",
      "VITE_FIREBASE_APP_ID",
    ])
  })

  it("explica en español cuáles faltan", () => {
    const mensaje = mensajeVariablesFirebaseFaltantes(["VITE_FIREBASE_API_KEY", "VITE_FIREBASE_APP_ID"])
    expect(mensaje).toContain("build de producción")
    expect(mensaje).toContain("acceso por SMS y por Google")
    expect(mensaje).toContain("- VITE_FIREBASE_API_KEY")
    expect(mensaje).toContain("- VITE_FIREBASE_APP_ID")
    expect(mensaje).toContain("No subas valores reales.")
  })
})
