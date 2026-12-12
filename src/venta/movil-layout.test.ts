import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { TEXTO_CODI_AYUDA } from "./dominio.ts"

const estilos = readFileSync(new URL("../estilos.css", import.meta.url), "utf8")
const nucleo = readFileSync(new URL("./Nucleo.tsx", import.meta.url), "utf8")
const pantallas = readFileSync(new URL("../cobro/pantallas.tsx", import.meta.url), "utf8")
const corte = estilos.slice(estilos.lastIndexOf("Flujo de venta en celular"))

describe("layout de celular del flujo de venta", () => {
  it("deja la tablet en 1280 y el celular en el corte de 840", () => {
    expect(estilos).toContain("min-width: 1280px")
    expect(corte).toContain("@media (max-width: 840px)")
    expect(corte).toContain("min-width: 0")
    expect(corte).not.toContain("min-width: 1280px")
    expect(corte).toContain(".n-accesos")
    expect(corte).toContain(".n-pie-venta")
    expect(corte).toContain(".n-ticket-abierto .n-ticket")
    expect(corte).toContain(".n-dialogo-largo")
    expect(corte).toContain("min-height: 44px")
    expect(corte).toContain(".n-qr .n-aviso-panel")
    expect(corte).toContain("display: none")
  })

  it("reusa el ticket y el aviso, sin una segunda lógica de cobro", () => {
    expect(TEXTO_CODI_AYUDA).toBe("Tu cliente escanea el QR con la app de su banco.")
    expect(nucleo).toContain('className="n-accesos"')
    expect(nucleo).toContain("Ver ticket")
    expect(nucleo).toContain("n-ticket-abierto")
    expect(nucleo).toContain("Cobro libre")
    expect(nucleo).toContain("EncabezadoMovil")
    expect(readFileSync(new URL("../cobro/cuenta-dividida.tsx", import.meta.url), "utf8")).toContain('data-hero')
    expect(nucleo.match(/function enviarAviso|const enviarAviso|async function enviarAviso/g)?.length ?? 0).toBeLessThanOrEqual(1)
    expect(pantallas).toContain("n-aviso-enlace")
    expect(pantallas).toContain("TEXTO_MANDAR_AVISO")
    expect(pantallas).toContain("TEXTO_CAMBIAR_METODO")
    expect(readFileSync(new URL("../cobro/cuenta-dividida.tsx", import.meta.url), "utf8")).toContain("cobrarEfectivo")
    expect(pantallas).toContain("n-ayuda-fila")
    expect(pantallas).toContain("TEXTO_ENVIAR_AVISO")
  })

  it("encaja la venta en la altura visible de la tablet", () => {
    expect(estilos).toContain("100dvh")
    expect(estilos).toContain("100vh")
    expect(estilos).toContain("env(safe-area-inset-top)")
    expect(estilos).toContain("max-height: 620px")
    expect(estilos).toContain(".n-ticket-pie")
    expect(nucleo).toContain('className="n-ticket-pie"')
    const compacto = estilos.slice(estilos.indexOf("@container ticket (max-height: 620px)"))
    expect(compacto.slice(0, 500)).not.toContain("display: none")
  })
})
