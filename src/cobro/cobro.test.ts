import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { hmacSha256, verificarFirma } from "../negocio/dominio/firma.ts"
import { MemoriaNegocio } from "../negocio/dominio/memoria.ts"
import { recibirEvento } from "../negocio/dominio/operaciones.ts"
import { crearClientePey, PEY_BASE } from "../negocio/dominio/pey.ts"
import { LISTA_INICIAL, fechaLista, lineaBancos, listaDe, textoNoSirven } from "./bancos.ts"
import { pantallaAlCobrar, parteSiguiente } from "./division.ts"
import { conceptoQr, conceptoQrDividido } from "./concepto.ts"
import { crearCobroQr, mensajeDeServidor, unificarCobro, vencerReloj } from "./operaciones.ts"
import { cuerpoCrearQr, leerPagoQr, leerQrCreado, leerQrConsultado, type PagoQr } from "./pey-qr.ts"
import { debeEscuchar, desfaseReloj, restanteCobro, VIGENCIA_MS } from "./reloj.ts"
import {
  etiquetaQrParte,
  fraseQrActivo,
  primerAviso,
  subtituloQr,
  vistaAyuda,
  vistaDuplicado,
  vistaEfectivoActivo,
  vistaHoja,
  vistaNoEsperado,
  vistaQr,
  vistaVencido,
} from "./vistas.ts"
import type { PedidoLeido } from "../venta/dominio.ts"

const SECRETO = "whsec_" + btoa("secreto-de-prueba-yakedo")
const AHORA = Date.parse("2026-11-22T18:41:00.000Z")

function pedidoPendiente(repo: MemoriaNegocio, total = 12200) {
  repo.sembrarPedido("ana", "p1", {
    numero: 43,
    estado: "Pendiente",
    total,
    cobroActivoId: null,
  })
  repo.sembrarPedido("ana", "cuenta-marca", {})
}

async function cuentaActiva(repo: MemoriaNegocio) {
  await repo.guardarAlta({
    uid: "ana",
    negocio: { nombre: "La Esquina", nombreLegal: "Ana López", tipoPersona: "fisica", correo: null },
    cuenta: {
      actual: { bankAccountId: "ba_ana", estado: "ACTIVE", banco: "BBVA México", ultimos4: "7893", claveBanco: "012" },
      nueva: null,
      seguirConActual: null,
    },
    privado: { clabeActual: "012180001234567893", clabeNueva: null },
    clabe: "012180001234567893",
    bankAccountIdAnterior: null,
  })
}

function peyQr(opciones?: { status?: number; cuerpo?: unknown; consulta?: unknown }) {
  const llamadas: { url: string; body: unknown; method: string }[] = []
  const fetchMock: typeof fetch = async (entrada, init) => {
    const url = String(entrada)
    llamadas.push({
      url,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) as unknown : null,
    })
    if ((opciones?.status ?? 201) >= 400) return new Response("no", { status: opciones?.status ?? 500 })
    if (url.includes("/transaction/codi/qr/")) {
      return new Response(JSON.stringify(opciones?.consulta ?? { status: "PENDING" }))
    }
    return new Response(JSON.stringify(opciones?.cuerpo ?? { id: "qr_1", qrString: "cadena-qr" }), { status: 201 })
  }
  return {
    llamadas,
    cliente: crearClientePey({ apiKey: "llave-falsa", fetch: fetchMock, baseUrl: PEY_BASE }),
  }
}

function pago(parcial: Partial<PagoQr> = {}): PagoQr {
  return {
    codiQrId: "qr_1",
    amountCentavos: 12200,
    bankAccountId: "ba_ana",
    datePaidMs: AHORA + 60_000,
    transactionId: "tx_1",
    numRef: "1",
    concept: "Ticket 0043",
    metadata: { negocioId: "ana", pedidoId: "p1", cobroId: "c1" },
    ...parcial,
  }
}

async function firmado(cuerpo: string, id = "msg_1") {
  const marca = String(Math.floor(AHORA / 1000))
  const firma = await hmacSha256(SECRETO, `${id}.${marca}.${cuerpo}`)
  return { id, marca, firma: `v1,${firma}`, cuerpo }
}

describe("crear el QR", () => {
  it("manda expiration 360, la cuenta y el metadata, y no usa el monto del cliente", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo, 12200)
    await cuentaActiva(repo)
    const pey = peyQr()
    const listo = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)
    const cuerpo = pey.llamadas[0]?.body as Record<string, unknown>
    expect(pey.llamadas[0]?.url).toBe("https://api.pey.mx/codi/qr")
    expect(pey.llamadas[0]?.method).toBe("POST")
    expect(Object.keys(cuerpo).sort()).toEqual(["amount", "bankAccountId", "concept", "expiration", "metadata"])
    expect(cuerpo).toEqual(cuerpoCrearQr({
      totalCentavos: 12200,
      bankAccountId: "ba_ana",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: listo.cobroId },
      concept: conceptoQr(43),
    }))
    expect(cuerpo.expiration).toBe(360)
    expect(cuerpo.amount).toBe(122)
    expect(cuerpo.concept).toBe("Yakedo T43")
    expect(cuerpo.concept).not.toBeNull()
    expect(listo.qrString).toBe("cadena-qr")
    expect(listo.codiQrId).toBe("qr_1")
    expect(listo.venceEn - listo.creadoEn).toBe(VIGENCIA_MS)
    expect(repo.doc(`cobrosQr/qr_1`)).toMatchObject({ pedidoId: "p1", negocioId: "ana" })
    expect(repo.doc("negocios/ana/pedidos/p1")?.cobroActivoId).toBe(listo.cobroId)
  })

  it("lee el id de codiQrId si Pey no manda id", () => {
    expect(leerQrCreado({ codiQrId: "desde-respaldo", qrString: "abc" })?.codiQrId).toBe("desde-respaldo")
    expect(leerQrCreado({ id: "principal", codiQrId: "respaldo", qrString: "abc" })?.codiQrId).toBe("principal")
  })

  it("no dibuja un QR si Pey falla y el pedido sigue pendiente", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyQr({ status: 500 })
    await expect(crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)).rejects.toThrow(/reintentar o cobrar en efectivo/)
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Pendiente")
    expect(repo.doc("negocios/ana/pedidos/p1")?.cobroActivoId).toBeNull()
  })

  it("cobra cualquier parte pendiente, reutiliza su QR y el pago marca esa casilla", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 9,
      estado: "Pendiente",
      total: 30,
      montos: [10, 10, 10],
      confirmaciones: [{ monto: 10, datePaid: AHORA, transactionId: "tx", parte: 0 }],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const leido = await repo.leerPedidoCobro("ana", "p1")
    expect(leido && pantallaAlCobrar(leido, AHORA)).toBe("partes")
    expect(leido && parteSiguiente(leido)).toBe(1)
    const peyParte = peyQr({ cuerpo: { id: "qr_parte", qrString: "qr-parte" } })
    const primero = await crearCobroQr("ana", "p1", repo, peyParte.cliente, () => AHORA, 2)
    const cuerpoParte = peyParte.llamadas[0]?.body as { amount: number; concept: string }
    expect(cuerpoParte.amount).toBe(0.1)
    expect(cuerpoParte.concept).toBe("Yakedo T9 QR3 de 3")
    expect(cuerpoParte.concept).toBe(conceptoQrDividido(9, 2, 3))
    const otra = await crearCobroQr("ana", "p1", repo, peyParte.cliente, () => AHORA, 2)
    expect(otra.qrString).toBe(primero.qrString)
    expect(peyParte.llamadas).toHaveLength(1)
    expect(await repo.resolverPagoQr("wh_parte", pago({
      codiQrId: primero.codiQrId,
      amountCentavos: 10,
      transactionId: "tx_parte",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: primero.cobroId },
    }), AHORA)).toBe("normal")
    const confirmaciones = repo.doc("negocios/ana/pedidos/p1")?.confirmaciones as { parte?: number }[]
    expect(confirmaciones.map((item) => item.parte)).toEqual([0, 2])
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Pendiente")
  })

  it("reúne el saldo en un pago por lo que falta y no por el total", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 9,
      estado: "Pendiente",
      total: 30,
      montos: [10, 10, 10],
      confirmaciones: [{ monto: 10, datePaid: AHORA, transactionId: "tx" }],
      cobroActivoId: null,
    })
    repo.sembrarPedido("ana", "p0", {
      numero: 7,
      estado: "Pendiente",
      total: 30,
      montos: [15, 15],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const plan = await unificarCobro("ana", "p1", repo, () => AHORA)
    expect(plan).toEqual({ restante: 20, montos: [10, 20], parte: 1 })
    expect(repo.doc("negocios/ana/pedidos/p1")?.montos).toEqual([10, 20])
    const pey = peyQr({ cuerpo: { id: "qr_resto", qrString: "qr-resto" } })
    await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA, 1)
    const cuerpoResto = pey.llamadas[0]?.body as { amount: number; concept: string }
    expect(cuerpoResto.amount).toBe(0.2)
    expect(cuerpoResto.concept).toBe("Yakedo T9 QR2 de 2")
    await expect(crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)).rejects.toThrow(/partes/)
    const entero = await unificarCobro("ana", "p0", repo, () => AHORA)
    expect(entero).toEqual({ restante: 30, montos: null, parte: 0 })
    expect(repo.doc("negocios/ana/pedidos/p0")?.montos).toBeUndefined()
    const peyTotal = peyQr({ cuerpo: { id: "qr_total", qrString: "qr-total" } })
    await crearCobroQr("ana", "p0", repo, peyTotal.cliente, () => AHORA)
    const cuerpoTotal = peyTotal.llamadas[0]?.body as { amount: number; concept: string }
    expect(cuerpoTotal.amount).toBe(0.3)
    expect(cuerpoTotal.concept).toBe("Yakedo T7")
  })

  it("cobra cada cajita por sus productos y no cuenta dos veces el mismo pago", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 43,
      estado: "Pendiente",
      total: 9000,
      montos: [6500, 2500],
      reparto: [[{ linea: 0, cantidad: 2 }, { linea: 1, cantidad: 1 }], [{ linea: 0, cantidad: 1 }]],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyQr({ cuerpo: { id: "qr_caja", qrString: "qr-caja" } })
    const primera = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA, 0)
    const cuerpo = pey.llamadas[0]?.body as { amount: number; concept: string }
    expect(cuerpo.amount).toBe(65)
    expect(cuerpo.concept).toBe("Yakedo T43 QR1 de 2")
    expect(cuerpo.concept).toBe(conceptoQrDividido(43, 0, 2))
    expect(await repo.resolverPagoQr("wh_1", pago({
      codiQrId: primera.codiQrId,
      amountCentavos: 6500,
      transactionId: "tx_tacos",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: primera.cobroId },
    }), AHORA)).toBe("normal")
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Pendiente")
    expect(await repo.resolverPagoQr("wh_1", pago({
      codiQrId: primera.codiQrId,
      amountCentavos: 6500,
      transactionId: "tx_tacos",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: primera.cobroId },
    }), AHORA)).toBe("repetido")
    expect(await repo.resolverPagoQr("wh_1b", pago({
      codiQrId: primera.codiQrId,
      amountCentavos: 6500,
      transactionId: "tx_tacos",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: primera.cobroId },
    }), AHORA)).toBe("ya-aplicado")
    const peyDos = peyQr({ cuerpo: { id: "qr_caja_2", qrString: "qr-caja-2" } })
    const segunda = await crearCobroQr("ana", "p1", repo, peyDos.cliente, () => AHORA, 1)
    const cuerpoDos = peyDos.llamadas[0]?.body as { amount: number; concept: string }
    expect(cuerpoDos.amount).toBe(25)
    expect(cuerpoDos.concept).toBe("Yakedo T43 QR2 de 2")
    expect(await repo.resolverPagoQr("wh_2", pago({
      codiQrId: segunda.codiQrId,
      amountCentavos: 2500,
      transactionId: "tx_taco",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: segunda.cobroId },
    }), AHORA)).toBe("normal")
    const cerrado = repo.doc("negocios/ana/pedidos/p1")
    expect(cerrado?.estado).toBe("Pagado")
    expect(Array.isArray(cerrado?.confirmaciones) ? cerrado.confirmaciones.length : 0).toBe(2)
  })

  it("al reunir el saldo vence el QR impago y olvida el reparto por producto", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 43,
      estado: "Pendiente",
      total: 9000,
      montos: [6500, 2500],
      reparto: [[{ linea: 0, cantidad: 2 }], [{ linea: 0, cantidad: 1 }]],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyQr({ cuerpo: { id: "qr_vivo", qrString: "qr-vivo" } })
    const vivo = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA, 0)
    const plan = await unificarCobro("ana", "p1", repo, () => AHORA)
    expect(plan).toEqual({ restante: 9000, montos: null, parte: 0 })
    const pedido = repo.doc("negocios/ana/pedidos/p1")
    expect(pedido?.montos).toBeUndefined()
    expect(pedido?.reparto).toBeUndefined()
    expect(pedido?.cobroActivoId).toBeNull()
    expect(repo.doc(`negocios/ana/pedidos/p1/cobros/${vivo.cobroId}`)?.estado).toBe("vencido")
  })

  it("reúne tres QR de un reparto por producto y no cobra el total si uno se paga a medias", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p64", {
      numero: 64,
      estado: "Pendiente",
      total: 5310,
      montos: [1255, 1255, 2800],
      reparto: [[{ linea: 0, cantidad: 1 }], [{ linea: 1, cantidad: 1 }], [{ linea: 2, cantidad: 1 }]],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyQr()
    const qrs = []
    for (const parte of [0, 1, 2]) {
      pey.llamadas.length = 0
      qrs.push(await crearCobroQr("ana", "p64", repo, pey.cliente, () => AHORA, parte))
    }
    expect(repo.doc("negocios/ana/pedidos/p64")?.cobroActivoId).toBe(qrs[2]?.cobroId)
    const plan = await unificarCobro("ana", "p64", repo, () => AHORA)
    expect(plan).toEqual({ restante: 5310, montos: null, parte: 0 })
    const pedido = repo.doc("negocios/ana/pedidos/p64")
    expect(pedido?.montos).toBeUndefined()
    expect(pedido?.reparto).toBeUndefined()
    expect(pedido?.cobroActivoId).toBeNull()
    for (const qr of qrs) {
      expect(repo.doc(`negocios/ana/pedidos/p64/cobros/${qr.cobroId}`)?.estado).toBe("vencido")
    }
    expect(await unificarCobro("ana", "p64", repo, () => AHORA)).toEqual(plan)
    const peyTotal = peyQr({ cuerpo: { id: "qr_total", qrString: "qr-total" } })
    await crearCobroQr("ana", "p64", repo, peyTotal.cliente, () => AHORA)
    expect((peyTotal.llamadas[0]?.body as { amount: number }).amount).toBe(53.1)

    const partido = new MemoriaNegocio()
    partido.sembrarPedido("ana", "p64", {
      numero: 64,
      estado: "Pendiente",
      total: 5310,
      montos: [1255, 1255, 2800],
      reparto: [[{ linea: 0, cantidad: 1 }], [{ linea: 1, cantidad: 1 }], [{ linea: 2, cantidad: 1 }]],
      cobroActivoId: null,
    })
    await cuentaActiva(partido)
    let consecutivo = 0
    const fetchPago: typeof fetch = async (entrada, init) => {
      const url = String(entrada)
      if ((init?.method ?? "GET") === "POST") {
        consecutivo += 1
        const id = `qr_${consecutivo}`
        return new Response(JSON.stringify({ id, qrString: `cadena-${id}` }), { status: 201 })
      }
      if (url.includes("qr_3")) {
        return new Response(JSON.stringify({
          status: "PAID",
          amount: 28,
          transactionId: "tx_medio",
          datePaid: new Date(AHORA).toISOString(),
        }))
      }
      return new Response(JSON.stringify({ status: "PENDING" }))
    }
    const cliente = crearClientePey({ apiKey: "llave-falsa", fetch: fetchPago, baseUrl: PEY_BASE })
    const generados = []
    for (const parte of [0, 1, 2]) generados.push(await crearCobroQr("ana", "p64", partido, cliente, () => AHORA, parte))
    const conPago = await unificarCobro("ana", "p64", partido, () => AHORA, cliente)
    expect(conPago).toEqual({ restante: 2510, montos: [2800, 2510], parte: 1 })
    expect(partido.doc(`negocios/ana/pedidos/p64/cobros/${generados[2]?.cobroId}`)?.estado).toBe("pagado")
    expect(partido.doc(`negocios/ana/pedidos/p64/cobros/${generados[0]?.cobroId}`)?.estado).toBe("vencido")
    expect(partido.doc(`negocios/ana/pedidos/p64/cobros/${generados[1]?.cobroId}`)?.estado).toBe("vencido")
    const confirmaciones = partido.doc("negocios/ana/pedidos/p64")?.confirmaciones as { monto: number; parte: number }[]
    expect(confirmaciones).toMatchObject([{ monto: 2800, parte: 0 }])
    await expect(crearCobroQr("ana", "p64", partido, cliente, () => AHORA, 0)).rejects.toThrow(/partes/)
    const resto = await crearCobroQr("ana", "p64", partido, cliente, () => AHORA, 1)
    expect(resto.total).toBe(2510)
  })

  it("si el pago entra al reunir, conserva lo pagado y no arma un cobro del total", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p64", {
      numero: 64,
      estado: "Pendiente",
      total: 5310,
      montos: [1255, 1255, 2800],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyQr()
    const qrs = []
    for (const parte of [0, 1, 2]) qrs.push(await crearCobroQr("ana", "p64", repo, pey.cliente, () => AHORA, parte))
    const tercero = qrs[2]
    if (!tercero) throw new Error("faltó el tercer QR")
    const original = repo.fijarPlan.bind(repo)
    let aplicado = false
    repo.fijarPlan = async (uid, pedidoId, ahora) => {
      if (!aplicado) {
        aplicado = true
        expect(await repo.resolverPagoQr("wh_medio", pago({
          codiQrId: tercero.codiQrId,
          amountCentavos: 2800,
          transactionId: "tx_medio",
          metadata: { negocioId: "ana", pedidoId: "p64", cobroId: tercero.cobroId },
        }), AHORA)).toBe("normal")
      }
      return original(uid, pedidoId, ahora)
    }
    const plan = await unificarCobro("ana", "p64", repo, () => AHORA)
    expect(plan).toEqual({ restante: 2510, montos: [2800, 2510], parte: 1 })
    expect(repo.doc("negocios/ana/pedidos/p64")?.montos).toEqual([2800, 2510])
    expect(repo.doc(`negocios/ana/pedidos/p64/cobros/${tercero.cobroId}`)?.estado).toBe("pagado")
    expect(mensajeDeServidor(new Error("Esta cuenta ya está cubierta."), "respaldo")).toBe("Esta cuenta ya está cubierta.")
    expect(mensajeDeServidor(new Error("functions/failed-precondition: Este pedido ya no está pendiente."), "respaldo")).toBe("Este pedido ya no está pendiente.")
    expect(mensajeDeServidor(new Error("internal"), "respaldo")).toBe("respaldo")
  })

  it("el aviso rojo se cierra y muestra el mensaje del servidor", () => {
    const nucleo = readFileSync(new URL("../venta/Nucleo.tsx", import.meta.url), "utf8")
    const estilos = readFileSync(new URL("../estilos.css", import.meta.url), "utf8")
    expect(nucleo).toContain("mensajeDeServidor")
    expect(nucleo).toContain("AvisoError")
    expect(nucleo).toContain("AVISO_ERROR_MS")
    expect(nucleo).not.toContain("Espera a que venza el QR o inténtalo otra vez.")
    expect(estilos).toContain(".n-error-flotante button")
  })

  it("al reunir el saldo olvida el reparto por producto", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 43,
      estado: "Pendiente",
      total: 9000,
      montos: [6500, 2500],
      reparto: [[{ linea: 0, cantidad: 2 }], [{ linea: 0, cantidad: 1 }]],
      confirmaciones: [{ monto: 6500, datePaid: AHORA, transactionId: "tx", parte: 0 }],
      cobroActivoId: null,
    })
    const plan = await unificarCobro("ana", "p1", repo, () => AHORA)
    expect(plan).toEqual({ restante: 2500, montos: [6500, 2500], parte: 1 })
    expect(repo.doc("negocios/ana/pedidos/p1")?.reparto).toBeUndefined()
  })

  it("no manda la nota del cobro libre como concept y no la pisa", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 43,
      estado: "Pendiente",
      total: 8500,
      concepto: "Abono de Don Pepe",
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyQr()
    await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)
    const cuerpo = pey.llamadas[0]?.body as { concept: string }
    expect(cuerpo.concept).toBe("Yakedo T43")
    expect(cuerpo.concept).not.toContain("Abono")
    expect(cuerpo.concept).not.toContain("#")
    expect(repo.doc("negocios/ana/pedidos/p1")?.concepto).toBe("Abono de Don Pepe")
    const funcion = readFileSync(new URL("../../functions/src/index.ts", import.meta.url), "utf8")
    const bloque = funcion.slice(funcion.indexOf("export const crearCobroQr"), funcion.indexOf("export const unificarCobro"))
    expect(bloque).toContain("datos.parte")
    expect(bloque).not.toContain("concept")
    const operaciones = readFileSync(new URL("./operaciones.ts", import.meta.url), "utf8")
    expect(operaciones).not.toContain("pedido.concepto")
    expect(cuerpoCrearQr({
      totalCentavos: 100,
      bankAccountId: "ba",
      metadata: { negocioId: "n", pedidoId: "p", cobroId: "c" },
      concept: "Código #0043",
    }).concept).toBe("Codigo 0043")
  })

  it("no cobra con CoDi si la cuenta no está ACTIVE", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    const pey = peyQr()
    await expect(crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)).rejects.toThrow(/cuenta/)
    expect(pey.llamadas).toHaveLength(0)
  })
})

describe("reloj", () => {
  it("usa la hora del servidor aunque el aparato esté adelantado", () => {
    const horaServidor = AHORA
    const horaAparato = AHORA + 3_600_000
    const desfase = desfaseReloj(horaServidor, horaAparato)
    const venceEn = horaServidor + VIGENCIA_MS
    const despues = horaAparato + 10_000
    expect(restanteCobro(venceEn, despues, desfase)).toBe(VIGENCIA_MS - 10_000)
    expect(debeEscuchar("qr", restanteCobro(venceEn, despues, desfase))).toBe(true)
    expect(debeEscuchar("qr", 0)).toBe(false)
    expect(debeEscuchar("vencido", 10_000)).toBe(false)
    expect(debeEscuchar("qr", 10_000, "")).toBe(false)
    expect(debeEscuchar("qr", 10_000, null)).toBe(false)
    expect(debeEscuchar("qr", 10_000, "cobro-1")).toBe(true)
  })
})

describe("webhook y resolución", () => {
  async function conQr() {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyQr()
    const listo = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)
    return { repo, listo }
  }

  it("acepta la firma cruda, rechaza la inválida y no procesa el reintento", async () => {
    const { repo, listo } = await conQr()
    const cuerpo = JSON.stringify({
      type: "codi.qr.payment_received",
      amount: 122,
      codiQrId: listo.codiQrId,
      transactionId: "tx_1",
      datePaid: "2026-11-22T12:42:00.000Z",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: listo.cobroId },
    })
    const bueno = await firmado(cuerpo, "wh_1")
    expect(await verificarFirma({ ...bueno, secreto: SECRETO, ahora: AHORA })).toEqual({ ok: true })
    const tocado = cuerpo.replace("122", "1")
    expect((await verificarFirma({ ...bueno, cuerpo: tocado, secreto: SECRETO, ahora: AHORA })).ok).toBe(false)
    expect(await recibirEvento("wh_1", cuerpo, repo, AHORA + 1000)).toBe("normal")
    expect(await recibirEvento("wh_1", cuerpo, repo, AHORA + 1000)).toBe("repetido")
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Pagado")
    expect(repo.doc(`negocios/ana/pedidos/p1/cobros/${listo.cobroId}/pagos/wh_1`)?.tipo).toBe("normal")
  })

  it("paga un QR que Yakedo ya dio por vencido si el pedido sigue pendiente", async () => {
    const { repo, listo } = await conQr()
    await repo.marcarCobroVencido("ana", "p1", listo.cobroId)
    const cuerpo = JSON.stringify({
      type: "codi.qr.payment_received",
      codiQrId: listo.codiQrId,
      amount: 122,
      transactionId: "tx_tarde",
      datePaid: AHORA + 400_000,
    })
    expect(await recibirEvento("wh_tarde", cuerpo, repo, AHORA + 400_000)).toBe("normal")
    expect(repo.doc("negocios/ana/pedidos/p1")?.metodo).toBe("codi")
  })

  it("marca duplicado si ya estaba pagado y no esperado si estaba cancelado", async () => {
    const { repo, listo } = await conQr()
    repo.sembrarPedido("ana", "p1", { numero: 43, estado: "Pagado", total: 12200, metodo: "efectivo", cobroActivoId: listo.cobroId })
    expect(await repo.resolverPagoQr("wh_dup", pago({ codiQrId: listo.codiQrId, transactionId: "tx_dup" }), AHORA)).toBe("duplicado")
    expect(repo.doc("negocios/ana/pedidos/p1")?.metodo).toBe("efectivo")
    repo.sembrarPedido("ana", "p1", { numero: 41, estado: "Cancelado", total: 6500, cobroActivoId: listo.cobroId })
    expect(await repo.resolverPagoQr("wh_ne", pago({
      codiQrId: listo.codiQrId,
      transactionId: "tx_ne",
      amountCentavos: 6500,
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: listo.cobroId },
    }), AHORA)).toBe("no-esperado")
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Cancelado")
    expect(repo.doc(`negocios/ana/pedidos/p1/cobros/${listo.cobroId}/pagos/wh_ne`)?.tipo).toBe("no_esperado")
  })

  it("deja un solo pago normal si dos webhooks llegan juntos", async () => {
    const { repo, listo } = await conQr()
    const uno = pago({ codiQrId: listo.codiQrId, transactionId: "tx_a" })
    const dos = pago({ codiQrId: listo.codiQrId, transactionId: "tx_b" })
    const [a, b] = await Promise.all([
      repo.resolverPagoQr("wh_a", uno, AHORA),
      repo.resolverPagoQr("wh_b", dos, AHORA),
    ])
    expect([a, b].sort()).toEqual(["duplicado", "normal"])
    const resumen = repo.doc(`negocios/ana/pedidos/p1/cobros/${listo.cobroId}`)?.pagosResumen as { tipo: string }[]
    expect(resumen.filter((item) => item.tipo === "normal")).toHaveLength(1)
  })

  it("el efectivo y el webhook no cierran los dos la venta", async () => {
    const { repo, listo } = await conQr()
    const [efectivo, pagoRes] = await Promise.all([
      repo.cobrarEfectivoMemoria("ana", "p1", 12200, AHORA),
      repo.resolverPagoQr("wh_ef", pago({ codiQrId: listo.codiQrId, transactionId: "tx_ef" }), AHORA),
    ])
    const pedido = repo.doc("negocios/ana/pedidos/p1")
    expect(pedido?.estado).toBe("Pagado")
    const resumen = repo.doc(`negocios/ana/pedidos/p1/cobros/${listo.cobroId}`)?.pagosResumen as { tipo: string }[]
    const normales = resumen.filter((item) => item.tipo === "normal")
    expect(normales.length).toBeLessThanOrEqual(1)
    if (pedido?.metodo === "efectivo") {
      expect(efectivo).toBe("pagado")
      expect(pagoRes).toBe("duplicado")
    } else {
      expect(efectivo).toBe("ya-pagado")
      expect(pagoRes).toBe("normal")
      expect(normales).toHaveLength(1)
    }
  })

  it("guarda el pago sin asignar y liga por metadata si no hay índice", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    expect(await repo.resolverPagoQr("wh_x", pago({ codiQrId: "nadie" }), AHORA)).toBe("sin-asignar")
    expect(repo.doc("pagosSinAsignar/wh_x")?.codiQrId).toBe("nadie")
    repo.sembrarPedido("ana", "p9", { numero: 9, estado: "Pendiente", total: 5000, cobroActivoId: "c9" })
    repo.sembrarPedido("ana", "marca", {})
    await repo.guardarCobroQr({
      uid: "ana",
      pedidoId: "p9",
      numero: 9,
      cobroId: "c9",
      codiQrId: "qr_meta",
      qrString: "qq",
      monto: 5000,
      creadoEn: AHORA,
      venceEn: AHORA + VIGENCIA_MS,
      seguirActivo: true,
    })
    expect(await repo.resolverPagoQr("wh_meta", pago({
      codiQrId: null,
      transactionId: "tx_meta",
      amountCentavos: 5000,
      metadata: { negocioId: "ana", pedidoId: "p9", cobroId: "c9" },
    }), AHORA)).toBe("normal")
  })

  it("la consulta de respaldo con PAID cierra la venta y no es un botón", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyQr({ consulta: { status: "PAID", datePaid: "2026-11-22T12:47:00.000Z", transactionId: "tx_res" } })
    const listo = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)
    const resultado = await vencerReloj("ana", "p1", listo.cobroId, repo, pey.cliente, AHORA + VIGENCIA_MS)
    expect(resultado.estado).toBe("pagado")
    expect(repo.doc("negocios/ana/pedidos/p1")?.estado).toBe("Pagado")
    const fuente = readFileSync(new URL("../venta/Nucleo.tsx", import.meta.url), "utf8")
    expect(fuente).toContain("onSnapshot")
    expect(fuente).toContain("debeEscuchar")
    expect(fuente).toContain("!cobroUi?.cobroId")
    expect(fuente).not.toContain("listaDia[0]")
    expect(fuente).not.toContain("Revisar pago")
    expect(leerQrConsultado({ status: "PAID", datePaid: "2026-11-22T12:47:00.000Z" }).status).toBe("PAID")
    expect(leerPagoQr({ type: "otro" })).toBeNull()
  })
})

describe("pantallas", () => {
  const destacados = LISTA_INICIAL.destacados

  it("arma el QR, el vencido, el mismo QR y el otro cobro", () => {
    const qr = vistaQr({
      numero: 43,
      piezas: 4,
      totalCentavos: 12200,
      creadoEn: AHORA,
      venceEn: AHORA + VIGENCIA_MS,
      restanteMs: VIGENCIA_MS,
      mismo: false,
      otro: false,
      destacados,
    })
    expect(qr.titulo).toBe("Cobro con CoDi")
    expect(qr.total).toBe("$122.00")
    expect(qr.linea).toBe("Escanéalo con la app de tu banco: BBVA, Banorte, Santander, Banamex, HSBC, Azteca y más.")
    expect(qr.indicacion).toContain("La cámara del celular no lee este código.")
    expect(qr.cuenta).toContain("6:00 para pagar")
    expect(qr.advertencia).toContain("no se puede anular")
    expect(etiquetaQrParte(1, 3)).toBe("QR 2 de 3")
    expect(etiquetaQrParte(0, 3)).toBe("QR 1 de 3")
    const mosaico = readFileSync(new URL("./cuenta-dividida.tsx", import.meta.url), "utf8")
    expect(mosaico).toContain("etiquetaQrParte")
    expect(subtituloQr(43, 4, true, AHORA)).toContain("el mismo QR de las")
    expect(subtituloQr(45, 0, false, AHORA, "Cobro libre · Abono de Don Pepe")).toBe("Ticket #0045 · Cobro libre · Abono de Don Pepe")
    expect(vistaQr({
      numero: 43, piezas: 4, totalCentavos: 12200, creadoEn: AHORA, venceEn: AHORA, restanteMs: 1, mismo: true, otro: true, destacados,
    }).otro).toBe("Es otro cobro. Que pague solo uno.")
    const vencido = vistaVencido(12200, 43)
    expect(vencido.vencido).toBe("El cobro venció")
    expect(vencido.apoyo).toBe("No llegó el pago de $122. La venta sigue abierta.")
    expect(vencido.otra).toBe("Cobrar otra vez")
    expect(vencido.efectivo).toBe("Cobrar en efectivo")
    expect(vencido.aviso).toContain("Revisa tu banco")
  })

  it("avisa el efectivo con QR activo, la ayuda y los pagos raros", () => {
    const activo = vistaEfectivoActivo(4 * 60_000 + 12_000, AHORA)
    expect(activo.frase).toBe(fraseQrActivo(4 * 60_000 + 12_000))
    expect(activo.frase).toBe("El QR sigue activo 4:12 min. Pídele que ya no lo escanee.")
    expect(activo.explicacion.join(" ")).toContain("Pago duplicado")
    const ayuda = vistaAyuda(220_000, AHORA)
    expect(ayuda.intro).toContain("no cancela el cobro")
    expect(ayuda.pasos[0]).toContain("este mismo QR")
    expect(ayuda.nota).toContain("Yakedo no recibe este error")
    const raro = vistaNoEsperado(41, 6500)
    expect(raro.titulo).toBe("Te llegó un pago no esperado del pedido #0041 · $65")
    expect(raro.apoyo).toContain("no se reabre la venta")
    expect(vistaDuplicado().apoyo).toBe("Devuélvelo desde la app de tu banco.")
    const pedido = {
      id: "p",
      numero: 41,
      tipo: "venta",
      concepto: null,
      items: [],
      total: 6500,
      estado: "Cancelado",
      creadoEn: AHORA,
      pagadoEn: null,
      canceladoEn: AHORA,
      metodo: null,
      efectivo: null,
      cobroActivoId: null,
      cobros: [{
        id: "c",
        creadoEn: AHORA,
        venceEn: AHORA,
        estado: "vencido",
        pagos: [{ id: "w", tipo: "no_esperado", monto: 6500, datePaid: AHORA, transactionId: null }],
      }],
    } as PedidoLeido
    expect(primerAviso([pedido], new Set())?.clase).toBe("no_esperado")
    expect(primerAviso([pedido], new Set(["w"]))).toBeNull()
  })
})

describe("bancos", () => {
  it("trae la lista del 17 de noviembre y no nombra los que faltan", () => {
    expect(Object.keys(LISTA_INICIAL).sort()).toEqual([
      "actualizado", "destacados", "fuente", "noSirven", "notaOpcional", "porConfirmar", "siSirven",
    ])
    expect(fechaLista(LISTA_INICIAL.actualizado)).toBe("17 de noviembre de 2026")
    expect(lineaBancos(LISTA_INICIAL.destacados)).toContain("Azteca y más.")
    const hoja = vistaHoja(LISTA_INICIAL)
    expect(hoja.titulo).toBe("Estos bancos sí aceptan CoDi")
    expect(hoja.aviso).toBe("Aún no están en la lista de CoDi de Banxico: Nu, Mercado Pago, Klar, Stori y Ualá. Si tu cliente usa una de estas, cóbrale en efectivo.")
    expect(hoja.pie).toBe("Datos de Banxico. Actualizado el 17 de noviembre de 2026.")
    expect(hoja.bancos.join(" ")).not.toContain("Bienestar")
    expect(hoja.aviso).not.toContain("Dondé")
    expect(textoNoSirven(LISTA_INICIAL.noSirven)).toContain("Ualá")
    expect(listaDe({ destacados: ["BBVA"] }).destacados).toEqual(["BBVA"])
    expect(listaDe(null).siSirven).toEqual(LISTA_INICIAL.siSirven)
  })
})
