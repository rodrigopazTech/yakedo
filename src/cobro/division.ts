export interface PartePagada {
  monto: number
  datePaid: number
  transactionId: string | null
}

export interface CuentaDividida {
  montos?: number[]
  confirmaciones?: PartePagada[]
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
