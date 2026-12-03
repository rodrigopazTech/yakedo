import { describe, expect, it } from "vitest"
import { imagenDeBurbuja } from "./dominio.ts"
import { LADO_IMAGEN, medidasImagen } from "./imagen.ts"

describe("imagen de categoría", () => {
  it("encoge el lado largo a 512 y no agranda una foto chica", () => {
    expect(medidasImagen(2000, 1000)).toEqual({ ancho: 512, alto: 256 })
    expect(medidasImagen(1000, 2000, LADO_IMAGEN)).toEqual({ ancho: 256, alto: 512 })
    expect(medidasImagen(320, 240)).toEqual({ ancho: 320, alto: 240 })
    expect(medidasImagen(0, 0)).toEqual({ ancho: 1, alto: 1 })
  })

  it("usa la foto de la categoría y, si no hay, la del producto", () => {
    expect(imagenDeBurbuja("categoria.jpg", "producto.jpg")).toBe("categoria.jpg")
    expect(imagenDeBurbuja(null, "producto.jpg")).toBe("producto.jpg")
    expect(imagenDeBurbuja(null, null)).toBeNull()
  })
})
