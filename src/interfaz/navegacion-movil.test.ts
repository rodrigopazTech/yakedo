import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { EncabezadoMovil } from "./encabezado-movil.tsx"

const estilos = readFileSync(new URL("../estilos.css", import.meta.url), "utf8")
const nucleo = readFileSync(new URL("../venta/Nucleo.tsx", import.meta.url), "utf8")
const ajustes = readFileSync(new URL("../acceso/pantallas.tsx", import.meta.url), "utf8")
const libre = readFileSync(new URL("../venta/pantalla-libre.tsx", import.meta.url), "utf8")
const corte = estilos.slice(estilos.lastIndexOf("Flujo de venta en celular"))
const celular = corte.slice(corte.lastIndexOf("@media (max-width: 840px)"))

describe("navegación de celular", () => {
  it("un paso del flujo usa la flecha y no el tache", () => {
    const html = renderToStaticMarkup(createElement(EncabezadoMovil, {
      titulo: "Cobrar",
      etiqueta: "Regresar al ticket",
      alRegresar: () => undefined,
    }))
    expect(html).toContain('aria-label="Regresar al ticket"')
    expect(html).toContain("encabezado-movil-regresar")
    expect(html).not.toContain('aria-label="Cerrar"')
    expect(html).not.toContain("encabezado-movil-con-cierre")
  })

  it("lo que se abre desde el catálogo cierra con un tache de 44 px", () => {
    const html = renderToStaticMarkup(createElement(EncabezadoMovil, {
      titulo: "Historial",
      etiqueta: "Catálogo",
      cerrar: true,
      alRegresar: () => undefined,
    }))
    expect(html).toContain('aria-label="Cerrar"')
    expect(html).toContain("encabezado-movil-cerrar")
    expect(html).toContain("encabezado-movil-con-cierre")
    expect(html.indexOf("encabezado-movil-cerrar")).toBeGreaterThan(html.indexOf("encabezado-movil-titulos"))
    expect(celular).toContain(".encabezado-movil-cerrar")
    expect(celular).toContain("width: 44px")
    expect(celular).toContain("height: 44px")
    expect(celular).toContain("min-width: 44px")
    expect(celular).toContain("min-height: 44px")
    expect(celular).toContain(".encabezado-movil-con-cierre .encabezado-movil-regresar")
    expect(corte.slice(0, corte.indexOf("@media (max-width: 840px)"))).toContain(".encabezado-movil-cerrar")
  })

  it("historial, pendientes, ajustes y cobro libre cierran; el ticket, el cobro y el detalle regresan", () => {
    expect(nucleo).toContain('titulo="Historial" subtitulo={nombre} etiqueta="Catálogo" cerrar')
    expect(nucleo).toContain("Pendientes (${pendientes.length})")
    expect(nucleo).toContain("cerrar")
    expect(libre).toContain("cerrar")
    expect(ajustes).toContain('titulo="Ajustes"')
    expect(ajustes).toContain("cerrar")
    const ticket = nucleo.slice(nucleo.indexOf("function Ticket("), nucleo.indexOf("function DialogoCategoria("))
    expect(ticket).toContain("EncabezadoMovil")
    expect(ticket).not.toContain(" cerrar")
    const cobrar = nucleo.slice(nucleo.indexOf('vista === "cobrar"'), nucleo.indexOf('vista === "efectivo"'))
    expect(cobrar).toContain("EncabezadoMovil")
    expect(cobrar).not.toContain(" cerrar")
    const detalle = nucleo.slice(nucleo.indexOf("export function Detalle("))
    expect(detalle).toContain('etiqueta="Historial"')
    expect(detalle).toContain("alRegresar={alCerrar}")
    expect(detalle).toContain("conservarFlecha")
    expect(detalle).toContain("alCerrar={alCatalogo ?? alCerrar}")
    const vencido = readFileSync(new URL("../cobro/pantallas.tsx", import.meta.url), "utf8")
    expect(vencido).toContain("sinFlecha")
  })

  it("los botones de pendientes quedan en una capa que recibe el toque", () => {
    expect(celular).toContain(".n-panel.n-pendientes-panel article .n-pendiente-acciones")
    expect(celular).toContain("pointer-events: auto")
    expect(celular).toContain("z-index: 2")
    expect(celular).toContain("list-style: none")
    expect(nucleo).toContain("alCobrar={() => abrirCobro(pedido)}")
    expect(nucleo).toContain("alCancelar={() => setDialogoCancelar(pedido)}")
    const acciones = celular.slice(celular.indexOf(".n-pendiente-acciones button"))
    expect(acciones.slice(0, 500)).not.toContain("pointer-events: none")
  })
})
