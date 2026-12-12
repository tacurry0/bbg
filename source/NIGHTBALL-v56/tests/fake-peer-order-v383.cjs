// The browser integration fixture must preserve RTCDataChannel open/message
// ordering; otherwise it can drop a valid production Session resume handshake.
const assert=require('node:assert/strict'),vm=require('node:vm'),fakePeer=require('./helpers/fake-peer.cjs');
const channels=new Map();
class Channel{
 constructor(name){this.name=name;(channels.get(name)||channels.set(name,new Set()).get(name)).add(this);}
 postMessage(data){for(const other of channels.get(this.name))if(other!==this)queueMicrotask(()=>other.onmessage?.({data:structuredClone(data)}));}
 close(){channels.get(this.name).delete(this);}
}
function page(extraOpenDelay){const s={document:{},BroadcastChannel:Channel,setTimeout:(fn,delay)=>setTimeout(fn,delay+(delay===5?extraOpenDelay:0)),clearTimeout};s.window=s;vm.createContext(s);vm.runInContext(fakePeer('bbg-fixture-order'),s);return s;}
(async()=>{
 const h=page(0),g=page(35),host=new h.Peer('host'),guest=new g.Peer('guest'),events=[];
 const done=new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('buffered messages did not arrive')),500);
  host.on('connection',c=>c.on('open',()=>{c.send({t:'state'});c.send({t:'sync-resume'});}));
  const c=guest.connect('host');
  c.on('open',()=>events.push('open'));
  c.on('data',m=>{try{assert(c.open,'received data only after local open');events.push(m.t);if(events.length===3){clearTimeout(timeout);resolve();}}catch(e){clearTimeout(timeout);reject(e);}});
 });
 try{await done;assert.deepEqual(events,['open','state','sync-resume']);console.log('PASS v383 FakePeer: delayed local open buffers and preserves state/resume ordering');}finally{host.destroy();guest.destroy();}
})().catch(e=>{console.error(e);process.exitCode=1;});
