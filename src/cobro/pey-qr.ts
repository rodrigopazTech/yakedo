import { sanitizarConcepto } from "./concepto.ts"

/**
 * Campos de Pey que este código supone. Falta confirmarlos con la key real:
 * - POST /codi/qr pide `amount` (pesos, no centavos), `expiration`, `bankAccountId`,
 *   `metadata` y `concept`. El 3 dic 2026 se confirmó que Pey recorta `concept` a 40.
 *   El texto se limpia en `concepto.ts` antes de enviarlo.
 * - La respuesta trae `qrString`. El id se lee de `id` y, si no viene, de `codiQrId`
 *   (el spike del 16 nov devolvió `id`; el del 17 nov nombra `codiQrId`).
 * - El webhook trae los campos en la raíz o en `data`: amount, codiQrId, bankAccountId,
 *   datePaid (ISO, milisegundos o segundos), transactionId, numRef, concept, metadata.
 * - GET /transaction/codi/qr/:id de un cobro de una venta se lee con `leerQrConsultado`
 *   (`status`, `datePaid` y, si vienen, `transactionId` y `amount`).
 * - El mismo GET, sobre un QR fijo de monto 0, lista todos los pagos. Confirmado
 *   el 3 dic 2026 con el QR `358728548a`, pagado dos veces ($0.01 y $0.02): cada
 *   pago viene PAID, del más nuevo al más viejo, con `transactionId`, `amount`
 *   (el monto), `datePaid`, `concept` (el concepto) y `trackingKey`. La respuesta
 *   pagina con `nextToken`. El nombre del arreglo no vino en esa nota.
 */

export const EXPIRACION_QR = 360

/** No vence. Solo el QR fijo del comercio; el cobro de una venta sigue en 360. */
export const EXPIRACION_QR_FIJO = 0

/**
 * Tope de páginas del GET del QR fijo. Cada página trae `nextToken`
 * y se pide la siguiente con ese mismo nombre en la query.
 */
export const TOPE_PAGINAS_QR = 20

export const PARAM_PAGINA_QR = "nextToken"

export interface MetaCobro {
  negocioId: string
  pedidoId: string
  cobroId: string
}

export interface SolicitudQr {
  totalCentavos: number
  bankAccountId: string
  metadata: MetaCobro
  /** Texto del cobro. Se sanitiza y recorta antes de salir. No es la nota del pedido. */
  concept: string
  /** QR fijo: amount 0 y expiration 0. El cobro de una venta no lo manda. */
  fijo?: boolean
}

export interface QrCreado {
  /** Pendiente de confirmar: hoy es `id`, con respaldo `codiQrId`. */
  codiQrId: string
  qrString: string
}

export interface QrConsultado {
  status: string | null
  datePaidMs: number | null
  transactionId: string | null
  amountCentavos: number | null
}

export interface PagoQr {
  codiQrId: string | null
  amountCentavos: number
  bankAccountId: string | null
  datePaidMs: number | null
  transactionId: string | null
  numRef: string | null
  concept: string | null
  /** Clave de rastreo del pago listado. El webhook no la trae en la raíz. */
  trackingKey?: string | null
  metadata: { negocioId: string | null; pedidoId: string | null; cobroId: string | null }
  /** El webhook push lo marca. El QR lo deja vacío. */
  origen?: "pn"
}

export function pesosPey(centavos: number): number {
  return Number((Math.trunc(centavos) / 100).toFixed(2))
}

/** Cuerpo de POST /codi/qr. Sin qrImage, sin /codi/pn y sin campos de más. */
export function cuerpoCrearQr(solicitud: SolicitudQr): {
  amount: number
  expiration: number
  bankAccountId: string
  metadata: MetaCobro
  concept: string
} {
  return {
    amount: solicitud.fijo ? 0 : pesosPey(solicitud.totalCentavos),
    expiration: solicitud.fijo ? EXPIRACION_QR_FIJO : EXPIRACION_QR,
    bankAccountId: solicitud.bankAccountId,
    concept: sanitizarConcepto(solicitud.concept),
    metadata: {
      negocioId: solicitud.metadata.negocioId,
      pedidoId: solicitud.metadata.pedidoId,
      cobroId: solicitud.metadata.cobroId,
    },
  }
}

function objeto(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {}
  return valor as Record<string, unknown>
}

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() ? valor.trim() : null
}

export function centavosDeAmount(valor: unknown): number | null {
  const numero = typeof valor === "number" ? valor : typeof valor === "string" && valor.trim() ? Number(valor) : Number.NaN
  if (!Number.isFinite(numero)) return null
  return Math.round(numero * 100)
}

/** ISO, milisegundos o segundos. El formato exacto de `datePaid` sigue pendiente. */
export function millisDePey(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    if (valor > 1e12) return Math.trunc(valor)
    if (valor > 1e9) return Math.trunc(valor * 1000)
    return null
  }
  if (typeof valor === "string" && valor.trim()) {
    const ms = Date.parse(valor)
    return Number.isFinite(ms) ? ms : null
  }
  return null
}

export function leerQrCreado(json: unknown): QrCreado | null {
  const obj = objeto(json)
  const codiQrId = texto(obj.id) ?? texto(obj.codiQrId)
  const qrString = texto(obj.qrString)
  if (!codiQrId || !qrString) return null
  return { codiQrId, qrString }
}

export function leerQrConsultado(json: unknown): QrConsultado {
  const obj = objeto(json)
  const anidado = objeto(obj.data ?? obj.transaction ?? obj)
  const fuente = texto(anidado.status) || anidado.datePaid != null ? anidado : obj
  return {
    status: texto(fuente.status),
    datePaidMs: millisDePey(fuente.datePaid),
    transactionId: texto(fuente.transactionId),
    amountCentavos: centavosDeAmount(fuente.amount),
  }
}

export interface PagoListadoQr {
  status: string | null
  datePaidMs: number | null
  transactionId: string
  amountCentavos: number
  concept: string | null
  trackingKey: string | null
}

export interface PaginaPagosQr {
  pagos: PagoListadoQr[]
  nextToken: string | null
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return Boolean(valor) && typeof valor === "object" && !Array.isArray(valor)
}

/** Arreglo de la raíz cuyos objetos traen `transactionId`. El nombre no está confirmado. */
function listaDePagos(valor: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(valor)) return null
  const objetos = valor.filter(esRegistro)
  if (!objetos.some((item) => texto(item.transactionId))) return null
  return objetos
}

function listasEn(obj: Record<string, unknown>): Record<string, unknown>[][] {
  const listas: Record<string, unknown>[][] = []
  for (const valor of Object.values(obj)) {
    const lista = listaDePagos(valor)
    if (lista) listas.push(lista)
  }
  return listas
}

function pagoDeItem(item: Record<string, unknown>): PagoListadoQr | null {
  const transactionId = texto(item.transactionId)
  const amountCentavos = centavosDeAmount(item.amount)
  const status = texto(item.status)
  if (!transactionId || amountCentavos == null || amountCentavos <= 0) return null
  if (status && status !== "PAID") return null
  return {
    status,
    datePaidMs: millisDePey(item.datePaid),
    transactionId,
    amountCentavos,
    concept: texto(item.concept),
    trackingKey: texto(item.trackingKey),
  }
}

/** Una página del GET. Conserva el orden (más nuevo primero) y no repite `transactionId`. */
export function leerPaginaPagosQr(json: unknown): PaginaPagosQr {
  if (Array.isArray(json)) {
    return { pagos: deduplicarPagos((listaDePagos(json) ?? []).map(pagoDeItem)), nextToken: null }
  }
  const raiz = objeto(json)
  const data = objeto(raiz.data)
  const fuente = listasEn(raiz).length > 0 ? raiz : listasEn(data).length > 0 ? data : raiz
  const listas = listasEn(fuente)
  const crudos = listas.length > 0 ? listas.flat() : esRegistro(fuente) && texto(fuente.transactionId) ? [fuente] : []
  return {
    pagos: deduplicarPagos(crudos.map(pagoDeItem)),
    nextToken: texto(fuente.nextToken) ?? texto(raiz.nextToken),
  }
}

export function deduplicarPagos(pagos: (PagoListadoQr | null)[]): PagoListadoQr[] {
  const vistos = new Set<string>()
  const unicos: PagoListadoQr[] = []
  for (const pago of pagos) {
    if (!pago || vistos.has(pago.transactionId)) continue
    vistos.add(pago.transactionId)
    unicos.push(pago)
  }
  return unicos
}

function meta(valor: unknown): PagoQr["metadata"] {
  const obj = objeto(valor)
  return {
    negocioId: texto(obj.negocioId),
    pedidoId: texto(obj.pedidoId),
    cobroId: texto(obj.cobroId),
  }
}

/** Solo el escalar `datePaid`, para el log del webhook. Sin el resto del payload. */
export function datePaidCrudo(json: unknown): string | number | null {
  const obj = objeto(json)
  const anidado = objeto(obj.data ?? obj.payload)
  const fuente = anidado.datePaid != null ? anidado : obj
  const valor = fuente.datePaid
  if (typeof valor === "number" && Number.isFinite(valor)) return valor
  if (typeof valor === "string" && valor.trim()) return valor.trim()
  return null
}

export function webhookEscribio(resultado: string): boolean {
  return resultado !== "incompleto" && resultado !== "repetido" && resultado !== "firma" && resultado !== "metodo"
}

/** Log del webhook. Solo tiempos y el resultado; sin cuerpo, firma, secreto ni datos de la persona. */
export function lineaTiempoWebhook(entrada: {
  recibidoEn: number
  webhookTimestamp: string
  datePaid: string | number | null
  duracionMs: number
  escrito: boolean
  resultado: string
}): string {
  return JSON.stringify({
    msg: "webhookPey",
    recibidoEn: new Date(entrada.recibidoEn).toISOString(),
    webhookTimestamp: entrada.webhookTimestamp,
    datePaid: entrada.datePaid,
    duracionMs: entrada.duracionMs,
    escrito: entrada.escrito,
    resultado: entrada.resultado,
  })
}

export function leerPagoQr(json: unknown): PagoQr | null {
  const obj = objeto(json)
  const tipo = texto(obj.type) ?? texto(obj.event)
  if (tipo !== "codi.qr.payment_received") return null
  const anidado = objeto(obj.data ?? obj.payload)
  const fuente = Object.keys(anidado).length > 0 ? { ...obj, ...anidado } : obj
  return {
    codiQrId: texto(fuente.codiQrId),
    amountCentavos: centavosDeAmount(fuente.amount) ?? 0,
    bankAccountId: texto(fuente.bankAccountId),
    datePaidMs: millisDePey(fuente.datePaid),
    transactionId: texto(fuente.transactionId),
    numRef: texto(fuente.numRef),
    concept: texto(fuente.concept),
    metadata: meta(fuente.metadata),
  }
}
