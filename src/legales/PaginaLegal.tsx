import { useEffect, type ReactNode } from "react"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"

const FECHA = "2 de diciembre de 2026"
const RESPONSABLE = "Rodrigo Cristóbal Paz Jiménez"
const CORREO = "contactorodrigopaz@gmail.com"
const TELEFONO = "56 4306 9168"
const TELEFONO_TEL = "tel:+525643069168"

function EnlaceCorreo() {
  return <a href={`mailto:${CORREO}`}>{CORREO}</a>
}

function EnlaceTelefono() {
  return <a href={TELEFONO_TEL}>{TELEFONO}</a>
}

function regresar() {
  try {
    if (document.referrer && new URL(document.referrer).origin === window.location.origin) {
      window.history.back()
      return
    }
  } catch {
    /* Si el referrer no es una URL, volvemos al inicio. */
  }
  window.location.assign("/")
}

function Marco({ titulo, children }: { titulo: string; children: ReactNode }) {
  useEffect(() => {
    const anterior = document.title
    document.title = `${titulo} — Yakedo`
    return () => {
      document.title = anterior
    }
  }, [titulo])

  return (
    <main className="legal">
      <div className="legal-barra">
        <button className="boton-regresar" type="button" onClick={regresar}>
          <img src={iconoRegresar} alt="" width={22} height={22} />
          Regresar
        </button>
      </div>
      <article className="legal-hoja">
        <h1>{titulo}</h1>
        <p className="legal-fecha">Fecha de actualización: {FECHA}.</p>
        {children}
      </article>
    </main>
  )
}

function Contacto() {
  return (
    <section>
      <h2>Contacto</h2>
      <p>
        Responsable: {RESPONSABLE}.
        <br />
        Correo: <EnlaceCorreo />.
        <br />
        Teléfono: <EnlaceTelefono />.
      </p>
    </section>
  )
}

export function PaginaTerminos() {
  return (
    <Marco titulo="Términos y condiciones">
      <p>
        Yakedo es un punto de venta web gratuito. Sirve para armar tickets, llevar el catálogo de tu
        negocio y registrar ventas. El proyecto está en etapa de hackatón.
      </p>

      <section>
        <h2>Tu cuenta</h2>
        <p>
          Entras con tu número de teléfono, por un código SMS, o con Google. El inicio de sesión lo
          hace Firebase Authentication. Para enviar el código, Firebase hace una verificación
          invisible de Google.
        </p>
      </section>

      <section>
        <h2>Tu negocio y tu CLABE</h2>
        <p>
          Das de alta los datos de tu negocio y la CLABE en la que quieres recibir pagos. Tú
          confirmas que esos datos son correctos. Yakedo guarda la CLABE de cada comercio para que
          los pagos lleguen a esa cuenta.
        </p>
      </section>

      <section>
        <h2>Cobros</h2>
        <p>
          Si cobras con CoDi, Yakedo genera el cobro a través de la API de Pey. Pey procesa el
          cobro. El dinero va directo a la cuenta del comercio. Yakedo no custodia fondos.
        </p>
        <p>
          También puedes registrar un cobro en efectivo. Ese registro se queda en el ticket. El
          efectivo no pasa por Pey ni por Yakedo.
        </p>
        <p>Pey, Banxico y CoDi no respaldan, avalan ni certifican a Yakedo.</p>
      </section>

      <section>
        <h2>Disponibilidad</h2>
        <p>
          Yakedo no promete que el servicio esté disponible de forma continua. Por estar en etapa de
          hackatón, puede cambiar, fallar o dejar de ofrecerse.
        </p>
      </section>

      <section>
        <h2>Aceptación</h2>
        <p>
          Al entrar aceptas estos términos y el <a href="/privacidad">aviso de privacidad</a>.
        </p>
      </section>

      <Contacto />
    </Marco>
  )
}

export function PaginaPrivacidad() {
  return (
    <Marco titulo="Aviso de privacidad">
      <p>
        Yakedo es un punto de venta web gratuito, en etapa de hackatón. Este aviso explica qué datos
        personales se recaban y para qué, conforme a la Ley Federal de Protección de Datos
        Personales en Posesión de los Particulares.
      </p>

      <section>
        <h2>Responsable</h2>
        <p>
          {RESPONSABLE} es el responsable del tratamiento de los datos personales que recaba
          Yakedo. Para dudas o para ejercer tus derechos, escribe a <EnlaceCorreo /> o llama al{" "}
          <EnlaceTelefono />.
        </p>
      </section>

      <section>
        <h2>Datos que se recaban</h2>
        <ul>
          <li>El número de teléfono, si entras con SMS.</li>
          <li>
            El correo de tu cuenta de Google, si entras con Google. El acceso lo hace Firebase
            Authentication. Al enviar el código por SMS, Firebase hace una verificación invisible
            de Google.
          </li>
          <li>Datos del negocio: nombre, nombre legal, si eres persona física o moral, y correo.</li>
          <li>Catálogo: nombres, precios y, si las subes, fotos de los productos.</li>
          <li>Ventas y tickets: lo cobrado, el monto, la forma de pago y los datos del cobro.</li>
          <li>La CLABE del comercio, para recibir pagos.</li>
        </ul>
        <p>Yakedo no pide datos sensibles.</p>
      </section>

      <section>
        <h2>Finalidades</h2>
        <p>
          Usamos esos datos para identificarte, operar el punto de venta, guardar el catálogo, las
          ventas y los tickets, y generar cobros CoDi hacia la cuenta del comercio.
        </p>
      </section>

      <section>
        <h2>Transferencias</h2>
        <ul>
          <li>
            Firebase, en Google Cloud, guarda el acceso y los datos del negocio, el catálogo, las
            ventas, los tickets y la CLABE, para que Yakedo funcione.
          </li>
          <li>
            Pey recibe lo necesario para registrar la cuenta del comercio y procesar el cobro CoDi,
            incluida la CLABE y el monto. Pey procesa el cobro. El dinero va directo a la cuenta
            del comercio. Yakedo no custodia fondos.
          </li>
        </ul>
        <p>No vendemos datos personales.</p>
        <p>Pey, Banxico y CoDi no respaldan, avalan ni certifican a Yakedo.</p>
      </section>

      <section>
        <h2>Derechos ARCO</h2>
        <p>
          Puedes pedir acceso, rectificación, cancelación u oposición, y revocar tu consentimiento,
          en el correo o al teléfono del responsable. Escribe tu nombre y el derecho que quieres
          ejercer. Si la respuesta no te basta, puedes acudir al INAI.
        </p>
      </section>

      <section>
        <h2>Cambios al aviso</h2>
        <p>
          Si este aviso cambia, publicamos la versión nueva en esta misma página y actualizamos la
          fecha. La fecha de actualización es el {FECHA}.
        </p>
        <p>
          También puedes leer los <a href="/terminos">términos y condiciones</a>.
        </p>
      </section>
    </Marco>
  )
}
