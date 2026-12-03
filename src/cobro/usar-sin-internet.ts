import { useEffect, useState } from "react"
import { EVENTO_SIMULAR, leerSimulacion } from "./almacen-tablet.ts"
import { modoSinInternet } from "./qr-fijo.ts"

function lineaInicial(): boolean {
  return typeof navigator === "undefined" || navigator.onLine
}

/** Red real (`online` / `offline`) más el interruptor de Ajustes. */
export function useModoSinInternet(): { enLinea: boolean; simular: boolean; sinInternet: boolean } {
  const [enLinea, setEnLinea] = useState(lineaInicial)
  const [simular, setSimular] = useState(leerSimulacion)
  useEffect(() => {
    const alinear = () => setEnLinea(navigator.onLine)
    const sim = () => setSimular(leerSimulacion())
    window.addEventListener("online", alinear)
    window.addEventListener("offline", alinear)
    window.addEventListener(EVENTO_SIMULAR, sim)
    return () => {
      window.removeEventListener("online", alinear)
      window.removeEventListener("offline", alinear)
      window.removeEventListener(EVENTO_SIMULAR, sim)
    }
  }, [])
  return { enLinea, simular, sinInternet: modoSinInternet(enLinea, simular) }
}
