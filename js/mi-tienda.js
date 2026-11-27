/**
 * mi-tienda.js — CRUD Firestore tienda personal por usuario
 * Cada usuario tiene su tienda en users/{uid}/tienda/{productId}
 */
(function () {
'use strict';

window.PAT = window.PAT || {};

const _TIPO_EMOJI = { patron:'📐', curso:'🎓', manual:'📄', fisico:'👕', insumo:'🧵' };

function _db() {
  try { return firebase.firestore(); } catch { return null; }
}
function _auth() {
  try { return firebase.auth(); } catch { return null; }
}
function _uid() {
  return _auth()?.currentUser?.uid || null;
}

async function guardar(opts) {
  const uid = _uid();
  if (!uid) throw new Error('No autenticado');
  const db = _db();
  if (!db) throw new Error('Firestore no disponible');

  const data = {
    nombre:      opts.nombre      || '',
    descripcion: opts.descripcion || '',
    tipo:        opts.tipo        || 'patron',
    precio:      parseFloat(opts.precio) || 0,
    moneda:      'USD',
    imagen:      opts.imagen      || null,
    archivos:    opts.archivos    || [],
    patronData:  opts.patronData  || null,
    activo:      opts.activo !== undefined ? !!opts.activo : true,
    vendidos:    opts.vendidos    || 0,
    whatsapp:    opts.whatsapp    || '',
    updatedAt:   firebase.firestore.FieldValue.serverTimestamp(),
  };

  if (opts.id) {
    await db.collection('users').doc(uid).collection('tienda').doc(opts.id).set(data, { merge: true });
    // Guardar whatsapp en el perfil del usuario para reusar
    if (opts.whatsapp) {
      await db.collection('users').doc(uid).set({ whatsapp: opts.whatsapp }, { merge: true });
    }
    return opts.id;
  } else {
    data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    const ref = await db.collection('users').doc(uid).collection('tienda').add(data);
    if (opts.whatsapp) {
      await db.collection('users').doc(uid).set({ whatsapp: opts.whatsapp }, { merge: true });
    }
    return ref.id;
  }
}

async function listar() {
  const uid = _uid();
  if (!uid) return [];
  const db = _db();
  if (!db) return [];
  try {
    const snap = await db.collection('users').doc(uid).collection('tienda').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn('[MiTienda] listar:', e.message);
    return [];
  }
}

async function listarPublicos(vendorUid) {
  const db = _db();
  if (!db) return [];
  try {
    const snap = await db.collection('users').doc(vendorUid).collection('tienda').get();
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.activo !== false);
  } catch (e) {
    console.warn('[MiTienda] listarPublicos:', e.message);
    return [];
  }
}

async function obtener(id) {
  const uid = _uid();
  if (!uid) return null;
  const db = _db();
  if (!db) return null;
  try {
    const doc = await db.collection('users').doc(uid).collection('tienda').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  } catch { return null; }
}

async function eliminar(id) {
  const uid = _uid();
  if (!uid) throw new Error('No autenticado');
  const db = _db();
  if (!db) throw new Error('Firestore no disponible');
  await db.collection('users').doc(uid).collection('tienda').doc(id).delete();
}

async function toggleActivo(id, activo) {
  const uid = _uid();
  if (!uid) throw new Error('No autenticado');
  const db = _db();
  if (!db) throw new Error('Firestore no disponible');
  await db.collection('users').doc(uid).collection('tienda').doc(id).update({ activo, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
}

async function publicarPatron(patternData, opts) {
  const state = PAT.App?.getState?.() || {};
  return guardar({
    nombre:      opts?.nombre      || (state.garment ? state.garment + ' · patrón' : 'Patrón'),
    descripcion: opts?.descripcion || '',
    tipo:        'patron',
    precio:      opts?.precio      || 0,
    whatsapp:    opts?.whatsapp    || '',
    patronData:  patternData || { garment: state.garment, measures: state.measures, params: state.params },
    activo:      false,
    archivos:    [],
  });
}

async function obtenerPerfilVendedor(vendorUid) {
  const db = _db();
  if (!db) return null;
  try {
    const doc = await db.collection('users').doc(vendorUid).get();
    return doc.exists ? doc.data() : null;
  } catch { return null; }
}

PAT.MiTienda = {
  guardar,
  listar,
  listarPublicos,
  obtener,
  eliminar,
  toggleActivo,
  publicarPatron,
  obtenerPerfilVendedor,
  TIPO_EMOJI: _TIPO_EMOJI,
};

})();
