export function esRutaTerminos(pathname: string): boolean {
  return /^\/terminos\/?$/i.test(pathname);
}

export function esRutaPrivacidad(pathname: string): boolean {
  return /^\/privacidad\/?$/i.test(pathname);
}
