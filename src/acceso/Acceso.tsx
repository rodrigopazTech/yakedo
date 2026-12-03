import { Aplicacion } from "../negocio/Aplicacion.tsx"
import { formatearTelefonoVisible, aE164 } from "./numero.ts"
import {
  PantallaArranque,
  PantallaBienvenida,
  PantallaCodigo,
  PantallaConfirmaCorreo,
  PantallaCorreo,
  PantallaNumero,
} from "./pantallas.tsx"
import type { ServicioAuth } from "./tipos.ts"
import { useAcceso } from "./usar-acceso.ts"

export function Acceso({
  servicio,
  hayCobroActivo = false,
}: {
  servicio: ServicioAuth | null
  hayCobroActivo?: boolean
}) {
  const vista = useAcceso(servicio, hayCobroActivo)
  const paso = vista.paso

  if (paso.nombre === "cargando") {
    return <PantallaArranque />
  }

  if (paso.nombre === "bienvenida") {
    return (
      <PantallaBienvenida
        ocupado={vista.ocupado}
        dialogo={vista.dialogo}
        avisoReenvio={vista.avisoReenvio}
        alNumero={vista.entrarConNumero}
        alGoogle={vista.entrarConGoogle}
        alCerrarDialogo={vista.cerrarDialogo}
        alContinuarCoincidencia={vista.continuarCoincidencia}
        alReenviarPendiente={vista.reenviarPendiente}
        alEntrarConTelefono={vista.entrarConTelefono}
      />
    )
  }

  if (paso.nombre === "numero") {
    return (
      <PantallaNumero
        digitos={paso.digitos}
        error={paso.error}
        ocupado={vista.ocupado}
        vinculando={paso.vinculando}
        dialogo={vista.dialogo}
        alCambiar={vista.escribirNumero}
        alEnviar={vista.enviarNumero}
        alRegresar={vista.volver}
        alCerrarDialogo={vista.cerrarDialogo}
      />
    )
  }

  if (paso.nombre === "codigo") {
    return (
      <PantallaCodigo
        telefonoVisible={formatearTelefonoVisible(aE164(paso.digitos))}
        codigo={paso.codigo}
        error={paso.error}
        espera={vista.textoEspera}
        ocupado={vista.ocupado}
        dialogo={vista.dialogo}
        alCambiar={vista.escribirCodigo}
        alCambiarNumero={vista.regresarAlNumero}
        alPedirOtro={vista.pedirOtro}
        alCerrarDialogo={vista.cerrarDialogo}
      />
    )
  }

  if (paso.nombre === "correo") {
    return (
      <PantallaCorreo
        valor={paso.valor}
        error={paso.error}
        ocupado={vista.ocupado}
        dialogo={vista.dialogo}
        pedirSalida={vista.pedirSalida}
        textoCierre={vista.textoCierre ?? ""}
        alCambiar={vista.escribirCorreo}
        alGuardar={vista.guardarCorreo}
        alDespues={vista.agregarDespues}
        alCerrarDialogo={vista.cerrarDialogo}
        alContinuarCoincidencia={vista.continuarCoincidencia}
        alCerrarSesion={vista.pedirCierre}
        alCancelarSalida={vista.cancelarCierre}
        alConfirmarSalida={vista.confirmarCierre}
      />
    )
  }

  if (paso.nombre === "confirma-correo") {
    return (
      <PantallaConfirmaCorreo
        valor={paso.valor}
        ocupado={vista.ocupado}
        dialogo={vista.dialogo}
        pedirSalida={vista.pedirSalida}
        textoCierre={vista.textoCierre ?? ""}
        alConfirmar={vista.guardarCorreo}
        alCambiar={vista.volver}
        alDespues={vista.agregarDespues}
        alCerrarDialogo={vista.cerrarDialogo}
        alContinuarCoincidencia={vista.continuarCoincidencia}
        alCerrarSesion={vista.pedirCierre}
        alCancelarSalida={vista.cancelarCierre}
        alConfirmarSalida={vista.confirmarCierre}
      />
    )
  }

  if (!vista.usuario || !vista.metodo || !vista.textoCierre) {
    return (
      <PantallaBienvenida
        ocupado={vista.ocupado}
        dialogo={vista.dialogo}
        avisoReenvio={vista.avisoReenvio}
        alNumero={vista.entrarConNumero}
        alGoogle={vista.entrarConGoogle}
        alCerrarDialogo={vista.cerrarDialogo}
        alContinuarCoincidencia={vista.continuarCoincidencia}
        alReenviarPendiente={vista.reenviarPendiente}
        alEntrarConTelefono={vista.entrarConTelefono}
      />
    )
  }

  return (
    <Aplicacion
      usuario={vista.usuario}
      metodo={vista.metodo}
      hayCobroActivo={vista.hayCobroActivo}
      avisoCierre={vista.avisoCierre}
      confirmarCierre={paso.confirmarCierre}
      textoCierre={vista.textoCierre}
      ocupado={vista.ocupado}
      alPedirCierre={vista.pedirCierre}
      alCancelarCierre={vista.cancelarCierre}
      alConfirmarCierre={vista.confirmarCierre}
      alVincular={vista.empezarVinculo}
      alCorreoPendiente={vista.correoPendienteEnOtraCuenta}
      alAgregarCorreo={vista.pedirCorreo}
      alReenviarCorreo={vista.reenviarCorreoAjustes}
      avisoCorreo={vista.avisoCorreo}
      abrirEnAjustes={vista.abrirAjustes}
      alRefrescarUsuario={vista.refrescarUsuario}
    />
  )
}
