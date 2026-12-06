import { describe, expect, it } from "vitest"
import { accionAtras } from "./historial-atras.ts"

const base = {
  app: "venta",
  vista: "venta",
  ticket: false,
  panel: false,
  detalle: false,
  dialogo: false,
  divisionLibre: false,
  ventaLocal: false,
}

describe("atrás del navegador", () => {
  it("en el catálogo no cierra la app ni abre un ticket", () => {
    expect(accionAtras(base)).toBe("nada")
  })

  it("cierra el ticket, pendientes y el detalle antes de salir de la lista", () => {
    expect(accionAtras({ ...base, ticket: true })).toBe("cerrar-ticket")
    expect(accionAtras({ ...base, panel: true, ticket: true })).toBe("cerrar-panel")
    expect(accionAtras({ ...base, vista: "historial", detalle: true })).toBe("lista-historial")
    expect(accionAtras({ ...base, vista: "historial" })).toBe("catalogo")
  })

  it("sigue la flecha del cobro y de ajustes", () => {
    expect(accionAtras({ ...base, vista: "cobrar" })).toBe("ticket")
    expect(accionAtras({ ...base, vista: "efectivo" })).toBe("cobrar")
    expect(accionAtras({ ...base, vista: "qr" })).toBe("catalogo")
    expect(accionAtras({ ...base, vista: "yaquedo", ticket: true })).toBe("catalogo")
    expect(accionAtras({ ...base, vista: "dividir" })).toBe("ticket")
    expect(accionAtras({ ...base, vista: "producto" })).toBe("editar")
    expect(accionAtras({ ...base, app: "ajustes" })).toBe("venta-app")
    expect(accionAtras({ ...base, app: "nombre" })).toBe("ajustes")
    expect(accionAtras({ ...base, dialogo: true, vista: "qr" })).toBe("cerrar-dialogo")
  })
})
