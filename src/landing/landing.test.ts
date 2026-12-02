import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { esRutaLanding, leerCredencialesDemo } from "./datos.ts"

const landing = readFileSync(new URL("./Landing.tsx", import.meta.url), "utf8")

describe("landing de Yakedo", () => {
  it("reconoce /landing con o sin diagonal final sin afectar la raíz", () => {
    expect(esRutaLanding("/landing")).toBe(true)
    expect(esRutaLanding("/landing/")).toBe(true)
    expect(esRutaLanding("/LANDING")).toBe(true)
    expect(esRutaLanding("/")).toBe(false)
    expect(esRutaLanding("/landing/otra")).toBe(false)
  })

  it("lee las credenciales demo solo cuando ambos valores existen", () => {
    expect(leerCredencialesDemo({ VITE_DEMO_TELEFONO: "55 0000 0000", VITE_DEMO_CODIGO: "000000" })).toEqual({
      telefono: "55 0000 0000",
      codigo: "000000",
    })
    expect(leerCredencialesDemo({ VITE_DEMO_TELEFONO: "55 0000 0000", VITE_DEMO_CODIGO: "" })).toBeNull()
    expect(leerCredencialesDemo({})).toBeNull()
    expect(leerCredencialesDemo()).toBeNull()
  })

  it("nombra tablet, celular o computadora y conserva el alt de la foto", () => {
    expect(landing.match(/tu tablet, celular o computadora/g)).toHaveLength(2)
    expect(landing).toContain("desde tu tablet, celular o computadora.")
    expect(landing).toContain("Ábrelo en tu tablet, celular o computadora y empieza hoy.")
    expect(landing).toContain(
      'alt="Dueña de cafetería en México cobrando con tablet a una clienta con celular"',
    )
    expect(landing).not.toContain("tu dispositivo o computadora")
  })
})
