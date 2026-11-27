/**
 * api/get-download.js
 * Vercel Serverless — Genera URL firmada de Firebase Storage para descarga
 * después de verificar pago Stripe exitoso.
 *
 * Variables de entorno requeridas:
 *   STRIPE_SECRET_KEY          → sk_live_XXXX
 *   FIREBASE_SERVICE_ACCOUNT   → JSON completo del serviceAccount (una línea)
 *   FIREBASE_STORAGE_BUCKET    → radicalpro.firebasestorage.app
 */

const Stripe = require('stripe');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');

let _db, _bucket;
try {
  if (!getApps().length) {
    const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    initializeApp({
      credential: cert(sa),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'radicalpro.firebasestorage.app',
    });
  }
  _db = getFirestore();
  _bucket = getStorage().bucket();
} catch (e) {
  console.error('[GetDownload] Firebase Admin init error:', e.message);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_URL || '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).end();

  const { sessionId, productId, vendorUid } = req.query;
  if (!sessionId || !productId || !vendorUid) {
    return res.status(400).json({ error: 'Faltan parámetros: sessionId, productId, vendorUid' });
  }

  if (!_db || !_bucket) {
    return res.status(500).json({ error: 'Firebase no disponible' });
  }

  try {
    const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

    // Verificar que el pago fue exitoso en Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return res.status(403).json({ error: 'Pago no verificado' });
    }
    if (session.metadata?.productId !== productId) {
      return res.status(403).json({ error: 'ID de producto no coincide' });
    }

    // Obtener el producto de Firestore
    const doc = await _db.collection('users').doc(vendorUid).collection('tienda').doc(productId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const data = doc.data();
    if (!data.archivoPath) {
      return res.status(404).json({ error: 'Este producto no tiene archivo digital adjunto' });
    }

    // Generar URL firmada válida por 1 hora
    const file = _bucket.file(data.archivoPath);
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 3600000,
    });

    return res.status(200).json({ downloadUrl: url, fileName: data.archivoNombre || 'archivo' });

  } catch (e) {
    console.error('[GetDownload] Error:', e.message);
    return res.status(500).json({ error: e.message });
  }
};
