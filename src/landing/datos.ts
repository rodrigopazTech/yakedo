export function esRutaLanding(pathname: string): boolean {
  return /^\/landing(?:\.html)?\/?$/i.test(pathname)
}
