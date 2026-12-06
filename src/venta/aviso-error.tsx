import { useRef } from "react"

export const AVISO_ERROR_MS = 5_000

/** Aviso rojo. Se cierra con el tache, al deslizarlo o solo, a los pocos segundos. */
export function AvisoError({ texto, alCerrar }: { texto: string; alCerrar: () => void }) {
  const inicio = useRef<number | null>(null)
  return (
    <div
      className="n-error-flotante"
      role="alert"
      onPointerDown={(evento) => { inicio.current = evento.clientX }}
      onPointerUp={(evento) => {
        if (inicio.current != null && evento.clientX - inicio.current > 56) alCerrar()
        inicio.current = null
      }}
    >
      <p>{texto}</p>
      <button type="button" aria-label="Cerrar" onClick={alCerrar}>×</button>
    </div>
  )
}
