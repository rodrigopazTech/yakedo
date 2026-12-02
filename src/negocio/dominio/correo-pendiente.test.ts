import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { decidirCorreoGoogle, idCorreoPendiente, normalizarCorreoPendiente } from "./correo-pendiente.ts"
import { enviarVerificacionCambio, peticionCambioCorreo, URL_CONTINUAR_CORREO } from "./reenvio-correo.ts"

const funciones = readFileSync(new URL("../../../functions/src/correo.ts", import.meta.url), "utf8")
const reenvio = readFileSync(new URL("./reenvio-correo.ts", import.meta.url), "utf8")

describe("correo pendiente entre teléfono y Google", () => {
  it("usa el hash del correo normalizado como id", async () => {
    const esperado = createHash("sha256").update("ana@comercio.mx").digest("hex")
    expect(normalizarCorreoPendiente("  Ana@Comercio.mx ")).toBe("ana@comercio.mx")
    expect(await idCorreoPendiente("  Ana@Comercio.mx ")).toBe(esperado)
    expect(esperado).toHaveLength(64)
  })

  it("bloquea un Google nuevo solo si el correo sigue pendiente en el teléfono", () => {
    const base = {
      tieneNegocio: false,
      uidGoogle: "google-1",
      pendienteUid: "telefono-1",
      telefonoYaTieneElCorreo: false,
      existeUsuarioTelefono: true,
    }
    expect(decidirCorreoGoogle(base)).toBe("bloquear")
    expect(decidirCorreoGoogle({ ...base, tieneNegocio: true })).toBe("seguir")
    expect(decidirCorreoGoogle({ ...base, pendienteUid: null })).toBe("seguir")
    expect(decidirCorreoGoogle({ ...base, pendienteUid: "google-1" })).toBe("seguir")
    expect(decidirCorreoGoogle({ ...base, existeUsuarioTelefono: false })).toBe("limpiar")
    expect(decidirCorreoGoogle({ ...base, telefonoYaTieneElCorreo: true })).toBe("limpiar")
  })

  it("reenvía con sendOobCode y no filtra la web API key", async () => {
    const llamadas: { url: string; body: string }[] = []
    await enviarVerificacionCambio({
      uid: "telefono-1",
      correo: "ana@comercio.mx",
      apiKey: "clave-publica",
      crearToken: async (uid) => `token-${uid}`,
      fetch: async (url, init) => {
        llamadas.push({ url, body: init.body })
        if (url.includes("signInWithCustomToken")) {
          return { ok: true, json: async () => ({ idToken: "id-de-prueba" }) }
        }
        return { ok: true, json: async () => ({}) }
      },
    })

    expect(llamadas[0]?.url).toContain("signInWithCustomToken")
    expect(llamadas[0]?.body).toBe(JSON.stringify({ token: "token-telefono-1", returnSecureToken: true }))
    expect(llamadas[0]?.body).not.toContain("clave-publica")
    expect(llamadas[1]?.url).toContain("sendOobCode")
    expect(JSON.parse(llamadas[1]?.body ?? "{}")).toEqual(peticionCambioCorreo("id-de-prueba", "ana@comercio.mx"))
    expect(URL_CONTINUAR_CORREO).toBe("https://yakedo-pos.web.app/")
    await expect(
      enviarVerificacionCambio({
        uid: "telefono-1",
        correo: "ana@comercio.mx",
        apiKey: "",
        crearToken: async () => "token",
        fetch: async () => ({ ok: true, json: async () => ({}) }),
      }),
    ).rejects.toThrow("sin-api-key")
    expect(reenvio).toContain("generateVerifyAndChangeEmailLink")
    expect(reenvio).toContain("VERIFY_AND_CHANGE_EMAIL")
    expect(funciones).toContain("enviarVerificacionCambio")
    expect(funciones).not.toContain("generateVerifyAndChangeEmailLink")
    expect(funciones).toContain('defineString("WEB_API_KEY", { default: "" })')
  })
})
