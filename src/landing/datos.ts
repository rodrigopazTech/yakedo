export interface CredencialesDemo {
  telefono: string
  codigo: string
}

export function esRutaLanding(pathname: string): boolean {
  return /^\/landing\/?$/i.test(pathname)
}

export function leerCredencialesDemo(
  env: Record<string, string | undefined> = import.meta.env as Record<string, string | undefined>,
): CredencialesDemo | null {
  const telefono = (env.VITE_DEMO_TELEFONO ?? "").trim()
  const codigo = (env.VITE_DEMO_CODIGO ?? "").trim()
  if (!telefono || !codigo) return null
  return { telefono, codigo }
}
