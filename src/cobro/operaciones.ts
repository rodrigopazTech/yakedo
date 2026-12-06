import { limitarNumero, numeroCompleto, validarNumero } from "../acceso/numero.ts"
import { ErrorDeNegocio } from "../negocio/dominio/operaciones.ts"
import { ErrorPey, type ClientePey } from "../negocio/dominio/pey.ts"
import type { RepositorioNegocio } from "../negocio/dominio/repositorio.ts"
import { codigoAviso, conceptDeAviso } from "./aviso.ts"
import { conceptoQr, conceptoQrDividido } from "./concepto.ts"
import { indicesPagados, repartoValido, type PlanRestante } from "./division.ts"
import { cobroSigueVigente, type CobroGuardado, type PedidoParaCobro } from "./modelo.ts"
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
  return pedido.cobros.some((cobro) => cobroSigueVigente(cobro.estado, cobro.venceEn, ahora))
}

function avisoBloquea(pedido: PedidoParaCobro, ahora: number, parte?: number): boolean {
  return pedido.cobros.some((cobro) =>
    cobro.medio === "aviso" &&
    cobroSigueVigente(cobro.estado, cobro.venceEn, ahora) &&
    (typeof parte === "number" ? cobro.parte === parte : cobro.parte == null))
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
  if (avisoBloquea(pedido, reloj(), typeof parte === "number" ? parte : undefined)) {
    throw new ErrorDeNegocio("cobro-activo", "Hay un aviso activo. Espera a que se pague o venza.")
  }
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
      cobroSigueVigente(cobro.estado, cobro.venceEn, ahora))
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

export interface AvisoListo {
  cobroId: string
  codigo: number
  creadoEn: number
  venceEn: number
  horaServidor: number
  total: number
  numero: number
}

function unidadAzar(): number {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0] / 2 ** 32
}

async function telefonoParaAviso(
  pedido: PedidoParaCobro,
  telefono: string | null,
  repo: RepositorioNegocio,
  ahora: number,
  parte?: number,
): Promise<string> {
  if (telefono !== null && telefono !== "") {
    const escrito = limitarNumero(telefono)
    if (!numeroCompleto(escrito)) {
      throw new ErrorDeNegocio("datos", validarNumero(escrito) ?? "Escribe el celular de 10 números.")
    }
    return escrito
  }
  const vivo = pedido.cobros.find((cobro) =>
    cobro.medio === "aviso" && cobro.transactionId && cobroSigueVigente(cobro.estado, cobro.venceEn, ahora) &&
    (typeof parte === "number" ? cobro.parte === parte : cobro.parte == null))
  const guardado = vivo?.transactionId ? await repo.leerTelefonoAviso(vivo.transactionId) : null
  const limpio = guardado ? limitarNumero(guardado) : ""
  if (numeroCompleto(limpio) && limpio === guardado) return limpio
  throw new ErrorDeNegocio("datos", validarNumero(limpio) ?? "Escribe el celular de 10 números.")
}

/** Alta o reenvío. Sin teléfono reutiliza el del aviso vigente y arranca otro reloj. */
export async function crearCobroPn(
  uid: string,
  pedidoId: string,
  telefono: string | null,
  repo: RepositorioNegocio,
  pey: ClientePey,
  reloj: () => number,
  azar: () => number = unidadAzar,
  parte?: unknown,
): Promise<AvisoListo> {
  const pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado !== "Pendiente") throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  if (pedido.total <= 0) throw new ErrorDeNegocio("datos", "El pedido no tiene total.")
  let monto = pedido.total
  if (pedido.montos !== undefined || parte !== undefined) {
    const pagadas = indicesPagados(pedido.confirmaciones)
    if (!repartoValido(pedido.montos, pedido.total) || typeof parte !== "number" ||
        parte < 0 || parte >= pedido.montos.length || pagadas.has(parte)) {
      throw new ErrorDeNegocio("datos", "Revisa las partes pendientes del ticket.")
    }
    monto = pedido.montos[parte]
  }
  const telefono10 = await telefonoParaAviso(pedido, telefono, repo, reloj(), typeof parte === "number" ? parte : undefined)
  const bankAccountId = await repo.bankAccountActivo(uid)
  if (!bankAccountId) throw new ErrorDeNegocio("sin-cuenta", "CoDi se activa cuando tu cuenta quede lista.")
  const cobroId = crypto.randomUUID()
  const codigo = codigoAviso(azar())
  let creado
  try {
    creado = await pey.crearAviso({
      totalCentavos: monto,
      bankAccountId,
      telefono10,
      metadata: { negocioId: uid, pedidoId, cobroId },
      concept: conceptDeAviso(pedido.numero, codigo),
    })
  } catch (error) {
    if (error instanceof ErrorPey || error instanceof ErrorDeNegocio) {
      throw new ErrorDeNegocio("pey", "No se pudo enviar el aviso. Puedes reintentar o cobrar en efectivo.")
    }
    throw new ErrorDeNegocio("pey", "No se pudo enviar el aviso. Puedes reintentar o cobrar en efectivo.")
  }
  const creadoEn = reloj()
  try {
    await repo.guardarCobroAviso({
      uid,
      pedidoId,
      numero: pedido.numero,
      cobroId,
      transactionId: creado.transactionId,
      codiId: creado.codiId,
      codigo,
      telefono: telefono10,
      monto,
      ...(typeof parte === "number" ? { parte } : {}),
      creadoEn,
      venceEn: creadoEn + VIGENCIA_MS,
    })
  } catch (error) {
    if (error instanceof ErrorDeNegocio) throw error
    throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  }
  return {
    cobroId,
    codigo,
    creadoEn,
    venceEn: creadoEn + VIGENCIA_MS,
    horaServidor: creadoEn,
    total: monto,
    numero: pedido.numero,
  }
}

export type PlanUnificado = PlanRestante

/** Texto que mandó la función. El aviso genérico ocultaba la causa. */
export function mensajeDeServidor(error: unknown, respaldo: string): string {
  const crudo = error instanceof Error ? error.message.trim() : ""
  const texto = crudo.replace(/^functions\/[a-z-]+:\s*/i, "").trim()
  if (!texto || texto.toLowerCase() === "internal") return respaldo
  return texto
}

async function soltarVigentes(
  uid: string,
  pedido: PedidoParaCobro,
  repo: RepositorioNegocio,
  pey: ClientePey,
  ahora: number,
): Promise<void> {
  for (const resumen of pedido.cobros) {
    if (!cobroSigueVigente(resumen.estado, resumen.venceEn, ahora)) continue
    const cobro = await repo.leerCobroQr(uid, pedido.id, resumen.id)
    if (!cobro || !cobroSigueVigente(cobro.estado, cobro.venceEn, ahora)) continue
    if (cobro.medio === "aviso") await consultarAviso(uid, cobro, repo, pey, ahora)
    else if (cobro.codiQrId) await consultarCobro(uid, cobro, repo, pey, ahora)
    else await repo.marcarCobroVencido(uid, pedido.id, cobro.id)
  }
}

export async function unificarCobro(
  uid: string,
  pedidoId: string,
  repo: RepositorioNegocio,
  reloj: () => number,
  pey?: ClientePey,
): Promise<PlanUnificado> {
  let pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado !== "Pendiente") throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  if (pedido.montos !== undefined && !repartoValido(pedido.montos, pedido.total)) {
    throw new ErrorDeNegocio("datos", "Este pedido no está dividido.")
  }
  if (pey) await soltarVigentes(uid, pedido, repo, pey, reloj())
  pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado === "Pagado") throw new ErrorDeNegocio("cerrado", "Esta cuenta ya está cubierta.")
  if (pedido.estado !== "Pendiente") throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  try {
    return await repo.fijarPlan(uid, pedidoId, reloj())
  } catch (error) {
    if (error instanceof ErrorDeNegocio) throw error
    const mensaje = error instanceof Error ? error.message : ""
    if (mensaje.includes("cubiert")) throw new ErrorDeNegocio("cerrado", "Esta cuenta ya está cubierta.")
    if (mensaje.includes("cerrado") || mensaje.includes("cambió")) {
      throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
    }
    if (mensaje.includes("reunir")) throw new ErrorDeNegocio("datos", "No se pudo reunir el saldo.")
    throw new ErrorDeNegocio("datos", "No se pudo reunir el saldo. Inténtalo otra vez.")
  }
}

function pagoDeConsulta(consulta: QrConsultado, cobro: CobroGuardado, uid: string): PagoQr {
  return {
    codiQrId: cobro.codiQrId || null,
    amountCentavos: consulta.amountCentavos ?? cobro.monto,
    bankAccountId: null,
    datePaidMs: consulta.datePaidMs,
    transactionId: consulta.transactionId ?? cobro.transactionId,
    numRef: null,
    // La consulta de respaldo no crea el QR. Este null no es el concept del alta.
    concept: null,
    metadata: { negocioId: uid, pedidoId: cobro.pedidoId, cobroId: cobro.id },
    ...(cobro.medio === "aviso" ? { origen: "pn" as const } : {}),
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
      `respaldo_${cobro.medio === "aviso" ? cobro.transactionId : cobro.codiQrId}`,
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

async function consultarAviso(
  uid: string,
  cobro: CobroGuardado,
  repo: RepositorioNegocio,
  pey: ClientePey,
  ahora: number,
): Promise<"pagado" | "vencido" | "duplicado" | "no-esperado"> {
  if (!cobro.transactionId) {
    await repo.marcarCobroVencido(uid, cobro.pedidoId, cobro.id)
    return "vencido"
  }
  let consulta: QrConsultado
  try {
    consulta = await pey.consultarTransaccion(cobro.transactionId)
  } catch {
    await repo.marcarCobroVencido(uid, cobro.pedidoId, cobro.id)
    return "vencido"
  }
  if (consulta.status === "PAID") {
    const resultado = await repo.resolverPagoQr(
      `respaldo_${cobro.transactionId}`,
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
  if (cobro.estado === "abandonado") return { estado: "vencido", venceEn: cobro.venceEn }
  if (ahora < cobro.venceEn) return { estado: "activo", venceEn: cobro.venceEn }
  const estado = cobro.medio === "aviso"
    ? await consultarAviso(uid, cobro, repo, pey, ahora)
    : await consultarCobro(uid, cobro, repo, pey, ahora)
  return { estado, venceEn: cobro.venceEn }
}

export interface ResultadoCambioMetodo {
  estado: "pagado" | "vencido" | "duplicado" | "no-esperado" | "sin-aviso"
}

/**
 * Suelta el aviso vigente para cobrar por otro medio.
 * Reusa la consulta GET /transaction/:id de `vencerReloj` y el marcado vencido.
 * No hay endpoint de Pey para cancelar el push.
 */
export async function cambiarMetodoAviso(
  uid: string,
  pedidoId: string,
  repo: RepositorioNegocio,
  pey: ClientePey,
  reloj: () => number,
  parte?: unknown,
): Promise<ResultadoCambioMetodo> {
  const pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  if (pedido.estado !== "Pendiente") throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
  const ahora = reloj()
  const partePedida = typeof parte === "number" ? parte : undefined
  const aviso = pedido.cobros.find((cobro) =>
    cobro.medio === "aviso" &&
    cobroSigueVigente(cobro.estado, cobro.venceEn, ahora) &&
    (partePedida === undefined ? cobro.parte == null : cobro.parte === partePedida))
  if (!aviso) return { estado: "sin-aviso" }
  const cobro = await repo.leerCobroQr(uid, pedidoId, aviso.id)
  if (!cobro) return { estado: "sin-aviso" }
  const estado = await consultarAviso(uid, cobro, repo, pey, ahora)
  return { estado }
}

export async function cobrarParteEfectivo(
  uid: string,
  pedidoId: string,
  parte: number,
  repo: RepositorioNegocio,
  reloj: () => number,
): Promise<"pagado" | "parcial" | "ya-pagada" | "cerrado"> {
  if (!Number.isInteger(parte) || parte < 0) {
    throw new ErrorDeNegocio("datos", "Revisa las partes pendientes del ticket.")
  }
  const pedido = await repo.leerPedidoCobro(uid, pedidoId)
  if (!pedido) throw new ErrorDeNegocio("sin-pedido", "No encontramos el pedido.")
  const ahora = reloj()
  if (avisoBloquea(pedido, ahora, parte)) {
    throw new ErrorDeNegocio("cobro-activo", "Hay un aviso activo. Cambia de método antes de cobrar en efectivo.")
  }
  return repo.anotarEfectivoParte(uid, pedidoId, parte, ahora)
}
