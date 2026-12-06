import { useEffect, useRef, useState } from "react"
import { formatoNumero, horaMexico, pesosFijos, reloj } from "../venta/dominio.ts"
import { GiroQr, Icono } from "../venta/iconos.tsx"
import marca from "../acceso/activos/icono-yakedo.svg"
import ayuda from "../negocio/activos/icono-ayuda.svg"
import iconoReloj from "../negocio/activos/icono-reloj.svg"
import { indicesPagados, MAX_PARTES, repartoIgual, repartoValido, type PartePagada, type PiezaAsignada } from "./division.ts"
import {
  agregarCajita,
  avisoReparto,
  alcanzaParaProducto,
  asignarUno,
  devolverUno,
  lineasDeCajita,
  montosDeTablero,
  planDeTablero,
  quitarUltimaCajita,
  tableroVacio,
  textoDesglose,
  type AvisoReparto,
  type Tablero,
} from "./division-producto.ts"
import { formatearNumero, limitarNumero, numeroCompleto, validarNumero } from "../acceso/numero.ts"
import {
  TEXTO_ASIGNAR_AYUDA,
  TEXTO_CUANTOS_PAGOS,
  TEXTO_DEVOLVER_AYUDA,
  TEXTO_EN_OTRO_PAGO,
  TEXTO_FALTA_ASIGNAR,
  TEXTO_LISTO_LINEA,
  TEXTO_PAGO_SIN_PRODUCTOS,
  TEXTO_PAGO_VACIO,
  TEXTO_CAMBIAR_METODO,
  TEXTO_CAMBIAR_NUMERO,
  TEXTO_ENVIAR_AVISO,
  TEXTO_ETIQUETA_CELULAR,
  TEXTO_FALLO_AVISO,
  TEXTO_MANDAR_AVISO,
  TEXTO_REENVIAR_AVISO,
  textoAvisoLlego,
  TEXTO_POR_MONTO,
  TEXTO_POR_PRODUCTO,
  TEXTO_QUITAR_UNO,
  TEXTO_REVISA_PAGOS,
  TEXTO_TOCA_ASIGNAR,
  textoEnEstePago,
  textoQuedan,
} from "./textos.ts"
import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"
import { QrCoDi } from "./qr-imagen.tsx"
import { LISTA_INICIAL, lineaBancos } from "./bancos.ts"
import { TEXTO_INDICACION, etiquetaQrParte } from "./vistas.ts"
import type { QrListo } from "./operaciones.ts"

function Encabezado({ titulo, detalle, volver, alAjustes }: { titulo: string; detalle: string; volver: () => void; alAjustes?: () => void }) {
  return (
    <EncabezadoMovil
      clase="div-encabezado"
      titulo={titulo}
      subtitulo={detalle}
      etiqueta="Ticket"
      alRegresar={volver}
      accion={
        alAjustes ? (
          <button className="n-icono n-ajustes-cobro" type="button" aria-label="Ajustes" onClick={alAjustes}>
            <Icono nombre="ajustes" tamano={24} />
          </button>
        ) : null
      }
    />
  )
}

function Modos({ modo, cambiar }: { modo: "monto" | "producto"; cambiar: (modo: "monto" | "producto") => void }) {
  return (
    <div className="div-modos" role="group" aria-label="Cómo dividir">
      <button type="button" aria-pressed={modo === "monto"} onClick={() => cambiar("monto")}>{TEXTO_POR_MONTO}</button>
      <button type="button" aria-pressed={modo === "producto"} onClick={() => cambiar("producto")}>{TEXTO_POR_PRODUCTO}</button>
    </div>
  )
}

function textoAviso(aviso: AvisoReparto): string {
  if (aviso === "falta") return TEXTO_FALTA_ASIGNAR
  if (aviso === "vacio") return TEXTO_PAGO_VACIO
  return TEXTO_REVISA_PAGOS
}

export function DividirMonto({
  total,
  productos,
  lineas,
  detalle,
  volver,
  empezar,
  alAjustes,
  modoInicial = "monto",
}: {
  total: number
  productos: number
  lineas?: { nombre: string; precioCentavos: number; cantidad: number }[]
  detalle?: string
  volver: () => void
  empezar: (montos: number[], reparto?: PiezaAsignada[][]) => Promise<void>
  alAjustes?: () => void
  modoInicial?: "monto" | "producto"
}) {
  const puedeProducto = alcanzaParaProducto(lineas ?? [])
  const [modo, setModo] = useState<"monto" | "producto">(modoInicial)
  const [tablero, setTablero] = useState<Tablero>(() => tableroVacio(lineas?.length ?? 0, 2))
  const [activa, setActiva] = useState(0)
  const repartir = (n: number) => repartoIgual(total, n).map((m) => (m / 100).toFixed(2))
  const [textos, editar] = useState(() => repartir(2))
  const [ocupado, esperar] = useState(false)
  const montos = textos.slice(0, -1).map((t) => {
    if (!/^\d+(?:[.,]\d{0,2})?$/.test(t)) return 0
    const [pesos, decimal = ""] = t.split(/[.,]/)
    return Number(pesos) * 100 + Number(decimal.padEnd(2, "0"))
  })
  const ultimo = total - montos.reduce((s, m) => s + m, 0)
  montos.push(ultimo)
  if (puedeProducto && modo === "producto" && lineas) {
    return (
      <PantallaProducto
        total={total}
        productos={productos}
        lineas={lineas}
        detalle={detalle}
        tablero={tablero}
        activa={activa}
        ocupado={ocupado}
        volver={volver}
        alAjustes={alAjustes}
        alMonto={() => setModo("monto")}
        alTablero={setTablero}
        alActiva={setActiva}
        empezar={async (montosPlan, reparto) => {
          esperar(true)
          try {
            await empezar(montosPlan, reparto)
          } finally {
            esperar(false)
          }
        }}
      />
    )
  }
  return (
    <main className="div-pantalla">
      <section>
        <Encabezado
          titulo="Dividir cuenta"
          detalle={detalle ?? `Ticket actual · ${productos} productos`}
          volver={volver}
          alAjustes={alAjustes}
        />
        <div className="div-forma">
          {puedeProducto ? <Modos modo="monto" cambiar={setModo} /> : <strong className="div-modo">{TEXTO_POR_MONTO}</strong>}
          <div className="div-fila">
            <h2>¿Entre cuántos pagan?</h2>
            <span className="n-paso">
              <button
                aria-label="Un pago menos"
                disabled={textos.length <= 2}
                onClick={() => editar(repartir(textos.length - 1))}
              >
                <Icono nombre="menos" />
              </button>
              {textos.length}
              <button
                aria-label="Un pago más"
                disabled={textos.length >= Math.min(total, MAX_PARTES)}
                onClick={() => editar(repartir(textos.length + 1))}
              >
                <Icono nombre="mas" />
              </button>
            </span>
          </div>
          <p>Partes iguales. Toca un monto para ajustarlo; el último pago se ajusta solo.</p>
          {textos.map((t, i) => (
            <label className="div-importe" key={i}>
              <b>{i + 1}</b>Pago {i + 1}
              <span>
                ${" "}
                <input
                  inputMode="decimal"
                  aria-label={`Monto del pago ${i + 1}`}
                  readOnly={i === textos.length - 1}
                  value={i === textos.length - 1 ? (ultimo / 100).toFixed(2) : t}
                  onChange={(e) => editar(textos.map((v, j) => (i === j ? e.target.value : v)))}
                />
              </span>
            </label>
          ))}
        </div>
      </section>
      <aside>
        <strong>Total del ticket</strong>
        <h2 className="div-total">{pesosFijos(total)}</h2>
        <p>Se cobra un QR por cada pago. Al final se guarda un solo ticket con todos los pagos.</p>
        <footer>
          <p className="div-fila">
            Pagos <b>{textos.length}</b>
          </p>
          <button
            className="boton-principal"
            disabled={ocupado || !repartoValido(montos, total)}
            onClick={async () => {
              esperar(true)
              try {
                await empezar(montos)
              } finally {
                esperar(false)
              }
            }}
          >
            Empezar a cobrar · {textos.length} pagos
          </button>
        </footer>
      </aside>
    </main>
  )
}

function PantallaProducto({
  total,
  productos,
  lineas,
  detalle,
  tablero,
  activa,
  ocupado,
  volver,
  alAjustes,
  alMonto,
  alTablero,
  alActiva,
  empezar,
}: {
  total: number
  productos: number
  lineas: { nombre: string; precioCentavos: number; cantidad: number }[]
  detalle?: string
  tablero: Tablero
  activa: number
  ocupado: boolean
  volver: () => void
  alAjustes?: () => void
  alMonto: () => void
  alTablero: (tablero: Tablero) => void
  alActiva: (indice: number) => void
  empezar: (montos: number[], reparto: PiezaAsignada[][]) => Promise<void>
}) {
  const cajitas = tablero[0]?.length ?? 0
  const piezasTotales = lineas.reduce((suma, linea) => suma + linea.cantidad, 0)
  const montos = montosDeTablero(lineas, tablero)
  const aviso = avisoReparto(lineas, tablero)
  const plan = planDeTablero(lineas, tablero)
  const tope = Math.min(MAX_PARTES, piezasTotales)

  function sumarCajita() {
    const siguiente = agregarCajita(tablero)
    if (!siguiente || cajitas >= tope) return
    alTablero(siguiente)
    alActiva((siguiente[0]?.length ?? 1) - 1)
  }

  function restarCajita() {
    const siguiente = quitarUltimaCajita(tablero)
    if (!siguiente) return
    alTablero(siguiente)
    alActiva(Math.min(activa, (siguiente[0]?.length ?? 1) - 1))
  }

  return (
    <main className="div-pantalla">
      <section>
        <Encabezado
          titulo="Dividir cuenta"
          detalle={detalle ?? `Ticket actual · ${productos} productos`}
          volver={volver}
          alAjustes={alAjustes}
        />
        <div className="div-forma">
          <Modos modo="producto" cambiar={(siguiente) => { if (siguiente === "monto") alMonto() }} />
          <div className="div-fila">
            <h2>{TEXTO_CUANTOS_PAGOS}</h2>
            <span className="n-paso">
              <button type="button" aria-label="Un pago menos" disabled={cajitas <= 2} onClick={restarCajita}>
                <Icono nombre="menos" />
              </button>
              {cajitas}
              <button type="button" aria-label="Un pago más" disabled={cajitas >= tope} onClick={sumarCajita}>
                <Icono nombre="mas" />
              </button>
            </span>
          </div>
          <p>{TEXTO_ASIGNAR_AYUDA}</p>
          <p>{TEXTO_DEVOLVER_AYUDA}</p>
          {lineas.map((linea, indice) => {
            const usadas = (tablero[indice] ?? []).reduce((suma, cantidad) => suma + cantidad, 0)
            const libres = linea.cantidad - usadas
            const enEste = tablero[indice]?.[activa] ?? 0
            return (
              <button
                className="div-producto"
                type="button"
                key={`${linea.nombre}-${indice}`}
                disabled={libres <= 0}
                aria-label={`Asignar un ${linea.nombre} al pago ${activa + 1}`}
                onClick={() => {
                  const siguiente = asignarUno(tablero, indice, activa, linea.cantidad)
                  if (siguiente) alTablero(siguiente)
                }}
              >
                <span>
                  <strong>{linea.nombre}</strong>
                  <small>{pesosFijos(linea.precioCentavos)} c/u · {linea.cantidad} en el ticket</small>
                </span>
                <em>{enEste > 0 ? textoEnEstePago(enEste) : libres > 0 ? TEXTO_TOCA_ASIGNAR : TEXTO_EN_OTRO_PAGO}</em>
                <b>{libres > 0 ? textoQuedan(libres) : TEXTO_LISTO_LINEA}</b>
              </button>
            )
          })}
        </div>
      </section>
      <aside>
        <h2>Pagos</h2>
        {montos.map((monto, indice) => {
          const piezas = lineas.flatMap((linea, lineaIndice) => {
            const cantidad = tablero[lineaIndice]?.[indice] ?? 0
            return cantidad > 0 ? [{ nombre: linea.nombre, cantidad, linea: lineaIndice }] : []
          })
          return (
            <div className="div-cajita" data-actual={indice === activa} key={indice}>
              <button className="div-cajita-elige" type="button" onClick={() => alActiva(indice)}>
                <strong>Pago {indice + 1}</strong>
                <b>{pesosFijos(monto)}</b>
              </button>
              {piezas.length === 0 ? <small>{TEXTO_PAGO_SIN_PRODUCTOS}</small> : piezas.map((pieza) => (
                <button
                  className="div-cajita-linea"
                  type="button"
                  key={pieza.linea}
                  aria-label={`Quitar un ${pieza.nombre} del pago ${indice + 1}`}
                  onClick={() => {
                    const siguiente = devolverUno(tablero, pieza.linea, indice)
                    if (!siguiente) return
                    alTablero(siguiente)
                    alActiva(indice)
                  }}
                >
                  <span>{pieza.cantidad} {pieza.nombre}</span>
                  <span>{TEXTO_QUITAR_UNO}</span>
                </button>
              ))}
            </div>
          )
        })}
        <strong>Total del ticket</strong>
        <h2 className="div-total">{pesosFijos(total)}</h2>
        <p>Se cobra un QR por cada pago. Al final se guarda un solo ticket con todos los pagos.</p>
        <footer>
          {aviso ? <p role="status">{textoAviso(aviso)}</p> : (
            <p className="div-fila">Pagos <b>{cajitas}</b></p>
          )}
          <button
            className="boton-principal"
            type="button"
            disabled={ocupado || !plan}
            onClick={() => { if (plan) void empezar(plan.montos, plan.reparto) }}
          >
            Empezar a cobrar · {cajitas} pagos
          </button>
        </footer>
      </aside>
    </main>
  )
}

interface Division {
  numero: number
  total: number
  montos: number[]
  confirmadas: PartePagada[]
  items?: { nombre: string }[]
  reparto?: PiezaAsignada[][]
}

export function TicketConsolidado({
  numero,
  total,
  montos,
  confirmadas,
  items,
  reparto,
  salir,
}: Division & { salir: () => void }) {
  return (
    <main className="div-final">
      <img src={marca} width="96" height="96" alt="Yakedo" />
      <h1>¡Ya quedó! Cuenta completa</h1>
      <p>Cayeron los {montos.length} pagos · se guardó un solo ticket</p>
      <section>
        <header className="div-fila">
          <strong>Ticket {formatoNumero(numero)}</strong>
          <em>Pagado</em>
        </header>
        {montos.map((m, i) => {
          const desglose = textoDesglose(lineasDeCajita(items, reparto, i))
          return (
            <div className="div-recibo" key={i}>
              <span>Pago {i + 1}</span>
              <small>{horaMexico(confirmadas[i].datePaid)}</small>
              <em>{confirmadas.find((pago, indice) => (pago.parte ?? indice) === i)?.medio === "efectivo" ? "Efectivo" : "CoDi"}</em>
              <b>{pesosFijos(m)}</b>
              {desglose ? <span className="div-recibo-productos">{desglose}</span> : null}
            </div>
          )
        })}
        <div className="div-fila div-suma">
          <strong>Total</strong>
          <b>{pesosFijos(total)}</b>
        </div>
      </section>
      <button className="boton-principal" onClick={salir}>
        <Icono nombre="mas" /> Nueva venta
      </button>
    </main>
  )
}

interface OperacionesParte {
  generar: (parte: number) => Promise<QrListo>
  vencer: (id: string) => Promise<{ estado: string }>
}

interface CobroVisible {
  id: string
  parte?: number | null
  qrString?: string | null
  creadoEn: number
  venceEn: number
  estado?: string
  medio?: "qr" | "aviso"
  codigo?: number | null
}

interface Ranura {
  qr: QrListo | null
  recibidoEn: number
  generando: boolean
  error: string
}

const VIGENCIA_VISIBLE = 360_000

function medidaQr(pagos: number): { tarjeta: number; qr: number; giro: 48 | 80 } {
  if (pagos <= 2) return { tarjeta: 288, qr: 264, giro: 80 }
  if (pagos === 3) return { tarjeta: 240, qr: 216, giro: 80 }
  return { tarjeta: 196, qr: 172, giro: 48 }
}

function quedaDe(qr: QrListo, recibidoEn: number, ahora: number): number {
  return Math.max(0, qr.venceEn - qr.horaServidor - (ahora - recibidoEn))
}

export function PagoDividido({
  numero,
  total,
  montos,
  confirmadas,
  items,
  reparto,
  detalle,
  cobros = [],
  volver,
  bancos,
  generar,
  vencer,
  alAjustes,
  alUnSoloPago,
  unificando,
  preparar = true,
  avisar,
  soltarAviso,
  cobrarEfectivo,
}: Division &
  OperacionesParte & {
    detalle?: string
    cobros?: CobroVisible[]
    volver: () => void
    bancos: () => void
    alAjustes?: () => void
    alUnSoloPago?: () => void
    unificando?: boolean
    /** En la vitrina se deja el pago en «Toca para cobrar este» sin pedir el QR. */
    preparar?: boolean
    avisar?: (parte: number, telefono: string | null) => Promise<{ codigo: number }>
    soltarAviso?: (parte: number) => Promise<{ estado: string }>
    cobrarEfectivo?: (parte: number) => Promise<string>
  }) {
  const pagados = indicesPagados(confirmadas)
  const medida = medidaQr(montos.length)
  const primera = Math.max(0, montos.findIndex((_, indice) => !pagados.has(indice)))
  const [activa, setActiva] = useState(primera)
  const [ahora, setAhora] = useState(() => Date.now())
  const [ranuras, setRanuras] = useState<Ranura[]>(() => montos.map(() => ({ qr: null, recibidoEn: 0, generando: false, error: "" })))
  const [modo, setModo] = useState<"qr" | "pedir" | "aviso" | "metodo">("qr")
  const [digitos, setDigitos] = useState("")
  const [codigoAviso, setCodigoAviso] = useState<number | null>(null)
  const [enviandoAviso, setEnviandoAviso] = useState(false)
  const [errorAviso, setErrorAviso] = useState<string | null>(null)
  const pedidos = useRef(new Map<number, Promise<void>>())
  const vencidos = useRef(new Set<string>())

  function guardarRanura(indice: number, cambio: Partial<Ranura>) {
    setRanuras((actual) => actual.map((ranura, i) => (i === indice ? { ...ranura, ...cambio } : ranura)))
  }

  function pedir(indice: number) {
    const previa = pedidos.current.get(indice)
    if (previa) return previa
    guardarRanura(indice, { generando: true, error: "" })
    const trabajo = generar(indice)
      .then((qr) => {
        guardarRanura(indice, { qr, recibidoEn: Date.now(), generando: false, error: "" })
      })
      .catch(() => {
        guardarRanura(indice, { generando: false, error: "No se pudo crear el cobro" })
      })
      .finally(() => {
        pedidos.current.delete(indice)
      })
    pedidos.current.set(indice, trabajo)
    return trabajo
  }

  useEffect(() => {
    const timer = window.setInterval(() => setAhora(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    setRanuras((actual) => {
      let cambio = false
      const siguiente = actual.map((ranura, indice) => {
        if (ranura.qr || pagados.has(indice)) return ranura
        const cobro = cobros.find((item) => item.parte === indice && item.qrString && item.estado !== "pagado" && item.estado !== "vencido" && item.estado !== "abandonado" && item.venceEn > Date.now())
        if (!cobro?.qrString) return ranura
        cambio = true
        return {
          qr: {
            cobroId: cobro.id,
            codiQrId: "",
            qrString: cobro.qrString,
            creadoEn: cobro.creadoEn,
            venceEn: cobro.venceEn,
            horaServidor: Date.now(),
            otroCobro: false,
            total: montos[indice] ?? 0,
            numero,
          },
          recibidoEn: Date.now(),
          generando: false,
          error: "",
        }
      })
      return cambio ? siguiente : actual
    })
  }, [cobros, montos, numero, pagados])

  useEffect(() => {
    if (pagados.has(activa)) {
      const siguiente = montos.findIndex((_, indice) => !pagados.has(indice))
      if (siguiente >= 0) setActiva(siguiente)
    }
  }, [activa, montos, pagados])

  useEffect(() => {
    if (!preparar || modo !== "qr" || pagados.has(activa)) return
    const ranura = ranuras[activa]
    if (!ranura || ranura.qr || ranura.generando || ranura.error) return
    void pedir(activa)
    // pedir usa el estado de la ranura activa; no debe rehacerse en cada tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activa, modo, pagados, preparar, ranuras])

  useEffect(() => {
    const ranura = ranuras[activa]
    if (!ranura?.qr) return
    if (quedaDe(ranura.qr, ranura.recibidoEn, ahora) > 0 || vencidos.current.has(ranura.qr.cobroId)) return
    vencidos.current.add(ranura.qr.cobroId)
    const cobroId = ranura.qr.cobroId
    void vencer(cobroId).finally(() => {
      guardarRanura(activa, { qr: null, error: "El cobro venció" })
    })
  }, [activa, ahora, ranuras, vencer])

  const avisoVisto = useRef<string | null>(null)
  useEffect(() => {
    const aviso = cobros.find((item) =>
      item.medio === "aviso" &&
      typeof item.parte === "number" &&
      item.estado !== "pagado" &&
      item.estado !== "vencido" &&
      item.estado !== "abandonado" &&
      item.venceEn > Date.now())
    if (!aviso || typeof aviso.parte !== "number" || avisoVisto.current === aviso.id) return
    avisoVisto.current = aviso.id
    setActiva(aviso.parte)
    setCodigoAviso(aviso.codigo ?? null)
    setModo((actual) => (actual === "metodo" || actual === "pedir" ? actual : "aviso"))
  }, [cobros])

  function elegirParte(indice: number) {
    setActiva(indice)
    const aviso = cobros.find((item) => item.parte === indice && item.medio === "aviso" && item.estado !== "vencido" && item.estado !== "abandonado" && item.estado !== "pagado" && item.venceEn > Date.now())
    if (aviso) {
      setCodigoAviso(aviso.codigo ?? null)
      setModo("aviso")
      return
    }
    setCodigoAviso(null)
    setModo("qr")
  }

  async function mandarAviso(telefono: string | null) {
    if (!avisar || enviandoAviso) return
    setEnviandoAviso(true)
    setErrorAviso(null)
    try {
      const listo = await avisar(activa, telefono)
      setCodigoAviso(listo.codigo)
      setDigitos("")
      guardarRanura(activa, { qr: null, generando: false, error: "" })
      setModo("aviso")
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : ""
      setErrorAviso(mensaje.includes("número") ? mensaje : TEXTO_FALLO_AVISO)
    } finally {
      setEnviandoAviso(false)
    }
  }

  async function salirDelAviso() {
    if (modo === "aviso" && codigoAviso != null && soltarAviso) {
      setEnviandoAviso(true)
      setErrorAviso(null)
      try {
        const resultado = await soltarAviso(activa)
        if (resultado.estado === "pagado" || resultado.estado === "duplicado" || resultado.estado === "no-esperado") {
          setModo("qr")
          return
        }
      } catch {
        setErrorAviso("No se pudo cambiar el método. Intenta otra vez.")
        return
      } finally {
        setEnviandoAviso(false)
      }
    }
    setCodigoAviso(null)
    setModo("metodo")
  }

  const activaRanura = ranuras[activa]
  const restanteActivo = activaRanura?.qr ? quedaDe(activaRanura.qr, activaRanura.recibidoEn, ahora) : VIGENCIA_VISIBLE
  const faltan = montos.reduce((suma, monto, indice) => suma + (pagados.has(indice) ? 0 : monto), 0)
  const conteo = pagados.size
  const desgloseActivo = textoDesglose(lineasDeCajita(items, reparto, activa))

  return (
    <main className="div-pantalla">
      <section>
        <EncabezadoMovil
          clase="div-encabezado"
          titulo="Cuenta dividida"
          subtitulo={detalle ?? `Ticket ${formatoNumero(numero)} · ${pesosFijos(total)}`}
          etiqueta="Ticket"
          alRegresar={volver}
          accion={
            alAjustes ? (
              <button className="n-icono n-ajustes-cobro" type="button" aria-label="Ajustes" onClick={alAjustes}>
                <Icono nombre="ajustes" tamano={24} />
              </button>
            ) : null
          }
        />
        <div className="div-mosaico">
          <strong data-pagado={conteo > 0}>
            {conteo} de {montos.length} pagado{conteo > 1 ? "s" : ""}
          </strong>
          <div className="div-progreso">
            {montos.map((_, indice) => (
              <i key={indice} data-estado={pagados.has(indice) ? "pagado" : indice === activa ? "actual" : ""} />
            ))}
          </div>
          <div className="div-qrs">
            {montos.map((monto, indice) => {
              const ranura = ranuras[indice] ?? { qr: null, recibidoEn: 0, generando: false, error: "" }
              const pagado = pagados.has(indice)
              const esActiva = indice === activa && !pagado
              const generando = esActiva && ranura.generando && !ranura.qr
              const visible = esActiva && ranura.qr && quedaDe(ranura.qr, ranura.recibidoEn, ahora) > 0
              const estado = pagado ? "pagado" : generando ? "generando" : visible ? "activo" : "bloqueado"
              return (
                <article className="div-qr" data-estado={estado} data-hero={indice === activa ? "si" : "no"} style={{ width: medida.tarjeta }} key={indice}>
                  <span className="div-qr-parte">{etiquetaQrParte(indice, montos.length)}</span>
                  <b>{pesosFijos(monto)}</b>
                  {pagado ? (
                    <div className="div-qr-pagado" style={{ width: medida.qr, height: medida.qr }}>
                      <IconoPalomita />
                      <span>Pagado</span>
                    </div>
                  ) : generando ? (
                    <div className="div-qr-generando" style={{ width: medida.qr, height: medida.qr }} role="status">
                      <GiroQr tamano={medida.giro} />
                      <strong>Generando QR…</strong>
                    </div>
                  ) : esActiva && modo !== "qr" ? (
                    <div className="div-qr-generando" style={{ width: medida.qr, height: medida.qr }} role="status">
                      <strong>Aviso al celular</strong>
                    </div>
                  ) : visible && ranura.qr ? (
                    <QrCoDi valor={ranura.qr.qrString} tamano={medida.qr} />
                  ) : (
                    <button className="div-qr-bloqueo" style={{ width: medida.qr, height: medida.qr }} type="button" onClick={() => {
                      if (ranura.error) guardarRanura(indice, { error: "" })
                      elegirParte(indice)
                      if (ranura.qr && quedaDe(ranura.qr, ranura.recibidoEn, Date.now()) > 0) void generar(indice)
                    }}>
                      <span className="div-qr-candado" aria-hidden="true">
                        <IconoCandado />
                      </span>
                      <em>Toca para cobrar este</em>
                    </button>
                  )}
                  {ranura.error && esActiva ? <small role="alert">{ranura.error}</small> : null}
                </article>
              )
            })}
          </div>
          <b className="div-bancos">{lineaBancos(LISTA_INICIAL.destacados)}</b>
          <button className="n-vaciar" type="button" onClick={bancos}>
            <img src={ayuda} alt="" width="20" /> ¿Qué bancos sirven?
          </button>
          <p>{TEXTO_INDICACION}</p>
          {desgloseActivo ? <p className="div-desglose">{desgloseActivo}</p> : null}
          <div className="div-reloj">
            <div>
              <img src={iconoReloj} alt="" width="32" height="32" />
              <strong>{reloj(restanteActivo)}</strong>
              <span>para el pago {activa + 1}</span>
            </div>
            <progress aria-label="Tiempo restante" value={restanteActivo} max={VIGENCIA_VISIBLE} />
          </div>
        </div>
      </section>
      <aside>
        <h2>Pagos</h2>
        {montos.map((monto, indice) => {
          const pago = confirmadas.find((item) => (item.parte ?? confirmadas.indexOf(item)) === indice)
          const ranura = ranuras[indice]
          const desglose = textoDesglose(lineasDeCajita(items, reparto, indice))
          const texto = pagados.has(indice)
            ? `${pago?.medio === "efectivo" ? "Efectivo" : "CoDi"} · ${horaMexico(pago?.datePaid ?? 0)}`
            : indice === activa && modo === "aviso"
              ? "Aviso al celular"
              : indice === activa && modo === "metodo"
                ? "Elige QR o efectivo"
                : indice === activa && modo === "pedir"
                  ? "Pidiendo el celular"
            : indice === activa && ranura?.qr
              ? "QR en pantalla"
              : indice === activa && ranura?.generando
                ? "Generando QR…"
                : "Sigue después"
          return (
            <div
              className="div-parte"
              data-actual={indice === activa && !pagados.has(indice)}
              key={indice}
              role={pagados.has(indice) ? undefined : "button"}
              tabIndex={pagados.has(indice) ? undefined : 0}
              onClick={() => {
                if (pagados.has(indice)) return
                if (ranura?.error) guardarRanura(indice, { error: "" })
                elegirParte(indice)
              }}
              onKeyDown={(evento) => {
                if (pagados.has(indice) || (evento.key !== "Enter" && evento.key !== " ")) return
                evento.preventDefault()
                elegirParte(indice)
              }}
            >
              <div>
                <strong>
                  Pago {indice + 1} · {pesosFijos(monto)}
                </strong>
                <small>{texto}</small>
                {desglose ? <small>{desglose}</small> : null}
              </div>
              <em data-pagado={pagados.has(indice)}>{pagados.has(indice) ? "Pagado" : "Pendiente"}</em>
            </div>
          )
        })}
        <p className="div-fila">
          Faltan <strong>{pesosFijos(faltan)}</strong>
        </p>
        {avisar && !pagados.has(activa) ? (
          <div className="div-aviso">
            {modo === "aviso" && codigoAviso != null ? (
              <>
                <p>{textoAvisoLlego(codigoAviso, pesosFijos(montos[activa] ?? 0))}</p>
                <button className="boton-principal" type="button" disabled={enviandoAviso} onClick={() => void mandarAviso(null)}>{TEXTO_REENVIAR_AVISO}</button>
                <button className="n-aviso-enlace" type="button" onClick={() => { setModo("pedir"); setDigitos(""); setErrorAviso(null) }}>{TEXTO_CAMBIAR_NUMERO}</button>
                <button className="n-aviso-cambiar" type="button" disabled={enviandoAviso} onClick={() => void salirDelAviso()}>{TEXTO_CAMBIAR_METODO}</button>
              </>
            ) : modo === "pedir" ? (
              <form className="n-aviso-panel" onSubmit={(evento) => { evento.preventDefault(); if (numeroCompleto(digitos)) void mandarAviso(digitos) }}>
                <label className="acceso-campo">
                  {TEXTO_ETIQUETA_CELULAR}
                  <span className="acceso-entrada">
                    <span className="acceso-prefijo">+52</span>
                    <input inputMode="numeric" autoComplete="tel" value={formatearNumero(digitos)} onChange={(evento) => setDigitos(limitarNumero(evento.target.value))} />
                  </span>
                </label>
                {digitos.length > 0 && !numeroCompleto(digitos) ? <p role="alert">{validarNumero(digitos)}</p> : null}
                <button className="boton-principal" type="submit" disabled={!numeroCompleto(digitos) || enviandoAviso}>{TEXTO_ENVIAR_AVISO}</button>
                <button className="n-aviso-cambiar" type="button" disabled={enviandoAviso} onClick={() => void salirDelAviso()}>{TEXTO_CAMBIAR_METODO}</button>
              </form>
            ) : modo === "metodo" ? (
              <>
                <button className="boton-principal" type="button" onClick={() => { setModo("qr"); setErrorAviso(null) }}>QR CoDi</button>
                <button className="boton-principal" type="button" disabled={!cobrarEfectivo || enviandoAviso} onClick={() => {
                  if (!cobrarEfectivo) return
                  setEnviandoAviso(true)
                  void cobrarEfectivo(activa).catch(() => setErrorAviso("No se pudo cobrar en efectivo.")).finally(() => setEnviandoAviso(false))
                }}>Efectivo</button>
                <button className="n-aviso-enlace" type="button" onClick={() => { setModo("pedir"); setErrorAviso(null) }}>{TEXTO_MANDAR_AVISO}</button>
              </>
            ) : (
              <button className="n-aviso-enlace" type="button" onClick={() => { setModo("pedir"); setErrorAviso(null) }}>{TEXTO_MANDAR_AVISO}</button>
            )}
            {errorAviso ? <p role="alert">{errorAviso}</p> : null}
          </div>
        ) : null}
        {alUnSoloPago ? (
          <button className="n-vaciar div-un-pago" type="button" disabled={unificando} onClick={alUnSoloPago}>
            {unificando ? "Reuniendo el saldo…" : "Mejor cobrar en un solo pago"}
          </button>
        ) : null}
      </aside>
    </main>
  )
}

function IconoCandado() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="2" stroke="white" strokeWidth="2" />
      <path d="M8 10V7.5C8 5.01472 9.79086 3 12 3C14.2091 3 16 5.01472 16 7.5V10" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function IconoPalomita() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M10 25.5L19 34.5L38 14" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
