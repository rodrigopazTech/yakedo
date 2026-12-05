import type { ReactNode } from "react"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"

/**
 * Encabezado de las pantallas de cobro.
 * En tablet muestra la etiqueta junto a la flecha.
 * En celular (clase `.encabezado-movil`, corte 840 px) solo queda la flecha de 44 px,
 * el título y el subtítulo en dos líneas, y la acción compacta a la derecha.
 * El flujo de venta en celular puede usar este componente o la misma clase.
 */
export function EncabezadoMovil({
  titulo,
  subtitulo,
  alRegresar,
  etiqueta = "Regresar",
  clase = "n-encabezado",
  accion,
}: {
  titulo: string
  subtitulo?: string | null
  alRegresar: () => void
  etiqueta?: string
  clase?: string
  accion?: ReactNode
}) {
  return (
    <header className={`${clase} encabezado-movil`}>
      <button className="boton-regresar encabezado-movil-regresar" type="button" aria-label={etiqueta} onClick={alRegresar}>
        <img src={iconoRegresar} alt="" width={22} height={22} />
        <span className="encabezado-movil-etiqueta">{etiqueta}</span>
      </button>
      <div className="encabezado-movil-titulos">
        <h1>{titulo}</h1>
        {subtitulo ? <p>{subtitulo}</p> : null}
      </div>
      {accion}
    </header>
  )
}
