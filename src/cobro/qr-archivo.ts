import QRCode from "qrcode"

/** PNG del qrString. Pey no manda la imagen. */
export async function descargarQr(qrString: string): Promise<void> {
  const url = await QRCode.toDataURL(qrString, { margin: 2, width: 512, errorCorrectionLevel: "M" })
  const enlace = document.createElement("a")
  enlace.href = url
  enlace.download = "qr-respaldo-yakedo.png"
  enlace.click()
}

export function imprimirQr(): void {
  window.print()
}
