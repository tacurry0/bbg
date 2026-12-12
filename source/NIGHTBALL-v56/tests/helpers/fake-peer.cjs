// Test-only two-tab transport. App Session/codec/epoch handlers are real.
module.exports=function fakePeer(CHAN){
  return `
    window.__bcLog = []; window.__delay = {};
    Object.defineProperty(document,'hidden',{get:()=>false});
    const CHAN = ${JSON.stringify(CHAN)};
    let connSeq = 0;
    class FakeConn {
      constructor(localPeer, remoteId, cid, metadata) { this.metadata=metadata; this.open=false; this.localPeer = localPeer; this.remoteId = remoteId; this.cid = cid; this._h = {}; this._pending=[]; }
      on(ev, fn) { (this._h[ev] ??= []).push(fn); return this; }
      _emit(ev, ...args) {
        // A reliable DataChannel cannot emit messages before its own open
        // event. BroadcastChannel tasks otherwise race this fixture's timer.
        if(ev==='data'&&!this.open){if(!this._closed)this._pending.push(args);return;}
        if(ev==='open'){if(this._closed)return;this.open=true;}
        if(ev==='close'){this.open=false;this._closed=true;this._pending=[];}
        for(const f of this._h[ev]||[])f(...args);
        if(ev==='open')for(const queued of this._pending.splice(0))this._emit('data',...queued);
      }
      send(data) { if(!this.open)throw new Error('closed test connection'); window.__bcLog.push(data); const send=()=>this.localPeer._post({ kind: 'data', cid: this.cid, to: this.remoteId, data }); const delay=window.__delay[data.t]||0; if(delay)setTimeout(send,delay);else send(); }
      close() { if(this._closed)return;this._closed=true;this._emit('close'); this.localPeer._post({ kind: 'conn-close', cid: this.cid, to: this.remoteId }); }
    }
    class FakePeer {
      constructor(id) {
        this.id = typeof id === 'string' ? id : 'guest-' + Math.random().toString(36).slice(2, 10);
        this._h = {}; this._conns = new Map(); this._known = new Set(); this.destroyed = false;
        this._bc = new BroadcastChannel(CHAN);
        this._bc.onmessage = e => this._onMsg(e.data);
        this._post({ kind: 'hello' }); this._post({ kind: 'register' });
        setTimeout(() => this._emit('open', this.id), 25);
      }
      on(ev, fn) { (this._h[ev] ??= []).push(fn); return this; }
      _emit(ev, ...args) { for (const f of this._h[ev] || []) f(...args); }
      _post(msg) { if (!this.destroyed) try { this._bc.postMessage({ ...msg, from: this.id }); } catch {} }
      _onMsg(m) {
        if (!m || m.from === this.id) return;
        if (m.kind === 'hello') { this._known.add(m.from); this._post({ kind: 'register' }); }
        else if (m.kind === 'register') this._known.add(m.from);
        else if (m.kind === 'unregister') this._known.delete(m.from);
        else if (m.kind === 'connect' && m.to === this.id) {
          const conn = new FakeConn(this, m.from, m.cid, m.metadata); this._conns.set(m.cid, conn);
          this._emit('connection', conn);
          this._post({ kind: 'conn-accept', cid: m.cid, to: m.from });
          setTimeout(() => conn._emit('open'), 5);
        }
        else if (m.kind === 'conn-accept' && m.to === this.id) { const c = this._conns.get(m.cid); if (c) setTimeout(() => c._emit('open'), 5); }
        else if (m.kind === 'data' && m.to === this.id) { const c = this._conns.get(m.cid); if (c) c._emit('data', m.data); }
        else if (m.kind === 'conn-close' && m.to === this.id) { const c = this._conns.get(m.cid); if (c) c._emit('close'); }
      }
      connect(remoteId, options={}) {
        const cid = 'c' + (++connSeq);
        const conn = new FakeConn(this, remoteId, cid, options.metadata); this._conns.set(cid, conn);
        this._post({ kind: 'hello' });
        setTimeout(() => {
          if (this.destroyed) return;
          if (this._known.has(remoteId)) this._post({ kind: 'connect', cid, to: remoteId, metadata:options.metadata });
          else { this._emit('error', { type: 'peer-unavailable' }); conn._emit('error', new Error('peer-unavailable')); }
        }, 15);
        return conn;
      }
      destroy() { if (this.destroyed) return; this.destroyed = true; this._post({ kind: 'unregister' }); try { this._bc.close(); } catch {} }
    }
    window.Peer = FakePeer;
  `;
};
