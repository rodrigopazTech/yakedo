/** Tarjeta de un pedido en Pendientes. Los botones quedan en su propia capa para que el toque llegue. */
export function TarjetaPendiente({
  hora,
  numero,
  lineas,
  estado,
  puedeCancelar,
  bloqueo,
  alCancelar,
  alCobrar,
}: {
  hora: string
  numero: string
  lineas: string[]
  estado: string
  puedeCancelar: boolean
  bloqueo: string | null
  alCancelar: () => void
  alCobrar: () => void
}) {
  return (
    <article className="n-pendiente">
      <p>{hora} · {numero}</p>
      <ul>
        {lineas.map((linea, indice) => (
          <li key={`${indice}-${linea}`}>{linea}</li>
        ))}
      </ul>
      <strong className="n-pendiente-estado">{estado}</strong>
      <div className="n-pendiente-acciones">
        <button type="button" disabled={!puedeCancelar} onClick={alCancelar}>Cancelar pedido</button>
        <button className="boton-principal" type="button" onClick={alCobrar}>Cobrar</button>
      </div>
      {bloqueo ? <small>{bloqueo}</small> : null}
    </article>
  )
}
