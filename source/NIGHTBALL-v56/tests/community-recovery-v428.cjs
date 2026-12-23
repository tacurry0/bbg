// v274 community: deterministic in-memory PeerJS-like signalling and transport.
const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');

const check=(cond,msg)=>{if(!cond)throw Error(msg)};
function makeHarness(community,transport){
 let now=0,seq=0,queue=[],registry=new Map(),unnamed=0;
 const later=(fn,ms=0)=>{const item={id:++seq,at:now+Math.max(0,ms||0),fn,dead:false};queue.push(item);return item;};
 const clear=item=>{if(item)item.dead=true;};
 class Events{constructor(){this.listeners={}}on(k,fn){(this.listeners[k]??=[]).push(fn);return this}emit(k,v){for(const fn of this.listeners[k]||[])fn(v);}}
 class Conn extends Events{
  constructor(metadata){super();this.metadata=metadata;this.open=false;this.bufferSize=0;this.dataChannel={bufferedAmount:0};}
  send(m){if(!this.open)throw Error('closed');const data=JSON.parse(JSON.stringify(m));later(()=>{if(this.other.open)this.other.emit('data',data);},1);}
  close(){if(this.closed)return;this.closed=true;this.open=false;this.emit('close');if(this.other&&!this.other.closed){this.other.closed=true;this.other.open=false;this.other.emit('close');}}
 }
 class Peer extends Events{
  constructor(id){super();this.id=typeof id==='string'?id:'peer-'+(++unnamed);this.conns=[];later(()=>{if(this.destroyed)return;if(registry.has(this.id)){this.emit('error',{type:'unavailable-id'});return;}registry.set(this.id,this);this.emit('open',this.id);},1);}
  connect(id,options){const a=new Conn(options.metadata),b=new Conn(options.metadata);a.other=b;b.other=a;a.peer=id;b.peer=this.id;this.conns.push(a);later(()=>{if(this.destroyed)return;const p=registry.get(id);if(!p){this.emit('error',{type:'peer-unavailable'});return;}p.conns.push(b);p.emit('connection',b);if(a.closed||b.closed)return;a.open=b.open=true;a.emit('open');b.emit('open');},1);return a;}
  destroy(){if(this.destroyed)return;this.destroyed=true;if(registry.get(this.id)===this)registry.delete(this.id);for(const c of this.conns)c.close();this.emit('close');}
 }
 async function advance(ms){
  const end=now+ms;for(let n=0;n<10000;n++){
   for(let i=0;i<8;i++)await Promise.resolve();
   queue.sort((a,b)=>a.at-b.at||a.id-b.id);const item=queue.find(x=>!x.dead&&x.at<=end);
   if(!item){now=end;for(let i=0;i<8;i++)await Promise.resolve();return;}
   item.dead=true;now=item.at;item.fn();
  }throw Error('timer loop');
 }
 let rnd=0;
 function client(){
  const memory={},g={Peer,crypto:{getRandomValues(b){for(let i=0;i<b.length;i++)b[i]=++rnd%256;return b;}},NightOnline:{loadPeer:async()=>{},peerOptions:async()=>undefined,makeCode:()=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let n=++rnd,s='';for(let i=0;i<6;i++){s+=a[n%a.length];n=Math.floor(n/a.length);}return s;}}};
  const storage={getItem:k=>memory[k]||null,setItem:(k,v)=>memory[k]=v};
  new Function('globalThis','localStorage','setTimeout','clearTimeout',community.replace('G.NightCommunity={','G.NightCommunity={sendRecovery, getOffers:()=>Array.from(recoveryOffers.values()), getPreview:()=>recoveryPreview, '))(g,storage,later,clear);
  return {C:g.NightCommunity,g,storage};
 }
 return {client,advance,Peer,Conn,later,clear};
}
async function run(){
 const assert=require('node:assert/strict'),community=read('online-community.js');
 for(const requesterLeads of [false,true]){
  const H=makeHarness(community),donor=H.client(),old=H.client(),A=donor.C,B=old.C;
  A.setName('残っている側');B.setName('消した側');A.start();B.start();await H.advance(1000);
  const oldId=B.profile().id,donorId=A.profile().id;
  const boxA={line:[2,0,1],batters:[{name:'打者A',ab:4,h:2,hr:1,r:1,rbi:2,bb:0,k:0}],pitchers:[{name:'投手A',outs:9,k:2,h:1,bb:0,runs:0,earned:0}]};
  const boxB={line:[0,0,0],batters:[{name:'打者B',ab:3,h:1,hr:0,r:0,rbi:0,bb:0,k:2}],pitchers:[{name:'投手B',outs:9,k:3,h:2,bb:1,runs:3,earned:3}]};
  for(const [hs,as] of [[3,0],[1,4],[2,2]]){
   const m=A.beginMatch('ABC234',B.profile(),true,{rated:true}),g=B.acceptMatch(m,'ABC234');
   A.finishMatch(m,hs,as,{report:{teams:{home:boxA,away:boxB},innings:3},homeClub:'A球団',awayClub:'B球団'});B.finishMatch(g,hs,as,{report:{teams:{home:boxA,away:boxB},innings:3},homeClub:'A球団',awayClub:'B球団'});
  }
  const before=donor.storage.getItem('nightball.community.v1'),lost=JSON.parse(old.storage.getItem('nightball.community.v1'));
  const payload=A.buildRecovery(JSON.parse(before),oldId),recovered=A.recoveredProfile(payload,oldId);
  assert(recovered);assert.equal(recovered.id,oldId);assert.equal(recovered.name,'消した側');assert.equal(recovered.rating,lost.rating);assert.equal(recovered.games,lost.games);assert.deepEqual(recovered.byPlayer[donorId],lost.byPlayer[donorId]);
  for(const [i,row] of recovered.results.entries()){
   const orig=lost.results[i];for(const k of ['id','result','rs','ra','side','myClub','opClub','myBox','opBox','before','after','delta'])assert.deepEqual(row[k],orig[k],k);
  }
  assert(!A.recoveredProfile({...payload,oldId:'f'.repeat(20)},oldId));
  const incomplete=A.recoveredProfile({...payload,rows:payload.rows.slice(0,1)},oldId);assert.equal(incomplete.recovery.total,3);assert.equal(incomplete.recovery.rows,1);assert.equal(incomplete.recovery.rating,'unavailable');assert.equal(incomplete.results[0].before,null);
  B.stop();await H.advance(1000);if(requesterLeads){A.stop();await H.advance(1000);}
  const client=H.client(),C=client.C;C.setName('仮登録');C.start();await H.advance(1200);if(requesterLeads){A.start();await H.advance(1200);}
  assert.equal(C.getSnapshot().members.length,2);assert(C.requestRecovery(oldId));await H.advance(500);
  const offers=A.getOffers();assert.equal(offers.length,1);assert(!C.getPreview());A.sendRecovery(offers[0].request);await H.advance(2000);
  assert(C.getPreview(), 'real peer transport preview after consent');assert(C.applyRecovery());await H.advance(15000);
  assert.equal(C.profile().id,oldId);assert.equal(C.profile().name,'消した側');assert.equal(C.friendRecord(donorId).summary.w,1);assert.equal(C.friendRecord(donorId).history.length,3);assert.equal(C.profile().rating,lost.rating);assert.equal(A.getSnapshot().members.length,2);assert(A.getSnapshot().members.some(p=>p.id===oldId));
  const legacy=JSON.parse(client.storage.getItem('nightball.online'));assert.equal(legacy.history.length,3);assert.equal(legacy.history.at(-1).result,'loss');
  assert.equal(donor.storage.getItem('nightball.community.v1'),before,'donor data unchanged');assert(!C.requestRecovery('f'.repeat(20)),'nonempty data protected');
  A.stop();C.stop();console.log('PASS friend code restore', requesterLeads?'requester leader':'donor leader', '3 real shared results mirrored, rating, box scores, original ID and donor unchanged');
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
