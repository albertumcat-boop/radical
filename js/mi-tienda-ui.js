/**
 * mi-tienda-ui.js — Modal gestión de tienda personal del usuario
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

let _modal = null;
let _editingId = null;
let _preFill = null;

// ── Estilos ───────────────────────────────────────────────────────
function _injectStyles() {
  if (document.getElementById('mit-styles')) return;
  const s = document.createElement('style');
  s.id = 'mit-styles';
  s.textContent = `
#mit-overlay{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:7000;display:flex;align-items:center;justify-content:center;padding:16px}
#mit-modal{background:#0e0e1a;border:1px solid #2e2e45;border-radius:16px;width:min(600px,97vw);max-height:90vh;overflow-y:auto;display:flex;flex-direction:column;box-shadow:0 24px 80px rgba(0,0,0,.7)}
.mit-head{display:flex;align-items:center;justify-content:space-between;padding:20px 24px 0;flex-shrink:0}
.mit-head h2{font-size:1.3rem;font-weight:700;color:#e2e8f0;margin:0}
.mit-close{background:none;border:none;color:#6b7280;font-size:1.3rem;cursor:pointer;padding:4px 8px;border-radius:8px;line-height:1}
.mit-close:hover{color:#e2e8f0;background:#1e1e30}
.mit-actions{display:flex;align-items:center;gap:10px;padding:16px 24px;border-bottom:1px solid #1e1e30;flex-shrink:0;flex-wrap:wrap}
.mit-share-btn{padding:8px 14px;background:none;border:1.5px solid #2e2e45;border-radius:9px;color:#a78bfa;font-size:.82rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-share-btn:hover{background:#1e1e30;border-color:#8b5cf6}
.mit-view-btn{padding:8px 14px;background:none;border:1.5px solid #2e2e45;border-radius:9px;color:#60a5fa;font-size:.82rem;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-view-btn:hover{background:#1e1e30;border-color:#60a5fa}
.mit-new-btn{margin-left:auto;padding:9px 18px;background:#8b5cf6;border:none;border-radius:9px;color:#fff;font-size:.85rem;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap}
.mit-new-btn:hover{background:#7c3aed;transform:translateY(-1px)}
.mit-list{padding:16px 24px;display:flex;flex-direction:column;gap:10px;min-height:80px}
.mit-empty{text-align:center;padding:40px 20px;color:#4b5563;font-size:.9rem}
.mit-card{background:#12121f;border:1px solid #1e1e30;border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:12px;transition:border-color .2s}
.mit-card:hover{border-color:#2e2e45}
.mit-card-emoji{font-size:1.6rem;flex-shrink:0;width:38px;text-align:center}
.mit-card-info{flex:1;min-width:0}
.mit-card-name{font-size:.92rem;font-weight:600;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mit-card-meta{display:flex;gap:8px;margin-top:3px;flex-wrap:wrap}
.mit-chip{font-size:.7rem;padding:2px 8px;border-radius:5px;font-weight:600;background:#1e1e30;color:#9ca3af}
.mit-chip.tipo{background:rgba(139,92,246,.15);color:#a78bfa}
.mit-card-price{font-size:.95rem;font-weight:700;color:#34d399;flex-shrink:0}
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
    <div class="mit-actions">
      <button class="mit-share-btn" onclick="PAT.MiTiendaUI._copyLink()">🔗 Compartir mi tienda</button>
      <button class="mit-view-btn" onclick="window.open('${_esc(origin)}/tienda.html?v=${_esc(uid)}','_blank')">👁 Ver tienda</button>
      <button class="mit-new-btn" onclick="PAT.MiTiendaUI._showForm(null)">+ Nuevo producto</button>
    </div>
    <div class="mit-list" id="mit-list-inner"><div class="mit-empty">Cargando…</div></div>`;

  const productos = await PAT.MiTienda.listar();
  const inner = document.getElementById('mit-list-inner');
  if (!inner) return;

  if (productos.length === 0) {
    inner.innerHTML = `<div class="mit-empty">Aún no tienes productos.<br>Crea el primero con el botón <strong>+ Nuevo producto</strong>.</div>`;
    return;
  }

  inner.innerHTML = productos.map(p => {
    const emoji = PAT.MiTienda.TIPO_EMOJI[p.tipo] || '📦';
    const tipoLabel = _TIPOS.find(t => t.val === p.tipo)?.label || p.tipo;
    return `<div class="mit-card">
      <div class="mit-card-emoji">${emoji}</div>
      <div class="mit-card-info">
        <div class="mit-card-name">${_esc(p.nombre)}</div>
        <div class="mit-card-meta">
          <span class="mit-chip tipo">${tipoLabel}</span>
          ${p.activo ? '<span class="mit-chip" style="background:rgba(52,211,153,.12);color:#34d399">Activo</span>' : '<span class="mit-chip" style="color:#6b7280">Inactivo</span>'}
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

// ── Form: crear / editar producto ─────────────────────────────────
async function _showForm(id) {
  const m = _getModal();
  _editingId = id;

  let p = null;
  let userWhatsapp = '';

  if (id) {
    p = await PAT.MiTienda.obtener(id);
  } else if (_preFill) {
    p = _preFill;
    _preFill = null;
  }

  // Cargar whatsapp guardado del usuario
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

  m.innerHTML = `<div class="mit-head">
    <h2>${id ? '✏ Editar producto' : '+ Nuevo producto'}</h2>
    <button class="mit-close" onclick="PAT.MiTiendaUI.close()">✕</button>
  </div>
  <div class="mit-form" id="mit-form">
    <div class="mit-form-title">${id ? 'Editar' : 'Crear'} producto en tu tienda</div>
    ${patronBadge}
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
        <select class="mit-select" id="mit-f-tipo">${tiposOptions}</select>
      </div>
      <div>
        <label class="mit-label">Precio (USD) *</label>
        <input class="mit-input" id="mit-f-precio" type="number" min="0" step="0.5" placeholder="5.00" value="${p?.precio||''}">
      </div>
    </div>
    <div>
      <label class="mit-label">Tu WhatsApp (para recibir pedidos)</label>
      <input class="mit-input" id="mit-f-wa" type="text" placeholder="58412XXXXXXX" value="${_esc(p?.whatsapp||userWhatsapp)}">
      <div class="mit-hint">Número completo con código de país, sin + ni espacios. Ej: 584121234567</div>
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
    // Si es edición, buscar patronData existente; si es nuevo tipo patron, tomar del estado actual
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

    await PAT.MiTienda.guardar({
      id: _editingId || undefined,
      nombre, descripcion, tipo, precio, whatsapp, activo, patronData,
    });

    _toast(_editingId ? 'Producto actualizado ✓' : 'Producto creado ✓', 'success');
    _editingId = null;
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
    // Re-render card estado sin recargar todo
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
  open();
  // Ir directamente al form nuevo
  setTimeout(() => _showForm(null), 50);
}

PAT.MiTiendaUI = {
  open, close, publicarPatronActual,
  _showForm, _save, _toggle, _delete, _backToList, _copyLink,
};

})();
