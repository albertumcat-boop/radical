/**
 * api/marketplace-checkout.js
 * Vercel Serverless — Stripe Checkout para productos de vendedores marketplace.
 *
 * Variables de entorno requeridas:
 *   STRIPE_SECRET_KEY       → sk_live_XXXX  (ya configurado)
 *   APP_URL                 → https://radical-pi.vercel.app
 */

const Stripe = require('stripe');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_URL || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { productId, vendorUid, nombre, precio, tipo, buyerEmail } = req.body || {};

  if (!productId || !vendorUid || !nombre || !precio) {
    return res.status(400).json({ error: 'Faltan parámetros: productId, vendorUid, nombre, precio' });
  }

  const precioNum = parseFloat(precio);
  if (isNaN(precioNum) || precioNum <= 0) {
    return res.status(400).json({ error: 'Precio inválido' });
  }

  try {
    const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
    const origin = process.env.APP_URL || req.headers.origin || 'https://radical-pi.vercel.app';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: nombre,
            metadata: { productId, vendorUid, tipo: tipo || 'patron' },
          },
          unit_amount: Math.round(precioNum * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${origin}/tienda.html?v=${vendorUid}&pago=ok&pid=${productId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/tienda.html?v=${vendorUid}`,
      customer_email: buyerEmail || undefined,
      metadata: {
        productId,
        vendorUid,
        tipo: tipo || 'patron',
        purchase_type: 'marketplace',
      },
    });

    return res.status(200).json({ sessionId: session.id, url: session.url });

  } catch (e) {
    console.error('[MarketplaceCheckout] Error:', e.message);
    return res.status(500).json({ error: e.message });
  }
};
