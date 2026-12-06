/** @vitest-environment happy-dom */
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it } from "vitest"
import { TarjetaPendiente } from "./pendiente.tsx"

let raiz: Root | null = null

afterEach(() => {
  raiz?.unmount()
  document.body.innerHTML = ""
})

async function pintar(nodo: ReturnType<typeof createElement>) {
  document.body.innerHTML = '<div id="raiz"></div>'
  raiz = createRoot(document.getElementById("raiz")!)
  await act(async () => {
    raiz?.render(nodo)
  })
}

function boton(texto: string): HTMLButtonElement {
  const hallado = [...document.querySelectorAll("button")].find((item) => item.textContent === texto)
  if (!hallado) throw new Error(`No está el botón ${texto}`)
  return hallado as HTMLButtonElement
}

describe("botones de pendientes", () => {
  it("Cobrar y Cancelar pedido sí responden al toque", async () => {
    let cobros = 0
    let cancelaciones = 0
    await pintar(createElement(TarjetaPendiente, {
      hora: "11:04",
      numero: "#0044",
      lineas: ["2× Café americano"],
      resumen: "2 productos · Café americano",
      total: "$70",
      estado: "Pendiente",
      puedeCancelar: true,
      bloqueo: null,
      alCancelar: () => { cancelaciones += 1 },
      alCobrar: () => { cobros += 1 },
    }))
    boton("Cobrar").click()
    boton("Cancelar pedido").click()
    expect(cobros).toBe(1)
    expect(cancelaciones).toBe(1)
    expect(boton("Cobrar").disabled).toBe(false)
    expect(boton("Cancelar pedido").disabled).toBe(false)
  })

  it("con un cobro activo se puede cobrar y cancelar queda deshabilitado", async () => {
    let cobros = 0
    let cancelaciones = 0
    await pintar(createElement(TarjetaPendiente, {
      hora: "11:04",
      numero: "#0044",
      lineas: ["1× Capuchino"],
      resumen: "1 producto · Capuchino",
      total: "$45",
      estado: "Cobrando 5:32",
      puedeCancelar: false,
      bloqueo: "Hay un cobro activo. Espera a que venza (5:32) o cóbralo.",
      alCancelar: () => { cancelaciones += 1 },
      alCobrar: () => { cobros += 1 },
    }))
    const cancelar = boton("Cancelar pedido")
    const cobrar = boton("Cobrar")
    expect(cancelar.disabled).toBe(true)
    cancelar.click()
    cobrar.click()
    expect(cancelaciones).toBe(0)
    expect(cobros).toBe(1)
    expect(document.querySelector(".n-pendiente-estado")?.textContent).toBe("Cobrando 5:32")
  })
})
