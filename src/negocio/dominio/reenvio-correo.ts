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

export async function enviarVerificacionCambio(opciones: {
  uid: string
  correo: string
  apiKey: string
  fetch: FetchMinimo
  crearToken: (uid: string) => Promise<string>
}): Promise<void> {
  if (!opciones.apiKey) throw new Error("sin-api-key")
  const token = await opciones.crearToken(opciones.uid)
  const sesion = await opciones.fetch(`${IDENTIDAD}signInWithCustomToken?key=${encodeURIComponent(opciones.apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(peticionToken(token)),
  })
  if (!sesion.ok) throw new Error("no-se-pudo-reenviar")
  const cuerpo = await sesion.json()
  const idToken =
    cuerpo && typeof cuerpo === "object" && "idToken" in cuerpo && typeof cuerpo.idToken === "string"
      ? cuerpo.idToken
      : ""
  if (!idToken) throw new Error("no-se-pudo-reenviar")
  const envio = await opciones.fetch(`${IDENTIDAD}sendOobCode?key=${encodeURIComponent(opciones.apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(peticionCambioCorreo(idToken, opciones.correo)),
  })
  if (!envio.ok) throw new Error("no-se-pudo-reenviar")
}
