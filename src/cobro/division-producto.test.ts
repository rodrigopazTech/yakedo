import { describe, expect, it } from "vitest"
import { MAX_PARTES } from "./division.ts"
import {
  avisoReparto,
  alcanzaParaProducto,
  agregarCajita,
  asignarUno,
  devolverUno,
  leerRepartoGuardado,
  lineasDeCajita,
  montosDeTablero,
  planDeTablero,
  quitarUltimaCajita,
  repartoCuadra,
  repartoParaGuardar,
  tableroVacio,
  textoDesglose,
} from "./division-producto.ts"

const tacos = { nombre: "Tacos", precioCentavos: 2500, cantidad: 3 }
const agua = { nombre: "Agua", precioCentavos: 1500, cantidad: 1 }

function armarDosYUno() {
  let tablero = tableroVacio(2, 2)
  tablero = asignarUno(tablero, 0, 0, tacos.cantidad) ?? tablero
  tablero = asignarUno(tablero, 0, 0, tacos.cantidad) ?? tablero
  tablero = asignarUno(tablero, 0, 1, tacos.cantidad) ?? tablero
  tablero = asignarUno(tablero, 1, 0, agua.cantidad) ?? tablero
  return tablero
}

describe("cajitas por producto", () => {
  it("parte 3 tacos en 2 y 1 y cuadra los centavos sin residual", () => {
    const tablero = armarDosYUno()
    expect(planDeTablero([tacos, agua], tablero)).toEqual({
      montos: [6500, 2500],
      reparto: [
        [{ linea: 0, cantidad: 2 }, { linea: 1, cantidad: 1 }],
        [{ linea: 0, cantidad: 1 }],
      ],
    })
    expect(montosDeTablero([tacos, agua], tablero).reduce((suma, monto) => suma + monto, 0)).toBe(9000)
    expect(avisoReparto([tacos, agua], tablero)).toBeNull()
  })

  it("no deja cobrar si falta producto, si una cajita está vacía o si el monto no cuadra", () => {
    let tablero = tableroVacio(2, 2)
    tablero = asignarUno(tablero, 0, 0, tacos.cantidad) ?? tablero
    expect(avisoReparto([tacos, agua], tablero)).toBe("falta")
    expect(planDeTablero([tacos, agua], tablero)).toBeNull()

    let todoEnUno = tableroVacio(1, 2)
    todoEnUno = asignarUno(todoEnUno, 0, 0, 3) ?? todoEnUno
    todoEnUno = asignarUno(todoEnUno, 0, 0, 3) ?? todoEnUno
    todoEnUno = asignarUno(todoEnUno, 0, 0, 3) ?? todoEnUno
    expect(avisoReparto([tacos], todoEnUno)).toBe("vacio")

    const plan = planDeTablero([tacos, agua], armarDosYUno())
    expect(plan).not.toBeNull()
    expect(repartoCuadra([tacos, agua], [6501, 2499], plan?.reparto ?? [])).toBe(false)
    expect(repartoCuadra([tacos, agua], [6500, 2500], [[{ linea: 0, cantidad: 2 }, { linea: 0, cantidad: 1 }], [{ linea: 1, cantidad: 1 }]])).toBe(false)
    expect(repartoCuadra([tacos, agua], [9000], [[{ linea: 0, cantidad: 3 }, { linea: 1, cantidad: 1 }]])).toBe(false)
  })

  it("asigna y regresa de una en una, y quitar una cajita suelta sus piezas", () => {
    const vacio = tableroVacio(2, 2)
    expect(asignarUno(vacio, 0, 0, tacos.cantidad)).toEqual([[1, 0], [0, 0]])
    expect(asignarUno(asignarUno(vacio, 0, 0, 1) ?? vacio, 0, 0, 1)).toBeNull()
    const conTres = agregarCajita(armarDosYUno())
    expect(conTres?.[0]).toEqual([2, 1, 0])
    const devuelta = quitarUltimaCajita(conTres ?? [])
    expect(devuelta?.[0]).toEqual([2, 1])
    expect(quitarUltimaCajita(devuelta ?? [])).toBeNull()
    expect(devolverUno([[2, 1], [1, 0]], 0, 0)).toEqual([[1, 1], [1, 0]])
    expect(avisoReparto([tacos, agua], devolverUno(armarDosYUno(), 0, 1) ?? [])).toBe("falta")
  })

  it("no pasa de 20 cajitas y una sola pieza no alcanza para partir", () => {
    let tablero = tableroVacio(1, 2)
    for (let i = 2; i < MAX_PARTES; i += 1) tablero = agregarCajita(tablero) ?? tablero
    expect(tablero[0]).toHaveLength(MAX_PARTES)
    expect(agregarCajita(tablero)).toBeNull()
    expect(alcanzaParaProducto([])).toBe(false)
    expect(alcanzaParaProducto([{ cantidad: 1 }])).toBe(false)
    expect(alcanzaParaProducto([tacos, agua])).toBe(true)
  })

  it("guarda cada cajita como mapa y rearma el desglose", () => {
    const plan = planDeTablero([tacos, agua], armarDosYUno())
    const guardado = plan ? repartoParaGuardar(plan.reparto) : []
    expect(guardado).toEqual([
      { piezas: [{ linea: 0, cantidad: 2 }, { linea: 1, cantidad: 1 }] },
      { piezas: [{ linea: 0, cantidad: 1 }] },
    ])
    expect(leerRepartoGuardado(guardado, 2)).toEqual(plan?.reparto)
    expect(leerRepartoGuardado(plan?.reparto, 2)).toBeUndefined()
    expect(textoDesglose(lineasDeCajita([{ nombre: "Tacos" }, { nombre: "Agua" }], plan?.reparto, 0))).toBe("2 Tacos · 1 Agua")
  })
})
