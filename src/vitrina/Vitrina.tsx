import { useEffect, useRef, useState } from "react"
import logo from "../acceso/activos/logo-yakedo.svg"
import marca from "../acceso/activos/icono-yakedo.svg"
import { LISTA_INICIAL } from "../cobro/bancos.ts"
import { DividirMonto, PagoDividido } from "../cobro/cuenta-dividida.tsx"
import type { QrListo } from "../cobro/operaciones.ts"
import { QrEnTicket } from "../cobro/pantalla-sin-internet.tsx"
import { TEXTO_NO_CONFIRMA } from "../cobro/textos.ts"
import { DialogoAyuda, PantallaQr, PantallaVencido } from "../cobro/pantallas.tsx"
import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"
import { PantallaAjustes } from "../acceso/pantallas.tsx"
import { PantallaCobroLibre } from "../venta/pantalla-libre.tsx"
import { Teclado } from "../venta/teclado.tsx"
import { TarjetaPendiente } from "../venta/pendiente.tsx"
import { Detalle } from "../venta/Nucleo.tsx"
import {
  ATAJOS_EFECTIVO,
  TEXTO_CODI_AYUDA,
  TEXTO_CONFIRMAR_HISTORIAL,
  TEXTO_AGOTADO,
  TEXTO_AGOTADO_AYUDA,
  TEXTO_EFECTIVO_AYUDA,
  TEXTO_NUEVA_VENTA,
  TEXTO_PENDIENTES_APOYO,
  TEXTO_SIN_COMISION,
  TEXTO_YA_QUEDO,
  detalleCobroListo,
  etiquetaConfirmarEfectivo,
  filtrarPorNombre,
  pesos,
  pesosFijos,
  regresoEn,
  vistaCobroLibre,
  type PedidoLeido,
} from "../venta/dominio.ts"
import { AvisoError } from "../venta/aviso-error.tsx"
import { GiroQr, Icono } from "../venta/iconos.tsx"

const PANTALLAS = [
  "catalogo", "ticket", "metodo", "generando", "qr", "ayuda", "vencido", "yaquedo", "efectivo",
  "dividir", "dividir-productos", "partes-generando", "partes-activo", "partes-pagado", "partes-bloqueado",
  "historial", "historial-detalle", "historial-cobro", "libre", "pendientes", "pendientes-muchos", "ajustes", "editar", "producto", "categoria", "aviso", "buscar", "ticket-vacio",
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
  const [errorVisible, setErrorVisible] = useState(() => new URLSearchParams(window.location.search).get("error") === "1")
  const pantallaAnterior = useRef(pantalla)
  useEffect(() => {
    if (pantallaAnterior.current === pantalla) return
    pantallaAnterior.current = pantalla
    setErrorVisible(false)
  }, [pantalla])
  return (
    <div className={pantalla === "ticket" || pantalla === "ticket-vacio" ? "n-app n-ticket-abierto" : "n-app"} data-pantalla={pantalla}>
      {pantalla === "catalogo" || pantalla === "ticket" || pantalla === "buscar" || pantalla === "ticket-vacio" ? (
        <Catalogo ticket={pantalla === "ticket" || pantalla === "ticket-vacio"} vacio={pantalla === "ticket-vacio"} consulta={pantalla === "buscar" ? "Capuchino" : ""} />
      ) : null}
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
      {pantalla === "historial-cobro" ? <HistorialCobro /> : null}
      {pantalla === "libre" ? <Libre /> : null}
      {pantalla === "pendientes" || pantalla === "pendientes-muchos" ? <Pendientes cantidad={pantalla === "pendientes-muchos" ? 40 : 2} /> : null}
      {pantalla === "ajustes" ? <Ajustes /> : null}
      {pantalla === "editar" ? <Editar /> : null}
      {pantalla === "producto" ? <Producto /> : null}
      {pantalla === "categoria" ? <Categoria /> : null}
      {pantalla === "aviso" ? <Aviso /> : null}
      {errorVisible ? (
        <AvisoError texto="No se pudo reunir el saldo. Esta cuenta ya está cubierta." alCerrar={() => setErrorVisible(false)} />
      ) : null}
    </div>
  )
}

function Catalogo({ ticket, vacio = false, consulta = "" }: { ticket: boolean; vacio?: boolean; consulta?: string }) {
  const mostrados = filtrarPorNombre(PRODUCTOS.map(([nombre, precio, cantidad]) => ({ nombre, precio, cantidad })), consulta)
  const sinRed = new URLSearchParams(window.location.search).get("sinRed") === "1"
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
          {consulta ? (
            <input className="n-buscar" aria-label="Buscar producto" defaultValue={consulta} readOnly />
          ) : (
            <button className="n-icono" type="button" aria-label="Buscar">
              <Icono nombre="buscar" />
            </button>
          )}
          <button className="n-boton-historial" type="button">
            <Icono nombre="historial" />
            Historial
          </button>
          <button className="n-icono" type="button" aria-label="Ajustes">
            <Icono nombre="ajustes" tamano={24} />
          </button>
        </header>
        {sinRed ? (
          <div className="n-banner n-banner-aviso" role="status">
            <span>{TEXTO_NO_CONFIRMA}</span>
          </div>
        ) : null}
        <div className="n-accesos">
          <button className="n-acceso" type="button">Pendientes<em>2</em></button>
          <button className="n-acceso" type="button">Historial</button>
          <button className="n-acceso" type="button">Cobro libre</button>
        </div>
        <div className="n-chips">
          {["Café", "Bebidas", "Tamales", "Gorditas", "Crepas", "Pan dulce"].map((nombre, indice) => (
            <button key={nombre} className={(consulta ? indice === 1 : indice === 0) ? "n-chip n-chip-activa" : "n-chip"} type="button">
              <span>{nombre.slice(0, 2)}</span>
              {nombre}
            </button>
          ))}
        </div>
        {consulta && mostrados.length === 0 ? <p className="n-sin-busqueda">Ningún producto se llama así.</p> : null}
        <div className="n-grid">
          {(consulta ? mostrados : PRODUCTOS.map(([nombre, precio, cantidad]) => ({ nombre, precio, cantidad }))).map(({ nombre, precio, cantidad }) => (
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
          subtitulo={vacio ? "Sin productos" : "4 productos"}
          alRegresar={() => undefined}
          accion={<button className="n-vaciar" type="button">Vaciar</button>}
        />
        {vacio ? <p className="n-ticket-vacio">Aún no hay productos.</p> : <ul>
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
        </ul>}
        <div className="n-ticket-pie">
          <div className="div-acciones">
            <button type="button">Dividir cuenta</button>
            <button type="button">Cobro libre</button>
          </div>
          {sinRed ? (
            <QrEnTicket qr={{ bankAccountId: "vitrina", codiQrId: "vitrina", qrString: "yakedo-qr-respaldo", creadoEn: 0 }} />
          ) : null}
          <footer>
            <span>Total</span>
            <strong>{vacio ? "$0" : "$122"}</strong>
            <button className="boton-principal" type="button" disabled={vacio}>{vacio ? "Cobrar" : "Cobrar $122"}</button>
          </footer>
        </div>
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
      <p className="n-yaquedo-detalle">{detalleCobroListo({ numero: 43, tipo: "venta", concepto: null, metodo: "codi" })}</p>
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
        <EncabezadoMovil titulo="Historial" subtitulo="Cafetería La Esquina" etiqueta="Catálogo" cerrar alRegresar={() => undefined} />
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
          <EncabezadoMovil titulo="Historial" subtitulo="Cafetería La Esquina" etiqueta="Historial" cerrar conservarFlecha alRegresar={() => undefined} alCerrar={() => undefined} />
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
                <span className="n-intento-movil n-intento-detalle">Venció a las 11:28</span>
                <em className="n-intento-tablet">Pendiente</em>
                <em className="n-intento-movil" data-visible="vencido">Vencido</em>
              </li>
              <li>
                <span>11:28</span>
                <span>QR en pantalla</span>
                <span className="n-intento-tablet">Pagado 11:31</span>
                <span className="n-intento-movil n-intento-detalle">Pagado a las 11:31</span>
                <em className="n-intento-tablet">Pagado</em>
                <em className="n-intento-movil" data-visible="pagado">Pagado</em>
              </li>
            </ul>
          </div>
        </aside>
      ) : null}
    </main>
  )
}

const AHORA_COBRO = Date.parse("2026-12-06T18:00:00.000Z")

function pedidoConCobro(): PedidoLeido {
  return {
    id: "pedido-cobro",
    numero: 41,
    tipo: "venta",
    concepto: null,
    items: [
      { productoId: "capuchino", nombre: "Capuchino", precioCentavos: 4500, cantidad: 1 },
      { productoId: "concha", nombre: "Concha", precioCentavos: 2000, cantidad: 1 },
    ],
    total: 6500,
    estado: "Pendiente",
    creadoEn: AHORA_COBRO - 60_000,
    pagadoEn: null,
    canceladoEn: null,
    metodo: null,
    efectivo: null,
    cobroActivoId: "cobro-1",
    cobros: [{
      id: "cobro-0",
      creadoEn: AHORA_COBRO - 40 * 60_000,
      venceEn: AHORA_COBRO - 34 * 60_000,
      estado: "vencido",
      pagos: [],
      medio: "qr",
    }, {
      id: "cobro-1",
      creadoEn: AHORA_COBRO - 5 * 60_000,
      venceEn: AHORA_COBRO + (3 * 60 + 40) * 1000,
      estado: "activo",
      pagos: [],
      medio: "qr",
    }],
  }
}

function HistorialCobro() {
  return (
    <main className="n-historial">
      <section>
        <EncabezadoMovil titulo="Historial" subtitulo="Cafetería La Esquina" etiqueta="Catálogo" cerrar alRegresar={() => undefined} />
        <h2>Hoy · sábado 6 de diciembre</h2>
      </section>
      <Detalle pedido={pedidoConCobro()} ahora={AHORA_COBRO} subtitulo="Cafetería La Esquina" alCerrar={() => undefined} alCatalogo={() => undefined} alCobrar={() => undefined} alCancelar={() => undefined} />
    </main>
  )
}

function Libre() {
  const vista = vistaCobroLibre({ texto: "85", concepto: "Abono de Don Pepe", productosGuardados: 4 })
  return (
    <PantallaCobroLibre
      vista={vista}
      concepto="Abono de Don Pepe"
      alConcepto={() => undefined}
      alTecla={() => undefined}
      alCerrar={() => undefined}
      alCobrar={() => undefined}
      alDividir={() => undefined}
      dividirDeshabilitado={false}
    />
  )
}

function Pendientes({ cantidad }: { cantidad: number }) {
  const extras = Array.from({ length: Math.max(0, cantidad - 2) }, (_, indice) => indice + 3)
  return (
    <div className="n-venta">
      <div className="n-velo n-pendientes-velo">
        <aside className="n-panel n-pendientes-panel" aria-label="Pendientes">
          <EncabezadoMovil
            clase="n-encabezado n-pendientes-movil"
            titulo={`Pendientes (${cantidad})`}
            etiqueta="Catálogo"
            cerrar
            alRegresar={() => undefined}
          />
          <header className="n-pendientes-tablet">
            <div>
              <h2>Pendientes ({cantidad})</h2>
              <p>{TEXTO_PENDIENTES_APOYO}</p>
            </div>
            <button className="encabezado-movil-cerrar" type="button" aria-label="Cerrar"><Icono nombre="cerrar" tamano={22} /></button>
          </header>
          <p className="n-pendientes-apoyo">{TEXTO_PENDIENTES_APOYO}</p>
          <TarjetaPendiente
            hora="12:20"
            numero="Ticket #0041"
            lineas={["1× Capuchino", "1× Concha"]}
            resumen="2 productos · Capuchino, Concha"
            total="$65"
            estado="Cobrando 3:40"
            puedeCancelar={false}
            bloqueo="Hay un cobro activo. Espera a que venza (3:40) o cóbralo."
            alCancelar={() => undefined}
            alCobrar={() => undefined}
          />
          <TarjetaPendiente
            hora="11:22"
            numero="Ticket #0037"
            lineas={["1× Capuchino"]}
            resumen="1 producto · Capuchino"
            total="$45"
            estado="Pendiente · cobro vencido"
            puedeCancelar
            bloqueo={null}
            alCancelar={() => undefined}
            alCobrar={() => undefined}
          />
          {extras.map((indice) => (
            <TarjetaPendiente
              key={indice}
              hora="10:00"
              numero={`Ticket #${String(indice).padStart(4, "0")}`}
              lineas={["1× Café americano", "1× Tamal verde"]}
              resumen="2 productos · Café americano, Tamal verde"
              total="$57"
              estado="Pendiente"
              puedeCancelar
              bloqueo={null}
              alCancelar={() => undefined}
              alCobrar={() => undefined}
            />
          ))}
        </aside>
      </div>
    </div>
  )
}

function Ajustes() {
  return (
    <PantallaAjustes
      usuario={{ uid: "vitrina", telefono: "525512345678", correo: "caja@laesquina.mx", correoVerificado: true, proveedores: ["telefono"] }}
      metodo="telefono"
      hayCobroActivo={false}
      avisoCierre={null}
      confirmarCierre={false}
      textoCierre=""
      ocupado={false}
      alPedirCierre={() => undefined}
      alCancelarCierre={() => undefined}
      alConfirmarCierre={() => undefined}
      alVincular={() => undefined}
      alCatalogo={() => undefined}
      alNegocio={() => undefined}
      alCuenta={() => undefined}
      alEditarCatalogo={() => undefined}
      nombreNegocio="Cafetería La Esquina"
      cuentaCobro="BBVA · CLABE •••• 4321"
      correoVisible="caja@laesquina.mx"
    />
  )
}

function Editar() {
  return (
    <main className="n-editar">
      <EncabezadoMovil titulo="Tu catálogo" subtitulo="8 productos · 8 categorías" etiqueta="Catálogo" alRegresar={() => undefined} />
      <div className="n-chips">
        {["Todas", "Café", "Bebidas", "Tamales", "Gorditas", "Crepas", "Pan dulce", "Antojitos", "Nueva"].map((nombre, indice) => (
          <button key={nombre} className={indice === 0 ? "n-chip n-chip-activa" : "n-chip"} type="button">
            <span>{nombre.slice(0, 2)}</span>
            {nombre}
          </button>
        ))}
      </div>
      <div className="n-barra-cat">
        <strong>Todas · 8 productos</strong>
      </div>
      <ul className="n-lista">
        {[["Café americano", "$35"], ["Tamal verde", "$22"], ["Gordita de chicharrón", "$30"]].map(([nombre, precio]) => (
          <li key={nombre}>
            <button type="button">
              <span className="n-iniciales n-iniciales-chica">{nombre.slice(0, 1)}</span>
              <span>{nombre}</span>
              <strong>{precio}</strong>
            </button>
          </li>
        ))}
      </ul>
      <footer className="n-pie">
        <button className="boton-secundario" type="button">Nueva categoría</button>
        <button className="boton-principal" type="button">Agregar producto</button>
      </footer>
    </main>
  )
}

function Producto() {
  return (
    <main className="n-producto">
      <EncabezadoMovil titulo="Editar producto" subtitulo="Los tickets viejos conservan el nombre y el precio de entonces." etiqueta="Tu catálogo" alRegresar={() => undefined} />
      <div className="n-forma">
        <label>
          Nombre
          <input value="Café americano" readOnly />
        </label>
        <div className="n-precio">
          <span>Precio</span>
          <button type="button">$35.00</button>
          <Teclado punto alTecla={() => undefined} />
        </div>
        <div>
          <span>Categoría</span>
          <div className="n-chips">
            {["Café", "Bebidas", "Tamales", "Gorditas", "Crepas", "Pan dulce", "Antojitos", "Sin categoría"].map((nombre, indice) => (
              <button key={nombre} className={indice === 0 ? "n-chip n-chip-activa" : "n-chip"} type="button">
                <span>{nombre.slice(0, 2)}</span>
                {nombre}
              </button>
            ))}
          </div>
        </div>
        <label className="n-agotado">
          <span>
            <strong>{TEXTO_AGOTADO}</strong>
            <small>{TEXTO_AGOTADO_AYUDA}</small>
          </span>
          <input type="checkbox" defaultChecked={false} />
        </label>
      </div>
      <aside className="n-foto">
        <div>
          <strong>Foto</strong>
          <p>Se ve en el catálogo.</p>
        </div>
        <button className="boton-secundario" type="button">Tomar foto</button>
        <button className="boton-secundario" type="button">Elegir de la galería</button>
      </aside>
      <footer className="n-pie">
        <button className="boton-secundario" type="button">Cancelar</button>
        <button className="boton-principal" type="button">Guardar cambios</button>
      </footer>
    </main>
  )
}

function Categoria() {
  return (
    <div className="n-velo">
      <div className="n-dialogo" role="dialog" aria-labelledby="titulo-categoria">
        <h2 id="titulo-categoria">Nueva categoría</h2>
        <p>Así la vas a ver en el catálogo.</p>
        <label>
          Nombre
          <input defaultValue="Antojitos" />
        </label>
        <div className="n-chip">
          <span>An</span>
          Foto
        </div>
        <button className="boton-secundario" type="button">Tomar foto</button>
        <button className="boton-secundario" type="button">Elegir de la galería</button>
        <button className="boton-principal" type="button">Guardar cambios</button>
      </div>
    </div>
  )
}

function Aviso() {
  return (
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
      qrString=""
      aviso={{ digitos: "", enviando: false, cambiando: false, error: null, codigo: null, bloqueado: false, abierto: true }}
      alRegresar={() => undefined}
      alVerTicket={() => undefined}
      alBancos={() => undefined}
      alAyuda={() => undefined}
    />
  )
}
