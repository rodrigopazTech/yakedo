import { conceptoAviso, sanitizarConcepto } from "./concepto.ts"
import {
  EXPIRACION_QR,
  centavosDeAmount,
  millisDePey,
  pesosPey,
  type MetaCobro,
  type PagoQr,
  type QrConsultado,
} from "./pey-qr.ts"

/**
 * Campo del celular en POST /codi/pn.
 * OpenAPI de Pey (docs.pey.mx, versión 2026-10-20): `phoneNumber`,
 * obligatorio, patrón `^[0-9]{10}$`, sin +52.
 * Si Pey lo renombra, cambia solo esta constante.
 */
export const CAMPO_TELEFONO_PN = "phoneNumber"

/**
 * Esquema provisional del código que ve el cliente.
 * El ejemplo aprobado es `codigo 47`: entero de 0 a 99.
 * No es campo de Pey: viaja dentro del concept. Cada envío genera uno nuevo.
 */
export const CODIGO_AVISO_MAXIMO = 99

export const TIPO_PAGO_PN = "codi.pn.payment_received"

export interface SolicitudPn {
  totalCentavos: number
  bankAccountId: string
  metadata: MetaCobro
  /** Diez números, sin +52. El llamador ya lo validó. */
  telefono10: string
  concept: string
}

export interface AvisoCreado {
  transactionId: string
  codiId: string | null
}

export function codigoAviso(unidad: number): number {
  if (!Number.isFinite(unidad)) return 0
  const fraccion = unidad - Math.floor(unidad)
  const base = fraccion >= 0 && fraccion < 1 ? fraccion : 0
  return Math.min(CODIGO_AVISO_MAXIMO, Math.max(0, Math.floor(base * (CODIGO_AVISO_MAXIMO + 1))))
}

/** Cuerpo de POST /codi/pn. Mismas piezas que el QR, más el celular. */
export function cuerpoCrearPn(solicitud: SolicitudPn): {
  amount: number
  expiration: number
  bankAccountId: string
  concept: string
  metadata: MetaCobro
} & Record<string, unknown> {
  return {
    amount: pesosPey(solicitud.totalCentavos),
    [CAMPO_TELEFONO_PN]: solicitud.telefono10,
    expiration: EXPIRACION_QR,
    bankAccountId: solicitud.bankAccountId,
    concept: sanitizarConcepto(solicitud.concept),
    metadata: {
      negocioId: solicitud.metadata.negocioId,
      pedidoId: solicitud.metadata.pedidoId,
      cobroId: solicitud.metadata.cobroId,
    },
  }
}

export function conceptDeAviso(numero: number, codigo: number): string {
  return conceptoAviso(numero, codigo)
}

function objeto(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {}
  return valor as Record<string, unknown>
}

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() ? valor.trim() : null
}

/** Respuesta 200 de POST /codi/pn: `transactionId` y `codiId`. */
export function leerAvisoCreado(json: unknown): AvisoCreado | null {
  const obj = objeto(json)
  const transactionId = texto(obj.transactionId)
  if (!transactionId) return null
  return { transactionId, codiId: texto(obj.codiId) }
}

function meta(valor: unknown): PagoQr["metadata"] {
  const obj = objeto(valor)
  return {
    negocioId: texto(obj.negocioId),
    pedidoId: texto(obj.pedidoId),
    cobroId: texto(obj.cobroId),
  }
}

/** La doc pone la metadata nuestra en `metadata.externalMetadata`. Si viene en la raíz, también. */
function metaDelAviso(valor: unknown): PagoQr["metadata"] {
  const obj = objeto(valor)
  const externa = objeto(obj.externalMetadata)
  const anidada = meta(externa)
  if (anidada.negocioId || anidada.pedidoId || anidada.cobroId) return anidada
  return meta(obj)
}

export function leerPagoPn(json: unknown): PagoQr | null {
  const obj = objeto(json)
  const tipo = texto(obj.type) ?? texto(obj.event)
  if (tipo !== TIPO_PAGO_PN) return null
  const anidado = objeto(obj.data ?? obj.payload)
  const fuente = Object.keys(anidado).length > 0 ? { ...obj, ...anidado } : obj
  return {
    codiQrId: null,
    amountCentavos: centavosDeAmount(fuente.amount) ?? 0,
    bankAccountId: texto(fuente.bankAccountId),
    datePaidMs: millisDePey(fuente.datePaid),
    transactionId: texto(fuente.transactionId),
    numRef: texto(fuente.numRef),
    concept: texto(fuente.concept),
    metadata: metaDelAviso(fuente.metadata),
    origen: "pn",
  }
}

/** GET /transaction/:id. Documenta `id`, `status` (PENDING | PAID) y `datePaid` en segundos. */
export function leerTransaccionConsultada(json: unknown): QrConsultado {
  const obj = objeto(json)
  const anidado = objeto(obj.data ?? obj.transaction)
  const fuente = texto(anidado.status) || anidado.datePaid != null || texto(anidado.id) ? anidado : obj
  return {
    status: texto(fuente.status),
    datePaidMs: millisDePey(fuente.datePaid),
    transactionId: texto(fuente.id) ?? texto(fuente.transactionId),
    amountCentavos: centavosDeAmount(fuente.amount),
  }
}
