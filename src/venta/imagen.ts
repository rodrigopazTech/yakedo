export const LADO_IMAGEN = 512

export function medidasImagen(ancho: number, alto: number, lado = LADO_IMAGEN): { ancho: number; alto: number } {
  const mayor = Math.max(ancho, alto)
  if (mayor <= 0) return { ancho: 1, alto: 1 }
  if (mayor <= lado) return { ancho: Math.max(1, Math.round(ancho)), alto: Math.max(1, Math.round(alto)) }
  const escala = lado / mayor
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  }
}

export async function comprimirImagen(archivo: Blob, lado = LADO_IMAGEN): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo)
  try {
    const medidas = medidasImagen(bitmap.width, bitmap.height, lado)
    const lienzo = document.createElement("canvas")
    lienzo.width = medidas.ancho
    lienzo.height = medidas.alto
    const contexto = lienzo.getContext("2d")
    if (!contexto) throw new Error("lienzo")
    contexto.drawImage(bitmap, 0, 0, medidas.ancho, medidas.alto)
    const blob = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, "image/jpeg", 0.82))
    if (!blob) throw new Error("lienzo")
    return blob
  } finally {
    bitmap.close()
  }
}
