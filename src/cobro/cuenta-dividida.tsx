import { useEffect, useRef, useState } from "react"
import { formatoNumero, horaMexico, pesosFijos, reloj } from "../venta/dominio.ts"
import { Icono } from "../venta/iconos.tsx"
import marca from "../acceso/activos/icono-yakedo.svg"
import ayuda from "../negocio/activos/icono-ayuda.svg"
import iconoReloj from "../negocio/activos/icono-reloj.svg"
import regresar from "../acceso/activos/icono-regresar.svg"
import { repartoIgual, repartoValido, type PartePagada } from "./division.ts"
import { QrCoDi } from "./qr-imagen.tsx"
import { LISTA_INICIAL, lineaBancos } from "./bancos.ts"
import { TEXTO_INDICACION } from "./vistas.ts"
import type { QrListo } from "./operaciones.ts"

function Encabezado({ titulo, detalle, volver }: { titulo: string; detalle: string; volver: () => void }) {
  return (
    <header className="div-encabezado">
      <button className="boton-regresar" onClick={volver}>
        <img src={regresar} alt="" width="22" />
        Ticket
      </button>
      <div>
        <h1>{titulo}</h1>
        <p>{detalle}</p>
      </div>
    </header>
  )
}

export function DividirMonto({
  total,
  productos,
  volver,
  empezar,
}: {
  total: number
  productos: number
  volver: () => void
  empezar: (montos: number[]) => Promise<void>
}) {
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
  return (
    <main className="div-pantalla">
      <section>
        <Encabezado
          titulo="Dividir cuenta"
          detalle={`Ticket actual · ${productos} productos`}
          volver={volver}
        />
        <div className="div-forma">
          <strong className="div-modo">Por monto</strong>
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
                disabled={textos.length >= total}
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

interface Division {
  numero: number
  total: number
  montos: number[]
  confirmadas: PartePagada[]
}

export function TicketConsolidado({
  numero,
  total,
  montos,
  confirmadas,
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
        {montos.map((m, i) => (
          <div className="div-recibo" key={i}>
            <span>Pago {i + 1}</span>
            <small>{horaMexico(confirmadas[i].datePaid)}</small>
            <em>CoDi</em>
            <b>{pesosFijos(m)}</b>
          </div>
        ))}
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
  generar: () => Promise<QrListo>
  vencer: (id: string) => Promise<{ estado: string }>
}

export function PagoDividido({
  numero,
  total,
  montos,
  confirmadas,
  volver,
  bancos,
  generar,
  vencer,
}: Division &
  OperacionesParte & {
    volver: () => void
    bancos: () => void
  }) {
  const { qr, restante, error, reintentar } = useIntentoParte(generar, vencer)
  const estado = error || (!qr ? "Generando QR…" : restante > 0 ? "QR en pantalla" : "Consultando el pago…")
  const indice = confirmadas.length
  return (
    <main className="div-pantalla">
      <section>
        <Encabezado
          titulo="Cuenta dividida"
          detalle={`Ticket ${formatoNumero(numero)} · ${pesosFijos(total)}`}
          volver={volver}
        />
        <div className="div-centro">
          <strong>
            {indice} de {montos.length} pagado{indice > 1 ? "s" : ""}
          </strong>
          <div className="div-progreso">
            {montos.map((_, i) => (
              <i key={i} data-estado={i < indice ? "pagado" : i === indice ? "actual" : ""} />
            ))}
          </div>
          <b>
            Pago {indice + 1} de {montos.length}
          </b>
          <h2 className="div-total">{pesosFijos(montos[indice])}</h2>
          {error ? (
            <div role="alert">
              <h2>{error}</h2>
              <button className="boton-secundario" onClick={reintentar}>
                Reintentar pago {indice + 1}
              </button>
            </div>
          ) : qr && restante > 0 ? (
            <>
              <QrCoDi key={qr.cobroId} valor={qr.qrString} />
              <div className="div-reloj">
                <div>
                  <img src={iconoReloj} alt="" width="28" />
                  <strong>{reloj(restante)}</strong> para el pago {indice + 1}
                </div>
                <progress aria-label="Tiempo restante" value={restante} max={qr.venceEn - qr.creadoEn} />
              </div>
            </>
          ) : (
            <p role="status">{estado}</p>
          )}
          <b>{lineaBancos(LISTA_INICIAL.destacados)}</b>
          <button className="n-vaciar" onClick={bancos}>
            <img src={ayuda} alt="" width="20" /> ¿Qué bancos sirven?
          </button>
          <p>{TEXTO_INDICACION}</p>
        </div>
      </section>
      <aside>
        <h2>Pagos</h2>
        {montos.map((m, i) => (
          <div className="div-parte" data-actual={i === indice} key={i}>
            <div>
              <strong>
                Pago {i + 1} · {pesosFijos(m)}
              </strong>
              <small>
                {i < indice
                  ? `CoDi · ${horaMexico(confirmadas[i].datePaid)}`
                  : i === indice
                    ? estado
                    : "Sigue después"}
              </small>
            </div>
            <em data-pagado={i < indice}>{i < indice ? "Pagado" : "Pendiente"}</em>
          </div>
        ))}
        <p className="div-fila">
          Faltan <strong>{pesosFijos(montos.slice(indice).reduce((s, m) => s + m, 0))}</strong>
        </p>
      </aside>
    </main>
  )
}

/** La suscripción al pedido desmonta este intento al confirmarse la parte. */
function useIntentoParte(generar: OperacionesParte["generar"], vencer: OperacionesParte["vencer"]) {
  const [intento, reintentar] = useState(0)
  const [qr, guardar] = useState<QrListo | null>(null)
  const [error, fallo] = useState("")
  const [restante, actualizar] = useState(0)
  const solicitud = useRef<{ intento: number; promesa: Promise<QrListo> } | null>(null)
  useEffect(() => {
    let vivo = true
    let timer: number | undefined
    if (solicitud.current?.intento !== intento) solicitud.current = { intento, promesa: generar() }
    solicitud.current.promesa
      .then((q) => {
        if (!vivo) return
        guardar(q)
        const inicio = Date.now()
        const tick = () => {
          const queda = q.venceEn - q.horaServidor - (Date.now() - inicio)
          actualizar(Math.max(0, queda))
          if (queda > 0) return
          clearInterval(timer)
          void vencer(q.cobroId)
            .then((r) => {
              if (vivo && r.estado !== "pagado") fallo("El cobro venció")
            })
            .catch(() => {
              if (vivo) fallo("No se pudo consultar el pago")
            })
        }
        timer = window.setInterval(tick, 500)
        tick()
      })
      .catch(() => {
        if (vivo) fallo("No se pudo crear el cobro")
      })
    return () => {
      vivo = false
      clearInterval(timer)
    }
  }, [intento, generar, vencer])
  return {
    qr,
    restante,
    error,
    reintentar: () => {
      guardar(null)
      fallo("")
      reintentar(intento + 1)
    },
  }
}
