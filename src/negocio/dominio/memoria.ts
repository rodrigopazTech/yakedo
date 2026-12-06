import { aplicarPago, type Registro, type TxCobro } from "../../cobro/resolucion.ts"
import { calcularPlanRestante, indicesPagados, repartoValido, type PartePagada, type PlanRestante } from "../../cobro/division.ts"
import { cobroSigueVigente, type AvisoNuevo, type CobroGuardado, type CobroNuevo, type PedidoParaCobro } from "../../cobro/modelo.ts"
import type { PagoQr } from "../../cobro/pey-qr.ts"
import { codiDisponible, siguienteCuenta, type CuentaDocumento, type EstadoCuentaPey, type NegocioGuardado, type Privado } from "./cuenta.ts"
import type { AltaPersistida, EstadoLocal, NuevaPersistida, RepositorioNegocio, ResultadoEstado } from "./repositorio.ts"

interface IndicePey {
  uid: string
  rol: "actual" | "nueva"
}

function mismaParte(guardada: unknown, pedida: number | undefined): boolean {
  const izquierda = typeof guardada === "number" ? guardada : null
  const derecha = pedida ?? null
  return izquierda === derecha
}

/** Repositorio en memoria para las pruebas. No habla con Pey ni con Firestore. */
export class MemoriaNegocio implements RepositorioNegocio {
  private readonly clabes = new Map<string, string>()
  private readonly negocios = new Map<string, NegocioGuardado>()
  private readonly cuentas = new Map<string, CuentaDocumento>()
  private readonly privados = new Map<string, Privado>()
  private readonly pey = new Map<string, IndicePey>()
  private readonly webhooks = new Map<string, string>()
  private readonly cobros = new Map<string, unknown>()
  private readonly docs = new Map<string, Registro>()
  private cadena: Promise<void> = Promise.resolve()
  readonly cobroActivo = new Set<string>()

  async reservarClabe(clabe: string, uid: string): Promise<"libre" | "propia" | "ajena"> {
    const dueno = this.clabes.get(clabe)
    if (dueno && dueno !== uid) return "ajena"
    if (dueno === uid) return "propia"
    this.clabes.set(clabe, uid)
    return "libre"
  }

  async liberarClabe(clabe: string, uid: string): Promise<void> {
    if (this.clabes.get(clabe) === uid) this.clabes.delete(clabe)
  }

  async leer(uid: string): Promise<EstadoLocal> {
    return {
      negocio: this.negocios.get(uid) ?? null,
      cuenta: this.cuentas.get(uid) ?? null,
      privado: this.privados.get(uid) ?? null,
    }
  }

  async guardarAlta(datos: AltaPersistida): Promise<void> {
    if (datos.bankAccountIdAnterior) this.pey.delete(datos.bankAccountIdAnterior)
    this.negocios.set(datos.uid, datos.negocio)
    this.cuentas.set(datos.uid, datos.cuenta)
    this.privados.set(datos.uid, datos.privado)
    const id = datos.cuenta.actual?.bankAccountId
    if (id) this.pey.set(id, { uid: datos.uid, rol: "actual" })
    this.clabes.set(datos.clabe, datos.uid)
  }

  async guardarNueva(datos: NuevaPersistida): Promise<void> {
    if (datos.clabeLiberar) this.clabes.delete(datos.clabeLiberar)
    const anterior = this.cuentas.get(datos.uid)?.nueva?.bankAccountId
    if (anterior && anterior !== datos.cuenta.nueva?.bankAccountId) this.pey.delete(anterior)
    this.cuentas.set(datos.uid, datos.cuenta)
    this.privados.set(datos.uid, datos.privado)
    const id = datos.cuenta.nueva?.bankAccountId
    if (id) this.pey.set(id, { uid: datos.uid, rol: "nueva" })
    this.clabes.set(datos.clabe, datos.uid)
  }

  async fijarSeguir(uid: string, seguir: boolean): Promise<void> {
    const cuenta = this.cuentas.get(uid)
    if (!cuenta) return
    this.cuentas.set(uid, { ...cuenta, seguirConActual: seguir })
  }

  async hayCobroActivo(uid: string): Promise<boolean> {
    return this.cobroActivo.has(uid)
  }

  async aplicarEstado(bankAccountId: string, estado: EstadoCuentaPey): Promise<ResultadoEstado | null> {
    const indice = this.pey.get(bankAccountId)
    if (!indice) return null
    const cuenta = this.cuentas.get(indice.uid)
    const privado = this.privados.get(indice.uid) ?? { clabeActual: null, clabeNueva: null }
    if (!cuenta) return null
    const transicion = siguienteCuenta(cuenta, privado, bankAccountId, estado)
    if (!transicion) return null
    this.cuentas.set(indice.uid, transicion.cuenta)
    this.privados.set(indice.uid, transicion.privado)
    if (transicion.liberarClabe) this.clabes.delete(transicion.liberarClabe)
    if (transicion.borrarBankAccountId) this.pey.delete(transicion.borrarBankAccountId)
    const vigente = transicion.cuenta.actual?.bankAccountId
    if (vigente) this.pey.set(vigente, { uid: indice.uid, rol: "actual" })
    const nueva = transicion.cuenta.nueva?.bankAccountId
    if (nueva) this.pey.set(nueva, { uid: indice.uid, rol: "nueva" })
    return { uid: indice.uid, cuenta: transicion.cuenta, aviso: transicion.aviso }
  }

  async tomarWebhook(id: string, tipo: string, eventoCobro: unknown | null): Promise<"nuevo" | "repetido"> {
    if (this.webhooks.has(id) || this.docs.has(`webhooks/${id}`)) return "repetido"
    this.webhooks.set(id, tipo)
    this.docs.set(`webhooks/${id}`, { tipo })
    if (eventoCobro !== null) this.cobros.set(id, eventoCobro)
    return "nuevo"
  }

  private async enTransaccion<T>(trabajo: (tx: TxCobro) => Promise<T>): Promise<T> {
    const anterior = this.cadena
    let liberar = () => {}
    this.cadena = new Promise<void>((resolver) => {
      liberar = resolver
    })
    await anterior
    try {
      return await trabajo({
        leer: (ruta) => {
          const doc = this.docs.get(ruta)
          return Promise.resolve(doc ? structuredClone(doc) : null)
        },
        escribir: (ruta, datos) => {
          this.docs.set(ruta, structuredClone(datos))
        },
        fusionar: (ruta, datos) => {
          this.docs.set(ruta, { ...(this.docs.get(ruta) ?? {}), ...structuredClone(datos) })
        },
      })
    } finally {
      liberar()
    }
  }

  async leerPedidoCobro(uid: string, pedidoId: string): Promise<PedidoParaCobro | null> {
    const pedido = this.docs.get(`negocios/${uid}/pedidos/${pedidoId}`)
    if (!pedido) return null
    const prefijo = `negocios/${uid}/pedidos/${pedidoId}/cobros/`
    const cobros = [...this.docs.entries()]
      .filter(([ruta]) => ruta.startsWith(prefijo) && ruta.slice(prefijo.length).split("/").length === 1)
      .map(([ruta, datos]) => ({
        id: ruta.slice(prefijo.length),
        venceEn: typeof datos.venceEn === "number" ? datos.venceEn : 0,
        creadoEn: typeof datos.creadoEn === "number" ? datos.creadoEn : 0,
        estado: typeof datos.estado === "string" ? datos.estado : "activo",
        codiQrId: typeof datos.codiQrId === "string" ? datos.codiQrId : null,
        qrString: typeof datos.qrString === "string" ? datos.qrString : null,
        parte: typeof datos.parte === "number" ? datos.parte : null,
        monto: typeof datos.monto === "number" ? datos.monto : 0,
        medio: datos.medio === "aviso" ? "aviso" as const : "qr" as const,
        codigo: typeof datos.codigo === "number" ? datos.codigo : null,
        transactionId: typeof datos.transactionId === "string" ? datos.transactionId : null,
      }))
    const estado = pedido.estado
    return {
      id: pedidoId,
      montos: pedido.montos as number[] | undefined,
      confirmaciones: pedido.confirmaciones as PartePagada[] | undefined,
      numero: typeof pedido.numero === "number" ? pedido.numero : 0,
      estado: estado === "Pagado" || estado === "Cancelado" ? estado : "Pendiente",
      total: typeof pedido.total === "number" ? pedido.total : 0,
      cobroActivoId: typeof pedido.cobroActivoId === "string" ? pedido.cobroActivoId : null,
      cobros,
    }
  }

  async bankAccountActivo(uid: string): Promise<string | null> {
    const cuenta = this.cuentas.get(uid) ?? null
    if (!codiDisponible(cuenta)) return null
    return cuenta?.actual?.bankAccountId ?? null
  }

  async guardarCobroQr(datos: CobroNuevo): Promise<void> {
    const base = `negocios/${datos.uid}/pedidos/${datos.pedidoId}`
    const pedido = this.docs.get(base)
    if (!pedido) return
    const pagadas = indicesPagados(pedido.confirmaciones as PartePagada[] | undefined)
    if (datos.parte !== undefined && (pedido.estado !== "Pendiente" || pedido.cobroActivoId !== datos.activoAnterior ||
        pagadas.has(datos.parte))) {
      throw new Error("La cuenta cambió. Retoma el cobro vigente.")
    }
    const prefijoCobros = `${base}/cobros/`
    const hayAviso = [...this.docs.entries()].some(([ruta, cobro]) =>
      ruta.startsWith(prefijoCobros) && !ruta.slice(prefijoCobros.length).includes("/") &&
      cobro.medio === "aviso" &&
      mismaParte(cobro.parte, datos.parte) &&
      cobroSigueVigente(
        typeof cobro.estado === "string" ? cobro.estado : "activo",
        typeof cobro.venceEn === "number" ? cobro.venceEn : 0,
        datos.creadoEn,
      ))
    this.docs.set(`${base}/cobros/${datos.cobroId}`, {
      ...(datos.parte !== undefined ? { parte: datos.parte } : {}),
      codiQrId: datos.codiQrId,
      qrString: datos.qrString,
      monto: datos.monto,
      creadoEn: datos.creadoEn,
      venceEn: datos.venceEn,
      estado: hayAviso ? "abandonado" : "activo",
      pagosResumen: [],
    })
    this.docs.set(`cobrosQr/${datos.codiQrId}`, {
      negocioId: datos.uid,
      pedidoId: datos.pedidoId,
      cobroId: datos.cobroId,
    })
    if (datos.seguirActivo && pedido.estado === "Pendiente" && !hayAviso) {
      this.docs.set(base, { ...pedido, cobroActivoId: datos.cobroId })
    }
  }

  async guardarCobroAviso(datos: AvisoNuevo): Promise<void> {
    const base = `negocios/${datos.uid}/pedidos/${datos.pedidoId}`
    const pedido = this.docs.get(base)
    if (!pedido || pedido.estado !== "Pendiente") throw new Error("Pedido cerrado")
    const prefijo = `${base}/cobros/`
    for (const [ruta, cobro] of [...this.docs.entries()]) {
      if (!ruta.startsWith(prefijo) || ruta.slice(prefijo.length).includes("/")) continue
      if (cobro.estado === "pagado" || !mismaParte(cobro.parte, datos.parte)) continue
      this.docs.set(ruta, { ...cobro, estado: "abandonado" })
    }
    this.docs.set(`${prefijo}${datos.cobroId}`, {
      medio: "aviso",
      ...(datos.parte !== undefined ? { parte: datos.parte } : {}),
      transactionId: datos.transactionId,
      codiId: datos.codiId,
      codigo: datos.codigo,
      monto: datos.monto,
      creadoEn: datos.creadoEn,
      venceEn: datos.venceEn,
      estado: "activo",
      pagosResumen: [],
    })
    this.docs.set(`cobrosPn/${datos.transactionId}`, {
      negocioId: datos.uid,
      pedidoId: datos.pedidoId,
      cobroId: datos.cobroId,
      telefono: datos.telefono,
    })
    this.docs.set(base, { ...(this.docs.get(base) ?? {}), cobroActivoId: datos.cobroId })
  }

  async leerTelefonoAviso(transactionId: string): Promise<string | null> {
    const datos = this.docs.get(`cobrosPn/${transactionId}`)
    return typeof datos?.telefono === "string" ? datos.telefono : null
  }

  async leerCobroQr(uid: string, pedidoId: string, cobroId: string): Promise<CobroGuardado | null> {
    const pedido = await this.leerPedidoCobro(uid, pedidoId)
    const datos = this.docs.get(`negocios/${uid}/pedidos/${pedidoId}/cobros/${cobroId}`)
    if (!pedido || !datos) return null
    const medio = datos.medio === "aviso" ? "aviso" : "qr"
    const transactionId = typeof datos.transactionId === "string" ? datos.transactionId : null
    if (medio === "qr" && (typeof datos.codiQrId !== "string" || typeof datos.qrString !== "string")) return null
    if (medio === "aviso" && !transactionId) return null
    return {
      id: cobroId,
      codiQrId: typeof datos.codiQrId === "string" ? datos.codiQrId : "",
      qrString: typeof datos.qrString === "string" ? datos.qrString : "",
      monto: typeof datos.monto === "number" ? datos.monto : pedido.total,
      creadoEn: typeof datos.creadoEn === "number" ? datos.creadoEn : 0,
      venceEn: typeof datos.venceEn === "number" ? datos.venceEn : 0,
      estado: typeof datos.estado === "string" ? datos.estado : "activo",
      pedidoId,
      numero: pedido.numero,
      medio,
      codigo: typeof datos.codigo === "number" ? datos.codigo : null,
      transactionId,
    }
  }

  async enfocarCobro(uid: string, pedidoId: string, cobroId: string): Promise<void> {
    const ruta = `negocios/${uid}/pedidos/${pedidoId}`
    const pedido = this.docs.get(ruta)
    const cobro = this.docs.get(`${ruta}/cobros/${cobroId}`)
    if (!pedido || pedido.estado !== "Pendiente" || !cobro) return
    this.docs.set(ruta, { ...pedido, cobroActivoId: cobroId })
  }

  async fijarPlan(uid: string, pedidoId: string, ahora: number): Promise<PlanRestante> {
    return this.enTransaccion(async (tx) => {
      const ruta = `negocios/${uid}/pedidos/${pedidoId}`
      const pedido = await tx.leer(ruta)
      if (!pedido || pedido.estado !== "Pendiente") throw new Error("Pedido cerrado")
      const calculo = calcularPlanRestante(pedido)
      if (!calculo.ok) throw new Error(calculo.motivo === "cubierta" ? "Pedido cubierto" : "No se pudo reunir el saldo.")
      const prefijo = `${ruta}/cobros/`
      for (const [clave, cobro] of this.docs) {
        if (!clave.startsWith(prefijo) || clave.slice(prefijo.length).includes("/")) continue
        const vence = typeof cobro.venceEn === "number" ? cobro.venceEn : Number.POSITIVE_INFINITY
        const estado = typeof cobro.estado === "string" ? cobro.estado : "activo"
        if (cobroSigueVigente(estado, vence, ahora)) tx.fusionar(clave, { estado: "vencido" })
      }
      const confirmaciones = Array.isArray(pedido.confirmaciones)
        ? (pedido.confirmaciones as Registro[]).map((pago, indice) => ({ ...pago, parte: indice }))
        : []
      const copia: Registro = {
        ...pedido,
        cobroActivoId: null,
        ...(calculo.montos ? { montos: calculo.montos } : {}),
        ...(confirmaciones.length > 0 ? { confirmaciones } : {}),
      }
      if (!calculo.montos) delete copia.montos
      delete copia.reparto
      tx.escribir(ruta, copia)
      return { restante: calculo.restante, montos: calculo.montos, parte: calculo.parte }
    })
  }

  async marcarCobroVencido(uid: string, pedidoId: string, cobroId: string): Promise<void> {
    await this.enTransaccion(async (tx) => {
      const rutaPedido = `negocios/${uid}/pedidos/${pedidoId}`
      const ruta = `${rutaPedido}/cobros/${cobroId}`
      const cobro = await tx.leer(ruta)
      if (!cobro || cobro.estado === "pagado" || cobro.estado === "abandonado") return
      tx.fusionar(ruta, { estado: "vencido" })
      const pedido = await tx.leer(rutaPedido)
      if (pedido?.cobroActivoId === cobroId) tx.fusionar(rutaPedido, { cobroActivoId: null })
    })
  }

  async anotarEfectivoParte(
    uid: string,
    pedidoId: string,
    parte: number,
    ahora: number,
  ): Promise<"pagado" | "parcial" | "ya-pagada" | "cerrado"> {
    return this.enTransaccion(async (tx) => {
      const ruta = `negocios/${uid}/pedidos/${pedidoId}`
      const pedido = await tx.leer(ruta)
      if (!pedido || pedido.estado !== "Pendiente") return "cerrado"
      const total = typeof pedido.total === "number" ? pedido.total : 0
      if (!repartoValido(pedido.montos, total)) return "cerrado"
      const previas = Array.isArray(pedido.confirmaciones) ? pedido.confirmaciones as PartePagada[] : []
      if (indicesPagados(previas).has(parte)) return "ya-pagada"
      const confirmaciones = [...previas, {
        monto: pedido.montos[parte],
        datePaid: ahora,
        transactionId: null,
        parte,
        medio: "efectivo" as const,
      }]
      const completa = confirmaciones.reduce((suma, pago) => suma + pago.monto, 0) === total
      const algunaCodi = confirmaciones.some((pago) => pago.medio !== "efectivo")
      tx.fusionar(ruta, {
        confirmaciones,
        ...(completa ? { estado: "Pagado", metodo: algunaCodi ? "codi" : "efectivo", pagadoEn: ahora } : {}),
      })
      return completa ? "pagado" : "parcial"
    })
  }

  async resolverPagoQr(webhookId: string, pago: PagoQr, ahora: number) {
    return this.enTransaccion((tx) => aplicarPago(tx, webhookId, pago, ahora))
  }

  /** Misma cola que el webhook: simula la transacción de Firestore del efectivo. */
  async cobrarEfectivoMemoria(uid: string, pedidoId: string, recibido: number, ahora: number) {
    return this.enTransaccion(async (tx) => {
      const ruta = `negocios/${uid}/pedidos/${pedidoId}`
      const pedido = await tx.leer(ruta)
      if (!pedido) return "cancelado" as const
      if (pedido.estado === "Pagado") return "ya-pagado" as const
      if (pedido.estado === "Cancelado") return "cancelado" as const
      const total = typeof pedido.total === "number" ? pedido.total : 0
      if (recibido < total) return "insuficiente" as const
      tx.fusionar(ruta, {
        estado: "Pagado",
        metodo: "efectivo",
        pagadoEn: ahora,
        efectivo: { recibido, cambio: recibido - total },
      })
      return "pagado" as const
    })
  }

  sembrarPedido(uid: string, pedidoId: string, datos: Registro): void {
    this.docs.set(`negocios/${uid}/pedidos/${pedidoId}`, datos)
  }

  doc(ruta: string): Registro | null {
    const datos = this.docs.get(ruta)
    return datos ? structuredClone(datos) : null
  }

  clabeDe(clabe: string): string | undefined {
    return this.clabes.get(clabe)
  }

  eventosCobro(): ReadonlyMap<string, unknown> {
    return this.cobros
  }
}
