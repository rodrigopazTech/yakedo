import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { MemoriaNegocio } from "../negocio/dominio/memoria.ts"
import { recibirEvento } from "../negocio/dominio/operaciones.ts"
import { crearClientePey, PEY_BASE } from "../negocio/dominio/pey.ts"
import { etiquetaIntento, pastillaIntento, totalesDelDia, type CobroLeido, type PedidoLeido } from "../venta/dominio.ts"
import {
  CAMPO_TELEFONO_PN,
  codigoAviso,
  cuerpoCrearPn,
  leerPagoPn,
  leerTransaccionConsultada,
} from "./aviso.ts"
import { cambiarMetodoAviso, cobrarParteEfectivo, crearCobroPn, crearCobroQr, vencerReloj } from "./operaciones.ts"
import { EXPIRACION_QR } from "./pey-qr.ts"
import { VIGENCIA_MS } from "./reloj.ts"
import { TEXTO_FALLO_AVISO, TEXTO_INTENTO_AVISO, TEXTO_METODO_AVISO, fraseAvisoActivo, textoAvisoLlego } from "./textos.ts"

const AHORA = Date.parse("2026-11-22T18:41:00.000Z")

function pedidoPendiente(repo: MemoriaNegocio, extra: Record<string, unknown> = {}) {
  repo.sembrarPedido("ana", "p1", {
    numero: 43,
    estado: "Pendiente",
    total: 12200,
    cobroActivoId: null,
    ...extra,
  })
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

function peyPn(opciones?: { consulta?: unknown; status?: number }) {
  const llamadas: { url: string; method: string; body: unknown }[] = []
  const fetchMock: typeof fetch = async (entrada, init) => {
    const url = String(entrada)
    llamadas.push({
      url,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) as unknown : null,
    })
    if ((opciones?.status ?? 200) >= 400) return new Response("no", { status: opciones?.status })
    if (url.includes("/codi/pn")) {
      return new Response(JSON.stringify({ transactionId: `tx_${llamadas.length}`, codiId: "codi_1" }))
    }
    if (url.includes("/codi/qr")) {
      return new Response(JSON.stringify({ id: `qr_${llamadas.length}`, qrString: "cadena-qr" }))
    }
    return new Response(JSON.stringify(opciones?.consulta ?? { id: "tx_1", status: "PENDING" }))
  }
  return {
    llamadas,
    cliente: crearClientePey({ apiKey: "llave-falsa", fetch: fetchMock, baseUrl: PEY_BASE }),
  }
}

describe("aviso al celular", () => {
  it("arma POST /codi/pn con el celular de 10 números, 360 s y el concepto", () => {
    expect(codigoAviso(0.47)).toBe(47)
    const cuerpo = cuerpoCrearPn({
      totalCentavos: 12200,
      bankAccountId: "ba_ana",
      telefono10: "5512345678",
      concept: "Yakedo T43 codigo 47",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: "c1" },
    })
    expect(cuerpo.amount).toBe(122)
    expect(cuerpo.expiration).toBe(EXPIRACION_QR)
    expect(cuerpo[CAMPO_TELEFONO_PN]).toBe("5512345678")
    expect(cuerpo.concept).toBe("Yakedo T43 codigo 47")
    expect(JSON.stringify(cuerpo)).not.toContain("+52")
  })

  it("no llama a Pey si el celular está incompleto", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn()
    await expect(crearCobroPn("ana", "p1", "551234", repo, pey.cliente, () => AHORA, () => 0.47)).rejects.toThrow(/número/)
    expect(pey.llamadas).toHaveLength(0)
  })

  it("manda el aviso, abandona el QR y no deja crear otro QR en paralelo", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn()
    const listo = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    expect(pey.llamadas[0]?.url).toBe("https://api.pey.mx/codi/pn")
    expect(listo.codigo).toBe(47)
    expect(listo.venceEn - listo.creadoEn).toBe(VIGENCIA_MS)
    const pedido = await repo.leerPedidoCobro("ana", "p1")
    expect(pedido?.cobroActivoId).toBe(listo.cobroId)
    expect(pedido?.cobros[0]?.medio).toBe("aviso")
    expect(JSON.stringify(pedido)).not.toContain("5512345678")
    expect(await repo.leerTelefonoAviso("tx_1")).toBe("5512345678")
    await expect(crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA)).rejects.toThrow(/aviso activo/)
  })

  it("el reenvío usa otro código y otro reloj, y el pago del anterior no cierra el ticket", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn()
    const primero = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const segundo = await crearCobroPn("ana", "p1", null, repo, pey.cliente, () => AHORA + 10_000, () => 0.12)
    expect(segundo.codigo).toBe(12)
    expect(segundo.creadoEn).toBe(AHORA + 10_000)
    expect(pey.llamadas[1]?.body).toMatchObject({ phoneNumber: "5512345678", expiration: 360 })
    const viejo = await repo.leerCobroQr("ana", "p1", primero.cobroId)
    expect(viejo?.estado).toBe("abandonado")
    const pago = leerPagoPn({
      type: "codi.pn.payment_received",
      transactionId: "tx_1",
      amount: 122,
      datePaid: Math.floor((AHORA + 20_000) / 1000),
      metadata: { externalMetadata: { negocioId: "ana", pedidoId: "p1", cobroId: primero.cobroId } },
    })
    expect(pago?.origen).toBe("pn")
    expect(pago?.codiQrId).toBeNull()
    const resultado = await recibirEvento("msg_pn", JSON.stringify({
      type: "codi.pn.payment_received",
      transactionId: "tx_1",
      amount: 122,
      datePaid: Math.floor((AHORA + 20_000) / 1000),
      metadata: { externalMetadata: { negocioId: "ana", pedidoId: "p1", cobroId: primero.cobroId } },
    }), repo, AHORA + 20_000)
    expect(resultado).toBe("no-esperado")
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pendiente")
  })

  it("un aviso vigente se paga una vez y el evento repetido no cierra dos veces", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn()
    const listo = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const evento = JSON.stringify({
      type: "codi.pn.payment_received",
      transactionId: "tx_1",
      amount: 122,
      datePaid: Math.floor((AHORA + 1000) / 1000),
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: listo.cobroId },
    })
    expect(await recibirEvento("msg_ok", evento, repo, AHORA + 1000)).toBe("normal")
    expect(await recibirEvento("msg_ok", evento, repo, AHORA + 2000)).toBe("repetido")
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pagado")
  })

  it("al vencer consulta GET /transaction y, si sigue pendiente, deja la venta abierta", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({ consulta: { id: "tx_1", status: "PENDING" } })
    const listo = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const estado = await vencerReloj("ana", "p1", listo.cobroId, repo, pey.cliente, AHORA + VIGENCIA_MS)
    expect(estado.estado).toBe("vencido")
    expect(pey.llamadas.at(-1)?.url).toBe("https://api.pey.mx/transaction/tx_1")
    expect(pey.llamadas.some((llamada) => llamada.url.includes("/codi/pn/"))).toBe(false)
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pendiente")
    expect(leerTransaccionConsultada({ id: "tx_1", status: "PAID", datePaid: 1, amount: 122 }).status).toBe("PAID")
  })

  it("si Pey ya lo marcó pagado al vencer, cierra el ticket", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({
      consulta: { id: "tx_1", status: "PAID", datePaid: Math.floor((AHORA + VIGENCIA_MS) / 1000), amount: 122 },
    })
    const listo = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const estado = await vencerReloj("ana", "p1", listo.cobroId, repo, pey.cliente, AHORA + VIGENCIA_MS)
    expect(estado.estado).toBe("pagado")
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pagado")
  })

  it("los textos no dicen dígitos, notificación ni el celular completo", () => {
    const llego = textoAvisoLlego(47, "$122.00")
    expect(llego).toBe("Le mandamos un aviso con el código 47 por $122.00")
    expect(fraseAvisoActivo("6:00")).toContain("aviso")
    expect(`${llego} ${TEXTO_FALLO_AVISO} ${TEXTO_INTENTO_AVISO} ${TEXTO_METODO_AVISO}`).not.toMatch(/dígito|notificaci|5512345678/i)
    const cobro: CobroLeido = {
      id: "c",
      creadoEn: AHORA,
      venceEn: AHORA + VIGENCIA_MS,
      estado: "abandonado",
      pagos: [],
      medio: "aviso",
    }
    expect(etiquetaIntento(cobro, AHORA)).toBe("Se reemplazó")
    expect(pastillaIntento(cobro, AHORA)).toBe("Reemplazado")
  })

  it("al cambiar de método consulta la transacción, vence el aviso y deja crear el QR", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({ consulta: { id: "tx_1", status: "PENDING" } })
    const aviso = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const cambio = await cambiarMetodoAviso("ana", "p1", repo, pey.cliente, () => AHORA + 5_000)
    expect(cambio.estado).toBe("vencido")
    expect(pey.llamadas.at(-1)?.url).toBe("https://api.pey.mx/transaction/tx_1")
    expect(pey.llamadas.some((llamada) => /cancel|void|abort/i.test(llamada.url))).toBe(false)
    expect((await repo.leerPedidoCobro("ana", "p1"))?.cobroActivoId).toBeNull()
    expect((await repo.leerCobroQr("ana", "p1", aviso.cobroId))?.estado).toBe("vencido")
    const qr = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA + 6_000)
    expect(qr.total).toBe(12200)
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pendiente")
  })

  it("si Pey ya cobró el aviso, cambiar de método cierra la venta y no abre otro cobro", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({
      consulta: { id: "tx_1", status: "PAID", datePaid: Math.floor((AHORA + 4_000) / 1000), amount: 122 },
    })
    await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    const cambio = await cambiarMetodoAviso("ana", "p1", repo, pey.cliente, () => AHORA + 4_000)
    expect(cambio.estado).toBe("pagado")
    expect((await repo.leerPedidoCobro("ana", "p1"))?.estado).toBe("Pagado")
    await expect(crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA + 5_000)).rejects.toThrow(/pendiente/)
  })

  it("un aviso vencido que se paga tarde cierra el ticket una sola vez", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({ consulta: { id: "tx_1", status: "PENDING" } })
    const aviso = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    await cambiarMetodoAviso("ana", "p1", repo, pey.cliente, () => AHORA + 5_000)
    const evento = JSON.stringify({
      type: "codi.pn.payment_received",
      transactionId: "tx_1",
      amount: 122,
      datePaid: Math.floor((AHORA + 8_000) / 1000),
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: aviso.cobroId },
    })
    expect(await recibirEvento("msg_tarde", evento, repo, AHORA + 8_000)).toBe("normal")
    expect(await recibirEvento("msg_tarde", evento, repo, AHORA + 9_000)).toBe("repetido")
    const pedido = await repo.leerPedidoCobro("ana", "p1")
    expect(pedido?.estado).toBe("Pagado")
    expect(pedido?.total).toBe(12200)
  })

  it("si ya se cobró en efectivo, el aviso tardío queda como pago duplicado en el historial", async () => {
    const repo = new MemoriaNegocio()
    pedidoPendiente(repo)
    await cuentaActiva(repo)
    const pey = peyPn({ consulta: { id: "tx_1", status: "PENDING" } })
    const aviso = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47)
    await cambiarMetodoAviso("ana", "p1", repo, pey.cliente, () => AHORA + 5_000)
    expect(await repo.cobrarEfectivoMemoria("ana", "p1", 12200, AHORA + 6_000)).toBe("pagado")
    const evento = JSON.stringify({
      type: "codi.pn.payment_received",
      transactionId: "tx_1",
      amount: 122,
      datePaid: Math.floor((AHORA + 8_000) / 1000),
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: aviso.cobroId },
    })
    expect(await recibirEvento("msg_dup", evento, repo, AHORA + 8_000)).toBe("duplicado")
    const pedido = repo.doc("negocios/ana/pedidos/p1")
    expect(pedido?.estado).toBe("Pagado")
    expect(pedido?.metodo).toBe("efectivo")
    expect(pedido?.total).toBe(12200)
    const intento: CobroLeido = {
      id: aviso.cobroId,
      creadoEn: AHORA,
      venceEn: AHORA + VIGENCIA_MS,
      estado: "vencido",
      medio: "aviso",
      pagos: [{ id: "msg_dup", tipo: "duplicado", monto: 12200, datePaid: AHORA + 8_000, transactionId: "tx_1" }],
    }
    expect(etiquetaIntento(intento, AHORA + 8_000)).toBe("Pago duplicado")
    expect(pastillaIntento(intento, AHORA + 8_000)).toBe("Pago duplicado")
    const guardado = repo.doc(`negocios/ana/pedidos/p1/cobros/${aviso.cobroId}/pagos/msg_dup`)
    expect(guardado?.tipo).toBe("duplicado")
  })

  it("en la cuenta dividida suelta el aviso de una parte y cobra esa parte con QR o efectivo", async () => {
    const repo = new MemoriaNegocio()
    repo.sembrarPedido("ana", "p1", {
      numero: 43,
      estado: "Pendiente",
      total: 12200,
      montos: [6100, 6100],
      cobroActivoId: null,
    })
    await cuentaActiva(repo)
    const pey = peyPn({ consulta: { id: "tx_1", status: "PENDING" } })
    const aviso = await crearCobroPn("ana", "p1", "5512345678", repo, pey.cliente, () => AHORA, () => 0.47, 0)
    expect(pey.llamadas[0]?.body).toMatchObject({ amount: 61, phoneNumber: "5512345678" })
    const otra = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA + 1_000, 1)
    expect((await repo.leerPedidoCobro("ana", "p1"))?.cobros.find((cobro) => cobro.id === otra.cobroId)?.estado).toBe("activo")
    expect((await cambiarMetodoAviso("ana", "p1", repo, pey.cliente, () => AHORA + 2_000, 0)).estado).toBe("vencido")
    const qr = await crearCobroQr("ana", "p1", repo, pey.cliente, () => AHORA + 3_000, 0)
    expect(qr.total).toBe(6100)
    expect(await cobrarParteEfectivo("ana", "p1", 0, repo, () => AHORA + 4_000)).toBe("parcial")
    const pedido = repo.doc("negocios/ana/pedidos/p1")
    const confirmaciones = pedido?.confirmaciones as { parte: number; medio: string; monto: number }[]
    expect(confirmaciones).toEqual([expect.objectContaining({ parte: 0, medio: "efectivo", monto: 6100 })])
    expect(pedido?.estado).toBe("Pendiente")
    expect(pedido?.total).toBe(12200)
    expect((await repo.leerCobroQr("ana", "p1", aviso.cobroId))?.estado).toBe("vencido")
  })

  it("muestra cambiar de método en el aviso y deja el enlace con menos peso", () => {
    const pantalla = readFileSync(new URL("./pantallas.tsx", import.meta.url), "utf8")
    const nucleo = readFileSync(new URL("../venta/Nucleo.tsx", import.meta.url), "utf8")
    const estilos = readFileSync(new URL("../estilos.css", import.meta.url), "utf8")
    expect(pantalla).toContain("TEXTO_CAMBIAR_METODO")
    expect(pantalla).toContain("n-aviso-cambiar")
    expect(pantalla).toContain("TEXTO_MANDAR_AVISO")
    expect(nucleo).toContain("n-aviso-enlace")
    expect(estilos).toContain(".n-aviso-cambiar")
    expect(estilos).toContain(".n-aviso-enlace")
    expect(`${pantalla} ${nucleo}`).not.toMatch(/dígito|notificaci/i)
  })

  it("no suma dos veces un ticket con efectivo y CoDi en partes distintas", () => {
    const pedido: PedidoLeido = {
      id: "p",
      numero: 43,
      tipo: "venta",
      concepto: null,
      items: [],
      total: 12200,
      estado: "Pagado",
      creadoEn: AHORA,
      pagadoEn: AHORA,
      canceladoEn: null,
      metodo: "codi",
      efectivo: null,
      cobroActivoId: null,
      cobros: [],
      montos: [6100, 6100],
      confirmaciones: [
        { monto: 6100, datePaid: AHORA, transactionId: null, parte: 0, medio: "efectivo" },
        { monto: 6100, datePaid: AHORA, transactionId: "tx", parte: 1, medio: "codi" },
      ],
    }
    const totales = totalesDelDia([pedido], "2026-11-22")
    expect(totales.vendido).toBe(12200)
    expect(totales.efectivo).toBe(6100)
    expect(totales.codi).toBe(6100)
    expect(totales.tickets).toBe(1)
  })
})
