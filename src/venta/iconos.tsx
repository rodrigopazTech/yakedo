export function Icono({ nombre, tamano = 22 }: { nombre: IconoNombre; tamano?: number }) {
  const comun = { width: tamano, height: tamano, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true as const }
  if (nombre === "buscar") {
    return (
      <svg {...comun}>
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="M16 16L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "historial") {
    return (
      <svg {...comun}>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8V12L15 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "ajustes") {
    return (
      <svg {...comun}>
        <path d="M12.22 2H11.78C11.2496 2 10.7409 2.21071 10.3658 2.58579C9.99071 2.96086 9.78 3.46957 9.78 4V4.18C9.77964 4.53073 9.68706 4.87519 9.51154 5.17884C9.33602 5.48248 9.08374 5.73464 8.78 5.91L8.35 6.16C8.04596 6.33554 7.70107 6.42795 7.35 6.42795C6.99893 6.42795 6.65404 6.33554 6.35 6.16L6.2 6.08C5.74106 5.81526 5.19584 5.74344 4.684 5.88031C4.17217 6.01717 3.73555 6.35154 3.47 6.81L3.25 7.19C2.98526 7.64893 2.91344 8.19416 3.05031 8.706C3.18717 9.21783 3.52154 9.65445 3.98 9.92L4.13 10.02C4.43228 10.1945 4.68362 10.4451 4.85905 10.7468C5.03448 11.0486 5.12789 11.391 5.13 11.74V12.25C5.1314 12.6024 5.03965 12.949 4.86404 13.2545C4.68844 13.5601 4.43521 13.8138 4.13 13.99L3.98 14.08C3.52154 14.3456 3.18717 14.7822 3.05031 15.294C2.91344 15.8058 2.98526 16.3511 3.25 16.81L3.47 17.19C3.73555 17.6485 4.17217 17.9828 4.684 18.1197C5.19584 18.2566 5.74106 18.1847 6.2 17.92L6.35 17.84C6.65404 17.6645 6.99893 17.5721 7.35 17.5721C7.70107 17.5721 8.04596 17.6645 8.35 17.84L8.78 18.09C9.08374 18.2654 9.33602 18.5175 9.51154 18.8212C9.68706 19.1248 9.77964 19.4693 9.78 19.82V20C9.78 20.5304 9.99071 21.0391 10.3658 21.4142C10.7409 21.7893 11.2496 22 11.78 22H12.22C12.7504 22 13.2591 21.7893 13.6342 21.4142C14.0093 21.0391 14.22 20.5304 14.22 20V19.82C14.2204 19.4693 14.3129 19.1248 14.4885 18.8212C14.664 18.5175 14.9163 18.2654 15.22 18.09L15.65 17.84C15.954 17.6645 16.2989 17.5721 16.65 17.5721C17.0011 17.5721 17.346 17.6645 17.65 17.84L17.8 17.92C18.2589 18.1847 18.8042 18.2566 19.316 18.1197C19.8278 17.9828 20.2644 17.6485 20.53 17.19L20.75 16.8C21.0147 16.3411 21.0866 15.7958 20.9497 15.284C20.8128 14.7722 20.4785 14.3356 20.02 14.07L19.87 13.99C19.5648 13.8138 19.3116 13.5601 19.136 13.2545C18.9603 12.949 18.8686 12.6024 18.87 12.25V11.75C18.8686 11.3976 18.9603 11.051 19.136 10.7455C19.3116 10.4399 19.5648 10.1862 19.87 10.01L20.02 9.92C20.4785 9.65445 20.8128 9.21783 20.9497 8.706C21.0866 8.19416 21.0147 7.64893 20.75 7.19L20.53 6.81C20.2644 6.35154 19.8278 6.01717 19.316 5.88031C18.8042 5.74344 18.2589 5.81526 17.8 6.08L17.65 6.16C17.346 6.33554 17.0011 6.42795 16.65 6.42795C16.2989 6.42795 15.954 6.33554 15.65 6.16L15.22 5.91C14.9163 5.73464 14.664 5.48248 14.4885 5.17884C14.3129 4.87519 14.2204 4.53073 14.22 4.18V4C14.22 3.46957 14.0093 2.96086 13.6342 2.58579C13.2591 2.21071 12.7504 2 12.22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (nombre === "reloj") {
    return (
      <svg {...comun}>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8V12L14.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "mas") {
    return (
      <svg {...comun}>
        <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "menos") {
    return (
      <svg {...comun}>
        <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "cerrar") {
    return (
      <svg {...comun}>
        <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (nombre === "ticket") {
    return (
      <svg {...comun}>
        <path d="M6 4H18V20L15 18L12 20L9 18L6 20V4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    )
  }
  if (nombre === "tienda") {
    return (
      <svg {...comun}>
        <path d="M4 9L6 4H18L20 9M4 9H20V20H4V9Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    )
  }
  if (nombre === "billete") {
    return (
      <svg {...comun}>
        <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  }
  if (nombre === "qr") {
    return (
      <svg width={tamano} height={tamano} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M7.5 5H14.1667C15.5474 5 16.6667 6.11929 16.6667 7.5V14.1667C16.6667 15.5474 15.5474 16.6667 14.1667 16.6667H7.5C6.11929 16.6667 5 15.5474 5 14.1667V7.5C5 6.11929 6.11929 5 7.5 5Z" stroke="currentColor" strokeWidth="3.33333" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.6667 9.1665H10C9.53976 9.1665 9.16667 9.5396 9.16667 9.99984V11.6665C9.16667 12.1267 9.53976 12.4998 10 12.4998H11.6667C12.1269 12.4998 12.5 12.1267 12.5 11.6665V9.99984C12.5 9.5396 12.1269 9.1665 11.6667 9.1665Z" fill="currentColor" />
        <path d="M25.8333 5H32.5C33.8807 5 35 6.11929 35 7.5V14.1667C35 15.5474 33.8807 16.6667 32.5 16.6667H25.8333C24.4526 16.6667 23.3333 15.5474 23.3333 14.1667V7.5C23.3333 6.11929 24.4526 5 25.8333 5Z" stroke="currentColor" strokeWidth="3.33333" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M30 9.1665H28.3333C27.8731 9.1665 27.5 9.5396 27.5 9.99984V11.6665C27.5 12.1267 27.8731 12.4998 28.3333 12.4998H30C30.4602 12.4998 30.8333 12.1267 30.8333 11.6665V9.99984C30.8333 9.5396 30.4602 9.1665 30 9.1665Z" fill="currentColor" />
        <path d="M7.5 23.3335H14.1667C15.5474 23.3335 16.6667 24.4528 16.6667 25.8335V32.5002C16.6667 33.8809 15.5474 35.0002 14.1667 35.0002H7.5C6.11929 35.0002 5 33.8809 5 32.5002V25.8335C5 24.4528 6.11929 23.3335 7.5 23.3335Z" stroke="currentColor" strokeWidth="3.33333" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.6667 27.5H10C9.53976 27.5 9.16667 27.8731 9.16667 28.3333V30C9.16667 30.4602 9.53976 30.8333 10 30.8333H11.6667C12.1269 30.8333 12.5 30.4602 12.5 30V28.3333C12.5 27.8731 12.1269 27.5 11.6667 27.5Z" fill="currentColor" />
        <path d="M27.1667 23.3335H24.5C23.8557 23.3335 23.3333 23.8558 23.3333 24.5002V27.1668C23.3333 27.8112 23.8557 28.3335 24.5 28.3335H27.1667C27.811 28.3335 28.3333 27.8112 28.3333 27.1668V24.5002C28.3333 23.8558 27.811 23.3335 27.1667 23.3335Z" fill="currentColor" />
        <path d="M33.8333 23.3335H31.1667C30.5223 23.3335 30 23.8558 30 24.5002V27.1668C30 27.8112 30.5223 28.3335 31.1667 28.3335H33.8333C34.4777 28.3335 35 27.8112 35 27.1668V24.5002C35 23.8558 34.4777 23.3335 33.8333 23.3335Z" fill="currentColor" />
        <path d="M33.8333 30H31.1667C30.5223 30 30 30.5223 30 31.1667V33.8333C30 34.4777 30.5223 35 31.1667 35H33.8333C34.4777 35 35 34.4777 35 33.8333V31.1667C35 30.5223 34.4777 30 33.8333 30Z" fill="currentColor" />
      </svg>
    )
  }
  if (nombre === "ayuda") {
    return (
      <svg {...comun}>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M9.5 9.5A2.5 2.5 0 1 1 12.5 12C12.5 13 12 13.2 12 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="17" r="1" fill="currentColor" />
      </svg>
    )
  }
  if (nombre === "borrar") {
    return (
      <svg {...comun}>
        <path d="M8 6L4 12L8 18H20V6H8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M11 9L16 15M16 9L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg {...comun}>
      <path d="M4 20H8L18 10L14 6L4 16V20Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

/** Giro de «Generando QR…». El componente completo da una vuelta en 0.9s. */
export function GiroQr({ tamano = 48, tono = "marca" }: { tamano?: 32 | 48 | 80; tono?: "marca" | "blanco" }) {
  const color = tono === "blanco" ? "#fff" : "var(--color-marca)"
  const opacidad = tono === "blanco" ? 0.3 : 0.18
  return (
    <svg className="n-giro" width={tamano} height={tamano} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M44 24C44 35.0457 35.0457 44 24 44C12.9543 44 4 35.0457 4 24C4 12.9543 12.9543 4 24 4C35.0457 4 44 12.9543 44 24Z" stroke={color} strokeWidth="5" strokeOpacity={opacidad} />
      <path d="M24 4C26.6264 4 29.2272 4.51732 31.6537 5.52241C34.0802 6.5275 36.285 8.00069 38.1421 9.85786C39.9993 11.715 41.4725 13.9198 42.4776 16.3463C43.4827 18.7728 44 21.3736 44 24" stroke={color} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export type IconoNombre =
  | "buscar"
  | "historial"
  | "ajustes"
  | "reloj"
  | "mas"
  | "menos"
  | "cerrar"
  | "ticket"
  | "tienda"
  | "billete"
  | "qr"
  | "borrar"
  | "ayuda"
  | "lapiz"
