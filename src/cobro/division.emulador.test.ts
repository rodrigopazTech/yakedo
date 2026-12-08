import { expect, it } from "vitest"
import { createRequire } from "node:module"
import { almacenFirestore } from "../../functions/src/almacen.ts"
import { crearClientePey } from "../negocio/dominio/pey.ts"
import { crearCobroQr, unificarCobro, vencerReloj } from "./operaciones.ts"
import { repartoIgual, repartoValido } from "./division.ts"
import { fechaEnMexico, totalesDelDia, type PedidoLeido } from "../venta/dominio.ts"

const require = createRequire(new URL("../../functions/package.json", import.meta.url))
process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080"

it("reparte el residuo en centavos y rechaza partes inválidas", () => {
  expect(repartoIgual(12200, 3)).toEqual([4067, 4067, 4066])
  for (const valores of [[10.1, 9.9], [10, 9], [0, 20], [-1, 21], [20]]) {
    expect(repartoValido(valores, 20)).toBe(false)
  }
})

it("retoma la segunda parte, sustituye su QR vencido y consolida los reenvíos una vez", async () => {
  const { initializeApp } = require("firebase-admin/app")
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ projectId: "yakedo-pos" }, crypto.randomUUID()),
  )
  const repo = almacenFirestore(db)
  const uid = crypto.randomUUID()
  const pedido = db.doc(`negocios/${uid}/pedidos/demo`)
  await pedido.set({ total: 20, montos: [10, 10], numero: 1, estado: "Pendiente", cobroActivoId: null })
  await db.doc(`negocios/${uid}/cuenta/pey`).set({ actual: { estado: "ACTIVE", bankAccountId: "demo" } })
  let ahora = Date.parse("2026-11-25T18:00:00Z")
  const pey = crearClientePey({
    apiKey: "simulada",
    fetch: async (_url, init) => {
      if (init?.method === "POST") {
        expect(JSON.parse(String(init.body)).amount).toBe(0.1)
        const id = crypto.randomUUID()
        return Response.json({ id, qrString: id })
      }
      return Response.json({ status: "EXPIRED" })
    },
  })
  const crear = (parte: number) => crearCobroQr(uid, "demo", repo, pey, () => ahora, parte)
  const confirmar = (qr: string, tx: string, monto = 10) =>
    repo.resolverPagoQr(
      crypto.randomUUID(),
      {
        codiQrId: qr,
        amountCentavos: monto,
        transactionId: tx,
        datePaidMs: ahora,
        bankAccountId: null,
        metadata: { negocioId: null, pedidoId: null, cobroId: null },
        concept: null,
        numRef: null,
      },
      ahora,
    )
  const primero = await crear(0)
  expect(await confirmar(primero.codiQrId, "incorrecto", 20)).toBe("sin-asignar")
  expect(await confirmar(primero.codiQrId, "uno")).toBe("normal")
  expect((await pedido.get()).get("estado")).toBe("Pendiente")
  const segundo = await crear(1)
  expect((await crear(1)).qrString).toBe(segundo.qrString)
  ahora = segundo.venceEn + 1
  expect((await vencerReloj(uid, "demo", segundo.cobroId, repo, pey, ahora)).estado).toBe("vencido")
  const nuevo = await crear(1)
  expect(nuevo.codiQrId).not.toBe(segundo.codiQrId)
  expect(await confirmar(primero.codiQrId, "uno")).toBe("ya-aplicado")
  expect(
    (await Promise.all([confirmar(nuevo.codiQrId, "dos"), confirmar(nuevo.codiQrId, "dos")])).sort(),
  ).toEqual(["normal", "ya-aplicado"])
  const final = (await pedido.get()).data()
  expect(final.estado).toBe("Pagado")
  const confirmaciones = final.confirmaciones.map(
    (p: { monto: number; datePaid: { toMillis(): number } }) => ({ ...p, datePaid: p.datePaid.toMillis() }),
  )
  const historial = [
    { ...final, pagadoEn: final.pagadoEn.toMillis(), confirmaciones, cobros: [] },
  ] as PedidoLeido[]
  expect(totalesDelDia(historial, fechaEnMexico(ahora))).toMatchObject({
    vendido: 20,
    tickets: 1,
    codi: 20,
    pagosCodi: 2,
    pendiente: 0,
  })
})

it("cobra las cajitas de producto, ignora el webhook repetido y olvida el reparto al reunir", async () => {
  const { initializeApp } = require("firebase-admin/app")
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ projectId: "yakedo-pos" }, crypto.randomUUID()),
  )
  const repo = almacenFirestore(db)
  const uid = crypto.randomUUID()
  const reparto = [{ piezas: [{ linea: 0, cantidad: 2 }] }, { piezas: [{ linea: 0, cantidad: 1 }] }]
  const pedido = db.doc(`negocios/${uid}/pedidos/tacos`)
  await pedido.set({
    total: 7500,
    montos: [5000, 2500],
    reparto,
    numero: 43,
    estado: "Pendiente",
    cobroActivoId: null,
  })
  await db.doc(`negocios/${uid}/cuenta/pey`).set({ actual: { estado: "ACTIVE", bankAccountId: "demo" } })
  const conceptos: string[] = []
  const montos: number[] = []
  const ahora = Date.parse("2026-12-03T18:00:00Z")
  const pey = crearClientePey({
    apiKey: "simulada",
    fetch: async (_url, init) => {
      if (init?.method === "POST") {
        const cuerpo = JSON.parse(String(init.body)) as { concept: string; amount: number }
        conceptos.push(cuerpo.concept)
        montos.push(cuerpo.amount)
        const id = crypto.randomUUID()
        return Response.json({ id, qrString: id })
      }
      return Response.json({ status: "EXPIRED" })
    },
  })
  const crear = (parte: number) => crearCobroQr(uid, "tacos", repo, pey, () => ahora, parte)
  const confirmar = (qr: string, tx: string, monto: number, id: string) =>
    repo.resolverPagoQr(id, {
      codiQrId: qr,
      amountCentavos: monto,
      transactionId: tx,
      datePaidMs: ahora,
      bankAccountId: null,
      metadata: { negocioId: null, pedidoId: null, cobroId: null },
      concept: null,
      numRef: null,
    }, ahora)
  const primero = await crear(0)
  expect(conceptos[0]).toBe("Yakedo T43 QR1 de 2")
  expect(montos[0]).toBe(50)
  expect(await confirmar(primero.codiQrId, "uno", 5000, "wh-uno")).toBe("normal")
  expect((await pedido.get()).get("estado")).toBe("Pendiente")
  expect(await confirmar(primero.codiQrId, "uno", 5000, "wh-uno")).toBe("repetido")
  const segundo = await crear(1)
  expect(conceptos[1]).toBe("Yakedo T43 QR2 de 2")
  expect(montos[1]).toBe(25)
  expect(await confirmar(segundo.codiQrId, "dos", 2500, "wh-dos")).toBe("normal")
  expect((await pedido.get()).get("estado")).toBe("Pagado")
  const suelto = db.doc(`negocios/${uid}/pedidos/suelto`)
  await suelto.set({
    total: 7500,
    montos: [5000, 2500],
    reparto,
    numero: 44,
    estado: "Pendiente",
    cobroActivoId: null,
    confirmaciones: [{ monto: 5000, datePaid: ahora, transactionId: "ya", parte: 0 }],
  })
  const plan = await unificarCobro(uid, "suelto", repo, () => ahora)
  expect(plan.montos).toEqual([5000, 2500])
  expect((await suelto.get()).get("reparto")).toBeUndefined()
})

it("vence los tres QR impagos de un reparto por producto y reúne el saldo", async () => {
  const { initializeApp } = require("firebase-admin/app")
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ projectId: "yakedo-pos" }, crypto.randomUUID()),
  )
  const repo = almacenFirestore(db)
  const uid = crypto.randomUUID()
  const pedido = db.doc(`negocios/${uid}/pedidos/t64`)
  await pedido.set({
    total: 5310,
    montos: [1255, 1255, 2800],
    reparto: [
      { piezas: [{ linea: 0, cantidad: 1 }] },
      { piezas: [{ linea: 1, cantidad: 1 }] },
      { piezas: [{ linea: 2, cantidad: 1 }] },
    ],
    numero: 64,
    estado: "Pendiente",
    cobroActivoId: null,
  })
  await db.doc(`negocios/${uid}/cuenta/pey`).set({ actual: { estado: "ACTIVE", bankAccountId: "demo" } })
  const ahora = Date.parse("2026-12-06T18:00:00Z")
  let n = 0
  const pey = crearClientePey({
    apiKey: "simulada",
    fetch: async (_url, init) => {
      if (init?.method === "POST") {
        n += 1
        return Response.json({ id: `qr_${n}`, qrString: `cadena-${n}` })
      }
      return Response.json({ status: "PENDING" })
    },
  })
  const qrs = []
  for (const parte of [0, 1, 2]) qrs.push(await crearCobroQr(uid, "t64", repo, pey, () => ahora, parte))
  const plan = await unificarCobro(uid, "t64", repo, () => ahora, pey)
  expect(plan).toEqual({ restante: 5310, montos: null, parte: 0 })
  const despues = (await pedido.get()).data()
  expect(despues?.montos).toBeUndefined()
  expect(despues?.reparto).toBeUndefined()
  expect(despues?.cobroActivoId).toBeNull()
  for (const qr of qrs) {
    expect((await db.doc(`negocios/${uid}/pedidos/t64/cobros/${qr.cobroId}`).get()).get("estado")).toBe("vencido")
  }
})
