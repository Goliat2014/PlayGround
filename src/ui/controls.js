// Keyboard, mouse and touch input. Polled movement axis + discrete action callbacks.
export class Controls {
  constructor(game) {
    this.game = game;
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.look = { dx: 0, dy: 0 };
    this.zoomDelta = 0;
    this.touchSprint = false;
    this.joyPointer = null;
    this.lookPointer = null;
    this.mouseDown = false;
    this.dragDist = 0;
    this.isTouch = false;
    try { this.isTouch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0; } catch {}
    this._bind();
    if (this.isTouch) document.body.classList.add('touch');
    this._syncSprint();
  }

  _bind() {
    const g = this.game;
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Escape') { e.preventDefault(); g.onEscape(); return; }
      if (e.code === 'Tab') e.preventDefault();
      if (g.ui && g.ui.isBlocking()) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      switch (e.code) {
        case 'KeyE': g.onInteract(); break;
        case 'Space': g.onPrimary(); break;
        case 'KeyF': g.onFire(); break;
        case 'KeyJ': g.onAttack(); break;
        case 'KeyI': case 'Tab': g.ui.openInventory(); break;
        case 'KeyM': g.ui.openMap(); break;
        case 'KeyQ': g.ui.openQuests(); break;
        case 'KeyC': g.ui.openCraft(); break;
        case 'KeyH': g.ui.openHelp(); break;
        case 'KeyP': g.ui.openPause(); break;
        case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4': case 'Digit5':
          g.ui.useQuickSlot(Number(e.code.slice(5)) - 1); break;
        default: break;
      }
    });
    window.addEventListener('keyup', e => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.joy.x = this.joy.y = 0; this.joyPointer = null; this.mouseDown = false; });
    if (document.addEventListener) {
      document.addEventListener('touchstart', () => {
        if (!this.isTouch) { this.isTouch = true; document.body.classList.add('touch'); }
      }, { passive: true });
    }

    const canvas = document.getElementById('scene');
    if (canvas) {
      canvas.addEventListener('pointerdown', e => {
        if (g.ui && g.ui.isBlocking()) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        this.lookPointer = e.pointerId; this.mouseDown = e.pointerType === 'mouse'; this.dragDist = 0;
        this._lastX = e.clientX; this._lastY = e.clientY;
        try { canvas.setPointerCapture(e.pointerId); } catch {}
      });
      canvas.addEventListener('pointermove', e => {
        if (this.lookPointer !== e.pointerId) return;
        const k = e.pointerType === 'mouse' ? 1 : 1.45;
        let mx = 0, my = 0;
        if (e.pointerType === 'mouse' && typeof e.movementX === 'number') { mx = e.movementX; my = e.movementY; }
        else if (this._lastX !== undefined) { mx = e.clientX - this._lastX; my = e.clientY - this._lastY; }
        this._lastX = e.clientX; this._lastY = e.clientY;
        // Ignore the occasional synthetic jump some browsers emit right after touch-down
        if (Math.abs(mx) > 180 || Math.abs(my) > 180) return;
        this.look.dx += mx * k; this.look.dy += my * k;
        this.dragDist += Math.abs(mx) + Math.abs(my);
      });
      const end = e => {
        if (this.lookPointer !== e.pointerId) return;
        const wasMouse = this.mouseDown;
        this.lookPointer = null; this.mouseDown = false; this._lastX = undefined; this._lastY = undefined;
        if (wasMouse && this.dragDist < 7 && !(g.ui && g.ui.isBlocking())) g.onAttack();
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoomDelta += Math.sign(e.deltaY); }, { passive: false });
      canvas.addEventListener('contextmenu', e => e.preventDefault());
    }

    this._bindJoystick();
    this._bindButtons();
  }

  _bindJoystick() {
    const base = document.getElementById('joy-base');
    const knob = document.getElementById('joy-knob');
    if (!base || !knob) return;
    const update = e => {
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const max = r.width * 0.36; const len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joy.x = dx / max; this.joy.y = -dy / max;
    };
    const start = e => {
      e.preventDefault(); e.stopPropagation();
      if (this.game.ui && this.game.ui.isBlocking()) return;
      this.joyPointer = e.pointerId;
      try { base.setPointerCapture(e.pointerId); } catch {}
      update(e);
    };
    const move = e => { if (e.pointerId !== this.joyPointer) return; e.preventDefault(); update(e); };
    const end = e => {
      if (e.pointerId !== this.joyPointer) return;
      this.joyPointer = null; this.joy.x = 0; this.joy.y = 0; knob.style.transform = 'translate(0px, 0px)';
    };
    base.addEventListener('pointerdown', start);
    base.addEventListener('pointermove', move);
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }

  _bindButtons() {
    const g = this.game;
    const bind = (id, fn, repeat = false) => {
      const el = document.getElementById(id); if (!el) return;
      let timer = null;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (g.ui && g.ui.isBlocking()) return;
        el.classList.add('pressed');
        fn();
        if (repeat) timer = setInterval(fn, 180);
      });
      const up = e => { el.classList.remove('pressed'); if (timer) { clearInterval(timer); timer = null; } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    };
    bind('btn-attack', () => g.onAttack(), true);
    bind('btn-interact', () => g.onInteract());
    bind('btn-jump', () => g.onPrimary());
    bind('btn-fire', () => g.onFire());
    const sprint = document.getElementById('btn-sprint');
    if (sprint) {
      sprint.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        this.touchSprint = !this.touchSprint; sprint.classList.toggle('active', this.touchSprint);
        this._syncSprint();
      });
    }
  }

  _syncSprint() {
    const el = document.getElementById('btn-sprint');
    if (el) el.classList.toggle('active', this.touchSprint);
  }

  axis() {
    if (this.game.ui && this.game.ui.isBlocking()) return { x: 0, y: 0 };
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.joy.x;
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + this.joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    if (Math.abs(x) < 0.12 && Math.abs(y) < 0.12 && !k.size) { x = 0; y = 0; }
    return { x, y };
  }

  sprinting() {
    return (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) && !(this.game.ui && this.game.ui.isBlocking());
  }

  consumeLook() { const l = { ...this.look }; this.look.dx = 0; this.look.dy = 0; return l; }
  consumeZoom() { const z = this.zoomDelta; this.zoomDelta = 0; return z; }
}
