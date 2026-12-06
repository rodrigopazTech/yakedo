import { EncabezadoMovil } from "../interfaz/encabezado-movil.tsx"
import type { VistaCobroLibre } from "./dominio.ts"
import { Teclado } from "./teclado.tsx"

/** Cobro libre. En tablet queda en dos columnas; en celular el orden lo arma el CSS. */
export function PantallaCobroLibre({
  vista,
  concepto,
  alConcepto,
  alTecla,
  alCerrar,
  alCobrar,
  alDividir,
  dividirDeshabilitado,
}: {
  vista: VistaCobroLibre
  concepto: string
  alConcepto: (valor: string) => void
  alTecla: (tecla: string) => void
  alCerrar: () => void
  alCobrar: () => void
  alDividir: () => void
  dividirDeshabilitado: boolean
}) {
  return (
    <main className="n-libre-pantalla">
      <EncabezadoMovil
        titulo={vista.titulo}
        subtitulo={vista.apoyo}
        etiqueta="Catálogo"
        cerrar
        alRegresar={alCerrar}
      />
      {vista.ticketGuardado ? <p className="n-libre-guardado">{vista.ticketGuardado}</p> : null}
      <div className="n-libre-cuerpo">
        <section>
          <h2 className="n-libre-pregunta">{vista.pregunta}</h2>
          <p className={vista.errorMonto ? "n-monto n-monto-error" : "n-monto"}>{vista.monto}</p>
          <p className={vista.errorMonto ? "n-libre-ayuda n-error" : "n-libre-ayuda"}>{vista.ayudaMonto}</p>
          <label className="n-libre-concepto">
            {vista.conceptoEtiqueta}
            <input
              value={concepto}
              placeholder={vista.conceptoPlaceholder}
              onChange={(evento) => alConcepto(evento.target.value)}
            />
          </label>
          <p className="n-libre-concepto-ayuda">
            <span className={vista.alLimite ? "n-error" : ""}>{vista.ayudaConcepto}</span>
            <span>{vista.contador}</span>
          </p>
        </section>
        <aside>
          <Teclado punto alTecla={alTecla} />
          <button className="boton-principal n-libre-cobrar" type="button" disabled={!vista.puedeCobrar} onClick={alCobrar}>
            {vista.cobrar}
          </button>
          <button className="boton-secundario n-libre-dividir" type="button" disabled={dividirDeshabilitado} onClick={alDividir}>
            Dividir cuenta
          </button>
          <p className="n-libre-despues">{vista.despues}</p>
        </aside>
      </div>
    </main>
  )
}
