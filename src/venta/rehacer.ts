import { repartoValido, type PiezaAsignada } from "../cobro/division.ts"
import { repartoCuadra, repartoParaGuardar } from "../cobro/division-producto.ts"
import { LIMITE_NOMBRE, MAXIMO_LIBRE_CENTAVOS, limitarNombre, type LineaTicket } from "./dominio.ts"

export interface ItemRehecho {
  productoId: string | null
  nombre: string
  precioCentavos: number
  cantidad: number
}

export interface Rehecho {
  tipo: "venta" | "libre"
  items: ItemRehecho[]
  concepto: string | null
  total: number
  montos: number[] | null
  reparto: { piezas: PiezaAsignada[] }[] | null
}

function itemValido(valor: unknown): ItemRehecho | null {
  if (!valor || typeof valor !== "object") return null
  const crudo = valor as Record<string, unknown>
  const nombre = typeof crudo.nombre === "string" ? crudo.nombre.trim() : ""
  const precio = crudo.precioCentavos
  const cantidad = crudo.cantidad
  const productoId = crudo.productoId
  if (!nombre || [...nombre].length > LIMITE_NOMBRE) return null
  if (typeof precio !== "number" || !Number.isSafeInteger(precio) || precio <= 0) return null
  if (typeof cantidad !== "number" || !Number.isSafeInteger(cantidad) || cantidad <= 0) return null
  if (productoId !== null && typeof productoId !== "string") return null
  const subtotal = precio * cantidad
  if (!Number.isSafeInteger(subtotal)) return null
  return { productoId: productoId ?? null, nombre, precioCentavos: precio, cantidad }
}

function montosDe(valor: unknown, total: number): number[] | null | undefined {
  if (valor == null) return null
  if (!Array.isArray(valor) || !repartoValido(valor, total)) return undefined
  return valor
}

/** Arma el pedido que se reescribe. Null si los datos no cuadran. */
export function leerRehecho(datos: Record<string, unknown>): Rehecho | null {
  const tipo = datos.tipo === "libre" ? "libre" : datos.tipo === "venta" ? "venta" : null
  if (!tipo) return null
  const crudos = Array.isArray(datos.items) ? datos.items : null
  if (!crudos) return null
  const items: ItemRehecho[] = []
  for (const crudo of crudos) {
    const item = itemValido(crudo)
    if (!item) return null
    items.push(item)
  }
  if (tipo === "libre") {
    if (items.length > 0) return null
    const total = datos.total
    if (typeof total !== "number" || !Number.isSafeInteger(total) || total <= 0 || total > MAXIMO_LIBRE_CENTAVOS) return null
    const concepto = typeof datos.concepto === "string" ? limitarNombre(datos.concepto).trim() : ""
    const montos = montosDe(datos.montos, total)
    if (montos === undefined || datos.reparto != null) return null
    return { tipo, items, concepto: concepto.length > 0 ? concepto : null, total, montos, reparto: null }
  }
  if (items.length === 0) return null
  const total = items.reduce((suma, item) => suma + item.precioCentavos * item.cantidad, 0)
  if (!Number.isSafeInteger(total) || total <= 0) return null
  const montos = montosDe(datos.montos, total)
  if (montos === undefined) return null
  if (!montos) {
    if (datos.reparto != null) return null
    return { tipo, items, concepto: null, total, montos: null, reparto: null }
  }
  const reparto = Array.isArray(datos.reparto)
    ? datos.reparto.flatMap((fila) => {
        if (!fila || typeof fila !== "object" || !Array.isArray((fila as { piezas?: unknown }).piezas)) return []
        const piezas = (fila as { piezas: unknown[] }).piezas.flatMap((pieza) => {
          if (!pieza || typeof pieza !== "object") return []
          const linea = (pieza as { linea?: unknown }).linea
          const cantidad = (pieza as { cantidad?: unknown }).cantidad
          if (typeof linea !== "number" || typeof cantidad !== "number") return []
          return [{ linea, cantidad }]
        })
        return [{ piezas }]
      })
    : null
  if (!reparto || reparto.length !== montos.length) return null
  if (!repartoCuadra(items, montos, reparto.map((fila) => fila.piezas))) return null
  return { tipo, items, concepto: null, total, montos, reparto }
}

export function rehechoDeVenta(items: LineaTicket[], montos?: number[], reparto?: readonly (readonly PiezaAsignada[])[]): Record<string, unknown> {
  return {
    tipo: "venta",
    items,
    concepto: null,
    montos: montos ?? null,
    reparto: reparto ? repartoParaGuardar(reparto) : null,
  }
}

export function rehechoDeLibre(total: number, concepto: string | null, montos?: number[]): Record<string, unknown> {
  return {
    tipo: "libre",
    items: [],
    total,
    concepto,
    montos: montos ?? null,
    reparto: null,
  }
}
