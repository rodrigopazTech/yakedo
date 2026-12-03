import { formatearTelefonoVisible } from "./numero.ts"
import {
  TEXTO_CIERRE_GOOGLE,
  TEXTO_CIERRE_NUMERO,
  TEXTO_COBRO_ACTIVO,
} from "./textos.ts"
import type { MetodoEntrada, UsuarioSesion } from "./tipos.ts"

export type DestinoTrasEntrar = "correo" | "dentro"

export interface DecisionCierre {
  permitido: boolean
  aviso: string | null
}

/**
 * El teléfono sin correo pasa por ese paso, salvo que ya haya elegido
 * agregarlo después. Esa decisión vive fuera de React, por cuenta.
 */
export function destinoTrasTelefono(
  usuario: UsuarioSesion,
  correoDespues = false,
): DestinoTrasEntrar {
  if (correoDespues || usuario.correo) return "dentro"
  return "correo"
}

/**
 * La recarga trae teléfono y correo nuevos. Si todavía no llegaron,
 * se conserva lo que la sesión ya mostraba.
 */
export function usuarioFresco(
  actual: UsuarioSesion | null,
  entrante: UsuarioSesion,
): UsuarioSesion {
  if (!actual || actual.uid !== entrante.uid) return entrante
  const pendienteLocal = Boolean(
    actual.correo &&
      !actual.correoVerificado &&
      actual.correo.toLowerCase() !== (entrante.correo ?? "").toLowerCase(),
  )
  return {
    ...entrante,
    telefono: entrante.telefono ?? actual.telefono,
    correo: pendienteLocal ? actual.correo : (entrante.correo ?? actual.correo),
    correoVerificado: pendienteLocal ? false : entrante.correo ? entrante.correoVerificado : actual.correoVerificado,
    proveedores: entrante.proveedores.length > 0 ? entrante.proveedores : actual.proveedores,
  }
}

export function mismoNegocio(uidA: string, uidB: string): boolean {
  return uidA === uidB
}

/**
 * Google se enlaza solo si el correo ya está guardado, confirmado
 * y es el mismo de la credencial pendiente.
 */
export function debeEnlazarGoogle(
  usuario: UsuarioSesion,
  correoPendiente: string | null,
): boolean {
  if (!usuario.correo || !usuario.correoVerificado) return false
  if (!correoPendiente) return true
  return usuario.correo.toLowerCase() === correoPendiente.toLowerCase()
}

export function inferirMetodo(usuario: UsuarioSesion): MetodoEntrada {
  if (usuario.proveedores.length === 1) return usuario.proveedores[0]
  if (!usuario.telefono && usuario.proveedores.includes("google")) return "google"
  if (usuario.telefono) return "telefono"
  return "google"
}

/**
 * Con Google se muestra el correo. La miniatura 185:4962 pone un teléfono
 * en «Entraste con»; ese valor está mal en el archivo.
 */
export function textoEntrasteCon(usuario: UsuarioSesion, metodo: MetodoEntrada): string {
  if (metodo === "google") {
    return usuario.correo ? `Google · ${usuario.correo}` : "Google"
  }
  return formatearTelefonoVisible(usuario.telefono) || usuario.correo || ""
}

export function textoDeCierre(metodo: MetodoEntrada): string {
  if (metodo === "google") return TEXTO_CIERRE_GOOGLE
  return TEXTO_CIERRE_NUMERO
}

/** Bandera inyectable mientras el cobro CoDi no existe. `?cobroActivo=1` la prende. */
export function leerCobroActivo(busqueda: string): boolean {
  return new URLSearchParams(busqueda).get("cobroActivo") === "1"
}

export function decisionDeCierre(hayCobroActivo: boolean): DecisionCierre {
  if (hayCobroActivo) {
    return { permitido: false, aviso: TEXTO_COBRO_ACTIVO }
  }
  return { permitido: true, aviso: null }
}

export function correoUtil(valor: string): boolean {
  const correo = valor.trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
}

export function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase()
}
