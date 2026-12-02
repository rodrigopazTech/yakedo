import { getAuth } from "firebase-admin/auth"
import { getFirestore } from "firebase-admin/firestore"
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https"
import { defineString } from "firebase-functions/params"
import {
  correoPendienteUtil,
  decidirCorreoGoogle,
  idCorreoPendiente,
  normalizarCorreoPendiente,
} from "../../src/negocio/dominio/correo-pendiente.ts"
import { enviarVerificacionCambio } from "../../src/negocio/dominio/reenvio-correo.ts"

/** Misma web API key pública del cliente. Vacía hasta que Rodrigo la configure. No es secreto de Pey. */
const webApiKey = defineString("WEB_API_KEY", { default: "" })

const ESPERA_REENVIO_MS = 60_000

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : ""
}

function uidDe(request: CallableRequest<unknown>): string {
  if (!request.auth) throw new HttpsError("unauthenticated", "Entra para continuar.")
  return request.auth.uid
}

function correoDe(request: CallableRequest<unknown>): string {
  const datos = request.data && typeof request.data === "object" ? (request.data as Record<string, unknown>) : {}
  return normalizarCorreoPendiente(texto(datos.correo))
}

export const anotarCorreoPendiente = onCall(async (request) => {
  const uid = uidDe(request)
  const correo = correoDe(request)
  if (!correoPendienteUtil(correo)) throw new HttpsError("invalid-argument", "Revisa el correo.")
  const telefono = request.auth?.token.phone_number
  if (typeof telefono !== "string" || !telefono) {
    throw new HttpsError("failed-precondition", "Entra con tu teléfono para guardar el correo.")
  }
  const ref = getFirestore().doc(`correosPendientes/${await idCorreoPendiente(correo)}`)
  await getFirestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (snap.exists && snap.get("uid") !== uid) {
      throw new HttpsError("already-exists", "Ese correo ya está pendiente en otra cuenta.")
    }
    const ahora = Date.now()
    tx.set(ref, { uid, correo, creadoEn: ahora, ultimoEnvioEn: ahora })
  })
  return { ok: true }
})

export const revisarCorreoGoogle = onCall(async (request) => {
  const uid = uidDe(request)
  const correoToken = request.auth?.token.email
  const correo = typeof correoToken === "string" ? normalizarCorreoPendiente(correoToken) : ""
  if (!correoPendienteUtil(correo)) return { pendiente: false }
  const db = getFirestore()
  const negocio = await db.doc(`negocios/${uid}`).get()
  const ref = db.doc(`correosPendientes/${await idCorreoPendiente(correo)}`)
  const pend = await ref.get()
  const pendienteUid = pend.exists && typeof pend.get("uid") === "string" ? String(pend.get("uid")) : null
  let existeUsuarioTelefono = false
  let telefonoYaTieneElCorreo = false
  if (pendienteUid && pendienteUid !== uid) {
    const otro = await getAuth().getUser(pendienteUid).catch(() => null)
    existeUsuarioTelefono = Boolean(otro)
    telefonoYaTieneElCorreo = (otro?.email ?? "").toLowerCase() === correo
  }
  const decision = decidirCorreoGoogle({
    tieneNegocio: negocio.exists,
    uidGoogle: uid,
    pendienteUid,
    telefonoYaTieneElCorreo,
    existeUsuarioTelefono,
  })
  if (decision === "limpiar") await ref.delete()
  if (decision !== "bloquear") return { pendiente: false }
  await getAuth().deleteUser(uid)
  return { pendiente: true }
})

export const reenviarCorreoPendiente = onCall(async (request) => {
  const correo = correoDe(request)
  if (!correoPendienteUtil(correo)) throw new HttpsError("invalid-argument", "Revisa el correo.")
  const ref = getFirestore().doc(`correosPendientes/${await idCorreoPendiente(correo)}`)
  const snap = await ref.get()
  if (!snap.exists || typeof snap.get("uid") !== "string") return { ok: false }
  const ultimo = snap.get("ultimoEnvioEn")
  if (typeof ultimo === "number" && Date.now() - ultimo < ESPERA_REENVIO_MS) return { ok: true }
  try {
    await enviarVerificacionCambio({
      uid: String(snap.get("uid")),
      correo,
      apiKey: webApiKey.value(),
      fetch: globalThis.fetch,
      crearToken: (id) => getAuth().createCustomToken(id),
    })
  } catch {
    return { ok: false }
  }
  await ref.update({ ultimoEnvioEn: Date.now() })
  return { ok: true }
})
