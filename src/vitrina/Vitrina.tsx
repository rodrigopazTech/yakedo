import { useState } from "react"
import logo from "../acceso/activos/logo-yakedo.svg"
import marca from "../acceso/activos/icono-yakedo.svg"
import { LISTA_INICIAL } from "../cobro/bancos.ts"
import { DividirMonto, PagoDividido } from "../cobro/cuenta-dividida.tsx"
import type { QrListo } from "../cobro/operaciones.ts"
import { DialogoAyuda, PantallaQr, PantallaVencido } from "../cobro/pantallas.tsx"
import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"
import {
  ATAJOS_EFECTIVO,
  TEXTO_CODI_AYUDA,
  TEXTO_CONFIRMAR_HISTORIAL,
  TEXTO_DETALLE_COBRO,
  TEXTO_EFECTIVO_AYUDA,
  TEXTO_NUEVA_VENTA,
  TEXTO_SIN_COMISION,
  TEXTO_YA_QUEDO,
  etiquetaConfirmarEfectivo,
  pesos,
  pesosFijos,
  regresoEn,
} from "../venta/dominio.ts"
import { GiroQr, Icono } from "../venta/iconos.tsx"

const PANTALLAS = [
  "catalogo", "ticket", "metodo", "generando", "qr", "ayuda", "vencido", "yaquedo", "efectivo",
  "dividir", "dividir-productos", "partes-generando", "partes-activo", "partes-pagado", "partes-bloqueado",
  "historial", "historial-detalle",
] as const
type Pantalla = (typeof PANTALLAS)[number]

const PRODUCTOS = [
  ["Café americano", 3500, 2],
  ["Capuchino", 4500, 0],
  ["Latte frío", 5000, 0],
  ["Champurrado", 2800, 0],
  ["Tamal verde", 2200, 1],
  ["Tamal de rajas", 2200, 0],
  ["Gordita de chicharrón", 3000, 1],
  ["Gordita de queso", 2800, 0],
] as const

function pantallaPedida(): Pantalla {
  const nombre = new URLSearchParams(window.location.search).get("pantalla")
  return PANTALLAS.includes(nombre as Pantalla) ? (nombre as Pantalla) : "catalogo"
}

export function Vitrina() {
  const [pantalla, setPantalla] = useState<Pantalla>(pantallaPedida)
  return (
    <div className={pantalla === "ticket" ? "n-app n-ticket-abierto" : "n-app"} data-pantalla={pantalla}>
      {pantalla === "catalogo" || pantalla === "ticket" ? <Catalogo ticket={pantalla === "ticket"} /> : null}
      {pantalla === "metodo" || pantalla === "generando" ? <Metodo generando={pantalla === "generando"} /> : null}
      {pantalla === "qr" || pantalla === "ayuda" ? <Qr ayuda={pantalla === "ayuda"} /> : null}
      {pantalla === "vencido" ? (
        <PantallaVencido numero={43} totalCentavos={12200} alCarrito={() => setPantalla("ticket")} alOtra={() => setPantalla("generando")} alEfectivo={() => setPantalla("efectivo")} />
      ) : null}
      {pantalla === "yaquedo" ? <YaQuedo /> : null}
      {pantalla === "efectivo" ? <Efectivo /> : null}
      {pantalla === "dividir" || pantalla === "dividir-productos" ? <Dividir inicio={pantalla === "dividir-productos" ? "producto" : "monto"} /> : null}
      {pantalla === "partes-generando" || pantalla === "partes-activo" || pantalla === "partes-pagado" || pantalla === "partes-bloqueado" ? (
        <Partes modo={pantalla} />
      ) : null}
      {pantalla === "historial" || pantalla === "historial-detalle" ? <Historial detalle={pantalla === "historial-detalle"} /> : null}
    </div>
  )
}

function Catalogo({ ticket }: { ticket: boolean }) {
  return (
    <div className="n-venta">
      <section className="n-catalogo" data-ticket={ticket ? "abierto" : "cerrado"}>
        <header className="n-barra">
          <img className="n-logo" src={logo} alt="yakedo" width={117} height={32} />
          <div className="n-negocio n-solo-tablet">
            <strong>La Esquina</strong>
            <span>sábado 5 de diciembre</span>
          </div>
          <button className="n-pendientes" type="button">
            <Icono nombre="reloj" />
            Pendientes
            <em>2</em>
          </button>
          <button className="n-icono" type="button" aria-label="Buscar">
            <Icono nombre="buscar" />
          </button>
          <button className="n-boton-historial" type="button">
            <Icono nombre="historial" />
            Historial
          </button>
          <button className="n-icono" type="button" aria-label="Ajustes">
            <Icono nombre="ajustes" tamano={24} />
          </button>
        </header>
        <div className="n-accesos">
          <button className="n-acceso" type="button">Pendientes<em>2</em></button>
          <button className="n-acceso" type="button">Historial</button>
          <button className="n-acceso" type="button">Cobro libre</button>
        </div>
        <div className="n-chips">
          {["Café", "Bebidas", "Tamales", "Gorditas", "Crepas", "Pan dulce"].map((nombre, indice) => (
            <button key={nombre} className={indice === 0 ? "n-chip n-chip-activa" : "n-chip"} type="button">
              <span>{nombre.slice(0, 2)}</span>
              {nombre}
            </button>
          ))}
        </div>
        <div className="n-grid">
          {PRODUCTOS.map(([nombre, precio, cantidad]) => (
            <button key={nombre} className={cantidad > 0 ? "n-tarjeta n-tarjeta-en" : "n-tarjeta"} type="button">
              <span className="n-iniciales">{nombre.slice(0, 1)}</span>
              {cantidad > 0 ? <em className="n-badge">{cantidad}</em> : null}
              <strong>{nombre}</strong>
              <span>{pesos(precio)}</span>
            </button>
          ))}
        </div>
        <div className="n-pie-venta">
          <button className="n-pie-resumen" type="button">
            <span>4 productos · Ver ticket</span>
            <strong>$122</strong>
          </button>
          <button className="boton-principal" type="button">Cobrar $122</button>
        </div>
      </section>
      <aside className="n-ticket">
        <EncabezadoMovil
          clase=""
          titulo="Ticket actual"
          subtitulo="4 productos"
          alRegresar={() => undefined}
          accion={<button className="n-vaciar" type="button">Vaciar</button>}
        />
        <ul>
          {[["Café americano", 3500, 2], ["Tamal verde", 2200, 1], ["Gordita de chicharrón", 3000, 1]].map(([nombre, precio, cantidad]) => (
            <li key={String(nombre)}>
              <span className="n-iniciales n-iniciales-chica">{String(nombre).slice(0, 1)}</span>
              <div>
                <p><span>{nombre}</span><strong>{pesos(Number(precio) * Number(cantidad))}</strong></p>
                <p>
                  <small>{pesos(Number(precio))} c/u</small>
                  <span className="n-paso">
                    <button type="button" aria-label="Quitar uno"><Icono nombre="menos" /></button>
                    {cantidad}
                    <button type="button" aria-label="Sumar uno"><Icono nombre="mas" /></button>
                  </span>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="div-acciones">
          <button type="button">Dividir cuenta</button>
          <button type="button">Cobro libre</button>
        </div>
        <footer>
          <span>Total</span>
          <strong>$122</strong>
          <button className="boton-principal" type="button">Cobrar $122</button>
        </footer>
      </aside>
    </div>
  )
}

function Metodo({ generando }: { generando: boolean }) {
  return (
    <main className="n-cobrar">
      <EncabezadoMovil
        titulo="Cobrar"
        subtitulo="Ticket #0043 · 4 productos"
        etiqueta="Regresar al ticket"
        alRegresar={() => undefined}
        accion={<button className="n-icono n-ajustes-cobro" type="button" aria-label="Ajustes"><Icono nombre="ajustes" tamano={24} /></button>}
      />
      <p className="n-total-cobrar"><span>Total a cobrar</span><strong>$122.00</strong></p>
      <div className="n-metodos">
        <button className={generando ? "n-metodo n-metodo-espera" : "n-metodo"} type="button">
          <span className="n-metodo-icono"><Icono nombre="billete" tamano={40} /></span>
          <strong>Efectivo</strong>
          <span>{TEXTO_EFECTIVO_AYUDA}</span>
        </button>
        <button className={generando ? "n-metodo n-metodo-codi n-metodo-codi-carga" : "n-metodo n-metodo-codi"} type="button">
          <span className="n-metodo-tope">
            <span className="n-metodo-icono">
              {generando ? <GiroQr tamano={48} tono="blanco" /> : <Icono nombre="qr" tamano={40} />}
            </span>
            <em>{TEXTO_SIN_COMISION}</em>
          </span>
          <strong>CoDi</strong>
          <span>{generando ? "Generando QR…" : TEXTO_CODI_AYUDA}</span>
        </button>
      </div>
    </main>
  )
}

function Qr({ ayuda }: { ayuda: boolean }) {
  return (
    <>
      <PantallaQr
        numero={43}
        piezas={4}
        totalCentavos={12200}
        creadoEn={Date.parse("2026-12-05T18:41:00.000Z")}
        venceEn={Date.parse("2026-12-05T18:47:00.000Z")}
        restanteMs={220_000}
        mismo={false}
        otro={false}
        destacados={LISTA_INICIAL.destacados}
        qrString="yakedo-codi-ticket-0043"
        aviso={{ digitos: "", enviando: false, cambiando: false, error: null, codigo: null, bloqueado: false, abierto: false }}
        alRegresar={() => undefined}
        alVerTicket={() => undefined}
        alBancos={() => undefined}
        alAyuda={() => undefined}
      />
      {ayuda ? (
        <DialogoAyuda
          restanteMs={220_000}
          venceEn={Date.parse("2026-12-05T18:47:00.000Z")}
          alEfectivo={() => undefined}
          alVolver={() => undefined}
        />
      ) : null}
    </>
  )
}

function YaQuedo() {
  return (
    <main className="n-yaquedo">
      <img className="n-yaquedo-marca" src={marca} alt="" width={128} height={128} />
      <h1>{TEXTO_YA_QUEDO}</h1>
      <p className="n-monto-grande">{pesosFijos(12200)}</p>
      <p className="n-yaquedo-detalle">{TEXTO_DETALLE_COBRO}</p>
      <button className="boton-principal" type="button">
        <Icono nombre="mas" tamano={26} />
        {TEXTO_NUEVA_VENTA}
      </button>
      <small>{regresoEn(5)}</small>
    </main>
  )
}

function Efectivo() {
  return (
    <main className="n-efectivo">
      <section>
        <EncabezadoMovil titulo="Cobro en efectivo" subtitulo="Ticket #0043 · Total $122.00" alRegresar={() => undefined} />
        <h2>¿Cuánto te dio el cliente?</h2>
        <p className="n-monto">$200 <small>MXN</small></p>
        <div className="n-atajos">
          {ATAJOS_EFECTIVO.map((atajo) => <button key={atajo.id} type="button">{atajo.etiqueta}</button>)}
        </div>
        <div className="n-teclado">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "borrar"].map((tecla) => (
            <button key={tecla} type="button">{tecla === "borrar" ? <Icono nombre="borrar" tamano={26} /> : tecla}</button>
          ))}
        </div>
      </section>
      <aside>
        <p><span>Total</span><strong>$122.00</strong></p>
        <p><span>Recibido</span><strong>$200.00</strong></p>
        <div className="n-cambio">
          <span>Cambio a entregar</span>
          <strong>$78.00</strong>
        </div>
        <small>{TEXTO_CONFIRMAR_HISTORIAL}</small>
        <button className="boton-principal" type="button">{etiquetaConfirmarEfectivo(12200)}</button>
      </aside>
    </main>
  )
}

const LINEAS = [
  { nombre: "Café americano", precioCentavos: 3500, cantidad: 2 },
  { nombre: "Tamal verde", precioCentavos: 2200, cantidad: 1 },
  { nombre: "Gordita de chicharrón", precioCentavos: 3000, cantidad: 1 },
]

function Dividir({ inicio }: { inicio: "monto" | "producto" }) {
  return (
    <DividirMonto
      total={12200}
      productos={4}
      lineas={LINEAS}
      detalle="Ticket #0043 · 4 productos"
      modoInicial={inicio}
      volver={() => undefined}
      empezar={async () => undefined}
    />
  )
}

function qrDe(parte: number): QrListo {
  const ahora = Date.now()
  return {
    cobroId: `parte-${parte}`,
    codiQrId: "",
    qrString: "yakedo-codi-ticket-0043",
    creadoEn: ahora,
    venceEn: ahora + 220_000,
    horaServidor: ahora,
    otroCobro: false,
    total: parte === 2 ? 4066 : 4067,
    numero: 43,
  }
}

function Partes({ modo }: { modo: "partes-generando" | "partes-activo" | "partes-pagado" | "partes-bloqueado" }) {
  const montos = [4067, 4067, 4066]
  return (
    <PagoDividido
      numero={43}
      total={12200}
      montos={montos}
      confirmadas={modo === "partes-pagado" ? [{ monto: 4067, datePaid: Date.now() - 60_000, transactionId: "banco", parte: 0 }] : []}
      detalle="Ticket #0043 · $122.00"
      preparar={modo !== "partes-bloqueado"}
      volver={() => undefined}
      bancos={() => undefined}
      vencer={async () => ({ estado: "vencido" })}
      generar={(parte) => (modo === "partes-generando" ? new Promise<QrListo>(() => undefined) : Promise.resolve(qrDe(parte)))}
      alUnSoloPago={() => undefined}
    />
  )
}

function Historial({ detalle }: { detalle: boolean }) {
  const filas = [
    ["11:22", "Ticket #0043", "2× Café americano", "$70", "Pagado"],
    ["11:05", "Ticket #0042", "1× Tamal verde", "$22", "Pagado"],
    ["10:41", "Ticket #0041", "1× Gordita de chicharrón", "$30", "Pagado en efectivo"],
  ]
  return (
    <main className="n-historial">
      <section>
        <EncabezadoMovil titulo="Historial" subtitulo="Cafetería La Esquina" etiqueta="Catálogo" alRegresar={() => undefined} />
        <div className="n-fechas">
          {["Hoy", "Ayer", "Sáb 14", "Vie 13"].map((dia, indice) => (
            <button key={dia} type="button" aria-pressed={indice === 0}>{dia}</button>
          ))}
          <label>
            Elegir fecha
            <input type="date" readOnly value="2026-12-05" />
          </label>
        </div>
        <div className="n-metricas">
          <article><span>Vendido hoy</span><strong>$324</strong><small>4 tickets</small></article>
          <article><span>CoDi</span><strong>$217</strong><small>2 pagos</small></article>
          <article><span>Efectivo cobrado hoy</span><strong>$107</strong><small>2 pagos</small></article>
          <article><span>Pendiente</span><strong>$0</strong><small>0 pedidos · no suma</small></article>
        </div>
        <h2>Hoy · sábado 5 de diciembre</h2>
        <ul className="n-tickets">
          {filas.map(([hora, ticket, resumen, monto, estado]) => (
            <li key={ticket}>
              <button type="button" aria-pressed={detalle && ticket === "Ticket #0043"}>
                <span>{hora}</span>
                <span><strong>{ticket}</strong><small>{resumen}</small></span>
                <em>CoDi</em>
                <strong>{monto}</strong>
                <em data-estado="Pagado">{estado}</em>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {detalle ? (
        <aside className="n-detalle">
          <EncabezadoMovil titulo="Historial" subtitulo="Cafetería La Esquina" etiqueta="Historial" alRegresar={() => undefined} />
          <header>
            <h2>Ticket #0037</h2>
            <em data-estado="Pagado">Pagado</em>
          </header>
          <p>Lun 16 nov · 11:22 · Pagado con CoDi a las 11:31</p>
          <ul>
            <li><span>1×</span><span>Capuchino</span><strong>$45</strong></li>
          </ul>
          <p className="n-detalle-total"><span>Total</span><strong>$45.00</strong></p>
          <div>
            <h3>Intentos de cobro</h3>
            <ul>
              <li>
                <span>11:22</span>
                <span>QR en pantalla</span>
                <span className="n-intento-tablet">Venció 11:28</span>
                <span className="n-intento-movil">11:28</span>
                <em className="n-intento-tablet">Pendiente</em>
                <em className="n-intento-movil">Venció</em>
              </li>
              <li>
                <span>11:28</span>
                <span>QR en pantalla</span>
                <span className="n-intento-tablet">Pagado 11:31</span>
                <span className="n-intento-movil">11:31</span>
                <em className="n-intento-tablet">Pagado</em>
                <em className="n-intento-movil">Pagado</em>
              </li>
            </ul>
          </div>
        </aside>
      ) : null}
    </main>
  )
}
