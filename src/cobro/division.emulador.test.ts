import { expect, it } from "vitest"
import { createRequire } from "node:module"
import { almacenFirestore } from "../../functions/src/almacen.ts"
import { crearClientePey } from "../negocio/dominio/pey.ts"
import { crearCobroQr, vencerReloj } from "./operaciones.ts"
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
