// Carga el catálogo en el negocio ya preparado para los jueces.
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
initializeApp({ projectId, storageBucket })
const usuario = await getAuth().getUser(uid)
const db = getFirestore()
const negocio = db.collection('negocios').doc(uid)
const [perfil, cuenta] = await Promise.all([negocio.get(), negocio.collection('cuenta').doc('pey').get()])
if (!usuario.phoneNumber || !usuario.emailVerified || !perfil.exists || !cuenta.get('actual.bankAccountId') || cuenta.get('actual.estado') !== 'ACTIVE') {
  throw new Error('Comprueba el teléfono, el correo confirmado, el negocio y su cuenta activa antes de cargar el catálogo.')
}
const categoria = negocio.collection('categorias').doc('demo-cafe')
const productos = [
  ['americano', 'Café americano'],
  ['capuchino', 'Capuchino'],
]
const bucket = getStorage().bucket()
for (const [id] of productos) {
  const objeto = bucket.file('negocios/' + uid + '/productos/demo-' + id + '/foto')
  try {
    await bucket.upload(fileURLToPath(new URL('./activos/' + id + '.jpg', import.meta.url)), {
      destination: objeto.name,
      preconditionOpts: { ifGenerationMatch: 0 },
      metadata: { contentType: 'image/jpeg', metadata: { firebaseStorageDownloadTokens: randomUUID() } },
    })
  } catch (error) {
    if (Number(error.code) !== 412) throw error
  }
}
await db.runTransaction(async tx => {
  const refs = productos.map(([id]) => negocio.collection('productos').doc('demo-' + id))
  const [cat, ...docs] = await tx.getAll(categoria, ...refs)
  if (!cat.exists) tx.create(categoria, { nombre: 'Café' })
  productos.forEach(([, nombre], i) => {
    if (!docs[i].exists) tx.create(refs[i], {
      nombre, precioCentavos: 10, categoriaId: categoria.id, tieneFoto: true, agotadoEl: null,
    })
  })
})
console.log('Catálogo de los jueces preparado.')
