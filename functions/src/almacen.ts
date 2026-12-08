import { FieldValue, getFirestore, Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore"
import { calcularPlanRestante, indicesPagados, repartoValido, type PartePagada, type PlanRestante } from "../../src/cobro/division.ts"
import { ligarPagoQrFijo, leerQrGuardado, type PagoParaLigar, type QrFijoGuardado } from "../../src/cobro/qr-fijo.ts"
import { aplicarPago, type Registro, type TxCobro } from "../../src/cobro/resolucion.ts"
import { cobroSigueVigente, type AvisoNuevo, type CobroGuardado, type CobroNuevo, type PedidoParaCobro } from "../../src/cobro/modelo.ts"
import type { PagoQr } from "../../src/cobro/pey-qr.ts"
import { codiDisponible, siguienteCuenta, type CuentaDocumento, type EstadoCuentaPey, type NegocioGuardado, type Privado } from "../../src/negocio/dominio/cuenta.ts"
import { ErrorDeNegocio } from "../../src/negocio/dominio/operaciones.ts"
import type { AltaPersistida, EstadoLocal, NuevaPersistida, RepositorioNegocio, ResultadoEstado } from "../../src/negocio/dominio/repositorio.ts"
import { leerRehecho } from "../../src/venta/rehacer.ts"

function mismaParte(guardada: unknown, pedida: number | undefined): boolean {
  const izquierda = typeof guardada === "number" ? guardada : null
  const derecha = pedida ?? null
  return izquierda === derecha
}

function cuentaDe(valor: unknown): CuentaDocumento | null {
  if (!valor || typeof valor !== "object") return null
  return valor as CuentaDocumento
}

function negocioDe(valor: unknown): NegocioGuardado | null {
  if (!valor || typeof valor !== "object") return null
  return valor as NegocioGuardado
}

function privadoDe(valor: unknown): Privado | null {
  if (!valor || typeof valor !== "object") return null
  return valor as Privado
}

function millis(valor: unknown): number {
  if (typeof valor === "number") return valor
  if (valor && typeof valor === "object" && "toMillis" in valor && typeof (valor as { toMillis: () => number }).toMillis === "function") {
    return (valor as { toMillis: () => number }).toMillis()
  }
  return 0
}

function plano(valor: unknown): unknown {
  if (valor instanceof Timestamp) return valor.toMillis()
  if (Array.isArray(valor)) return valor.map((item) => plano(item))
  if (valor && typeof valor === "object") {
    const salida: Registro = {}
    for (const [clave, item] of Object.entries(valor as Registro)) salida[clave] = plano(item) as never
    return salida
  }
  return valor
}

function conTiempos(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map((item) => conTiempos(item))
  if (valor && typeof valor === "object") {
    const salida: Registro = {}
    for (const [clave, item] of Object.entries(valor as Registro)) {
      salida[clave] =
        typeof item === "number" && (clave === "datePaid" || clave.endsWith("En"))
          ? Timestamp.fromMillis(item)
          : (conTiempos(item) as never)
    }
    return salida
  }
  return valor
}

function txDe(db: Firestore, tx: Transaction): TxCobro {
  return {
    async leer(ruta) {
      const snap = await tx.get(db.doc(ruta))
      if (!snap.exists) return null
      return plano(snap.data()) as Registro
    },
    escribir(ruta, datos) {
      tx.set(db.doc(ruta), conTiempos(datos) as Registro)
    },
    fusionar(ruta, datos) {
      tx.update(db.doc(ruta), conTiempos(datos) as Registro)
    },
  }
}

/** Escrituras de Admin SDK: no pasan por las reglas del cliente. */
export function almacenFirestore(db: Firestore = getFirestore()): RepositorioNegocio {
  return {
    async reservarClabe(clabe, uid) {
      const ref = db.doc(`clabes/${clabe}`)
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        const dueno = snap.get("negocioId")
        if (snap.exists && dueno !== uid) return "ajena"
        if (snap.exists) return "propia"
        tx.set(ref, { negocioId: uid })
        return "libre"
      })
    },
    async liberarClabe(clabe, uid) {
      const ref = db.doc(`clabes/${clabe}`)
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (snap.get("negocioId") === uid) tx.delete(ref)
      })
    },
    async leer(uid) {
      const [negocio, cuenta, privado] = await Promise.all([
        db.doc(`negocios/${uid}`).get(),
        db.doc(`negocios/${uid}/cuenta/pey`).get(),
        db.doc(`cuentasPrivadas/${uid}`).get(),
      ])
      const estado: EstadoLocal = {
        negocio: negocio.exists ? negocioDe(negocio.data()) : null,
        cuenta: cuenta.exists ? cuentaDe(cuenta.data()) : null,
        privado: privado.exists ? privadoDe(privado.data()) : null,
      }
      return estado
    },
    async guardarAlta(datos: AltaPersistida) {
      const lote = db.batch()
      if (datos.bankAccountIdAnterior) lote.delete(db.doc(`cuentasPey/${datos.bankAccountIdAnterior}`))
      lote.set(db.doc(`negocios/${datos.uid}`), datos.negocio)
      lote.set(db.doc(`negocios/${datos.uid}/cuenta/pey`), datos.cuenta)
      lote.set(db.doc(`cuentasPrivadas/${datos.uid}`), datos.privado)
      lote.set(db.doc(`clabes/${datos.clabe}`), { negocioId: datos.uid })
      const id = datos.cuenta.actual?.bankAccountId
      if (id) lote.set(db.doc(`cuentasPey/${id}`), { negocioId: datos.uid, rol: "actual" })
      await lote.commit()
    },
    async guardarNueva(datos: NuevaPersistida) {
      const lote = db.batch()
      if (datos.clabeLiberar) lote.delete(db.doc(`clabes/${datos.clabeLiberar}`))
      const anterior = (await db.doc(`negocios/${datos.uid}/cuenta/pey`).get()).get("nueva") as { bankAccountId?: string } | undefined
      if (anterior?.bankAccountId && anterior.bankAccountId !== datos.cuenta.nueva?.bankAccountId) {
        lote.delete(db.doc(`cuentasPey/${anterior.bankAccountId}`))
      }
      lote.set(db.doc(`negocios/${datos.uid}/cuenta/pey`), datos.cuenta)
      lote.set(db.doc(`cuentasPrivadas/${datos.uid}`), datos.privado)
      lote.set(db.doc(`clabes/${datos.clabe}`), { negocioId: datos.uid })
      const id = datos.cuenta.nueva?.bankAccountId
      if (id) lote.set(db.doc(`cuentasPey/${id}`), { negocioId: datos.uid, rol: "nueva" })
      await lote.commit()
    },
    async fijarSeguir(uid, seguir) {
      await db.doc(`negocios/${uid}/cuenta/pey`).update({ seguirConActual: seguir })
    },
    async hayCobroActivo(uid) {
      const consulta = await db.collection(`negocios/${uid}/pedidos`).where("cobroActivoId", "!=", null).limit(1).get()
      return !consulta.empty
    },
    async aplicarEstado(bankAccountId, estado): Promise<ResultadoEstado | null> {
      return db.runTransaction(async (tx) => {
        const indiceRef = db.doc(`cuentasPey/${bankAccountId}`)
        const indice = await tx.get(indiceRef)
        if (!indice.exists) return null
        const uid = String(indice.get("negocioId"))
        const cuentaRef = db.doc(`negocios/${uid}/cuenta/pey`)
        const privadoRef = db.doc(`cuentasPrivadas/${uid}`)
        const [cuentaSnap, privadoSnap] = await Promise.all([tx.get(cuentaRef), tx.get(privadoRef)])
        const cuenta = cuentaDe(cuentaSnap.data())
        const privado = privadoDe(privadoSnap.data()) ?? { clabeActual: null, clabeNueva: null }
        if (!cuenta) return null
        const transicion = siguienteCuenta(cuenta, privado, bankAccountId, estado)
        if (!transicion) return null
        tx.set(cuentaRef, transicion.cuenta)
        tx.set(privadoRef, transicion.privado)
        if (transicion.liberarClabe) tx.delete(db.doc(`clabes/${transicion.liberarClabe}`))
        if (transicion.borrarBankAccountId) tx.delete(db.doc(`cuentasPey/${transicion.borrarBankAccountId}`))
        const vigente = transicion.cuenta.actual?.bankAccountId
        if (vigente) tx.set(db.doc(`cuentasPey/${vigente}`), { negocioId: uid, rol: "actual" })
        const nueva = transicion.cuenta.nueva?.bankAccountId
        if (nueva) tx.set(db.doc(`cuentasPey/${nueva}`), { negocioId: uid, rol: "nueva" })
        return { uid, cuenta: transicion.cuenta, aviso: transicion.aviso }
      })
    },
    async tomarWebhook(id, tipo, eventoCobro) {
      const ref = db.doc(`webhooks/${id}`)
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (snap.exists) return "repetido"
        tx.set(ref, { tipo })
        if (eventoCobro !== null) tx.set(db.doc(`eventosCobro/${id}`), { datos: eventoCobro })
        return "nuevo"
      })
    },
    async leerPedidoCobro(uid, pedidoId) {
      const pedido = await db.doc(`negocios/${uid}/pedidos/${pedidoId}`).get()
      if (!pedido.exists) return null
      const cobros = await db.collection(`negocios/${uid}/pedidos/${pedidoId}/cobros`).get()
      const estado = pedido.get("estado")
      const cobroActivoId = pedido.get("cobroActivoId")
      const leido: PedidoParaCobro = {
        id: pedidoId,
        montos: pedido.get("montos"),
        confirmaciones: pedido.get("confirmaciones"),
        numero: typeof pedido.get("numero") === "number" ? pedido.get("numero") : 0,
        estado: estado === "Pagado" || estado === "Cancelado" ? estado : "Pendiente",
        total: typeof pedido.get("total") === "number" ? pedido.get("total") : 0,
        cobroActivoId: typeof cobroActivoId === "string" ? cobroActivoId : null,
        cobros: cobros.docs.map((item) => ({
          id: item.id,
          venceEn: millis(item.get("venceEn")),
          creadoEn: millis(item.get("creadoEn")),
          estado: typeof item.get("estado") === "string" ? item.get("estado") : "activo",
          codiQrId: typeof item.get("codiQrId") === "string" ? item.get("codiQrId") : null,
          qrString: typeof item.get("qrString") === "string" ? item.get("qrString") : null,
          parte: typeof item.get("parte") === "number" ? item.get("parte") : null,
          monto: typeof item.get("monto") === "number" ? item.get("monto") : 0,
          medio: item.get("medio") === "aviso" ? "aviso" as const : "qr" as const,
          codigo: typeof item.get("codigo") === "number" ? item.get("codigo") : null,
          transactionId: typeof item.get("transactionId") === "string" ? item.get("transactionId") : null,
        })),
      }
      return leido
    },
    async bankAccountActivo(uid) {
      const snap = await db.doc(`negocios/${uid}/cuenta/pey`).get()
      const cuenta = cuentaDe(snap.data())
      if (!codiDisponible(cuenta)) return null
      return cuenta?.actual?.bankAccountId ?? null
    },
    async guardarCobroQr(datos: CobroNuevo) {
      const pedidoRef = db.doc(`negocios/${datos.uid}/pedidos/${datos.pedidoId}`)
      const cobroRef = pedidoRef.collection("cobros").doc(datos.cobroId)
      await db.runTransaction(async (tx) => {
        const pedido = await tx.get(pedidoRef)
        if (!pedido.exists) throw new Error("Pedido inexistente")
        const confirmaciones = pedido.get("confirmaciones") as PartePagada[] | undefined
        if (datos.parte !== undefined && (pedido.get("estado") !== "Pendiente" || pedido.get("cobroActivoId") !== datos.activoAnterior ||
            indicesPagados(confirmaciones).has(datos.parte))) {
          throw new Error("La cuenta cambió. Retoma el cobro vigente.")
        }
        const cobrosPrevios = await tx.get(pedidoRef.collection("cobros"))
        const hayAviso = cobrosPrevios.docs.some((item) =>
          item.get("medio") === "aviso" &&
          mismaParte(item.get("parte"), datos.parte) &&
          cobroSigueVigente(
            typeof item.get("estado") === "string" ? item.get("estado") : "activo",
            millis(item.get("venceEn")),
            datos.creadoEn,
          ))
        tx.set(cobroRef, {
          codiQrId: datos.codiQrId,
          qrString: datos.qrString,
          monto: datos.monto,
          ...(datos.parte !== undefined ? { parte: datos.parte } : {}),
          creadoEn: Timestamp.fromMillis(datos.creadoEn),
          venceEn: Timestamp.fromMillis(datos.venceEn),
          estado: hayAviso ? "abandonado" : "activo",
          pagosResumen: [],
        })
        tx.set(db.doc(`cobrosQr/${datos.codiQrId}`), {
          negocioId: datos.uid,
          pedidoId: datos.pedidoId,
          cobroId: datos.cobroId,
        })
        if (datos.seguirActivo && pedido.get("estado") === "Pendiente" && !hayAviso) {
          tx.update(pedidoRef, { cobroActivoId: datos.cobroId })
        }
      })
    },
    async guardarCobroAviso(datos: AvisoNuevo) {
      const pedidoRef = db.doc(`negocios/${datos.uid}/pedidos/${datos.pedidoId}`)
      const cobroRef = pedidoRef.collection("cobros").doc(datos.cobroId)
      await db.runTransaction(async (tx) => {
        const pedido = await tx.get(pedidoRef)
        if (!pedido.exists || pedido.get("estado") !== "Pendiente") throw new Error("Pedido cerrado")
        const cobros = await tx.get(pedidoRef.collection("cobros"))
        for (const item of cobros.docs) {
          if (item.get("estado") === "pagado" || !mismaParte(item.get("parte"), datos.parte)) continue
          tx.update(item.ref, { estado: "abandonado" })
        }
        tx.set(cobroRef, {
          medio: "aviso",
          ...(datos.parte !== undefined ? { parte: datos.parte } : {}),
          transactionId: datos.transactionId,
          codiId: datos.codiId,
          codigo: datos.codigo,
          monto: datos.monto,
          creadoEn: Timestamp.fromMillis(datos.creadoEn),
          venceEn: Timestamp.fromMillis(datos.venceEn),
          estado: "activo",
          pagosResumen: [],
        })
        tx.set(db.doc(`cobrosPn/${datos.transactionId}`), {
          negocioId: datos.uid,
          pedidoId: datos.pedidoId,
          cobroId: datos.cobroId,
          telefono: datos.telefono,
        })
        tx.update(pedidoRef, { cobroActivoId: datos.cobroId })
      })
    },
    async leerTelefonoAviso(transactionId) {
      const telefono = (await db.doc(`cobrosPn/${transactionId}`).get()).get("telefono")
      return typeof telefono === "string" ? telefono : null
    },
    async leerCobroQr(uid, pedidoId, cobroId) {
      const pedido = await this.leerPedidoCobro(uid, pedidoId)
      const snap = await db.doc(`negocios/${uid}/pedidos/${pedidoId}/cobros/${cobroId}`).get()
      if (!pedido || !snap.exists) return null
      const codiQrId = snap.get("codiQrId")
      const qrString = snap.get("qrString")
      const medio = snap.get("medio") === "aviso" ? "aviso" : "qr"
      const transactionId = typeof snap.get("transactionId") === "string" ? snap.get("transactionId") : null
      if (medio === "qr" && (typeof codiQrId !== "string" || typeof qrString !== "string")) return null
      if (medio === "aviso" && !transactionId) return null
      const cobro: CobroGuardado = {
        id: cobroId,
        codiQrId: typeof codiQrId === "string" ? codiQrId : "",
        qrString: typeof qrString === "string" ? qrString : "",
        monto: typeof snap.get("monto") === "number" ? snap.get("monto") : pedido.total,
        creadoEn: millis(snap.get("creadoEn")),
        venceEn: millis(snap.get("venceEn")),
        estado: typeof snap.get("estado") === "string" ? snap.get("estado") : "activo",
        pedidoId,
        numero: pedido.numero,
        medio,
        codigo: typeof snap.get("codigo") === "number" ? snap.get("codigo") : null,
        transactionId,
      }
      return cobro
    },
    async enfocarCobro(uid, pedidoId, cobroId) {
      const pedidoRef = db.doc(`negocios/${uid}/pedidos/${pedidoId}`)
      await db.runTransaction(async (tx) => {
        const pedido = await tx.get(pedidoRef)
        const cobro = await tx.get(pedidoRef.collection("cobros").doc(cobroId))
        if (!pedido.exists || pedido.get("estado") !== "Pendiente" || !cobro.exists) return
        tx.update(pedidoRef, { cobroActivoId: cobroId })
      })
    },
    async fijarPlan(uid, pedidoId, ahora): Promise<PlanRestante> {
      const pedidoRef = db.doc(`negocios/${uid}/pedidos/${pedidoId}`)
      return db.runTransaction(async (tx) => {
        const pedido = await tx.get(pedidoRef)
        if (!pedido.exists || pedido.get("estado") !== "Pendiente") throw new Error("Pedido cerrado")
        const calculo = calcularPlanRestante({ total: pedido.get("total"), confirmaciones: pedido.get("confirmaciones") })
        if (!calculo.ok) throw new Error(calculo.motivo === "cubierta" ? "Pedido cubierto" : "No se pudo reunir el saldo.")
        const cobros = await tx.get(pedidoRef.collection("cobros"))
        for (const cobro of cobros.docs) {
          const estado = cobro.get("estado")
          if (cobroSigueVigente(typeof estado === "string" ? estado : "activo", millis(cobro.get("venceEn")), ahora)) {
            tx.update(cobro.ref, { estado: "vencido" })
          }
        }
        const crudas = pedido.get("confirmaciones")
        const confirmaciones = Array.isArray(crudas)
          ? crudas.map((pago, indice) => ({ ...(pago && typeof pago === "object" ? pago as Record<string, unknown> : {}), parte: indice }))
          : []
        tx.update(pedidoRef, {
          ...(calculo.montos ? { montos: calculo.montos } : { montos: FieldValue.delete() }),
          reparto: FieldValue.delete(),
          cobroActivoId: null,
          ...(confirmaciones.length > 0 ? { confirmaciones } : {}),
        })
        return { restante: calculo.restante, montos: calculo.montos, parte: calculo.parte }
      })
    },
    async marcarCobroVencido(uid, pedidoId, cobroId) {
      const pedidoRef = db.doc(`negocios/${uid}/pedidos/${pedidoId}`)
      const ref = pedidoRef.collection("cobros").doc(cobroId)
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        const pedido = await tx.get(pedidoRef)
        if (!snap.exists || snap.get("estado") === "pagado" || snap.get("estado") === "abandonado") return
        tx.update(ref, { estado: "vencido" })
        if (pedido.exists && pedido.get("cobroActivoId") === cobroId) {
          tx.update(pedidoRef, { cobroActivoId: null })
        }
      })
    },
    async anotarEfectivoParte(uid, pedidoId, parte, ahora) {
      const pedidoRef = db.doc(`negocios/${uid}/pedidos/${pedidoId}`)
      return db.runTransaction(async (tx) => {
        const pedido = await tx.get(pedidoRef)
        if (!pedido.exists || pedido.get("estado") !== "Pendiente") return "cerrado" as const
        const total = typeof pedido.get("total") === "number" ? pedido.get("total") : 0
        const montos = pedido.get("montos")
        if (!repartoValido(montos, total)) return "cerrado" as const
        const previas = Array.isArray(pedido.get("confirmaciones")) ? pedido.get("confirmaciones") as PartePagada[] : []
        if (indicesPagados(previas).has(parte)) return "ya-pagada" as const
        const confirmaciones = [...previas, {
          monto: montos[parte],
          datePaid: Timestamp.fromMillis(ahora),
          transactionId: null,
          parte,
          medio: "efectivo",
        }]
        const completa = confirmaciones.reduce((suma, pago) => suma + Number(pago.monto), 0) === total
        const algunaCodi = confirmaciones.some((pago) => pago.medio !== "efectivo")
        tx.update(pedidoRef, {
          confirmaciones,
          ...(completa ? {
            estado: "Pagado",
            metodo: algunaCodi ? "codi" : "efectivo",
            pagadoEn: Timestamp.fromMillis(ahora),
          } : {}),
        })
        return completa ? "pagado" as const : "parcial" as const
      })
    },
    async resolverPagoQr(webhookId: string, pago: PagoQr, ahora: number) {
      return db.runTransaction(async (tx) => aplicarPago(txDe(db, tx), webhookId, pago, ahora))
    },
  }
}

/** QR fijo y ligues. La llave de Pey no se escribe aquí. */
export function operacionesQrFijo(db: Firestore = getFirestore()) {
  const repo = almacenFirestore(db)
  return {
    bankAccountActivo: (uid: string) => repo.bankAccountActivo(uid),
    async leerQrFijo(uid: string): Promise<QrFijoGuardado | null> {
      const snap = await db.doc(`negocios/${uid}/qrFijo/actual`).get()
      if (!snap.exists) return null
      return leerQrGuardado({ ...snap.data(), creadoEn: millis(snap.get("creadoEn")) })
    },
    async guardarQrFijo(uid: string, qr: QrFijoGuardado): Promise<void> {
      const limpio = leerQrGuardado(qr)
      if (!limpio) return
      await db.doc(`negocios/${uid}/qrFijo/actual`).set({
        bankAccountId: limpio.bankAccountId,
        codiQrId: limpio.codiQrId,
        qrString: limpio.qrString,
        creadoEn: Timestamp.fromMillis(limpio.creadoEn),
      })
    },
    async listarSinAsignar(codiQrId: string): Promise<PagoParaLigar[]> {
      const snap = await db.collection("pagosSinAsignar").where("codiQrId", "==", codiQrId).get()
      return snap.docs.map((item) => ({
        id: item.id,
        amountCentavos: typeof item.get("amountCentavos") === "number" ? item.get("amountCentavos") : 0,
        datePaid: millis(item.get("datePaid")),
        transactionId: typeof item.get("transactionId") === "string" ? item.get("transactionId") : null,
        pedidoId: typeof item.get("pedidoId") === "string" ? item.get("pedidoId") : null,
        numero: typeof item.get("numero") === "number" ? item.get("numero") : null,
      }))
    },
    resolverPagoQr: (webhookId: string, pago: PagoQr, ahora: number) => repo.resolverPagoQr(webhookId, pago, ahora),
    ligar(
      uid: string,
      pagoId: string,
      pedidoId: string,
      ahora: number,
      qr: { codiQrId: string; qrString: string },
    ) {
      return db.runTransaction((tx) => ligarPagoQrFijo(txDe(db, tx), {
        uid,
        pagoId,
        pedidoId,
        ahora,
        codiQrId: qr.codiQrId,
        qrString: qr.qrString,
      }))
    },
  }
}

/**
 * Reescribe un pendiente que todavía no se cobró.
 * El cliente no puede tocar items ni total: las reglas los protegen.
 * Un QR vencido queda abandonado para que un pago tardío no cierre el pedido nuevo.
 */
export async function rehacerPedidoAbierto(
  db: Firestore,
  uid: string,
  pedidoId: string,
  ahora: number,
  crudo: Record<string, unknown>,
): Promise<{ numero: number; total: number }> {
  const entrada = leerRehecho(crudo)
  if (!entrada) throw new ErrorDeNegocio("datos", "Revisa el pedido antes de cobrarlo otra vez.")
  const pedidoRef = db.doc(`negocios/${uid}/pedidos/${pedidoId}`)
  return db.runTransaction(async (tx) => {
    const pedido = await tx.get(pedidoRef)
    if (!pedido.exists || pedido.get("estado") !== "Pendiente") {
      throw new ErrorDeNegocio("cerrado", "Este pedido ya no está pendiente.")
    }
    if (pedido.get("tipo") === "libre" ? entrada.tipo !== "libre" : entrada.tipo !== "venta") {
      throw new ErrorDeNegocio("datos", "Este pedido ya no está pendiente.")
    }
    const confirmaciones = pedido.get("confirmaciones")
    if (Array.isArray(confirmaciones) && confirmaciones.length > 0) {
      throw new ErrorDeNegocio("cerrado", "Ya entró un pago de esta cuenta. No se puede cambiar.")
    }
    const cobros = await tx.get(pedidoRef.collection("cobros"))
    for (const cobro of cobros.docs) {
      const estado = typeof cobro.get("estado") === "string" ? cobro.get("estado") : "activo"
      if (estado === "pagado" || cobroSigueVigente(estado, millis(cobro.get("venceEn")), ahora)) {
        throw new ErrorDeNegocio("cobro-activo", "Hay un cobro activo. Espera a que venza o cóbralo.")
      }
    }
    for (const cobro of cobros.docs) {
      if (cobro.get("estado") !== "abandonado") tx.update(cobro.ref, { estado: "abandonado" })
    }
    tx.update(pedidoRef, {
      items: entrada.items,
      total: entrada.total,
      concepto: entrada.concepto,
      cobroActivoId: null,
      ...(entrada.montos ? { montos: entrada.montos } : { montos: FieldValue.delete() }),
      ...(entrada.reparto ? { reparto: entrada.reparto } : { reparto: FieldValue.delete() }),
    })
    const numero = pedido.get("numero")
    return { numero: typeof numero === "number" ? numero : 0, total: entrada.total }
  })
}

export type { EstadoCuentaPey }
