import type { ReactNode } from "react"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"
import { Icono } from "../venta/iconos.tsx"

/**
 * Encabezado de las pantallas de cobro.
 * En tablet muestra la etiqueta junto a la flecha.
 * En celular (clase `.encabezado-movil`, corte 840 px) queda la flecha de 44 px
 * a la izquierda cuando es un paso del flujo, o un tache de 44 px a la derecha
 * cuando la pantalla se abrió desde el catálogo (`cerrar`).
 * El título y el subtítulo van en dos líneas, y la acción compacta a la derecha.
 */
export function EncabezadoMovil({
  titulo,
  subtitulo,
  alRegresar,
  etiqueta = "Regresar",
  clase = "n-encabezado",
  accion,
  cerrar = false,
}: {
  titulo: string
  subtitulo?: string | null
  alRegresar: () => void
  etiqueta?: string
  clase?: string
  accion?: ReactNode
  /** En celular, tache a la derecha. En tablet se sigue viendo la flecha con su etiqueta. */
  cerrar?: boolean
}) {
  return (
    <header className={`${clase} encabezado-movil${cerrar ? " encabezado-movil-con-cierre" : ""}`}>
      <button className="boton-regresar encabezado-movil-regresar" type="button" aria-label={etiqueta} onClick={alRegresar}>
        <img src={iconoRegresar} alt="" width={22} height={22} />
        <span className="encabezado-movil-etiqueta">{etiqueta}</span>
      </button>
      <div className="encabezado-movil-titulos">
        <h1>{titulo}</h1>
        {subtitulo ? <p>{subtitulo}</p> : null}
      </div>
      {cerrar ? (
        <button className="encabezado-movil-cerrar" type="button" aria-label="Cerrar" onClick={alRegresar}>
          <Icono nombre="cerrar" tamano={22} />
        </button>
      ) : null}
      {accion}
    </header>
  )
}
