import { MAX_PARTES, type PiezaAsignada } from "./division.ts"

/**
 * Reparto por producto. Cada cajita junta piezas enteras (3 tacos pueden ir 2 y 1).
 * El monto sale de precio × cantidad, en centavos, sin redondear.
 * El cobro sigue usando `montos` y `parte`, igual que el reparto por monto.
 */

export interface LineaReparto {
  precioCentavos: number
  cantidad: number
}

export type Tablero = number[][]
export type AvisoReparto = "falta" | "vacio" | "revisa"

export function alcanzaParaProducto(lineas: readonly { cantidad: number }[]): boolean {
  if (lineas.length === 0) return false
  let piezas = 0
  for (const linea of lineas) {
    if (!Number.isSafeInteger(linea.cantidad) || linea.cantidad <= 0) return false
    piezas += linea.cantidad
  }
  return piezas >= 2
}

export function tableroVacio(lineas: number, cajitas: number): Tablero {
  const filas = Number.isSafeInteger(lineas) && lineas > 0 ? lineas : 0
  const columnas = Number.isSafeInteger(cajitas) && cajitas > 0 ? cajitas : 0
  return Array.from({ length: filas }, () => Array.from({ length: columnas }, () => 0))
}

export function cajitasDe(tablero: Tablero): number {
  return tablero[0]?.length ?? 0
}

export function agregarCajita(tablero: Tablero): Tablero | null {
  if (cajitasDe(tablero) >= MAX_PARTES) return null
  return tablero.map((fila) => [...fila, 0])
}

export function quitarUltimaCajita(tablero: Tablero): Tablero | null {
  if (cajitasDe(tablero) <= 2) return null
  return tablero.map((fila) => fila.slice(0, -1))
}

export function asignarUno(tablero: Tablero, linea: number, cajita: number, tope: number): Tablero | null {
  const fila = tablero[linea]
  if (!fila || cajita < 0 || cajita >= fila.length) return null
  if (!Number.isSafeInteger(tope) || tope <= 0) return null
  const usadas = fila.reduce((suma, cantidad) => suma + cantidad, 0)
  if (usadas >= tope) return null
  return tablero.map((actual, indice) =>
    indice === linea ? actual.map((cantidad, columna) => (columna === cajita ? cantidad + 1 : cantidad)) : actual,
  )
}

export function devolverUno(tablero: Tablero, linea: number, cajita: number): Tablero | null {
  const actual = tablero[linea]?.[cajita] ?? 0
  if (actual <= 0) return null
  return tablero.map((fila, indice) =>
    indice === linea ? fila.map((cantidad, columna) => (columna === cajita ? cantidad - 1 : cantidad)) : fila,
  )
}

export function montosDeTablero(lineas: readonly { precioCentavos: number }[], tablero: Tablero): number[] {
  const cajitas = cajitasDe(tablero)
  return Array.from({ length: cajitas }, (_, cajita) =>
    lineas.reduce((suma, linea, indice) => {
      const cantidad = tablero[indice]?.[cajita] ?? 0
      const precio = Number.isSafeInteger(linea.precioCentavos) ? linea.precioCentavos : 0
      return suma + precio * cantidad
    }, 0),
  )
}

function repartoDe(tablero: Tablero): PiezaAsignada[][] {
  const cajitas = cajitasDe(tablero)
  return Array.from({ length: cajitas }, (_, cajita) =>
    tablero.flatMap((fila, linea) => {
      const cantidad = fila[cajita] ?? 0
      return cantidad > 0 ? [{ linea, cantidad }] : []
    }),
  )
}

export function repartoCuadra(
  items: readonly LineaReparto[],
  montos: readonly number[],
  reparto: readonly (readonly PiezaAsignada[])[],
): boolean {
  if (items.length === 0 || montos.length !== reparto.length) return false
  if (montos.length < 2 || montos.length > MAX_PARTES) return false
  const usadas = items.map(() => 0)
  let total = 0
  for (const item of items) {
    if (!Number.isSafeInteger(item.precioCentavos) || item.precioCentavos <= 0) return false
    if (!Number.isSafeInteger(item.cantidad) || item.cantidad <= 0) return false
    const subtotal = item.precioCentavos * item.cantidad
    if (!Number.isSafeInteger(subtotal)) return false
    total += subtotal
  }
  for (let cajita = 0; cajita < reparto.length; cajita += 1) {
    const piezas = reparto[cajita]
    if (!Array.isArray(piezas) || piezas.length === 0) return false
    const vistas = new Set<number>()
    let suma = 0
    for (const pieza of piezas) {
      if (!Number.isSafeInteger(pieza.linea) || !Number.isSafeInteger(pieza.cantidad)) return false
      if (pieza.linea < 0 || pieza.linea >= items.length || pieza.cantidad <= 0) return false
      if (vistas.has(pieza.linea)) return false
      vistas.add(pieza.linea)
      const item = items[pieza.linea]
      if (!item) return false
      const parcial = item.precioCentavos * pieza.cantidad
      if (!Number.isSafeInteger(parcial)) return false
      suma += parcial
      usadas[pieza.linea] = (usadas[pieza.linea] ?? 0) + pieza.cantidad
    }
    if (suma !== montos[cajita] || !Number.isSafeInteger(montos[cajita]) || montos[cajita] <= 0) return false
  }
  if (usadas.some((cantidad, indice) => cantidad !== items[indice]?.cantidad)) return false
  return montos.reduce((suma, monto) => suma + monto, 0) === total
}

export function planDeTablero(
  lineas: readonly LineaReparto[],
  tablero: Tablero,
): { montos: number[]; reparto: PiezaAsignada[][] } | null {
  if (tablero.length !== lineas.length) return null
  const montos = montosDeTablero(lineas, tablero)
  const reparto = repartoDe(tablero)
  if (!repartoCuadra(lineas, montos, reparto)) return null
  return { montos, reparto }
}

export function avisoReparto(lineas: readonly LineaReparto[], tablero: Tablero): AvisoReparto | null {
  if (planDeTablero(lineas, tablero)) return null
  const cajitas = cajitasDe(tablero)
  if (lineas.length === 0 || tablero.length !== lineas.length || cajitas < 2 || cajitas > MAX_PARTES) return "revisa"
  let falta = false
  for (let indice = 0; indice < lineas.length; indice += 1) {
    const linea = lineas[indice]
    const fila = tablero[indice]
    if (!linea || !fila || fila.length !== cajitas) return "revisa"
    if (!Number.isSafeInteger(linea.cantidad) || linea.cantidad <= 0) return "revisa"
    if (fila.some((cantidad) => !Number.isSafeInteger(cantidad) || cantidad < 0)) return "revisa"
    const usadas = fila.reduce((suma, cantidad) => suma + cantidad, 0)
    if (usadas > linea.cantidad) return "revisa"
    if (usadas < linea.cantidad) falta = true
  }
  const montos = montosDeTablero(lineas, tablero)
  if (montos.some((monto) => monto <= 0)) return falta ? "falta" : "vacio"
  if (falta) return "falta"
  return "revisa"
}

export function lineasDeCajita(
  items: readonly { nombre: string }[] | undefined,
  reparto: readonly (readonly PiezaAsignada[])[] | undefined,
  indice: number,
): { nombre: string; cantidad: number }[] {
  const piezas = reparto?.[indice]
  if (!items || !piezas) return []
  return piezas.flatMap((pieza) => {
    const item = items[pieza.linea]
    if (!item || !Number.isSafeInteger(pieza.cantidad) || pieza.cantidad <= 0) return []
    return [{ nombre: item.nombre, cantidad: pieza.cantidad }]
  })
}

export function textoDesglose(lineas: readonly { nombre: string; cantidad: number }[]): string {
  return lineas.map((linea) => `${linea.cantidad} ${linea.nombre}`).join(" · ")
}

/** Firestore no acepta arreglos anidados: cada cajita es un mapa `{ piezas }`. */
export function repartoParaGuardar(reparto: readonly (readonly PiezaAsignada[])[]): { piezas: PiezaAsignada[] }[] {
  return reparto.map((piezas) => ({
    piezas: piezas.map((pieza) => ({ linea: pieza.linea, cantidad: pieza.cantidad })),
  }))
}

export function leerRepartoGuardado(valor: unknown, partes: number): PiezaAsignada[][] | undefined {
  if (!Array.isArray(valor) || valor.length !== partes || partes < 2) return undefined
  const reparto: PiezaAsignada[][] = []
  for (const fila of valor) {
    if (!fila || typeof fila !== "object" || !("piezas" in fila)) return undefined
    const crudas = (fila as { piezas?: unknown }).piezas
    if (!Array.isArray(crudas)) return undefined
    const piezas: PiezaAsignada[] = []
    for (const pieza of crudas) {
      if (!pieza || typeof pieza !== "object") return undefined
      const linea = (pieza as { linea?: unknown }).linea
      const cantidad = (pieza as { cantidad?: unknown }).cantidad
      if (!Number.isSafeInteger(linea) || (linea as number) < 0) return undefined
      if (!Number.isSafeInteger(cantidad) || (cantidad as number) <= 0) return undefined
      piezas.push({ linea: linea as number, cantidad: cantidad as number })
    }
    reparto.push(piezas)
  }
  return reparto
}
