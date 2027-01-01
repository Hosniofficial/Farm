// عميل الشبكة: REST + WebSocket مع إعادة اتصال تلقائية
export class GameApi {
  constructor() {
    this.token = localStorage.getItem('farm_token') || null;
    this.ws = null;
    this.requestId = 0;
    this.pending = new Map();
    this.listeners = { farm: [], update: [], meta: [], weather: [], leaderboard: [], chat: [], toast: [], status: [] };
    this.connected = false;
  }

  on(event, fn) { (this.listeners[event] ||= []).push(fn); return () => { this.listeners[event] = this.listeners[event].filter(x => x !== fn); }; }
  emit(event, data) { for (const fn of this.listeners[event] || []) fn(data); }

  async request(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'خطأ في الاتصال');
    return data;
  }

  async catalog() { return this.request('/api/catalog'); }
  async meta() { return this.request('/api/meta'); }

  async join(name) {
    const data = await this.request('/api/join', {
      method: 'POST', body: JSON.stringify({ name, token: this.token })
    });
    this.token = data.token;
    localStorage.setItem('farm_token', this.token);
    this.connect();
    return data;
  }

  async getPlayer() {
    return this.request('/api/player?token=' + encodeURIComponent(this.token));
  }

  async getFarm(id) {
    return this.request('/api/farm/' + encodeURIComponent(id));
  }

  connect() {
    if (!this.token) return;
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws?token=${encodeURIComponent(this.token)}`);
    this.ws = ws;
    ws.addEventListener('open', () => {
      this.connected = true;
      this.emit('status', true);
    });
    ws.addEventListener('close', () => {
      this.connected = false;
      this.emit('status', false);
      setTimeout(() => this.connect(), 1800);
    });
    ws.addEventListener('message', ev => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      switch (msg.type) {
        case 'welcome':
          this.emit('meta', msg.meta);
          this.emit('leaderboard', msg.leaderboard);
          this.emit('chat', msg.chat);
          break;
        case 'farm':
          this.emit('farm', msg);
          this.emit('meta', msg.meta);
          this.emit('leaderboard', msg.leaderboard);
          this.emit('chat', msg.chat);
          break;
        case 'farm_update':
          this.emit('update', msg);
          this.emit('meta', msg.meta);
          break;
        case 'action_result': {
          const resolve = this.pending.get(msg.requestId);
          if (resolve) { this.pending.delete(msg.requestId); resolve(msg); }
          break;
        }
        case 'meta': this.emit('meta', msg.meta); break;
        case 'weather':
          this.emit('meta', msg.meta);
          this.emit('toast', msg.toast);
          break;
        case 'leaderboard': this.emit('leaderboard', msg.list); break;
        case 'chat': this.emit('chat', [msg.message]); break;
      }
    });
  }

  subscribe(ownerId) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify({ type: 'subscribe', ownerId }));
    }
  }

  action(payload) {
    if (this.ws && this.ws.readyState === 1) {
      const requestId = ++this.requestId;
      return new Promise(resolve => {
        this.pending.set(requestId, resolve);
        this.ws.send(JSON.stringify({ type: 'action', requestId, ...payload }));
        setTimeout(() => {
          if (this.pending.has(requestId)) {
            this.pending.delete(requestId);
            resolve({ ok: false, message: 'انقطع الاتصال، حاول مجدداً' });
          }
        }, 8000);
      });
    }
    return this.request('/api/action', {
      method: 'POST', body: JSON.stringify({ token: this.token, ...payload })
    });
  }
}
