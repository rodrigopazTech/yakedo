import { expect, it } from "vitest"
import { createRequire } from "node:module"
import { rehacerPedidoAbierto } from "../../functions/src/almacen.ts"
import { leerRehecho, rehechoDeLibre, rehechoDeVenta } from "./rehacer.ts"

const require = createRequire(new URL("../../functions/package.json", import.meta.url))
process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080"

const ahora = Date.parse("2026-12-06T18:00:00.000Z")

it("valida el pedido rehecho antes de escribirlo", () => {
  const venta = leerRehecho(rehechoDeVenta([
    { productoId: "cap", nombre: "Capuchino", precioCentavos: 4500, cantidad: 2 },
  ]))
  expect(venta).toMatchObject({ tipo: "venta", total: 9000, montos: null, concepto: null })
  expect(leerRehecho(rehechoDeLibre(5310, "Abono"))).toMatchObject({ tipo: "libre", total: 5310, concepto: "Abono" })
  expect(leerRehecho({ tipo: "venta", items: [], montos: null, reparto: null })).toBeNull()
  expect(leerRehecho(rehechoDeLibre(0, null))).toBeNull()
})

it("reescribe el pendiente sin pago ni QR y conserva el número", async () => {
  const { initializeApp } = require("firebase-admin/app")
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ projectId: "yakedo-pos" }, crypto.randomUUID()),
  )
  const uid = crypto.randomUUID()
  const pedido = db.doc(`negocios/${uid}/pedidos/abierto`)
  await pedido.set({
    numero: 64,
    tipo: "venta",
    estado: "Pendiente",
    items: [{ productoId: "cap", nombre: "Capuchino", precioCentavos: 4500, cantidad: 1 }],
    total: 4500,
    concepto: null,
    cobroActivoId: null,
  })
  await pedido.collection("cobros").doc("viejo").set({
    estado: "vencido",
    venceEn: ahora - 60_000,
    monto: 4500,
  })

  const plan = await rehacerPedidoAbierto(db, uid, "abierto", ahora, rehechoDeVenta([
    { productoId: "cap", nombre: "Capuchino", precioCentavos: 4500, cantidad: 1 },
    { productoId: "agua", nombre: "Agua", precioCentavos: 2000, cantidad: 1 },
  ]))
  expect(plan).toEqual({ numero: 64, total: 6500 })
  const guardado = await pedido.get()
  expect(guardado.get("total")).toBe(6500)
  expect(guardado.get("numero")).toBe(64)
  expect(guardado.get("cobroActivoId")).toBeNull()
  expect(guardado.get("items")).toHaveLength(2)
  expect((await pedido.collection("cobros").doc("viejo").get()).get("estado")).toBe("abandonado")

  await pedido.collection("cobros").doc("vivo").set({
    estado: "activo",
    venceEn: ahora + 60_000,
    monto: 6500,
  })
  await pedido.update({ cobroActivoId: "vivo" })
  await expect(rehacerPedidoAbierto(db, uid, "abierto", ahora, rehechoDeVenta([
    { productoId: "cap", nombre: "Capuchino", precioCentavos: 4500, cantidad: 3 },
  ]))).rejects.toThrow(/cobro activo/)
})
