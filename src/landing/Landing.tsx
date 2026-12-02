import { useEffect, useState } from "react"
import logoYakedo from "../acceso/activos/logo-yakedo.svg"
import logoInverso from "../acceso/activos/logo-yakedo-inverso.svg"
import heroComercio from "./activos/hero-comercio.jpg"
import negocioBarrio from "./activos/negocio-barrio.jpg"
import { TEXTO_AVISO_PRIVACIDAD, TEXTO_TERMINOS } from "../acceso/textos.ts"
import { leerCredencialesDemo, type CredencialesDemo } from "./datos.ts"

const GIROS = ["Cafeterías", "Fondas y cocinas", "Panaderías", "Tiendas de barrio", "Servicios"] as const

const PASOS = [
  { num: "1", titulo: "Arma el ticket", texto: "Toca tus productos o escribe un monto libre." },
  { num: "2", titulo: "Muestra el QR o cobra efectivo", texto: "Tu cliente escanea desde la app de su banco." },
  { num: "3", titulo: "¡Ya quedó!", texto: "El dinero cae directo a tu CLABE al instante." },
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

function IconoSvg({ nombre }: { nombre: "qr" | "catalogo" | "libre" | "corte" | "check" | "spark" | "tienda" }) {
  switch (nombre) {
    case "qr":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <path d="M14 14h3v3h-3zM19 14h2v2M14 19h2v2M19 19h2v2" />
        </svg>
      )
    case "catalogo":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <rect x="13" y="13" width="8" height="8" rx="2" />
        </svg>
      )
    case "libre":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      )
    case "corte":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 5-6" />
        </svg>
      )
    case "tienda":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9l1-5h16l1 5" />
          <path d="M4 9v11h16V9" />
          <path d="M9 20v-6h6v6" />
        </svg>
      )
    case "spark":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
        </svg>
      )
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      )
  }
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
            <a href="#beneficios">Qué hace</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#probar">Probar demo</a>
          </nav>
          <div className="lp-nav-acciones">
            <a href="#probar" className="lp-nav-secundario">
              Ver acceso demo
            </a>
            <button type="button" className="lp-boton-primario lp-nav-cta" onClick={irAApp}>
              Abrir Yakedo
            </button>
          </div>
        </div>
      </header>

      <main id="inicio">
        {/* HERO */}
        <section className="lp-hero">
          <div className="lp-contenedor lp-hero-grid">
            <div className="lp-hero-texto">
              <p className="lp-etiqueta">
                <IconoSvg nombre="spark" />
                0% de comisión con CoDi · Directo a tu CLABE
              </p>
              <h1>
                Cobra con CoDi y efectivo.{" "}
                <span className="lp-resaltado">Quédate con el 100%.</span>
              </h1>
              <p className="lp-bajada">
                El punto de venta gratuito para pequeños negocios en México. Sin rentas, sin
                terminales y directo desde tu dispositivo o computadora.
              </p>

              <div className="lp-hero-acciones">
                <a href="#probar" className="lp-boton-primario">
                  Probar demo ahora
                </a>
                <button type="button" className="lp-boton-secundario" onClick={irAApp}>
                  Crear mi cuenta gratis
                </button>
              </div>

              <div className="lp-pills-hero">
                <span>
                  <IconoSvg nombre="check" />
                  Sin terminal
                </span>
                <span>
                  <IconoSvg nombre="check" />
                  Pago al instante
                </span>
                <span>
                  <IconoSvg nombre="check" />
                  Gratis para siempre
                </span>
              </div>
            </div>

            <div className="lp-hero-foto-wrap">
              <div className="lp-hero-foto-marco">
                <img
                  src={heroComercio}
                  alt="Dueña de cafetería en México cobrando con un dispositivo a una clienta con celular"
                  className="lp-hero-foto"
                />
                <span className="lp-chip-foto">
                  <span className="lp-punto" aria-hidden="true" />
                  CoDi · 0% comisión
                </span>
              </div>

              <div className="lp-flotante">
                <span className="lp-flotante-check" aria-hidden="true">
                  <IconoSvg nombre="check" />
                </span>
                <div>
                  <strong>¡Ya quedó! · $145.00</strong>
                  <span>Pagado con CoDi · Directo a tu banco</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BANDA AZUL DE IMPACTO */}
        <section className="lp-banda-azul" aria-label="Beneficios clave">
          <div className="lp-contenedor lp-metricas-grid">
            <article>
              <span className="lp-metrica-tag">Sin mordidas</span>
              <strong>0% comisión</strong>
              <p>Te quedas con cada peso de tus cobros digitales.</p>
            </article>
            <article>
              <span className="lp-metrica-tag">Sin esperar días</span>
              <strong>Al instante</strong>
              <p>El dinero cae directo a tu cuenta CLABE en segundos.</p>
            </article>
            <article>
              <span className="lp-metrica-tag">Sin rentas ni cables</span>
              <strong>Solo tu pantalla</strong>
              <p>Ábrelo en tu dispositivo o computadora y empieza hoy.</p>
            </article>
          </div>
        </section>

        {/* BENTO GRID VISUAL DE PRODUCTO */}
        <section id="beneficios" className="lp-seccion">
          <div className="lp-contenedor">
            <div className="lp-encabezado-seccion">
              <span className="lp-ceja">Pensado para el mostrador</span>
              <h2>Rápido de ver. Más rápido de cobrar.</h2>
            </div>

            <div className="lp-bento">
              {/* Card 1: Grande azul — Cobro QR CoDi */}
              <article className="lp-bento-card lp-bento-azul lp-bento-span2">
                <div className="lp-bento-info">
                  <span className="lp-bento-pill-azul">CoDi QR</span>
                  <h3>Cobro con QR que se confirma solo</h3>
                  <p>
                    Muestra el código en pantalla. Cuando tu cliente paga desde su banco, Yakedo
                    cierra la venta al instante.
                  </p>
                  <div className="lp-bancos-mini">
                    <span>BBVA</span>
                    <span>Banorte</span>
                    <span>Santander</span>
                    <span>Banamex</span>
                    <span>+20 bancos</span>
                  </div>
                </div>
                <div className="lp-mini-qr" aria-hidden="true">
                  <div className="lp-mini-qr-top">
                    <span>Total a pagar</span>
                    <strong>$85.00</strong>
                  </div>
                  <div className="lp-qr-patron">
                    <i /><i /><i /><i /><i />
                    <i /><i /><i /><i /><i />
                    <i /><i /><i /><i /><i />
                    <i /><i /><i /><i /><i />
                    <i /><i /><i /><i /><i />
                  </div>
                  <span className="lp-mini-qr-ok">✓ ¡Ya quedó!</span>
                </div>
              </article>

              {/* Card 2: Cuenta dividida */}
              <article className="lp-bento-card lp-bento-visual">
                <div className="lp-mini-dividir" aria-hidden="true">
                  <div className="lp-div-barras">
                    <span className="lp-bar-ok" />
                    <span className="lp-bar-ok" />
                    <span className="lp-bar-activa" />
                  </div>
                  <div className="lp-div-chips">
                    <em className="lp-chip-ok">Pago 1 · $60 ✓</em>
                    <em className="lp-chip-ok">Pago 2 · $60 ✓</em>
                    <em className="lp-chip-azul">Pago 3 · $60</em>
                  </div>
                </div>
                <h3>Divide la cuenta sin calculadora</h3>
                <p>Cobra a cada persona su parte con QR y guarda todo en un solo ticket.</p>
              </article>

              {/* Card 3: Efectivo */}
              <article className="lp-bento-card lp-bento-visual">
                <div className="lp-mini-efectivo" aria-hidden="true">
                  <div className="lp-billetes">
                    <span>$50</span>
                    <span>$100</span>
                    <span className="lp-billete-activo">$200</span>
                  </div>
                  <div className="lp-cambio-chip">
                    <span>Cambio a entregar</span>
                    <strong>$55.00</strong>
                  </div>
                </div>
                <h3>Efectivo con cambio exacto</h3>
                <p>Atajos de billetes frecuentes para despachar rápido en hora pico.</p>
              </article>

              {/* Cards 4, 5, 6: Compactas con íconos modernos */}
              <article className="lp-bento-card lp-bento-chica">
                <span className="lp-ico lp-ico-azul">
                  <IconoSvg nombre="catalogo" />
                </span>
                <h3>Catálogo con fotos</h3>
                <p>Organiza por categoría y marca lo agotado hoy en un toque.</p>
              </article>

              <article className="lp-bento-card lp-bento-chica">
                <span className="lp-ico lp-ico-ambar">
                  <IconoSvg nombre="libre" />
                </span>
                <h3>Cobro libre</h3>
                <p>Cobra cualquier monto rápido sin perder tu pedido actual.</p>
              </article>

              <article className="lp-bento-card lp-bento-chica">
                <span className="lp-ico lp-ico-verde">
                  <IconoSvg nombre="corte" />
                </span>
                <h3>Corte del día claro</h3>
                <p>Ve cuánto vendiste en CoDi y en efectivo sin hacer cuentas a mano.</p>
              </article>
            </div>
          </div>
        </section>

        {/* NEGOCIOS REALES + CÓMO FUNCIONA */}
        <section id="como-funciona" className="lp-seccion lp-banda-suave">
          <div className="lp-contenedor lp-comercio-grid">
            <div className="lp-comercio-foto-wrap">
              <img
                src={negocioBarrio}
                alt="Dueña de panadería y café mexicano atendiendo con una sonrisa a clientes en su mostrador"
                className="lp-comercio-foto"
              />
              <div className="lp-giros">
                <IconoSvg nombre="tienda" />
                {GIROS.map((g) => (
                  <span key={g}>{g}</span>
                ))}
              </div>
            </div>

            <div className="lp-comercio-pasos">
              <span className="lp-ceja">Hecho para negocios pequeños</span>
              <h2>Tres pasos y listo. Sin capacitaciones.</h2>
              <ol className="lp-pasos-lista">
                {PASOS.map((paso) => (
                  <li key={paso.num}>
                    <span className="lp-paso-circulo">{paso.num}</span>
                    <div>
                      <strong>{paso.titulo}</strong>
                      <p>{paso.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* PRUÉBALO AHORA: CREDENCIALES DEMO + CREAR CUENTA */}
        <section id="probar" className="lp-seccion">
          <div className="lp-contenedor">
            <div className="lp-encabezado-seccion">
              <span className="lp-ceja">Empieza ahora</span>
              <h2>Prueba Café Yakedo o abre tu propio negocio</h2>
            </div>

            <div className="lp-probar-grid">
              <article className="lp-card-demo">
                <div>
                  <span className="lp-badge-demo">Acceso demo listo · Productos desde $0.10</span>
                  <h3>Entra a probar en segundos</h3>
                  <p>
                    Usa esta cuenta ya configurada con catálogo, fotos y CoDi activo para probar
                    todo el punto de venta al instante.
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
                        <span className="lp-cred-etiqueta">Código de acceso</span>
                        <strong className="lp-cred-valor">{credenciales.codigo}</strong>
                      </div>
                      <BotonCopiar valor={credenciales.codigo} etiqueta="código de prueba" />
                    </div>
                  </div>
                ) : (
                  <div className="lp-credenciales">
                    <p className="lp-cred-fallback-texto">
                      Ingresa con las credenciales de demostración o crea tu cuenta con tu celular
                      de México.
                    </p>
                  </div>
                )}

                <div className="lp-aviso-sms" role="note">
                  <strong>Sobre este número de prueba:</strong> no envía SMS real porque es solo
                  para demostración. Con cualquier número real de México sí recibes tu código por
                  SMS.
                </div>

                <button type="button" className="lp-boton-blanco lp-boton-ancho" onClick={irAApp}>
                  Entrar a probar Café Yakedo →
                </button>
              </article>

              <article className="lp-card-propia">
                <div>
                  <span className="lp-badge-propia">Para tu negocio</span>
                  <h3>Crea tu propia cuenta gratis</h3>
                  <p>
                    Regístrate con tu celular de México o Google y ten tu punto de venta listo en 2
                    minutos.
                  </p>
                  <ul className="lp-lista-propia">
                    <li>
                      <span className="lp-check-mini">
                        <IconoSvg nombre="check" />
                      </span>
                      Verificación real por SMS en México
                    </li>
                    <li>
                      <span className="lp-check-mini">
                        <IconoSvg nombre="check" />
                      </span>
                      Alta rápida con tu nombre de negocio y CLABE (sin RFC)
                    </li>
                    <li>
                      <span className="lp-check-mini">
                        <IconoSvg nombre="check" />
                      </span>
                      Cobra efectivo al instante y CoDi al activarse tu cuenta
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  className="lp-boton-primario lp-boton-ancho"
                  onClick={irAApp}
                >
                  Crear mi cuenta gratis →
                </button>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER CON TECNOLOGÍAS Y HACKATÓN */}
      <footer className="lp-footer">
        <div className="lp-contenedor lp-footer-grid">
          <div className="lp-footer-marca">
            <img src={logoInverso} alt="Yakedo" width={128} height={35} />
            <p>Punto de venta gratuito con CoDi al 0% y efectivo para negocios en México.</p>
          </div>

          <div className="lp-footer-meta">
            <p className="lp-hackaton">
              Creado para el <strong>Hackatón México IA 2026</strong>.
            </p>
            <div className="lp-tech-bloque">
              <span className="lp-tech-titulo">Tecnologías</span>
              <ul className="lp-tech-lista">
                {TECNOLOGIAS.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>
            <div className="lp-footer-enlaces">
              <a href="/">Abrir aplicación</a>
              <span aria-hidden="true">·</span>
              <a href="/terminos">{TEXTO_TERMINOS}</a>
              <span aria-hidden="true">·</span>
              <a href="/privacidad">{TEXTO_AVISO_PRIVACIDAD}</a>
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
