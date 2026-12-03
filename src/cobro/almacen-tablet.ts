import {
  EVENTO_QR,
  EVENTO_SIMULAR,
  leerCola,
  leerQrGuardado,
  prefijoDispositivo,
  type QrFijoGuardado,
  type VentaLocal,
} from "./qr-fijo.ts"

const CLAVE_SIMULAR = "yakedo-simular-sin-internet"
const CLAVE_DISPOSITIVO = "yakedo-dispositivo"

function almacenamiento(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null
    return localStorage
  } catch {
    return null
  }
}

export function leerSimulacion(): boolean {
  return almacenamiento()?.getItem(CLAVE_SIMULAR) === "1"
}

export function guardarSimulacion(activa: boolean): void {
  const almacen = almacenamiento()
  if (!almacen) return
  almacen.setItem(CLAVE_SIMULAR, activa ? "1" : "0")
  window.dispatchEvent(new Event(EVENTO_SIMULAR))
}

export function leerPrefijo(): string {
  const almacen = almacenamiento()
  const guardado = almacen?.getItem(CLAVE_DISPOSITIVO) ?? ""
  if (/^[A-Z2-9]{4}$/.test(guardado)) return guardado
  const bytes = new Uint8Array(4)
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  const prefijo = prefijoDispositivo(bytes)
  almacen?.setItem(CLAVE_DISPOSITIVO, prefijo)
  return prefijo
}

export function tomarConsecutivo(uid: string): number {
  const almacen = almacenamiento()
  const clave = `yakedo-consecutivo-${uid}`
  const actual = Number(almacen?.getItem(clave) ?? "0")
  const siguiente = Number.isFinite(actual) && actual >= 0 ? Math.trunc(actual) + 1 : 1
  almacen?.setItem(clave, String(siguiente))
  return siguiente
}

function claveQr(uid: string): string {
  return `yakedo-qr-fijo-${uid}`
}

function claveVentas(uid: string): string {
  return `yakedo-ventas-sin-red-${uid}`
}

export function leerQrLocal(uid: string): QrFijoGuardado | null {
  const crudo = almacenamiento()?.getItem(claveQr(uid))
  if (!crudo) return null
  try {
    return leerQrGuardado(JSON.parse(crudo) as unknown)
  } catch {
    return null
  }
}

export function guardarQrLocal(uid: string, qr: QrFijoGuardado): void {
  const limpio = leerQrGuardado(qr)
  if (!limpio) return
  almacenamiento()?.setItem(claveQr(uid), JSON.stringify(limpio))
  window.dispatchEvent(new Event(EVENTO_QR))
}

export function leerVentasLocales(uid: string): VentaLocal[] {
  const crudo = almacenamiento()?.getItem(claveVentas(uid))
  if (!crudo) return []
  try {
    return leerCola(JSON.parse(crudo) as unknown)
  } catch {
    return []
  }
}

export function guardarVentasLocales(uid: string, cola: VentaLocal[]): void {
  almacenamiento()?.setItem(claveVentas(uid), JSON.stringify(cola))
}

export { EVENTO_QR, EVENTO_SIMULAR }
