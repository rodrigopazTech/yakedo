import { ErrorDeNegocio } from "../negocio/dominio/operaciones.ts"
import { ErrorPey, type ClientePey } from "../negocio/dominio/pey.ts"
import type { RepositorioNegocio } from "../negocio/dominio/repositorio.ts"
import { conceptoQr, conceptoQrDividido } from "./concepto.ts"
import { indicesPagados, repartoValido } from "./division.ts"
import type { CobroGuardado, PedidoParaCobro } from "./modelo.ts"
import { VIGENCIA_MS } from "./reloj.ts"
import type { PagoQr, QrConsultado } from "./pey-qr.ts"

export interface QrListo {
  cobroId: string
  codiQrId: string
  qrString: string
  creadoEn: number
  venceEn: number
  horaServidor: number
  otroCobro: boolean
  total: number
  numero: number
}

function vigente(pedido: PedidoParaCobro, ahora: number): boolean {
  return pedido.cobros.some((cobro) => cobro.estado !== "pagado" && cobro.estado !== "vencido" && cobro.venceEn > ahora)
}

export async function crearCobroQr(
  uid: string,
  pedidoId: string,
  repo: RepositorioNegocio,
  pey: ClientePey,
  reloj: () => number,
  parte?: unknown,
): Promise<QrListo> {
  const pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado !== "Pendiente") {
    throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  }
  if (pedido.total <= 0) throw new ErrorDeNegocio("datos", "El pedido no tiene total.")
  let monto = pedido.total
  if (pedido.montos !== undefined || parte !== undefined) {
    const pagadas = indicesPagados(pedido.confirmaciones)
    if (!repartoValido(pedido.montos, pedido.total) || typeof parte !== "number" ||
        parte < 0 || parte >= pedido.montos.length || pagadas.has(parte)) {
      throw new ErrorDeNegocio("datos", "Revisa las partes pendientes del ticket.")
    }
    monto = pedido.montos[parte]
    const ahora = reloj()
    const vivo = pedido.cobros.find((cobro) =>
      cobro.parte === parte && cobro.qrString && cobro.codiQrId &&
      cobro.estado !== "pagado" && cobro.estado !== "vencido" && cobro.venceEn > ahora)
    if (vivo?.qrString && vivo.codiQrId) {
      if (pedido.cobroActivoId !== vivo.id) await repo.enfocarCobro(uid, pedidoId, vivo.id)
      return {
        cobroId: vivo.id,
        codiQrId: vivo.codiQrId,
        qrString: vivo.qrString,
        creadoEn: vivo.creadoEn,
        venceEn: vivo.venceEn,
        horaServidor: ahora,
        otroCobro: false,
        total: monto,
        numero: pedido.numero,
      }
    }
  }
  const bankAccountId = await repo.bankAccountActivo(uid)
  if (!bankAccountId) {
    throw new ErrorDeNegocio("sin-cuenta", "CoDi se activa cuando tu cuenta quede lista.")
  }
  const cobroId = crypto.randomUUID()
  const otroCobro = vigente(pedido, reloj())
  const concept = typeof parte === "number" && pedido.montos
    ? conceptoQrDividido(pedido.numero, parte, pedido.montos.length)
    : conceptoQr(pedido.numero)
  let creado
  try {
    creado = await pey.crearQr({
      totalCentavos: monto,
      bankAccountId,
      metadata: { negocioId: uid, pedidoId, cobroId },
      concept,
    })
  } catch (error) {
    if (error instanceof ErrorPey || error instanceof ErrorDeNegocio) {
      throw new ErrorDeNegocio("pey", "No se pudo crear el cobro. Puedes reintentar o cobrar en efectivo.")
    }
    throw new ErrorDeNegocio("pey", "No se pudo crear el cobro. Puedes reintentar o cobrar en efectivo.")
  }
  const creadoEn = reloj()
  const venceEn = creadoEn + VIGENCIA_MS
  await repo.guardarCobroQr({
    uid,
    pedidoId,
    numero: pedido.numero,
    cobroId,
    codiQrId: creado.codiQrId,
    qrString: creado.qrString,
    monto,
    ...(typeof parte === "number" ? { parte, activoAnterior: pedido.cobroActivoId } : {}),
    creadoEn,
    venceEn,
    seguirActivo: true,
  })
  return {
    cobroId,
    codiQrId: creado.codiQrId,
    qrString: creado.qrString,
    creadoEn,
    venceEn,
    horaServidor: creadoEn,
    otroCobro,
    total: monto,
    numero: pedido.numero,
  }
}

export interface PlanUnificado {
  restante: number
  montos: number[] | null
  parte: number
}

export async function unificarCobro(
  uid: string,
  pedidoId: string,
  repo: RepositorioNegocio,
  reloj: () => number,
): Promise<PlanUnificado> {
  const pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado !== "Pendiente") throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  if (!repartoValido(pedido.montos, pedido.total)) {
    throw new ErrorDeNegocio("datos", "Este pedido no está dividido.")
  }
  if (vigente(pedido, reloj())) {
    throw new ErrorDeNegocio("cobro-activo", "Hay un cobro activo. Espera a que venza o cóbralo.")
  }
  const confirmaciones = pedido.confirmaciones ?? []
  const pagado = confirmaciones.reduce((suma, parte) => suma + parte.monto, 0)
  const restante = pedido.total - pagado
  if (!Number.isSafeInteger(restante) || restante <= 0) {
    throw new ErrorDeNegocio("cerrado", "Esta cuenta ya está cubierta.")
  }
  const parte = confirmaciones.length
  const montos = parte === 0 ? null : [...confirmaciones.map((pago) => pago.monto), restante]
  if (montos && !repartoValido(montos, pedido.total)) {
    throw new ErrorDeNegocio("datos", "No se pudo reunir el saldo.")
  }
  try {
    await repo.fijarPlan(uid, pedidoId, montos, parte, reloj())
  } catch (error) {
    if (error instanceof ErrorDeNegocio) throw error
    const mensaje = error instanceof Error ? error.message : ""
    if (mensaje.includes("cerrado") || mensaje.includes("cambió")) {
      throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
    }
    throw new ErrorDeNegocio("cobro-activo", "Hay un cobro activo. Espera a que venza o cóbralo.")
  }
  return { restante, montos, parte }
}

function pagoDeConsulta(consulta: QrConsultado, cobro: CobroGuardado, uid: string): PagoQr {
  return {
    codiQrId: cobro.codiQrId,
    amountCentavos: consulta.amountCentavos ?? cobro.monto,
    bankAccountId: null,
    datePaidMs: consulta.datePaidMs,
    transactionId: consulta.transactionId,
    numRef: null,
    // La consulta de respaldo no crea el QR. Este null no es el concept del alta.
    concept: null,
    metadata: { negocioId: uid, pedidoId: cobro.pedidoId, cobroId: cobro.id },
  }
}

/**
 * Consulta de respaldo. No es callable y no hay botón «Revisar pago»:
 * la usa el reloj de Yakedo al llegar a cero.
 */
export async function consultarCobro(
  uid: string,
  cobro: CobroGuardado,
  repo: RepositorioNegocio,
  pey: ClientePey,
  ahora: number,
): Promise<"pagado" | "vencido" | "duplicado" | "no-esperado"> {
  let consulta: QrConsultado
  try {
    consulta = await pey.consultarQr(cobro.codiQrId)
  } catch {
    await repo.marcarCobroVencido(uid, cobro.pedidoId, cobro.id)
    return "vencido"
  }
  if (consulta.status === "PAID") {
    const resultado = await repo.resolverPagoQr(
      `respaldo_${cobro.codiQrId}`,
      pagoDeConsulta(consulta, cobro, uid),
      ahora,
    )
    if (resultado === "normal" || resultado === "ya-aplicado" || resultado === "repetido") return "pagado"
    if (resultado === "duplicado") return "duplicado"
    if (resultado === "no-esperado") return "no-esperado"
  }
  await repo.marcarCobroVencido(uid, cobro.pedidoId, cobro.id)
  return "vencido"
}

export async function vencerReloj(
  uid: string,
  pedidoId: string,
  cobroId: string,
  repo: RepositorioNegocio,
  pey: ClientePey,
  ahora: number,
): Promise<{ estado: "activo" | "pagado" | "vencido" | "duplicado" | "no-esperado"; venceEn: number | null }> {
  const cobro = await repo.leerCobroQr(uid, pedidoId, cobroId)
  if (!cobro) throw new ErrorDeNegocio("sin-pedido", "No encontramos el cobro.")
  if (cobro.estado === "pagado") return { estado: "pagado", venceEn: cobro.venceEn }
  if (ahora < cobro.venceEn) return { estado: "activo", venceEn: cobro.venceEn }
  const estado = await consultarCobro(uid, cobro, repo, pey, ahora)
  return { estado, venceEn: cobro.venceEn }
}
