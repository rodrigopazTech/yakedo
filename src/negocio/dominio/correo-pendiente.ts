/** Decisión al entrar con Google si el correo sigue pendiente en una cuenta de teléfono. */

export type DecisionCorreoGoogle = "seguir" | "bloquear" | "limpiar"

export function normalizarCorreoPendiente(valor: string): string {
  return valor.trim().toLowerCase()
}

export function correoPendienteUtil(valor: string): boolean {
  const correo = normalizarCorreoPendiente(valor)
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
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
