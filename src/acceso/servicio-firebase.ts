import { FirebaseError } from "firebase/app"
import {
  GoogleAuthProvider,
  PhoneAuthProvider,
  RecaptchaVerifier,
  linkWithCredential,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithCredential,
  signInWithCustomToken,
  signInWithPopup,
  signOut,
  verifyBeforeUpdateEmail,
  type ActionCodeSettings,
  type Auth,
  type AuthCredential,
  type User,
  type UserCredential,
} from "firebase/auth"
import { clasificarErrorCodigo, esFalloDeRed, esTelefonoYaEnUso } from "./codigo.ts"
import type {
  MetodoEntrada,
  ResultadoCodigo,
  ResultadoGoogle,
  ServicioAuth,
  UsuarioSesion,
} from "./tipos.ts"

/** A dónde vuelve el enlace de confirmar correo. El dominio ya está autorizado en Firebase. */
export const URL_CONFIRMAR_CORREO = "https://yakedo-pos.web.app/"

export interface OpcionesServicio {
  /** Sustituye el envío con reCAPTCHA. Las pruebas del emulador lo usan. */
  enviarCodigo?: (telefonoE164: string) => Promise<string>
  /** Sustituye la ventana de Google. Las pruebas pasan una credencial del emulador. */
  solicitarGoogle?: () => Promise<UserCredential>
  /** Sustituye verifyBeforeUpdateEmail. Las pruebas en memoria lo usan. */
  verificarCorreo?: (usuario: User, correo: string, ajustes: ActionCodeSettings) => Promise<void>
  /** Sustituye sendEmailVerification cuando el correo ya está en la cuenta. */
  enviarAviso?: (usuario: User, ajustes: ActionCodeSettings) => Promise<void>
  /**
   * Anota el pendiente y, si la cuenta no tiene correo, lo pone antes de enviar.
   * Puede devolver un token nuevo: cambiar el correo invalida la sesión actual.
   */
  anotarCorreoPendiente?: (correo: string) => Promise<string | null | void>
  /** Sustituye signInWithCustomToken. Las pruebas lo usan. */
  entrarConToken?: (token: string) => Promise<void>
  /** Reenvía el enlace cuando ya no hay sesión del teléfono. */
  reenviarCorreoPendiente?: (correo: string) => Promise<void>
}

const verificadores = new WeakMap<Auth, RecaptchaVerifier>()

const IDIOMA_CORREO = "es-419"

function esCorreoAjeno(error: unknown): boolean {
  const codigo = codigoDe(error)
  return (
    codigo === "auth/email-already-in-use" ||
    codigo === "auth/email-already-exists" ||
    codigo === "functions/already-exists" ||
    codigo === "already-exists"
  )
}

/** Poner el correo deja el token viejo vencido. El token nuevo restablece la sesión. */
async function sesionTrasAnotar(
  auth: Auth,
  usuario: User,
  correo: string,
  opciones: OpcionesServicio,
): Promise<User> {
  const token = await opciones.anotarCorreoPendiente?.(correo)
  if (typeof token === "string" && token) {
    if (opciones.entrarConToken) await opciones.entrarConToken(token)
    else await signInWithCustomToken(auth, token)
  }
  const sesion = auth.currentUser ?? usuario
  await sesion.reload()
  if (sesion.getIdToken) await sesion.getIdToken(true)
  return sesion
}

function codigoDe(error: unknown): string {
  if (error instanceof FirebaseError) return error.code
  if (typeof error === "object" && error && "code" in error && typeof error.code === "string") {
    return error.code
  }
  return ""
}

function correoDelError(error: unknown): string | null {
  if (typeof error !== "object" || !error || !("customData" in error)) return null
  const datos = error.customData
  if (typeof datos !== "object" || !datos || !("email" in datos)) return null
  return typeof datos.email === "string" ? datos.email : null
}

export function mapearUsuario(usuario: User): UsuarioSesion {
  const proveedores: MetodoEntrada[] = []
  for (const dato of usuario.providerData) {
    if (dato.providerId === "phone") proveedores.push("telefono")
    if (dato.providerId === "google.com") proveedores.push("google")
  }
  return {
    uid: usuario.uid,
    telefono: usuario.phoneNumber,
    correo: usuario.email,
    correoVerificado: usuario.emailVerified,
    proveedores,
  }
}

function resultadoDeErrorCodigo(error: unknown): ResultadoCodigo {
  if (esFalloDeRed(error)) return { tipo: "sin-red" }
  const clase = clasificarErrorCodigo(codigoDe(error))
  if (clase === "incorrecto" || clase === "vencido") return { tipo: clase }
  return { tipo: "otro" }
}

async function enviarCodigoConRecaptcha(auth: Auth, telefonoE164: string): Promise<string> {
  const anterior = verificadores.get(auth)
  anterior?.clear()

  let contenedor = document.getElementById("yakedo-recaptcha")
  if (!contenedor) {
    contenedor = document.createElement("div")
    contenedor.id = "yakedo-recaptcha"
    contenedor.className = "recaptcha-invisible"
    document.body.append(contenedor)
  }

  const verificador = new RecaptchaVerifier(auth, contenedor, { size: "invisible" })
  verificadores.set(auth, verificador)

  try {
    const proveedor = new PhoneAuthProvider(auth)
    return await proveedor.verifyPhoneNumber(telefonoE164, verificador)
  } finally {
    verificador.clear()
    verificadores.delete(auth)
  }
}

export function crearServicioFirebase(auth: Auth, opciones: OpcionesServicio = {}): ServicioAuth {
  let credencialPendiente: AuthCredential | null = null
  let correoPendiente: string | null = null

  function guardarPendiente(error: unknown, respaldo?: AuthCredential): ResultadoGoogle | null {
    if (codigoDe(error) !== "auth/account-exists-with-different-credential") return null
    credencialPendiente =
      (error instanceof FirebaseError ? GoogleAuthProvider.credentialFromError(error) : null) ??
      respaldo ??
      null
    correoPendiente = correoDelError(error)
    return { tipo: "enlazar", correo: correoPendiente }
  }

  return {
    enviarCodigo(telefonoE164) {
      if (opciones.enviarCodigo) return opciones.enviarCodigo(telefonoE164)
      return enviarCodigoConRecaptcha(auth, telefonoE164)
    },

    async confirmarCodigo(verificacionId, codigo) {
      try {
        const credencial = PhoneAuthProvider.credential(verificacionId, codigo)
        const resultado = await signInWithCredential(auth, credencial)
        return { tipo: "sesion", usuario: mapearUsuario(resultado.user) }
      } catch (error) {
        return resultadoDeErrorCodigo(error)
      }
    },

    async entrarConGoogle() {
      try {
        const resultado = opciones.solicitarGoogle
          ? await opciones.solicitarGoogle()
          : await signInWithPopup(auth, proveedorGoogle())
        credencialPendiente = null
        correoPendiente = null
        return { tipo: "sesion", usuario: mapearUsuario(resultado.user) }
      } catch (error) {
        const enlace = guardarPendiente(error)
        if (enlace) return enlace
        throw error
      }
    },

    correoGooglePendiente() {
      return correoPendiente
    },

    async enlazarGooglePendiente() {
      const usuario = auth.currentUser
      if (!usuario || !credencialPendiente) return { tipo: "otro" }
      try {
        const resultado = await linkWithCredential(usuario, credencialPendiente)
        credencialPendiente = null
        correoPendiente = null
        return { tipo: "sesion", usuario: mapearUsuario(resultado.user) }
      } catch (error) {
        return resultadoDeErrorCodigo(error)
      }
    },

    async guardarCorreo(correo) {
      let usuario = auth.currentUser
      if (!usuario) throw new Error("No hay sesión para guardar el correo.")
      const verificar = opciones.verificarCorreo ?? verifyBeforeUpdateEmail
      const enviarAviso = opciones.enviarAviso ?? sendEmailVerification
      const ajustes = { url: URL_CONFIRMAR_CORREO }
      auth.languageCode = IDIOMA_CORREO
      try {
        // Sin correo en la cuenta, verifyBeforeUpdateEmail resuelve y no manda
        // el enlace. Primero se anota (y la función pone el correo). Ponerlo
        // invalida el token de la sesión, así que se entra con el token nuevo
        // antes de recargar y de enviar. Si no queda un correo, no se dice que ya se mandó.
        if (opciones.anotarCorreoPendiente) {
          usuario = await sesionTrasAnotar(auth, usuario, correo, opciones)
        } else if (!usuario.email) {
          throw Object.assign(new Error("auth/operation-not-allowed"), { code: "auth/operation-not-allowed" })
        }
        auth.languageCode = IDIOMA_CORREO
        if (!usuario.email) {
          throw Object.assign(new Error("auth/operation-not-allowed"), { code: "auth/operation-not-allowed" })
        }
        const yaEsEse = usuario.email.toLowerCase() === correo.toLowerCase()
        if (yaEsEse) {
          if (!usuario.emailVerified) await enviarAviso(usuario, ajustes)
        } else {
          await verificar(usuario, correo, ajustes)
        }
        await usuario.reload()
        const mapeado = mapearUsuario(usuario)
        const correoEnCuenta = mapeado.correo?.toLowerCase() === correo.toLowerCase()
        return {
          tipo: "guardado",
          usuario: {
            ...mapeado,
            correo,
            correoVerificado: correoEnCuenta && mapeado.correoVerificado,
          },
        }
      } catch (error) {
        if (esCorreoAjeno(error)) return { tipo: "en-uso" }
        throw error
      }
    },

    async reenviarCorreoPendiente(correo) {
      if (!opciones.reenviarCorreoPendiente) throw new Error("No hay reenvío de correo.")
      await opciones.reenviarCorreoPendiente(correo)
    },

    async reenviarAvisoCorreo(correo) {
      const usuario = auth.currentUser
      if (!usuario) throw new Error("No hay sesión para enviar el aviso.")
      const enviarAviso = opciones.enviarAviso ?? sendEmailVerification
      const verificar = opciones.verificarCorreo ?? verifyBeforeUpdateEmail
      const ajustes = { url: URL_CONFIRMAR_CORREO }
      const destino = correo?.trim().toLowerCase() || null
      auth.languageCode = IDIOMA_CORREO
      let sesion = usuario
      if (destino && opciones.anotarCorreoPendiente && usuario.email?.toLowerCase() !== destino) {
        sesion = await sesionTrasAnotar(auth, usuario, destino, opciones)
      } else {
        await usuario.reload()
      }
      auth.languageCode = IDIOMA_CORREO
      if (!sesion.email) {
        throw Object.assign(new Error("auth/operation-not-allowed"), { code: "auth/operation-not-allowed" })
      }
      if (destino && sesion.email.toLowerCase() !== destino) {
        await verificar(sesion, destino, ajustes)
        return
      }
      if (!sesion.emailVerified) await enviarAviso(sesion, ajustes)
    },

    async recargarUsuario() {
      const usuario = auth.currentUser
      if (!usuario) return null
      await usuario.reload()
      return mapearUsuario(usuario)
    },

    async confirmarVinculoTelefono(verificacionId, codigo) {
      const usuario = auth.currentUser
      if (!usuario) return { tipo: "otro" }
      try {
        const credencial = PhoneAuthProvider.credential(verificacionId, codigo)
        const resultado = await linkWithCredential(usuario, credencial)
        try {
          await resultado.user.reload()
        } catch {
          // El vínculo ya quedó. Se muestra lo que tenga la sesión.
        }
        return { tipo: "sesion", usuario: mapearUsuario(resultado.user) }
      } catch (error) {
        if (esTelefonoYaEnUso(codigoDe(error))) return { tipo: "telefono-en-uso" }
        return resultadoDeErrorCodigo(error)
      }
    },

    cerrarSesion() {
      return signOut(auth)
    },

    observar(oyente) {
      return onAuthStateChanged(auth, (usuario) => {
        if (!usuario) {
          oyente(null)
          return
        }
        // El enlace deja el correo en el servidor. La caché del navegador
        // sigue sin él hasta recargar.
        void usuario.reload().then(
          () => oyente(mapearUsuario(usuario)),
          () => oyente(mapearUsuario(usuario)),
        )
      })
    },
  }
}

function proveedorGoogle(): GoogleAuthProvider {
  const proveedor = new GoogleAuthProvider()
  proveedor.setCustomParameters({ prompt: "select_account" })
  return proveedor
}
