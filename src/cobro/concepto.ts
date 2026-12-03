/**
 * Concepto que viaja a Pey en cada cobro CoDi.
 * Pey lo recorta a 40 (confirmado el 3 dic 2026, también en el aviso push).
 * Nonco: solo letras, números y espacios, sin acentos ni «#».
 * El desglose no entra. La nota del cobro libre (`pedido.concepto`) tampoco.
 */

/** Tope que Pey aplica. Nosotros recortamos antes para no mandar más. */
export const TOPE_CONCEPTO_PEY = 40

/**
 * La eñe se queda: es letra, no acento.
 * No está confirmado si Pey la acepta. Los textos de abajo no la usan.
 * Si Pey la rechaza, esta constante pasa a false y la eñe se vuelve n.
 */
export const CONSERVAR_ENIE = true

function sinAcentos(texto: string): string {
  return [...texto].map((letra) => {
    if (CONSERVAR_ENIE && (letra === "ñ" || letra === "Ñ")) return letra
    const base = CONSERVAR_ENIE ? letra : letra.replaceAll("ñ", "n").replaceAll("Ñ", "N")
    return base.normalize("NFD").replace(/\p{M}/gu, "")
  }).join("")
}

/** Deja letras, números y espacios. Colapsa espacios y corta a 40. Si no queda nada, regresa "". */
export function sanitizarConcepto(texto: string): string {
  const permitidos = CONSERVAR_ENIE ? /[^A-Za-z0-9ñÑ ]/g : /[^A-Za-z0-9 ]/g
  const limpio = sinAcentos(texto).replace(permitidos, "").replace(/ +/g, " ").trim()
  return [...limpio].slice(0, TOPE_CONCEPTO_PEY).join("")
}

function digitos(numero: number): string {
  const entero = Math.trunc(numero)
  if (!Number.isSafeInteger(entero)) return ""
  return String(Math.abs(entero))
}

/** QR normal. Ejemplo: `Yakedo T43`. Sin ceros a la izquierda y sin «#». */
export function conceptoQr(numero: number): string {
  return sanitizarConcepto(`Yakedo T${digitos(numero)}`)
}

/**
 * QR de una parte. `parte` es el índice del cobro, desde cero.
 * Ejemplo: parte 1 de 3 → `Yakedo T43 QR2 de 3`.
 */
export function conceptoQrDividido(numero: number, parte: number, total: number): string {
  const cual = digitos(Math.trunc(parte) + 1)
  return sanitizarConcepto(`Yakedo T${digitos(numero)} QR${cual} de ${digitos(total)}`)
}

/**
 * Aviso push, para cuando exista. La palabra va sin acento a propósito.
 * Ejemplo: `Yakedo T43 codigo 47`. Este issue no llama a POST /codi/pn.
 */
export function conceptoAviso(numero: number, codigo: number): string {
  return sanitizarConcepto(`Yakedo T${digitos(numero)} codigo ${digitos(codigo)}`)
}
