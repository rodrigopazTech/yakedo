export interface PartePagada {
  monto: number
  datePaid: number
  transactionId: string | null
  parte?: number
  medio?: "efectivo" | "codi"
}

/** Piezas de una línea del ticket (`linea` es el índice en `items`) metidas en una cajita. */
export interface PiezaAsignada {
  linea: number
  cantidad: number
}

export interface CuentaDividida {
  montos?: number[]
  confirmaciones?: PartePagada[]
  /** Productos de cada cajita, mismo orden que `montos`. En Firestore cada cajita es `{ piezas }`. */
  reparto?: PiezaAsignada[][]
}

/** Tope del plan: las reglas suman las partes una por una y no pueden recorrer una lista. */
export const MAX_PARTES = 20

export function esCuentaDividida(pedido: { montos?: unknown }): boolean {
  return Array.isArray(pedido.montos) && pedido.montos.length >= 2 && pedido.montos.length <= MAX_PARTES
}

export function parteSiguiente(pedido: { confirmaciones?: readonly { monto: number }[] }): number {
  return pedido.confirmaciones?.length ?? 0
}

/** Las confirmaciones viejas van en orden. Las nuevas traen el índice de la parte, aunque se pague otra casilla. */
export function indicesPagados(confirmaciones: readonly PartePagada[] | undefined): Set<number> {
  const indices = new Set<number>()
  for (const [indice, pago] of (confirmaciones ?? []).entries()) {
    indices.add(typeof pago.parte === "number" ? pago.parte : indice)
  }
  return indices
}

export function pantallaAlCobrar(
  pedido: {
    montos?: number[]
    confirmaciones?: readonly { monto: number }[]
    cobroActivoId: string | null
    cobros: { id: string; venceEn: number; estado?: string }[]
  },
  ahora: number,
): "partes" | "retomar" | "cobrar" {
  if (esCuentaDividida(pedido)) return "partes"
  const activo = pedido.cobroActivoId
    ? pedido.cobros.find((cobro) => cobro.id === pedido.cobroActivoId)
    : undefined
  if (
    activo &&
    activo.venceEn > ahora &&
    activo.estado !== "pagado" &&
    activo.estado !== "abandonado" &&
    activo.estado !== "vencido"
  ) return "retomar"
  return "cobrar"
}

export function repartoIgual(total: number, cantidad: number): number[] {
  const base = Math.floor(total / cantidad)
  return Array.from({ length: cantidad }, (_, i) => base + Number(i < total % cantidad))
}

export function repartoValido(montos: unknown, total: number): montos is number[] {
  return (
    Array.isArray(montos) &&
    montos.length >= 2 &&
    montos.every((monto) => Number.isSafeInteger(monto) && monto > 0) &&
    Number.isSafeInteger(total) &&
    montos.reduce((suma, monto) => suma + monto, 0) === total
  )
}
