import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { esRutaLanding } from "./datos.ts"

const landing = readFileSync(new URL("./Landing.tsx", import.meta.url), "utf8")
const html = readFileSync(new URL("../../landing.html", import.meta.url), "utf8")
const firebase = readFileSync(new URL("../../firebase.json", import.meta.url), "utf8")
const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8")
const sitemap = readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8")
const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8")

const DESCRIPCION =
  "Yakedo es un punto de venta web gratuito para pequeños comercios en México. Cobra con QR de CoDi, aviso al celular con código, efectivo con cambio y cuentas divididas; funciona sin internet con un QR fijo. El dinero cae directo en la cuenta del comercio."

const TEXTOS = [
  "Cobra con CoDi y efectivo.",
  "Quédate con el 100%.",
  "Sin comisión por transacción",
  "Todo lo que hace Yakedo",
  "Cobro con QR de CoDi",
  "Aviso al celular con código",
  "Concepto en cada cobro",
  "Cuenta dividida por monto o por producto",
  "Modo sin internet con QR fijo",
  "Efectivo con cambio",
  "Catálogo, cobro libre e historial",
  "Tablet y celular",
  "Cómo usa la API de Pey",
  "bankAccountId",
  "Historial de tickets",
  "Yakedo usa CoDi a través de la API de Pey. Pey, Banxico y CoDi no respaldan ni avalan a Yakedo.",
  "Hecho por Rodrigo Cristobal Paz Jimenez",
  "contactorodrigopaz@gmail.com",
  "Entrar a probar Café Yakedo →",
] as const

describe("landing de Yakedo", () => {
  it("reconoce /landing con o sin diagonal final sin afectar la raíz", () => {
    expect(esRutaLanding("/landing")).toBe(true)
    expect(esRutaLanding("/landing/")).toBe(true)
    expect(esRutaLanding("/landing.html")).toBe(true)
    expect(esRutaLanding("/LANDING")).toBe(true)
    expect(esRutaLanding("/")).toBe(false)
    expect(esRutaLanding("/landing/otra")).toBe(false)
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

  it("abre la app con enlaces y no publica credenciales de demostración", () => {
    expect(landing).not.toContain("irAApp")
    expect(landing).not.toContain("onClick")
    expect(landing).not.toContain("lp-credenciales")
    expect(landing).not.toContain("leerCredencialesDemo")
    expect(landing.match(/href="\/"/g)?.length).toBeGreaterThanOrEqual(4)
    expect(landing).toContain('href="mailto:contactorodrigopaz@gmail.com"')
    for (const archivo of [landing, html, llms]) {
      expect(archivo.toLowerCase()).not.toContain("gratis para siempre")
      expect(archivo.toLowerCase()).not.toContain("corte del día")
      expect(archivo.toLowerCase()).not.toContain("credenciales de demostración")
      expect(archivo).not.toContain("Crea tu cuenta con tu celular")
      expect(archivo).not.toContain("VITE_DEMO_")
    }
  })

  it("repite en el HTML estático los textos que ve quien no ejecuta JavaScript", () => {
    for (const texto of TEXTOS) {
      expect(landing).toContain(texto)
      expect(html).toContain(texto)
    }
    expect(html).toContain('href="/"')
    expect(html).toContain('href="/terminos"')
    expect(html).toContain('href="/privacidad"')
    expect(html).toContain('href="https://github.com/rodrigopazTech/yakedo"')
  })

  it("trae título, descripción, Open Graph, Twitter, canonical y JSON-LD", () => {
    const plano = html.replace(/\s+/g, " ")
    expect(html).toContain("<title>Yakedo — Punto de venta con CoDi, sin comisión por transacción</title>")
    expect(plano).toContain(`<meta name="description" content="${DESCRIPCION}"`)
    expect(html).toContain('property="og:title"')
    expect(html).toContain('property="og:description"')
    expect(html).toContain('property="og:url" content="https://yakedo-pos.web.app/landing"')
    expect(html).toContain('property="og:type" content="website"')
    expect(html).toContain('property="og:image" content="https://yakedo-pos.web.app/og-yakedo.jpg"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('rel="canonical" href="https://yakedo-pos.web.app/landing"')
    expect(html).toContain('type="application/ld+json"')

    const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]
    expect(json).toBeTruthy()
    const datos = JSON.parse(json ?? "") as {
      "@type": string
      name: string
      applicationCategory: string
      operatingSystem: string
      url: string
      description: string
      offers: { price: number; priceCurrency: string }
      author: { "@type": string; name: string }
      codeRepository: string
    }
    expect(datos["@type"]).toBe("SoftwareApplication")
    expect(datos.name).toBe("Yakedo")
    expect(datos.applicationCategory).toBe("BusinessApplication")
    expect(datos.operatingSystem).toBe("Web")
    expect(datos.url).toBe("https://yakedo-pos.web.app/landing")
    expect(datos.description).toBe(DESCRIPCION)
    expect(datos.offers.price).toBe(0)
    expect(datos.offers.priceCurrency).toBe("MXN")
    expect(datos.author["@type"]).toBe("Person")
    expect(datos.author.name).toBe("Rodrigo Cristobal Paz Jimenez")
    expect(datos.codeRepository).toBe("https://github.com/rodrigopazTech/yakedo")
  })

  it("publica robots, sitemap y el rewrite de /landing antes del comodín", () => {
    expect(robots).toContain("User-agent: *")
    expect(robots).toContain("Allow: /")
    expect(robots).toContain("Sitemap: https://yakedo-pos.web.app/sitemap.xml")
    expect(sitemap).toContain("https://yakedo-pos.web.app/")
    expect(sitemap).toContain("https://yakedo-pos.web.app/landing")
    expect(sitemap).toContain("https://yakedo-pos.web.app/terminos")
    expect(sitemap).toContain("https://yakedo-pos.web.app/privacidad")
    expect(llms).toContain("https://yakedo-pos.web.app/")
    expect(llms).toContain("https://github.com/rodrigopazTech/yakedo")
    const hosting = JSON.parse(firebase) as { hosting: { rewrites: { source: string; destination: string }[] } }
    expect(hosting.hosting.rewrites.map((regla) => regla.source)).toEqual(["/landing", "/landing/", "**"])
    expect(hosting.hosting.rewrites[0]?.destination).toBe("/landing.html")
    expect(hosting.hosting.rewrites[1]?.destination).toBe("/landing.html")
  })
})
