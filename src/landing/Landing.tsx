import { useEffect, useState } from "react"
import logoYakedo from "../acceso/activos/logo-yakedo.svg"
import logoInverso from "../acceso/activos/logo-yakedo-inverso.svg"
import iconoYakedo from "../acceso/activos/icono-yakedo.svg"
import iconoQr from "../negocio/activos/icono-qr.svg"
import iconoBillete from "../negocio/activos/icono-billete.svg"
import iconoBanco from "../negocio/activos/icono-banco.svg"
import iconoReloj from "../negocio/activos/icono-reloj.svg"
import iconoCelular from "../negocio/activos/icono-celular.svg"
import iconoDividir from "../cobro/activos/dividir.svg"
import palomita from "../negocio/activos/palomita.svg"
import { leerCredencialesDemo, type CredencialesDemo } from "./datos.ts"

const BENEFICIOS = [
  {
    icono: iconoQr,
    titulo: "Cobra con QR de CoDi al instante",
    descripcion:
      "Muestra el código en tu pantalla, tu cliente lo escanea desde la app de su banco y Yakedo te avisa en cuanto cae el pago.",
  },
  {
    icono: iconoDividir,
    titulo: "Divide la cuenta sin sacar calculadora",
    descripcion:
      "¿Pagan entre varios? Reparte el total en partes iguales o por monto y cobra cada QR dentro de un solo ticket.",
  },
  {
    icono: iconoBillete,
    titulo: "Efectivo con cambio al toque",
    descripcion:
      "Usa atajos de billetes frecuentes y calcula el cambio exacto sin equivocarte, incluso cuando tienes fila en el mostrador.",
  },
  {
    icono: iconoCelular,
    titulo: "Catálogo con fotos siempre a la mano",
    descripcion:
      "Organiza tus productos por categoría, marca lo que se agotó hoy y arma un pedido en segundos desde tu tablet o computadora.",
  },
  {
    icono: iconoReloj,
    titulo: "Cobro libre cuando algo no está en menú",
    descripcion:
      "Cobra cualquier monto rápido con un concepto opcional, sin perder el ticket que ya estabas armando para otro cliente.",
  },
  {
    icono: iconoBanco,
    titulo: "Corte del día claro, sin libretas",
    descripcion:
      "Consulta cuánto vendiste hoy en CoDi y en efectivo, revisa tickets pendientes y mantén tus cuentas en orden desde un solo lugar.",
  },
] as const

const PASOS = [
  {
    numero: "01",
    titulo: "Arma el pedido en segundos",
    descripcion: "Toca los productos de tu catálogo o escribe un monto en cobro libre.",
  },
  {
    numero: "02",
    titulo: "Muestra el QR o cobra en efectivo",
    descripcion:
      "Tu cliente paga desde la app de su banco (BBVA, Banorte, Santander, Banamex, HSBC, Azteca y más).",
  },
  {
    numero: "03",
    titulo: "¡Ya quedó!",
    descripcion:
      "El dinero entra directo a tu cuenta sin comisiones y la venta se cierra sola en tu historial del día.",
  },
] as const

const TECNOLOGIAS = [
  "React 19",
  "TypeScript",
  "Vite",
  "Firebase Auth",
  "Cloud Firestore",
  "Cloud Functions",
  "Firebase Storage & Hosting",
  "Pey API (CoDi)",
] as const

function irAApp() {
  window.location.assign("/")
}

function BotonCopiar({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor.replace(/\s+/g, ""))
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <button
      type="button"
      className={copiado ? "lp-copiar lp-copiar-ok" : "lp-copiar"}
      onClick={() => void copiar()}
      aria-label={`Copiar ${etiqueta}`}
    >
      {copiado ? "Copiado ✓" : "Copiar"}
    </button>
  )
}

export function Landing({
  credenciales = leerCredencialesDemo(),
}: {
  credenciales?: CredencialesDemo | null
}) {
  useEffect(() => {
    const anterior = document.title
    document.title = "Yakedo — Cobra con CoDi y efectivo, sin comisiones"
    return () => {
      document.title = anterior
    }
  }, [])

  return (
    <div className="lp">
      <header className="lp-nav">
        <div className="lp-contenedor lp-nav-fila">
          <a href="#inicio" className="lp-marca" aria-label="Yakedo inicio">
            <img src={logoYakedo} alt="Yakedo" width={128} height={35} />
          </a>
          <nav className="lp-enlaces" aria-label="Secciones">
            <a href="#beneficios">Beneficios</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#probar">Probar ahora</a>
          </nav>
          <div className="lp-nav-acciones">
            <a href="#probar" className="lp-nav-secundario">
              Cuenta demo
            </a>
            <button type="button" className="lp-boton-primario lp-nav-cta" onClick={irAApp}>
              Abrir Yakedo
            </button>
          </div>
        </div>
      </header>

      <main id="inicio">
        <section className="lp-hero">
          <div className="lp-contenedor lp-hero-grid">
            <div className="lp-hero-texto">
              <p className="lp-etiqueta">
                <span className="lp-punto" aria-hidden="true" />
                0% de comisión con CoDi · Directo a tu cuenta
              </p>
              <h1>
                Cobra con CoDi y efectivo.{" "}
                <span className="lp-resaltado">Sin rentas, sin comisiones.</span>
              </h1>
              <p className="lp-bajada">
                El punto de venta hecho para cafeterías, fondas y negocios en México. Muestra el QR
                en tu pantalla, tu cliente paga desde la app de su banco y te quedas con el 100% de
                tu venta.
              </p>
              <div className="lp-hero-acciones">
                <a href="#probar" className="lp-boton-primario">
                  Probar cuenta demo
                </a>
                <button type="button" className="lp-boton-secundario" onClick={irAApp}>
                  Crear mi cuenta gratis
                </button>
              </div>
              <ul className="lp-garantias">
                <li>
                  <img src={palomita} alt="" width={18} height={18} />
                  Sin terminales ni mensualidades
                </li>
                <li>
                  <img src={palomita} alt="" width={18} height={18} />
                  El dinero cae directo a tu CLABE
                </li>
                <li>
                  <img src={palomita} alt="" width={18} height={18} />
                  Funciona en cualquier tablet o computadora
                </li>
              </ul>
            </div>

            <div className="lp-hero-visual" aria-label="Vista previa del punto de venta Yakedo">
              <div className="lp-tablet">
                <div className="lp-tablet-barra">
                  <div className="lp-tablet-marca">
                    <img src={iconoYakedo} alt="" width={24} height={24} />
                    <strong>Café Yakedo</strong>
                    <span>Mostrador · Hoy</span>
                  </div>
                  <span className="lp-tablet-chip">CoDi activo</span>
                </div>

                <div className="lp-tablet-cuerpo">
                  <div className="lp-tablet-catalogo">
                    <div className="lp-tablet-cats">
                      <span className="lp-cat-activa">Café</span>
                      <span>Pan dulce</span>
                      <span>Bebidas</span>
                    </div>
                    <div className="lp-tablet-cards">
                      <div className="lp-mini-card lp-mini-card-en">
                        <div className="lp-mini-thumb lp-thumb-americano" aria-hidden="true">
                          <span>CA</span>
                          <em>2</em>
                        </div>
                        <strong>Café americano</strong>
                        <span>$45.00</span>
                      </div>
                      <div className="lp-mini-card lp-mini-card-en">
                        <div className="lp-mini-thumb lp-thumb-capuchino" aria-hidden="true">
                          <span>CP</span>
                          <em>1</em>
                        </div>
                        <strong>Capuchino</strong>
                        <span>$55.00</span>
                      </div>
                      <div className="lp-mini-card">
                        <div className="lp-mini-thumb lp-thumb-concha" aria-hidden="true">
                          <span>CV</span>
                        </div>
                        <strong>Concha vainilla</strong>
                        <span>$28.00</span>
                      </div>
                      <div className="lp-mini-card">
                        <div className="lp-mini-thumb lp-thumb-matcha" aria-hidden="true">
                          <span>ML</span>
                        </div>
                        <strong>Matcha latte</strong>
                        <span>$65.00</span>
                      </div>
                    </div>
                  </div>

                  <div className="lp-tablet-ticket">
                    <div className="lp-ticket-top">
                      <strong>Ticket #0042</strong>
                      <span>3 piezas</span>
                    </div>
                    <ul className="lp-ticket-lineas">
                      <li>
                        <span>2× Café americano</span>
                        <b>$90.00</b>
                      </li>
                      <li>
                        <span>1× Capuchino</span>
                        <b>$55.00</b>
                      </li>
                    </ul>
                    <div className="lp-ticket-total">
                      <span>Total</span>
                      <strong>$145.00</strong>
                    </div>
                    <div className="lp-ticket-boton">Cobrar con CoDi · 0% comisión</div>
                  </div>
                </div>
              </div>

              <div className="lp-flotante">
                <span className="lp-flotante-check" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>¡Ya quedó! · $145.00</strong>
                  <span>Pagado con CoDi · Directo a tu banco</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-metricas" aria-label="Ventajas principales">
          <div className="lp-contenedor lp-metricas-grid">
            <article>
              <strong>$0</strong>
              <h3>en comisiones con CoDi</h3>
              <p>Quédate con cada peso de tu venta en lugar de regalar 3.5% por cada cobro digital.</p>
            </article>
            <article>
              <strong>Al instante</strong>
              <h3>directo a tu cuenta bancaria</h3>
              <p>El pago cae en segundos a tu CLABE. Sin esperar cortes ni pedir retiros.</p>
            </article>
            <article>
              <strong>2 minutos</strong>
              <h3>para empezar a vender</h3>
              <p>Entra desde tu navegador en una tablet o computadora. Sin hardware ni trámites eternos.</p>
            </article>
          </div>
        </section>

        <section id="beneficios" className="lp-seccion">
          <div className="lp-contenedor">
            <div className="lp-encabezado-seccion">
              <span className="lp-ceja">Hecho para el mostrador</span>
              <h2>Todo lo que necesitas para cobrar rápido y llevar tus cuentas en orden</h2>
              <p>
                Diseñado con botones grandes, textos claros y cero complicaciones para que cualquiera
                en tu negocio pueda cobrar desde el primer día.
              </p>
            </div>
            <div className="lp-beneficios-grid">
              {BENEFICIOS.map((item) => (
                <article key={item.titulo} className="lp-beneficio">
                  <span className="lp-beneficio-icono" aria-hidden="true">
                    <img src={item.icono} alt="" width={26} height={26} />
                  </span>
                  <h3>{item.titulo}</h3>
                  <p>{item.descripcion}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="lp-seccion lp-pasos-banda">
          <div className="lp-contenedor">
            <div className="lp-encabezado-seccion">
              <span className="lp-ceja">Así de sencillo</span>
              <h2>De armar el ticket a «¡Ya quedó!» en tres pasos</h2>
            </div>
            <div className="lp-pasos-grid">
              {PASOS.map((paso) => (
                <article key={paso.numero} className="lp-paso">
                  <span className="lp-paso-num">{paso.numero}</span>
                  <h3>{paso.titulo}</h3>
                  <p>{paso.descripcion}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="probar" className="lp-seccion">
          <div className="lp-contenedor">
            <div className="lp-encabezado-seccion">
              <span className="lp-ceja">Pruébalo hoy mismo</span>
              <h2>Entra con la cuenta demo o abre tu propio negocio</h2>
              <p>
                Preparamos una cafetería de ejemplo lista para usar —incluye productos de{" "}
                <strong>$0.10 MXN</strong> por si quieres escanear un QR real desde la app de tu
                banco— o puedes registrarte con tu propio número en dos minutos.
              </p>
            </div>

            <div className="lp-probar-grid">
              <article className="lp-card-demo">
                <div className="lp-card-demo-top">
                  <span className="lp-badge-demo">Acceso inmediato · Café Yakedo</span>
                  <h3>Prueba con la cuenta de demostración</h3>
                  <p>
                    Entra directo a un negocio ya configurado con catálogo, fotos y cuenta CoDi
                    activa para probar ventas, cobro libre, cuenta dividida e historial.
                  </p>
                </div>

                {credenciales ? (
                  <div className="lp-credenciales">
                    <div className="lp-cred-fila">
                      <div>
                        <span className="lp-cred-etiqueta">Teléfono (+52)</span>
                        <strong className="lp-cred-valor">{credenciales.telefono}</strong>
                      </div>
                      <BotonCopiar valor={credenciales.telefono} etiqueta="teléfono de prueba" />
                    </div>
                    <div className="lp-cred-fila">
                      <div>
                        <span className="lp-cred-etiqueta">Código de verificación</span>
                        <strong className="lp-cred-valor">{credenciales.codigo}</strong>
                      </div>
                      <BotonCopiar valor={credenciales.codigo} etiqueta="código de prueba" />
                    </div>
                  </div>
                ) : (
                  <div className="lp-credenciales lp-cred-fallback">
                    <p>
                      Usa las credenciales de prueba proporcionadas en la evaluación del proyecto o
                      crea tu propia cuenta con tu número celular de México.
                    </p>
                  </div>
                )}

                <div className="lp-aviso-sms" role="note">
                  <strong>Importante sobre el número de prueba:</strong> este acceso es exclusivo
                  para demostración y <strong>no envía un SMS real</strong>. En un número real de
                  México, Yakedo siempre envía un código de verificación por mensaje SMS antes de
                  dejar entrar.
                </div>

                <button type="button" className="lp-boton-primario lp-boton-ancho" onClick={irAApp}>
                  Entrar a probar Café Yakedo →
                </button>
              </article>

              <article className="lp-card-propia">
                <div>
                  <span className="lp-badge-propia">Para tu propio negocio</span>
                  <h3>Crea tu cuenta gratis en 2 minutos</h3>
                  <p>
                    ¿Quieres vivir el alta completa como comercio real? Regístrate con tu celular de
                    México o con tu cuenta de Google.
                  </p>
                  <ul className="lp-lista-propia">
                    <li>
                      <img src={palomita} alt="" width={18} height={18} />
                      Recibes un código SMS real en tu número de México
                    </li>
                    <li>
                      <img src={palomita} alt="" width={18} height={18} />
                      Das de alta el nombre de tu negocio y tu CLABE sin RFC
                    </li>
                    <li>
                      <img src={palomita} alt="" width={18} height={18} />
                      Armas tu catálogo con fotos y cobras en efectivo desde el minuto uno
                    </li>
                    <li>
                      <img src={palomita} alt="" width={18} height={18} />
                      Cobras con QR de CoDi al 0% en cuanto tu cuenta quede activa
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="lp-boton-secundario lp-boton-ancho"
                  onClick={irAApp}
                >
                  Crear mi propia cuenta →
                </button>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-contenedor lp-footer-grid">
          <div className="lp-footer-marca">
            <img src={logoInverso} alt="Yakedo" width={128} height={35} />
            <p>Cobra fácil con CoDi y efectivo. Punto de venta gratuito para comercios en México.</p>
          </div>

          <div className="lp-footer-meta">
            <p className="lp-hackaton">
              Proyecto construido para el <strong>Hackatón México IA 2026</strong>.
            </p>
            <div className="lp-tech-bloque">
              <span className="lp-tech-titulo">Desarrollado con</span>
              <ul className="lp-tech-lista">
                {TECNOLOGIAS.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>
            <div className="lp-footer-enlaces">
              <a href="/">Abrir aplicación</a>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/rodrigopazTech/yakedo"
                target="_blank"
                rel="noreferrer"
              >
                Código en GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
