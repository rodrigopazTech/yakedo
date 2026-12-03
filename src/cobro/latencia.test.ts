import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { datePaidCrudo, lineaTiempoWebhook, webhookEscribio } from "./pey-qr.ts"

const webhook = readFileSync(new URL("../../functions/src/index.ts", import.meta.url), "utf8")
const repositorio = readFileSync(new URL("../venta/repositorio.ts", import.meta.url), "utf8")
const nucleo = readFileSync(new URL("../venta/Nucleo.tsx", import.meta.url), "utf8")
const estilos = readFileSync(new URL("../estilos.css", import.meta.url), "utf8")
const pantallas = readFileSync(new URL("../negocio/pantallas.tsx", import.meta.url), "utf8")
const firebase = readFileSync(new URL("../firebase.ts", import.meta.url), "utf8")

describe("latencia de Pendientes y del webhook", () => {
  it("registra tiempos del webhook sin secretos, cuerpo ni minInstances", () => {
    const linea = JSON.parse(
      lineaTiempoWebhook({
        recibidoEn: Date.parse("2026-12-02T23:00:00.000Z"),
        webhookTimestamp: "1700000000",
        datePaid: "2026-12-02T22:59:57.000Z",
        duracionMs: 42,
        escrito: true,
        resultado: "normal",
      }),
    ) as Record<string, unknown>

    expect(Object.keys(linea).sort()).toEqual([
      "datePaid",
      "duracionMs",
      "escrito",
      "msg",
      "recibidoEn",
      "resultado",
      "webhookTimestamp",
    ])
    expect(linea).toMatchObject({
      msg: "webhookPey",
      recibidoEn: "2026-12-02T23:00:00.000Z",
      webhookTimestamp: "1700000000",
      datePaid: "2026-12-02T22:59:57.000Z",
      duracionMs: 42,
      escrito: true,
    })
    expect(datePaidCrudo({ data: { datePaid: 1_700_000_000_000, amount: 10 } })).toBe(1_700_000_000_000)
    expect(webhookEscribio("normal")).toBe(true)
    expect(webhookEscribio("incompleto")).toBe(false)
    expect(webhookEscribio("repetido")).toBe(false)
    expect(webhookEscribio("firma")).toBe(false)
    expect(webhookEscribio("metodo")).toBe(false)
    expect(webhook).toContain('req.header("webhook-timestamp")')
    expect(webhook).toContain("lineaTiempoWebhook")
    expect(webhook).not.toContain("minInstances")
  })

  it("escucha los pedidos pendientes sin bajar cobros y pagos en cascada", () => {
    const escucha = repositorio.slice(repositorio.indexOf("export function escucharPendientes"))
    expect(escucha).toContain("onSnapshot")
    expect(escucha).toContain('where("estado", "==", "Pendiente")')
    expect(escucha).toContain("cobroActivoId")
    expect(escucha).not.toContain("pagos")
    const boton = nucleo.slice(nucleo.indexOf('className="n-pendientes"'), nucleo.indexOf('className="n-pendientes"') + 180)
    expect(boton).toContain("setPanel(true)")
    expect(boton).not.toContain("recargarPedidos")
  })

  it("deja la insignia CoDi con aire y sin prometer aviso al celular", () => {
    expect(estilos).toContain(".n-metodo-codi em")
    expect(estilos).toMatch(/\.n-metodo-codi em,\s*\.n-metodo-codi-carga em \{\s*padding: 6px 12px;/)
    expect(pantallas).not.toContain("Aviso al celular")
    expect(pantallas).not.toContain("Le llega el cobro")
    const auth = firebase.slice(firebase.indexOf("const auth = getAuth(app);"), firebase.indexOf("const auth = getAuth(app);") + 80)
    expect(auth).toContain('auth.languageCode = "es-419"')
  })
})