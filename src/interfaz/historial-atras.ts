import { useEffect, useRef } from "react"

/** Atrás del navegador hace lo mismo que la flecha o el tache de la pantalla actual. */
export type AccionAtras =
  | "nada"
  | "cerrar-dialogo"
  | "cerrar-ticket"
  | "cerrar-panel"
  | "lista-historial"
  | "catalogo"
  | "editar"
  | "cobrar"
  | "sin-red"
  | "libre"
  | "ticket"
  | "ajustes"
  | "venta-app"

export function accionAtras(estado: {
  app: string
  vista: string
  ticket: boolean
  panel: boolean
  detalle: boolean
  dialogo: boolean
  divisionLibre: boolean
  ventaLocal: boolean
}): AccionAtras {
  if (estado.dialogo) return "cerrar-dialogo"
  if (estado.app === "nombre" || estado.app === "cambiar") return "ajustes"
  if (estado.app === "ajustes" || estado.app === "estado") return "venta-app"
  if (estado.panel) return "cerrar-panel"
  if (estado.ticket && estado.vista === "venta") return "cerrar-ticket"
  if (estado.detalle && estado.vista === "historial") return "lista-historial"
  if (estado.vista === "producto") return "editar"
  if (estado.vista === "efectivo") return estado.ventaLocal ? "sin-red" : "cobrar"
  if (estado.vista === "cobrar") return "ticket"
  if (estado.vista === "dividir") return estado.divisionLibre ? "libre" : "ticket"
  if (
    estado.vista === "historial" ||
    estado.vista === "editar" ||
    estado.vista === "libre" ||
    estado.vista === "qr" ||
    estado.vista === "vencido" ||
    estado.vista === "yaquedo" ||
    estado.vista === "sin-red" ||
    estado.vista === "partes"
  ) {
    return "catalogo"
  }
  return "nada"
}

/** Deja una entrada de más para que Atrás no salga de la app, y la repone después de usarla. */
export function useTrampaAtras(activo: boolean, alAtras: () => void) {
  const alAtrasRef = useRef(alAtras)
  alAtrasRef.current = alAtras
  useEffect(() => {
    if (!activo) return
    if (!history.state?.yakedoTrampa) history.pushState({ yakedoTrampa: true }, "")
    const onPop = () => {
      alAtrasRef.current()
      history.pushState({ yakedoTrampa: true }, "")
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [activo])
}
