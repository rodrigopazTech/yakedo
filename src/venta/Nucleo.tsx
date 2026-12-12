import { DividirMonto, PagoDividido, TicketConsolidado } from "../cobro/cuenta-dividida.tsx"
import dividir from "../cobro/activos/dividir.svg"
import { mensajeDeServidor, type PlanUnificado, type QrListo } from "../cobro/operaciones.ts"
import { pantallaAlCobrar, type PiezaAsignada } from "../cobro/division.ts"
import { lineasDeCajita, textoDesglose } from "../cobro/division-producto.ts"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { doc, getDoc, onSnapshot, type Firestore } from "firebase/firestore"
import { httpsCallable, type Functions } from "firebase/functions"
import type { FirebaseStorage } from "firebase/storage"
import { LISTA_INICIAL, listaDe, type ListaBancos } from "../cobro/bancos.ts"
import {
  DialogoAyuda,
  DialogoDuplicado,
  DialogoEfectivoActivo,
  DialogoFalloQr,
  DialogoNoEsperado,
  HojaBancos,
  HojaTicket,
  PantallaQr,
  PantallaVencido,
} from "../cobro/pantallas.tsx"
import { debeEscuchar, desfaseReloj, restanteCobro } from "../cobro/reloj.ts"
import { primerAviso, TEXTO_DEVUELVE } from "../cobro/vistas.ts"
import {
  EVENTO_QR,
  guardarVentasLocales,
  leerPrefijo,
  leerQrLocal,
  leerVentasLocales,
  tomarConsecutivo,
} from "../cobro/almacen-tablet.ts"
import { HojaLigarPagos, PantallaSinRed, QrEnTicket } from "../cobro/pantalla-sin-internet.tsx"
import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"
import { AVISO_ERROR_MS, AvisoError } from "./aviso-error.tsx"
import { accionAtras, type AccionAtras } from "../interfaz/historial-atras.ts"
import { PantallaCobroLibre } from "./pantalla-libre.tsx"
import { TarjetaPendiente } from "./pendiente.tsx"
import { rehechoDeLibre, rehechoDeVenta } from "./rehacer.ts"
import { Teclado } from "./teclado.tsx"
import {
  faltaSincronizar,
  qrVigente,
  sincronizarCola,
  ventaLocalNueva,
  type PagoParaLigar,
  type VentaLocal,
} from "../cobro/qr-fijo.ts"
import {
  TEXTO_FALLO_AVISO,
  TEXTO_MANDAR_AVISO,
  TEXTO_INTENTO_AVISO,
  TEXTO_METODO_AVISO,
  TEXTO_MISMO_AVISO,
  TEXTO_RETOMAR_AVISO,
  TEXTO_EFECTIVO_ANOTADO,
  TEXTO_EFECTIVO_ANOTADO_APOYO,
  TEXTO_FALLO_LIGUE,
  TEXTO_FALLO_SYNC,
  TEXTO_NO_CONFIRMA,
  TEXTO_PROVISIONAL,
  TEXTO_VENTAS_GUARDADAS,
  TEXTO_VENTAS_LOCALES,
  TEXTO_YA_LIGADO,
} from "../cobro/textos.ts"
import { useModoSinInternet } from "../cobro/usar-sin-internet.ts"
import logo from "../acceso/activos/logo-yakedo.svg"
import marca from "../acceso/activos/icono-yakedo.svg"
import {
  agregarProducto,
  ATAJOS_EFECTIVO,
  cambiarCantidad,
  cambioEfectivo,
  chipsEdicion,
  chipsVenta,
  centavosDeTeclado,
  encabezadoDia,
  estaAgotado,
  datosCobroLibre,
  detalleCobroListo,
  detalleCuentaDividida,
  productosEnVenta,
  etiquetaConfirmarEfectivo,
  etiquetaIntento,
  estadoVisible,
  etiquetaLibre,
  pastillaIntento,
  diaChip,
  fechaBarra,
  fechaEnMexico,
  filaConPagoNoEsperado,
  formatoNumero,
  horaCompleta,
  horaMexico,
  imagenDeBurbuja,
  iniciales,
  limitarNombre,
  mismoContenido,
  sePuedeRehacer,
  notaPagoOtroDia,
  notaPorDevolver,
  pedidosDelDia,
  pesos,
  reloj,
  pesosFijos,
  piezas,
  puedeCancelar,
  recibidoDeAtajo,
  regresoEn,
  resumenItems,
  textoBloqueoCancelar,
  textoBorrarCategoria,
  textoCancelar,
  textoEstado,
  textoPiezas,
  textoQuitarProducto,
  textoRegresoLibre,
  totalesDelDia,
  vistaCobrar,
  vistaCobroLibre,
  vistaProducto,
  vistaTicket,
  escribirEfectivo,
  escribirPrecio,
  TEXTO_AGOTADO,
  TEXTO_AGOTADO_AYUDA,
  TEXTO_AGREGAR,
  TEXTO_ARMA,
  TEXTO_ARMA_APOYO,
  TEXTO_CANCELAR_APOYO,
  TEXTO_CATEGORIA_APOYO,
  TEXTO_CONFIRMAR_HISTORIAL,
  TEXTO_CREAR_CATEGORIA,
  TEXTO_EJEMPLO_CATEGORIA,
  TEXTO_ENTENDIDO,
  TEXTO_FALLO_CATEGORIA,
  TEXTO_FALLO_IMAGEN,
  TEXTO_FOTO,
  TEXTO_FOTO_AYUDA,
  TEXTO_FOTO_TITULO,
  TEXTO_FOTO_TOMA,
  TEXTO_GALERIA,
  TEXTO_GUARDAR_NOMBRE,
  TEXTO_INTERNET,
  TEXTO_INTERNET_APOYO,
  TEXTO_MISMO_QR,
  TEXTO_NUEVA_VENTA,
  TEXTO_OTRO_METODO,
  TEXTO_PENDIENTES_APOYO,
  TEXTO_QUITAR,
  TEXTO_RENOMBRAR_APOYO,
  TEXTO_REVISION,
  TEXTO_SI_BORRAR,
  TEXTO_SI_CANCELAR,
  TEXTO_SI_QUITAR,
  TEXTO_TICKETS_VIEJOS,
  TEXTO_TOMAR,
  TEXTO_VOLVER,
  TEXTO_YA_PAGADO,
  TEXTO_YA_QUEDO,
  type LineaTicket,
  type PedidoLeido,
} from "./dominio.ts"
import { GiroQr, Icono } from "./iconos.tsx"
import { comprimirImagen } from "./imagen.ts"
import {
  borrarCategoria,
  cancelarPedido,
  cobrarEfectivo,
  crearCategoria,
  crearPedido,
  crearPedidoLibre,
  crearProducto,
  guardarProducto,
  escucharPendientes,
  leerCatalogo,
  leerConfirmaciones,
  leerFoto,
  leerFotoCategoria,
  marcarFotoCategoria,
  leerPedidos,
  quitarProducto,
  renombrarCategoria,
  subirFoto,
  subirFotoCategoria,
  type CategoriaGuardada,
  type ProductoGuardado,
} from "./repositorio.ts"

type Motivo = "primera" | "tramite" | null
type Vista = "dividir" | "partes" | "venta" | "editar" | "producto" | "cobrar" | "efectivo" | "yaquedo" | "historial" | "qr" | "vencido" | "libre" | "sin-red"

interface CobroPantalla {
  pedidoId: string
  cobroId: string
  qrString: string
  creadoEn: number
  venceEn: number
  desfase: number
  mismo: boolean
  otro: boolean
  medio: "qr" | "aviso"
  codigo: number | null
}

interface AvisoPago {
  clase: "duplicado" | "no_esperado"
  numero: number
  monto: number
  pedidoId: string
  id: string
}

function pedidoDeLocal(venta: VentaLocal): PedidoLeido {
  return {
    id: venta.idLocal,
    numero: venta.numeroOficial ?? 0,
    numeroProvisional: venta.numeroProvisional,
    tipo: venta.tipo,
    concepto: venta.concepto,
    items: venta.items,
    total: venta.total,
    estado: "Pendiente",
    creadoEn: venta.creadoEn,
    pagadoEn: null,
    canceladoEn: null,
    metodo: null,
    efectivo: null,
    cobroActivoId: null,
    cobros: [],
  }
}

const CLAVE_RELOJ = "yakedo-reloj"

function guardarDesfase(cobroId: string, desfase: number) {
  try {
    const mapa = JSON.parse(sessionStorage.getItem(CLAVE_RELOJ) || "{}") as Record<string, number>
    mapa[cobroId] = desfase
    sessionStorage.setItem(CLAVE_RELOJ, JSON.stringify(mapa))
  } catch {
    // El reloj sigue en memoria si el navegador bloquea la sesión.
  }
}

function leerDesfase(cobroId: string): number {
  try {
    const mapa = JSON.parse(sessionStorage.getItem(CLAVE_RELOJ) || "{}") as Record<string, number>
    return typeof mapa[cobroId] === "number" ? mapa[cobroId] : 0
  } catch {
    return 0
  }
}

interface Forma {
  id: string | null
  nombre: string
  precioTexto: string
  categoriaId: string | null
  agotado: boolean
  tieneFoto: boolean
  archivo: File | null
  vistaLocal: string | null
  intento: boolean
  guardando: boolean
  teclado: boolean
}

function formaVacia(categoriaId: string | null): Forma {
  return {
    id: null,
    nombre: "",
    precioTexto: "",
    categoriaId,
    agotado: false,
    tieneFoto: false,
    archivo: null,
    vistaLocal: null,
    intento: false,
    guardando: false,
    teclado: false,
  }
}

export function Nucleo({
  uid,
  nombre,
  db,
  storage,
  functions,
  motivo,
  avisoRevision,
  pedirEdicion,
  alEdicionAbierta,
  alAjustes,
  alEstado,
  bankAccountId,
  registrarAtras,
}: {
  uid: string
  nombre: string
  db: Firestore
  storage: FirebaseStorage
  functions: Functions
  motivo: Motivo
  avisoRevision: boolean
  pedirEdicion: boolean
  alEdicionAbierta: () => void
  alAjustes: () => void
  alEstado: () => void
  bankAccountId?: string | null
  registrarAtras?: (alAtras: () => void) => void
}) {
  const [vista, setVista] = useState<Vista>("venta")
  const [ticketMovil, setTicketMovil] = useState(false)
  const [categorias, setCategorias] = useState<CategoriaGuardada[]>([])
  const [productos, setProductos] = useState<ProductoGuardado[]>([])
  const [fotos, setFotos] = useState<Record<string, string>>({})
  const [fotosCategoria, setFotosCategoria] = useState<Record<string, string>>({})
  const [lineas, setLineas] = useState<LineaTicket[]>([])
  const [libreTexto, setLibreTexto] = useState("")
  const [libreConcepto, setLibreConcepto] = useState("")
  const [avisoLibre, setAvisoLibre] = useState<string | null>(null)
  const cobroMeta = useRef<{ tipo: "venta" | "libre"; apartados: number }>({ tipo: "venta", apartados: 0 })
  const [pedidos, setPedidos] = useState<PedidoLeido[]>([])
  const [pendientesVivos, setPendientesVivos] = useState<PedidoLeido[] | null>(null)
  const [categoriaVenta, setCategoriaVenta] = useState<string | null>(null)
  const [consulta, setConsulta] = useState("")
  const [buscando, setBuscando] = useState(false)
  const [categoriaEdicion, setCategoriaEdicion] = useState("todas")
  const [forma, setForma] = useState<Forma | null>(null)
  const [pedidoCobro, setPedidoCobro] = useState<PedidoLeido | null>(null)
  const [recibido, setRecibido] = useState(0)
  const [teclas, setTeclas] = useState("")
  const [panel, setPanel] = useState(false)
  const [detalleId, setDetalleId] = useState<string | null>(null)
  const [dia, setDia] = useState(() => fechaEnMexico(Date.now()))
  const [segundos, setSegundos] = useState(5)
  const [internet, setInternet] = useState(false)
  const [yaPagado, setYaPagado] = useState(false)
  const [dialogoCategoria, setDialogoCategoria] = useState<{
    modo: "nueva" | "renombrar"
    id: string | null
    nombre: string
    intento: boolean
    vistaLocal: string | null
    archivo: Blob | null
    guardando: boolean
  } | null>(null)
  const [dialogoBorrar, setDialogoBorrar] = useState<{ id: string; nombre: string; productos: number } | null>(null)
  const [dialogoQuitar, setDialogoQuitar] = useState<{ id: string; nombre: string } | null>(null)
  const [dialogoCancelar, setDialogoCancelar] = useState<PedidoLeido | null>(null)
  const [retomar, setRetomar] = useState<PedidoLeido | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setError(null)
  }, [vista])
  useEffect(() => {
    if (!error) return
    const id = window.setTimeout(() => setError(null), AVISO_ERROR_MS)
    return () => window.clearTimeout(id)
  }, [error])
  const [cobroUi, setCobroUi] = useState<CobroPantalla | null>(null)
  const [restante, setRestante] = useState(0)
  const [hojaBancos, setHojaBancos] = useState(false)
  const [listaBancos, setListaBancos] = useState<ListaBancos>(LISTA_INICIAL)
  const [ayudaBanco, setAyudaBanco] = useState(false)
  const [avisoEfectivo, setAvisoEfectivo] = useState(false)
  const [queEs, setQueEs] = useState(false)
  const [verTicket, setVerTicket] = useState(false)
  const [falloQr, setFalloQr] = useState(false)
  const [creandoQr, setCreandoQr] = useState(false)
  const [digitosAviso, setDigitosAviso] = useState("")
  const [cambiandoNumero, setCambiandoNumero] = useState(false)
  const [formularioAviso, setFormularioAviso] = useState(false)
  const [enviandoAviso, setEnviandoAviso] = useState(false)
  const [errorAviso, setErrorAviso] = useState<string | null>(null)
  const [avisoPago, setAvisoPago] = useState<AvisoPago | null>(null)
  const [ventaLocal, setVentaLocal] = useState<VentaLocal | null>(null)
  const [colaLocal, setColaLocal] = useState<VentaLocal[]>(() => leerVentasLocales(uid))
  const [qrLocal, setQrLocal] = useState(() => leerQrLocal(uid))
  const [cierreLocal, setCierreLocal] = useState(false)
  const [hojaPagos, setHojaPagos] = useState(false)
  const [pagosQr, setPagosQr] = useState<PagoParaLigar[]>([])
  const [consultaOk, setConsultaOk] = useState(true)
  const [ligando, setLigando] = useState(false)
  const [avisoSync, setAvisoSync] = useState<string | null>(null)
  const { enLinea, sinInternet } = useModoSinInternet()
  const vistos = useRef(new Set<string>())
  const consultado = useRef<string | null>(null)
  const crearQr = useMemo(() => httpsCallable(functions, "crearCobroQr"), [functions])
  const crearAviso = useMemo(() => httpsCallable(functions, "crearCobroPn"), [functions])
  const soltarAviso = useMemo(() => httpsCallable(functions, "cambiarMetodoAviso"), [functions])
  const efectivoParteFn = useMemo(() => httpsCallable(functions, "cobrarParteEfectivo"), [functions])
  const vencerQr = useMemo(() => httpsCallable(functions, "vencerCobro"), [functions])
  const unificarPlan = useMemo(() => httpsCallable(functions, "unificarCobro"), [functions])
  const rehacerPlan = useMemo(() => httpsCallable(functions, "rehacerPedido"), [functions])
  const borradorId = useRef<string | null>(null)
  const listarPagos = useMemo(() => httpsCallable(functions, "listarPagosQrFijo"), [functions])
  const ligarPago = useMemo(() => httpsCallable(functions, "ligarPagoQrFijo"), [functions])
  const creandoPedido = useRef(false)
  const [unificando, setUnificando] = useState(false)
  const [divisionLibre, setDivisionLibre] = useState(false)
  const camara = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const camaraCategoria = useRef<HTMLInputElement>(null)
  const galeriaCategoria = useRef<HTMLInputElement>(null)
  const ahora = Date.now()

  const pedidoId = pedidoCobro?.id
  const generarParte = useCallback(async (partePedida: number) => (await crearQr({ pedidoId, parte: partePedida })).data as QrListo, [crearQr, pedidoId])
  const vencerParte = useCallback(async (cobroId: string) => (await vencerQr({ pedidoId, cobroId })).data as { estado: string }, [vencerQr, pedidoId])
  const avisarParte = useCallback(async (partePedida: number, telefono: string | null) => {
    const resultado = await crearAviso({ pedidoId, telefono, parte: partePedida })
    return resultado.data as { codigo: number }
  }, [crearAviso, pedidoId])
  const soltarParte = useCallback(async (partePedida: number) => {
    const resultado = await soltarAviso({ pedidoId, parte: partePedida })
    return resultado.data as { estado: string }
  }, [pedidoId, soltarAviso])
  const cobrarParte = useCallback(async (partePedida: number) => {
    const resultado = await efectivoParteFn({ pedidoId, parte: partePedida })
    return (resultado.data as { estado: string }).estado
  }, [efectivoParteFn, pedidoId])

  useEffect(() => {
    if (vista !== "partes" || !pedidoId) return
    return onSnapshot(doc(db, "negocios", uid, "pedidos", pedidoId), snap => {
      const datos = snap.data()
      if (!datos) return
      setPedidoCobro(actual => actual?.id === pedidoId ? {
        ...actual,
        estado: datos.estado,
        confirmaciones: leerConfirmaciones(datos.confirmaciones),
      } : actual)
    }, () => setError("No se pudo actualizar el ticket. Vuelve a abrirlo desde Pendientes."))
  }, [db, uid, pedidoId, vista])

  useEffect(() => {
    if (!pedidoId || (vista !== "cobrar" && vista !== "qr" && vista !== "efectivo")) return
    return onSnapshot(doc(db, "negocios", uid, "pedidos", pedidoId), (snap) => {
      if (snap.get("estado") !== "Pagado") return
      const metodoPago = snap.get("metodo") === "efectivo" ? "efectivo" : "codi"
      setPedidoCobro((actual) => (actual && actual.id === pedidoId ? { ...actual, estado: "Pagado", metodo: metodoPago, pagadoEn: Date.now() } : actual))
      setVista("yaquedo")
    })
  }, [db, uid, pedidoId, vista])

  async function recargarCatalogo() {
    const datos = await leerCatalogo(db, uid)
    setCategorias(datos.categorias)
    setProductos(datos.productos)
    const siguientes: Record<string, string> = {}
    const deCategorias: Record<string, string> = {}
    await Promise.all([
      ...datos.productos.filter((producto) => producto.tieneFoto).map(async (producto) => {
        const url = await leerFoto(storage, uid, producto.id)
        if (url) siguientes[producto.id] = url
      }),
      ...datos.categorias.filter((categoria) => categoria.tieneFoto).map(async (categoria) => {
        const url = await leerFotoCategoria(storage, uid, categoria.id)
        if (url) deCategorias[categoria.id] = url
      }),
    ])
    setFotos(siguientes)
    setFotosCategoria(deCategorias)
  }

  function abrirCategoria(modo: "nueva" | "renombrar", id: string | null, nombre: string) {
    setDialogoCategoria({
      modo,
      id,
      nombre,
      intento: false,
      vistaLocal: id ? fotosCategoria[id] ?? null : null,
      archivo: null,
      guardando: false,
    })
  }

  async function elegirImagenCategoria(archivo: File | null) {
    if (!archivo || !dialogoCategoria) return
    try {
      const preparado = await comprimirImagen(archivo)
      setDialogoCategoria({
        ...dialogoCategoria,
        archivo: preparado,
        vistaLocal: URL.createObjectURL(preparado),
      })
    } catch {
      setError(TEXTO_FALLO_IMAGEN)
    }
  }

  async function guardarCategoria() {
    if (!dialogoCategoria || dialogoCategoria.guardando) return
    const limpio = dialogoCategoria.nombre.trim()
    if (!limpio) {
      setDialogoCategoria({ ...dialogoCategoria, intento: true })
      return
    }
    if (!exigirLinea()) return
    const actual = dialogoCategoria
    setDialogoCategoria({ ...actual, guardando: true, intento: true })
    let id = actual.id
    try {
      if (actual.modo === "nueva" && !id) {
        id = await crearCategoria(db, uid, limpio)
      } else if (id) {
        await renombrarCategoria(db, uid, id, limpio)
      }
      if (!id) throw new Error("sin-id")
      if (actual.archivo) {
        await subirFotoCategoria(storage, uid, id, actual.archivo)
        await marcarFotoCategoria(db, uid, id)
      }
      await recargarCatalogo()
      setDialogoCategoria(null)
    } catch {
      setError(TEXTO_FALLO_CATEGORIA)
      const creado = id
      setDialogoCategoria((previo) =>
        previo ? { ...previo, guardando: false, id: creado ?? previo.id, modo: creado ? "renombrar" : previo.modo } : previo,
      )
    }
  }

  async function recargarPedidos() {
    const lista = await leerPedidos(db, uid)
    setPedidos(lista)
    const aviso = primerAviso(lista, vistos.current)
    if (aviso && !avisoPago) setAvisoPago(aviso)
  }

  async function cargarBancos() {
    try {
      const snap = await getDoc(doc(db, "config", "bancosCodi"))
      if (snap.exists()) setListaBancos(listaDe(snap.data()))
    } catch {
      setListaBancos(LISTA_INICIAL)
    }
  }

  useEffect(() => {
    void recargarCatalogo()
    let vigente = true
    void leerPedidos(db, uid).then(lista => {
      if (!vigente) return
      setPedidos(lista)
      const guardado = lista.find(p => p.montos && p.id === sessionStorage.getItem(`division-${uid}`))
      if (guardado) { setPedidoCobro(guardado); setVista("partes") }
      const aviso = primerAviso(lista, vistos.current)
      if (aviso) setAvisoPago(aviso)
    })
    const soltarPendientes = escucharPendientes(db, uid, setPendientesVivos)
    return () => { vigente = false; soltarPendientes() }
    // La carga inicial baja el catálogo al abrir la venta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  useEffect(() => {
    if (!pedirEdicion) return
    setVista("editar")
    alEdicionAbierta()
  }, [pedirEdicion, alEdicionAbierta])

  useEffect(() => {
    const refrescar = () => setQrLocal(leerQrLocal(uid))
    window.addEventListener(EVENTO_QR, refrescar)
    return () => window.removeEventListener(EVENTO_QR, refrescar)
  }, [uid])

  const vistaActual = useRef(vista)
  vistaActual.current = vista
  useEffect(() => {
    if (!sinInternet) return
    setInternet(false)
    const actual = vistaActual.current
    if (actual === "editar" || actual === "producto" || actual === "historial" || actual === "sin-red" || actual === "efectivo" || actual === "yaquedo") return
    setVista("venta")
  }, [sinInternet])

  const sincronizando = useRef(false)
  const sinInternetPrevio = useRef(sinInternet)

  async function refrescarPagos(mostrar: boolean) {
    try {
      const resultado = await listarPagos({})
      const datos = resultado.data as { pagos?: PagoParaLigar[]; consultaOk?: boolean }
      const pagos = Array.isArray(datos.pagos) ? datos.pagos : []
      setPagosQr(pagos)
      setConsultaOk(datos.consultaOk !== false)
      if (mostrar && pagos.some((pago) => !pago.pedidoId)) setHojaPagos(true)
    } catch {
      // Sin la consulta no inventamos pagos.
    }
  }

  async function sincronizarVentas(mostrarPagos: boolean) {
    if (sincronizando.current || !enLinea) return
    const pendientes = leerVentasLocales(uid).some(faltaSincronizar)
    if (!pendientes) {
      if (mostrarPagos) await refrescarPagos(true)
      return
    }
    sincronizando.current = true
    setError(null)
    try {
      let subidas = 0
      await sincronizarCola(leerVentasLocales(uid), {
        subir: async (venta) => {
          const marca = { numeroProvisional: venta.numeroProvisional, creadoEn: venta.creadoEn }
          const creado = venta.tipo === "libre"
            ? await crearPedidoLibre(db, uid, venta.total, venta.concepto, undefined, marca)
            : await crearPedido(db, uid, venta.items, undefined, marca)
          if (!creado) throw new Error("venta")
          subidas += 1
          return creado
        },
        cobrar: async (venta) => {
          if (!venta.pedidoId || !venta.efectivo) return
          await cobrarEfectivo(db, uid, venta.pedidoId, venta.efectivo.recibido)
        },
        guardar: (siguiente) => {
          guardarVentasLocales(uid, siguiente)
          setColaLocal(siguiente)
        },
      })
      await recargarPedidos()
      if (subidas > 0) {
        setAvisoSync(TEXTO_VENTAS_GUARDADAS)
        window.setTimeout(() => setAvisoSync((actual) => (actual === TEXTO_VENTAS_GUARDADAS ? null : actual)), 6000)
      }
      await refrescarPagos(mostrarPagos)
    } catch {
      setError(TEXTO_FALLO_SYNC)
    } finally {
      sincronizando.current = false
    }
  }

  useEffect(() => {
    const estaba = sinInternetPrevio.current
    sinInternetPrevio.current = sinInternet
    if (sinInternet || !enLinea) return
    if (estaba || leerVentasLocales(uid).some(faltaSincronizar)) void sincronizarVentas(true)
    // Sincroniza al volver la red o al abrir si quedó cola.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sinInternet, enLinea, uid])

  async function ligarSeleccionado(pagoId: string, pedidoId: string) {
    if (ligando) return
    setLigando(true)
    setError(null)
    try {
      const resultado = await ligarPago({ pagoId, pedidoId })
      const datos = resultado.data as { resultado?: string }
      if (datos.resultado === "ya-aplicado" || datos.resultado === "repetido") setAvisoSync(TEXTO_YA_LIGADO)
      else if (datos.resultado !== "ligado") setError(TEXTO_FALLO_LIGUE)
      await recargarPedidos()
      await refrescarPagos(true)
    } catch {
      setError(TEXTO_FALLO_LIGUE)
    } finally {
      setLigando(false)
    }
  }

  useEffect(() => {
    if (vista !== "yaquedo") return
    setSegundos(5)
    const id = window.setInterval(() => {
      setSegundos((valor) => (valor <= 1 ? 0 : valor - 1))
    }, 1000)
    const cierre = window.setTimeout(() => {
      setCierreLocal(false)
      setTicketMovil(false)
      setVista("venta")
    }, 5000)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(cierre)
    }
  }, [vista, pedidoCobro?.id])

  useEffect(() => {
    if (!cobroUi?.cobroId || vista !== "qr") return
    const tick = () => {
      const queda = restanteCobro(cobroUi.venceEn, Date.now(), cobroUi.desfase)
      setRestante(queda)
      if (queda <= 0) setVista("vencido")
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [cobroUi, vista])

  useEffect(() => {
    if (!cobroUi?.cobroId || !debeEscuchar(vista, restanteCobro(cobroUi.venceEn, Date.now(), cobroUi.desfase), cobroUi.cobroId)) return
    const referencia = doc(db, "negocios", uid, "pedidos", cobroUi.pedidoId, "cobros", cobroUi.cobroId)
    return onSnapshot(referencia, (snap) => {
      if (snap.get("estado") !== "pagado") return
      anotarLibreListo()
      setPedidoCobro((actual) => (actual ? { ...actual, estado: "Pagado", metodo: "codi", pagadoEn: Date.now() } : actual))
      setVista("yaquedo")
    })
  }, [cobroUi, vista, db, uid])

  useEffect(() => {
    if (vista !== "vencido" || !cobroUi?.cobroId || consultado.current === cobroUi.cobroId) return
    consultado.current = cobroUi.cobroId
    void vencerQr({ pedidoId: cobroUi.pedidoId, cobroId: cobroUi.cobroId })
      .then((resultado) => {
        const datos = resultado.data as { estado?: string }
        if (datos.estado === "pagado") {
          anotarLibreListo()
          setPedidoCobro((actual) => (actual ? { ...actual, estado: "Pagado", metodo: "codi", pagadoEn: Date.now() } : actual))
          setVista("yaquedo")
        } else if ((datos.estado === "duplicado" || datos.estado === "no-esperado") && pedidoCobro) {
          setAvisoPago({
            clase: datos.estado === "duplicado" ? "duplicado" : "no_esperado",
            numero: pedidoCobro.numero,
            monto: pedidoCobro.total,
            pedidoId: pedidoCobro.id,
            id: `respaldo_${cobroUi.cobroId}`,
          })
        }
        void recargarPedidos()
      })
      .catch(() => undefined)
    // La consulta de respaldo corre una vez por cobro, cuando el reloj llega a cero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista, cobroUi])

  function exigirLinea(): boolean {
    if (enLinea) return true
    setInternet(true)
    return false
  }

  function borradorDe(tipo: "venta" | "libre"): PedidoLeido | null {
    if (!pedidoCobro || borradorId.current !== pedidoCobro.id || pedidoCobro.tipo !== tipo) return null
    return sePuedeRehacer(pedidoCobro, Date.now()) ? pedidoCobro : null
  }

  function registrarLocal(tipo: "venta" | "libre", concepto: string | null, items: LineaTicket[], total: number): VentaLocal | null {
    const venta = ventaLocalNueva({
      prefijo: leerPrefijo(),
      consecutivo: tomarConsecutivo(uid),
      tipo,
      concepto,
      items,
      total,
      creadoEn: Date.now(),
    })
    if (!venta) return null
    const siguiente = [...leerVentasLocales(uid).filter((item) => item.idLocal !== venta.idLocal), venta]
    guardarVentasLocales(uid, siguiente)
    setColaLocal(siguiente)
    setVentaLocal(venta)
    setCierreLocal(false)
    return venta
  }

  const qrEnPantalla = qrVigente(qrLocal, bankAccountId)

  const pendientes = pendientesVivos ?? pedidos.filter((pedido) => pedido.estado === "Pendiente")
  const ticket = vistaTicket(lineas, productos.length > 0)
  const chips = chipsVenta(
    categorias,
    productos.some((producto) => producto.categoriaId === null),
  )
  const chipActivo = chips.some((chip) => chip.id === categoriaVenta) ? categoriaVenta : (chips[0]?.id ?? null)
  const enVenta = productosEnVenta(productos, chipActivo, consulta)
  const chipsEditor = chipsEdicion(
    categorias,
    productos.some((producto) => producto.categoriaId === null),
  )
  const productosEditor = productos.filter((producto) => {
    if (categoriaEdicion === "todas") return true
    if (categoriaEdicion === "sin") return producto.categoriaId === null
    return producto.categoriaId === categoriaEdicion
  })
  const categoriaEditor = categorias.find((categoria) => categoria.id === categoriaEdicion) ?? null
  const cantidadEditor = productos.filter((producto) => (categoriaEditor ? producto.categoriaId === categoriaEditor.id : producto.categoriaId === null)).length

  function tocarProducto(producto: ProductoGuardado) {
    if (estaAgotado(producto.agotadoEl, Date.now())) return
    setLineas((actuales) => agregarProducto(actuales, { id: producto.id, nombre: producto.nombre, precioCentavos: producto.precioCentavos }, false))
  }

  async function cobrar(montos?: number[], reparto?: PiezaAsignada[][]) {
    if (lineas.length === 0 || creandoPedido.current) return
    if (!montos && sinInternet) {
      const venta = registrarLocal("venta", null, lineas, lineas.reduce((suma, linea) => suma + linea.precioCentavos * linea.cantidad, 0))
      if (!venta) return
      borradorId.current = null
      setLineas([])
      setError(null)
      setVista("sin-red")
      return
    }
    if (!exigirLinea()) return
    if (!montos && pedidoCobro && mismoContenido(pedidoCobro, lineas)) {
      setError(null)
      setVista("cobrar")
      return
    }
    const borrador = borradorDe("venta")
    if (borrador) {
      creandoPedido.current = true
      setError(null)
      try {
        const items = lineas.map((linea) => ({ ...linea }))
        const resultado = await rehacerPlan({ pedidoId: borrador.id, ...rehechoDeVenta(items, montos, reparto) })
        const total = (resultado.data as { total?: number }).total ?? items.reduce((suma, linea) => suma + linea.precioCentavos * linea.cantidad, 0)
        setPedidoCobro({
          ...borrador,
          items,
          total,
          montos,
          reparto,
          concepto: null,
          cobroActivoId: null,
          cobros: borrador.cobros.map((cobro) => cobro.estado === "pagado" ? cobro : { ...cobro, estado: "abandonado" as const }),
        })
        setLineas([])
        if (montos) sessionStorage.setItem(`division-${uid}`, borrador.id)
        setVista(montos ? "partes" : "cobrar")
        void recargarPedidos()
      } catch (fallo) {
        setError(mensajeDeServidor(fallo, "No se pudo actualizar el pedido."))
      } finally {
        creandoPedido.current = false
      }
      return
    }
    creandoPedido.current = true
    setError(null)
    try {
      cobroMeta.current = { tipo: "venta", apartados: 0 }
      const creado = await crearPedido(db, uid, lineas.map((linea) => ({ ...linea })), montos, undefined, reparto)
      const pedido: PedidoLeido = {
        montos,
        reparto,
        id: creado.id,
        numero: creado.numero,
        tipo: "venta",
        concepto: null,
        items: lineas.map((linea) => ({ ...linea, productoId: linea.productoId })),
        total: lineas.reduce((suma, linea) => suma + linea.precioCentavos * linea.cantidad, 0),
        estado: "Pendiente",
        creadoEn: Date.now(),
        pagadoEn: null,
        canceladoEn: null,
        metodo: null,
        efectivo: null,
        cobroActivoId: null,
        cobros: [],
      }
      setPedidoCobro(pedido)
      setLineas([])
      borradorId.current = null
      if (montos) sessionStorage.setItem(`division-${uid}`, pedido.id)
      setVista(montos ? "partes" : "cobrar")
      void recargarPedidos()
    } catch {
      // UI PROVISIONAL: falta en Figma el fallo al crear el pedido.
      setError("No se pudo crear el pedido.")
    } finally {
      creandoPedido.current = false
    }
  }

  function abrirCobro(pedido: PedidoLeido) {
    if (sinInternet) {
      cobroMeta.current = pedido.tipo === "libre" ? { tipo: "libre", apartados: piezas(lineas) } : { tipo: "venta", apartados: 0 }
      setPedidoCobro(pedido)
      setVentaLocal(null)
      setPanel(false)
      setError(null)
      setVista("sin-red")
      return
    }
    cobroMeta.current = pedido.tipo === "libre" ? { tipo: "libre", apartados: piezas(lineas) } : { tipo: "venta", apartados: 0 }
    setError(null)
    const destino = pantallaAlCobrar(pedido, Date.now())
    if (destino === "partes") {
      sessionStorage.setItem(`division-${uid}`, pedido.id)
      setPedidoCobro(pedido)
      setPanel(false)
      setVista("partes")
      return
    }
    if (destino === "retomar") {
      setRetomar(pedido)
      return
    }
    setPedidoCobro(pedido)
    setPanel(false)
    setVista("cobrar")
  }

  function regresarAlTicket() {
    if (pedidoCobro?.tipo === "venta" && pedidoCobro.items.length > 0) {
      setLineas(pedidoCobro.items.map((item) => ({ ...item })))
    }
    borradorId.current = pedidoCobro && sePuedeRehacer(pedidoCobro, Date.now()) ? pedidoCobro.id : null
    setError(null)
    setTicketMovil(true)
    setVista("venta")
  }

  async function confirmarEfectivo() {
    if (ventaLocal && !ventaLocal.pedidoId) {
      if (!pedidoCobro) return
      const resultadoLocal = cambioEfectivo(ventaLocal.total, recibido)
      if (!resultadoLocal.alcanza) return
      const actualizada: VentaLocal = {
        ...ventaLocal,
        efectivo: { recibido, cambio: resultadoLocal.cambio },
      }
      const siguiente = leerVentasLocales(uid).map((item) => item.idLocal === actualizada.idLocal ? actualizada : item)
      guardarVentasLocales(uid, siguiente)
      setColaLocal(siguiente)
      setVentaLocal(actualizada)
      setCierreLocal(true)
      setPedidoCobro({ ...pedidoCobro, estado: "Pagado", metodo: "efectivo", pagadoEn: Date.now(), efectivo: actualizada.efectivo })
      setVista("yaquedo")
      return
    }
    if (!pedidoCobro || !exigirLinea()) return
    const resultado = await cobrarEfectivo(db, uid, pedidoCobro.id, recibido)
    if (resultado === "ya-pagado") {
      setYaPagado(true)
      return
    }
    if (resultado !== "pagado") return
    anotarLibreListo()
    setPedidoCobro({
      ...pedidoCobro,
      estado: "Pagado",
      metodo: "efectivo",
      pagadoEn: Date.now(),
      efectivo: { recibido, cambio: recibido - pedidoCobro.total },
    })
    setVista("yaquedo")
    void recargarPedidos()
  }

  function anotarLibreListo() {
    if (cobroMeta.current.tipo === "libre" && cobroMeta.current.apartados > 0) {
      setAvisoLibre(textoRegresoLibre(cobroMeta.current.apartados))
    }
  }

  function abrirLibre() {
    setLibreTexto("")
    setLibreConcepto("")
    setAvisoLibre(null)
    setVista("libre")
  }

  async function confirmarLibre() {
    const datos = datosCobroLibre(libreTexto, libreConcepto)
    if (!datos) return
    if (sinInternet) {
      const venta = registrarLocal("libre", datos.concepto, [], datos.total)
      if (!venta) return
      cobroMeta.current = { tipo: "libre", apartados: piezas(lineas) }
      setError(null)
      setVista("sin-red")
      return
    }
    if (!exigirLinea()) return
    cobroMeta.current = { tipo: "libre", apartados: piezas(lineas) }
    const borrador = borradorDe("libre")
    if (borrador && !borrador.montos) {
      if (borrador.total === datos.total && (borrador.concepto ?? null) === datos.concepto) {
        setError(null)
        setVista("cobrar")
        return
      }
      try {
        const resultado = await rehacerPlan({ pedidoId: borrador.id, ...rehechoDeLibre(datos.total, datos.concepto) })
        const total = (resultado.data as { total?: number }).total ?? datos.total
        setPedidoCobro({ ...borrador, total, concepto: datos.concepto, cobroActivoId: null })
        setVista("cobrar")
        void recargarPedidos()
      } catch (fallo) {
        setError(mensajeDeServidor(fallo, "No se pudo actualizar el pedido."))
      }
      return
    }
    try {
      const creado = await crearPedidoLibre(db, uid, datos.total, datos.concepto)
      if (!creado) return
      const pedido: PedidoLeido = {
        id: creado.id,
        numero: creado.numero,
        tipo: "libre",
        concepto: datos.concepto,
        items: [],
        total: datos.total,
        estado: "Pendiente",
        creadoEn: Date.now(),
        pagadoEn: null,
        canceladoEn: null,
        metodo: null,
        efectivo: null,
        cobroActivoId: null,
        cobros: [],
      }
      setPedidoCobro(pedido)
      borradorId.current = null
      setVista("cobrar")
      void recargarPedidos()
    } catch {
      // UI PROVISIONAL: falta en Figma el fallo al crear el cobro libre.
      setError("No se pudo crear el cobro libre.")
    }
  }

  function quedaQr(): number {
    if (!cobroUi) return 0
    return restanteCobro(cobroUi.venceEn, Date.now(), cobroUi.desfase)
  }

  function irAEfectivo() {
    if (quedaQr() > 0) {
      setAvisoEfectivo(true)
      setHojaBancos(false)
      setAyudaBanco(false)
      setQueEs(false)
      return
    }
    setRecibido(0)
    setTeclas("")
    setHojaBancos(false)
    setAyudaBanco(false)
    setFalloQr(false)
    setVista("efectivo")
  }

  function mostrarMismo(pedido: PedidoLeido) {
    const cobro = pedido.cobros.find((item) => item.id === pedido.cobroActivoId)
    const esAviso = cobro?.medio === "aviso" && cobro.codigo != null
    if (!cobro || (!cobro.qrString && !esAviso)) return
    setCobroUi({
      pedidoId: pedido.id,
      cobroId: cobro.id,
      qrString: esAviso ? "" : cobro.qrString ?? "",
      creadoEn: cobro.creadoEn,
      venceEn: cobro.venceEn,
      desfase: leerDesfase(cobro.id),
      mismo: true,
      otro: false,
      medio: esAviso ? "aviso" : "qr",
      codigo: esAviso ? cobro.codigo ?? null : null,
    })
    setPedidoCobro(pedido)
    setRetomar(null)
    setPanel(false)
    setVista("qr")
  }

  async function empezarLibre(montos: number[]) {
    const datos = datosCobroLibre(libreTexto, libreConcepto)
    if (!datos || !exigirLinea()) return
    cobroMeta.current = { tipo: "libre", apartados: piezas(lineas) }
    const borrador = borradorDe("libre")
    if (borrador) {
      try {
        const resultado = await rehacerPlan({ pedidoId: borrador.id, ...rehechoDeLibre(datos.total, datos.concepto, montos) })
        const total = (resultado.data as { total?: number }).total ?? datos.total
        setPedidoCobro({ ...borrador, total, concepto: datos.concepto, montos, cobroActivoId: null })
        setVista("partes")
        void recargarPedidos()
      } catch (fallo) {
        setError(mensajeDeServidor(fallo, "No se pudo actualizar el pedido."))
      }
      return
    }
    try {
      const creado = await crearPedidoLibre(db, uid, datos.total, datos.concepto, montos)
      if (!creado) return
      const pedido: PedidoLeido = {
        id: creado.id,
        numero: creado.numero,
        tipo: "libre",
        concepto: datos.concepto,
        items: [],
        total: datos.total,
        estado: "Pendiente",
        creadoEn: Date.now(),
        pagadoEn: null,
        canceladoEn: null,
        metodo: null,
        efectivo: null,
        cobroActivoId: null,
        cobros: [],
        montos,
      }
      setPedidoCobro(pedido)
      borradorId.current = null
      setVista("partes")
      void recargarPedidos()
    } catch {
      setError("No se pudo crear el pedido.")
    }
  }

  async function elegirCodi() {
    if (sinInternet) {
      setError(null)
      setVista("sin-red")
      return
    }
    if (!pedidoCobro || !exigirLinea() || motivo !== null || creandoQr) return
    setError(null)
    setFalloQr(false)
    setCreandoQr(true)
    setDigitosAviso("")
    setCambiandoNumero(false)
    setFormularioAviso(false)
    setErrorAviso(null)
    if (vista !== "cobrar" && pedidoCobro) {
      const inicio = Date.now()
      setCobroUi({
        pedidoId: pedidoCobro.id,
        cobroId: "",
        qrString: "",
        creadoEn: inicio,
        venceEn: inicio + 360_000,
        desfase: 0,
        mismo: false,
        otro: false,
        medio: "qr",
        codigo: null,
      })
      setVista("qr")
    }
    try {
      const resultado = await crearQr({ pedidoId: pedidoCobro.id })
      const datos = resultado.data as {
        cobroId: string
        qrString: string
        creadoEn: number
        venceEn: number
        horaServidor: number
        otroCobro: boolean
      }
      const aparato = Date.now()
      const desfase = desfaseReloj(datos.horaServidor, aparato)
      guardarDesfase(datos.cobroId, desfase)
      consultado.current = null
      setCobroUi({
        pedidoId: pedidoCobro.id,
        cobroId: datos.cobroId,
        qrString: datos.qrString,
        creadoEn: datos.creadoEn,
        venceEn: datos.venceEn,
        desfase,
        mismo: false,
        otro: datos.otroCobro,
        medio: "qr",
        codigo: null,
      })
      setPedidoCobro({ ...pedidoCobro, cobroActivoId: datos.cobroId })
      setVista("qr")
      void recargarPedidos()
    } catch {
      setFalloQr(true)
    } finally {
      setCreandoQr(false)
    }
  }

  async function enviarAviso(telefono: string | null) {
    if (!pedidoCobro || enviandoAviso || creandoQr) return
    setEnviandoAviso(true)
    setErrorAviso(null)
    try {
      const resultado = await crearAviso({ pedidoId: pedidoCobro.id, telefono })
      const datos = resultado.data as {
        cobroId: string
        codigo: number
        creadoEn: number
        venceEn: number
        horaServidor: number
      }
      const desfase = desfaseReloj(datos.horaServidor, Date.now())
      guardarDesfase(datos.cobroId, desfase)
      consultado.current = null
      setCobroUi({
        pedidoId: pedidoCobro.id,
        cobroId: datos.cobroId,
        qrString: "",
        creadoEn: datos.creadoEn,
        venceEn: datos.venceEn,
        desfase,
        mismo: false,
        otro: false,
        medio: "aviso",
        codigo: datos.codigo,
      })
      setPedidoCobro({ ...pedidoCobro, cobroActivoId: datos.cobroId })
      setDigitosAviso("")
      setCambiandoNumero(false)
      setFormularioAviso(false)
      setVista("qr")
      void recargarPedidos()
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : ""
      setErrorAviso(mensaje.includes("número") ? mensaje : TEXTO_FALLO_AVISO)
    } finally {
      setEnviandoAviso(false)
    }
  }

  function abrirAviso() {
    if (sinInternet) {
      setVista("sin-red")
      return
    }
    if (!pedidoCobro || motivo !== null || creandoQr || enviandoAviso) return
    setFormularioAviso(true)
    setDigitosAviso("")
    setErrorAviso(null)
    setCambiandoNumero(false)
    if (vista === "qr" && cobroUi?.medio !== "aviso") return
    const inicio = Date.now()
    setCobroUi({
      pedidoId: pedidoCobro.id,
      cobroId: "",
      qrString: "",
      creadoEn: inicio,
      venceEn: inicio + 360_000,
      desfase: 0,
      mismo: false,
      otro: false,
      medio: "aviso",
      codigo: null,
    })
    setVista("qr")
  }

  async function cambiarMetodoPago() {
    if (!pedidoCobro || enviandoAviso) return
    const avisoEnviado = cobroUi?.medio === "aviso" && cobroUi.codigo != null && cobroUi.cobroId !== ""
    if (avisoEnviado) {
      setEnviandoAviso(true)
      setErrorAviso(null)
      try {
        const resultado = await soltarAviso({ pedidoId: pedidoCobro.id })
        const datos = resultado.data as { estado?: string }
        if (datos.estado === "pagado") {
          setPedidoCobro({ ...pedidoCobro, estado: "Pagado", metodo: "codi", pagadoEn: Date.now() })
          setVista("yaquedo")
          return
        }
        if (datos.estado === "duplicado" || datos.estado === "no-esperado") {
          setAvisoPago({
            clase: datos.estado === "duplicado" ? "duplicado" : "no_esperado",
            numero: pedidoCobro.numero,
            monto: pedidoCobro.total,
            pedidoId: pedidoCobro.id,
            id: `cambio_${cobroUi.cobroId}`,
          })
        }
      } catch {
        setErrorAviso(TEXTO_FALLO_AVISO)
        return
      } finally {
        setEnviandoAviso(false)
      }
    }
    setFormularioAviso(false)
    setCambiandoNumero(false)
    setDigitosAviso("")
    setErrorAviso(null)
    if (cobroUi?.medio === "aviso") setCobroUi(null)
    setVista("cobrar")
  }

  async function confirmarCancelar() {
    if (!dialogoCancelar || !exigirLinea()) return
    const resultado = await cancelarPedido(db, uid, dialogoCancelar.id)
    setDialogoCancelar(null)
    if (resultado === "cancelado") void recargarPedidos()
  }

  async function guardarForma() {
    if (!forma) return
    const vistaForma = vistaProducto({
      nombre: forma.nombre,
      precioCentavos: centavosDeTeclado(forma.precioTexto),
      intento: true,
      guardando: false,
      editando: forma.id !== null,
    })
    setForma({ ...forma, intento: true })
    if (!vistaForma.puedeGuardar || !exigirLinea()) return
    setForma({ ...forma, intento: true, guardando: true })
    const datos = {
      nombre: forma.nombre.trim(),
      precioCentavos: centavosDeTeclado(forma.precioTexto),
      categoriaId: forma.categoriaId,
      agotadoEl: forma.id && forma.agotado ? fechaEnMexico(Date.now()) : null,
      tieneFoto: forma.tieneFoto || Boolean(forma.archivo),
    }
    try {
      const id = forma.id ?? (await crearProducto(db, uid, { ...datos, tieneFoto: false }))
      if (forma.archivo) await subirFoto(storage, uid, id, forma.archivo)
      await guardarProducto(db, uid, id, { ...datos, tieneFoto: datos.tieneFoto })
      await recargarCatalogo()
      setForma(null)
      setVista("editar")
    } catch {
      setForma({ ...forma, guardando: false, intento: true })
      // UI PROVISIONAL: falta en Figma el fallo al guardar el producto.
      setError("No se pudo guardar el producto.")
    }
  }

  const cobrarVista = pedidoCobro
    ? vistaCobrar(
        pedidoCobro.numero,
        piezas(pedidoCobro.items),
        pedidoCobro.total,
        motivo,
        pedidoCobro.tipo === "libre" ? { concepto: pedidoCobro.concepto } : null,
      )
    : null
  const vistaLibre = vistaCobroLibre({ texto: libreTexto, concepto: libreConcepto, productosGuardados: piezas(lineas) })
  const cambio = pedidoCobro ? cambioEfectivo(pedidoCobro.total, recibido) : null
  const listaDia = pedidosDelDia(pedidos, dia)
  const totales = totalesDelDia(pedidos, dia)
  const fotosDeCategoria = new Map<string, string>()
  for (const producto of productos) {
    if (producto.categoriaId && fotos[producto.id] && !fotosDeCategoria.has(producto.categoriaId)) {
      fotosDeCategoria.set(producto.categoriaId, fotos[producto.id])
    }
  }
  const detalle = detalleId ? listaDia.find((pedido) => pedido.id === detalleId) ?? null : null
  const formaVista = forma
    ? vistaProducto({
        nombre: forma.nombre,
        precioCentavos: centavosDeTeclado(forma.precioTexto),
        intento: forma.intento,
        guardando: forma.guardando,
        editando: forma.id !== null,
      })
    : null

  function volverAlCatalogo() {
    borradorId.current = null
    setTicketMovil(false)
    setPanel(false)
    setDetalleId(null)
    setCierreLocal(false)
    setVista("venta")
  }

  function salirDivision() {
    sessionStorage.removeItem(`division-${uid}`)
    volverAlCatalogo()
    void recargarPedidos()
  }

  useEffect(() => {
    registrarAtras?.(() => {
      if (verTicket) { setVerTicket(false); return }
      if (ayudaBanco) { setAyudaBanco(false); return }
      if (hojaBancos) { setHojaBancos(false); return }
      if (hojaPagos) { setHojaPagos(false); return }
      if (dialogoCategoria && !dialogoCategoria.guardando) { setDialogoCategoria(null); return }
      if (dialogoBorrar) { setDialogoBorrar(null); return }
      if (dialogoQuitar) { setDialogoQuitar(null); return }
      if (dialogoCancelar) { setDialogoCancelar(null); return }
      if (retomar) { setRetomar(null); return }
      if (vista === "qr" && formularioAviso && cobroUi?.cobroId) { setFormularioAviso(false); return }
      const accion: AccionAtras = accionAtras({
        app: "venta",
        vista,
        ticket: ticketMovil,
        panel,
        detalle: detalleId !== null,
        dialogo: false,
        divisionLibre,
        ventaLocal: Boolean(ventaLocal && !ventaLocal.pedidoId),
      })
      if (accion === "cerrar-ticket") setTicketMovil(false)
      else if (accion === "cerrar-panel") setPanel(false)
      else if (accion === "lista-historial") setDetalleId(null)
      else if (accion === "catalogo") volverAlCatalogo()
      else if (accion === "editar") setVista("editar")
      else if (accion === "cobrar") setVista("cobrar")
      else if (accion === "sin-red") setVista("sin-red")
      else if (accion === "libre") setVista("libre")
      else if (accion === "ticket") regresarAlTicket()
    })
  })

  async function cobrarEnUnPago() {
    if (!pedidoCobro || unificando || !exigirLinea()) return
    setUnificando(true)
    setError(null)
    try {
      const resultado = await unificarPlan({ pedidoId: pedidoCobro.id })
      const plan = resultado.data as PlanUnificado
      const cobros = pedidoCobro.cobros.map((cobro) =>
        cobro.estado === "pagado" || cobro.estado === "vencido" || cobro.estado === "abandonado"
          ? cobro
          : { ...cobro, estado: "vencido" as const },
      )
      try { sessionStorage.removeItem(`division-${uid}`) } catch { /* Safari privado no debe verse como fallo del cobro. */ }
      if (!plan.montos) {
        setPedidoCobro({ ...pedidoCobro, montos: undefined, reparto: undefined, confirmaciones: undefined, cobroActivoId: null, cobros })
        setVista("cobrar")
        return
      }
      const previas = pedidoCobro.confirmaciones ?? []
      const confirmaciones = plan.montos.slice(0, plan.parte).map((monto, indice) => {
        const previa = previas[indice]
        return {
          monto,
          datePaid: previa?.datePaid ?? Date.now(),
          transactionId: previa?.transactionId ?? null,
          parte: indice,
          medio: previa?.medio ?? "codi" as const,
        }
      })
      setPedidoCobro({ ...pedidoCobro, montos: plan.montos, reparto: undefined, confirmaciones, cobroActivoId: null, cobros })
    } catch (fallo) {
      setError(mensajeDeServidor(fallo, "No se pudo reunir el saldo. Inténtalo otra vez."))
    } finally {
      setUnificando(false)
    }
  }

  const division = pedidoCobro?.montos ? {
    numero: pedidoCobro.numero,
    total: pedidoCobro.total,
    montos: pedidoCobro.montos,
    confirmadas: pedidoCobro.confirmaciones ?? [],
    items: pedidoCobro.items,
    reparto: pedidoCobro.reparto,
  } : null
  return (
    <div className={ticketMovil ? "n-app n-ticket-abierto" : "n-app"}>
      {vista === "dividir" && (
        <DividirMonto
          total={divisionLibre ? vistaLibre.centavos : ticket.total}
          productos={piezas(lineas)}
          lineas={divisionLibre ? undefined : lineas}
          detalle={divisionLibre ? etiquetaLibre(libreConcepto.trim() || null) : undefined}
          volver={() => {
            if (divisionLibre) setVista("libre")
            else volverAlCatalogo()
          }}
          empezar={divisionLibre ? empezarLibre : cobrar}
          alAjustes={alAjustes}
        />
      )}
      {vista === "partes" && division && pedidoCobro && (pedidoCobro.estado === "Pagado" ?
        <TicketConsolidado {...division} salir={salirDivision} /> :
        <PagoDividido key={`${pedidoId}-${division.montos.join("-")}`} generar={generarParte} vencer={vencerParte} {...division} detalle={detalleCuentaDividida(pedidoCobro)} cobros={pedidoCobro.cobros} volver={salirDivision} alAjustes={alAjustes} alUnSoloPago={() => void cobrarEnUnPago()} unificando={unificando} bancos={() => { setHojaBancos(true); void cargarBancos() }} avisar={motivo === null ? avisarParte : undefined} soltarAviso={soltarParte} cobrarEfectivo={cobrarParte} />)}
      {vista === "venta" ? (
        <div className="n-venta">
          <section className="n-catalogo">
            <header className="n-barra">
              <img className="n-logo" src={logo} alt="yakedo" width={117} height={32} />
              <div className="n-negocio">
                <strong>{nombre}</strong>
                <span>{fechaBarra(ahora)}</span>
              </div>
              {pendientes.length > 0 ? (
                <button className="n-pendientes" type="button" onClick={() => setPanel(true)}>
                  <Icono nombre="reloj" />
                  Pendientes
                  <em>{pendientes.length}</em>
                </button>
              ) : null}
              {buscando ? (
                <input
                  className="n-buscar"
                  autoFocus
                  placeholder="Buscar producto"
                  aria-label="Buscar producto"
                  value={consulta}
                  onChange={(evento) => setConsulta(evento.target.value)}
                  onBlur={() => {
                    if (consulta.trim() === "") setBuscando(false)
                  }}
                />
              ) : (
                <button className="n-icono" type="button" aria-label="Buscar" onClick={() => setBuscando(true)}>
                  <Icono nombre="buscar" />
                </button>
              )}
              <button className="n-boton-historial" type="button" onClick={() => { setDetalleId(null); setVista("historial"); setDia(fechaEnMexico(Date.now())); void recargarPedidos() }}>
                <Icono nombre="historial" />
                Historial
              </button>
              <button className="n-icono" type="button" aria-label="Ajustes" onClick={alAjustes}>
                <Icono nombre="ajustes" tamano={24} />
              </button>
            </header>
            <div className="n-accesos">
              <button className="n-acceso" type="button" onClick={() => setPanel(true)}>
                Pendientes
                <em>{pendientes.length}</em>
              </button>
              <button className="n-acceso" type="button" onClick={() => { setDetalleId(null); setVista("historial"); setDia(fechaEnMexico(Date.now())); void recargarPedidos() }}>
                Historial
              </button>
              <button className="n-acceso" type="button" onClick={abrirLibre}>
                Cobro libre
              </button>
            </div>
            {sinInternet ? (
              <div className="n-banner n-banner-aviso" role="status">
                <span>{TEXTO_NO_CONFIRMA}</span>
              </div>
            ) : null}
            {avisoSync ? <p className="n-libre-listo n-sync">{avisoSync}</p> : null}
            {sinInternet && colaLocal.some(faltaSincronizar) ? (
              <div className="n-locales">
                <p>{TEXTO_VENTAS_LOCALES}</p>
                {colaLocal.filter(faltaSincronizar).map((venta) => (
                  <button key={venta.idLocal} type="button" onClick={() => { setVentaLocal(venta); setVista("sin-red") }}>
                    {venta.numeroProvisional} · {pesos(venta.total)}
                  </button>
                ))}
              </div>
            ) : null}
            {avisoRevision ? (
              <button className="n-banner" type="button" onClick={alEstado}>
                <Icono nombre="reloj" tamano={20} />
                <span>{TEXTO_REVISION}</span>
                <strong>Ver estado</strong>
              </button>
            ) : null}
            {productos.length === 0 ? (
              <div className="n-vacio-catalogo">
                <span className="n-vacio-icono"><Icono nombre="tienda" tamano={36} /></span>
                <h2>{TEXTO_ARMA}</h2>
                <p>{TEXTO_ARMA_APOYO}</p>
                <button className="boton-principal" type="button" onClick={() => { setForma(formaVacia(null)); setVista("producto") }}>
                  {TEXTO_AGREGAR}
                </button>
              </div>
            ) : (
              <>
                <div className="n-chips">
                  {chips.map((chip) => (
                    <button key={chip.id} className={chip.id === chipActivo ? "n-chip n-chip-activa" : "n-chip"} type="button" onClick={() => setCategoriaVenta(chip.id)}>
                      <span>{imagenDeBurbuja(fotosCategoria[chip.id], fotosDeCategoria.get(chip.id)) ? <img src={imagenDeBurbuja(fotosCategoria[chip.id], fotosDeCategoria.get(chip.id)) ?? ""} alt="" /> : iniciales(chip.nombre)}</span>
                      {chip.nombre}
                    </button>
                  ))}
                  <button className="n-chip n-solo-tablet" type="button" onClick={() => setVista("editar")}>
                    <span><Icono nombre="lapiz" /></span>
                    Editar
                  </button>
                </div>
                {consulta.trim() && enVenta.length === 0 ? <p className="n-sin-busqueda">Ningún producto se llama así.</p> : null}
                <div className="n-grid">
                  {enVenta.map((producto) => {
                    const cantidad = lineas.find((linea) => linea.productoId === producto.id)?.cantidad ?? 0
                    const agotado = estaAgotado(producto.agotadoEl, ahora)
                    return (
                      <button
                        key={producto.id}
                        className={agotado ? "n-tarjeta n-tarjeta-agotada" : cantidad > 0 ? "n-tarjeta n-tarjeta-en" : "n-tarjeta"}
                        type="button"
                        disabled={agotado}
                        onClick={() => tocarProducto(producto)}
                      >
                        <Foto nombre={producto.nombre} url={fotos[producto.id] ?? null} />
                        {cantidad > 0 ? <em className="n-badge">{cantidad}</em> : null}
                        {agotado ? <em className="n-pastilla">{TEXTO_AGOTADO}</em> : null}
                        <strong>{producto.nombre}</strong>
                        <span>{pesos(producto.precioCentavos)}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            {!ticket.vacio ? (
              <div className="n-pie-venta">
                <button className="n-pie-resumen" type="button" onClick={() => setTicketMovil(true)}>
                  <span>{ticket.piezas} · Ver ticket</span>
                  <strong>{pesos(ticket.total)}</strong>
                </button>
                <button className="boton-principal" type="button" onClick={() => void cobrar()}>{ticket.cobrar}</button>
              </div>
            ) : null}
          </section>
          <Ticket
            lineas={lineas}
            ticket={ticket}
            fotos={fotos}
            avisoLibre={avisoLibre}
            alVaciar={() => { borradorId.current = null; setLineas([]); setAvisoLibre(null) }}
            alCantidad={(id, delta) => setLineas((actuales) => cambiarCantidad(actuales, id, delta))}
            alCobrar={() => void cobrar()}
            alCerrar={() => setTicketMovil(false)}
            alDividir={motivo === null && ticket.total >= 2 && !sinInternet ? () => { setDivisionLibre(false); setVista("dividir") } : undefined}
            alLibre={abrirLibre}
            extra={sinInternet ? <QrEnTicket qr={qrEnPantalla} /> : null}
          />
          {panel ? (
            <div className="n-velo n-pendientes-velo">
              <aside className="n-panel n-pendientes-panel" aria-label="Pendientes">
                <EncabezadoMovil
                  clase="n-encabezado n-pendientes-movil"
                  titulo={`Pendientes (${pendientes.length})`}
                  etiqueta="Catálogo"
                  cerrar
                  alRegresar={() => setPanel(false)}
                />
                <header className="n-pendientes-tablet">
                  <div>
                    <h2>Pendientes ({pendientes.length})</h2>
                    <p>{TEXTO_PENDIENTES_APOYO}</p>
                  </div>
                  <button className="encabezado-movil-cerrar" type="button" aria-label="Cerrar" onClick={() => setPanel(false)}><Icono nombre="cerrar" tamano={22} /></button>
                </header>
                <p className="n-pendientes-apoyo">{TEXTO_PENDIENTES_APOYO}</p>
                {pendientes.length === 0 ? <p className="n-pendientes-vacio">Todavía no hay pedidos pendientes.</p> : null}
                {pendientes.map((pedido) => {
                  const bloqueo = textoBloqueoCancelar(pedido, Date.now())
                  const lineasPedido = pedido.tipo === "libre"
                    ? [etiquetaLibre(pedido.concepto)]
                    : pedido.items.map((item) => `${item.cantidad}× ${item.nombre}`)
                  const nombres = pedido.tipo === "libre"
                    ? etiquetaLibre(pedido.concepto)
                    : pedido.items.map((item) => item.nombre).join(", ")
                  const cantidad = pedido.tipo === "libre"
                    ? 1
                    : pedido.items.reduce((suma, item) => suma + item.cantidad, 0)
                  return (
                    <TarjetaPendiente
                      key={pedido.id}
                      hora={horaMexico(pedido.creadoEn)}
                      numero={`Ticket ${formatoNumero(pedido.numero)}`}
                      lineas={lineasPedido}
                      resumen={pedido.tipo === "libre" ? nombres : `${textoPiezas(cantidad)}${nombres ? ` · ${nombres}` : ""}`}
                      total={pesos(pedido.total)}
                      estado={textoEstado(pedido, Date.now())}
                      puedeCancelar={puedeCancelar(pedido, Date.now())}
                      bloqueo={bloqueo}
                      alCancelar={() => setDialogoCancelar(pedido)}
                      alCobrar={() => abrirCobro(pedido)}
                    />
                  )
                })}
              </aside>
            </div>
          ) : null}
        </div>
      ) : null}

      {vista === "editar" ? (
        <main className="n-editar">
          <EncabezadoMovil
            titulo="Tu catálogo"
            subtitulo={`${productos.length} productos · ${categorias.length} categorías`}
            etiqueta="Catálogo"
            alRegresar={() => setVista("venta")}
          />
          <div className="n-chips">
            {chipsEditor.map((chip) => (
              <button
                key={chip.id}
                className={chip.id === categoriaEdicion ? "n-chip n-chip-activa" : "n-chip"}
                type="button"
                onClick={() => {
                  if (chip.id === "nueva") abrirCategoria("nueva", null, "")
                  else setCategoriaEdicion(chip.id)
                }}
              >
                <span>{chip.id === "nueva" ? <Icono nombre="mas" /> : imagenDeBurbuja(fotosCategoria[chip.id], null) ? <img src={fotosCategoria[chip.id]} alt="" /> : iniciales(chip.nombre)}</span>
                {chip.nombre}
              </button>
            ))}
          </div>
          <div className="n-barra-cat">
            <strong>
              {categoriaEdicion === "todas"
                ? `Todas · ${productos.length} productos`
                : categoriaEditor
                  ? `${categoriaEditor.nombre} · ${cantidadEditor} productos`
                  : `Sin categoría · ${cantidadEditor} productos`}
            </strong>
            {categoriaEditor ? (
              <div>
                <button className="boton-secundario" type="button" onClick={() => abrirCategoria("renombrar", categoriaEditor.id, categoriaEditor.nombre)}>Renombrar</button>
                <button
                  className="boton-secundario"
                  type="button"
                  onClick={() => {
                    if (!exigirLinea()) return
                    if (cantidadEditor === 0) {
                      void borrarCategoria(db, uid, categoriaEditor.id).then(() => recargarCatalogo())
                      setCategoriaEdicion("todas")
                      return
                    }
                    setDialogoBorrar({ id: categoriaEditor.id, nombre: categoriaEditor.nombre, productos: cantidadEditor })
                  }}
                >
                  Borrar
                </button>
              </div>
            ) : null}
          </div>
          <ul className="n-lista">
            {productosEditor.map((producto) => (
              <li key={producto.id}>
                <button
                  type="button"
                  onClick={() => {
                    setForma({
                      id: producto.id,
                      nombre: producto.nombre,
                      precioTexto: (producto.precioCentavos / 100).toFixed(2),
                      categoriaId: producto.categoriaId,
                      agotado: estaAgotado(producto.agotadoEl, Date.now()),
                      tieneFoto: producto.tieneFoto,
                      archivo: null,
                      vistaLocal: fotos[producto.id] ?? null,
                      intento: false,
                      guardando: false,
                      teclado: false,
                    })
                    setVista("producto")
                  }}
                >
                  <Foto nombre={producto.nombre} url={fotos[producto.id] ?? null} chica />
                  <span>{producto.nombre}</span>
                  <strong>{pesos(producto.precioCentavos)}</strong>
                  {estaAgotado(producto.agotadoEl, ahora) ? <em>{TEXTO_AGOTADO}</em> : null}
                </button>
              </li>
            ))}
          </ul>
          <footer className="n-pie">
            <button className="boton-secundario" type="button" onClick={() => abrirCategoria("nueva", null, "")}>Nueva categoría</button>
            <button className="boton-principal" type="button" onClick={() => { setForma(formaVacia(categoriaEditor?.id ?? null)); setVista("producto") }}>{TEXTO_AGREGAR}</button>
          </footer>
        </main>
      ) : null}

      {vista === "producto" && forma && formaVista ? (
        <main className="n-producto">
          <EncabezadoMovil
            titulo={forma.id ? "Editar producto" : "Producto nuevo"}
            subtitulo={forma.id ? TEXTO_TICKETS_VIEJOS : null}
            etiqueta="Tu catálogo"
            alRegresar={() => setVista("editar")}
          />
          <div className="n-forma">
            <label>
              Nombre
              <input value={forma.nombre} maxLength={40} onChange={(evento) => setForma({ ...forma, nombre: limitarNombre(evento.target.value) })} />
              <small className={formaVista.errorNombre ? "n-error" : ""}>{formaVista.ayudaNombre}</small>
            </label>
            <div className="n-precio">
              <span>Precio</span>
              <button type="button" onClick={() => setForma({ ...forma, teclado: true })}>
                ${forma.precioTexto || "0.00"}
              </button>
              {formaVista.ayudaPrecio ? <small className={formaVista.errorPrecio ? "n-error" : ""}>{formaVista.ayudaPrecio}</small> : null}
              {forma.teclado ? (
                <Teclado
                  punto
                  alTecla={(tecla) => setForma({ ...forma, precioTexto: escribirPrecio(forma.precioTexto, tecla), teclado: true })}
                />
              ) : null}
            </div>
            <div>
              <span>Categoría</span>
              <div className="n-chips">
                {categorias.map((categoria) => (
                  <button key={categoria.id} className={forma.categoriaId === categoria.id ? "n-chip n-chip-activa" : "n-chip"} type="button" onClick={() => setForma({ ...forma, categoriaId: categoria.id })}>
                    <span>{fotosCategoria[categoria.id] ? <img src={fotosCategoria[categoria.id]} alt="" /> : iniciales(categoria.nombre)}</span>
                    {categoria.nombre}
                  </button>
                ))}
                <button className={forma.categoriaId === null ? "n-chip n-chip-activa" : "n-chip"} type="button" onClick={() => setForma({ ...forma, categoriaId: null })}>
                  <span>SC</span>
                  Sin categoría
                </button>
              </div>
            </div>
            {forma.id ? (
              <label className="n-agotado">
                <span>
                  <strong>{TEXTO_AGOTADO}</strong>
                  <small>{TEXTO_AGOTADO_AYUDA}</small>
                </span>
                <input type="checkbox" checked={forma.agotado} onChange={(evento) => setForma({ ...forma, agotado: evento.target.checked })} />
              </label>
            ) : null}
            {forma.id ? (
              <button className="boton-secundario" type="button" onClick={() => setDialogoQuitar({ id: forma.id!, nombre: forma.nombre })}>{TEXTO_QUITAR}</button>
            ) : null}
          </div>
          <aside className="n-foto">
            <div>
              {forma.vistaLocal ? <img src={forma.vistaLocal} alt="" /> : <Icono nombre="tienda" tamano={40} />}
              <strong>{TEXTO_FOTO}</strong>
              <p>{TEXTO_FOTO_AYUDA}</p>
            </div>
            <p>{TEXTO_FOTO_TITULO}. {TEXTO_FOTO_TOMA}</p>
            <button className="boton-secundario" type="button" onClick={() => camara.current?.click()}>{TEXTO_TOMAR}</button>
            <button className="boton-secundario" type="button" onClick={() => galeria.current?.click()}>{TEXTO_GALERIA}</button>
            <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={(evento) => elegirFoto(evento.target.files?.[0] ?? null)} />
            <input ref={galeria} type="file" accept="image/*" hidden onChange={(evento) => elegirFoto(evento.target.files?.[0] ?? null)} />
          </aside>
          <footer className="n-pie">
            <button className="boton-secundario" type="button" onClick={() => setVista("editar")}>Cancelar</button>
            <button className="boton-principal" type="button" disabled={!formaVista.puedeGuardar} onClick={() => void guardarForma()}>{formaVista.etiquetaGuardar}</button>
          </footer>
        </main>
      ) : null}

      {vista === "libre" ? (
        <PantallaCobroLibre
          vista={vistaLibre}
          concepto={libreConcepto}
          alConcepto={(valor) => setLibreConcepto(limitarNombre(valor))}
          alTecla={(tecla) => setLibreTexto((actual) => escribirPrecio(actual, tecla))}
          alCerrar={() => setVista("venta")}
          alCobrar={() => void confirmarLibre()}
          alDividir={() => { setDivisionLibre(true); setVista("dividir") }}
          dividirDeshabilitado={!vistaLibre.puedeDividir || sinInternet}
        />
      ) : null}

      {vista === "cobrar" && cobrarVista && pedidoCobro ? (
        <main className="n-cobrar">
          <EncabezadoMovil
            titulo={cobrarVista.titulo}
            subtitulo={cobrarVista.subtitulo}
            etiqueta="Regresar al ticket"
            alRegresar={regresarAlTicket}
            accion={
              <button className="n-icono n-ajustes-cobro" type="button" aria-label="Ajustes" onClick={alAjustes}>
                <Icono nombre="ajustes" tamano={24} />
              </button>
            }
          />
          {cobrarVista.despues ? <p className="n-cobrar-despues">{cobrarVista.despues}</p> : null}
          <p className="n-total-cobrar"><span>{cobrarVista.totalEtiqueta}</span><strong>{cobrarVista.total}</strong></p>
          <div className="n-metodos">
            <button className={creandoQr ? "n-metodo n-metodo-espera" : "n-metodo"} type="button" disabled={creandoQr} onClick={() => { setRecibido(0); setTeclas(""); setVista("efectivo") }}>
              <span className="n-metodo-icono"><Icono nombre="billete" tamano={40} /></span>
              <strong>{cobrarVista.efectivo}</strong>
              <span>{cobrarVista.efectivoAyuda}</span>
            </button>
            <button className={creandoQr ? "n-metodo n-metodo-codi n-metodo-codi-carga" : cobrarVista.codiHabilitado ? "n-metodo n-metodo-codi" : "n-metodo n-metodo-apagado"} type="button" disabled={!cobrarVista.codiHabilitado || creandoQr} onClick={() => void elegirCodi()}>
              <span className="n-metodo-tope">
                <span className="n-metodo-icono">
                  {creandoQr ? <GiroQr tamano={48} tono="blanco" /> : <Icono nombre="qr" tamano={40} />}
                </span>
                {cobrarVista.codiPastilla ? <em>{cobrarVista.codiPastilla}</em> : null}
              </span>
              <strong>{cobrarVista.codi}</strong>
              <span>{creandoQr ? "Generando QR…" : cobrarVista.codiAyuda}</span>
            </button>
          </div>
          {cobrarVista.codiHabilitado ? (
            <button className="n-aviso-enlace" type="button" disabled={creandoQr} onClick={abrirAviso}>{TEXTO_MANDAR_AVISO}</button>
          ) : null}
          {cobrarVista.aviso ? (
            <div className="n-aviso-cuenta">
              <Icono nombre="reloj" tamano={22} />
              <p>{cobrarVista.aviso}</p>
              <em>Hasta 5 días hábiles</em>
              <button type="button" onClick={alEstado}>Ver estado</button>
            </div>
          ) : null}
        </main>
      ) : null}

      {vista === "efectivo" && pedidoCobro && cambio ? (
        <main className="n-efectivo">
          <section>
            <EncabezadoMovil
              titulo="Cobro en efectivo"
              subtitulo={`Ticket ${pedidoCobro.numeroProvisional ?? formatoNumero(pedidoCobro.numero)} · Total ${pesosFijos(pedidoCobro.total)}`}
              alRegresar={() => setVista(ventaLocal ? "sin-red" : "cobrar")}
            />
            <h2>¿Cuánto te dio el cliente?</h2>
            <p className="n-monto">{pesos(recibido)} <small>MXN</small></p>
            <div className="n-atajos">
              {ATAJOS_EFECTIVO.map((atajo) => (
                <button key={atajo.id} type="button" onClick={() => {
                  const monto = recibidoDeAtajo(atajo.id, pedidoCobro.total) ?? 0
                  setRecibido(monto)
                  setTeclas(String(Math.trunc(monto / 100)))
                }}>{atajo.etiqueta}</button>
              ))}
            </div>
            <Teclado punto={false} alTecla={(tecla) => {
              const siguiente = escribirEfectivo(teclas, tecla)
              setTeclas(siguiente)
              setRecibido(Number(siguiente || "0") * 100)
            }} />
          </section>
          <aside>
            <p><span>Total</span><strong>{pesosFijos(cambio.total)}</strong></p>
            <p><span>Recibido</span><strong>{pesosFijos(cambio.recibido)}</strong></p>
            <div className="n-cambio">
              <span>Cambio a entregar</span>
              <strong>{pesosFijos(Math.max(0, cambio.cambio))}</strong>
            </div>
            <small>{TEXTO_CONFIRMAR_HISTORIAL}</small>
            <button className="boton-principal" type="button" disabled={!cambio.alcanza} onClick={() => void confirmarEfectivo()}>
              {etiquetaConfirmarEfectivo(pedidoCobro.total)}
            </button>
          </aside>
        </main>
      ) : null}

      {vista === "sin-red" && (ventaLocal || pedidoCobro) ? (
        <PantallaSinRed
          numero={ventaLocal?.numeroProvisional ?? (pedidoCobro ? formatoNumero(pedidoCobro.numero) : "")}
          totalCentavos={ventaLocal?.total ?? pedidoCobro?.total ?? 0}
          detalle={
            (ventaLocal ?? pedidoCobro)?.tipo === "libre"
              ? etiquetaLibre((ventaLocal ?? pedidoCobro)?.concepto)
              : null
          }
          qr={qrEnPantalla}
          nombre={nombre}
          puedeQuitar={Boolean(ventaLocal && !ventaLocal.pedidoId && !ventaLocal.efectivo)}
          alRegresar={() => volverAlCatalogo()}
          alEfectivo={() => {
            if (ventaLocal) setPedidoCobro(pedidoDeLocal(ventaLocal))
            setRecibido(0)
            setTeclas("")
            setVista("efectivo")
          }}
          alQuitar={() => {
            if (!ventaLocal) return
            const siguiente = leerVentasLocales(uid).filter((item) => item.idLocal !== ventaLocal.idLocal)
            guardarVentasLocales(uid, siguiente)
            setColaLocal(siguiente)
            setVentaLocal(null)
            volverAlCatalogo()
          }}
        />
      ) : null}

      {vista === "qr" && cobroUi && pedidoCobro ? (
        <PantallaQr
          numero={pedidoCobro.numero}
          piezas={piezas(pedidoCobro.items)}
          totalCentavos={pedidoCobro.total}
          creadoEn={cobroUi.creadoEn}
          venceEn={cobroUi.venceEn}
          restanteMs={cobroUi.cobroId ? restante : 360_000}
          mismo={cobroUi.mismo}
          otro={cobroUi.otro}
          destacados={listaBancos.destacados}
          detalle={pedidoCobro.tipo === "libre" ? etiquetaLibre(pedidoCobro.concepto) : null}
          qrString={cobroUi.medio === "aviso" ? "" : cobroUi.qrString}
          aviso={pedidoCobro.montos ? null : {
            digitos: digitosAviso,
            enviando: enviandoAviso,
            cambiando: cambiandoNumero,
            error: errorAviso,
            codigo: cobroUi.medio === "aviso" ? cobroUi.codigo : null,
            bloqueado: creandoQr,
            abierto: formularioAviso || cobroUi.medio === "aviso",
          }}
          alEnviarAviso={() => void enviarAviso(digitosAviso)}
          alReenviarAviso={() => void enviarAviso(null)}
          alAbrirAviso={abrirAviso}
          alCambiarMetodo={() => void cambiarMetodoPago()}
          alCambiarNumero={() => { setCambiandoNumero(true); setFormularioAviso(true); setDigitosAviso(""); setErrorAviso(null) }}
          alVolverAviso={() => { setCambiandoNumero(false); setDigitosAviso(""); setErrorAviso(null) }}
          alDigitos={setDigitosAviso}
          alRegresar={() => { setVerTicket(false); volverAlCatalogo(); void recargarPedidos() }}
          alVerTicket={() => setVerTicket(true)}
          alBancos={() => { setHojaBancos(true); void cargarBancos() }}
          alAyuda={() => setAyudaBanco(true)}
        />
      ) : null}

      {vista === "vencido" && pedidoCobro ? (
        <PantallaVencido
          numero={pedidoCobro.numero}
          totalCentavos={pedidoCobro.total}
          alCarrito={() => {
            if (cobroMeta.current.tipo !== "libre") setLineas([])
            setCobroUi(null)
            volverAlCatalogo()
          }}
          alOtra={() => void elegirCodi()}
          alEfectivo={irAEfectivo}
        />
      ) : null}

      {vista === "yaquedo" && pedidoCobro ? (
        <main className="n-yaquedo">
          <img className="n-yaquedo-marca" src={marca} alt="" width={128} height={128} />
          <h1>{cierreLocal ? TEXTO_EFECTIVO_ANOTADO : TEXTO_YA_QUEDO}</h1>
          <p className="n-monto-grande">{pesosFijos(pedidoCobro.total)}</p>
          <p className="n-yaquedo-detalle">
            {cierreLocal ? TEXTO_EFECTIVO_ANOTADO_APOYO : detalleCobroListo(pedidoCobro)}
          </p>
          <button className="boton-principal" type="button" onClick={() => volverAlCatalogo()}>
            <Icono nombre="mas" tamano={26} />
            {TEXTO_NUEVA_VENTA}
          </button>
          <small>{regresoEn(segundos)}</small>
        </main>
      ) : null}

      {vista === "historial" ? (
        <main className="n-historial">
          <section>
            <EncabezadoMovil titulo="Historial" subtitulo={nombre} etiqueta="Catálogo" cerrar alRegresar={() => setVista("venta")} />
            <div className="n-fechas">
              {[0, 1, 2, 3].map((diasAtras) => {
                const instante = ahora - diasAtras * 86_400_000
                const fecha = fechaEnMexico(instante)
                return (
                  <button key={fecha} type="button" aria-pressed={dia === fecha} onClick={() => setDia(fecha)}>
                    {diasAtras === 0 ? "Hoy" : diasAtras === 1 ? "Ayer" : diaChip(instante)}
                  </button>
                )
              })}
              {/* UI PROVISIONAL: falta en Figma el calendario; se usa el del navegador. */}
              <label>
                Elegir fecha
                <input type="date" value={dia} onChange={(evento) => { if (evento.target.value) setDia(evento.target.value) }} />
              </label>
            </div>
            <div className="n-metricas">
              <article><span>Vendido hoy</span><strong>{pesos(totales.vendido)}</strong><small>{totales.tickets} {totales.tickets === 1 ? "ticket" : "tickets"}</small></article>
              <article>
                <span>CoDi</span>
                <strong>{pesos(totales.codi)}</strong>
                <small>{notaPorDevolver(totales.porDevolver) ?? `${totales.pagosCodi} pagos`}</small>
              </article>
              <article><span>Efectivo cobrado hoy</span><strong>{pesos(totales.efectivo)}</strong><small>{totales.pagosEfectivo} {totales.pagosEfectivo === 1 ? "pago" : "pagos"}</small></article>
              <article><span>Pendiente</span><strong>{pesos(totales.pendiente)}</strong><small>{pendientes.length} {pendientes.length === 1 ? "pedido" : "pedidos"} · no suma</small></article>
            </div>
            <h2>{encabezadoDia(dia, Date.now())}</h2>
            <ul className="n-tickets">
              {listaDia.map((pedido) => (
                <li key={pedido.id}>
                  <button type="button" aria-pressed={detalle?.id === pedido.id} onClick={() => setDetalleId(pedido.id)}>
                    <span>{horaMexico(pedido.pagadoEn ?? pedido.creadoEn)}</span>
                    <span>
                      <strong>Ticket {formatoNumero(pedido.numero)}</strong>
                      <small>{resumenItems(pedido, Date.now())}</small>
                      {pedido.numeroProvisional ? <small>{TEXTO_PROVISIONAL} {pedido.numeroProvisional}</small> : null}
                      {notaPagoOtroDia(pedido) ? <small>{notaPagoOtroDia(pedido)}</small> : null}
                    </span>
                    <em>{pedido.metodo === "codi" ? "CoDi" : pedido.metodo === "efectivo" ? "Efectivo" : ""}</em>
                    <strong>{pesos(pedido.total)}</strong>
                    <em data-estado={filaConPagoNoEsperado(pedido) ? "Aviso" : pedido.estado}>{filaConPagoNoEsperado(pedido) ? "pago no esperado" : textoEstado(pedido, Date.now())}</em>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {detalle ? (
            <Detalle
              pedido={detalle}
              ahora={Date.now()}
              subtitulo={nombre}
              alCerrar={() => setDetalleId(null)}
              alCatalogo={() => { setDetalleId(null); setVista("venta") }}
              alCobrar={() => abrirCobro(detalle)}
              alCancelar={() => setDialogoCancelar(detalle)}
            />
          ) : null}
        </main>
      ) : null}

      {internet ? (
        <div className="n-velo">
          <div className="n-dialogo" role="dialog" aria-labelledby="titulo-internet">
            <h2 id="titulo-internet">{TEXTO_INTERNET}</h2>
            <p>{TEXTO_INTERNET_APOYO}</p>
            <button className="boton-secundario" type="button" onClick={() => setInternet(false)}>{TEXTO_ENTENDIDO}</button>
          </div>
        </div>
      ) : null}
      {/* UI PROVISIONAL: falta en Figma el aviso de pedido ya pagado. */}
      {yaPagado ? (
        <div className="n-velo">
          <div className="n-dialogo" role="dialog">
            <h2>{TEXTO_YA_PAGADO}</h2>
            <button className="boton-secundario" type="button" onClick={() => { setYaPagado(false); setVista("venta") }}>{TEXTO_ENTENDIDO}</button>
          </div>
        </div>
      ) : null}
      {dialogoCategoria ? (
        <DialogoCategoria
          modo={dialogoCategoria.modo}
          nombre={dialogoCategoria.nombre}
          intento={dialogoCategoria.intento}
          vistaLocal={dialogoCategoria.vistaLocal}
          guardando={dialogoCategoria.guardando}
          alNombre={(valor) => setDialogoCategoria({ ...dialogoCategoria, nombre: limitarNombre(valor) })}
          alCerrar={() => {
            if (!dialogoCategoria.guardando) setDialogoCategoria(null)
          }}
          alGuardar={() => void guardarCategoria()}
          alTomar={() => camaraCategoria.current?.click()}
          alGaleria={() => galeriaCategoria.current?.click()}
          alArchivo={(archivo) => void elegirImagenCategoria(archivo)}
          camara={camaraCategoria}
          galeria={galeriaCategoria}
        />
      ) : null}
      {dialogoBorrar ? (
        <DialogoSimple
          titulo={textoBorrarCategoria(dialogoBorrar.nombre, dialogoBorrar.productos).titulo}
          apoyo={textoBorrarCategoria(dialogoBorrar.nombre, dialogoBorrar.productos).apoyo}
          confirmar={TEXTO_SI_BORRAR}
          alCerrar={() => setDialogoBorrar(null)}
          alConfirmar={() => {
            if (!exigirLinea()) return
            void borrarCategoria(db, uid, dialogoBorrar.id).then(() => recargarCatalogo())
            setCategoriaEdicion("todas")
            setDialogoBorrar(null)
          }}
        />
      ) : null}
      {dialogoQuitar ? (
        <DialogoSimple
          titulo={textoQuitarProducto(dialogoQuitar.nombre).titulo}
          apoyo={textoQuitarProducto(dialogoQuitar.nombre).apoyo}
          confirmar={TEXTO_SI_QUITAR}
          alCerrar={() => setDialogoQuitar(null)}
          alConfirmar={() => {
            if (!exigirLinea()) return
            void quitarProducto(db, uid, dialogoQuitar.id).then(() => recargarCatalogo())
            setDialogoQuitar(null)
            setVista("editar")
          }}
        />
      ) : null}
      {dialogoCancelar ? (
        <DialogoSimple
          titulo={textoCancelar(dialogoCancelar.numero)}
          apoyo={TEXTO_CANCELAR_APOYO}
          confirmar={TEXTO_SI_CANCELAR}
          alCerrar={() => setDialogoCancelar(null)}
          alConfirmar={() => void confirmarCancelar()}
        />
      ) : null}
      {retomar ? (
        <div className="n-velo">
          <div className="n-dialogo" role="dialog">
            <h2>Hay un cobro activo</h2>
            <p>{retomar.cobros.find((cobro) => cobro.id === retomar.cobroActivoId)?.medio === "aviso" ? TEXTO_RETOMAR_AVISO : "Muestra el mismo QR. Si haces otro, serían dos cobros."}</p>
            <p>Vence en {textoEstado(retomar, Date.now()).replace("Cobrando ", "")} · a las {horaMexico(retomar.cobros.find((cobro) => cobro.id === retomar.cobroActivoId)?.venceEn ?? Date.now())}</p>
            <button className="boton-secundario" type="button" onClick={() => { setPedidoCobro(retomar); setRetomar(null); setPanel(false); setVista("cobrar") }}>{TEXTO_OTRO_METODO}</button>
            <button className="boton-principal" type="button" onClick={() => mostrarMismo(retomar)}>{retomar.cobros.find((cobro) => cobro.id === retomar.cobroActivoId)?.medio === "aviso" ? TEXTO_MISMO_AVISO : TEXTO_MISMO_QR}</button>
          </div>
        </div>
      ) : null}
      {hojaBancos ? (
        <HojaBancos
          lista={listaBancos}
          alCerrar={() => setHojaBancos(false)}
          alEfectivo={vista === "partes" ? undefined : irAEfectivo}
        />
      ) : null}
      {ayudaBanco && cobroUi ? (
        <DialogoAyuda
          restanteMs={Math.max(0, quedaQr())}
          venceEn={cobroUi.venceEn}
          alEfectivo={irAEfectivo}
          alVolver={() => setAyudaBanco(false)}
        />
      ) : null}
      {avisoEfectivo && cobroUi ? (
        <DialogoEfectivoActivo
          restanteMs={Math.max(0, quedaQr())}
          venceEn={cobroUi.venceEn}
          queEs={queEs}
          aviso={cobroUi.medio === "aviso"}
          alQueEs={() => setQueEs(true)}
          alSeguir={() => { setAvisoEfectivo(false); setQueEs(false) }}
          alConfirmar={() => {
            setAvisoEfectivo(false)
            setQueEs(false)
            setRecibido(0)
            setTeclas("")
            setVista("efectivo")
          }}
        />
      ) : null}
      {verTicket && pedidoCobro ? <HojaTicket pedido={pedidoCobro} alCerrar={() => setVerTicket(false)} /> : null}
      {falloQr ? (
        <DialogoFalloQr alReintentar={() => void elegirCodi()} alEfectivo={irAEfectivo} />
      ) : null}
      {avisoPago?.clase === "no_esperado" ? (
        <DialogoNoEsperado
          numero={avisoPago.numero}
          monto={avisoPago.monto}
          alVer={() => {
            vistos.current.add(avisoPago.id)
            setDetalleId(avisoPago.pedidoId)
            setVista("historial")
            setAvisoPago(null)
          }}
          alCerrar={() => {
            vistos.current.add(avisoPago.id)
            setAvisoPago(null)
          }}
        />
      ) : null}
      {avisoPago?.clase === "duplicado" ? (
        <DialogoDuplicado alCerrar={() => {
          vistos.current.add(avisoPago.id)
          setAvisoPago(null)
        }} />
      ) : null}
      {hojaPagos ? (
        <HojaLigarPagos
          pagos={pagosQr}
          consultaOk={consultaOk}
          pendientes={pedidos
            .filter((pedido) => pedido.estado === "Pendiente" && !pedido.montos)
            .map((pedido) => ({ id: pedido.id, numero: pedido.numero, total: pedido.total }))}
          ocupado={ligando}
          alCerrar={() => setHojaPagos(false)}
          alLigar={(pagoId, pedidoId) => void ligarSeleccionado(pagoId, pedidoId)}
        />
      ) : null}
      {error ? <AvisoError texto={error} alCerrar={() => setError(null)} /> : null}
    </div>
  )

  function elegirFoto(archivo: File | null) {
    if (!archivo || !forma) return
    setForma({ ...forma, archivo, vistaLocal: URL.createObjectURL(archivo), tieneFoto: true })
  }
}

function Foto({ nombre, url, chica = false }: { nombre: string; url: string | null; chica?: boolean }) {
  if (url) return <img className={chica ? "n-foto-chica" : "n-foto-tarjeta"} src={url} alt="" />
  return <span className={chica ? "n-iniciales n-iniciales-chica" : "n-iniciales"}>{iniciales(nombre)}</span>
}

function Ticket({
  lineas,
  ticket,
  fotos,
  avisoLibre,
  alVaciar,
  alCantidad,
  alCobrar,
  alCerrar,
  alLibre, alDividir,
  extra,
}: {
  lineas: LineaTicket[]
  ticket: ReturnType<typeof vistaTicket>
  fotos: Record<string, string>
  avisoLibre: string | null
  alVaciar: () => void
  alCantidad: (id: string | null, delta: number) => void
  alCobrar: () => void
  alCerrar: () => void
  alDividir?: () => void
  alLibre: () => void
  extra?: ReactNode
}) {
  return (
    <aside className="n-ticket">
      <EncabezadoMovil
        clase=""
        titulo={ticket.titulo}
        subtitulo={ticket.piezas}
        alRegresar={alCerrar}
        accion={!ticket.vacio ? <button className="n-vaciar" type="button" onClick={alVaciar}>Vaciar</button> : null}
      />
      {ticket.vacio ? (
        <div className="n-ticket-vacio">
          <span><Icono nombre="ticket" tamano={32} /></span>
          <strong>{ticket.mensaje}</strong>
          <p>{ticket.apoyo}</p>
        </div>
      ) : (
        <ul>
          {lineas.map((linea) => (
            <li key={linea.productoId}>
              <Foto nombre={linea.nombre} url={linea.productoId ? fotos[linea.productoId] ?? null : null} chica />
              <div>
                <p><span>{linea.nombre}</span><strong>{pesos(linea.precioCentavos * linea.cantidad)}</strong></p>
                <p>
                  <small>{pesos(linea.precioCentavos)} c/u</small>
                  <span className="n-paso">
                    <button type="button" aria-label="Quitar uno" onClick={() => alCantidad(linea.productoId, -1)}><Icono nombre="menos" /></button>
                    {linea.cantidad}
                    <button type="button" aria-label="Sumar uno" onClick={() => alCantidad(linea.productoId, 1)}><Icono nombre="mas" /></button>
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="n-ticket-pie">
        <div className="div-acciones">
          <button disabled={!alDividir} onClick={alDividir}><img src={dividir} width="20" alt=""/> Dividir cuenta</button>
          <button onClick={alLibre}><Icono nombre="billete"/> Cobro libre</button>
        </div>
        {extra}
        <footer>
          <span>Total</span>
          <strong>{pesos(ticket.total)}</strong>
          <button className="boton-principal" type="button" disabled={!ticket.cobrar} onClick={alCobrar}>{ticket.cobrar ?? "Cobrar"}</button>
        </footer>
        {avisoLibre ? (
          <p className="n-libre-listo">
            <span aria-hidden="true">✓</span>
            {avisoLibre}
          </p>
        ) : null}
      </div>
    </aside>
  )
}

function DialogoCategoria({
  modo,
  nombre,
  intento,
  vistaLocal,
  guardando,
  alNombre,
  alCerrar,
  alGuardar,
  alTomar,
  alGaleria,
  alArchivo,
  camara,
  galeria,
}: {
  modo: "nueva" | "renombrar"
  nombre: string
  intento: boolean
  vistaLocal: string | null
  guardando: boolean
  alNombre: (valor: string) => void
  alCerrar: () => void
  alGuardar: () => void
  alTomar: () => void
  alGaleria: () => void
  alArchivo: (archivo: File | null) => void
  camara: RefObject<HTMLInputElement | null>
  galeria: RefObject<HTMLInputElement | null>
}) {
  const vacio = intento && nombre.trim().length === 0
  return (
    <div className="n-velo">
      <div className="n-dialogo" role="dialog" aria-labelledby="titulo-categoria">
        <h2 id="titulo-categoria">{modo === "nueva" ? "Nueva categoría" : "Renombrar categoría"}</h2>
        <p>{modo === "nueva" ? TEXTO_CATEGORIA_APOYO : TEXTO_RENOMBRAR_APOYO}</p>
        <label>
          Nombre
          <input value={nombre} maxLength={40} onChange={(evento) => alNombre(evento.target.value)} />
          <small className={vacio ? "n-error" : ""}>{vacio ? "Escribe un nombre." : TEXTO_EJEMPLO_CATEGORIA}</small>
        </label>
        <div className="n-chip">
          <span>{vistaLocal ? <img src={vistaLocal} alt="" /> : iniciales(nombre || "Nueva")}</span>
          {TEXTO_FOTO}
        </div>
        <p>{TEXTO_FOTO_AYUDA} {TEXTO_FOTO_TOMA}</p>
        <button className="boton-secundario" type="button" onClick={alTomar} disabled={guardando}>{TEXTO_TOMAR}</button>
        <button className="boton-secundario" type="button" onClick={alGaleria} disabled={guardando}>{TEXTO_GALERIA}</button>
        <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={(evento) => alArchivo(evento.target.files?.[0] ?? null)} />
        <input ref={galeria} type="file" accept="image/*" hidden onChange={(evento) => alArchivo(evento.target.files?.[0] ?? null)} />
        <div className="n-dialogo-acciones">
          <button className="boton-secundario" type="button" onClick={alCerrar} disabled={guardando}>Cancelar</button>
          <button className="boton-principal" type="button" onClick={alGuardar} disabled={guardando}>{modo === "nueva" ? TEXTO_CREAR_CATEGORIA : TEXTO_GUARDAR_NOMBRE}</button>
        </div>
      </div>
    </div>
  )
}

function DialogoSimple({
  titulo,
  apoyo,
  confirmar,
  alCerrar,
  alConfirmar,
}: {
  titulo: string
  apoyo: string
  confirmar: string
  alCerrar: () => void
  alConfirmar: () => void
}) {
  return (
    <div className="n-velo">
      <div className="n-dialogo" role="dialog">
        <h2>{titulo}</h2>
        <p>{apoyo}</p>
        <button className="boton-principal" type="button" onClick={alConfirmar}>{confirmar}</button>
        <button className="boton-secundario" type="button" onClick={alCerrar}>{TEXTO_VOLVER}</button>
      </div>
    </div>
  )
}

function detalleIntentoMovil(cobro: PedidoLeido["cobros"][number], ahora: number): string {
  const pago = cobro.pagos.find((item) => item.tipo === "normal")
  if (pago || cobro.estado === "pagado") return `Pagado a las ${horaMexico(pago?.datePaid ?? cobro.venceEn)}`
  if (cobro.venceEn <= ahora || cobro.estado === "vencido") return `Venció a las ${horaMexico(cobro.venceEn)}`
  return `Vence a las ${horaMexico(cobro.venceEn)}`
}

function pastillaMovil(cobro: PedidoLeido["cobros"][number], ahora: number): string {
  const normal = cobro.pagos.find((item) => item.tipo === "normal")
  if (normal || cobro.estado === "pagado") return "Pagado"
  if (cobro.venceEn <= ahora || cobro.estado === "vencido") return "Vencido"
  return `Cobrando ${reloj(cobro.venceEn - ahora)}`
}

function visibleIntento(cobro: PedidoLeido["cobros"][number], ahora: number): string {
  if (pastillaMovil(cobro, ahora) === "Vencido") return "vencido"
  if (pastillaMovil(cobro, ahora).startsWith("Cobrando")) return "cobrando"
  return "pagado"
}

export function Detalle({ pedido, ahora, subtitulo, alCerrar, alCatalogo, alCobrar, alCancelar }: { pedido: PedidoLeido; ahora: number; subtitulo?: string; alCerrar?: () => void; alCatalogo?: () => void; alCobrar?: () => void; alCancelar: () => void }) {
  const bloqueo = textoBloqueoCancelar(pedido, ahora)
  const cobro = pedido.cobros[0]
  const pago = cobro?.pagos.find((item) => item.tipo === "normal")
  const estado = filaConPagoNoEsperado(pedido) ? "pago no esperado" : textoEstado(pedido, ahora)
  const visible = filaConPagoNoEsperado(pedido) ? "aviso" : estadoVisible(pedido, ahora)
  const instante = pedido.estado === "Pagado" ? (pedido.pagadoEn ?? pedido.creadoEn) : pedido.creadoEn
  const marca = `${fechaBarra(instante)} · ${horaMexico(instante)}`
  const linea = pedido.estado === "Cancelado" && pedido.canceladoEn
    ? `Cancelado a las ${horaMexico(pedido.canceladoEn)}`
    : pedido.estado === "Pagado" && pedido.metodo === "codi"
      ? `${marca} · Pagado con CoDi`
      : pedido.estado === "Pagado"
        ? `${marca} · Pagado en efectivo`
        : `${marca} · Sin pagar`
  return (
    <aside className="n-detalle">
      {alCerrar ? (
        <EncabezadoMovil
          titulo="Historial"
          subtitulo={subtitulo}
          etiqueta="Historial"
          cerrar
          conservarFlecha
          alRegresar={alCerrar}
          alCerrar={alCatalogo ?? alCerrar}
        />
      ) : null}
      <header>
        <h2>Ticket {formatoNumero(pedido.numero)}</h2>
        <em data-estado={filaConPagoNoEsperado(pedido) ? "Aviso" : pedido.estado} data-visible={visible}>
          {visible === "cobrando" ? <span className="n-solo-movil"><Icono nombre="reloj" tamano={16} /></span> : null}
          {estado}
        </em>
      </header>
      <p>{linea}</p>
      <ul>
        {pedido.tipo === "libre" ? (
          <li>
            <span className="n-detalle-libre">{etiquetaLibre(pedido.concepto)}</span>
            <strong>{pesos(pedido.total)}</strong>
          </li>
        ) : (
          pedido.items.map((item) => (
            <li key={`${item.nombre}-${item.precioCentavos}`}>
              <span>{item.cantidad}×</span>
              <span>{item.nombre}</span>
              <strong>{pesos(item.precioCentavos * item.cantidad)}</strong>
            </li>
          ))
        )}
      </ul>
      <p className="n-detalle-total"><span>Total</span><strong>{pesosFijos(pedido.total)}</strong></p>
      {pedido.montos && <ul>{pedido.montos.map((m, i) => {
        const desglose = textoDesglose(lineasDeCajita(pedido.items, pedido.reparto, i))
        const pagoParte = pedido.confirmaciones?.find((item, indice) => (item.parte ?? indice) === i)
        const textoParte = pagoParte ? (pagoParte.medio === "efectivo" ? "Efectivo · Pagado" : "CoDi · Pagado") : "Pendiente"
        return <li key={i}><span>Pago {i+1}</span><span>{textoParte}</span>{desglose ? <span>{desglose}</span> : null}<b>{pesosFijos(m)}</b></li>
      })}</ul>}
      <dl>
        <div className="n-detalle-meta"><dt>Método</dt><dd>{pedido.metodo === "codi" ? (pedido.cobros.some((item) => item.medio === "aviso" && item.pagos.some((pagoItem) => pagoItem.tipo === "normal")) ? TEXTO_METODO_AVISO : "CoDi · QR") : pedido.metodo === "efectivo" ? "Efectivo" : "Sin pagar"}</dd></div>
        {pago ? <div><dt>Confirmado por</dt><dd>Webhook del banco · {horaCompleta(pago.datePaid)}</dd></div> : null}
        {pedido.efectivo ? <div><dt>Recibido</dt><dd>{pesosFijos(pedido.efectivo.recibido)}</dd></div> : null}
        {pedido.efectivo ? <div><dt>Cambio</dt><dd>{pesosFijos(pedido.efectivo.cambio)}</dd></div> : null}
        <div className="n-detalle-meta"><dt>Referencia</dt><dd>{formatoNumero(pedido.numero)}{pedido.numeroProvisional ? ` · ${TEXTO_PROVISIONAL} ${pedido.numeroProvisional}` : ""}</dd></div>
        {cobro ? <div className="n-detalle-meta"><dt>Cobro generado</dt><dd>{horaMexico(cobro.creadoEn)} · vencía {horaMexico(cobro.venceEn)}</dd></div> : null}
      </dl>
      {pedido.cobros.length > 0 ? (
        <div>
          <h3>Intentos de cobro</h3>
          <ul>
            {pedido.cobros.map((item) => (
              <li key={item.id}>
                <span>{horaMexico(item.creadoEn)}</span>
                <span>{item.medio === "aviso" ? TEXTO_INTENTO_AVISO : "QR en pantalla"}</span>
                <span className="n-intento-tablet">{etiquetaIntento(item, ahora)}</span>
                <span className="n-intento-movil n-intento-detalle">{detalleIntentoMovil(item, ahora)}</span>
                {item.pagos.some((pagoItem) => pagoItem.tipo === "duplicado" || pagoItem.tipo === "no_esperado") ? <small>{TEXTO_DEVUELVE}</small> : null}
                <em className="n-intento-tablet">{pastillaIntento(item, ahora)}</em>
                <em className="n-intento-movil" data-visible={visibleIntento(item, ahora)}>
                  {visibleIntento(item, ahora) === "cobrando" ? <span className="n-solo-movil"><Icono nombre="reloj" tamano={16} /></span> : null}
                  {pastillaMovil(item, ahora)}
                </em>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {pedido.estado === "Pendiente" && alCobrar ? (
        <button className="boton-principal n-detalle-cobrar" type="button" onClick={alCobrar}>Cobrar {pesos(pedido.total)}</button>
      ) : null}
      {pedido.estado === "Pendiente" ? (
        <div className="n-detalle-cancelar">
          <button type="button" disabled={!puedeCancelar(pedido, ahora)} onClick={alCancelar}>Cancelar pedido</button>
          {bloqueo ? <small>{bloqueo}</small> : null}
        </div>
      ) : null}
    </aside>
  )
}
