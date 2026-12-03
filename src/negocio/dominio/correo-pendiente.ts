/** Decisión al entrar con Google si el correo sigue pendiente en una cuenta de teléfono. */

export type DecisionCorreoGoogle = "seguir" | "bloquear" | "limpiar"

export function normalizarCorreoPendiente(valor: string): string {
  return valor.trim().toLowerCase()
}

export function correoPendienteUtil(valor: string): boolean {
  const correo = normalizarCorreoPendiente(valor)
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
}

/**
 * Una cuenta de teléfono no tiene correo. `verifyBeforeUpdateEmail` responde
 * éxito y no manda nada (la protección de enumeración esconde el fallo).
 * Hay que poner el correo en la cuenta, sin marcarlo verificado, y después
 * mandar el aviso de verificación.
 */
export function debePonerCorreoEnLaCuenta(
  email: string | null | undefined,
  verificado: boolean,
  correo: string,
): boolean {
  if (!email) return true
  if (email.toLowerCase() !== correo.toLowerCase()) return false
  return !verificado
}

export type VistaCorreoAjustes =
  | { tipo: "verificado"; correo: string }
  | { tipo: "pendiente"; correo: string }
  | { tipo: "vacio" }

/** El verificado gana si es el mismo. Uno distinto sigue pendiente de confirmar. */
export function vistaCorreoAjustes(
  correo: string | null,
  verificado: boolean,
  pendiente: string | null,
): VistaCorreoAjustes {
  const anotado = pendiente?.trim() || null
  if (anotado && (!correo || !verificado || anotado.toLowerCase() !== correo.toLowerCase())) {
    return { tipo: "pendiente", correo: anotado }
  }
  if (correo && verificado) return { tipo: "verificado", correo }
  if (correo) return { tipo: "pendiente", correo }
  return { tipo: "vacio" }
}

export async function idCorreoPendiente(correo: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizarCorreoPendiente(correo))
  const hash = await crypto.subtle.digest("SHA-256", bytes)
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

/**
 * Un Google nuevo, sin negocio, se bloquea solo si otra cuenta dejó ese correo
 * pendiente y todavía no lo tiene como correo de la cuenta.
 */
export function decidirCorreoGoogle(entrada: {
  tieneNegocio: boolean
  uidGoogle: string
  pendienteUid: string | null
  telefonoYaTieneElCorreo: boolean
  existeUsuarioTelefono: boolean
}): DecisionCorreoGoogle {
  if (entrada.tieneNegocio) return "seguir"
  if (!entrada.pendienteUid || entrada.pendienteUid === entrada.uidGoogle) return "seguir"
  if (!entrada.existeUsuarioTelefono || entrada.telefonoYaTieneElCorreo) return "limpiar"
  return "bloquear"
}
