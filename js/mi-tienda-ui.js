/**
 * mi-tienda-ui.js — Modal gestión de tienda personal del usuario
 * Features: lista productos, crear/editar, imagen, archivo digital, dashboard ventas
 */
(function () {
'use strict';

window.PAT = window.PAT || {};

const _TIPOS = [
  { val:'patron', label:'Patrón',  emoji:'📐' },
  { val:'curso',  label:'Curso',   emoji:'🎓' },
  { val:'manual', label:'Manual',  emoji:'📄' },
  { val:'fisico', label:'Físico',  emoji:'👕' },
  { val:'insumo', label:'Insumo',  emoji:'🧵' },
];
const _DIGITAL_TIPOS = new Set(['patron','curso','manual']);

let _modal = null;
let _editingId = null;
let _preFill = null;
let _imgFile = null;    // File pendiente de subir
let _archivoFile = null; // Archivo digital pendiente de subir
let _currentTab = 'productos'; // 'productos' | 'ventas'

// ── Estilos ───────────────────────────────────────────────────────
function _injectStyles() {
  if (document.getElementById('mit-styles')) return;
  const s = document.createElement('style');
  s.id = 'mit-styles';
  s.textContent = `
#mit-overlay{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:7000;display:flex;align-items:center;justify-content:center;padding:16px}
#mit-modal{background:#0e0e1a;border:1px solid #2e2e45;border-radius:16px;width:min(640px,97vw);max-height:90vh;overflow-y:auto;display:flex;flex-direction:column;box-shadow:0 24px 80px rgba(0,0,0,.7)}
.mit-head{display:flex;align-items:center;justify-content:space-between;padding:20px 24px 0;flex-shrink:0}
.mit-head h2{font-size:1.3rem;font-weight:700;color:#e2e8f0;margin:0}
.mit-close{background:none;border:none;color:#6b7280;font-size:1.3rem;cursor:pointer;padding:4px 8px;border-radius:8px;line-height:1}
.mit-close:hover{color:#e2e8f0;background:#1e1e30}
/* tabs */
.mit-tabs{display:flex;gap:0;padding:16px 24px 0;border-bottom:1px solid #1e1e30;flex-shrink:0}
.mit-tab{padding:9px 18px;background:none;border:none;border-bottom:2.5px solid transparent;color:#6b7280;font-size:.85rem;font-weight:600;cursor:pointer;font-family:inherit;transition:all .2s;margin-bottom:-1px}
.mit-tab:hover{color:#a78bfa}
.mit-tab.active{color:#a78bfa;border-bottom-color:#8b5cf6}
.mit-actions{display:flex;align-items:center;gap:10px;padding:16px 24px;flex-shrink:0;flex-wrap:wrap}
.mit-share-btn{padding:8px 14px;background:none;border:1.5px solid #2e2e45;border-radius:9px;color:#a78bfa;font-size:.82rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-share-btn:hover{background:#1e1e30;border-color:#8b5cf6}
.mit-view-btn{padding:8px 14px;background:none;border:1.5px solid #2e2e45;border-radius:9px;color:#60a5fa;font-size:.82rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-view-btn:hover{background:#1e1e30;border-color:#60a5fa}
.mit-mkt-btn{padding:8px 14px;background:none;border:1.5px solid #2e2e45;border-radius:9px;color:#34d399;font-size:.82rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-mkt-btn:hover{background:#1e1e30;border-color:#34d399}
.mit-new-btn{margin-left:auto;padding:9px 18px;background:#8b5cf6;border:none;border-radius:9px;color:#fff;font-size:.85rem;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-new-btn:hover{background:#7c3aed;transform:translateY(-1px)}
.mit-list{padding:16px 24px;display:flex;flex-direction:column;gap:10px;min-height:80px}
.mit-empty{text-align:center;padding:40px 20px;color:#4b5563;font-size:.9rem}
.mit-card{background:#12121f;border:1px solid #1e1e30;border-radius:12px;padding:12px 14px;display:flex;align-items:center;gap:10px;transition:border-color .2s}
.mit-card:hover{border-color:#2e2e45}
.mit-card-thumb{width:44px;height:44px;border-radius:8px;background:#1e1e30;display:flex;align-items:center;justify-content:center;font-size:1.4rem;overflow:hidden;flex-shrink:0}
.mit-card-thumb img{width:100%;height:100%;object-fit:cover}
.mit-card-info{flex:1;min-width:0}
.mit-card-name{font-size:.9rem;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mit-card-meta{display:flex;gap:6px;margin-top:3px;flex-wrap:wrap}
.mit-chip{font-size:.7rem;padding:2px 8px;border-radius:5px;font-weight:600;background:#1e1e30;color:#9ca3af}
.mit-chip.tipo{background:rgba(139,92,246,.15);color:#a78bfa}
.mit-card-price{font-size:.95rem;font-weight:700;color:#34d399;flex-shrink:0;white-space:nowrap}
.mit-toggle{position:relative;width:38px;height:21px;cursor:pointer;flex-shrink:0}
.mit-toggle input{opacity:0;width:0;height:0;position:absolute}
.mit-slider{position:absolute;inset:0;background:#374151;border-radius:21px;transition:.3s}
.mit-slider::before{content:'';position:absolute;width:15px;height:15px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.3s}
.mit-toggle input:checked+.mit-slider{background:#8b5cf6}
.mit-toggle input:checked+.mit-slider::before{transform:translateX(17px)}
.mit-card-btns{display:flex;gap:6px;flex-shrink:0}
.mit-edit-btn,.mit-del-btn{background:none;border:1px solid #2e2e45;border-radius:7px;padding:5px 9px;font-size:.8rem;cursor:pointer;transition:all .2s}
.mit-edit-btn{color:#60a5fa}.mit-edit-btn:hover{background:#1e2d40;border-color:#3b82f6}
.mit-del-btn{color:#f87171}.mit-del-btn:hover{background:#2d1a1a;border-color:#ef4444}
/* form */
.mit-form{padding:16px 24px 24px;display:flex;flex-direction:column;gap:14px}
.mit-form-title{font-size:1.1rem;font-weight:700;color:#e2e8f0;padding-bottom:12px;border-bottom:1px solid #1e1e30}
.mit-label{font-size:.72rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;display:block;margin-bottom:5px}
.mit-input,.mit-select,.mit-textarea{width:100%;padding:10px 12px;background:#12121f;border:1.5px solid #2e2e45;border-radius:9px;color:#e2e8f0;font-size:.88rem;outline:none;transition:border-color .2s;font-family:inherit}
.mit-input:focus,.mit-select:focus,.mit-textarea:focus{border-color:#8b5cf6}
.mit-textarea{resize:vertical;min-height:70px;line-height:1.5}
.mit-select option{background:#12121f}
.mit-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mit-hint{font-size:.75rem;color:#4b5563;margin-top:4px}
.mit-form-btns{display:flex;gap:10px;margin-top:4px}
.mit-save-btn{flex:1;padding:12px;background:#8b5cf6;border:none;border-radius:10px;color:#fff;font-size:.9rem;font-weight:700;cursor:pointer;transition:all .2s}
.mit-save-btn:hover{background:#7c3aed;transform:translateY(-1px)}
.mit-save-btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
.mit-cancel-btn{padding:12px 20px;background:none;border:1.5px solid #2e2e45;border-radius:10px;color:#9ca3af;font-size:.9rem;cursor:pointer;transition:all .2s}
.mit-cancel-btn:hover{color:#e2e8f0;border-color:#374151}
.mit-patron-badge{background:rgba(139,92,246,.12);border:1px solid rgba(139,92,246,.3);border-radius:8px;padding:8px 12px;font-size:.78rem;color:#a78bfa;display:flex;align-items:center;gap:8px}
/* image upload */
.mit-img-wrap{border:1.5px dashed #2e2e45;border-radius:10px;overflow:hidden;cursor:pointer;transition:border-color .2s;min-height:90px;display:flex;align-items:center;justify-content:center;position:relative}
.mit-img-wrap:hover{border-color:#8b5cf6}
.mit-img-preview{width:100%;max-height:160px;object-fit:cover;display:block}
.mit-img-placeholder{display:flex;flex-direction:column;align-items:center;gap:6px;padding:20px;color:#4b5563;font-size:.8rem}
/* file upload */
.mit-file-wrap{border:1.5px dashed #2e2e45;border-radius:10px;padding:12px 14px;cursor:pointer;transition:border-color .2s}
.mit-file-wrap:hover{border-color:#8b5cf6}
.mit-file-info{font-size:.8rem;color:#6b7280;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mit-file-name{color:#a78bfa;font-weight:600}
/* ventas tab */
.mit-ventas-wrap{padding:16px 24px 24px}
.mit-ventas-stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px}
.mit-vstat{background:#12121f;border:1px solid #1e1e30;border-radius:10px;padding:14px;text-align:center}
.mit-vstat-num{font-size:1.6rem;font-weight:800;color:#a78bfa}
.mit-vstat-label{font-size:.72rem;color:#6b7280;text-transform:uppercase;letter-spacing:.06em;margin-top:4px}
.mit-ventas-section{font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;margin-bottom:10px}
.mit-venta-row{display:flex;align-items:center;gap:10px;padding:8px 10px;background:#12121f;border-radius:8px;margin-bottom:6px;font-size:.82rem}
.mit-venta-fecha{color:#6b7280;white-space:nowrap;font-size:.75rem}
.mit-venta-prod{flex:1;color:#e2e8f0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mit-venta-monto{color:#34d399;font-weight:700;white-space:nowrap}
.mit-top-prod{background:#12121f;border:1px solid #1e1e30;border-radius:8px;padding:10px 12px;display:flex;align-items:center;gap:10px;margin-bottom:6px}
.mit-top-rank{font-size:1.1rem;width:28px;text-align:center;flex-shrink:0}
.mit-top-info{flex:1;min-width:0}
.mit-top-name{font-size:.85rem;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mit-top-vendidos{font-size:.75rem;color:#6b7280}
.mit-mark-sold-btn{padding:5px 10px;background:none;border:1px solid #2e2e45;border-radius:6px;color:#34d399;font-size:.75rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-mark-sold-btn:hover{background:#0d2b1c;border-color:#34d399}
@media(max-width:480px){.mit-row{grid-template-columns:1fr}.mit-ventas-stats{grid-template-columns:1fr 1fr}}
`;
  document.head.appendChild(s);
}

// ── Helpers ───────────────────────────────────────────────────────
function _esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function _uid() { try { return firebase.auth().currentUser?.uid || null; } catch { return null; } }
function _toast(msg, type) {
  if (PAT.App?.toast) { PAT.App.toast(msg, type); return; }
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);background:#1e1e30;color:#e2e8f0;padding:10px 20px;border-radius:10px;z-index:9999;font-size:.85rem;border:1px solid #2e2e45';
  t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── Modal shell ───────────────────────────────────────────────────
function _createOverlay() {
  const ov = document.createElement('div');
  ov.id = 'mit-overlay';
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  const m = document.createElement('div');
  m.id = 'mit-modal';
  ov.appendChild(m);
  document.body.appendChild(ov);
  return m;
}

function _getModal() {
  _modal = document.getElementById('mit-modal');
  if (!_modal) _modal = _createOverlay();
  return _modal;
}

// ── Main view: lista de productos ─────────────────────────────────
async function _renderList() {
  const m = _getModal();
  const uid = _uid();
  if (!uid) {
    m.innerHTML = `<div class="mit-head"><h2>🛍 Mi Tienda</h2><button class="mit-close" onclick="PAT.MiTiendaUI.close()">✕</button></div>
      <div style="padding:40px;text-align:center;color:#6b7280;font-size:.9rem">Inicia sesión para gestionar tu tienda.</div>`;
    return;
  }

  const origin = location.origin;
  m.innerHTML = `<div class="mit-head"><h2>🛍 Mi Tienda</h2><button class="mit-close" onclick="PAT.MiTiendaUI.close()">✕</button></div>
    <div class="mit-tabs">
      <button class="mit-tab ${_currentTab==='productos'?'active':''}" onclick="PAT.MiTiendaUI._switchTab('productos')">📦 Productos</button>
      <button class="mit-tab ${_currentTab==='ventas'?'active':''}" onclick="PAT.MiTiendaUI._switchTab('ventas')">📊 Mis ventas</button>
    </div>
    <div id="mit-tab-content"></div>`;

  if (_currentTab === 'productos') {
    _renderProductosTab(uid, origin);
  } else {
    _renderVentasTab();
  }
}

async function _renderProductosTab(uid, origin) {
  const content = document.getElementById('mit-tab-content');
  if (!content) return;

  content.innerHTML = `
    <div class="mit-actions">
      <button class="mit-share-btn" onclick="PAT.MiTiendaUI._copyLink()">🔗 Compartir</button>
      <button class="mit-view-btn" onclick="window.open('${_esc(origin)}/tienda.html?v=${_esc(uid)}','_blank')">👁 Ver tienda</button>
      <button class="mit-mkt-btn" onclick="window.open('/marketplace.html','_blank')">🌐 Marketplace</button>
      <button class="mit-new-btn" onclick="PAT.MiTiendaUI._showForm(null)">+ Nuevo</button>
    </div>
    <div class="mit-list" id="mit-list-inner"><div class="mit-empty">Cargando…</div></div>`;

  const productos = await PAT.MiTienda.listar();
  const inner = document.getElementById('mit-list-inner');
  if (!inner) return;

  if (productos.length === 0) {
    inner.innerHTML = `<div class="mit-empty">Aún no tienes productos.<br>Crea el primero con <strong>+ Nuevo</strong>.</div>`;
    return;
  }

  inner.innerHTML = productos.map(p => {
    const emoji = PAT.MiTienda.TIPO_EMOJI[p.tipo] || '📦';
    const tipoLabel = _TIPOS.find(t => t.val === p.tipo)?.label || p.tipo;
    const thumbHTML = p.imagen
      ? `<img src="${_esc(p.imagen)}" alt="" loading="lazy">`
      : emoji;
    return `<div class="mit-card">
      <div class="mit-card-thumb">${thumbHTML}</div>
      <div class="mit-card-info">
        <div class="mit-card-name">${_esc(p.nombre)}</div>
        <div class="mit-card-meta">
          <span class="mit-chip tipo">${tipoLabel}</span>
          ${p.activo ? '<span class="mit-chip" style="background:rgba(52,211,153,.12);color:#34d399">Activo</span>' : '<span class="mit-chip" style="color:#6b7280">Inactivo</span>'}
          ${p.archivoPath ? '<span class="mit-chip" style="background:rgba(96,165,250,.12);color:#60a5fa">📁 Digital</span>' : ''}
        </div>
      </div>
      <div class="mit-card-price">$${parseFloat(p.precio||0).toFixed(2)}</div>
      <label class="mit-toggle" title="${p.activo?'Desactivar':'Activar'}">
        <input type="checkbox" ${p.activo?'checked':''} onchange="PAT.MiTiendaUI._toggle('${_esc(p.id)}',this.checked)">
        <span class="mit-slider"></span>
      </label>
      <div class="mit-card-btns">
        <button class="mit-edit-btn" onclick="PAT.MiTiendaUI._showForm('${_esc(p.id)}')">✏</button>
        <button class="mit-del-btn" onclick="PAT.MiTiendaUI._delete('${_esc(p.id)}','${_esc(p.nombre)}')">🗑</button>
      </div>
    </div>`;
  }).join('');
}

// ── Tab: Ventas dashboard ─────────────────────────────────────────
async function _renderVentasTab() {
  const content = document.getElementById('mit-tab-content');
  if (!content) return;

  content.innerHTML = `<div class="mit-ventas-wrap"><div class="mit-empty">Cargando ventas…</div></div>`;

  const uid = _uid();
  if (!uid) return;

  let ventas = [], productos = [];
  try {
    const db = firebase.firestore();
    const [snapVentas, snapProductos] = await Promise.all([
      db.collection('users').doc(uid).collection('ventas').orderBy('createdAt','desc').limit(20).get(),
      PAT.MiTienda.listar(),
    ]);
    ventas = snapVentas.docs.map(d => ({ id: d.id, ...d.data() }));
    productos = snapProductos;
  } catch (e) {
    console.warn('[MiTienda] ventas:', e.message);
  }

  // Stats del mes actual
  const now = new Date();
  const mes = now.getMonth(), anio = now.getFullYear();
  const ventasMes = ventas.filter(v => {
    const fecha = v.createdAt?.toDate ? v.createdAt.toDate() : new Date(v.createdAt || 0);
    return fecha.getMonth() === mes && fecha.getFullYear() === anio;
  });
  const ingresosMes = ventasMes.reduce((s, v) => s + (parseFloat(v.monto) || 0), 0);

  // Top 3 productos
  const top3 = [...productos].sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0)).slice(0, 3);

  // Build product name map
  const prodMap = {};
  productos.forEach(p => { prodMap[p.id] = p.nombre || p.id; });

  content.innerHTML = `<div class="mit-ventas-wrap">
    <div class="mit-ventas-stats">
      <div class="mit-vstat"><div class="mit-vstat-num">$${ingresosMes.toFixed(2)}</div><div class="mit-vstat-label">Ingresos este mes</div></div>
      <div class="mit-vstat"><div class="mit-vstat-num">${ventasMes.length}</div><div class="mit-vstat-label">Ventas este mes</div></div>
      <div class="mit-vstat"><div class="mit-vstat-num">${ventas.length}</div><div class="mit-vstat-label">Ventas totales</div></div>
    </div>

    ${top3.length ? `<div class="mit-ventas-section" style="margin-top:4px">🏆 Top productos</div>
    ${top3.map((p,i) => `<div class="mit-top-prod">
      <div class="mit-top-rank">${['🥇','🥈','🥉'][i]}</div>
      <div class="mit-top-info">
        <div class="mit-top-name">${_esc(p.nombre)}</div>
        <div class="mit-top-vendidos">${p.vendidos || 0} vendido${(p.vendidos||0) !== 1 ? 's' : ''} · $${parseFloat(p.precio||0).toFixed(2)} c/u</div>
      </div>
      <button class="mit-mark-sold-btn" onclick="PAT.MiTiendaUI._markSold('${_esc(p.id)}','${_esc(p.nombre)}','${parseFloat(p.precio||0).toFixed(2)}')">✓ Marcar venta</button>
    </div>`).join('')}` : ''}

    <div class="mit-ventas-section" style="margin-top:16px">📋 Últimas ventas</div>
    ${ventas.length === 0
      ? `<div class="mit-empty" style="padding:20px 0">Aún no tienes ventas registradas.<br><small>Las ventas por Stripe se registran automáticamente.<br>Las ventas por WhatsApp las puedes registrar manualmente con "✓ Marcar venta".</small></div>`
      : ventas.map(v => {
          const fecha = v.createdAt?.toDate ? v.createdAt.toDate() : new Date(v.createdAt || 0);
          const fechaStr = fecha.toLocaleDateString('es', { day:'2-digit', month:'short' });
          const prodNombre = prodMap[v.productId] || v.productId || 'Producto';
          return `<div class="mit-venta-row">
            <span class="mit-venta-fecha">${_esc(fechaStr)}</span>
            <span class="mit-venta-prod">${_esc(prodNombre)}</span>
            <span class="mit-venta-monto">$${parseFloat(v.monto||0).toFixed(2)}</span>
          </div>`;
        }).join('')
    }
  </div>`;
}

async function _markSold(productId, nombre, precioDefault) {
  const precioInput = prompt(`Monto cobrado por "${nombre}":`, precioDefault);
  if (!precioInput) return;
  const monto = parseFloat(precioInput);
  if (isNaN(monto) || monto <= 0) { _toast('Monto inválido', 'error'); return; }

  const uid = _uid();
  if (!uid) { _toast('No autenticado', 'error'); return; }

  try {
    const db = firebase.firestore();
    await db.collection('users').doc(uid).collection('ventas').add({
      productId,
      tipo: 'manual',
      monto,
      moneda: 'usd',
      buyerEmail: null,
      stripeSessionId: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    await db.collection('users').doc(uid).collection('tienda').doc(productId)
      .update({ vendidos: firebase.firestore.FieldValue.increment(1) });
    _toast('Venta registrada ✓', 'success');
    _renderVentasTab();
  } catch (e) {
    _toast('Error: ' + e.message, 'error');
  }
}

function _switchTab(tab) {
  _currentTab = tab;
  _renderList();
}

// ── Form: crear / editar producto ─────────────────────────────────
async function _showForm(id) {
  const m = _getModal();
  _editingId = id;
  _imgFile = null;
  _archivoFile = null;

  let p = null;
  let userWhatsapp = '';

  if (id) {
    p = await PAT.MiTienda.obtener(id);
  } else if (_preFill) {
    p = _preFill;
    _preFill = null;
  }

  try {
    const uid = _uid();
    if (uid) {
      const doc = await firebase.firestore().collection('users').doc(uid).get();
      userWhatsapp = doc.data()?.whatsapp || '';
    }
  } catch {}

  const tiposOptions = _TIPOS.map(t =>
    `<option value="${t.val}" ${(p?.tipo||'patron')===t.val?'selected':''}>${t.emoji} ${t.label}</option>`
  ).join('');

  const isPatron = p?.tipo === 'patron' || (!id && !p);
  const patronBadge = (p?.patronData || isPatron)
    ? `<div class="mit-patron-badge">📐 Este producto incluirá los datos del patrón generado en la app</div>` : '';

  const imgSrc = p?.imagen || '';
  const imgPreviewHTML = imgSrc
    ? `<img class="mit-img-preview" id="mit-img-preview-el" src="${_esc(imgSrc)}" alt="">`
    : `<div class="mit-img-placeholder" id="mit-img-preview-el"><span style="font-size:1.5rem">📷</span><span>Subir imagen del producto</span><span style="font-size:.7rem">(JPG, PNG · máx 5 MB)</span></div>`;

  const isDigital = _DIGITAL_TIPOS.has(p?.tipo || 'patron');
  const archivoInfo = p?.archivoNombre
    ? `<div class="mit-file-name">${_esc(p.archivoNombre)}</div><span style="color:#6b7280;font-size:.72rem">archivo actual</span>`
    : `<span>Sin archivo adjunto</span>`;

  m.innerHTML = `<div class="mit-head">
    <h2>${id ? '✏ Editar producto' : '+ Nuevo producto'}</h2>
    <button class="mit-close" onclick="PAT.MiTiendaUI.close()">✕</button>
  </div>
  <div class="mit-form" id="mit-form">
    <div class="mit-form-title">${id ? 'Editar' : 'Crear'} producto</div>
    ${patronBadge}
    <div>
      <label class="mit-label">Imagen del producto</label>
      <input type="file" id="mit-f-imagen" accept="image/*" style="display:none" onchange="PAT.MiTiendaUI._onImageChange(this)">
      <div class="mit-img-wrap" onclick="document.getElementById('mit-f-imagen').click()">${imgPreviewHTML}</div>
    </div>
    <div>
      <label class="mit-label">Nombre del producto *</label>
      <input class="mit-input" id="mit-f-nombre" type="text" placeholder="Ej: Blusa escote V · Patrón personalizado" value="${_esc(p?.nombre||'')}">
    </div>
    <div>
      <label class="mit-label">Descripción</label>
      <textarea class="mit-textarea" id="mit-f-desc" placeholder="Qué incluye, para quién es, detalles…">${_esc(p?.descripcion||'')}</textarea>
    </div>
    <div class="mit-row">
      <div>
        <label class="mit-label">Tipo</label>
        <select class="mit-select" id="mit-f-tipo" onchange="PAT.MiTiendaUI._onTipoChange(this.value)">${tiposOptions}</select>
      </div>
      <div>
        <label class="mit-label">Precio (USD) *</label>
        <input class="mit-input" id="mit-f-precio" type="number" min="0" step="0.5" placeholder="5.00" value="${p?.precio||''}">
      </div>
    </div>
    <div>
      <label class="mit-label">Tu WhatsApp (para recibir pedidos)</label>
      <input class="mit-input" id="mit-f-wa" type="text" placeholder="58412XXXXXXX" value="${_esc(p?.whatsapp||userWhatsapp)}">
      <div class="mit-hint">Número completo con código de país, sin + ni espacios.</div>
    </div>
    <div id="mit-archivo-wrap" style="display:${isDigital?'block':'none'}">
      <label class="mit-label">Archivo digital (PDF, ZIP, MP4)</label>
      <input type="file" id="mit-f-archivo" accept=".pdf,.zip,.mp4,.docx" style="display:none" onchange="PAT.MiTiendaUI._onArchivoChange(this)">
      <div class="mit-file-wrap" onclick="document.getElementById('mit-f-archivo').click()">
        <div class="mit-file-info" id="mit-file-info-display">${archivoInfo}</div>
        <div class="mit-hint" style="margin-top:6px">Se entrega automáticamente al comprador después del pago con Stripe</div>
      </div>
    </div>
    <div>
      <label class="mit-label">¿Activo?</label>
      <label class="mit-toggle" style="display:inline-flex;margin-top:4px">
        <input type="checkbox" id="mit-f-activo" ${(p?.activo!==false)?'checked':''}>
        <span class="mit-slider"></span>
      </label>
      <span style="font-size:.78rem;color:#6b7280;margin-left:10px">Visible en tu tienda pública</span>
    </div>
    <div class="mit-form-btns">
      <button class="mit-cancel-btn" onclick="PAT.MiTiendaUI._backToList()">← Volver</button>
      <button class="mit-save-btn" id="mit-save-btn" onclick="PAT.MiTiendaUI._save()">💾 Guardar</button>
    </div>
  </div>`;
}

function _onTipoChange(tipo) {
  const wrap = document.getElementById('mit-archivo-wrap');
  if (wrap) wrap.style.display = _DIGITAL_TIPOS.has(tipo) ? 'block' : 'none';
}

function _onImageChange(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { _toast('La imagen debe ser menor a 5 MB', 'error'); return; }
  _imgFile = file;

  const reader = new FileReader();
  reader.onload = e => {
    const wrap = document.querySelector('.mit-img-wrap');
    if (wrap) wrap.innerHTML = `<img class="mit-img-preview" id="mit-img-preview-el" src="${e.target.result}" alt="">`;
  };
  reader.readAsDataURL(file);
}

function _onArchivoChange(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 100 * 1024 * 1024) { _toast('El archivo debe ser menor a 100 MB', 'error'); return; }
  _archivoFile = file;

  const display = document.getElementById('mit-file-info-display');
  if (display) {
    display.innerHTML = `<div class="mit-file-name">${_esc(file.name)}</div><span style="color:#6b7280;font-size:.72rem">${(file.size/1024/1024).toFixed(1)} MB · listo para subir</span>`;
  }
}

async function _uploadImage(uid, productId) {
  if (!_imgFile) return null;
  try {
    const storage = firebase.storage();
    const path = `tiendas/${uid}/productos/${productId}/imagen.jpg`;
    const ref = storage.ref(path);
    await ref.put(_imgFile, { contentType: _imgFile.type || 'image/jpeg' });
    return await ref.getDownloadURL();
  } catch (e) {
    console.warn('[MiTienda] uploadImage:', e.message);
    return null;
  }
}

async function _uploadArchivo(uid, productId) {
  if (!_archivoFile) return null;
  try {
    const storage = firebase.storage();
    const ext = _archivoFile.name.split('.').pop() || 'bin';
    const path = `tiendas/${uid}/archivos/${productId}/archivo.${ext}`;
    const ref = storage.ref(path);
    await ref.put(_archivoFile, {
      contentType: _archivoFile.type || 'application/octet-stream',
      customMetadata: { contentDisposition: 'attachment; filename="' + _archivoFile.name + '"' },
    });
    return { path, nombre: _archivoFile.name };
  } catch (e) {
    console.warn('[MiTienda] uploadArchivo:', e.message);
    return null;
  }
}

async function _save() {
  const nombre   = document.getElementById('mit-f-nombre')?.value.trim();
  const descripcion = document.getElementById('mit-f-desc')?.value.trim() || '';
  const tipo     = document.getElementById('mit-f-tipo')?.value || 'patron';
  const precio   = parseFloat(document.getElementById('mit-f-precio')?.value) || 0;
  const whatsapp = document.getElementById('mit-f-wa')?.value.trim() || '';
  const activo   = document.getElementById('mit-f-activo')?.checked !== false;

  if (!nombre) { _toast('El nombre es obligatorio', 'error'); return; }
  if (precio <= 0) { _toast('Indica un precio mayor a 0', 'error'); return; }

  const btn = document.getElementById('mit-save-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }

  try {
    let patronData = null;
    if (_editingId) {
      const existing = await PAT.MiTienda.obtener(_editingId);
      patronData = existing?.patronData || null;
    } else if (tipo === 'patron') {
      const state = PAT.App?.getState?.() || {};
      if (state.garment) {
        patronData = { garment: state.garment, measures: state.measures || {}, params: state.params || {} };
      }
    }

    // Primero guardar para obtener ID
    const productId = await PAT.MiTienda.guardar({
      id: _editingId || undefined,
      nombre, descripcion, tipo, precio, whatsapp, activo, patronData,
    });

    const uid = _uid();
    const updates = {};

    // Subir imagen si hay
    if (_imgFile && uid) {
      if (btn) btn.textContent = 'Subiendo imagen…';
      const imgUrl = await _uploadImage(uid, productId);
      if (imgUrl) updates.imagen = imgUrl;
    }

    // Subir archivo digital si hay
    if (_archivoFile && uid && _DIGITAL_TIPOS.has(tipo)) {
      if (btn) btn.textContent = 'Subiendo archivo…';
      const archivoResult = await _uploadArchivo(uid, productId);
      if (archivoResult) {
        updates.archivoPath = archivoResult.path;
        updates.archivoNombre = archivoResult.nombre;
      }
    }

    // Aplicar updates de Storage si hay
    if (Object.keys(updates).length > 0) {
      await PAT.MiTienda.guardar({ id: productId, ...updates });
    }

    _toast(_editingId ? 'Producto actualizado ✓' : 'Producto creado ✓', 'success');
    _editingId = null;
    _imgFile = null;
    _archivoFile = null;
    _backToList();
  } catch (e) {
    _toast('Error: ' + e.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar'; }
  }
}

async function _toggle(id, activo) {
  try {
    await PAT.MiTienda.toggleActivo(id, activo);
    _toast(activo ? 'Producto activado' : 'Producto desactivado', 'info');
    await _renderList();
  } catch (e) {
    _toast('Error: ' + e.message, 'error');
  }
}

async function _delete(id, nombre) {
  if (!confirm(`¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`)) return;
  try {
    await PAT.MiTienda.eliminar(id);
    _toast('Producto eliminado', 'success');
    _backToList();
  } catch (e) {
    _toast('Error: ' + e.message, 'error');
  }
}

function _backToList() { _renderList(); }

function _copyLink() {
  const uid = _uid();
  if (!uid) { _toast('No autenticado', 'error'); return; }
  const url = `${location.origin}/tienda.html?v=${uid}`;
  navigator.clipboard?.writeText(url).then(() => {
    _toast('🔗 Link copiado al portapapeles', 'success');
  }).catch(() => {
    prompt('Copia este link de tu tienda:', url);
  });
}

// ── API pública ───────────────────────────────────────────────────
function open() {
  _injectStyles();
  const ov = document.getElementById('mit-overlay');
  if (ov) ov.style.display = 'flex';
  else _createOverlay();
  _renderList();
}

function close() {
  const ov = document.getElementById('mit-overlay');
  if (ov) ov.style.display = 'none';
}

function publicarPatronActual() {
  const state = PAT.App?.getState?.();
  if (!state?.garment) { _toast('Genera un patrón primero', 'info'); return; }
  _preFill = {
    nombre: (state.garment || '') + ' · patrón',
    descripcion: '',
    tipo: 'patron',
    precio: '',
    patronData: { garment: state.garment, measures: state.measures || {}, params: state.params || {} },
    activo: false,
  };
  _currentTab = 'productos';
  open();
  setTimeout(() => _showForm(null), 50);
}

PAT.MiTiendaUI = {
  open, close, publicarPatronActual,
  _showForm, _save, _toggle, _delete, _backToList, _copyLink,
  _onImageChange, _onArchivoChange, _onTipoChange, _switchTab, _markSold,
};

})();
