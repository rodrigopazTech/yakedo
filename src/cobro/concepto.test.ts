import { describe, expect, it } from "vitest"
import { formatoNumero } from "../venta/dominio.ts"
import {
  CONSERVAR_ENIE,
  TOPE_CONCEPTO_PEY,
  conceptoAviso,
  conceptoQr,
  conceptoQrDividido,
  sanitizarConcepto,
} from "./concepto.ts"

describe("concepto del cobro", () => {
  it("quita acentos y «#», y colapsa espacios", () => {
    expect(sanitizarConcepto("Código #0043")).toBe("Codigo 0043")
    expect(sanitizarConcepto("  Yakedo    T43  ")).toBe("Yakedo T43")
    expect(sanitizarConcepto("pingüino")).toBe("pinguino")
    expect(sanitizarConcepto("¡Ya quedó!")).toBe("Ya quedo")
    expect(sanitizarConcepto("###")).toBe("")
    expect(sanitizarConcepto("   ")).toBe("")
  })

  it("recorta al final, en exactamente 40", () => {
    const largo = `Yakedo T${"9".repeat(40)} QR2 de 3`
    const recorte = sanitizarConcepto(largo)
    expect([...recorte]).toHaveLength(TOPE_CONCEPTO_PEY)
    expect(recorte).toBe([...largo].slice(0, TOPE_CONCEPTO_PEY).join(""))
    expect([...sanitizarConcepto("á".repeat(50))]).toHaveLength(40)
    expect(sanitizarConcepto("á".repeat(50))).toBe("a".repeat(40))
  })

  it("arma los tres formatos y no manda el # del ticket", () => {
    expect(conceptoQr(43)).toBe("Yakedo T43")
    expect(conceptoQr(7)).toBe("Yakedo T7")
    expect(conceptoQrDividido(43, 1, 3)).toBe("Yakedo T43 QR2 de 3")
    expect(conceptoQrDividido(43, 0, 3)).toBe("Yakedo T43 QR1 de 3")
    expect(conceptoAviso(43, 47)).toBe("Yakedo T43 codigo 47")
    expect(conceptoQr(43)).not.toContain("#")
    expect(conceptoQr(43)).not.toContain("0043")
    expect(formatoNumero(43)).toBe("#0043")
    for (const texto of [conceptoQr(43), conceptoQrDividido(43, 1, 3), conceptoAviso(43, 47)]) {
      expect([...texto].length).toBeLessThanOrEqual(40)
      expect(sanitizarConcepto(texto)).toBe(texto)
    }
  })

  it("un número enorme se corta al final y no pasa de 40", () => {
    expect([...conceptoQr(Number.MAX_SAFE_INTEGER)].length).toBeLessThanOrEqual(40)
    const parte = conceptoQrDividido(Number.MAX_SAFE_INTEGER, 19, 20)
    expect([...parte].length).toBeLessThanOrEqual(40)
    expect(parte.startsWith("Yakedo T")).toBe(true)
    expect(CONSERVAR_ENIE).toBe(true)
    expect(sanitizarConcepto("piñata")).toBe("piñata")
  })
})
