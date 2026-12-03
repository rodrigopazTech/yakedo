import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { ActionCodeSettings, Auth, User } from "firebase/auth"
import { esFalloDeRed } from "./codigo.ts"
import { TEXTO_ENLACE_CORREO, TEXTO_FALLO_CORREO, TEXTO_FALLO_VERIFICACION } from "./textos.ts"
import { crearServicioFirebase, URL_CONFIRMAR_CORREO } from "./servicio-firebase.ts"

const fuente = readFileSync(new URL("./servicio-firebase.ts", import.meta.url), "utf8")
const acceso = readFileSync(new URL("./usar-acceso.ts", import.meta.url), "utf8")
const pantallas = readFileSync(new URL("./pantallas.tsx", import.meta.url), "utf8")

function usuarioFirebase(email: string | null = null): User & { email: string | null } {
  const usuario = {
    uid: "uid-1",
    email,
    emailVerified: false,
    phoneNumber: "+525512345678",
    providerData: [{ providerId: "phone" }],
    reload: async () => undefined,
    getIdToken: async () => "token",
  }
  return usuario as User & { email: string | null }
}

function authCon(usuario: User | null): Auth {
  return { currentUser: usuario, languageCode: null } as Auth
}

function errorCon(codigo: string): Error {
  return Object.assign(new Error(codigo), { code: codigo })
}

describe("confirmar correo con enlace", () => {
  it("no da por enviado el enlace si la cuenta de teléfono sigue sin correo", async () => {
    let verificaciones = 0
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async () => {
        verificaciones += 1
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).rejects.toMatchObject({
      code: "auth/operation-not-allowed",
    })
    expect(verificaciones).toBe(0)
    expect(fuente).toContain("verifyBeforeUpdateEmail")
    expect(fuente).not.toContain("updateEmail")
    expect(fuente).toContain('auth.languageCode = IDIOMA_CORREO')
    expect(URL_CONFIRMAR_CORREO).toBe("https://yakedo-pos.web.app/")
  })

  it("manda el aviso cuando anotar ya puso el correo, y no antes", async () => {
    const usuario = usuarioFirebase()
    const orden: string[] = []
    const servicio = crearServicioFirebase(authCon(usuario), {
      anotarCorreoPendiente: async (correo) => {
        orden.push(`anotar:${correo}`)
        usuario.email = correo
      },
      enviarAviso: async (_usuario, ajustes) => {
        orden.push("aviso")
        expect(ajustes).toEqual({ url: "https://yakedo-pos.web.app/" })
      },
      verificarCorreo: async () => {
        orden.push("cambiar")
      },
    })

    const resultado = await servicio.guardarCorreo("ana@comercio.mx")

    expect(orden).toEqual(["anotar:ana@comercio.mx", "aviso"])
    expect(resultado).toEqual({
      tipo: "guardado",
      usuario: {
        uid: "uid-1",
        telefono: "+525512345678",
        correo: "ana@comercio.mx",
        correoVerificado: false,
        proveedores: ["telefono"],
      },
    })
  })

  it("usa verifyBeforeUpdateEmail si la cuenta ya tiene otro correo", async () => {
    const ajustes: ActionCodeSettings[] = []
    const servicio = crearServicioFirebase(authCon(usuarioFirebase("previo@comercio.mx")), {
      verificarCorreo: async (_usuario, correo, ajustesEnviados) => {
        expect(correo).toBe("ana@comercio.mx")
        ajustes.push(ajustesEnviados)
      },
    })

    const resultado = await servicio.guardarCorreo("ana@comercio.mx")

    expect(ajustes).toEqual([{ url: "https://yakedo-pos.web.app/" }])
    expect(resultado.tipo).toBe("guardado")
  })

  it("avisa que el correo ya está en uso y conserva la sesión", async () => {
    const servicio = crearServicioFirebase(authCon(usuarioFirebase("previo@comercio.mx")), {
      verificarCorreo: async () => {
        throw errorCon("auth/email-already-in-use")
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).resolves.toEqual({ tipo: "en-uso" })
    expect(fuente).toContain('codigo === "auth/email-already-in-use"')
    expect(fuente).toContain('codigo === "auth/email-already-exists"')
    expect(fuente).not.toContain("deleteUser")
  })

  it("trata auth/email-already-exists como correo en uso", async () => {
    const servicio = crearServicioFirebase(authCon(usuarioFirebase("previo@comercio.mx")), {
      verificarCorreo: async () => {
        throw errorCon("auth/email-already-exists")
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).resolves.toEqual({ tipo: "en-uso" })
  })

  it("no trata operation-not-allowed como falta de internet", async () => {
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async () => {
        throw errorCon("auth/operation-not-allowed")
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).rejects.toMatchObject({
      code: "auth/operation-not-allowed",
    })
    expect(esFalloDeRed(errorCon("auth/operation-not-allowed"))).toBe(false)
    expect(esFalloDeRed(errorCon("auth/network-request-failed"))).toBe(true)
    expect(acceso).toContain('tipo: esFalloDeRed(error) ? "sin-red" : "fallo-correo"')
    expect(acceso).toContain('tipo: "enlace-correo"')
    expect(pantallas).toContain("TEXTO_FALLO_CORREO")
    expect(pantallas).toContain("TEXTO_ENLACE_CORREO")
    expect(TEXTO_ENLACE_CORREO).toBe("Te mandamos un enlace a tu correo para confirmarlo")
    expect(TEXTO_FALLO_CORREO).toBe("No se pudo guardar el correo. Intenta otra vez.")
    expect(TEXTO_FALLO_CORREO).not.toBe(TEXTO_FALLO_VERIFICACION)
  })

  it("anota el correo antes de decir que el enlace salió", async () => {
    const usuario = usuarioFirebase()
    const anotados: string[] = []
    let avisos = 0
    const servicio = crearServicioFirebase(authCon(usuario), {
      anotarCorreoPendiente: async (correo) => {
        anotados.push(correo)
        usuario.email = correo
      },
      enviarAviso: async () => {
        avisos += 1
      },
    })

    await servicio.guardarCorreo("ana@comercio.mx")

    expect(anotados).toEqual(["ana@comercio.mx"])
    expect(avisos).toBe(1)
  })

  it("entra con el token nuevo antes de mandar el aviso", async () => {
    const usuario = usuarioFirebase()
    const orden: string[] = []
    const servicio = crearServicioFirebase(authCon(usuario), {
      anotarCorreoPendiente: async () => {
        orden.push("anotar")
        return "token-nuevo"
      },
      entrarConToken: async (token) => {
        orden.push(token)
        usuario.email = "ana@comercio.mx"
      },
      enviarAviso: async () => {
        orden.push("aviso")
      },
      verificarCorreo: async () => {
        orden.push("verificar")
      },
    })

    await servicio.guardarCorreo("ana@comercio.mx")
    expect(orden).toEqual(["anotar", "token-nuevo", "aviso"])
    expect(acceso).toContain('tipo: "enlace-correo"')
    const llamada = acceso.indexOf("guardarCorreoEscrito(servicio, valor)")
    const dialogo = acceso.indexOf('tipo: "enlace-correo"')
    expect(llamada).toBeGreaterThan(-1)
    expect(dialogo).toBeGreaterThan(llamada)
  })

  it("avisa y no manda el enlace si anotar dice que el correo es de otra cuenta", async () => {
    let avisos = 0
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      anotarCorreoPendiente: async () => {
        throw errorCon("functions/already-exists")
      },
      enviarAviso: async () => {
        avisos += 1
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).resolves.toEqual({ tipo: "en-uso" })
    expect(avisos).toBe(0)
    expect(pantallas).toContain("TEXTO_CORREO_EN_USO")
    expect(pantallas).toContain("TEXTO_AGREGAR_DESPUES")
    expect(pantallas).toContain("TEXTO_CAMBIAR_CORREO")
    expect(acceso).toContain('tipo: "correo-en-uso"')
    expect(acceso).toContain("marcarCorreoDespues")
  })

  it("recarga al usuario al volver y no esconde el fallo de reenviar", () => {
    expect(fuente).toContain("usuario.reload()")
    expect(acceso).toContain("reenviarAvisoCorreo(correo)")
    expect(acceso).toContain("TEXTO_REENVIO_FALLO")
    expect(acceso).toContain('visibilitychange')
  })

  it("deja reintentar el correo y ofrece salir sin guardar el diálogo", () => {
    expect(acceso).toContain('dialogo?.tipo === "fallo-correo" || dialogo?.tipo === "sin-red"')
    expect(acceso).toContain("setPedirSalida(true)")
    expect(acceso).not.toContain("sessionStorage")
    expect(pantallas).toContain("Cerrar sesión")
    expect(pantallas).toContain("TEXTO_CORREO_PENDIENTE")
    expect(pantallas).toContain("TEXTO_CAMBIAR_CORREO")
  })
})
