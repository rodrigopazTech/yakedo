/**
 * firebase-admin 14 sí tiene `generateVerifyAndChangeEmailLink(email, newEmail)`.
 * No sirve para este reenvío:
 * - pide el correo ACTUAL de la cuenta y solo devuelve el enlace (`returnOobLink: true`);
 *   no manda el correo. La cuenta de teléfono todavía no tiene correo.
 * - Yakedo no tiene servidor de correo propio.
 * El reenvío repite lo que hace `verifyBeforeUpdateEmail` en el cliente:
 * un idToken de esa cuenta (custom token del Admin SDK) y
 * `accounts:sendOobCode` con `VERIFY_AND_CHANGE_EMAIL`, que sí manda el correo de Firebase.
 * La web API key es la pública del cliente, no un secreto de Pey.
 */

export const URL_CONTINUAR_CORREO = "https://yakedo-pos.web.app/"

const IDENTIDAD = "https://identitytoolkit.googleapis.com/v1/accounts:"

export interface FetchMinimo {
  (
    url: string,
    init: { method: string; headers: Record<string, string>; body: string },
  ): Promise<{ ok: boolean; json(): Promise<unknown> }>
}

export function peticionToken(token: string): { token: string; returnSecureToken: true } {
  return { token, returnSecureToken: true }
}

export const IDIOMA_CORREO = "es-419"

export function peticionCambioCorreo(idToken: string, correo: string): {
  requestType: "VERIFY_AND_CHANGE_EMAIL"
  idToken: string
  newEmail: string
  continueUrl: string
} {
  return {
    requestType: "VERIFY_AND_CHANGE_EMAIL",
    idToken,
    newEmail: correo,
    continueUrl: URL_CONTINUAR_CORREO,
  }
}

export function peticionVerificacion(idToken: string): {
  requestType: "VERIFY_EMAIL"
  idToken: string
  continueUrl: string
} {
  return {
    requestType: "VERIFY_EMAIL",
    idToken,
    continueUrl: URL_CONTINUAR_CORREO,
  }
}

export function encabezadosCorreo(): Record<string, string> {
  return { "content-type": "application/json", "x-firebase-locale": IDIOMA_CORREO }
}

/** Un 200 vacío no prueba que Firebase haya mandado el correo. */
export function envioTrajoCorreo(cuerpo: unknown, correo: string): boolean {
  if (!cuerpo || typeof cuerpo !== "object" || !("email" in cuerpo)) return false
  return typeof cuerpo.email === "string" && cuerpo.email.toLowerCase() === correo.toLowerCase()
}

export async function enviarVerificacionCambio(opciones: {
  uid: string
  correo: string
  apiKey: string
  fetch: FetchMinimo
  crearToken: (uid: string) => Promise<string>
  /** null: la cuenta todavía no tiene correo y hay que usar VERIFY_EMAIL. */
  correoActual?: string | null
  verificado?: boolean
}): Promise<void> {
  if (!opciones.apiKey) throw new Error("sin-api-key")
  const token = await opciones.crearToken(opciones.uid)
  const sesion = await opciones.fetch(`${IDENTIDAD}signInWithCustomToken?key=${encodeURIComponent(opciones.apiKey)}`, {
    method: "POST",
    headers: encabezadosCorreo(),
    body: JSON.stringify(peticionToken(token)),
  })
  if (!sesion.ok) throw new Error("no-se-pudo-reenviar")
  const cuerpo = await sesion.json()
  const idToken =
    cuerpo && typeof cuerpo === "object" && "idToken" in cuerpo && typeof cuerpo.idToken === "string"
      ? cuerpo.idToken
      : ""
  if (!idToken) throw new Error("no-se-pudo-reenviar")
  const actual = opciones.correoActual
  const mismo = typeof actual === "string" && actual.toLowerCase() === opciones.correo.toLowerCase()
  const verificar = actual === null || actual === "" || (mismo && opciones.verificado !== true)
  const peticion = verificar ? peticionVerificacion(idToken) : peticionCambioCorreo(idToken, opciones.correo)
  const envio = await opciones.fetch(`${IDENTIDAD}sendOobCode?key=${encodeURIComponent(opciones.apiKey)}`, {
    method: "POST",
    headers: encabezadosCorreo(),
    body: JSON.stringify(peticion),
  })
  if (!envio.ok) throw new Error("no-se-pudo-reenviar")
  if (verificar && !envioTrajoCorreo(await envio.json(), opciones.correo)) {
    throw new Error("no-se-pudo-reenviar")
  }
}
