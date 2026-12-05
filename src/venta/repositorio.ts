import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore"
import { getDownloadURL, ref, uploadBytes, type FirebaseStorage } from "firebase/storage"
import type { PartePagada, PiezaAsignada } from "../cobro/division.ts"
import { leerRepartoGuardado, repartoCuadra, repartoParaGuardar } from "../cobro/division-producto.ts"
import { esNumeroProvisional } from "../cobro/qr-fijo.ts"
import { MAXIMO_LIBRE_CENTAVOS, limitarNombre, type CobroLeido, type EstadoPedido, type MetodoPago, type PagoLeido, type PedidoLeido } from "./dominio.ts"

export interface CategoriaGuardada {
  id: string
  nombre: string
  tieneFoto: boolean
}

export interface ProductoGuardado {
  id: string
  nombre: string
  precioCentavos: number
  categoriaId: string | null
  agotadoEl: string | null
  tieneFoto: boolean
}

export interface ItemNuevo {
  productoId: string | null
  nombre: string
  precioCentavos: number
  cantidad: number
}

export type ResultadoEfectivo = "pagado" | "ya-pagado" | "cancelado" | "insuficiente"
export type ResultadoCancelar = "cancelado" | "cobro" | "cerrado" | "con-pagos"

function texto(valor: unknown, respaldo = ""): string {
  return typeof valor === "string" ? valor : respaldo
}

function entero(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? Math.trunc(valor) : 0
}

function millis(valor: unknown): number {
  if (typeof valor === "number") return valor
  if (valor && typeof valor === "object" && "toMillis" in valor && typeof (valor as { toMillis: () => number }).toMillis === "function") {
    return (valor as { toMillis: () => number }).toMillis()
  }
  return 0
}

export function leerConfirmaciones(valor: unknown): PartePagada[] {
  if (!Array.isArray(valor)) return []
  return valor.map(pago => ({
    monto: entero(pago.monto),
    datePaid: millis(pago.datePaid),
    transactionId: typeof pago.transactionId === "string" ? pago.transactionId : null,
    ...(typeof pago.parte === "number" ? { parte: pago.parte } : {}),
    ...(pago.medio === "efectivo" || pago.medio === "codi" ? { medio: pago.medio } : {}),
  }))
}

function negocio(db: Firestore, uid: string) {
  return doc(db, "negocios", uid)
}

export async function leerCatalogo(db: Firestore, uid: string): Promise<{ categorias: CategoriaGuardada[]; productos: ProductoGuardado[] }> {
  const raiz = negocio(db, uid)
  const [categoriasSnap, productosSnap] = await Promise.all([
    getDocs(collection(raiz, "categorias")),
    getDocs(collection(raiz, "productos")),
  ])
  const categorias = categoriasSnap.docs
    .map((item) => ({ id: item.id, nombre: texto(item.data().nombre), tieneFoto: item.data().tieneFoto === true }))
    .filter((item) => item.nombre.length > 0)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
  const productos = productosSnap.docs
    .map((item) => {
      const datos = item.data()
      return {
        id: item.id,
        nombre: texto(datos.nombre),
        precioCentavos: entero(datos.precioCentavos),
        categoriaId: typeof datos.categoriaId === "string" ? datos.categoriaId : null,
        agotadoEl: typeof datos.agotadoEl === "string" ? datos.agotadoEl : null,
        tieneFoto: datos.tieneFoto === true,
      }
    })
    .filter((item) => item.nombre.length > 0 && item.precioCentavos > 0)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
  return { categorias, productos }
}

export async function crearCategoria(db: Firestore, uid: string, nombre: string): Promise<string> {
  const referencia = doc(collection(negocio(db, uid), "categorias"))
  await runTransaction(db, async (tx) => {
    tx.set(referencia, { nombre: nombre.trim() })
  })
  return referencia.id
}

export async function renombrarCategoria(db: Firestore, uid: string, id: string, nombre: string): Promise<void> {
  await updateDoc(doc(negocio(db, uid), "categorias", id), { nombre: nombre.trim() })
}

export async function marcarFotoCategoria(db: Firestore, uid: string, id: string): Promise<void> {
  await updateDoc(doc(negocio(db, uid), "categorias", id), { tieneFoto: true })
}

export function rutaFotoCategoria(uid: string, categoriaId: string): string {
  return `negocios/${uid}/categorias/${categoriaId}/foto`
}

export async function subirFotoCategoria(storage: FirebaseStorage, uid: string, categoriaId: string, archivo: Blob): Promise<string> {
  const ruta = ref(storage, rutaFotoCategoria(uid, categoriaId))
  await uploadBytes(ruta, archivo, { contentType: "image/jpeg" })
  return getDownloadURL(ruta)
}

export async function leerFotoCategoria(storage: FirebaseStorage, uid: string, categoriaId: string): Promise<string | null> {
  try {
    return await getDownloadURL(ref(storage, rutaFotoCategoria(uid, categoriaId)))
  } catch {
    return null
  }
}

export async function borrarCategoria(db: Firestore, uid: string, id: string): Promise<void> {
  const raiz = negocio(db, uid)
  const productos = await getDocs(collection(raiz, "productos"))
  const lote = writeBatch(db)
  for (const producto of productos.docs) {
    if (producto.data().categoriaId === id) lote.update(producto.ref, { categoriaId: null })
  }
  lote.delete(doc(raiz, "categorias", id))
  await lote.commit()
}

export interface DatosProducto {
  nombre: string
  precioCentavos: number
  categoriaId: string | null
  agotadoEl: string | null
  tieneFoto: boolean
}

function cuerpoProducto(datos: DatosProducto) {
  return {
    nombre: datos.nombre.trim(),
    precioCentavos: datos.precioCentavos,
    categoriaId: datos.categoriaId,
    agotadoEl: datos.agotadoEl,
    tieneFoto: datos.tieneFoto,
  }
}

export async function crearProducto(db: Firestore, uid: string, datos: DatosProducto): Promise<string> {
  const referencia = doc(collection(negocio(db, uid), "productos"))
  await runTransaction(db, async (tx) => {
    tx.set(referencia, cuerpoProducto(datos))
  })
  return referencia.id
}

export async function guardarProducto(db: Firestore, uid: string, id: string, datos: DatosProducto): Promise<void> {
  await updateDoc(doc(negocio(db, uid), "productos", id), cuerpoProducto(datos))
}

export async function quitarProducto(db: Firestore, uid: string, id: string): Promise<void> {
  await deleteDoc(doc(negocio(db, uid), "productos", id))
}

export function rutaFoto(uid: string, productoId: string): string {
  return `negocios/${uid}/productos/${productoId}/foto`
}

export async function subirFoto(storage: FirebaseStorage, uid: string, productoId: string, archivo: Blob): Promise<string> {
  const ruta = ref(storage, rutaFoto(uid, productoId))
  await uploadBytes(ruta, archivo, { contentType: archivo.type || "image/jpeg" })
  return getDownloadURL(ruta)
}

export async function leerFoto(storage: FirebaseStorage, uid: string, productoId: string): Promise<string | null> {
  try {
    return await getDownloadURL(ref(storage, rutaFoto(uid, productoId)))
  } catch {
    return null
  }
}

export interface MarcaSinRed {
  numeroProvisional: string
  creadoEn: number
}

function marcaProvisional(marca?: MarcaSinRed | null): { creadoEn: Timestamp; numeroProvisional?: string } {
  if (!marca || !esNumeroProvisional(marca.numeroProvisional)) return { creadoEn: Timestamp.now() }
  const creadoEn = Number.isFinite(marca.creadoEn) ? Timestamp.fromMillis(marca.creadoEn) : Timestamp.now()
  return { creadoEn, numeroProvisional: marca.numeroProvisional }
}

export async function crearPedido(
  db: Firestore,
  uid: string,
  items: ItemNuevo[],
  montos?: number[],
  marca?: MarcaSinRed | null,
  reparto?: PiezaAsignada[][],
): Promise<{ id: string; numero: number }> {
  if (reparto !== undefined && !repartoCuadra(items, montos ?? [], reparto)) {
    throw new Error("El reparto no cuadra.")
  }
  const total = items.reduce((suma, item) => suma + item.precioCentavos * item.cantidad, 0)
  const contador = doc(negocio(db, uid), "contadores", "pedidos")
  const pedido = doc(collection(negocio(db, uid), "pedidos"))
  const numero = await runTransaction(db, async (tx) => {
    const snap = await tx.get(contador)
    const siguiente = (snap.exists() ? entero(snap.data().valor) : 0) + 1
    if (snap.exists()) tx.update(contador, { valor: siguiente })
    else tx.set(contador, { valor: siguiente })
    tx.set(pedido, {
      numero: siguiente,
      tipo: "venta",
      ...(montos ? { montos } : {}),
      ...(reparto ? { reparto: repartoParaGuardar(reparto) } : {}),
      concepto: null,
      items: items.map((item) => ({
        productoId: item.productoId,
        nombre: item.nombre,
        precioCentavos: item.precioCentavos,
        cantidad: item.cantidad,
      })),
      total,
      estado: "Pendiente",
      ...marcaProvisional(marca),
      pagadoEn: null,
      canceladoEn: null,
      metodo: null,
      efectivo: null,
      cobroActivoId: null,
    })
    return siguiente
  })
  return { id: pedido.id, numero }
}

export async function crearPedidoLibre(
  db: Firestore,
  uid: string,
  totalCentavos: number,
  concepto: string | null,
  montos?: number[],
  marca?: MarcaSinRed | null,
): Promise<{ id: string; numero: number } | null> {
  const total = Math.trunc(totalCentavos)
  if (total <= 0 || total > MAXIMO_LIBRE_CENTAVOS) return null
  if (montos && (montos.length < 2 || montos.length > 20 || montos.some((monto) => !Number.isSafeInteger(monto) || monto <= 0) || montos.reduce((suma, monto) => suma + monto, 0) !== total)) return null
  const limpio = concepto ? limitarNombre(concepto).trim() : ""
  const contador = doc(negocio(db, uid), "contadores", "pedidos")
  const pedido = doc(collection(negocio(db, uid), "pedidos"))
  const numero = await runTransaction(db, async (tx) => {
    const snap = await tx.get(contador)
    const siguiente = (snap.exists() ? entero(snap.data().valor) : 0) + 1
    if (snap.exists()) tx.update(contador, { valor: siguiente })
    else tx.set(contador, { valor: siguiente })
    tx.set(pedido, {
      numero: siguiente,
      tipo: "libre",
      ...(montos ? { montos } : {}),
      concepto: limpio.length > 0 ? limpio : null,
      items: [],
      total,
      estado: "Pendiente",
      ...marcaProvisional(marca),
      pagadoEn: null,
      canceladoEn: null,
      metodo: null,
      efectivo: null,
      cobroActivoId: null,
    })
    return siguiente
  })
  return { id: pedido.id, numero }
}

export async function cobrarEfectivo(db: Firestore, uid: string, pedidoId: string, recibido: number): Promise<ResultadoEfectivo> {
  const referencia = doc(negocio(db, uid), "pedidos", pedidoId)
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(referencia)
    if (!snap.exists()) return "cancelado"
    const datos = snap.data()
    if (datos.estado === "Pagado") return "ya-pagado"
    if (datos.estado === "Cancelado") return "cancelado"
    const total = entero(datos.total)
    if (recibido < total) return "insuficiente"
    tx.update(referencia, {
      estado: "Pagado",
      metodo: "efectivo",
      pagadoEn: Timestamp.now(),
      efectivo: { recibido, cambio: recibido - total },
    })
    return "pagado"
  })
}

export async function cancelarPedido(db: Firestore, uid: string, pedidoId: string): Promise<ResultadoCancelar> {
  const referencia = doc(negocio(db, uid), "pedidos", pedidoId)
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(referencia)
      if (!snap.exists()) return "cerrado"
      const datos = snap.data()
      if (datos.estado !== "Pendiente") return "cerrado"
      if (Array.isArray(datos.confirmaciones) && datos.confirmaciones.length > 0) return "con-pagos"
      if (typeof datos.cobroActivoId === "string" && datos.cobroActivoId.length > 0) {
        const cobro = await tx.get(doc(referencia, "cobros", datos.cobroActivoId))
        const vence = cobro.exists() ? millis(cobro.data().venceEn) : Number.POSITIVE_INFINITY
        if (vence > Date.now()) return "cobro"
      }
      tx.update(referencia, { estado: "Cancelado", canceladoEn: Timestamp.now() })
      return "cancelado"
    })
  } catch {
    return "cobro"
  }
}

function leerPago(id: string, datos: Record<string, unknown>): PagoLeido {
  const tipo = datos.tipo
  return {
    id,
    tipo: tipo === "duplicado" || tipo === "no_esperado" || tipo === "normal" ? tipo : "normal",
    monto: entero(datos.monto),
    datePaid: millis(datos.datePaid),
    transactionId: typeof datos.transactionId === "string" ? datos.transactionId : null,
  }
}

function estadoCobro(valor: unknown): CobroLeido["estado"] {
  return valor === "pagado" || valor === "vencido" || valor === "activo" || valor === "abandonado" ? valor : "activo"
}

function estadoPedido(valor: unknown): EstadoPedido {
  return valor === "Pagado" || valor === "Cancelado" || valor === "Pendiente" ? valor : "Pendiente"
}

function metodo(valor: unknown): MetodoPago | null {
  return valor === "efectivo" || valor === "codi" ? valor : null
}

function leerMontos(valor: unknown): number[] | undefined {
  if (!Array.isArray(valor) || valor.length < 2 || valor.length > 20) return undefined
  const montos = valor.map((monto) => (typeof monto === "number" ? monto : Number.NaN))
  if (!montos.every((monto) => Number.isSafeInteger(monto) && monto > 0)) return undefined
  return montos
}

export function cobroDesdeDatos(id: string, datos: Record<string, unknown>, pagos: PagoLeido[] = []): CobroLeido {
  return {
    id,
    creadoEn: millis(datos.creadoEn),
    venceEn: millis(datos.venceEn),
    estado: estadoCobro(datos.estado),
    pagos,
    qrString: typeof datos.qrString === "string" ? datos.qrString : null,
    codiQrId: typeof datos.codiQrId === "string" ? datos.codiQrId : null,
    parte: typeof datos.parte === "number" ? datos.parte : null,
    medio: datos.medio === "aviso" ? "aviso" : "qr",
    codigo: typeof datos.codigo === "number" ? datos.codigo : null,
  }
}

export function pedidoDesdeDatos(id: string, datos: Record<string, unknown>, cobros: CobroLeido[]): PedidoLeido {
  const items = Array.isArray(datos.items)
    ? datos.items.map((linea: Record<string, unknown>) => ({
        productoId: typeof linea.productoId === "string" ? linea.productoId : null,
        nombre: texto(linea.nombre),
        precioCentavos: entero(linea.precioCentavos),
        cantidad: Math.max(1, entero(linea.cantidad)),
      }))
    : []
  const montos = leerMontos(datos.montos)
  const efectivo = datos.efectivo
  const efectivoLeido =
    efectivo && typeof efectivo === "object"
      ? { recibido: entero((efectivo as { recibido?: unknown }).recibido), cambio: entero((efectivo as { cambio?: unknown }).cambio) }
      : null
  return {
    id,
    numero: entero(datos.numero),
    tipo: datos.tipo === "libre" ? "libre" : "venta",
    concepto: typeof datos.concepto === "string" ? datos.concepto : null,
    items,
    montos,
    reparto: leerRepartoGuardado(datos.reparto, montos?.length ?? 0),
    confirmaciones: leerConfirmaciones(datos.confirmaciones),
    total: entero(datos.total),
    estado: estadoPedido(datos.estado),
    creadoEn: millis(datos.creadoEn),
    pagadoEn: datos.pagadoEn ? millis(datos.pagadoEn) : null,
    canceladoEn: datos.canceladoEn ? millis(datos.canceladoEn) : null,
    metodo: metodo(datos.metodo),
    efectivo: efectivoLeido,
    cobroActivoId: typeof datos.cobroActivoId === "string" ? datos.cobroActivoId : null,
    cobros,
    numeroProvisional: typeof datos.numeroProvisional === "string" ? datos.numeroProvisional : null,
  }
}

export async function leerPedidos(db: Firestore, uid: string): Promise<PedidoLeido[]> {
  const snap = await getDocs(collection(negocio(db, uid), "pedidos"))
  const pedidos = await Promise.all(
    snap.docs.map(async (item) => {
      const cobrosSnap = await getDocs(collection(item.ref, "cobros"))
      const cobros = await Promise.all(
        cobrosSnap.docs.map(async (cobro) => {
          const pagosSnap = await getDocs(collection(cobro.ref, "pagos"))
          const pagos = pagosSnap.docs.map((pago) => leerPago(pago.id, pago.data()))
          return cobroDesdeDatos(cobro.id, cobro.data(), pagos)
        }),
      )
      return pedidoDesdeDatos(item.id, item.data(), cobros)
    }),
  )
  return pedidos.sort((a, b) => b.numero - a.numero)
}

/**
 * Pendientes en vivo. Solo los pedidos con estado Pendiente, y como mucho
 * el cobro activo de cada uno: no baja todos los cobros ni sus pagos.
 */
export function escucharPendientes(
  db: Firestore,
  uid: string,
  alCambiar: (pedidos: PedidoLeido[]) => void,
): () => void {
  const consulta = query(collection(negocio(db, uid), "pedidos"), where("estado", "==", "Pendiente"))
  let ticket = 0
  return onSnapshot(consulta, (snap) => {
    const mio = ++ticket
    void Promise.all(
      snap.docs.map(async (item) => {
        const datos = item.data()
        const cobroId = typeof datos.cobroActivoId === "string" && datos.cobroActivoId ? datos.cobroActivoId : null
        if (!cobroId) return pedidoDesdeDatos(item.id, datos, [])
        try {
          const cobro = await getDoc(doc(item.ref, "cobros", cobroId))
          const cobros = cobro.exists() ? [cobroDesdeDatos(cobro.id, cobro.data())] : []
          return pedidoDesdeDatos(item.id, datos, cobros)
        } catch {
          return pedidoDesdeDatos(item.id, datos, [])
        }
      }),
    ).then((lista) => {
      if (mio !== ticket) return
      alCambiar(lista.sort((a, b) => b.numero - a.numero))
    })
  })
}
