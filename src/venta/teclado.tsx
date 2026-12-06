import { Icono } from "./iconos.tsx"

export function Teclado({ punto, alTecla }: { punto: boolean; alTecla: (tecla: string) => void }) {
  const teclas = punto ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "borrar"] : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "borrar"]
  return (
    <div className="n-teclado">
      {teclas.map((tecla) => (
        <button key={tecla} type="button" onClick={() => alTecla(tecla)}>
          {tecla === "borrar" ? <Icono nombre="borrar" tamano={26} /> : tecla}
        </button>
      ))}
    </div>
  )
}
