/**
 * marketplace.js — Marketplace global PatrónAI
 * Muestra productos de TODOS los vendedores activos usando collectionGroup.
 *
 * NOTA: Requiere índice en Firestore Console:
 *   Collection group: tienda
 *   Fields: activo ASC, createdAt DESC
 *   Query scope: Collection group
 */
(function () {
'use strict';

const _TIPO_EMOJI = { patron:'📐', curso:'🎓', manual:'📄', fisico:'👕', insumo:'🧵' };
const _TIPO_LABEL = { patron:'Patrón', curso:'Curso', manual:'Manual', fisico:'Físico', insumo:'Insumo' };

// Modo vitrina: ?v={uid} muestra solo productos de ese vendedor
const _VENDOR_UID = new URLSearchParams(location.search).get('v');

let _db = null;
let _allProducts = [];
let _currentFilter = 'all';
let _searchQuery = '';
let _vendorProfile = null;

function _esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function _initFirebase() {
  try {
    if (typeof firebase !== 'undefined' && firebase.firestore) {
      if (!firebase.apps.length) {
        firebase.initializeApp({
          apiKey: "AIzaSyCI1F7s_jYsa_-2IAuCPojMKJbTdOQZlvw",
          authDomain: "radicalpro.firebaseapp.com",
          projectId: "radicalpro",
          storageBucket: "radicalpro.firebasestorage.app",
          messagingSenderId: "173737828098",
          appId: "1:173737828098:web:01bddd1812062942092c1b"
        });
      }
      _db = firebase.firestore();
    }
  } catch (e) { console.warn('[Marketplace] Firebase:', e.message); }
}

async function _loadVendorProfile(uid) {
  try {
    const doc = await _db.collection('users').doc(uid).get();
    return doc.exists ? doc.data() : null;
  } catch { return null; }
}

async function _loadProducts() {
  _showSkeleton();
  if (!_db) { _showError('Firebase no disponible'); return; }

  try {
    let snap;
    if (_VENDOR_UID) {
      // Modo vitrina: solo productos de este vendedor
      snap = await _db.collection('users').doc(_VENDOR_UID)
        .collection('tienda')
        .where('activo', '==', true)
        .orderBy('createdAt', 'desc')
        .get();

      _vendorProfile = await _loadVendorProfile(_VENDOR_UID);
      _renderVendorHeader(_VENDOR_UID, _vendorProfile);
    } else {
      // Marketplace global: collectionGroup (requiere índice compuesto)
      snap = await _db.collectionGroup('tienda')
        .where('activo', '==', true)
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get();
    }

    _allProducts = snap.docs.map(d => {
      const data = d.data();
      const pathParts = d.ref.path.split('/');
      const vendorUid = pathParts[1];
      return { id: d.id, vendorUid, ...data };
    });

    _renderGrid();
    _updateStats();
  } catch (e) {
    console.error('[Marketplace] loadProducts:', e.message);
    if (e.message.includes('index') || e.message.includes('Index')) {
      _showError('⚙️ El marketplace requiere configurar un índice en Firestore Console. <br><small>Collection group: <code>tienda</code> · Fields: <code>activo ASC, createdAt DESC</code></small>');
    } else {
      _showError('No se pudo cargar el marketplace: ' + _esc(e.message));
    }
  }
}

function _renderVendorHeader(uid, profile) {
  const hero = document.querySelector('.mk-hero');
  if (!hero) return;
  const nombre = (profile && profile.displayName) || 'Creador';
  const esOficial = profile && profile.esOficial;
  const badge = esOficial ? ' <span style="background:#8b5cf6;color:#fff;font-size:.7rem;padding:2px 8px;border-radius:20px;font-weight:700;vertical-align:middle">✓ Oficial</span>' : '';
  hero.innerHTML = `
    <div style="margin-bottom:12px"><a href="/marketplace.html" style="color:#8b5cf6;font-size:.85rem;text-decoration:none">← Ver todo el marketplace</a></div>
    <h1 style="font-size:clamp(1.6rem,4vw,2.4rem)">${_esc(nombre)}${badge}</h1>
    <p>${esOficial ? 'Tienda oficial de PatrónAI — patrones, cursos y recursos profesionales.' : 'Productos de este creador'}</p>
    <div class="mk-stats">
      <div class="mk-stat"><div class="mk-stat-num" id="mk-stat-total">—</div><div class="mk-stat-label">productos</div></div>
    </div>
  `;
}

function _showSkeleton() {
  const grid = document.getElementById('mk-grid');
  if (!grid) return;
  grid.innerHTML = Array(8).fill(0).map(() =>
    `<div class="mk-skel"></div>`
  ).join('');
}

function _showError(msg) {
  const grid = document.getElementById('mk-grid');
  if (grid) grid.innerHTML = `<div class="mk-empty" style="grid-column:1/-1">${msg}</div>`;
}

function _filteredProducts() {
  return _allProducts.filter(p => {
    const matchCat = _currentFilter === 'all' || p.tipo === _currentFilter;
    const q = _searchQuery.toLowerCase();
    const matchSrch = !q ||
      (p.nombre || '').toLowerCase().includes(q) ||
      (p.descripcion || '').toLowerCase().includes(q) ||
      (p.tipo || '').toLowerCase().includes(q);
    return matchCat && matchSrch;
  });
}

function _renderGrid() {
  const grid = document.getElementById('mk-grid');
  if (!grid) return;
  const filtered = _filteredProducts();

  if (!filtered.length) {
    grid.innerHTML = `<div class="mk-empty" style="grid-column:1/-1">
      <div style="font-size:2.5rem;margin-bottom:12px">🔍</div>
      No se encontraron productos${_searchQuery ? ` para "<em>${_esc(_searchQuery)}</em>"` : ''}.
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => _cardHTML(p)).join('');
}

function _cardHTML(p) {
  const emoji = _TIPO_EMOJI[p.tipo] || '📦';
  const tipoLabel = _TIPO_LABEL[p.tipo] || p.tipo || 'Producto';
  const precio = parseFloat(p.precio || 0);
  const vendidos = p.vendidos || 0;
  const esOficial = p.esOficial || p.vendorNombre === 'PatrónAI';
  const imgHTML = p.imagen
    ? `<img src="${_esc(p.imagen)}" alt="${_esc(p.nombre)}" loading="lazy" style="width:100%;height:100%;object-fit:cover">`
    : `<div style="font-size:3rem;display:flex;align-items:center;justify-content:center;height:100%;color:#4b5563">${emoji}</div>`;
  const badgeOficial = esOficial
    ? `<span class="badge-oficial">✓ PatrónAI</span>`
    : '';

  return `<div class="mk-card" onclick="Marketplace.goToVendor('${_esc(p.vendorUid)}','${_esc(p.id)}')">
    <div class="mk-card-img">${imgHTML}${badgeOficial ? `<div style="position:absolute;top:8px;left:8px">${badgeOficial}</div>` : ''}</div>
    <div class="mk-card-body">
      <div class="mk-tipo">${emoji} ${tipoLabel}</div>
      <div class="mk-nombre">${_esc(p.nombre || 'Producto')}</div>
      <div class="mk-desc">${_esc((p.descripcion || '').slice(0, 80))}${(p.descripcion || '').length > 80 ? '…' : ''}</div>
      ${vendidos > 0 ? `<div class="mk-vendidos">🛒 ${vendidos} vendido${vendidos !== 1 ? 's' : ''}</div>` : ''}
    </div>
    <div class="mk-card-footer">
      <span class="mk-precio">$${precio.toFixed(2)}</span>
      <button class="mk-btn">Ver →</button>
    </div>
  </div>`;
}

function _updateStats() {
  const totalEl = document.getElementById('mk-stat-total');
  if (totalEl) totalEl.textContent = _allProducts.length;

  const vendors = new Set(_allProducts.map(p => p.vendorUid)).size;
  const vendorEl = document.getElementById('mk-stat-vendors');
  if (vendorEl) vendorEl.textContent = vendors;
}

function filter(tipo, el) {
  _currentFilter = tipo;
  document.querySelectorAll('.mk-filter').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  _renderGrid();
}

function search(q) {
  _searchQuery = q;
  _renderGrid();
}

function goToVendor(vendorUid, productId) {
  window.location.href = `/marketplace.html?v=${encodeURIComponent(vendorUid)}`;
}

function _init() {
  _initFirebase();
  _loadProducts();

  const searchInput = document.getElementById('mk-search');
  if (searchInput) {
    searchInput.addEventListener('input', e => search(e.target.value));
  }
}

document.addEventListener('DOMContentLoaded', _init);

window.Marketplace = { filter, search, goToVendor };

})();
