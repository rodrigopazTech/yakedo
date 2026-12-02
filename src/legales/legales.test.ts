import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { PALABRAS_PROHIBIDAS } from "../acceso/textos.ts"
import { esRutaPrivacidad, esRutaTerminos } from "./rutas.ts"

const pagina = readFileSync(new URL("./PaginaLegal.tsx", import.meta.url), "utf8")
const pantallas = readFileSync(new URL("../acceso/pantallas.tsx", import.meta.url), "utf8")
const landing = readFileSync(new URL("../landing/Landing.tsx", import.meta.url), "utf8")
const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8")
const firebase = readFileSync(new URL("../../firebase.json", import.meta.url), "utf8")

describe("rutas legales", () => {
  it("reconoce /terminos y /privacidad sin afectar otras rutas", () => {
    expect(esRutaTerminos("/terminos")).toBe(true)
    expect(esRutaTerminos("/terminos/")).toBe(true)
    expect(esRutaTerminos("/TERMINOS")).toBe(true)
    expect(esRutaTerminos("/")).toBe(false)
    expect(esRutaTerminos("/terminos/extra")).toBe(false)
    expect(esRutaPrivacidad("/privacidad")).toBe(true)
    expect(esRutaPrivacidad("/privacidad/")).toBe(true)
    expect(esRutaPrivacidad("/PRIVACIDAD")).toBe(true)
    expect(esRutaPrivacidad("/landing")).toBe(false)
    expect(esRutaPrivacidad("/terminos")).toBe(false)
  })
})

describe("textos legales", () => {
  it("nombra al responsable, el correo y la fecha, sin aval ni promesa de disponibilidad", () => {
    expect(pagina).toContain("Rodrigo Cristóbal Paz Jiménez")
    expect(pagina).toContain("contactorodrigopaz@gmail.com")
    expect(pagina).toContain("56 4306 9168")
    expect(pagina).toContain("tel:+525643069168")
    expect(pagina.match(/<EnlaceTelefono \/>/g)).toHaveLength(2)
    expect(pagina).toContain("2 de diciembre de 2026")
    expect(pagina).toContain("no custodia fondos")
    expect(pagina).toContain("etapa de hackatón")
    expect(pagina).toContain("no respaldan, avalan ni certifican")
    expect(pagina).toContain("no promete")
    expect(pagina).toContain("Derechos ARCO")
    for (const palabra of PALABRAS_PROHIBIDAS) {
      expect(pagina.toLowerCase().includes(palabra)).toBe(false)
    }
  })

  it("enlaza los textos del acceso y de la landing, y la app publica las rutas", () => {
    expect(pantallas).toContain('href="/terminos"')
    expect(pantallas).toContain('href="/privacidad"')
    expect(landing).toContain('href="/terminos"')
    expect(landing).toContain('href="/privacidad"')
    expect(app).toContain("esRutaTerminos")
    expect(app).toContain("esRutaPrivacidad")
    expect(app).toContain("PaginaTerminos")
    expect(app).toContain("PaginaPrivacidad")
  })

  it("el hosting reescribe cualquier ruta al index de la aplicación", () => {
    const hosting = JSON.parse(firebase).hosting as { rewrites: { source: string; destination: string }[] }
    expect(hosting.rewrites).toContainEqual({ source: "**", destination: "/index.html" })
  })
})
