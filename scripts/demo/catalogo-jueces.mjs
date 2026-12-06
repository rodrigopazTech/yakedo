// Carga el catálogo en el negocio ya preparado para los jueces.
// Nombres, precios y fotos salen de la pantalla de Figma «Tablet H · Catálogo con productos» (8:29).
// Si una categoría o un producto ya existe, lo deja como está.
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const require = createRequire(new URL('../../functions/package.json', import.meta.url))
const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore } = require('firebase-admin/firestore')
const { getStorage } = require('firebase-admin/storage')

const { DEMO_UID: uid, GCLOUD_PROJECT: projectId, DEMO_STORAGE_BUCKET: storageBucket } = process.env
if (!uid || uid.includes('/') || !projectId || !storageBucket) {
  throw new Error('Define DEMO_UID, GCLOUD_PROJECT y DEMO_STORAGE_BUCKET para el negocio de los jueces.')
}
const hosts = ['FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST', 'FIREBASE_STORAGE_EMULATOR_HOST'].map(key => process.env[key])
if (hosts.some(Boolean) || projectId.startsWith('demo-')) {
  if (!projectId.startsWith('demo-') || !hosts.every(host => /^127\.0\.0\.1:\d+$/.test(host ?? ''))) {
    throw new Error('Para pruebas usa un proyecto demo- y los tres emuladores locales.')
  }
} else if (projectId !== 'yakedo-pos' || process.argv[2] !== '--catalogo-real') {
  throw new Error('El catálogo real requiere el proyecto yakedo-pos y la opción --catalogo-real.')
}

const categorias = [
  { id: 'demo-cafe', nombre: 'Café', foto: 'americano.jpg' },
  { id: 'demo-bebidas', nombre: 'Bebidas', foto: 'champurrado.jpg' },
  { id: 'demo-tamales', nombre: 'Tamales', foto: 'tamal-verde.jpg' },
  { id: 'demo-gorditas', nombre: 'Gorditas', foto: 'gordita-de-chicharron.jpg' },
  { id: 'demo-crepas', nombre: 'Crepas', foto: 'crepa-de-nutella.jpg' },
  { id: 'demo-pan-dulce', nombre: 'Pan dulce', foto: 'concha.jpg' },
]
const productos = [
  { id: 'americano', nombre: 'Café americano', precioCentavos: 3500, categoriaId: 'demo-cafe', foto: 'americano.jpg' },
  { id: 'capuchino', nombre: 'Capuchino', precioCentavos: 4500, categoriaId: 'demo-cafe', foto: 'capuchino.jpg' },
  { id: 'latte-frio', nombre: 'Latte frío', precioCentavos: 5000, categoriaId: 'demo-bebidas', foto: 'latte-frio.jpg' },
  { id: 'champurrado', nombre: 'Champurrado', precioCentavos: 2800, categoriaId: 'demo-bebidas', foto: 'champurrado.jpg' },
  { id: 'agua-de-horchata', nombre: 'Agua de horchata', precioCentavos: 2500, categoriaId: 'demo-bebidas', foto: 'agua-de-horchata.jpg' },
  { id: 'tamal-verde', nombre: 'Tamal verde', precioCentavos: 2200, categoriaId: 'demo-tamales', foto: 'tamal-verde.jpg' },
  { id: 'tamal-de-rajas', nombre: 'Tamal de rajas', precioCentavos: 2200, categoriaId: 'demo-tamales', foto: 'tamal-de-rajas.jpg' },
  { id: 'gordita-de-chicharron', nombre: 'Gordita de chicharrón', precioCentavos: 3000, categoriaId: 'demo-gorditas', foto: 'gordita-de-chicharron.jpg' },
  { id: 'gordita-de-queso', nombre: 'Gordita de queso', precioCentavos: 2800, categoriaId: 'demo-gorditas', foto: 'gordita-de-queso.jpg' },
  { id: 'crepa-de-nutella', nombre: 'Crepa de Nutella', precioCentavos: 6500, categoriaId: 'demo-crepas', foto: 'crepa-de-nutella.jpg' },
  { id: 'crepa-de-jamon-y-queso', nombre: 'Crepa de jamón y queso', precioCentavos: 5500, categoriaId: 'demo-crepas', foto: 'crepa-de-jamon-y-queso.jpg' },
  { id: 'concha', nombre: 'Concha', precioCentavos: 1500, categoriaId: 'demo-pan-dulce', foto: 'concha.jpg' },
]

initializeApp({ projectId, storageBucket })
const usuario = await getAuth().getUser(uid)
const db = getFirestore()
const negocio = db.collection('negocios').doc(uid)
const [perfil, cuenta] = await Promise.all([negocio.get(), negocio.collection('cuenta').doc('pey').get()])
if (!usuario.phoneNumber || !usuario.emailVerified || !perfil.exists || !cuenta.get('actual.bankAccountId') || cuenta.get('actual.estado') !== 'ACTIVE') {
  throw new Error('Comprueba el teléfono, el correo confirmado, el negocio y su cuenta activa antes de cargar el catálogo.')
}

const bucket = getStorage().bucket()
const fotos = [
  ...categorias.map(item => ({ archivo: item.foto, destino: 'negocios/' + uid + '/categorias/' + item.id + '/foto' })),
  ...productos.map(item => ({ archivo: item.foto, destino: 'negocios/' + uid + '/productos/demo-' + item.id + '/foto' })),
]
for (const { archivo, destino } of fotos) {
  const objeto = bucket.file(destino)
  try {
    await bucket.upload(fileURLToPath(new URL('./activos/' + archivo, import.meta.url)), {
      destination: objeto.name,
      preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: 'image/jpeg', metadata: { firebaseStorageDownloadTokens: randomUUID() } },
    })
  } catch (error) {
    if (Number(error.code) !== 412) throw error
  }
}

await db.runTransaction(async tx => {
  const refsCategorias = categorias.map(item => negocio.collection('categorias').doc(item.id))
  const refsProductos = productos.map(item => negocio.collection('productos').doc('demo-' + item.id))
  const docs = await tx.getAll(...refsCategorias, ...refsProductos)
  const docsCategorias = docs.slice(0, categorias.length)
  const docsProductos = docs.slice(categorias.length)
  categorias.forEach((item, i) => {
    if (!docsCategorias[i].exists) tx.create(refsCategorias[i], { nombre: item.nombre, tieneFoto: true })
    else if (docsCategorias[i].get('tieneFoto') !== true) tx.update(refsCategorias[i], { tieneFoto: true })
  })
  productos.forEach((item, i) => {
    if (!docsProductos[i].exists) tx.create(refsProductos[i], {
      nombre: item.nombre, precioCentavos: item.precioCentavos, categoriaId: item.categoriaId, tieneFoto: true, agotadoEl: null,
    })
  })
})
console.log('Catálogo de los jueces preparado.')
