import { ErrorDeNegocio } from "../negocio/dominio/operaciones.ts"
import { ErrorPey, type ClientePey } from "../negocio/dominio/pey.ts"
import { MAXIMO_LIBRE_CENTAVOS } from "../venta/dominio.ts"
import type { TxCobro } from "./resolucion.ts"
import {
  type PagoListadoQr,
  type PagoQr,
} from "./pey-qr.ts"

/** QR de monto 0. En la tablet no se guarda la llave de Pey ni otros secretos. */
export interface QrFijoGuardado {
  bankAccountId: string
  codiQrId: string
  qrString: string
  creadoEn: number
}

export interface AlmacenQrFijo {
  bankAccountActivo(uid: string): Promise<string | null>
  leerQrFijo(uid: string): Promise<QrFijoGuardado | null>
  guardarQrFijo(uid: string, qr: QrFijoGuardado): Promise<void>
}

export const ALFABETO_DISPOSITIVO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const EVENTO_SIMULAR = "yakedo-simular-sin-internet"
export const EVENTO_QR = "yakedo-qr-fijo"

export interface VentaLocal {
  idLocal: string
  numeroProvisional: string
  tipo: "venta" | "libre"
  concepto: string | null
  items: { productoId: string | null; nombre: string; precioCentavos: number; cantidad: number }[]
  total: number
  creadoEn: number
  efectivo: { recibido: number; cambio: number } | null
  pedidoId: string | null
  numeroOficial: number | null
  efectivoAplicado: boolean
}

export interface PagoParaLigar {
  id: string
  amountCentavos: number
  datePaid: number
  transactionId: string | null
  pedidoId: string | null
  numero: number | null
}

export type ResultadoLigue =
  | "ligado"
  | "repetido"
  | "ya-aplicado"
  | "no-encontrado"
  | "monto-distinto"
  | "pedido-cerrado"
  | "otro-pedido"

/** La simulación no apaga la detección real: sin red, el modo se enciende solo. */
export function modoSinInternet(enLinea: boolean, simular: boolean): boolean {
  return simular || !enLinea
}

export function prefijoDispositivo(valores: ArrayLike<number>): string {
  let salida = ""
  for (let i = 0; i < 4; i++) {
    const n = Math.abs(Math.trunc(valores[i] ?? 0))
    salida += ALFABETO_DISPOSITIVO[n % ALFABETO_DISPOSITIVO.length]
  }
  return salida
}

/** Prefijo de la tablet + consecutivo local. No usa el contador de la nube. */
export function numeroProvisional(prefijo: string, consecutivo: number): string {
  const limpio = prefijo.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 4).padEnd(4, "X")
  const n = Math.max(1, Math.trunc(consecutivo))
  return `${limpio}-${String(n).padStart(4, "0")}`
}

export function esNumeroProvisional(valor: string): boolean {
  return /^[A-Z2-9]{4}-\d{4}$/.test(valor)
}

/**
 * Si ya sabemos la cuenta activa, el QR viejo de otra cuenta no se muestra.
 * `undefined`: todavía no llegó la cuenta, y se usa el de la tablet.
 * `null`: no hay cuenta activa.
 */
export function qrVigente(guardado: QrFijoGuardado | null, bankAccountId: string | null | undefined): QrFijoGuardado | null {
  if (!guardado?.codiQrId || !guardado.qrString || !guardado.bankAccountId) return null
  if (bankAccountId === undefined) return guardado
  if (bankAccountId === null || guardado.bankAccountId !== bankAccountId) return null
  return guardado
}

export function leerQrGuardado(json: unknown): QrFijoGuardado | null {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null
  const datos = json as Record<string, unknown>
  const bankAccountId = typeof datos.bankAccountId === "string" ? datos.bankAccountId.trim() : ""
  const codiQrId = typeof datos.codiQrId === "string" ? datos.codiQrId.trim() : ""
  const qrString = typeof datos.qrString === "string" ? datos.qrString.trim() : ""
  const creadoEn = typeof datos.creadoEn === "number" && Number.isFinite(datos.creadoEn) ? datos.creadoEn : 0
  if (!bankAccountId || !codiQrId || !qrString) return null
  return { bankAccountId, codiQrId, qrString, creadoEn }
}

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() ? valor.trim() : null
}

/** Concepto del QR de respaldo. Letras, números y espacios, dentro del tope de 40. */
export const CONCEPTO_QR_FIJO = "Yakedo QR fijo"

export async function asegurarQrFijo(
  uid: string,
  almacen: AlmacenQrFijo,
  pey: Pick<ClientePey, "crearQr">,
  reloj: () => number,
): Promise<QrFijoGuardado> {
  const bankAccountId = await almacen.bankAccountActivo(uid)
  if (!bankAccountId) {
    throw new ErrorDeNegocio("sin-cuenta", "CoDi se activa cuando tu cuenta quede lista.")
  }
  const guardado = await almacen.leerQrFijo(uid)
  if (guardado && guardado.bankAccountId === bankAccountId && guardado.codiQrId && guardado.qrString) {
    return guardado
  }
  let creado
  try {
    creado = await pey.crearQr({
      totalCentavos: 0,
      bankAccountId,
      fijo: true,
      concept: CONCEPTO_QR_FIJO,
      metadata: { negocioId: uid, pedidoId: "", cobroId: "" },
    })
  } catch (error) {
    if (error instanceof ErrorDeNegocio) throw error
    if (error instanceof ErrorPey) {
      throw new ErrorDeNegocio("pey", "No se pudo crear el QR de respaldo. Intenta otra vez.")
    }
    throw new ErrorDeNegocio("pey", "No se pudo crear el QR de respaldo. Intenta otra vez.")
  }
  const qr: QrFijoGuardado = {
    bankAccountId,
    codiQrId: creado.codiQrId,
    qrString: creado.qrString,
    creadoEn: reloj(),
  }
  await almacen.guardarQrFijo(uid, qr)
  return qr
}

export interface ConsultaQrFijo {
  qr: QrFijoGuardado | null
  /** false solo si el GET a Pey falló. Sin QR fijo no hay nada que consultar. */
  consultaOk: boolean
  pagos: PagoParaLigar[]
}

/**
 * Recorre los pagos que Pey lista para el QR fijo y los junta con los webhooks
 * que ya cayeron en pagosSinAsignar. Un `transactionId` queda en una sola fila.
 */
export async function consultarPagosQrFijo(
  uid: string,
  deps: {
    leerQrFijo: (uid: string) => Promise<QrFijoGuardado | null>
    listarSinAsignar: (codiQrId: string) => Promise<PagoParaLigar[]>
    resolverPagoQr: (webhookId: string, pago: PagoQr, ahora: number) => Promise<unknown>
    listarPagosDeQr: (codiQrId: string) => Promise<PagoListadoQr[]>
  },
  ahora: number,
): Promise<ConsultaQrFijo> {
  const qr = await deps.leerQrFijo(uid)
  if (!qr) return { qr: null, consultaOk: true, pagos: [] }
  let consultaOk = true
  try {
    const vistos = await deps.listarPagosDeQr(qr.codiQrId)
    for (const visto of vistos) {
      await deps.resolverPagoQr(`consulta_${idLigue(visto.transactionId)}`, pagoDeListado(qr.codiQrId, visto), ahora)
    }
  } catch {
    consultaOk = false
  }
  const pagos = juntarPagosQrFijo(await deps.listarSinAsignar(qr.codiQrId))
  return { qr, consultaOk, pagos }
}

function pagoDeListado(codiQrId: string, visto: PagoListadoQr): PagoQr {
  return {
    codiQrId,
    amountCentavos: visto.amountCentavos,
    bankAccountId: null,
    datePaidMs: visto.datePaidMs,
    transactionId: visto.transactionId,
    numRef: null,
    concept: visto.concept,
    trackingKey: visto.trackingKey,
    metadata: { negocioId: null, pedidoId: null, cobroId: null },
  }
}

/** Un transactionId, una fila. Si uno ya trae pedido, el duplicado también queda ligado. */
export function juntarPagosQrFijo(pagos: PagoParaLigar[]): PagoParaLigar[] {
  const porTx = new Map<string, PagoParaLigar>()
  const sinTx: PagoParaLigar[] = []
  for (const pago of pagos) {
    if (!Number.isSafeInteger(pago.amountCentavos) || pago.amountCentavos <= 0) continue
    if (!pago.transactionId) {
      sinTx.push(pago)
      continue
    }
    const previo = porTx.get(pago.transactionId)
    if (!previo) {
      porTx.set(pago.transactionId, pago)
      continue
    }
    porTx.set(pago.transactionId, {
      ...previo,
      pedidoId: previo.pedidoId ?? pago.pedidoId,
      numero: previo.numero ?? pago.numero,
    })
  }
  return [...porTx.values(), ...sinTx].sort((a, b) => b.datePaid - a.datePaid)
}

function idLigue(transactionId: string): string {
  return transactionId.replace(/[^0-9A-Za-z_-]/g, "_").slice(0, 200)
}

/**
 * Liga un pago sin asignar a una venta del mismo monto.
 * Idempotente como `aplicarPago`: el mismo pago o el mismo transactionId no se aplica dos veces.
 * No escribe `cobrosQr`: el QR fijo no pertenece a un solo pedido.
 */
export async function ligarPagoQrFijo(
  tx: TxCobro,
  entrada: {
    uid: string
    pagoId: string
    pedidoId: string
    ahora: number
    codiQrId: string
    qrString: string
  },
): Promise<ResultadoLigue> {
  const marca = `ligue_${entrada.pagoId}`
  if (await tx.leer(`webhooks/${marca}`)) return "repetido"
  const pago = await tx.leer(`pagosSinAsignar/${entrada.pagoId}`)
  if (!pago) return "no-encontrado"
  if (texto(pago.codiQrId) !== entrada.codiQrId) return "no-encontrado"
  const ya = texto(pago.pedidoId)
  if (ya && ya !== entrada.pedidoId) return "otro-pedido"
  if (ya === entrada.pedidoId) {
    tx.escribir(`webhooks/${marca}`, { tipo: "codi.qr.payment_received", resultado: "ya-aplicado" })
    return "ya-aplicado"
  }
  const transactionId = texto(pago.transactionId)
  if (transactionId) {
    const previo = await tx.leer(`liguesQr/${idLigue(transactionId)}`)
    if (previo) {
      const pedidoPrevio = texto(previo.pedidoId)
      tx.escribir(`webhooks/${marca}`, { tipo: "codi.qr.payment_received", resultado: "ya-aplicado" })
      if (pedidoPrevio) {
        tx.fusionar(`pagosSinAsignar/${entrada.pagoId}`, { pedidoId: pedidoPrevio, ligadoEn: entrada.ahora })
      }
      return "ya-aplicado"
    }
  }
  const rutaPedido = `negocios/${entrada.uid}/pedidos/${entrada.pedidoId}`
  const pedido = await tx.leer(rutaPedido)
  if (!pedido || pedido.estado === "Cancelado" || pedido.estado === "Pagado") return "pedido-cerrado"
  if (pedido.montos !== undefined && pedido.montos !== null) return "pedido-cerrado"
  const total = typeof pedido.total === "number" ? pedido.total : 0
  const monto = typeof pago.amountCentavos === "number" ? pago.amountCentavos : 0
  if (!Number.isSafeInteger(monto) || monto <= 0 || monto !== total) return "monto-distinto"
  const numero = typeof pedido.numero === "number" ? pedido.numero : 0
  const cobroId = `qr-fijo-${entrada.pagoId}`.replace(/[^0-9A-Za-z_-]/g, "_").slice(0, 200)
  const rutaCobro = `${rutaPedido}/cobros/${cobroId}`
  const datePaid = typeof pago.datePaid === "number" ? pago.datePaid : entrada.ahora
  tx.escribir(`webhooks/${marca}`, { tipo: "codi.qr.payment_received", resultado: "ligado" })
  tx.escribir(rutaCobro, {
    codiQrId: entrada.codiQrId,
    qrString: entrada.qrString,
    monto,
    creadoEn: entrada.ahora,
    venceEn: entrada.ahora,
    estado: "pagado",
    pagosResumen: [{ id: entrada.pagoId, tipo: "normal", transactionId, monto, datePaid }],
  })
  tx.escribir(`${rutaCobro}/pagos/${entrada.pagoId}`, {
    tipo: "normal",
    monto,
    datePaid,
    transactionId,
  })
  tx.fusionar(rutaPedido, { estado: "Pagado", metodo: "codi", pagadoEn: entrada.ahora })
  tx.fusionar(`pagosSinAsignar/${entrada.pagoId}`, {
    pedidoId: entrada.pedidoId,
    numero,
    ligadoEn: entrada.ahora,
  })
  if (transactionId) {
    tx.escribir(`liguesQr/${idLigue(transactionId)}`, {
      negocioId: entrada.uid,
      pedidoId: entrada.pedidoId,
      pagoId: entrada.pagoId,
    })
  }
  return "ligado"
}

export function ventaLocalNueva(entrada: {
  prefijo: string
  consecutivo: number
  tipo: "venta" | "libre"
  concepto: string | null
  items: VentaLocal["items"]
  total: number
  creadoEn: number
}): VentaLocal | null {
  const items = entrada.items.map((item) => ({
    productoId: item.productoId,
    nombre: item.nombre,
    precioCentavos: Math.trunc(item.precioCentavos),
    cantidad: Math.trunc(item.cantidad),
  }))
  const total = entrada.tipo === "libre"
    ? Math.trunc(entrada.total)
    : items.reduce((suma, item) => suma + item.precioCentavos * item.cantidad, 0)
  if (!Number.isSafeInteger(total) || total <= 0) return null
  if (entrada.tipo === "libre" && total > MAXIMO_LIBRE_CENTAVOS) return null
  if (entrada.tipo === "venta" && items.length === 0) return null
  const numero = numeroProvisional(entrada.prefijo, entrada.consecutivo)
  return {
    idLocal: `local-${numero}`,
    numeroProvisional: numero,
    tipo: entrada.tipo,
    concepto: entrada.tipo === "libre" ? entrada.concepto : null,
    items: entrada.tipo === "libre" ? [] : items,
    total,
    creadoEn: entrada.creadoEn,
    efectivo: null,
    pedidoId: null,
    numeroOficial: null,
    efectivoAplicado: false,
  }
}

export function faltaSincronizar(venta: VentaLocal): boolean {
  if (!venta.pedidoId) return true
  return Boolean(venta.efectivo) && !venta.efectivoAplicado
}

export function leerCola(json: unknown): VentaLocal[] {
  if (!Array.isArray(json)) return []
  return json.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const datos = item as Partial<VentaLocal>
    if (typeof datos.idLocal !== "string" || typeof datos.numeroProvisional !== "string") return []
    if (datos.tipo !== "venta" && datos.tipo !== "libre") return []
    if (typeof datos.total !== "number") return []
    const efectivo = datos.efectivo
    const efectivoLeido = efectivo && typeof efectivo === "object"
      && typeof efectivo.recibido === "number"
      && typeof efectivo.cambio === "number"
      ? { recibido: efectivo.recibido, cambio: efectivo.cambio }
      : null
    return [{
      idLocal: datos.idLocal,
      numeroProvisional: datos.numeroProvisional,
      tipo: datos.tipo,
      concepto: typeof datos.concepto === "string" ? datos.concepto : null,
      items: Array.isArray(datos.items) ? datos.items : [],
      total: datos.total,
      creadoEn: typeof datos.creadoEn === "number" ? datos.creadoEn : 0,
      efectivo: efectivoLeido,
      pedidoId: typeof datos.pedidoId === "string" ? datos.pedidoId : null,
      numeroOficial: typeof datos.numeroOficial === "number" ? datos.numeroOficial : null,
      efectivoAplicado: datos.efectivoAplicado === true,
    }]
  })
}

/**
 * Sube la cola. Si el alta ya quedó y el efectivo falla, el reintento no crea otro pedido.
 * El número provisional se conserva: lo manda `subir` junto con el número oficial.
 */
export async function sincronizarCola(
  cola: VentaLocal[],
  deps: {
    subir: (venta: VentaLocal) => Promise<{ id: string; numero: number }>
    cobrar: (venta: VentaLocal) => Promise<void>
    guardar: (cola: VentaLocal[]) => void
  },
): Promise<VentaLocal[]> {
  let actual = cola.map((venta) => ({ ...venta, items: venta.items.map((item) => ({ ...item })) }))
  const publicar = () => deps.guardar(actual.map((venta) => ({ ...venta, items: venta.items.map((item) => ({ ...item })) })))
  for (let i = 0; i < actual.length; i++) {
    let venta = actual[i]
    if (!venta || !faltaSincronizar(venta)) continue
    if (!venta.pedidoId) {
      const creado = await deps.subir(venta)
      venta = { ...venta, pedidoId: creado.id, numeroOficial: creado.numero }
      actual[i] = venta
      publicar()
    }
    if (venta.efectivo && !venta.efectivoAplicado && venta.pedidoId) {
      await deps.cobrar(venta)
      venta = { ...venta, efectivoAplicado: true }
      actual[i] = venta
      publicar()
    }
  }
  actual = actual.filter(faltaSincronizar)
  publicar()
  return actual
}
