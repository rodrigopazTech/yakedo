import { useState } from "react"
import logo from "../acceso/activos/logo-yakedo.svg"
import marca from "../acceso/activos/icono-yakedo.svg"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"
import { LISTA_INICIAL } from "../cobro/bancos.ts"
import { DialogoAyuda, PantallaQr, PantallaVencido } from "../cobro/pantallas.tsx"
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

const PANTALLAS = ["catalogo", "ticket", "metodo", "generando", "qr", "ayuda", "vencido", "yaquedo", "efectivo"] as const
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
        <header>
          <button className="n-solo-movil boton-regresar" type="button" aria-label="Regresar">
            <img src={iconoRegresar} alt="" width={24} height={24} />
          </button>
          <div>
            <h2>Ticket actual</h2>
            <p>4 productos</p>
          </div>
          <button className="n-vaciar" type="button">Vaciar</button>
        </header>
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
      <header className="n-encabezado">
        <button className="boton-regresar" type="button" aria-label="Regresar al ticket">
          <img src={iconoRegresar} alt="" width={22} height={22} />
        </button>
        <div>
          <h1>Cobrar</h1>
          <p>Ticket #0043 · 4 productos</p>
        </div>
      </header>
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
        aviso={{ digitos: "", enviando: false, cambiando: false, error: null, codigo: null, bloqueado: false }}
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
        <header className="n-encabezado">
          <button className="boton-regresar" type="button" aria-label="Regresar">
            <img src={iconoRegresar} alt="" width={22} height={22} />
          </button>
          <div>
            <h1>Cobro en efectivo</h1>
            <p>Ticket #0043 · Total $122.00</p>
          </div>
        </header>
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
