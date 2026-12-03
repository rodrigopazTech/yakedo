export type MetodoEntrada = "telefono" | "google"

export type DialogoAcceso =
  | { tipo: "sin-red" }
  | { tipo: "fallo" }
  | { tipo: "fallo-correo" }
  | { tipo: "enlace-correo" }
  | { tipo: "correo-pendiente"; correo: string }
  | { tipo: "correo-en-uso" }
  | { tipo: "telefono-en-uso" }
  | { tipo: "coincide"; correo: string }
  | { tipo: "distintas"; cuenta: string; google: string }

export interface UsuarioSesion {
  uid: string
  telefono: string | null
  correo: string | null
  correoVerificado: boolean
  proveedores: MetodoEntrada[]
}

export type ResultadoGoogle =
  | { tipo: "sesion"; usuario: UsuarioSesion }
  | { tipo: "enlazar"; correo: string | null }

export type ResultadoCorreo =
  | { tipo: "guardado"; usuario: UsuarioSesion }
  | { tipo: "en-uso" }

export type ResultadoCodigo =
  | { tipo: "sesion"; usuario: UsuarioSesion }
  | { tipo: "incorrecto" }
  | { tipo: "vencido" }
  | { tipo: "otro" }
  | { tipo: "sin-red" }
  | { tipo: "telefono-en-uso" }

export interface ServicioAuth {
  enviarCodigo(telefonoE164: string): Promise<string>
  confirmarCodigo(verificacionId: string, codigo: string): Promise<ResultadoCodigo>
  entrarConGoogle(): Promise<ResultadoGoogle>
  enlazarGooglePendiente(): Promise<ResultadoCodigo>
  correoGooglePendiente(): string | null
  guardarCorreo(correo: string): Promise<ResultadoCorreo>
  reenviarAvisoCorreo(correo?: string | null): Promise<void>
  reenviarCorreoPendiente(correo: string): Promise<void>
  recargarUsuario(): Promise<UsuarioSesion | null>
  confirmarVinculoTelefono(verificacionId: string, codigo: string): Promise<ResultadoCodigo>
  cerrarSesion(): Promise<void>
  observar(oyente: (usuario: UsuarioSesion | null) => void): () => void
}
