import { describe, expect, it } from "vitest"
import type { Registro, TxCobro } from "./resolucion.ts"
import { crearClientePey } from "../negocio/dominio/pey.ts"
import { cuerpoCrearQr, leerPaginaPagosQr, TOPE_PAGINAS_QR } from "./pey-qr.ts"
import {
  asegurarQrFijo,
  CONCEPTO_QR_FIJO,
  consultarPagosQrFijo,
  esNumeroProvisional,
  faltaSincronizar,
  juntarPagosQrFijo,
  ligarPagoQrFijo,
  modoSinInternet,
  numeroProvisional,
  prefijoDispositivo,
  qrVigente,
  sincronizarCola,
  ventaLocalNueva,
  type AlmacenQrFijo,
  type PagoParaLigar,
  type QrFijoGuardado,
  type VentaLocal,
} from "./qr-fijo.ts"

const AHORA = Date.parse("2026-12-03T18:00:00.000Z")

function memoriaQr() {
  let cuenta: string | null = "ba_1"
  let qr: QrFijoGuardado | null = null
  let llamadas = 0
  let concept: string | null = null
  const almacen: AlmacenQrFijo = {
    async bankAccountActivo() {
      return cuenta
    },
    async leerQrFijo() {
      return qr
    },
    async guardarQrFijo(_uid, siguiente) {
      qr = siguiente
    },
  }
  return {
    almacen,
    setCuenta(id: string | null) {
      cuenta = id
    },
    qr: () => qr,
    pey: {
      async crearQr(solicitud: { concept: string }) {
        llamadas += 1
        concept = solicitud.concept
        return { codiQrId: `qr_${llamadas}`, qrString: `cadena-${llamadas}` }
      },
    },
    llamadas: () => llamadas,
    concept: () => concept,
  }
}

function txDe(docs: Map<string, Registro>): TxCobro {
  return {
    async leer(ruta) {
      const doc = docs.get(ruta)
      return doc ? structuredClone(doc) : null
    },
    escribir(ruta, datos) {
      docs.set(ruta, structuredClone(datos))
    },
    fusionar(ruta, datos) {
      docs.set(ruta, { ...(docs.get(ruta) ?? {}), ...structuredClone(datos) })
    },
  }
}

describe("QR fijo", () => {
  it("crea un QR de monto 0 que no vence y no repite si la cuenta sigue", async () => {
    const memoria = memoriaQr()
    const primero = await asegurarQrFijo("ana", memoria.almacen, memoria.pey, () => AHORA)
    const segundo = await asegurarQrFijo("ana", memoria.almacen, memoria.pey, () => AHORA + 1000)
    expect(memoria.llamadas()).toBe(1)
    expect(memoria.concept()).toBe("Yakedo QR fijo")
    expect(segundo).toEqual(primero)
    expect(CONCEPTO_QR_FIJO).toBe("Yakedo QR fijo")
    expect(cuerpoCrearQr({
      totalCentavos: 0,
      bankAccountId: "ba_1",
      fijo: true,
      concept: CONCEPTO_QR_FIJO,
      metadata: { negocioId: "ana", pedidoId: "", cobroId: "" },
    })).toEqual({
      amount: 0,
      expiration: 0,
      bankAccountId: "ba_1",
      concept: "Yakedo QR fijo",
      metadata: { negocioId: "ana", pedidoId: "", cobroId: "" },
    })
    expect(Object.keys(cuerpoCrearQr({
      totalCentavos: 12200,
      bankAccountId: "ba_1",
      concept: "Yakedo T43",
      metadata: { negocioId: "ana", pedidoId: "p1", cobroId: "c1" },
    })).sort()).toEqual(["amount", "bankAccountId", "concept", "expiration", "metadata"])
  })

  it("crea otro QR si cambia la cuenta y no llama a Pey sin cuenta activa", async () => {
    const memoria = memoriaQr()
    await asegurarQrFijo("ana", memoria.almacen, memoria.pey, () => AHORA)
    memoria.setCuenta("ba_2")
    const nuevo = await asegurarQrFijo("ana", memoria.almacen, memoria.pey, () => AHORA)
    expect(memoria.llamadas()).toBe(2)
    expect(nuevo.bankAccountId).toBe("ba_2")
    expect(nuevo.codiQrId).toBe("qr_2")
    memoria.setCuenta(null)
    await expect(asegurarQrFijo("ana", memoria.almacen, memoria.pey, () => AHORA)).rejects.toThrow(/cuenta quede lista/)
    expect(memoria.llamadas()).toBe(2)
  })

  it("no muestra el QR de otra cuenta", () => {
    const qr = { bankAccountId: "ba_1", codiQrId: "qr_1", qrString: "abc", creadoEn: AHORA }
    expect(qrVigente(qr, "ba_1")?.codiQrId).toBe("qr_1")
    expect(qrVigente(qr, "ba_2")).toBeNull()
    expect(qrVigente(qr, null)).toBeNull()
    expect(qrVigente(qr, undefined)?.qrString).toBe("abc")
  })
})

describe("números provisionales", () => {
  it("no choca entre tablets y conserva el prefijo al sincronizar", async () => {
    expect(numeroProvisional("K7NP", 1)).toBe("K7NP-0001")
    expect(numeroProvisional("K7NP", 1)).not.toBe(numeroProvisional("Q4RM", 1))
    expect(numeroProvisional(prefijoDispositivo([1, 2, 3, 4]), 2)).not.toBe(numeroProvisional(prefijoDispositivo([9, 8, 7, 6]), 2))
    expect(esNumeroProvisional("K7NP-0001")).toBe(true)
    const venta = ventaLocalNueva({
      prefijo: "K7NP",
      consecutivo: 1,
      tipo: "venta",
      concepto: null,
      items: [{ productoId: "p", nombre: "Café", precioCentavos: 3500, cantidad: 1 }],
      total: 0,
      creadoEn: AHORA,
    })
    expect(venta?.numeroProvisional).toBe("K7NP-0001")
    expect(venta?.total).toBe(3500)
    const subidas: string[] = []
    let guardada: VentaLocal[] = []
    const cola = await sincronizarCola([venta!], {
      subir: async (actual) => {
        subidas.push(actual.numeroProvisional)
        return { id: "ped_1", numero: 42 }
      },
      cobrar: async () => {
        throw new Error("no hay efectivo")
      },
      guardar: (siguiente) => {
        guardada = siguiente
      },
    })
    expect(subidas).toEqual(["K7NP-0001"])
    expect(cola).toEqual([])
    expect(guardada).toEqual([])
  })

  it("si el efectivo falla después del alta, el reintento no crea otro pedido", async () => {
    const venta = ventaLocalNueva({
      prefijo: "K7NP",
      consecutivo: 2,
      tipo: "venta",
      concepto: null,
      items: [{ productoId: null, nombre: "Tamal", precioCentavos: 2000, cantidad: 1 }],
      total: 2000,
      creadoEn: AHORA,
    })!
    const conEfectivo: VentaLocal = { ...venta, efectivo: { recibido: 2000, cambio: 0 } }
    let veces = 0
    let cola = [conEfectivo]
    await expect(sincronizarCola(cola, {
      subir: async () => {
        veces += 1
        return { id: "ped_2", numero: 7 }
      },
      cobrar: async () => {
        throw new Error("red")
      },
      guardar: (siguiente) => {
        cola = siguiente
      },
    })).rejects.toThrow("red")
    expect(veces).toBe(1)
    expect(cola[0]?.pedidoId).toBe("ped_2")
    expect(faltaSincronizar(cola[0]!)).toBe(true)
    await sincronizarCola(cola, {
      subir: async () => {
        veces += 1
        return { id: "ped_otro", numero: 8 }
      },
      cobrar: async () => undefined,
      guardar: (siguiente) => {
        cola = siguiente
      },
    })
    expect(veces).toBe(1)
    expect(cola).toEqual([])
  })
})

describe("pagos del QR fijo", () => {
  it("lee los dos pagos del QR 358728548a, del más nuevo al más viejo", () => {
    const pagina = leerPaginaPagosQr({
      movimientos: [
        {
          status: "PAID",
          transactionId: "tx_02",
          amount: 0.02,
          datePaid: "2026-12-03T17:13:40.000Z",
          concept: "Yakedo",
          trackingKey: "rastreo-02",
          campoQueNoUsamos: "no",
        },
        {
          status: "PAID",
          transactionId: "tx_01",
          amount: 0.01,
          datePaid: "2026-12-03T17:13:10.000Z",
          concept: "Yakedo",
          trackingKey: "rastreo-01",
        },
        { status: "PAID", transactionId: "tx_02", amount: 0.02 },
        { status: "PENDING", transactionId: "tx_pend", amount: 1 },
        { status: "PAID", transactionId: "tx_cero", amount: 0 },
      ],
      nextToken: "pagina-2",
    })
    expect(pagina.nextToken).toBe("pagina-2")
    expect(pagina.pagos.map((pago) => pago.transactionId)).toEqual(["tx_02", "tx_01"])
    expect(pagina.pagos[0]).toMatchObject({
      amountCentavos: 2,
      concept: "Yakedo",
      trackingKey: "rastreo-02",
      status: "PAID",
    })
    expect(pagina.pagos[1]?.amountCentavos).toBe(1)
    expect(leerPaginaPagosQr({
      data: {
        otraLista: [{ status: "PAID", transactionId: "tx_9", amount: 1.5, concept: "mesa" }],
        nextToken: "siguiente",
      },
    }).pagos[0]?.amountCentavos).toBe(150)
  })

  it("junta el mismo transactionId y no lo liga dos veces", async () => {
    const docs = new Map<string, Registro>()
    const sueltos: PagoParaLigar[] = [
      { id: "wh_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_1", pedidoId: null, numero: null },
      { id: "consulta_tx_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_1", pedidoId: null, numero: null },
    ]
    expect(juntarPagosQrFijo(sueltos)).toHaveLength(1)
    docs.set("negocios/ana/pedidos/p1", { estado: "Pendiente", total: 8000, numero: 12 })
    docs.set("pagosSinAsignar/wh_1", { codiQrId: "qr_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_1" })
    docs.set("pagosSinAsignar/consulta_tx_1", { codiQrId: "qr_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_1" })
    const primero = await ligarPagoQrFijo(txDe(docs), {
      uid: "ana",
      pagoId: "wh_1",
      pedidoId: "p1",
      ahora: AHORA,
      codiQrId: "qr_1",
      qrString: "cadena",
    })
    const repetido = await ligarPagoQrFijo(txDe(docs), {
      uid: "ana",
      pagoId: "wh_1",
      pedidoId: "p1",
      ahora: AHORA,
      codiQrId: "qr_1",
      qrString: "cadena",
    })
    const mismoTx = await ligarPagoQrFijo(txDe(docs), {
      uid: "ana",
      pagoId: "consulta_tx_1",
      pedidoId: "p1",
      ahora: AHORA,
      codiQrId: "qr_1",
      qrString: "cadena",
    })
    expect(primero).toBe("ligado")
    expect(repetido).toBe("repetido")
    expect(mismoTx).toBe("ya-aplicado")
    expect(docs.get("negocios/ana/pedidos/p1")?.estado).toBe("Pagado")
    expect(docs.get("cobrosQr/qr_1")).toBeUndefined()
    expect(docs.get("pagosSinAsignar/consulta_tx_1")?.pedidoId).toBe("p1")
  })

  it("no liga un monto distinto ni una venta cerrada", async () => {
    const docs = new Map<string, Registro>()
    docs.set("negocios/ana/pedidos/p1", { estado: "Pendiente", total: 4000, numero: 1 })
    docs.set("pagosSinAsignar/wh_2", { codiQrId: "qr_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_2" })
    const distinto = await ligarPagoQrFijo(txDe(docs), {
      uid: "ana",
      pagoId: "wh_2",
      pedidoId: "p1",
      ahora: AHORA,
      codiQrId: "qr_1",
      qrString: "cadena",
    })
    expect(distinto).toBe("monto-distinto")
    expect(docs.get("negocios/ana/pedidos/p1")?.estado).toBe("Pendiente")
    docs.set("negocios/ana/pedidos/p1", { estado: "Pagado", total: 8000, numero: 1 })
    docs.set("pagosSinAsignar/wh_2", { codiQrId: "qr_1", amountCentavos: 8000, datePaid: AHORA, transactionId: "tx_2" })
    const cerrada = await ligarPagoQrFijo(txDe(docs), {
      uid: "ana",
      pagoId: "wh_2",
      pedidoId: "p1",
      ahora: AHORA,
      codiQrId: "qr_1",
      qrString: "cadena",
    })
    expect(cerrada).toBe("pedido-cerrado")
  })

  it("guarda cada pago listado y, si Pey falla, se queda con los avisos del banco", async () => {
    const guardados: PagoParaLigar[] = []
    const resueltos: string[] = []
    const resultado = await consultarPagosQrFijo("ana", {
      async leerQrFijo() {
        return { bankAccountId: "ba_1", codiQrId: "358728548a", qrString: "cadena", creadoEn: AHORA }
      },
      async listarSinAsignar() {
        return guardados
      },
      async resolverPagoQr(id, pago) {
        resueltos.push(id)
        guardados.push({
          id,
          amountCentavos: pago.amountCentavos,
          datePaid: pago.datePaidMs ?? AHORA,
          transactionId: pago.transactionId,
          pedidoId: null,
          numero: null,
        })
      },
      async listarPagosDeQr() {
        return [
          { status: "PAID", datePaidMs: AHORA, transactionId: "tx_02", amountCentavos: 2, concept: "Yakedo", trackingKey: "r2" },
          { status: "PAID", datePaidMs: AHORA - 1000, transactionId: "tx_01", amountCentavos: 1, concept: "Yakedo", trackingKey: "r1" },
        ]
      },
    }, AHORA)
    expect(resultado.consultaOk).toBe(true)
    expect(resueltos).toEqual(["consulta_tx_02", "consulta_tx_01"])
    expect(resultado.pagos.map((pago) => pago.transactionId)).toEqual(["tx_02", "tx_01"])
    const fallo = await consultarPagosQrFijo("ana", {
      async leerQrFijo() {
        return { bankAccountId: "ba_1", codiQrId: "358728548a", qrString: "cadena", creadoEn: AHORA }
      },
      async listarSinAsignar() {
        return [{ id: "wh_1", amountCentavos: 2, datePaid: AHORA, transactionId: "tx_02", pedidoId: null, numero: null }]
      },
      async resolverPagoQr() {
        throw new Error("no llega")
      },
      async listarPagosDeQr() {
        throw new Error("pey")
      },
    }, AHORA)
    expect(fallo.consultaOk).toBe(false)
    expect(fallo.pagos).toHaveLength(1)
  })

  it("recorre nextToken y no pide dos veces el mismo transactionId", async () => {
    const urls: string[] = []
    let pagina = 0
    const fetchMock: typeof fetch = async (entrada) => {
      const url = String(entrada)
      urls.push(url)
      pagina += 1
      if (pagina === 1) {
        return new Response(JSON.stringify({
          lista: [
            { status: "PAID", transactionId: "tx_02", amount: 0.02, datePaid: "2026-12-03T17:13:40.000Z", concept: "Yakedo", trackingKey: "r2" },
            { status: "PAID", transactionId: "tx_01", amount: 0.01, datePaid: "2026-12-03T17:13:10.000Z", concept: "Yakedo", trackingKey: "r1" },
          ],
          nextToken: "p2",
        }))
      }
      if (pagina === 2) {
        return new Response(JSON.stringify({
          pagos: [
            { status: "PAID", transactionId: "tx_01", amount: 0.01, concept: "Yakedo", trackingKey: "r1" },
            { status: "PAID", transactionId: "tx_00", amount: 5, concept: "antes", trackingKey: "r0" },
          ],
          nextToken: "p2",
        }))
      }
      throw new Error("página de más")
    }
    const cliente = crearClientePey({ apiKey: "llave-falsa", fetch: fetchMock, baseUrl: "https://api.pey.mx" })
    const pagos = await cliente.listarPagosDeQr("358728548a")
    expect(pagos.map((pago) => pago.transactionId)).toEqual(["tx_02", "tx_01", "tx_00"])
    expect(pagos[0]?.amountCentavos).toBe(2)
    expect(urls).toEqual([
      "https://api.pey.mx/transaction/codi/qr/358728548a",
      "https://api.pey.mx/transaction/codi/qr/358728548a?nextToken=p2",
    ])
    expect(TOPE_PAGINAS_QR).toBeGreaterThan(1)
  })
})

describe("modo sin internet", () => {
  it("se enciende solo sin red y también con el interruptor, aunque haya red", () => {
    expect(modoSinInternet(true, false)).toBe(false)
    expect(modoSinInternet(false, false)).toBe(true)
    expect(modoSinInternet(true, true)).toBe(true)
  })
})
