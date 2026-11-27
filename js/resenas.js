/**
 * resenas.js — Reseñas de productos por vendedor
 * Estructura Firestore: users/{vendorUid}/tienda/{productId}/resenas/{uid}
 */
(function () {
'use strict';

window.PAT = window.PAT || {};

function _db() {
  try { return firebase.firestore(); } catch { return null; }
}
function _auth() {
  try { return firebase.auth(); } catch { return null; }
}
function _uid() {
  return _auth()?.currentUser?.uid || null;
}

async function guardar(vendorUid, productId, opts) {
  const uid = _uid();
  if (!uid) throw new Error('Debes iniciar sesión para dejar una reseña');
  const db = _db();
  if (!db) throw new Error('Firestore no disponible');

  const estrellas = Math.min(5, Math.max(1, parseInt(opts.estrellas) || 5));
  const texto = String(opts.texto || '').trim().slice(0, 500);
  const nombre = String(opts.nombre || 'Usuario').trim().slice(0, 60) || 'Usuario';

  await db.collection('users').doc(vendorUid)
    .collection('tienda').doc(productId)
    .collection('resenas').doc(uid)
    .set({
      uid,
      nombre,
      estrellas,
      texto,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
}

async function listar(vendorUid, productId) {
  const db = _db();
  if (!db) return [];
  try {
    const snap = await db.collection('users').doc(vendorUid)
      .collection('tienda').doc(productId)
      .collection('resenas')
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn('[Resenas] listar:', e.message);
    return [];
  }
}

function promedio(resenas) {
  if (!resenas || !resenas.length) return 0;
  const sum = resenas.reduce((s, r) => s + (r.estrellas || 0), 0);
  return Math.round((sum / resenas.length) * 10) / 10;
}

function estrellasSVG(avg, size) {
  size = size || 14;
  const full = Math.floor(avg);
  const half = avg - full >= 0.5;
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= full) {
      html += `<span style="color:#f59e0b;font-size:${size}px">★</span>`;
    } else if (i === full + 1 && half) {
      html += `<span style="color:#f59e0b;font-size:${size}px">½</span>`;
    } else {
      html += `<span style="color:#374151;font-size:${size}px">☆</span>`;
    }
  }
  return html;
}

PAT.Resenas = { guardar, listar, promedio, estrellasSVG };

})();
