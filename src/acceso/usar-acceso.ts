import { useEffect, useRef, useState } from "react"
import { correoQuedoParaDespues, marcarCorreoDespues } from "./almacen-correo.ts"
import {
  borrarMetodoEntrada,
  guardarMetodoEntrada,
  leerMetodoEntrada,
  type AlmacenClave,
} from "./almacen-metodo.ts"
import {
  esFalloDeRed,
  limitarCodigo,
  puedePedirOtroCodigo,
  textoDeErrorCodigo,
  textoDeEspera,
} from "./codigo.ts"
import {
  confirmarCodigo,
  entrarConGoogle,
  guardarCorreoEscrito,
  intentarCerrarSesion,
  pedirCodigo,
  pedirOtroCodigo,
} from "./flujo.ts"
import { limitarNumero, validarNumero } from "./numero.ts"
import {
  correoUtil,
  debeEnlazarGoogle,
  destinoTrasTelefono,
  inferirMetodo,
  textoDeCierre,
  usuarioFresco,
} from "./sesion.ts"
import {
  TEXTO_CODIGO_VENCIDO,
  TEXTO_CORREO_INVALIDO,
  TEXTO_FALLO_ENVIO,
  TEXTO_FALLO_VERIFICACION,
  TEXTO_REENVIO_FALLO,
  TEXTO_REENVIADO,
  TEXTO_SIN_RED,
} from "./textos.ts"
import type { DialogoAcceso, MetodoEntrada, ServicioAuth, UsuarioSesion } from "./tipos.ts"

export type PasoAcceso =
  | { nombre: "cargando" }
  | { nombre: "bienvenida" }
  | { nombre: "numero"; digitos: string; error: string | null; vinculando: boolean }
  | {
      nombre: "codigo"
      digitos: string
      codigo: string
      error: string | null
      esperaHasta: number
      verificacionId: string
      vinculando: boolean
    }
  | { nombre: "correo"; valor: string; error: string | null }
  | { nombre: "confirma-correo"; valor: string }
  | { nombre: "dentro"; confirmarCierre: boolean }

export interface VistaAcceso {
  paso: PasoAcceso
  usuario: UsuarioSesion | null
  metodo: MetodoEntrada | null
  ocupado: boolean
  hayCobroActivo: boolean
  avisoCierre: string | null
  textoCierre: string | null
  textoEspera: string | null
  escribirNumero: (valor: string) => void
  enviarNumero: () => void
  regresarAlNumero: () => void
  escribirCodigo: (valor: string) => void
  pedirOtro: () => void
  entrarConNumero: () => void
  entrarConGoogle: () => void
  escribirCorreo: (valor: string) => void
  guardarCorreo: () => void
  reenviarAviso: () => void
  yaConfirmeAviso: () => void
  seguirDespuesDelAviso: () => void
  dialogo: DialogoAcceso | null
  cerrarDialogo: () => void
  continuarCoincidencia: () => void
  pedirCierre: () => void
  cancelarCierre: () => void
  confirmarCierre: () => void
  empezarVinculo: () => void
  volver: () => void
  faltaConfirmarCorreo: boolean
  pedirSalida: boolean
  avisoReenvio: string | null
  reenviarPendiente: () => void
  entrarConTelefono: () => void
  correoPendienteEnOtraCuenta: (correo: string) => void
  pedirCorreo: () => void
  reenviarCorreoAjustes: (correo: string) => void
  avisoCorreo: string | null
  agregarDespues: () => void
  abrirAjustes: boolean
  refrescarUsuario: () => void
}

function almacenDelNavegador(): AlmacenClave | null {
  if (typeof localStorage === "undefined") return null
  return localStorage
}

function correoListo(valor: string): string | null {
  return correoUtil(valor) ? null : TEXTO_CORREO_INVALIDO
}

function textoErrorCodigo(tipo: "incorrecto" | "vencido" | "otro"): string {
  if (tipo === "otro") return TEXTO_FALLO_VERIFICACION
  return textoDeErrorCodigo(tipo)
}

export function useAcceso(servicio: ServicioAuth | null, hayCobroActivo: boolean): VistaAcceso {
  const [paso, setPaso] = useState<PasoAcceso>(
    servicio ? { nombre: "cargando" } : { nombre: "bienvenida" },
  )
  const [dialogo, setDialogo] = useState<DialogoAcceso | null>(null)
  const [entradaPendiente, setEntradaPendiente] = useState<UsuarioSesion | null>(null)
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null)
  const [metodo, setMetodo] = useState<MetodoEntrada | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [pedirSalida, setPedirSalida] = useState(false)
  const [avisoReenvio, setAvisoReenvio] = useState<string | null>(null)
  const [avisoCorreo, setAvisoCorreo] = useState<string | null>(null)
  const [abrirAjustes, setAbrirAjustes] = useState(false)
  const [reloj, setReloj] = useState(() => Date.now())
  const correoDesdeAjustes = useRef(false)

  useEffect(() => {
    if (!servicio) return

    let primera = true
    return servicio.observar((entrante) => {
      if (!primera) return
      primera = false
      setDialogo(null)
      setPedirSalida(false)
      if (!entrante) {
        setUsuario(null)
        setPaso({ nombre: "bienvenida" })
        return
      }
      const metodoGuardado = leerMetodoEntrada(almacenDelNavegador(), entrante.uid) ?? inferirMetodo(entrante)
      setUsuario(entrante)
      setMetodo(metodoGuardado)
      setAbrirAjustes(false)
      const despues = correoQuedoParaDespues(almacenDelNavegador(), entrante.uid)
      if (metodoGuardado === "telefono" && destinoTrasTelefono(entrante, despues) === "correo") {
        setPaso({ nombre: "correo", valor: "", error: null })
        return
      }
      setPaso({ nombre: "dentro", confirmarCierre: false })
    })
  }, [servicio])

  useEffect(() => {
    if (!servicio) return
    let vivo = true
    const recargar = () => {
      void servicio.recargarUsuario().then((entrante) => {
        if (!vivo || !entrante) return
        setUsuario((actual) => usuarioFresco(actual, entrante))
        if (!entrante.correoVerificado) return
        setPaso((actual) =>
          actual.nombre === "correo" || actual.nombre === "confirma-correo"
            ? { nombre: "dentro", confirmarCierre: false }
            : actual,
        )
      })
    }
    const alVisible = () => {
      if (document.visibilityState === "visible") recargar()
    }
    window.addEventListener("focus", recargar)
    document.addEventListener("visibilitychange", alVisible)
    return () => {
      vivo = false
      window.removeEventListener("focus", recargar)
      document.removeEventListener("visibilitychange", alVisible)
    }
  }, [servicio])

  useEffect(() => {
    if (paso.nombre !== "codigo") return
    const id = window.setInterval(() => setReloj(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [paso.nombre])

  function recordar(uid: string, entrada: MetodoEntrada) {
    setMetodo(entrada)
    guardarMetodoEntrada(almacenDelNavegador(), uid, entrada)
  }

  function entrarDentro(
    entrante: UsuarioSesion,
    entrada: MetodoEntrada,
    opciones?: { ajustes?: boolean },
  ) {
    setUsuario(entrante)
    recordar(entrante.uid, entrada)
    const desdeAjustes = opciones?.ajustes || correoDesdeAjustes.current
    correoDesdeAjustes.current = false
    const despues = correoQuedoParaDespues(almacenDelNavegador(), entrante.uid)
    if (!desdeAjustes && entrada === "telefono" && destinoTrasTelefono(entrante, despues) === "correo") {
      setAbrirAjustes(false)
      setPaso({ nombre: "correo", valor: "", error: null })
      return
    }
    setAbrirAjustes(desdeAjustes)
    setPaso({ nombre: "dentro", confirmarCierre: false })
  }

  function avisoDeGoogle(error: unknown) {
    const codigo = typeof error === "object" && error && "code" in error ? String(error.code) : ""
    if (codigo === "auth/popup-closed-by-user" || codigo === "auth/cancelled-popup-request") return
    setDialogo(esFalloDeRed(error) ? { tipo: "sin-red" } : { tipo: "fallo" })
  }

  async function aplicarCodigo(verificacionId: string, codigo: string, vinculando: boolean) {
    if (!servicio) return
    setOcupado(true)
    try {
      const resultado = vinculando
        ? await servicio.confirmarVinculoTelefono(verificacionId, codigo)
        : await confirmarCodigo(servicio, verificacionId, codigo)

      if (resultado.tipo === "sin-red") {
        setDialogo({ tipo: "sin-red" })
        setPaso((actual) => (actual.nombre === "codigo" ? { ...actual, error: null } : actual))
        return
      }

      if (resultado.tipo === "telefono-en-uso") {
        setDialogo({ tipo: "telefono-en-uso" })
        setPaso((actual) => (actual.nombre === "codigo" ? { ...actual, error: null } : actual))
        return
      }

      if (resultado.tipo !== "sesion") {
        setPaso((actual) =>
          actual.nombre === "codigo"
            ? { ...actual, error: textoErrorCodigo(resultado.tipo), codigo: actual.codigo }
            : actual,
        )
        return
      }

      if (!vinculando) {
        const pendiente = servicio.correoGooglePendiente()
        if (pendiente && debeEnlazarGoogle(resultado.usuario, pendiente)) {
          const enlace = await servicio.enlazarGooglePendiente()
          if (enlace.tipo === "sesion") {
            entrarDentro(enlace.usuario, "google")
            return
          }
        } else if (pendiente && !debeEnlazarGoogle(resultado.usuario, pendiente)) {
          setUsuario(resultado.usuario)
          recordar(resultado.usuario.uid, "telefono")
          setPaso({ nombre: "dentro", confirmarCierre: false })
          return
        }
        entrarDentro(resultado.usuario, "telefono")
        return
      }

      entrarDentro(resultado.usuario, metodo ?? "google", { ajustes: true })
    } finally {
      setOcupado(false)
    }
  }

  function escribirCodigo(valor: string) {
    const codigo = limitarCodigo(valor)
    const pantalla = paso.nombre === "codigo" ? paso : null
    setPaso((actual) => {
      if (actual.nombre !== "codigo") return actual
      return { ...actual, codigo, error: null }
    })
    if (!pantalla || codigo.length !== 6 || codigo === pantalla.codigo || ocupado) return
    void aplicarCodigo(pantalla.verificacionId, codigo, pantalla.vinculando)
  }

  async function enviarNumero() {
    if (paso.nombre !== "numero" || ocupado) return
    const incompleto = validarNumero(paso.digitos)
    if (incompleto) {
      setPaso({ ...paso, error: incompleto })
      return
    }
    if (!servicio) {
      setPaso({ ...paso, error: TEXTO_FALLO_ENVIO })
      return
    }
    setOcupado(true)
    try {
      const pedido = await pedirCodigo(servicio, paso.digitos, Date.now())
      if (pedido.tipo === "incompleto") {
        setPaso({ ...paso, error: pedido.error })
        return
      }
      if (pedido.tipo !== "enviado") return
      setPaso({
        nombre: "codigo",
        digitos: paso.digitos,
        codigo: "",
        error: null,
        esperaHasta: pedido.esperaHasta,
        verificacionId: pedido.verificacionId,
        vinculando: paso.vinculando,
      })
      setReloj(Date.now())
    } catch (error) {
      if (esFalloDeRed(error)) {
        setDialogo({ tipo: "sin-red" })
        setPaso({ ...paso, error: null })
      } else {
        setPaso({ ...paso, error: TEXTO_FALLO_ENVIO })
      }
    } finally {
      setOcupado(false)
    }
  }

  return {
    paso,
    usuario,
    metodo,
    ocupado,
    hayCobroActivo,
    dialogo,
    avisoCierre: intentarCerrarSesion(hayCobroActivo).aviso,
    textoCierre: metodo ? textoDeCierre(metodo) : null,
    textoEspera: paso.nombre === "codigo" ? textoDeEspera(reloj, paso.esperaHasta) : null,
    escribirNumero(valor) {
      const digitos = limitarNumero(valor)
      setPaso((actual) =>
        actual.nombre === "numero" ? { ...actual, digitos, error: null } : actual,
      )
    },
    enviarNumero() {
      void enviarNumero()
    },
    regresarAlNumero() {
      if (paso.nombre !== "codigo") return
      setPaso({ nombre: "numero", digitos: paso.digitos, error: null, vinculando: paso.vinculando })
    },
    escribirCodigo,
    pedirOtro() {
      if (paso.nombre !== "codigo" || !servicio || ocupado) return
      const vencio = paso.error === TEXTO_CODIGO_VENCIDO
      if (!vencio && !puedePedirOtroCodigo(Date.now(), paso.esperaHasta)) return
      setOcupado(true)
      const pedido = vencio
        ? pedirCodigo(servicio, paso.digitos, Date.now())
        : pedirOtroCodigo(servicio, paso.digitos, Date.now(), paso.esperaHasta)
      void pedido
        .then((resultado) => {
          if (resultado.tipo !== "enviado") return
          setPaso({
            nombre: "codigo",
            digitos: paso.digitos,
            codigo: "",
            error: null,
            esperaHasta: resultado.esperaHasta,
            verificacionId: resultado.verificacionId,
            vinculando: paso.vinculando,
          })
          setReloj(Date.now())
        })
        .catch((error: unknown) => {
          if (esFalloDeRed(error)) {
            setDialogo({ tipo: "sin-red" })
            setPaso((actual) => (actual.nombre === "codigo" ? { ...actual, error: null } : actual))
            return
          }
          setPaso((actual) =>
            actual.nombre === "codigo" ? { ...actual, error: TEXTO_FALLO_ENVIO } : actual,
          )
        })
        .finally(() => setOcupado(false))
    },
    entrarConNumero() {
      setPaso({ nombre: "numero", digitos: "", error: null, vinculando: false })
    },
    entrarConGoogle() {
      if (!servicio) {
        setDialogo({ tipo: "sin-red" })
        return
      }
      setOcupado(true)
      void entrarConGoogle(servicio)
        .then((resultado) => {
          if (resultado.tipo === "enlazar") {
            const correoGoogle = resultado.correo ?? ""
            const cuenta = usuario?.correo
            if (cuenta && correoGoogle && cuenta.toLowerCase() !== correoGoogle.toLowerCase()) {
              setDialogo({ tipo: "distintas", cuenta, google: correoGoogle })
              return
            }
            setDialogo({ tipo: "coincide", correo: correoGoogle || cuenta || "" })
            return
          }
          entrarDentro(resultado.usuario, "google")
        })
        .catch((error: unknown) => avisoDeGoogle(error))
        .finally(() => setOcupado(false))
    },
    escribirCorreo(valor) {
      setPaso((actual) => (actual.nombre === "correo" ? { ...actual, valor, error: null } : actual))
    },
    guardarCorreo() {
      if (paso.nombre === "correo") {
        const error = correoListo(paso.valor)
        if (error) {
          setPaso({ nombre: "correo", valor: paso.valor, error })
          return
        }
        setPaso({ nombre: "confirma-correo", valor: paso.valor.trim() })
        return
      }
      if (paso.nombre !== "confirma-correo" || ocupado) return
      if (!servicio) {
        setDialogo({ tipo: "sin-red" })
        return
      }
      const valor = paso.valor
      setOcupado(true)
      void guardarCorreoEscrito(servicio, valor)
        .then((resultado) => {
          if (resultado.tipo === "invalido") {
            setPaso({ nombre: "correo", valor, error: resultado.error })
            return
          }
          if (resultado.tipo === "en-uso") {
            setDialogo({ tipo: "correo-en-uso" })
            return
          }
          if (resultado.usuario.correoVerificado) {
            setUsuario(resultado.usuario)
            setPaso({ nombre: "dentro", confirmarCierre: false })
            return
          }
          setEntradaPendiente(resultado.usuario)
          setDialogo({ tipo: "enlace-correo" })
        })
        .catch((error: unknown) => {
          setDialogo({ tipo: esFalloDeRed(error) ? "sin-red" : "fallo-correo" })
        })
        .finally(() => setOcupado(false))
    },
    cerrarDialogo() {
      if (dialogo?.tipo === "fallo-correo" || dialogo?.tipo === "sin-red") {
        setDialogo(null)
        setOcupado(false)
        return
      }
      if (dialogo?.tipo === "enlace-correo" && entradaPendiente) {
        const entrante = entradaPendiente
        setEntradaPendiente(null)
        setDialogo(null)
        entrarDentro(entrante, metodo ?? "telefono")
        return
      }
      setDialogo(null)
    },
    continuarCoincidencia() {
      setDialogo(null)
      if (!servicio) return
      if (usuario && debeEnlazarGoogle(usuario, servicio.correoGooglePendiente())) {
        setOcupado(true)
        void servicio
          .enlazarGooglePendiente()
          .then((enlace) => {
            if (enlace.tipo === "sesion") entrarDentro(enlace.usuario, "google")
            else if (enlace.tipo === "sin-red") setDialogo({ tipo: "sin-red" })
          })
          .finally(() => setOcupado(false))
        return
      }
      if (!usuario) {
        setOcupado(true)
        void entrarConGoogle(servicio)
          .then((resultado) => {
            if (resultado.tipo === "sesion") entrarDentro(resultado.usuario, "google")
          })
          .catch((error: unknown) => avisoDeGoogle(error))
          .finally(() => setOcupado(false))
      }
    },
    reenviarAviso() {
      if (!servicio || ocupado) return
      setOcupado(true)
      void servicio
        .reenviarAvisoCorreo()
        .catch((error: unknown) => {
          setDialogo({ tipo: esFalloDeRed(error) ? "sin-red" : "fallo-correo" })
        })
        .finally(() => setOcupado(false))
    },
    yaConfirmeAviso() {
      if (!servicio || ocupado) return
      setOcupado(true)
      void servicio
        .recargarUsuario()
        .then((entrante) => {
          if (!entrante) return
          setUsuario(entrante)
          if (entrante.correoVerificado && debeEnlazarGoogle(entrante, servicio.correoGooglePendiente())) {
            return servicio.enlazarGooglePendiente().then((enlace) => {
              if (enlace.tipo === "sesion") entrarDentro(enlace.usuario, "google")
            })
          }
          return undefined
        })
        .finally(() => setOcupado(false))
    },
    seguirDespuesDelAviso() {
      setPaso({ nombre: "dentro", confirmarCierre: false })
    },
    pedirCierre() {
      const decision = intentarCerrarSesion(hayCobroActivo)
      if (!decision.permitido) return
      setDialogo(null)
      if (paso.nombre === "dentro") {
        setPaso({ nombre: "dentro", confirmarCierre: true })
        return
      }
      setPedirSalida(true)
    },
    cancelarCierre() {
      setPedirSalida(false)
      if (paso.nombre === "dentro") setPaso({ nombre: "dentro", confirmarCierre: false })
    },
    confirmarCierre() {
      if (!servicio || hayCobroActivo) return
      setOcupado(true)
      void servicio
        .cerrarSesion()
        .then(() => {
          borrarMetodoEntrada(almacenDelNavegador())
          setUsuario(null)
          setMetodo(null)
          setDialogo(null)
          setPedirSalida(false)
          setAbrirAjustes(false)
          correoDesdeAjustes.current = false
          setPaso({ nombre: "bienvenida" })
        })
        .finally(() => setOcupado(false))
    },
    empezarVinculo() {
      correoDesdeAjustes.current = false
      setAbrirAjustes(false)
      setPaso({ nombre: "numero", digitos: "", error: null, vinculando: true })
    },
    volver() {
      if (paso.nombre === "confirma-correo") {
        setDialogo(null)
        setOcupado(false)
        setPaso({ nombre: "correo", valor: paso.valor, error: null })
        return
      }
      if (paso.nombre === "numero" && paso.vinculando && usuario) {
        setAbrirAjustes(true)
        setPaso({ nombre: "dentro", confirmarCierre: false })
        return
      }
      if (paso.nombre === "correo" && correoDesdeAjustes.current && usuario) {
        correoDesdeAjustes.current = false
        setDialogo(null)
        setAbrirAjustes(true)
        setPaso({ nombre: "dentro", confirmarCierre: false })
        return
      }
      setPaso({ nombre: "bienvenida" })
    },
    agregarDespues() {
      if (!usuario) return
      marcarCorreoDespues(almacenDelNavegador(), usuario.uid)
      setDialogo(null)
      setOcupado(false)
      const desdeAjustes = correoDesdeAjustes.current
      correoDesdeAjustes.current = false
      if (desdeAjustes) setAbrirAjustes(true)
      setPaso({ nombre: "dentro", confirmarCierre: false })
    },
    pedirSalida,
    avisoReenvio,
    reenviarPendiente() {
      if (dialogo?.tipo !== "correo-pendiente" || !servicio || ocupado) return
      const correo = dialogo.correo
      setOcupado(true)
      setAvisoReenvio(null)
      void servicio
        .reenviarCorreoPendiente(correo)
        .then(() => setAvisoReenvio(null))
        .catch(() => setAvisoReenvio(TEXTO_REENVIO_FALLO))
        .finally(() => setOcupado(false))
    },
    entrarConTelefono() {
      setDialogo(null)
      setAvisoReenvio(null)
      setPaso({ nombre: "numero", digitos: "", error: null, vinculando: false })
    },
    pedirCorreo() {
      correoDesdeAjustes.current = true
      setAbrirAjustes(false)
      setAvisoCorreo(null)
      setDialogo(null)
      setPaso({ nombre: "correo", valor: "", error: null })
    },
    reenviarCorreoAjustes(correo: string) {
      if (!servicio || ocupado || !correo) return
      setOcupado(true)
      setAvisoCorreo(null)
      void servicio
        .reenviarAvisoCorreo(correo)
        .then(() => setAvisoCorreo(TEXTO_REENVIADO))
        .catch((error: unknown) => {
          setAvisoCorreo(esFalloDeRed(error) ? TEXTO_SIN_RED : TEXTO_REENVIO_FALLO)
        })
        .finally(() => setOcupado(false))
    },
    avisoCorreo,
    abrirAjustes,
    refrescarUsuario() {
      if (!servicio) return
      void servicio.recargarUsuario().then((entrante) => {
        if (!entrante) return
        setUsuario((actual) => usuarioFresco(actual, entrante))
      })
    },
    correoPendienteEnOtraCuenta(correo: string) {
      borrarMetodoEntrada(almacenDelNavegador())
      setUsuario(null)
      setMetodo(null)
      setOcupado(false)
      setPedirSalida(false)
      setAvisoReenvio(null)
      setPaso({ nombre: "bienvenida" })
      setDialogo({ tipo: "correo-pendiente", correo })
      if (servicio) void servicio.cerrarSesion().catch(() => undefined)
    },
    faltaConfirmarCorreo: Boolean(
      usuario &&
        servicio?.correoGooglePendiente() &&
        !debeEnlazarGoogle(usuario, servicio.correoGooglePendiente()),
    ),
  }
}
