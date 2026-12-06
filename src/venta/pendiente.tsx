import { Icono } from "./iconos.tsx"

/** Tarjeta de un pedido en Pendientes. Los botones quedan en su propia capa para que el toque llegue. */
export function TarjetaPendiente({
  hora,
  numero,
  lineas,
  resumen,
  total,
  estado,
  puedeCancelar,
  bloqueo,
  alCancelar,
  alCobrar,
}: {
  hora: string
  numero: string
  lineas: string[]
  resumen: string
  total: string
  estado: string
  puedeCancelar: boolean
  bloqueo: string | null
  alCancelar: () => void
  alCobrar: () => void
}) {
  const cobrando = estado.startsWith("Cobrando")
  return (
    <article className="n-pendiente">
      <div className="n-pendiente-fila">
        <div className="n-pendiente-textos">
          <p>{hora} · {numero}</p>
          <ul className="n-pendiente-lineas">
            {lineas.map((linea, indice) => (
              <li key={`${indice}-${linea}`}>{linea}</li>
            ))}
          </ul>
          <small className="n-pendiente-resumen">{resumen}</small>
          <strong className={cobrando ? "n-pendiente-estado n-pendiente-cobrando" : "n-pendiente-estado"}>
            {cobrando ? <span className="n-solo-movil"><Icono nombre="reloj" tamano={16} /></span> : null}
            {estado}
          </strong>
        </div>
        <b className="n-pendiente-total">{total}</b>
      </div>
      <div className="n-pendiente-acciones">
        <button className="n-pendiente-cancelar" type="button" disabled={!puedeCancelar} onClick={alCancelar}>Cancelar pedido</button>
        <button className="boton-principal" type="button" onClick={alCobrar}>Cobrar</button>
      </div>
      {bloqueo ? <small className="n-pendiente-aviso">{bloqueo}</small> : null}
    </article>
  )
}
