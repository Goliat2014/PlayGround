// Lightweight WebSocket client for the optional co-op layer.
// Protocol (JSON):
//   client -> server : {type:'join', name} | {type:'state', ...} | {type:'chat', text}
//   server -> client : {type:'welcome', id, players} | {type:'world', players}
//                      {type:'chat', from, text, ts, system?} | {type:'error', message}
export class MultiplayerClient {
  constructor() {
    this.ws = null;
    this.url = '';
    this.name = '';
    this.id = null;
    this.connected = false;
    this.connecting = false;
    this.players = new Map(); // id -> latest snapshot (without own id)
    this.lastError = '';
    this.handlers = {};
  }

  on(event, fn) { this.handlers[event] = fn; return this; }
  _emit(event, data) { try { this.handlers[event]?.(data); } catch (e) { console.warn('mp handler', e); } }

  connect(url, name, handlers = {}) {
    this.disconnect(true);
    this.handlers = { ...this.handlers, ...handlers };
    this.url = url;
    this.name = (name || 'Kapitän').slice(0, 24);
    this.lastError = '';
    this.connecting = true;
    this.players.clear();
    this._emit('status', { state: 'connecting', url });
    let ws;
    try { ws = new WebSocket(url); } catch (e) {
      this.connecting = false; this.lastError = 'Ungültige Server-Adresse';
      this._emit('status', { state: 'error', message: this.lastError }); return;
    }
    this.ws = ws;
    let settled = false;
    const failTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        this.lastError = 'Zeitüberschreitung – läuft der Mehrspieler-Server?';
        this.connecting = false;
        this._emit('status', { state: 'error', message: this.lastError });
        try { ws.close(); } catch { /* ignore */ }
      }
    }, 6000);

    ws.onopen = () => {
      if (this.ws !== ws) return;
      try { ws.send(JSON.stringify({ type: 'join', name: this.name })); } catch { /* ignore */ }
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      if (!msg || !msg.type) return;
      if (msg.type === 'welcome') {
        settled = true; clearTimeout(failTimer);
        this.id = msg.id; this.connected = true; this.connecting = false;
        this.players.clear();
        for (const p of msg.players || []) if (p.id !== this.id) this.players.set(p.id, p);
        this._emit('status', { state: 'connected', id: this.id, count: this.players.size + 1 });
        this._emit('world', this.players);
      } else if (msg.type === 'world') {
        const next = new Map();
        for (const p of msg.players || []) if (p.id !== this.id) next.set(p.id, p);
        this.players = next;
        this._emit('world', next);
      } else if (msg.type === 'chat') {
        this._emit('chat', msg);
      } else if (msg.type === 'error') {
        this.lastError = msg.message || 'Serverfehler';
        this._emit('status', { state: 'error', message: this.lastError });
      }
    };
    ws.onerror = () => {
      if (this.ws !== ws || !this.connecting) return;
      this.lastError = 'Verbindung fehlgeschlagen – Server nicht erreichbar.';
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      clearTimeout(failTimer);
      const wasConnected = this.connected;
      this.ws = null; this.connected = false; this.connecting = false; this.id = null;
      const hadPlayers = this.players.size > 0;
      this.players.clear();
      if (wasConnected) this._emit('status', { state: 'disconnected' });
      else if (!settled) { settled = true; this._emit('status', { state: 'error', message: this.lastError || 'Verbindung fehlgeschlagen.' }); }
      if (hadPlayers) this._emit('world', this.players);
    };
  }

  sendState(snapshot) {
    if (!this.ws || this.ws.readyState !== 1 || !this.connected) return;
    try { this.ws.send(JSON.stringify({ type: 'state', ...snapshot })); } catch { /* ignore */ }
  }

  sendChat(text) {
    if (!this.ws || this.ws.readyState !== 1 || !this.connected) return false;
    const t = String(text || '').trim().slice(0, 180);
    if (!t) return false;
    try { this.ws.send(JSON.stringify({ type: 'chat', text: t })); return true; } catch { return false; }
  }

  disconnect(silent = false) {
    const ws = this.ws;
    this.ws = null;
    if (ws) { try { ws.close(); } catch { /* ignore */ } }
    const was = this.connected; const hadPlayers = this.players.size > 0;
    this.connected = false; this.connecting = false; this.id = null; this.players.clear();
    if (!silent) {
      if (was) this._emit('status', { state: 'disconnected' });
      if (hadPlayers) this._emit('world', this.players);
    }
  }
}
