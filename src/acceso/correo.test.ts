import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import type { ActionCodeSettings, Auth, User } from "firebase/auth"
import { esFalloDeRed } from "./codigo.ts"
import { TEXTO_ENLACE_CORREO, TEXTO_FALLO_CORREO, TEXTO_FALLO_VERIFICACION } from "./textos.ts"
import { crearServicioFirebase, URL_CONFIRMAR_CORREO } from "./servicio-firebase.ts"

const fuente = readFileSync(new URL("./servicio-firebase.ts", import.meta.url), "utf8")
const acceso = readFileSync(new URL("./usar-acceso.ts", import.meta.url), "utf8")
const pantallas = readFileSync(new URL("./pantallas.tsx", import.meta.url), "utf8")

function usuarioFirebase(): User {
  return {
    uid: "uid-1",
    email: null,
    emailVerified: false,
    phoneNumber: "+525512345678",
    providerData: [{ providerId: "phone" }],
  } as User
}

function authCon(usuario: User | null): Auth {
  return { currentUser: usuario } as Auth
}

function errorCon(codigo: string): Error {
  return Object.assign(new Error(codigo), { code: codigo })
}

describe("confirmar correo con enlace", () => {
  it("usa verifyBeforeUpdateEmail hacia yakedo-pos y deja el correo pendiente", async () => {
    const ajustes: ActionCodeSettings[] = []
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async (_usuario, correo, ajustesEnviados) => {
        expect(correo).toBe("ana@comercio.mx")
        ajustes.push(ajustesEnviados)
      },
    })

    const resultado = await servicio.guardarCorreo("ana@comercio.mx")

    expect(fuente).toContain("verifyBeforeUpdateEmail")
    expect(fuente).not.toContain("updateEmail")
    expect(ajustes).toEqual([{ url: "https://yakedo-pos.web.app/" }])
    expect(URL_CONFIRMAR_CORREO).toBe("https://yakedo-pos.web.app/")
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

  it("sigue borrando la sesión si el correo ya es de otra cuenta", async () => {
    let borrados = 0
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async () => {
        throw errorCon("auth/email-already-in-use")
      },
      borrarUsuario: async () => {
        borrados += 1
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).resolves.toEqual({ tipo: "ya-es-de-google" })
    expect(borrados).toBe(1)
    expect(fuente).toContain('codigoDe(error) === "auth/email-already-in-use"')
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

  it("anota el correo pendiente después de mandar el enlace", async () => {
    const anotados: string[] = []
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async () => undefined,
      anotarCorreoPendiente: async (correo) => {
        anotados.push(correo)
      },
    })

    await servicio.guardarCorreo("ana@comercio.mx")

    expect(anotados).toEqual(["ana@comercio.mx"])
  })

  it("no anota el correo si ya es de otra cuenta", async () => {
    let anotados = 0
    const servicio = crearServicioFirebase(authCon(usuarioFirebase()), {
      verificarCorreo: async () => {
        throw errorCon("auth/email-already-in-use")
      },
      borrarUsuario: async () => undefined,
      anotarCorreoPendiente: async () => {
        anotados += 1
      },
    })

    await expect(servicio.guardarCorreo("ana@comercio.mx")).resolves.toEqual({ tipo: "ya-es-de-google" })
    expect(anotados).toBe(0)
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
