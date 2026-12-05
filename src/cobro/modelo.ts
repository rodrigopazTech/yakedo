import type { CuentaDividida } from "./division.ts"

export interface CobroResumen {
  id: string
  venceEn: number
  creadoEn: number
  estado: string
  codiQrId: string | null
  qrString: string | null
  parte: number | null
  monto: number
  medio: "qr" | "aviso"
  codigo: number | null
  transactionId: string | null
}

export interface PedidoParaCobro extends CuentaDividida {
  id: string
  numero: number
  estado: "Pendiente" | "Pagado" | "Cancelado"
  total: number
  cobroActivoId: string | null
  cobros: CobroResumen[]
}

export interface CobroGuardado {
  id: string
  codiQrId: string
  qrString: string
  monto: number
  creadoEn: number
  venceEn: number
  estado: string
  pedidoId: string
  numero: number
  medio: "qr" | "aviso"
  codigo: number | null
  transactionId: string | null
}

export interface AvisoNuevo {
  uid: string
  pedidoId: string
  numero: number
  cobroId: string
  transactionId: string
  codiId: string | null
  codigo: number
  /** Diez números. Solo en el índice de servidor, nunca en el cobro que lee la tablet. */
  telefono: string
  monto: number
  creadoEn: number
  venceEn: number
  parte?: number
}

export function cobroSigueVigente(estado: string, venceEn: number, ahora: number): boolean {
  return estado !== "pagado" && estado !== "vencido" && estado !== "abandonado" && venceEn > ahora
}

export interface CobroNuevo {
  uid: string
  pedidoId: string
  numero: number
  cobroId: string
  codiQrId: string
  qrString: string
  monto: number
  creadoEn: number
  venceEn: number
  parte?: number
  activoAnterior?: string | null
  seguirActivo: boolean
}
