import { describe, expect, it } from "vitest"
import { esRutaLanding, leerCredencialesDemo } from "./datos.ts"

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
})
