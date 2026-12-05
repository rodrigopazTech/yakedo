import { useEffect, useState, type ReactNode } from "react"
import { doc, getDoc, type Firestore } from "firebase/firestore"
import { httpsCallable, type Functions } from "firebase/functions"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"
import { formatoNumero, horaMexico, pesosFijos } from "../venta/dominio.ts"
import {
  EVENTO_QR,
  guardarQrLocal,
  guardarSimulacion,
  leerQrLocal,
} from "./almacen-tablet.ts"
import { QrCoDi } from "./qr-imagen.tsx"
import { descargarQr, imprimirQr } from "./qr-archivo.ts"
import { leerQrGuardado, qrVigente, type PagoParaLigar, type QrFijoGuardado } from "./qr-fijo.ts"
import {
  TEXTO_CANCELAR_LOCAL,
  TEXTO_COBRAR_EFECTIVO,
  TEXTO_COBRO_SIN_RED,
  TEXTO_CREANDO_QR,
  TEXTO_CREAR_QR,
  TEXTO_DESCARGAR_QR,
  TEXTO_EFECTIVO_LOCAL_AYUDA,
  TEXTO_FALLO_QR_FIJO,
  TEXTO_IMPRIMIR_QR,
  TEXTO_LIGADO,
  TEXTO_LIGAR,
  TEXTO_MONTO_DISTINTO,
  TEXTO_NO_CONFIRMA,
  TEXTO_FALLO_LISTA,
  TEXTO_QR_CARGANDO,
  TEXTO_QR_FALTA,
  TEXTO_QR_FIJO_APOYO,
  TEXTO_QR_FIJO_TITULO,
  TEXTO_QR_LISTO,
  TEXTO_QR_MONTO_BANCO,
  TEXTO_QR_OTRA_CUENTA,
  TEXTO_QR_SIN_CUENTA,
  TEXTO_SIMULAR,
  TEXTO_SIMULAR_APOYO,
  TEXTO_SIN_INTERNET,
  TEXTO_SIN_PAGOS,
  TEXTO_VOLVIO_APOYO,
  TEXTO_VOLVIO_RED,
} from "./textos.ts"
import { useModoSinInternet } from "./usar-sin-internet.ts"

export function BloqueQrFijo({
  qr,
  tamano = 220,
  nombre,
  apoyo = true,
}: {
  qr: QrFijoGuardado | null
  tamano?: number
  nombre?: string | null
  apoyo?: boolean
}) {
  if (!qr) {
    return <p className="n-qr-falta">{TEXTO_QR_FALTA}</p>
  }
  return (
    <div className="qr-para-imprimir qr-fijo-caja">
      {nombre ? <strong>{nombre}</strong> : null}
      <QrCoDi valor={qr.qrString} tamano={tamano} />
      {apoyo ? <p>{TEXTO_QR_FIJO_APOYO}</p> : null}
    </div>
  )
}

/** QR de respaldo dentro del ticket: ocupa su franja y no flota sobre los productos. */
export function QrEnTicket({ qr }: { qr: QrFijoGuardado | null }) {
  if (!qr) return null
  return (
    <section className="n-ticket-qr" aria-label={TEXTO_QR_FIJO_TITULO}>
      <div>
        <strong>{TEXTO_QR_FIJO_TITULO}</strong>
        <p>{TEXTO_QR_MONTO_BANCO}</p>
      </div>
      <QrCoDi valor={qr.qrString} tamano={128} />
    </section>
  )
}

export function PantallaSinRed({
  numero,
  totalCentavos,
  detalle,
  qr,
  nombre,
  puedeQuitar,
  alRegresar,
  alEfectivo,
  alQuitar,
}: {
  numero: string
  totalCentavos: number
  detalle: string | null
  qr: QrFijoGuardado | null
  nombre?: string | null
  puedeQuitar: boolean
  alRegresar: () => void
  alEfectivo: () => void
  alQuitar: () => void
}) {
  return (
    <main className="n-cobrar n-sin-red">
      <header className="n-encabezado">
        <button className="boton-regresar" type="button" onClick={alRegresar}>
          <img src={iconoRegresar} alt="" width={22} height={22} />
          Regresar
        </button>
        <div>
          <h1>{TEXTO_COBRO_SIN_RED}</h1>
          <p>Ticket {numero}{detalle ? ` · ${detalle}` : ""}</p>
        </div>
      </header>
      <section className="n-sin-red-centro">
        <p className="n-total-cobrar"><span>Total a cobrar</span><strong>{pesosFijos(totalCentavos)}</strong></p>
        <p className="n-sin-red-instruccion">{TEXTO_QR_MONTO_BANCO}</p>
        <BloqueQrFijo qr={qr} tamano={232} nombre={nombre} apoyo={false} />
      </section>
      <p className="n-banner n-banner-aviso n-sin-red-aviso" role="status">{TEXTO_NO_CONFIRMA}</p>
      <div className="n-sin-red-efectivo">
        <button className="boton-secundario" type="button" onClick={alEfectivo}>{TEXTO_COBRAR_EFECTIVO}</button>
        <p>{TEXTO_EFECTIVO_LOCAL_AYUDA}</p>
      </div>
      {puedeQuitar ? (
        <button className="n-sin-red-quitar" type="button" onClick={alQuitar}>{TEXTO_CANCELAR_LOCAL}</button>
      ) : null}
    </main>
  )
}

export function HojaLigarPagos({
  pagos,
  consultaOk,
  pendientes,
  ocupado,
  alCerrar,
  alLigar,
}: {
  pagos: PagoParaLigar[]
  consultaOk: boolean
  pendientes: { id: string; numero: number; total: number }[]
  ocupado: boolean
  alCerrar: () => void
  alLigar: (pagoId: string, pedidoId: string) => void
}) {
  return (
    <div className="n-velo">
      <aside className="n-panel n-ligar" role="dialog" aria-labelledby="titulo-ligar">
        <header>
          <div>
            <h2 id="titulo-ligar">{TEXTO_VOLVIO_RED}</h2>
            <p>{TEXTO_VOLVIO_APOYO}</p>
          </div>
          <button type="button" onClick={alCerrar}>Cerrar</button>
        </header>
        {!consultaOk ? <p>{TEXTO_FALLO_LISTA}</p> : null}
        {pagos.length === 0 ? <p>{TEXTO_SIN_PAGOS}</p> : null}
        {pagos.map((pago) => {
          const coinciden = pendientes.filter((pedido) => pedido.total === pago.amountCentavos)
          return (
            <article key={pago.id}>
              <strong>{pesosFijos(pago.amountCentavos)}</strong>
              <p>{horaMexico(pago.datePaid)}</p>
              {pago.pedidoId ? (
                <em>{TEXTO_LIGADO}{pago.numero ? ` · ${formatoNumero(pago.numero)}` : ""}</em>
              ) : (
                <div>
                  {coinciden.map((pedido) => (
                    <button key={pedido.id} className="boton-principal" type="button" disabled={ocupado} onClick={() => alLigar(pago.id, pedido.id)}>
                      {TEXTO_LIGAR} {formatoNumero(pedido.numero)}
                    </button>
                  ))}
                  {coinciden.length === 0 ? <p>{TEXTO_MONTO_DISTINTO}</p> : null}
                </div>
              )}
            </article>
          )
        })}
      </aside>
    </div>
  )
}

export function SeccionSinInternet({
  uid,
  db,
  functions,
  bankAccountId,
  nombre,
}: {
  uid: string
  db: Firestore
  functions: Functions
  bankAccountId: string | null | undefined
  nombre?: string | null
}) {
  const { enLinea, simular } = useModoSinInternet()
  const [qr, setQr] = useState<QrFijoGuardado | null>(() => leerQrLocal(uid))
  const [creando, setCreando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const vigente = qrVigente(qr, bankAccountId)
  const cuentaDistinta = Boolean(qr && bankAccountId && qr.bankAccountId !== bankAccountId)

  useEffect(() => {
    const refrescar = () => setQr(leerQrLocal(uid))
    window.addEventListener(EVENTO_QR, refrescar)
    return () => window.removeEventListener(EVENTO_QR, refrescar)
  }, [uid])

  useEffect(() => {
    let vivo = true
    void getDoc(doc(db, "negocios", uid, "qrFijo", "actual")).then((snap) => {
      if (!vivo || !snap.exists()) return
      const leido = leerQrGuardado(snap.data())
      if (!leido) return
      guardarQrLocal(uid, leido)
      setQr(leido)
    }).catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [db, uid])

  async function crear() {
    if (creando || !enLinea || !bankAccountId) return
    setCreando(true)
    setAviso(null)
    try {
      const resultado = await httpsCallable(functions, "crearQrFijo")({})
      const leido = leerQrGuardado(resultado.data)
      if (!leido) throw new Error("qr")
      guardarQrLocal(uid, leido)
      setQr(leido)
    } catch {
      setAviso(TEXTO_FALLO_QR_FIJO)
    } finally {
      setCreando(false)
    }
  }

  let estado: ReactNode
  if (bankAccountId === undefined) estado = <p>{TEXTO_QR_CARGANDO}</p>
  else if (bankAccountId === null) estado = <p>{TEXTO_QR_SIN_CUENTA}</p>
  else if (vigente) {
    estado = (
      <>
        <p>{TEXTO_QR_LISTO}</p>
        <BloqueQrFijo qr={vigente} nombre={nombre} />
        <div className="qr-fijo-acciones">
          <button className="boton-secundario" type="button" onClick={() => void descargarQr(vigente.qrString)}>{TEXTO_DESCARGAR_QR}</button>
          <button className="boton-secundario" type="button" onClick={imprimirQr}>{TEXTO_IMPRIMIR_QR}</button>
        </div>
      </>
    )
  } else {
    estado = (
      <>
        <p>{cuentaDistinta ? TEXTO_QR_OTRA_CUENTA : TEXTO_QR_FALTA}</p>
        <button className="boton-principal" type="button" disabled={!enLinea || creando} onClick={() => void crear()}>
          {creando ? TEXTO_CREANDO_QR : TEXTO_CREAR_QR}
        </button>
      </>
    )
  }

  return (
    <section className="ajustes-tarjeta" aria-label={TEXTO_SIN_INTERNET}>
      <h2>{TEXTO_SIN_INTERNET}</h2>
      <label className="ajustes-interruptor">
        <span>{TEXTO_SIMULAR}</span>
        <input
          type="checkbox"
          role="switch"
          checked={simular}
          onChange={(evento) => guardarSimulacion(evento.target.checked)}
        />
      </label>
      <p>{TEXTO_SIMULAR_APOYO}</p>
      <h3>{TEXTO_QR_FIJO_TITULO}</h3>
      {estado}
      {aviso ? <p className="acceso-error" role="alert">{aviso}</p> : null}
    </section>
  )
}
