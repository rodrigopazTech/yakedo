import type { ReactNode } from "react"
import iconoRegresar from "../acceso/activos/icono-regresar.svg"
import { Icono } from "../venta/iconos.tsx"

/**
 * Encabezado de las pantallas de cobro.
 * En tablet muestra la etiqueta junto a la flecha.
 * En celular (clase `.encabezado-movil`, corte 840 px) queda la flecha de 44 px
 * a la izquierda cuando es un paso del flujo, o un tache de 44 px a la derecha
 * cuando la pantalla se abrió desde el catálogo (`cerrar`).
 * El detalle del historial lleva las dos: la flecha regresa un paso y el tache cierra.
 * `sinFlecha` es para Vencido y ¡Ya quedó!, que en celular no regresan.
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
  conservarFlecha = false,
  alCerrar,
  sinFlecha = false,
}: {
  titulo: string
  subtitulo?: string | null
  alRegresar: () => void
  etiqueta?: string
  clase?: string
  accion?: ReactNode
  /** En celular, tache a la derecha. En tablet se sigue viendo la flecha con su etiqueta. */
  cerrar?: boolean
  /** En celular conserva la flecha junto al tache. La flecha usa `alRegresar` y el tache `alCerrar`. */
  conservarFlecha?: boolean
  alCerrar?: () => void
  /** En celular oculta la flecha. En tablet se sigue viendo. */
  sinFlecha?: boolean
}) {
  const clases = [
    clase,
    "encabezado-movil",
    cerrar && !conservarFlecha ? "encabezado-movil-con-cierre" : "",
    cerrar && conservarFlecha ? "encabezado-movil-con-ambos" : "",
    sinFlecha ? "encabezado-movil-sin-flecha" : "",
  ].filter(Boolean).join(" ")
  return (
    <header className={clases}>
      <button className="boton-regresar encabezado-movil-regresar" type="button" aria-label={etiqueta} onClick={alRegresar}>
        <img src={iconoRegresar} alt="" width={22} height={22} />
        <span className="encabezado-movil-etiqueta">{etiqueta}</span>
      </button>
      <div className="encabezado-movil-titulos">
        <h1>{titulo}</h1>
        {subtitulo ? <p>{subtitulo}</p> : null}
      </div>
      {cerrar ? (
        <button className="encabezado-movil-cerrar" type="button" aria-label="Cerrar" onClick={alCerrar ?? alRegresar}>
          <Icono nombre="cerrar" tamano={22} />
        </button>
      ) : null}
      {accion}
    </header>
  )
}
