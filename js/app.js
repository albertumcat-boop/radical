'use strict';
window.PAT = window.PAT || {};

PAT.App = (function () {

  let state = {
    garment:    'franela',
    shirtGender:'dama',
    measures:   { ...PAT.DEFAULT_MEASURES },
    params:     { seam: PAT.DEFAULTS.seam, ease: PAT.DEFAULTS.ease, paper: PAT.DEFAULTS.paper },
    zoom: 1, panX: 0, panY: 0,
    view: 'pattern',
    dragging: false, mx: 0, my: 0,
    mannequinReady: false,
  };

  let _timer = null;
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);

  function debounce(fn, ms = 140) {
    clearTimeout(_timer);
    _timer = setTimeout(fn, ms);
  }

  // Abrir/cerrar modales con clase .open
  function openModal(id)  { const m=$(id); if(m) m.classList.add('open'); }
  function closeModal(id) { const m=$(id); if(m) m.classList.remove('open'); }
  function closeAllModals(){ $$('.modal').forEach(m => m.classList.remove('open')); }

  // ─── INIT ──────────────────────────────────────────────────────
  function init() {
    if (PAT.AuthTier)     PAT.AuthTier.init();
    if (PAT.Affiliate)    PAT.Affiliate.init();
    if (PAT.AtelierPanel) PAT.AtelierPanel.init();

    PAT.PatternEngine.init($('pattern-svg'));

    _injectCustomGarmentButtons();
    setupGarmentButtons();
    setupInputs();
    setupViewSwitcher();
    setupZoom();
    setupPan();
    setupModals();
    setupAffiliateUI();
    setupMonetizationEvents();
    if (PAT.AuthTier) applyTierUI();

    showHideRows();
    generate();
    setTimeout(fitScreen, 350);
    _maybeShowWizard();
    console.log('[PatrónAI] ✓ App lista');
  }

  function _maybeShowWizard() {
    try {
      if (localStorage.getItem('patronai_wizard_seen')) return;
      const m = state.measures;
      const def = PAT.DEFAULT_MEASURES || {};
      const isDefault = Object.keys(def).every(k => !m[k] || m[k] === def[k]);
      if (!isDefault) return;
      setTimeout(() => {
        if (PAT.Wizard) {
          PAT.Wizard.open();
          localStorage.setItem('patronai_wizard_seen', '1');
        }
      }, 800);
    } catch (_) {}
  }

  // ─── BOTONES DE PRENDA ─────────────────────────────────────────
  function setupGarmentButtons() {
    $$('.garment-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const g = this.dataset.garment;
        if (PAT.AuthTier && !PAT.AuthTier.canUseGarment(g)) {
          if (PAT.PaymentUI) PAT.PaymentUI.showUpgradeModal();
          return;
        }
        $$('.garment-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        state.garment = g;
        _syncGarmentDropdown(this);
        $('garment-grid')?.classList.remove('open');
        $('garment-dd-btn')?.classList.remove('open');
        showHideRows();
        generate(80);
      });
    });

    // Desplegable: el botón resumen abre/cierra la lista de prendas.
    const ddBtn = $('garment-dd-btn');
    if (ddBtn) {
      ddBtn.addEventListener('click', () => {
        $('garment-grid')?.classList.toggle('open');
        ddBtn.classList.toggle('open');
      });
      // Sincroniza el resumen con la prenda activa al cargar (por defecto o desde un patrón cargado).
      const activo = document.querySelector('.garment-btn.active') || document.querySelector('.garment-btn');
      if (activo) _syncGarmentDropdown(activo);
    }
  }

  // ─── PRENDAS PERSONALIZADAS (Mis Sistemas / "💾 Guardar" del editor) ──
  function _injectCustomGarmentButtons() {
    const grid = $('garment-grid');
    if (!grid || !PAT.CustomGarments) return;
    const piezas = PAT.CustomGarments.list();
    // Quitar botones custom previos para no duplicar al recargar datos
    grid.querySelectorAll('.garment-btn[data-custom="1"]').forEach(b => b.remove());
    piezas.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'garment-btn';
      btn.dataset.garment = p.id;
      btn.dataset.custom = '1';
      btn.innerHTML = `<span class="g-icon">🧵</span><span class="g-label">${p.label}</span>`;
      btn.addEventListener('click', function () {
        $$('.garment-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        state.garment = p.id;
        _syncGarmentDropdown(this);
        $('garment-grid')?.classList.remove('open');
        $('garment-dd-btn')?.classList.remove('open');
        showHideRows();
        generate(80);
      });
      grid.appendChild(btn);
    });
  }

  // Re-inyectar cuando termine de cargar la cuenta (Mis Sistemas / patrones guardados
  // se sincronizan async desde Firestore tras el login).
  document.addEventListener('pat:authChanged', () => {
    setTimeout(_injectCustomGarmentButtons, 900);
  });

  function _syncGarmentDropdown(btn) {
    const icon = btn.querySelector('.g-icon')?.textContent || '';
    const label = btn.querySelector('.g-label')?.textContent || '';
    const ddIcon = $('garment-dd-icon'), ddLabel = $('garment-dd-label');
    if (ddIcon) ddIcon.textContent = icon;
    if (ddLabel) ddLabel.textContent = label;
    const cfgIcon = document.getElementById('cfg-garment-icon');
    const cfgName = document.getElementById('cfg-garment-name');
    if (cfgIcon) cfgIcon.textContent = icon;
    if (cfgName) cfgName.textContent = label;
  }

  // ─── INPUTS ────────────────────────────────────────────────────
  function setupInputs() {
    $$('input[data-measure]').forEach(inp => {
      inp.addEventListener('input', function () {
        const v = parseFloat(this.value);
        if (!isNaN(v) && v > 0) { state.measures[this.dataset.measure] = v; generate(); }
        // Sync cfg toggle subtitle with bust value
        if (this.dataset.measure === 'bust') {
          const sub = document.getElementById('cfg-client-sub');
          const clientSpan = document.getElementById('clients-active-name');
          const clientName = clientSpan?.textContent;
          if (sub) {
            const hasClient = clientName && clientName !== 'Sin cliente seleccionado';
            sub.textContent = hasClient ? clientName + ' · ' + (v > 0 ? v + 'cm busto' : 'sin medidas')
              : (v > 0 ? 'Busto ' + v + 'cm · toca para más' : 'Sin medidas · toca para configurar');
          }
        }
      });
    });

    $$('input[data-param], select[data-param]').forEach(el => {
      el.addEventListener('input', function () {
        const k = this.dataset.param;
        const v = this.tagName === 'SELECT' ? this.value : parseFloat(this.value);
        if ((k === 'seam' || k === 'ease') && (isNaN(v) || v <= 0)) return;
        if (k === 'seam' && PAT.AuthTier && !PAT.AuthTier.hasCustomSeam()) {
          toast('🔒 Ajuste de margen disponible en Plan Pro', 'warning');
          this.value = state.params.seam;
          return;
        }
        state.params[k] = v;
        generate();
      });
    });

    $$('input[name="shirt-gender"]').forEach(r => {
      r.addEventListener('change', function () { state.shirtGender = this.value; generate(80); });
    });
  }

  // ─── VISTA ─────────────────────────────────────────────────────
  function setupViewSwitcher() {
    $$('.view-btn').forEach(btn => {
      btn.addEventListener('click', function () { switchView(this.dataset.view); });
    });
  }

  function switchView(v) {
    state.view = v;
    $$('.view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === v));

    // IDs nuevos: view-pattern y view-3d
    const p = $('view-pattern'), t = $('view-3d');
    if (v === 'pattern') {
      if (p) { p.classList.add('on'); }
      if (t) { t.classList.remove('on'); }
    } else {
      if (p) { p.classList.remove('on'); }
      if (t) { t.classList.add('on'); }
      if (!state.mannequinReady && PAT.Mannequin3D) {
        PAT.Mannequin3D.init($('three-canvas'));
        state.mannequinReady = true;
      }
      if (PAT.Mannequin3D && state.mannequinReady) {
        PAT.Mannequin3D.updateGarment(state.garment, state.measures, state.params);
      }
    }
  }

  // ─── ZOOM ──────────────────────────────────────────────────────
  function setupZoom() {
    $('zoom-in') ?.addEventListener('click', () => setZoom(state.zoom * 1.25));
    $('zoom-out')?.addEventListener('click', () => setZoom(state.zoom * 0.8));
    $('zoom-fit')?.addEventListener('click', fitScreen);
    $('svg-wrapper')?.addEventListener('wheel', e => {
      e.preventDefault();
      setZoom(state.zoom * (e.deltaY < 0 ? 1.12 : 0.9));
    }, { passive: false });
  }

  function setZoom(z) {
    state.zoom = Math.max(.04, Math.min(6, z));
    applyTransform();
    const el = $('zoom-label');
    if (el) el.textContent = Math.round(state.zoom * 100) + '%';
  }

  function applyTransform() {
    // ID nuevo: svg-pan (antes era svg-pan-container)
    const el = $('svg-pan');
    if (el) el.style.transform =
      `translate(${Math.round(state.panX)}px,${Math.round(state.panY)}px) scale(${state.zoom})`;
  }

  function fitScreen() {
    const wrap = $('svg-wrapper'), svg = $('pattern-svg');
    if (!wrap || !svg) return;
    const vb = svg.getAttribute('viewBox');
    if (!vb) return;
    const [, , w, h] = vb.split(' ').map(Number);
    const r = wrap.getBoundingClientRect();
    const PX = 3.78;
    const z = Math.min((r.width - 80) / (w * PX), (r.height - 80) / (h * PX), 2);
    state.zoom = Math.max(.04, z);
    state.panX = (r.width - w * PX * state.zoom) / 2;
    state.panY = 40;
    applyTransform();
    const el = $('zoom-label');
    if (el) el.textContent = Math.round(state.zoom * 100) + '%';
  }

  // ─── PAN ───────────────────────────────────────────────────────
  function setupPan() {
    const wrap = $('svg-wrapper');
    if (!wrap) return;

    wrap.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      state.dragging = true; state.mx = e.clientX; state.my = e.clientY;
    });
    window.addEventListener('mousemove', e => {
      if (!state.dragging) return;
      state.panX += e.clientX - state.mx; state.panY += e.clientY - state.my;
      state.mx = e.clientX; state.my = e.clientY;
      applyTransform();
    });
    window.addEventListener('mouseup', () => { state.dragging = false; });

    let tx = 0, ty = 0, td = 0;
    wrap.addEventListener('touchstart', e => {
      if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; state.dragging = true; }
      else if (e.touches.length === 2) td = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }, { passive: true });
    wrap.addEventListener('touchmove', e => {
      if (e.touches.length === 1 && state.dragging) {
        state.panX += e.touches[0].clientX - tx; state.panY += e.touches[0].clientY - ty;
        tx = e.touches[0].clientX; ty = e.touches[0].clientY; applyTransform();
      } else if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        setZoom(state.zoom * (d / td)); td = d;
      }
    }, { passive: true });
    wrap.addEventListener('touchend', () => { state.dragging = false; });
  }

  // ─── MODALES ───────────────────────────────────────────────────
  function setupModals() {

    // Sidebar toggle
    $('sidebar-toggle')?.addEventListener('click', () => {
      const sb = $('sidebar');
      sb?.classList.toggle('collapsed');
      const btn = $('sidebar-toggle');
      if (btn) btn.textContent = sb?.classList.contains('collapsed') ? '›' : '‹';
    });

    // Trazado — muestra tabla de medidas primero, luego abre el trazador
    $('btn-drafter')?.addEventListener('click', function() {
      const modal = document.getElementById('dv6-modal');
      if (modal && modal.classList.contains('open')) return; // ya abierto
      function _openDrafter() {
        if (PAT.Wizard) PAT.Wizard.open();
        else if (PAT.DrafterUI) PAT.DrafterUI.open();
      }
      if (PAT.MeasureTable) PAT.MeasureTable.open(_openDrafter);
      else _openDrafter();
    });

    // Biblioteca de Bloques Base
    $('btn-bloques')?.addEventListener('click', function() {
      if (PAT.BloquesUI) PAT.BloquesUI.open();
      else console.error('[PatrónAI] BloquesUI no cargado');
    });

    // Mis Sistemas de Patronaje
    $('btn-mis-sistemas')?.addEventListener('click', function() {
      if (PAT.MisSistemasUI) PAT.MisSistemasUI.open();
    });

    // Biblioteca de Materiales
    $('btn-materiales')?.addEventListener('click', function() {
      if (PAT.MaterialesUI) PAT.MaterialesUI.open();
    });

    // Pizarra de Inspiración
    $('btn-pizarra')?.addEventListener('click', function() {
      if (PAT.PizarraUI) PAT.PizarraUI.open();
    });

    // PDF
    $('btn-export-pdf')?.addEventListener('click', doPDFExport);
    // Logo clickeable cuando sidebar está colapsado
document.getElementById('logo-mark')?.addEventListener('click', function() {
  const sb = document.getElementById('sidebar');
  if (sb && sb.classList.contains('collapsed')) {
    sb.classList.remove('collapsed');
    const btn = document.getElementById('sidebar-toggle');
    if (btn) btn.textContent = '‹';
  }
});

    // ── Guardar ────────────────────────────────────────────────
    $('btn-save')?.addEventListener('click', () => {
      const inp = $('save-name');
      if (inp) inp.value = `${state.garment} busto ${state.measures.bust}cm`;
      openModal('modal-save');
    });
    $('confirm-save')?.addEventListener('click', async () => {
      const name = $('save-name')?.value.trim() || 'Patrón sin nombre';
      try {
        await PAT.Firebase.savePattern(name, {
          garment: state.garment, measures: state.measures, params: state.params,
        });
        closeModal('modal-save');
        toast(`✅ "${name}" guardado`, 'success');
      } catch (e) { toast('Error al guardar', 'error'); }
    });
    // IDs nuevos: cancel-save y cancel-save2
    ['cancel-save', 'cancel-save2'].forEach(id => {
      $(id)?.addEventListener('click', () => closeModal('modal-save'));
    });

    // ── Cargar ────────────────────────────────────────────────
    $('btn-load')?.addEventListener('click', async () => {
      const list = $('saved-list');
      if (list) list.innerHTML = '<p style="color:#5a5678;padding:16px;text-align:center">Cargando…</p>';
      openModal('modal-load');
      try {
        // Patrones del asistente (wizard)
        const wizardPats = await PAT.Firebase.loadPatterns().catch(() => []);
        // Patrones del editor a mano: cache de SavedPatterns ó localStorage directo
        let editorPats = PAT.SavedPatterns
          ? Object.values(PAT.SavedPatterns.obtenerTodos())
          : [];
        // Fallback: si la cache está vacía, leer localStorage directamente
        // (puede pasar si onSnapshot aún no disparó al momento del click)
        if (!editorPats.length) {
          try {
            const ls = JSON.parse(localStorage.getItem('pat_v6') || '{}');
            editorPats = Object.values(ls);
          } catch (_) {}
        }
        renderPatterns(wizardPats, editorPats);
      } catch (e) { if (list) list.innerHTML = '<p style="color:#f87171;padding:16px">Error al cargar</p>'; }
    });
    $('cancel-load')?.addEventListener('click', () => closeModal('modal-load'));

    // Cerrar con click en overlay (.m-ov en el nuevo HTML)
    $$('.m-ov').forEach(o => {
      o.addEventListener('click', closeAllModals);
    });

    // Controles 3D
    $('btn-3d-reset')    ?.addEventListener('click', () => PAT.Mannequin3D?.resetCamera());
    $('btn-3d-wireframe')?.addEventListener('click', () => PAT.Mannequin3D?.toggleWireframe());
  }

  // ─── AFILIADO ──────────────────────────────────────────────────
  function setupAffiliateUI() {
    // IDs nuevos: aff-apply, aff-input, aff-msg
    $('aff-apply')?.addEventListener('click', () => {
      const inp = $('aff-input');
      const msg = $('aff-msg');
      if (!inp || !PAT.Affiliate) return;
      PAT.Affiliate.applyCode(inp.value.trim().toUpperCase()).then(r => {
        if (msg) {
          msg.textContent = r.message;
          msg.style.color = r.valid ? 'var(--grn)' : 'var(--red)';
        }
        if (r.valid) toast(`🏷️ ${r.discount}% OFF activo`, 'success');
      });
    });

    // Restaurar código guardado
    const savedCode = PAT.Affiliate?.getActiveCode?.();
    if (savedCode) {
      const inp = $('aff-input');
      const msg = $('aff-msg');
      const aff = PAT.Affiliate?.getActiveAffiliate?.();
      if (inp) inp.value = savedCode;
      if (msg && aff) {
        msg.textContent = `✅ ${aff.discount}% OFF — ${aff.atelierName}`;
        msg.style.color = 'var(--grn)';
      }
    }
  }

  // ─── MONETIZACIÓN ──────────────────────────────────────────────
  function setupMonetizationEvents() {
    $('btn-atelier-panel')?.addEventListener('click', () => PAT.AtelierPanel?.openPanel());
    $('btn-mi-atelier')?.addEventListener('click', () => PAT.AtelierUI?.open());

    document.addEventListener('pat:tierChanged', () => { applyTierUI(); generate(); });

    document.addEventListener('pat:loadClientMeasures', e => {
      const { measures, clientName } = e.detail || {};
      if (!measures) return;
      state.measures = { ...state.measures, ...measures };
      $$('input[data-measure]').forEach(inp => {
        if (state.measures[inp.dataset.measure] !== undefined)
          inp.value = state.measures[inp.dataset.measure];
      });
      generate();
      toast(`↩ Medidas de "${clientName}" cargadas`, 'success');
    });
  }

  // ─── PDF ───────────────────────────────────────────────────────
  function doPDFExport() {
    const canExport = PAT.AuthTier ? PAT.AuthTier.canExportPDF(state.garment) : true;
    if (!canExport) {
      PAT.PaymentUI?.showPatternPaywall(state.garment, doActualExport);
      return;
    }
    doActualExport();
  }

  function doActualExport() {
    const data = PAT.PatternEngine.getCurrentData();
    if (!data) { toast('Genera un patrón primero', 'error'); return; }
    const wm = PAT.AuthTier?.needsWatermark?.() ? ' (DEMO)' : '';
    toast(`⏳ Generando PDF${wm}…`);
    setTimeout(() => {
      PAT.PDFExport.exportTiledPDF(data, {
        paper: state.params.paper,
        patternName: `${state.garment}_busto${state.measures.bust}`,
      });
    }, 120);
  }

  // ─── TIER UI ───────────────────────────────────────────────────
  function applyTierUI() {
    if (!PAT.AuthTier) return;
    const tier = PAT.AuthTier.getTier();

    $$('.garment-btn').forEach(btn => {
      btn.classList.toggle('locked', !PAT.AuthTier.canUseGarment(btn.dataset.garment));
    });

    // Clase nueva: .m-row en lugar de .measure-row
    const seamRow = $('p-seam')?.closest('.m-row');
    if (seamRow) seamRow.style.opacity = tier.customSeam ? '1' : '.4';

    const atelierBtn = $('btn-atelier-panel');
    if (atelierBtn) atelierBtn.style.opacity = tier.atelierPanel ? '1' : '.5';

    if (!PAT.AuthTier.canUseGarment(state.garment)) {
      state.garment = tier.allowedGarments[0] || 'franela';
      $$('.garment-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.garment === state.garment)
      );
      showHideRows();
    }
    updateTopbar();
  }

  // ─── GENERAR ───────────────────────────────────────────────────
  function generate(delay = 140) {
    debounce(() => {
      if (PAT.AuthTier && !PAT.AuthTier.canUseGarment(state.garment)) {
        state.garment = PAT.AuthTier.getTier().allowedGarments[0] || 'franela';
      }
      // Verificar si hay un patrón manual que reemplaza este prediseñado
const overrideKey = state.garment + (state.shirtGender ? '_' + state.shirtGender : '');
const overrides   = window.PAT?._presetOverrides;
if (overrides && overrides[overrideKey]) {
  const ov = overrides[overrideKey];
  const result = PAT.Drafter.compileAndRender(ov.code, state.measures);
  if (result.piece) {
    // Renderizar directamente en el SVG
    const content = document.getElementById('pattern-content');
    if (content) {
      while (content.firstChild) content.removeChild(content.firstChild);
      content.appendChild(result.piece.group);
      const svg = document.getElementById('pattern-svg');
      if (svg) {
        const b = result.piece.bounds;
        svg.setAttribute('viewBox', '0 0 ' + (b.w+40) + ' ' + (b.h+40));
      }
    }
    updateTopbar();
    return;
  }
}
      try {
        PAT.PatternEngine.generate(state.garment, state.measures, {
          seam: state.params.seam, ease: state.params.ease, shirtGender: state.shirtGender,
        });
        updateTopbar();
        if (state.view === 'viewer3d' && state.mannequinReady) {
          PAT.Mannequin3D?.updateGarment(state.garment, state.measures, state.params);
        }
      } catch (err) {
        console.error('[App] Error al generar:', err);
        toast('Error al generar el patrón', 'error');
      }
    }, delay);
  }

  function updateTopbar() {
    const names = {
      franela: 'Franela Básica', blusa: 'Blusa con Pinzas',
      camisa: `Camisa ${state.shirtGender === 'dama' ? 'Dama' : 'Caballero'}`,
      falda: 'Falda Recta', vestido: 'Vestido Básico',
      'falda-lapiz': 'Falda Lápiz', 'vestido-cruzado': 'Vestido Cruzado',
      pantalon: 'Pantalón Clásico', short: 'Short',
      blazer: 'Blazer Sastre', chaleco: 'Chaleco',
    };
    const counts = {
      franela: 3, blusa: 3, camisa: 7, falda: 3, vestido: 2,
      'falda-lapiz': 2, 'vestido-cruzado': 4,
      pantalon: 4, short: 3, blazer: 5, chaleco: 3,
    };
    const demo = PAT.AuthTier?.needsWatermark?.()
      ? ' <span style="background:rgba(248,113,113,.12);color:#f87171;padding:1px 8px;border-radius:20px;font-size:10px;border:1px solid rgba(248,113,113,.25)">DEMO</span>'
      : '';
    const isCustom = typeof state.garment === 'string' && state.garment.indexOf('custom:') === 0;
    const nombre = isCustom
      ? (PAT.CustomGarments ? PAT.CustomGarments.getLabel(state.garment) : 'Mi pieza')
      : (names[state.garment] || state.garment);
    const cuenta = isCustom
      ? (PAT.CustomGarments ? PAT.CustomGarments.getCount(state.garment) : 1)
      : (counts[state.garment] || '?');
    const pi = $('pattern-info');
    const _esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    if (pi) pi.innerHTML = `${_esc(nombre)} · ${_esc(state.measures.bust)}cm${demo}`;
    const pc = $('piece-count');
    if (pc) pc.textContent = `${cuenta} piezas`;
  }

  // ─── FILAS CONDICIONALES ────────────────────────────────────────
  function showHideRows() {
    const g = state.garment;
    const show = (id, v) => { const e = $(id); if (e) e.style.display = v ? '' : 'none'; };
    show('row-sleeve-length', ['franela', 'blusa', 'camisa'].includes(g));
    show('row-wrist',         ['camisa', 'blusa'].includes(g));
    show('row-skirt-length',  ['falda', 'vestido', 'falda-lapiz', 'vestido-cruzado'].includes(g));
    show('shirt-options',     g === 'camisa');
    // Grupo medidas de pantalón
    const isPants = ['pantalon', 'short'].includes(g);
    show('grp-pants',         isPants);
    show('row-shortLength',   g === 'short');
    show('row-outseam',       g === 'pantalon');
    show('row-ankle',         g === 'pantalon');
    show('row-knee',          g === 'pantalon');
  }

  // ─── LISTA DE PATRONES ─────────────────────────────────────────
  function renderPatterns(list, editorList) {
    const el = $('saved-list');
    if (!el) return;
    const hasWizard = list?.length > 0;
    const hasEditor = editorList?.length > 0;
    if (!hasWizard && !hasEditor) {
      el.innerHTML = '<p style="color:#5a5678;padding:16px;text-align:center">No hay patrones guardados.</p>';
      return;
    }
    el.innerHTML = '';

    // Patrones del editor (dibujados a mano)
    if (hasEditor) {
      const hdr = document.createElement('div');
      hdr.style.cssText = 'font-size:11px;font-weight:600;color:#a78bfa;padding:10px 16px 4px;letter-spacing:.04em;text-transform:uppercase';
      hdr.textContent = '✏️ Piezas del editor';
      el.appendChild(hdr);
      editorList.forEach(p => {
        const d = document.createElement('div');
        d.className = 'pat-item';
        const ds = p.savedAt ? new Date(p.savedAt).toLocaleDateString('es') : '—';
        d.innerHTML = `
          <div>
            <div class="pat-name">${p.name || 'Sin nombre'}</div>
            <div class="pat-meta">Editor de piezas · ${ds}</div>
          </div>
          <div class="pat-acts">
            <button class="load-p" title="Abrir en editor">✏️</button>
            <button class="del-p" title="Eliminar" style="color:var(--red)">✕</button>
          </div>`;
        d.querySelector('.load-p').addEventListener('click', e => {
          e.stopPropagation();
          closeModal('modal-load');
          if (PAT.DrafterUI?.openWith) PAT.DrafterUI.openWith(p);
          else toast('Editor no disponible', 'info');
        });
        d.querySelector('.del-p').addEventListener('click', async e => {
          e.stopPropagation();
          if (!confirm(`¿Eliminar "${p.name}"?`)) return;
          await PAT.SavedPatterns.eliminar(p.id);
          toast(`"${p.name}" eliminado`, 'success');
          d.remove();
        });
        el.appendChild(d);
      });
    }

    // Patrones del asistente (wizard)
    if (hasWizard) {
      if (hasEditor) {
        const hdr = document.createElement('div');
        hdr.style.cssText = 'font-size:11px;font-weight:600;color:#60a5fa;padding:10px 16px 4px;letter-spacing:.04em;text-transform:uppercase';
        hdr.textContent = '🤖 Patrones del asistente';
        el.appendChild(hdr);
      }
      list.forEach(p => {
        const d = document.createElement('div');
        d.className = 'pat-item';
        const ds = p.createdAt
          ? (typeof p.createdAt.toDate === 'function'
            ? p.createdAt.toDate().toLocaleDateString('es')
            : new Date(p.createdAt).toLocaleDateString('es'))
          : '—';
        d.innerHTML = `
          <div>
            <div class="pat-name">${p.name || 'Sin nombre'}</div>
            <div class="pat-meta">${p.garment || '?'} · ${p.measures?.bust || '?'}cm · ${ds}</div>
          </div>
          <div class="pat-acts">
            <button class="load-p" title="Cargar">↩</button>
            <button class="del-p" title="Eliminar" style="color:var(--red)">✕</button>
          </div>`;
        d.querySelector('.load-p').addEventListener('click', e => { e.stopPropagation(); loadPat(p); });
        d.querySelector('.del-p').addEventListener('click', async e => {
          e.stopPropagation();
          if (!confirm(`¿Eliminar "${p.name}"?`)) return;
          await PAT.Firebase.deletePattern(p.id);
          toast(`"${p.name}" eliminado`, 'success');
          d.remove();
        });
        el.appendChild(d);
      });
    }
  }

  function loadPat(p) {
    if (p.garment)  state.garment  = p.garment;
    if (p.measures) state.measures = { ...PAT.DEFAULT_MEASURES, ...p.measures };
    if (p.params)   state.params   = { ...PAT.DEFAULTS, ...p.params };
    if (PAT.AuthTier && !PAT.AuthTier.canUseGarment(state.garment)) {
      state.garment = PAT.AuthTier.getTier().allowedGarments[0];
    }
    $$('input[data-measure]').forEach(i => {
      if (state.measures[i.dataset.measure] !== undefined) i.value = state.measures[i.dataset.measure];
    });
    $$('input[data-param], select[data-param]').forEach(e => {
      if (state.params[e.dataset.param] !== undefined) e.value = state.params[e.dataset.param];
    });
    $$('.garment-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.garment === state.garment)
    );
    const activo = document.querySelector('.garment-btn.active');
    if (activo) _syncGarmentDropdown(activo);
    showHideRows();
    generate();
    closeModal('modal-load');
    toast(`✅ "${p.name}" cargado`, 'success');
  }

  // ─── TOAST ─────────────────────────────────────────────────────
  function toast(msg, type = 'info') {
    // ID nuevo: toasts
    const c = $('toasts');
    if (!c) return;
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    // Usar textContent para el mensaje (evita XSS si msg contiene HTML de Firestore)
    const icon = document.createElement('span');
    icon.textContent = icons[type] || 'ℹ️';
    const txt = document.createElement('span');
    txt.textContent = msg;
    t.appendChild(icon);
    t.appendChild(txt);
    c.appendChild(t);
    setTimeout(() => { if (t.parentNode) t.remove(); }, 3200);
  }

  // ─── ARRANQUE ──────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', init);

  return {
    toast, fitScreen, setZoom, generate, applyTierUI, getState: () => ({ ...state }),
    refreshCustomGarments: _injectCustomGarmentButtons,
    switchView,
  };

})();
