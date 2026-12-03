(()=>{
'use strict';
const hits=new Set(['single','double','triple','hr']);
const fair=new Set([...hits,'groundout','flyout','forceout','doubleplay','error','sacrificefly','sacrifice','fielderschoice']);
const noAB=new Set(['ball','miss','take','strike','hbp','foul','sacrifice','sacrificefly']);
let connection,failed=false;
function open(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('nightball.lab',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('pitches',{keyPath:['game','seq']}).createIndex('at','at');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 }).catch(e=>{connection=null;throw e;});
 return connection;
}
function mode(g){
 if(g.campaign)return g.campaign.mode;
 if(g.onlineGame)return 'online';
 if(g.worldFixture||g.career)return 'career';
 if(g.variety)return 'variety';
 if(g.realBoard)return 'board';
 if(g.survival)return 'survival';
 if(g.draftBattle)return 'draft';
 if(g.conquest)return 'conquest';
 if(g.apbcFixtureId)return 'apbc';
 if(g.timeAttack)return 'timeattack';
 if(g.umpireMode)return 'umpire';
 if(g.scrimmageGame)return 'scrimmage';
 if(g.ctFixture)return 'tournament';
 return g.mode;
}
function zone(x,y){
 if(Math.max(Math.abs(x),Math.abs(y))>1.06)return 9;
 const third=n=>n<-.353?0:n>.353?2:1;
 return third(y)*3+third(x);
}
function capture(g,kind){
 const p=g.pitch;
 if(!(g.isFixture||g.career)||g.challenge||g.runningDemo||g.mirror||g.replayView||!p||!Number.isFinite(p.targetX)||!Number.isFinite(p.targetY))return;
 // A restored pre-LAB pitch can lack its original count.
 if(!Array.isArray(p.labCount))return;
 const [b,k]=p.labCount,contact=(fair.has(kind)||kind==='foul')&&g.hit?.exitKmh>0;
 g.labGameId||=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);g.labSeq=(g.labSeq||0)+1;
 const batter=g.batter,pitcher=g.pitcher;
 const row={game:g.labGameId,seq:g.labSeq,at:Date.now(),mode:mode(g),
  batter:batter.id,batterName:batter.name,pitcher:pitcher.id,pitcherName:pitcher.name,
  type:p.id,pitchName:p.name,x:p.targetX,y:p.targetY,zone:zone(p.targetX,p.targetY),count:b+'-'+k,kind,
  ab:hits.has(kind)||(!noAB.has(kind)&&fair.has(kind))||(['miss','strike'].includes(kind)&&k===2)?1:0,
  h:Number(hits.has(kind)),speed:contact?g.hit.exitKmh:null,
  spray:contact&&Number.isFinite(g.hit.sprayAngle)?g.hit.sprayAngle:null,
  distance:contact&&Number.isFinite(g.hit.distance)?g.hit.distance:null};
 open().then(db=>{
  const tx=db.transaction('pitches','readwrite');tx.objectStore('pitches').put(row);
  tx.onabort=()=>{failed=true;};
 }).catch(()=>{failed=true;});
}
async function read(days){
 const db=await open(),since=days?Date.now()-days*86400000:0;
 return new Promise((resolve,reject)=>{
  const req=db.transaction('pitches').objectStore('pitches').index('at').getAll(IDBKeyRange.lowerBound(since));
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
function aggregate(rows){
 const groups=new Map(),add=(key,r)=>{
  const g=groups.get(key)||{n:0,ab:0,h:0,hr:0,contacts:0,speed:0,distance:0,max:0,left:0,center:0,right:0};
  g.n++;g.h+=r.h;g.ab+=r.ab;g.hr+=Number(r.kind==='hr');
  if(r.speed!=null){g.contacts++;g.speed+=r.speed;g.distance+=r.distance||0;g.max=Math.max(g.max,r.distance||0);g[r.spray< -15?'left':r.spray>15?'right':'center']++;}
  groups.set(key,g);
 };
 for(const r of rows){for(const key of ['all','zone:'+r.zone,'count:'+r.count,'type:'+r.type])add(key,r);}
 return groups;
}
window.NightLab={capture,read,aggregate,zone,get failed(){return failed;}};
})();
