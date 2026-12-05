/** Textos del modo sin internet y del QR fijo. Voz de la tablet: corto, en tú. */

export const TEXTO_SIMULAR = "Simular sin internet"
export const TEXTO_SIMULAR_APOYO = "Para la demo y el jurado. Si de verdad no hay red, el modo se enciende solo."
export const TEXTO_SIN_INTERNET = "Sin internet"
export const TEXTO_COBRO_SIN_RED = "Cobro sin internet"
export const TEXTO_NO_CONFIRMA = "Sin internet, esta tablet no confirma pagos. No des por cobrada la venta solo porque el cliente dice que ya pagó."
export const TEXTO_QR_FIJO_TITULO = "QR de respaldo"
export const TEXTO_QR_FIJO_APOYO = "Es el mismo QR para todas las ventas sin internet. El cliente escribe el monto en su banco."
export const TEXTO_QR_MONTO_BANCO = "El cliente escribe el monto en su banco."
export const TEXTO_QR_LISTO = "Este QR no vence. Puedes dejarlo en la tablet, descargarlo o imprimirlo."
export const TEXTO_QR_FALTA = "Todavía no hay QR de respaldo. Créalo en Ajustes cuando haya internet. Mientras, puedes cobrar en efectivo."
export const TEXTO_QR_OTRA_CUENTA = "Cambió la cuenta para cobrar. Crea el QR de la cuenta nueva."
export const TEXTO_QR_SIN_CUENTA = "CoDi se activa cuando tu cuenta quede lista."
export const TEXTO_QR_CARGANDO = "Cargando tu QR…"
export const TEXTO_CREAR_QR = "Crear QR de respaldo"
export const TEXTO_CREANDO_QR = "Creando QR…"
export const TEXTO_DESCARGAR_QR = "Descargar"
export const TEXTO_IMPRIMIR_QR = "Imprimir"
export const TEXTO_FALLO_QR_FIJO = "No se pudo crear el QR. Intenta otra vez con internet."
export const TEXTO_VENTAS_LOCALES = "Ventas de esta tablet, todavía sin guardar en la nube."
export const TEXTO_COBRAR_EFECTIVO = "Cobrar en efectivo"
export const TEXTO_EFECTIVO_LOCAL_AYUDA = "La venta se guarda en esta tablet y se sube al historial cuando vuelva la red."
export const TEXTO_CANCELAR_LOCAL = "Quitar esta venta"
export const TEXTO_EFECTIVO_ANOTADO = "Anotamos el efectivo"
export const TEXTO_EFECTIVO_ANOTADO_APOYO = "Se guarda en el historial cuando vuelva la red."
export const TEXTO_VOLVIO_RED = "Volvió la red"
export const TEXTO_VOLVIO_APOYO = "Estas ventas ya quedaron en el historial. Liga los pagos que entraron al QR."
export const TEXTO_SIN_PAGOS = "Todavía no vemos pagos en este QR."
export const TEXTO_FALLO_LISTA = "No pudimos consultar los pagos en Pey. Si el banco ya avisó, el pago sale aquí."
export const TEXTO_LIGAR = "Ligar a"
export const TEXTO_LIGADO = "Ligado"
export const TEXTO_MONTO_DISTINTO = "Ninguna venta pendiente trae este monto. El pago se queda sin asignar."
export const TEXTO_YA_LIGADO = "Ese pago ya estaba ligado."
export const TEXTO_FALLO_LIGUE = "No se pudo ligar el pago. Intenta otra vez."
export const TEXTO_FALLO_SYNC = "No se pudieron guardar todas las ventas. Se reintentan al volver la red."
export const TEXTO_VENTAS_GUARDADAS = "Las ventas sin internet ya están en el historial."
export const TEXTO_PROVISIONAL = "Provisional"

export const TEXTO_CAMBIAR_METODO = "Cambiar método de pago"
export const TEXTO_MANDAR_AVISO = "Mandar aviso al celular"
export const TEXTO_PANEL_AVISO = "¿No puede escanear?"
export const TEXTO_MANDA_CELULAR = "Mándale el cobro a su celular."
export const TEXTO_ETIQUETA_CELULAR = "Número de celular"
export const TEXTO_ENVIAR_AVISO = "Enviar aviso"
export const TEXTO_REENVIAR_AVISO = "Reenviar aviso"
export const TEXTO_CAMBIAR_NUMERO = "Cambiar número"
export const TEXTO_FALLO_AVISO = "No se pudo enviar el aviso. Puedes reintentar o cobrar en efectivo."
export const TEXTO_RETOMAR_AVISO = "Muestra el mismo aviso. Si mandas otro, serían dos cobros."
export const TEXTO_MISMO_AVISO = "Mostrar el aviso"
export const TEXTO_INTENTO_AVISO = "Aviso al celular"
export const TEXTO_METODO_AVISO = "CoDi · Aviso"
export const TEXTO_REEMPLAZADO = "Se reemplazó"
export const TEXTO_PASTILLA_REEMPLAZADO = "Reemplazado"

export function textoAvisoLlego(codigo: number, monto: string): string {
  return `Le mandamos un aviso con el código ${codigo} por ${monto}`
}

export function fraseAvisoActivo(cuenta: string): string {
  return `El aviso sigue activo ${cuenta} min. Pídele que ya no lo pague.`
}

/** Dividir por producto. Pendientes de que Rodrigo los apruebe. */
export const TEXTO_POR_MONTO = "Por monto"
export const TEXTO_POR_PRODUCTO = "Por producto"
export const TEXTO_CUANTOS_PAGOS = "¿Cuántos pagos?"
export const TEXTO_ASIGNAR_AYUDA = "Elige un pago y toca los productos que van ahí. Cada toque manda una pieza."
export const TEXTO_DEVOLVER_AYUDA = "Toca una pieza dentro del pago para regresarla."
export const TEXTO_FALTA_ASIGNAR = "Falta asignar productos."
export const TEXTO_PAGO_VACIO = "Hay un pago vacío. Asigna algo o quítalo."
export const TEXTO_REVISA_PAGOS = "Revisa los pagos antes de cobrar."
export const TEXTO_TOCA_ASIGNAR = "Toca para asignar"
export const TEXTO_EN_OTRO_PAGO = "En otro pago"
export const TEXTO_PAGO_SIN_PRODUCTOS = "Vacío · toca productos"
export const TEXTO_LISTO_LINEA = "Listo"
export const TEXTO_QUITAR_UNO = "Quitar uno"

export function textoQuedan(cantidad: number): string {
  return cantidad === 1 ? "Queda 1" : `Quedan ${cantidad}`
}

export function textoEnEstePago(cantidad: number): string {
  return cantidad === 1 ? "1 en este pago" : `${cantidad} en este pago`
}
