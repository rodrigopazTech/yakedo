import { formatearNumero, limitarNumero, numeroCompleto, validarNumero } from "../acceso/numero.ts"
import type { ListaBancos } from "./bancos.ts"
import {
  TEXTO_CAMBIAR_METODO,
  TEXTO_CAMBIAR_NUMERO,
  TEXTO_ENVIAR_AVISO,
  TEXTO_ETIQUETA_CELULAR,
  TEXTO_MANDA_CELULAR,
  TEXTO_MANDAR_AVISO,
  TEXTO_PANEL_AVISO,
  TEXTO_REENVIAR_AVISO,
} from "./textos.ts"
import { TEXTO_VOLVER } from "../venta/dominio.ts"
import { QrCoDi } from "./qr-imagen.tsx"
import {
  vistaAyuda,
  vistaDuplicado,
  vistaEfectivoActivo,
  vistaFalloQr,
  vistaHoja,
  vistaNoEsperado,
  textoDelAviso,
  vistaQr,
  vistaVencido,
} from "./vistas.ts"
import { GiroQr, Icono } from "../venta/iconos.tsx"
import { etiquetaLibre, formatoNumero, pesos, type PedidoLeido } from "../venta/dominio.ts"
import iconoChevron from "../acceso/activos/icono-chevron.svg"
import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"

export function PantallaQr({
  numero,
  piezas,
  totalCentavos,
  creadoEn,
  venceEn,
  restanteMs,
  mismo,
  otro,
  destacados,
  detalle = null,
  qrString,
  aviso = null,
  alEnviarAviso,
  alReenviarAviso,
  alCambiarNumero,
  alVolverAviso,
  alAbrirAviso,
  alCambiarMetodo,
  alDigitos,
  alRegresar,
  alVerTicket,
  alBancos,
  alAyuda,
}: {
  numero: number
  piezas: number
  totalCentavos: number
  creadoEn: number
  venceEn: number
  restanteMs: number
  mismo: boolean
  otro: boolean
  destacados: string[]
  detalle?: string | null
  qrString: string
  aviso?: {
    digitos: string
    enviando: boolean
    cambiando: boolean
    error: string | null
    codigo: number | null
    bloqueado: boolean
    abierto: boolean
  } | null
  alEnviarAviso?: () => void
  alReenviarAviso?: () => void
  alCambiarNumero?: () => void
  alVolverAviso?: () => void
  alAbrirAviso?: () => void
  alCambiarMetodo?: () => void
  alDigitos?: (digitos: string) => void
  alRegresar: () => void
  alVerTicket: () => void
  alBancos: () => void
  alAyuda: () => void
}) {
  const vista = vistaQr({ numero, piezas, totalCentavos, creadoEn, venceEn, restanteMs, mismo, otro, destacados, detalle })
  const avance = Math.max(0, Math.min(100, (restanteMs / 360_000) * 100))
  const hayCodigo = aviso?.codigo != null
  const avisoActivo = hayCodigo && !aviso?.cambiando
  const captura = aviso != null && !avisoActivo && (aviso.abierto || aviso.cambiando)
  const incompleto = captura && aviso.digitos.length > 0 && !numeroCompleto(aviso.digitos)
  const cambiarMetodo = (
    <button className="n-aviso-cambiar" type="button" disabled={aviso?.enviando} onClick={alCambiarMetodo}>
      {TEXTO_CAMBIAR_METODO}
    </button>
  )
  return (
    <main className="n-qr">
      <EncabezadoMovil
        titulo={vista.titulo}
        subtitulo={vista.subtitulo}
        alRegresar={alRegresar}
        accion={
          <button className="boton-regresar n-qr-ver-ticket" type="button" onClick={alVerTicket}>
            {vista.verTicket}
          </button>
        }
      />
      <div className="n-qr-cuerpo">
        <section className="n-qr-principal">
          <p className="n-total-cobrar"><span>{vista.totalEtiqueta}</span><strong>{vista.total}</strong></p>
          {hayCodigo ? (
            <p className="n-aviso-llego">{textoDelAviso(aviso.codigo ?? 0, totalCentavos)}</p>
          ) : qrString ? (
            <QrCoDi valor={qrString} />
          ) : captura ? (
            <p className="n-aviso-llego">{TEXTO_MANDA_CELULAR}</p>
          ) : (
            <div className="n-qr-hueco" role="status">
              <GiroQr tamano={80} />
              <strong>Generando QR…</strong>
              <span>Esto tarda unos segundos.</span>
            </div>
          )}
          {hayCodigo || qrString || !captura ? (
            <div className={hayCodigo || qrString ? "n-reloj" : "n-reloj n-qr-atenuado"} aria-live="polite">
              <strong>{vista.reloj}</strong>
              <span> para pagar · vence {vista.vence}</span>
              <i style={{ width: `${avance}%` }} />
            </div>
          ) : null}
        </section>
        <aside className={hayCodigo || qrString || captura ? "n-qr-guia" : "n-qr-guia n-qr-atenuado"}>
          {avisoActivo ? (
            <div className="n-aviso-panel">
              <button className="boton-principal" type="button" disabled={aviso.enviando} onClick={alReenviarAviso}>{TEXTO_REENVIAR_AVISO}</button>
              <button className="n-qr-enlace" type="button" onClick={alCambiarNumero}>{TEXTO_CAMBIAR_NUMERO}</button>
              {cambiarMetodo}
              {aviso.error ? <p className="n-qr-advierte">{aviso.error}</p> : null}
              <p className="n-qr-advierte">{vista.advertencia}</p>
            </div>
          ) : (
            <>
              {!hayCodigo && qrString ? (
                <>
                  <p className="n-qr-linea">{vista.linea}</p>
                  <button className="n-qr-enlace n-bancos-enlace" type="button" onClick={alBancos}>{vista.bancos}</button>
                  {!captura && aviso ? (
                    <button className="n-aviso-enlace" type="button" onClick={alAbrirAviso}>{TEXTO_MANDAR_AVISO}</button>
                  ) : null}
                  <p className="n-qr-indica">{vista.indicacion}</p>
                  {vista.mismo ? <p className="n-qr-nota">{vista.mismo}</p> : null}
                  {vista.otro ? <p className="n-qr-nota">{vista.otro}</p> : null}
                  <p className="n-qr-advierte">{vista.advertencia}</p>
                  <button className="n-qr-enlace n-ayuda-fila" type="button" onClick={alAyuda}>
                    <Icono nombre="ayuda" />
                    <span>{vista.ayuda}</span>
                    <img className="n-ayuda-chevron" src={iconoChevron} alt="" width={20} height={20} />
                  </button>
                </>
              ) : null}
              {captura && aviso ? (
                <form className="n-aviso-panel" onSubmit={(evento) => { evento.preventDefault(); alEnviarAviso?.() }}>
                  {qrString || aviso.cambiando ? (
                    <>
                      <strong>{TEXTO_PANEL_AVISO}</strong>
                      <p>{TEXTO_MANDA_CELULAR}</p>
                    </>
                  ) : null}
                  <label className="acceso-campo">
                    {TEXTO_ETIQUETA_CELULAR}
                    <span className="acceso-entrada">
                      <span className="acceso-prefijo">+52</span>
                      <input
                        inputMode="numeric"
                        autoComplete="tel"
                        value={formatearNumero(aviso.digitos)}
                        aria-invalid={incompleto}
                        onChange={(evento) => alDigitos?.(limitarNumero(evento.target.value))}
                      />
                    </span>
                  </label>
                  {incompleto ? <p className="n-qr-advierte">{validarNumero(aviso.digitos)}</p> : null}
                  {aviso.error ? <p className="n-qr-advierte">{aviso.error}</p> : null}
                  <button className="boton-principal" type="submit" disabled={!numeroCompleto(aviso.digitos) || aviso.enviando || aviso.bloqueado}>{TEXTO_ENVIAR_AVISO}</button>
                  {cambiarMetodo}
                  {aviso.cambiando ? <button className="n-qr-enlace" type="button" onClick={alVolverAviso}>{TEXTO_VOLVER}</button> : null}
                </form>
              ) : null}
            </>
          )}
        </aside>
      </div>
    </main>
  )
}

export function PantallaVencido({
  numero,
  totalCentavos,
  alCarrito,
  alOtra,
  alEfectivo,
}: {
  numero: number
  totalCentavos: number
  alCarrito: () => void
  alOtra: () => void
  alEfectivo: () => void
}) {
  const vista = vistaVencido(totalCentavos, numero)
  return (
    <main className="n-qr n-vencido">
      <EncabezadoMovil titulo={vista.titulo} subtitulo={vista.subtitulo} etiqueta={vista.regresar} sinFlecha alRegresar={alCarrito} />
      <span className="n-alerta" aria-hidden="true">!</span>
      <h2>{vista.vencido}</h2>
      <p>{vista.apoyo}</p>
      <p className="n-reloj n-reloj-rojo"><strong>{vista.reloj}</strong> <span>{vista.chip}</span></p>
      <button className="boton-principal" type="button" onClick={alOtra}>{vista.otra}</button>
      <button className="boton-secundario" type="button" onClick={alEfectivo}>{vista.efectivo}</button>
      <small>{vista.aviso}</small>
    </main>
  )
}

export function HojaBancos({
  lista,
  alCerrar,
  alEfectivo,
}: {
  lista: ListaBancos
  alCerrar: () => void
  alEfectivo?: () => void
}) {
  const vista = vistaHoja(lista)
  return (
    <div className="n-velo">
      <aside className="n-hoja" role="dialog" aria-labelledby="titulo-bancos">
        <header>
          <h2 id="titulo-bancos">{vista.titulo}</h2>
          <button type="button" aria-label="Cerrar" onClick={alCerrar}>×</button>
        </header>
        <p>{vista.intro}</p>
        <ul className="n-bancos">
          {vista.bancos.map((banco) => <li key={banco}>{banco}</li>)}
          <li className="n-bancos-mas">{vista.otras}</li>
        </ul>
        <p className="n-bancos-aviso">{vista.aviso}</p>
        <footer>
          <small>{vista.pie}</small>
          {alEfectivo && <button className="boton-secundario" type="button" onClick={alEfectivo}>{vista.efectivo}</button>}
        </footer>
      </aside>
    </div>
  )
}

export function DialogoAyuda({
  restanteMs,
  venceEn,
  alEfectivo,
  alVolver,
}: {
  restanteMs: number
  venceEn: number
  alEfectivo: () => void
  alVolver: () => void
}) {
  const vista = vistaAyuda(restanteMs, venceEn)
  return (
    <div className="n-velo">
      <div className="n-dialogo n-dialogo-largo" role="dialog" aria-labelledby="titulo-ayuda-banco">
        <span className="n-alerta" aria-hidden="true">!</span>
        <h2 id="titulo-ayuda-banco">{vista.titulo}</h2>
        <p>{vista.intro}</p>
        <p className="n-reloj"><span>{vista.sigue}</span></p>
        <ol>
          {vista.pasos.map((paso) => <li key={paso}>{paso}</li>)}
        </ol>
        <p>{vista.nota}</p>
        <button className="boton-secundario" type="button" onClick={alEfectivo}>{vista.efectivo}</button>
        <button className="boton-principal" type="button" onClick={alVolver}>{vista.volver}</button>
      </div>
    </div>
  )
}

export function DialogoEfectivoActivo({
  restanteMs,
  venceEn,
  queEs,
  aviso = false,
  alQueEs,
  alSeguir,
  alConfirmar,
}: {
  restanteMs: number
  venceEn: number
  queEs: boolean
  aviso?: boolean
  alQueEs: () => void
  alSeguir: () => void
  alConfirmar: () => void
}) {
  const vista = vistaEfectivoActivo(restanteMs, venceEn, aviso)
  return (
    <div className="n-velo">
      <div className="n-dialogo" role="dialog" aria-labelledby="titulo-qr-activo">
        <h2 id="titulo-qr-activo">{vista.titulo}</h2>
        <p>{vista.frase}</p>
        <button className="n-qr-enlace" type="button" onClick={alQueEs}>{vista.queEs}</button>
        {queEs ? (
          <ul>
            {vista.explicacion.map((linea) => <li key={linea}>{linea}</li>)}
          </ul>
        ) : null}
        <p className="n-reloj"><span>{vista.vence}</span></p>
        <button className="boton-secundario" type="button" onClick={alConfirmar}>{vista.si}</button>
        <button className="boton-principal" type="button" onClick={alSeguir}>{vista.seguir}</button>
      </div>
    </div>
  )
}

export function DialogoNoEsperado({
  numero,
  monto,
  alVer,
  alCerrar,
}: {
  numero: number
  monto: number
  alVer: () => void
  alCerrar: () => void
}) {
  const vista = vistaNoEsperado(numero, monto)
  return (
    // UI PROVISIONAL: falta en Figma el aviso de pago no esperado.
    <div className="n-velo">
      <div className="n-dialogo" role="dialog" aria-labelledby="titulo-no-esperado">
        <h2 id="titulo-no-esperado">{vista.titulo}</h2>
        <p>{vista.apoyo}</p>
        <button className="boton-principal" type="button" onClick={alVer}>{vista.ver}</button>
        <button className="boton-secundario" type="button" onClick={alCerrar}>{vista.entendido}</button>
      </div>
    </div>
  )
}

export function DialogoDuplicado({ alCerrar }: { alCerrar: () => void }) {
  const vista = vistaDuplicado()
  return (
    // UI PROVISIONAL: falta en Figma el aviso de pago duplicado.
    <div className="n-velo">
      <div className="n-dialogo" role="dialog" aria-labelledby="titulo-duplicado">
        <h2 id="titulo-duplicado">{vista.titulo}</h2>
        <p>{vista.apoyo}</p>
        <button className="boton-principal" type="button" onClick={alCerrar}>{vista.entendido}</button>
      </div>
    </div>
  )
}

export function DialogoFalloQr({ alReintentar, alEfectivo }: { alReintentar: () => void; alEfectivo: () => void }) {
  const vista = vistaFalloQr()
  return (
    // UI PROVISIONAL: falta en Figma el fallo al crear el cobro.
    <div className="n-velo">
      <div className="n-dialogo" role="dialog">
        <h2>{vista.titulo}</h2>
        <p>{vista.apoyo}</p>
        <button className="boton-principal" type="button" onClick={alReintentar}>{vista.reintentar}</button>
        <button className="boton-secundario" type="button" onClick={alEfectivo}>{vista.efectivo}</button>
      </div>
    </div>
  )
}

export function HojaTicket({ pedido, alCerrar }: { pedido: PedidoLeido; alCerrar: () => void }) {
  return (
    // UI PROVISIONAL: falta en Figma el ticket abierto sobre el QR.
    <div className="n-velo">
      <aside className="n-hoja" role="dialog" aria-labelledby="titulo-ver-ticket">
        <header>
          <h2 id="titulo-ver-ticket">Ticket {formatoNumero(pedido.numero)}</h2>
          <button type="button" aria-label="Cerrar" onClick={alCerrar}>×</button>
        </header>
        <ul>
          {pedido.tipo === "libre" ? (
            <li>
              {etiquetaLibre(pedido.concepto)} <strong>{pesos(pedido.total)}</strong>
            </li>
          ) : (
            pedido.items.map((item) => (
              <li key={`${item.nombre}-${item.precioCentavos}`}>
                {item.cantidad}× {item.nombre} <strong>{pesos(item.precioCentavos * item.cantidad)}</strong>
              </li>
            ))
          )}
        </ul>
        <p><span>Total</span> <strong>{pesos(pedido.total)}</strong></p>
      </aside>
    </div>
  )
}
