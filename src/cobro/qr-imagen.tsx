import { useEffect, useState } from "react"
import QRCode from "qrcode"

/** Dibuja el QR en la tablet a partir del `qrString`. Pey no manda la imagen. */
export function QrCoDi({ valor, tamano = 286 }: { valor: string; tamano?: number }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void QRCode.toDataURL(valor, { margin: 1, width: tamano, errorCorrectionLevel: "M" }).then((url) => {
      if (vivo) setSrc(url)
    })
    return () => {
      vivo = false
    }
  }, [valor, tamano])
  return (
    <span className="n-qr-caja" style={{ width: tamano, height: tamano }}>
      {src ? <img src={src} alt="Código QR de CoDi" width={tamano} height={tamano} /> : null}
    </span>
  )
}
