import { readFileSync } from "node:fs"
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing"
import type { Firestore } from "firebase/firestore"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { formatoNumero } from "../venta/dominio.ts"
import { crearPedido } from "../venta/repositorio.ts"

const puertoStorage = Number(process.env.FIREBASE_STORAGE_EMULATOR_HOST?.split(":").pop() ?? 9199)
const puertoFirestore = Number(process.env.FIRESTORE_EMULATOR_HOST?.split(":").pop() ?? 8080)

const PROYECTO = "yakedo-pos"
let entorno: RulesTestEnvironment

async function esperarPuerto(puerto: number): Promise<void> {
  const limite = Date.now() + 90_000
  while (Date.now() < limite) {
    try {
      const respuesta = await fetch(`http://127.0.0.1:${puerto}`, { signal: AbortSignal.timeout(1500) })
      if (respuesta.status > 0) return
    } catch {
      // El emulador todavía arranca.
    }
    await new Promise((resolver) => setTimeout(resolver, 400))
  }
  throw new Error(`El emulador del puerto ${puerto} no respondió.`)
}

beforeAll(async () => {
  await esperarPuerto(puertoFirestore)
  await esperarPuerto(puertoStorage)
  entorno = await initializeTestEnvironment({
    projectId: PROYECTO,
    firestore: {
      host: "127.0.0.1",
      port: puertoFirestore,
      rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"),
    },
    storage: {
      host: "127.0.0.1",
      port: puertoStorage,
      rules: readFileSync(new URL("../../storage.rules", import.meta.url), "utf8"),
    },
  })
}, 120_000)

afterAll(async () => {
  await entorno?.cleanup()
})

beforeEach(async () => {
  await entorno.clearFirestore()
  await entorno.clearStorage()
  await entorno.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore()
    await db.collection("negocios").doc("ana").set({
      nombre: "Cafetería La Esquina",
      nombreLegal: "María López",
      tipoPersona: "fisica",
      correo: "ana@comercio.mx",
    })
    await db.collection("negocios").doc("ana").collection("cuenta").doc("pey").set({
      actual: { estado: "PENDING", bankAccountId: "ba_1" },
      nueva: null,
      seguirConActual: null,
    })
    await db.collection("negocios").doc("ana").collection("categorias").doc("cafe").set({ nombre: "Café" })
    await db.collection("negocios").doc("ana").collection("pedidos").doc("p1").set({
      estado: "Pendiente",
      total: 1000,
    })
    await db.collection("negocios").doc("ana").collection("pedidos").doc("p1").collection("cobros").doc("c1").set({
      estado: "activo",
    })
    await db.collection("negocios").doc("ana").collection("pedidos").doc("con-cobro").set({
      estado: "Pendiente",
      cobroActivoId: "c1",
    })
    await db.collection("config").doc("bancosCodi").set({ bancos: ["BBVA México"] })
    await db.collection("clabes").doc("012180000000000000").set({ negocioId: "ana" })
    await db.collection("pagosSinAsignar").doc("x").set({ monto: 1 })
    await db.collection("negocios").doc("beto").set({ nombre: "Otro" })
  })
})

describe("reglas de Firestore y Storage", () => {
  it("deja leer y escribir el catálogo propio", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    await assertSucceeds(ana.collection("negocios").doc("ana").collection("categorias").doc("cafe").get())
    await assertSucceeds(
      ana.collection("negocios").doc("ana").collection("productos").doc("p").set({
        nombre: "Latte",
        precioCentavos: 4500,
        categoriaId: "cafe",
        agotadoEl: null,
        tieneFoto: false,
      }),
    )
  })

  it("rechaza a otro negocio y a quien no tiene sesión", async () => {
    const beto = entorno.authenticatedContext("beto").firestore()
    const nadie = entorno.unauthenticatedContext().firestore()
    await assertFails(beto.collection("negocios").doc("ana").collection("categorias").doc("cafe").get())
    await assertFails(beto.collection("negocios").doc("ana").collection("productos").doc("p").set({ nombre: "X" }))
    await assertFails(nadie.collection("negocios").doc("ana").get())
    await assertFails(nadie.collection("negocios").doc("ana").collection("categorias").doc("cafe").get())
  })

  it("no deja al cliente escribir cobros, pagos ni el estado de Pey", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    const nadie = entorno.unauthenticatedContext().firestore()
    const pedido = ana.collection("negocios").doc("ana").collection("pedidos").doc("p1")
    await assertSucceeds(pedido.collection("cobros").doc("c1").get())
    await assertFails(pedido.collection("cobros").doc("c2").set({ estado: "pagado" }))
    await assertFails(pedido.collection("cobros").doc("c1").collection("pagos").doc("w").set({ tipo: "normal" }))
    await assertFails(ana.collection("cobrosQr").doc("qr_1").set({ negocioId: "ana" }))
    await assertFails(ana.collection("cobrosQr").doc("qr_1").get())
    await assertFails(ana.collection("cobrosPn").doc("tx_1").set({ negocioId: "ana", telefono: "5512345678" }))
    await assertFails(ana.collection("cobrosPn").doc("tx_1").get())
    await assertFails(ana.collection("pagosSinAsignar").doc("y").set({ monto: 2 }))
    await assertFails(ana.collection("pagosSinAsignar").doc("x").get())
    await assertFails(ana.collection("correosPendientes").doc("hash").get())
    await assertFails(ana.collection("correosPendientes").doc("hash").set({ uid: "ana", correo: "ana@comercio.mx" }))
    await assertFails(nadie.collection("correosPendientes").doc("hash").get())
    const beto = entorno.authenticatedContext("beto").firestore()
    await entorno.withSecurityRulesDisabled(async (contexto) => {
      await contexto.firestore().collection("usuarios").doc("ana").set({ correoPendiente: "ana@comercio.mx" })
    })
    await assertSucceeds(ana.collection("usuarios").doc("ana").get())
    await assertFails(beto.collection("usuarios").doc("ana").get())
    await assertFails(nadie.collection("usuarios").doc("ana").get())
    await assertSucceeds(ana.collection("usuarios").doc("ana").update({ correoPendiente: null }))
    await assertFails(ana.collection("usuarios").doc("ana").update({ correoPendiente: "otro@comercio.mx" }))
    await assertFails(ana.collection("usuarios").doc("ana").set({ correoPendiente: "ana@comercio.mx" }))
    await assertFails(ana.collection("clabes").doc("012180000000000000").get())
    await assertFails(
      ana.collection("negocios").doc("ana").collection("cuenta").doc("pey").update({ "actual.estado": "ACTIVE" }),
    )
    await assertFails(pedido.update({ estado: "Pagado", metodo: "codi" }))
  })

  it("solo el servidor puede confirmar o cerrar una cuenta dividida", async () => {
    const pedidos = entorno.authenticatedContext("ana").firestore().collection("negocios/ana/pedidos")
    const datos = { estado: "Pendiente", total: 20, montos: [10, 10] }
    await assertFails(pedidos.doc("falsa").set({ ...datos, confirmaciones: [{ monto: 20 }] }))
    const pedido = pedidos.doc("dividida")
    await assertSucceeds(pedido.set(datos))
    await assertFails(pedido.update({ confirmaciones: [{ monto: 10 }] }))
    await assertFails(pedido.update({ montos: [15, 5] }))
    await assertFails(pedido.update({ estado: "Pagado", metodo: "efectivo" }))
    const partes = [2850, 2850, 2850]
    await assertSucceeds(pedidos.doc("libre").set({
      estado: "Pendiente",
      tipo: "libre",
      concepto: "Abono de Don Pepe",
      total: 8550,
      montos: partes,
    }))
    await assertFails(pedidos.doc("libre-mal").set({
      estado: "Pendiente",
      tipo: "libre",
      total: 8550,
      montos: [2850, 2850, 2851],
    }))
    await assertFails(pedidos.doc("libre-tope").set({
      estado: "Pendiente",
      tipo: "libre",
      total: 100001,
      montos: [50000, 50001],
    }))
    const reparto = [{ piezas: [{ linea: 0, cantidad: 2 }] }, { piezas: [{ linea: 0, cantidad: 1 }] }]
    await assertSucceeds(pedidos.doc("por-producto").set({
      estado: "Pendiente",
      tipo: "venta",
      total: 7500,
      montos: [5000, 2500],
      reparto,
    }))
    await assertFails(pedidos.doc("por-producto").update({
      reparto: [{ piezas: [{ linea: 0, cantidad: 3 }] }, { piezas: [{ linea: 0, cantidad: 1 }] }],
    }))
    await assertFails(pedidos.doc("libre-productos").set({
      estado: "Pendiente",
      tipo: "libre",
      total: 20,
      montos: [10, 10],
      reparto,
    }))
    await assertFails(pedidos.doc("reparto-corto").set({
      estado: "Pendiente",
      total: 20,
      montos: [10, 10],
      reparto: [{ piezas: [{ linea: 0, cantidad: 1 }] }],
    }))
    await assertFails(pedidos.doc("cajita-vacia").set({
      estado: "Pendiente",
      total: 20,
      montos: [10, 10],
      reparto: [{ piezas: [] }, { piezas: [{ linea: 0, cantidad: 1 }] }],
    }))
    const compat = entorno.authenticatedContext("ana").firestore() as unknown as { _delegate: Firestore }
    const creado = await crearPedido(compat._delegate, "ana", [
      { productoId: "t", nombre: "Tacos", precioCentavos: 2500, cantidad: 3 },
    ], [5000, 2500], null, [[{ linea: 0, cantidad: 2 }], [{ linea: 0, cantidad: 1 }]])
    expect((await pedidos.doc(creado.id).get()).data()?.reparto).toEqual(reparto)
  })

  it("permite pagar en efectivo si el pedido no estaba pagado ni cancelado", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    const pedido = ana.collection("negocios").doc("ana").collection("pedidos").doc("p1")
    await assertSucceeds(pedido.update({ estado: "Pagado", metodo: "efectivo" }))
    await assertFails(pedido.update({ estado: "Pagado", metodo: "efectivo" }))
  })

  it("impide cancelar con un cobro activo y cambiar cobroActivoId", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    await assertFails(
      ana.collection("negocios").doc("ana").collection("pedidos").doc("con-cobro").update({ estado: "Cancelado" }),
    )
    await assertSucceeds(
      ana.collection("negocios").doc("ana").collection("pedidos").doc("p1").update({ estado: "Cancelado" }),
    )
    await assertFails(
      ana.collection("negocios").doc("ana").collection("pedidos").doc("p1").update({ cobroActivoId: "c9" }),
    )
  })

  it("deja leer config a una sesión y no escribirla", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    const nadie = entorno.unauthenticatedContext().firestore()
    await assertSucceeds(ana.collection("config").doc("bancosCodi").get())
    await assertFails(ana.collection("config").doc("bancosCodi").set({ bancos: [] }))
    await assertFails(nadie.collection("config").doc("bancosCodi").get())
  })

  it("deja editar el nombre del negocio y no el resto", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    await assertSucceeds(ana.collection("negocios").doc("ana").update({ nombre: "La Esquina" }))
    await assertFails(ana.collection("negocios").doc("ana").update({ nombre: "" }))
    await assertFails(ana.collection("negocios").doc("ana").update({ nombreLegal: "Otra" }))
    await assertFails(ana.collection("negocios").doc("ana").set({ nombre: "Nuevo" }))
  })

  it("deja la foto al dueño y la niega al resto", async () => {
    const ruta = "negocios/ana/productos/latte/foto"
    const archivo = new Uint8Array([1, 2, 3])
    const subir = (uid: string | null, destino: string) => {
      const storage = uid ? entorno.authenticatedContext(uid).storage() : entorno.unauthenticatedContext().storage()
      return Promise.resolve(storage.ref(destino).put(archivo))
    }
    await assertSucceeds(subir("ana", ruta))
    await assertSucceeds(entorno.authenticatedContext("ana").storage().ref(ruta).getMetadata())
    await assertFails(entorno.authenticatedContext("beto").storage().ref(ruta).getMetadata())
    await assertFails(entorno.unauthenticatedContext().storage().ref(ruta).getMetadata())
    await assertFails(subir("beto", ruta))
    await assertFails(subir("ana", "negocios/beto/productos/latte/foto"))
    const categoria = "negocios/ana/categorias/cafe/foto"
    const imagen = (uid: string | null, destino: string, contentType: string, bytes = archivo) => {
      const storage = uid ? entorno.authenticatedContext(uid).storage() : entorno.unauthenticatedContext().storage()
      return Promise.resolve(storage.ref(destino).put(bytes, { contentType }))
    }
    await assertSucceeds(imagen("ana", categoria, "image/jpeg"))
    await assertSucceeds(entorno.authenticatedContext("ana").storage().ref(categoria).getMetadata())
    await assertFails(entorno.authenticatedContext("beto").storage().ref(categoria).getMetadata())
    await assertFails(imagen("ana", categoria, "text/plain"))
    await assertFails(imagen("ana", categoria, "image/jpeg", new Uint8Array(1024 * 1024)))
    await assertFails(imagen("beto", categoria, "image/jpeg"))
    await assertFails(imagen(null, categoria, "image/jpeg"))
  })

  it("exige nombre de hasta 40 letras y precio en centavos", async () => {
    const ana = entorno.authenticatedContext("ana").firestore()
    const productos = ana.collection("negocios").doc("ana").collection("productos")
    const valido = { nombre: "Latte", precioCentavos: 4500, categoriaId: null, agotadoEl: null, tieneFoto: false }
    await assertFails(productos.doc("largo").set({ ...valido, nombre: "A".repeat(41) }))
    await assertFails(productos.doc("vacio").set({ ...valido, nombre: "" }))
    await assertFails(productos.doc("cero").set({ ...valido, precioCentavos: 0 }))
    await assertFails(productos.doc("decimal").set({ ...valido, precioCentavos: 10.5 }))
    await assertSucceeds(ana.collection("negocios").doc("ana").collection("categorias").doc("nueva").set({ nombre: "Bebidas" }))
    await assertSucceeds(
      ana.collection("negocios").doc("ana").collection("categorias").doc("con-foto").set({ nombre: "Bebidas", tieneFoto: true }),
    )
    await assertFails(
      ana.collection("negocios").doc("ana").collection("categorias").doc("mala-foto").set({ nombre: "Bebidas", tieneFoto: "si" }),
    )
    await assertFails(ana.collection("negocios").doc("ana").collection("categorias").doc("mala").set({ nombre: "A".repeat(41) }))
  })

  it("asigna números distintos a dos pedidos simultáneos", async () => {
    const compat = entorno.authenticatedContext("ana").firestore() as unknown as { _delegate: Firestore }
    const item = { productoId: "p", nombre: "Café americano", precioCentavos: 3500, cantidad: 2 }
    const [uno, dos] = await Promise.all([
      crearPedido(compat._delegate, "ana", [item]),
      crearPedido(compat._delegate, "ana", [{ ...item, nombre: "Tamal verde", precioCentavos: 2200, cantidad: 1 }]),
    ])
    expect(uno.numero).not.toBe(dos.numero)
    expect(formatoNumero(Math.min(uno.numero, dos.numero))).toBe("#0001")
    expect(formatoNumero(Math.max(uno.numero, dos.numero))).toBe("#0002")
  })

  it("deja cancelar cuando el cobro ya venció", async () => {
    await entorno.withSecurityRulesDisabled(async (contexto) => {
      const pedido = contexto.firestore().collection("negocios").doc("ana").collection("pedidos").doc("vencido")
      await pedido.set({ estado: "Pendiente", cobroActivoId: "c1", total: 1000 })
      await pedido.collection("cobros").doc("c1").set({ estado: "activo", venceEn: new Date(Date.now() - 60_000) })
    })
    const ana = entorno.authenticatedContext("ana").firestore()
    await assertSucceeds(
      ana.collection("negocios").doc("ana").collection("pedidos").doc("vencido").update({ estado: "Cancelado" }),
    )
  })

  it("deja leer el QR fijo al dueño y no escribirlo", async () => {
    await entorno.withSecurityRulesDisabled(async (contexto) => {
      await contexto.firestore().collection("negocios").doc("ana").collection("qrFijo").doc("actual").set({
        bankAccountId: "ba_1",
        codiQrId: "qr_fijo",
        qrString: "cadena",
        creadoEn: new Date(),
      })
    })
    const ana = entorno.authenticatedContext("ana").firestore()
    const beto = entorno.authenticatedContext("beto").firestore()
    const qr = ana.collection("negocios").doc("ana").collection("qrFijo").doc("actual")
    await assertSucceeds(qr.get())
    await assertFails(qr.set({ bankAccountId: "otra", codiQrId: "x", qrString: "y", creadoEn: new Date() }))
    await assertFails(beto.collection("negocios").doc("ana").collection("qrFijo").doc("actual").get())
    await assertFails(ana.collection("liguesQr").doc("tx").get())
    const pedidos = ana.collection("negocios").doc("ana").collection("pedidos")
    await assertSucceeds(pedidos.doc("prov").set({
      estado: "Pendiente",
      total: 1000,
      numero: 3,
      numeroProvisional: "K7NP-0001",
      tipo: "venta",
    }))
    await assertFails(pedidos.doc("prov").update({ numeroProvisional: "Q4RM-0002" }))
  })

  it("el emulador cargó las reglas", () => {
    expect(entorno.projectId).toBe(PROYECTO)
  })
})
