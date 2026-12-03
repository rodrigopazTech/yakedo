import type { AlmacenClave } from "./almacen-metodo.ts"

const CLAVE = "yakedo.correo-despues"

function leerUids(almacen: AlmacenClave | null): Set<string> {
  const crudo = almacen?.getItem(CLAVE)
  if (!crudo) return new Set()
  try {
    const dato: unknown = JSON.parse(crudo)
    if (!Array.isArray(dato)) return new Set()
    return new Set(dato.filter((item) => typeof item === "string"))
  } catch {
    return new Set()
  }
}

function guardarUids(almacen: AlmacenClave | null, uids: Set<string>): void {
  almacen?.setItem(CLAVE, JSON.stringify([...uids]))
}

/** La persona dejó el correo para después. Queda guardado por cuenta, no solo en memoria. */
export function marcarCorreoDespues(almacen: AlmacenClave | null, uid: string): void {
  const uids = leerUids(almacen)
  uids.add(uid)
  guardarUids(almacen, uids)
}

export function correoQuedoParaDespues(almacen: AlmacenClave | null, uid: string): boolean {
  return leerUids(almacen).has(uid)
}
