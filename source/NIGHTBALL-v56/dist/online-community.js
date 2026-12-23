/* v274: best-effort, account-free online community on PeerJS.
 * Separate directory peer; no gameplay input or snapshots pass through it.
 * Active browser coordinates discovery only. Ratings are local, account-free and not verified.
 */
(()=>{
'use strict';
const G=globalThis, KEY='nightball.community.v1', HUB='nightball-bbg-community-v274', TTL=35000, MAX_PEERS=80;
const validId=v=>typeof v==='string'&&/^[a-f0-9]{20}$/.test(v);
const validCode=v=>typeof v==='string'&&/^[A-HJ-KM-NP-Z2-9]{6}$/.test(v);
const cleanName=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24);
const int=(v,min,max)=>Number.isInteger(v)?Math.min(max,Math.max(min,v)):min;
const token=()=>{const bytes=new Uint8Array(10);if(G.crypto?.getRandomValues)G.crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');};
const defaultName=id=>'Player-'+id.slice(-5);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=s=>G.NightI18n?.text(s)||s;
const t=s=>esc(tr(s));
function safeProfile(v){
 if(!v||!validId(v.id))return null;
 return {id:v.id,name:cleanName(v.name)||defaultName(v.id),rating:Number.isInteger(v.rating)?int(v.rating,100,4000):1500,games:int(v.games,0,100000),w:int(v.w,0,100000),l:int(v.l,0,100000),d:int(v.d,0,100000),streak:Number.isInteger(v.streak)?int(v.streak,-100000,100000):0};
}
let memory;
const matchMode=v=>['match','board','variety','derby','draft'].includes(v)?v:'match';
const countKeys=['ab','h','hr','k','outs','earned','rs','ra'];
const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000):0;
const blank=()=>({w:0,l:0,d:0,rs:0,ra:0,ab:0,h:0,hr:0,k:0,outs:0,earned:0,boxes:0});
function playerRecords(raw){
 const out={};if(!raw||typeof raw!=='object')return out;
 for(const [id,r] of Object.entries(raw)){if(!validId(id)||!r||typeof r!=='object')continue;out[id]={name:cleanName(r.name)||defaultName(id),...Object.fromEntries([...countKeys,'w','l','d','boxes'].map(k=>[k,count(r[k])]))};}
 return out;
}
function state(){
 if(memory)return memory;
 try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&validId(raw.id))memory={...raw,...safeProfile(raw),nameSet:raw.nameSet===true||raw.nameSet!==false&&!!cleanName(raw.name)&&cleanName(raw.name)!==defaultName(raw.id),friends:Array.isArray(raw.friends)?raw.friends.filter(f=>validId(f.id)).slice(0,100):[],seen:Array.isArray(raw.seen)?raw.seen.filter(validId).slice(-1000):[],pending:Array.isArray(raw.pending)?raw.pending.slice(-20):[],byPlayer:playerRecords(raw.byPlayer),results:Array.isArray(raw.results)?raw.results.filter(r=>r&&validId(r.opponentId)&&validId(r.id)).slice(0,200):[]};}catch{}
 if(!memory){const id=token();memory={id,name:defaultName(id),nameSet:false,rating:1500,games:0,w:0,l:0,d:0,streak:0,friends:[],seen:[],pending:[],byPlayer:{},results:[]};persist();}
 return memory;
}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(memory));}catch{}}
function profile(){return safeProfile(state());}
// Legacy v274 generated names are not an explicit registration; preserve a custom name and the same ID, friends and rating.
function hasName(){return state().nameSet===true;}
function setName(value){
 if(typeof value!=='string')return false;
 const name=cleanName(value);if(!name||value.trim().length>24||/[\u0000-\u001f\u007f]/.test(value))return false;
 const st=state();st.name=name;st.nameSet=true;persist();heartbeat();render();return true;
}
function ratedResult(p,op,result){
 const expected=1/(1+10**((op.rating-p.rating)/400)),actual=result==='win'?1:result==='draw'?.5:0;
 return {...p,rating:Math.max(100,Math.min(4000,p.rating+Math.round(32*(actual-expected)))),games:p.games+1,w:p.w+(result==='win'),l:p.l+(result==='loss'),d:p.d+(result==='draw'),streak:result==='draw'?0:result==='win'?Math.max(0,p.streak)+1:Math.min(0,p.streak)-1};
}
function safeRoom(v,owner){
 if(!v||!validCode(v.code)||!['waiting','full','playing'].includes(v.status)||!['match','derby','board','draft'].includes(v.mode))return null;
 return {code:v.code,owner:owner.id,host:owner.name,guest:cleanName(v.guest),club:cleanName(v.club),mode:v.mode,status:v.status,innings:Number.isInteger(v.innings)&&v.innings>=1&&v.innings<=9?v.innings:5,watch:v.watch===true&&v.mode==='match',rated:v.rated===true&&v.mode==='match'};
}
function newTournament(owner,name,size,id=token()){
 return {id,title:cleanName(name)||'NIGHTBALL CUP',owner:owner.id,size:size===8?8:4,players:[{id:owner.id,name:owner.name}],status:'open',matches:[],champion:null,at:Date.now()};
}
function enroll(c,p){
 if(c.status!=='open'||c.players.length>=c.size||c.players.some(x=>x.id===p.id))return false;
 c.players.push({id:p.id,name:p.name});return true;
}
function drawBracket(c,codegen=()=>G.NightOnline.makeCode()){
 if(c.status!=='open'||c.players.length!==c.size)return false;
 const seeded=c.players.slice();for(let i=seeded.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[seeded[i],seeded[j]]=[seeded[j],seeded[i]];}
 c.matches=[];let round=0;
 for(let n=c.size/2;n>=1;n/=2,round++){
  for(let i=0;i<n;i++){
   let code;do{code=codegen();}while(c.matches.some(m=>m.code===code));
   c.matches.push({id:c.id+'-'+round+'-'+i,round,index:i,code,a:round?null:seeded[i*2].id,b:round?null:seeded[i*2+1].id,winner:null,votes:{},score:null,draws:0,lastGame:null,finished:[]});
  }
 }
 c.status='playing';return true;
}
function reportTournament(c,author,v){
 if(!c||c.status==='open'||!v||!validId(v.game)||![v.aScore,v.bScore].every(x=>Number.isInteger(x)&&x>=0&&x<=999))return false;
 const m=c.matches.find(x=>x.id===v.fixture&&x.code===v.code);
 if(!m||!m.a||!m.b||![m.a,m.b].includes(author))return false;
 if(m.winner||m.lastGame===v.game||m.finished?.includes(v.game))return true; // idempotent retry
 if(c.status!=='playing')return false;
 const vote={game:v.game,aScore:v.aScore,bScore:v.bScore};
 m.votes[author]=vote;
 const other=m.votes[author===m.a?m.b:m.a];
 if(!other||other.game!==vote.game||other.aScore!==vote.aScore||other.bScore!==vote.bScore)return true;
 m.lastGame=vote.game;m.finished=[...(m.finished||[]),vote.game].slice(-20);m.votes={};m.score=[vote.aScore,vote.bScore];
 if(vote.aScore===vote.bScore){m.draws++;return true;}
 m.winner=vote.aScore>vote.bScore?m.a:m.b;
 const next=c.matches.find(x=>x.round===m.round+1&&x.index===Math.floor(m.index/2));
 if(next)next[m.index%2?'b':'a']=m.winner;
 else{c.status='done';c.champion=m.winner;}
 return true;
}
function safeTournament(c){
 if(!c||!validId(c.id)||!validId(c.owner)||![4,8].includes(c.size)||!['open','playing','done'].includes(c.status)||!Array.isArray(c.players)||!Array.isArray(c.matches)||!Number.isFinite(c.at))return null;
 const players=c.players.slice(0,c.size).filter(p=>p&&validId(p.id)).map(p=>({id:p.id,name:cleanName(p.name)}));
 const ids=new Set(players.map(p=>p.id));if(ids.size!==players.length||!ids.has(c.owner))return null;
 const member=id=>ids.has(id)?id:null;
 const matches=c.matches.slice(0,c.size-1).filter(m=>m&&typeof m.id==='string'&&new RegExp('^'+c.id+'-[0-2]-[0-3]$').test(m.id)&&validCode(m.code)&&Number.isInteger(m.round)&&m.round>=0&&m.round<Math.log2(c.size)&&Number.isInteger(m.index)&&m.index>=0&&m.index<c.size/2**(m.round+1)).map(m=>{const a=member(m.a),b=member(m.b),votes={};for(const id of [a,b]){const v=m.votes?.[id];if(id&&v&&validId(v.game)&&[v.aScore,v.bScore].every(x=>Number.isInteger(x)&&x>=0&&x<=999))votes[id]={game:v.game,aScore:v.aScore,bScore:v.bScore};}
  return {id:m.id,round:m.round,index:m.index,code:m.code,a,b,winner:[a,b].includes(m.winner)?m.winner:null,votes,score:Array.isArray(m.score)&&m.score.length===2?m.score.map(x=>int(x,0,999)):null,draws:int(m.draws,0,1000),lastGame:validId(m.lastGame)?m.lastGame:null,finished:Array.isArray(m.finished)?m.finished.filter(validId).slice(-20):[]};
 });
 if(c.status!=='open'&&(players.length!==c.size||matches.length!==c.size-1))return null;
 return {id:c.id,title:cleanName(c.title),owner:c.owner,size:c.size,players,status:c.status,matches,champion:member(c.champion),at:c.at};
}
function assignment(c,id){if(c.status!=='playing')return null;const m=c.matches.find(m=>!m.winner&&m.a&&m.b&&(m.a===id||m.b===id));return m?{tournament:c.id,fixture:m.id,code:m.code,a:m.a,b:m.b}:null;}
function validAssignment(v,code,host,guest){
 return v&&validId(v.tournament)&&typeof v.fixture==='string'&&new RegExp('^'+v.tournament+'-[0-2]-[0-3]$').test(v.fixture)&&v.code===code&&v.a===host&&v.b===guest?{tournament:v.tournament,fixture:v.fixture,code,a:host,b:guest}:null;
}
function beginMatch(code,guest,hostHome,options={}){
 const host=profile(),op=safeProfile(guest);if(!op||op.id===host.id||!validCode(code))return null;
 return {id:token(),code,host,guest:op,hostHome:!!hostHome,rated:options.rated===true&&matchMode(options.mode)==='match',mode:matchMode(options.mode),tournament:validAssignment(options.tournament,code,host.id,op.id)};
}
function acceptMatch(v,code){
 if(!v||!validId(v.id)||!validCode(code)||v.code!==code)return null;
 const host=safeProfile(v.host),guest=safeProfile(v.guest);if(!host||!guest||host.id===guest.id||guest.id!==profile().id)return null;
 return {id:v.id,code,host,guest,hostHome:v.hostHome===true,rated:v.rated===true&&matchMode(v.mode)==='match',mode:matchMode(v.mode),tournament:validAssignment(v.tournament,code,host.id,guest.id)};
}
// Store detailed history by stable peer ID, separately from old club-only records.
// Both peers use the host's completed scoreboard; no pre-extension result is recorded.
function box(t){
 if(!Array.isArray(t?.batters)||!Array.isArray(t?.pitchers))return null;
 const rows=(list,keys)=>list.slice(0,80).map(p=>({name:cleanName(p?.name),...Object.fromEntries(keys.map(k=>[k,count(p?.[k])]))}));
 return {line:Array.isArray(t.line)?t.line.slice(0,99).map(n=>n==null?null:count(n)):[],batters:rows(t.batters,['ab','h','hr','r','rbi','bb','k']),pitchers:rows(t.pitchers,['outs','k','h','bb','runs','earned'])};
}
function friendRecord(id){const st=state();return {summary:st.byPlayer[id]||blank(),history:st.results.filter(r=>r.opponentId===id)};}
function finishMatch(match,hs,as,detail={}){
 if(!match||!validId(match.id)||!Number.isInteger(hs)||!Number.isInteger(as)||hs<0||as<0||hs>999||as>999)return null;
 const hostProfile=safeProfile(match.host),guestProfile=safeProfile(match.guest);if(!hostProfile||!guestProfile||hostProfile.id===guestProfile.id)return null;
 const st=state(),host=st.id===hostProfile.id,guest=st.id===guestProfile.id;if(!host&&!guest)return null;
 const op=host?guestProfile:hostProfile,myHome=host===match.hostHome,mine=myHome?hs:as,theirs=myHome?as:hs,result=mine===theirs?'draw':mine>theirs?'win':'loss';
 if(st.seen.includes(match.id)||st.results.some(r=>r.id===match.id))return null;
 st.seen.push(match.id);st.seen=st.seen.slice(-1000);
 const before=st.rating;
 if(match.rated&&matchMode(match.mode)==='match')Object.assign(st,ratedResult(st,op,result));
 const after=st.rating,side=myHome?'home':'away',other=myHome?'away':'home';
 const myBox=box(detail.report?.teams?.[side]),opBox=box(detail.report?.teams?.[other]);
 const stats=st.byPlayer[op.id]||(st.byPlayer[op.id]=blank());stats.name=op.name;
 stats[result==='win'?'w':result==='loss'?'l':'d']++;stats.rs+=mine;stats.ra+=theirs;
 if(myBox){stats.boxes++;for(const b of myBox.batters){stats.ab+=b.ab;stats.h+=b.h;stats.hr+=b.hr;}for(const p of myBox.pitchers){stats.k+=p.k;stats.outs+=p.outs;stats.earned+=p.earned;}}
 const r={id:match.id,opponentId:op.id,opponent:op.name,at:Date.now(),mode:matchMode(match.mode),result,rs:mine,ra:theirs,side,
   myClub:cleanName(myHome?detail.homeClub:detail.awayClub),opClub:cleanName(myHome?detail.awayClub:detail.homeClub),innings:count(detail.report?.innings||detail.innings),
   rated:!!match.rated,before,after,delta:after-before,opBefore:op.rating,opAfter:match.rated&&matchMode(match.mode)==='match'?ratedResult(op,{rating:before},result==='win'?'loss':result==='loss'?'win':'draw').rating:op.rating,myBox,opBox};
 st.results.unshift(r);st.results=st.results.slice(0,200);
 if(match.tournament){
  const v={...match.tournament,game:match.id,aScore:match.hostHome?hs:as,bScore:match.hostHome?as:hs};
  st.pending.push({...v,at:Date.now()});st.pending=st.pending.slice(-20);
 }
 persist();heartbeat();render();
 return {...r,w:stats.w,l:stats.l,d:stats.d};
}
// A lost account can be reconstructed from the surviving opponent's shared
// match history. The friend ID is a lookup, not a server-side backup. Never
// copy the other player's private profile, unrelated games or preferences.
const RECOVERY_TTL=180000,RECOVERY_MAX=2*1024*1024,RECOVERY_CHUNK=12000;
function recoveryRow(row,oldId){
 if(!row||!validId(row.id)||row.opponentId!==oldId||!Number.isFinite(row.at)||row.at<=0||row.at>8640000000000000||!['home','away'].includes(row.side)||!['win','loss','draw'].includes(row.result)||![row.rs,row.ra].every(v=>Number.isInteger(v)&&v>=0&&v<=999))return null;
 if(row.result!==(row.rs===row.ra?'draw':row.rs>row.ra?'win':'loss'))return null;
 const out={id:row.id,opponentId:oldId,opponent:cleanName(row.opponent),at:row.at,mode:matchMode(row.mode),result:row.result,rs:row.rs,ra:row.ra,side:row.side,myClub:cleanName(row.myClub),opClub:cleanName(row.opClub),innings:count(row.innings),rated:row.rated===true,myBox:box(row.myBox),opBox:box(row.opBox)};
 for(const k of ['before','after','opBefore','opAfter'])if(Number.isInteger(row[k])&&row[k]>=100&&row[k]<=4000)out[k]=row[k];
 if(Number.isInteger(row.delta)&&Math.abs(row.delta)<=32)out.delta=row.delta;
 return out;
}
function buildRecovery(st,oldId){
 if(!validId(oldId)||!validId(st?.id)||oldId===st.id)return null;
 const summary=playerRecords({[oldId]:st.byPlayer?.[oldId]})[oldId];
 if(!summary||summary.w+summary.l+summary.d===0)return null;
 const rows=[],seen=new Set();for(const row of st.results||[]){const r=recoveryRow(row,oldId);if(r&&!seen.has(r.id)){seen.add(r.id);rows.push(r);}}
 rows.sort((a,b)=>b.at-a.at);
 const payload={version:1,oldId,source:{id:st.id,name:cleanName(st.name)||defaultName(st.id)},name:cleanName(summary.name)||defaultName(oldId),summary,rows:rows.slice(0,200)};
 // Keep lifetime totals even if the retained detailed rows exceed the limit.
 while(JSON.stringify(payload).length>RECOVERY_MAX&&payload.rows.length)payload.rows.pop();
 return payload;
}
function recoveredProfile(payload,oldId){
 if(!payload||payload.version!==1||payload.oldId!==oldId||!validId(oldId)||!validId(payload.source?.id)||payload.source.id===oldId||!Array.isArray(payload.rows)||payload.rows.length>200)return null;
 const source={id:payload.source.id,name:cleanName(payload.source.name)||defaultName(payload.source.id)};
 const raw=payload.summary;
 if(!raw||!['w','l','d','rs','ra'].every(k=>Number.isSafeInteger(raw[k])&&raw[k]>=0&&raw[k]<=1000000))return null;
 const total=raw.w+raw.l+raw.d;if(!total||total>1000000)return null;
 const rows=[],ids=new Set();
 for(const item of payload.rows){const r=recoveryRow(item,oldId);if(!r||ids.has(r.id))return null;ids.add(r.id);rows.push(r);}
 rows.sort((a,b)=>b.at-a.at).reverse(); // newest-first log, reverse equal-time entries too
 const stats={...blank(),name:source.name,w:raw.l,l:raw.w,d:raw.d,rs:raw.ra,ra:raw.rs};
 let rated={rating:1500,games:0,w:0,l:0,d:0,streak:0};
 const counted={w:0,l:0,d:0,rs:0,ra:0};let ratingKnown=rows.length===total;
 const records=[];
 for(const r of rows){
  const result=r.result==='draw'?'draw':r.result==='win'?'loss':'win';
  counted[result==='win'?'w':result==='loss'?'l':'d']++;counted.rs+=r.ra;counted.ra+=r.rs;
  const myBox=r.opBox,opBox=r.myBox;
  if(myBox){stats.boxes++;for(const b of myBox.batters){stats.ab+=b.ab;stats.h+=b.h;stats.hr+=b.hr;}for(const p of myBox.pitchers){stats.k+=p.k;stats.outs+=p.outs;stats.earned+=p.earned;}}
  const before=rated.rating;
  if(r.rated&&r.mode==='match'){
   if(Number.isInteger(r.opBefore)&&Number.isInteger(r.opAfter)){
    if(ratingKnown&&before!==r.opBefore)ratingKnown=false;
    rated={...ratedResult(rated,{rating:r.before??1500},result),rating:r.opAfter};
   }else if(Number.isInteger(r.before)){
    const inferred=ratedResult(rated,{rating:r.before},result);
    // Verify the inverse rating change against the surviving result. The
    // reconstructed rating remains explicitly marked as estimated.
    if(Number.isInteger(r.delta)&&ratedResult({rating:r.before,games:0,w:0,l:0,d:0,streak:0},{rating:before},r.result).rating-r.before!==r.delta)ratingKnown=false;
    rated=inferred;
   }else{ratingKnown=false;rated=ratedResult(rated,{rating:1500},result);}
  }
  records.unshift({id:r.id,opponentId:source.id,opponent:source.name,at:r.at,mode:r.mode,result,rs:r.ra,ra:r.rs,side:r.side==='home'?'away':'home',myClub:r.opClub,opClub:r.myClub,innings:r.innings,rated:r.rated,before:r.rated?before:null,after:r.rated?rated.rating:null,delta:r.rated?rated.rating-before:null,myBox,opBox,recovered:true,ratingApproximate:r.rated&&(!Number.isInteger(r.opBefore)||!Number.isInteger(r.opAfter))});
 }
 if(['w','l','d','rs','ra'].some(k=>counted[k]>stats[k]))return null;
 const complete=records.length===total&&['w','l','d','rs','ra'].every(k=>counted[k]===stats[k]);
 ratingKnown=ratingKnown&&complete;
 if(!ratingKnown){for(const r of records)if(r.rated){r.before=null;r.after=null;r.delta=null;r.ratingApproximate=true;}}
 return {id:oldId,name:cleanName(payload.name)||defaultName(oldId),nameSet:true,...rated,rating:ratingKnown?rated.rating:1500,streak:ratingKnown?rated.streak:0,friends:[source],seen:records.map(r=>r.id),pending:[],byPlayer:{[source.id]:stats},results:records,recovery:{source:source.id,at:Date.now(),total,rows:records.length,boxes:stats.boxes,rating:ratingKnown?'estimated':'unavailable'}};
}
function legacyRecovery(next){
 const out={byOpponent:{},history:[]};
 for(const r of [...next.results].reverse()){
  const label=r.opClub||r.opponent, key='recovered:'+label;
  const summary=out.byOpponent[key]||(out.byOpponent[key]={w:0,l:0,d:0,streak:0});
  if(r.result==='draw')summary.d++;else if(r.result==='win'){summary.w++;summary.streak=summary.streak>0?summary.streak+1:1;}else{summary.l++;summary.streak=summary.streak<0?summary.streak-1:-1;}
  out.history.unshift({at:new Date(r.at).toISOString(),opp:key,oppName:label,hs:r.side==='home'?r.rs:r.ra,as:r.side==='away'?r.rs:r.ra,result:r.result});
 }
 out.history=out.history.slice(0,20);return out;
}

// Discovery leader election. Snapshot replicated to connected clients for best-effort migration.
let peer=null,link=null,leader=false,opening=false,generation=0,started=false,retry=null,timer=null,snapshot={members:[],rooms:[],tournaments:[]},status='idle',room=null;
let members=new Map(),connections=new Map(),tournaments=[],broadcastTimer=null,lastSnapshot=0,retryDelay=1200;
let root=null,handlers=null,tab='rooms',watchSession=null,watchFrame=null,watchStatus='',watchCode='',message='';
// The directory relays a small lookup only. The surviving player approves
// sending just their shared games over a separate reliable peer channel.
let recoveryPending=null,recoveryPreview=null;
const recoveryOffers=new Map(),recoveryHandled=new Map();
const peerIdOk=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const freshForRecovery=st=>!st.results.length&&!st.games&&!Object.values(st.byPlayer).some(r=>r.w+r.l+r.d>0);
function recoveryMessage(m){
 if(!m||m.type!=='restore-request'||!validId(m.request)||!validId(m.oldId)||!validId(m.requester)||!peerIdOk(m.peerId)||m.oldId===profile().id||m.requester===profile().id||room)return;
 for(const [id,at] of recoveryHandled)if(Date.now()-at>RECOVERY_TTL)recoveryHandled.delete(id);
 if(recoveryHandled.has(m.request))return;
 const payload=buildRecovery(state(),m.oldId);if(!payload)return;
 recoveryOffers.set(m.request,{request:m.request,oldId:m.oldId,requester:m.requester,requesterName:cleanName(m.requesterName),peerId:m.peerId,at:Date.now(),payload});
 while(recoveryOffers.size>5)recoveryOffers.delete(recoveryOffers.keys().next().value);
 render(true);
}
function openRecovery(){
 if(!hasName())setName('引き継ぎ');
 tab='friends';detailFriend=null;render(true);
}
function requestRecovery(value){
 const oldId=String(value||'').trim().toLowerCase();
 if(!validId(oldId)||oldId===profile().id){message='消す前の20桁のフレンドコードを入力してください';return false;}
 if(!freshForRecovery(state())){message='現在の戦績を保護するため、戦績がない状態で引き継いでください';return false;}
 if(room||status!=='ready'||!peer){message='試合を終了してロビーに接続してください';return false;}
 if(snapshot.members.some(p=>p.id===oldId)){message='旧コードの端末が現在オンラインです。先に退出してください';return false;}
 const request=token();recoveryPending={request,oldId,at:Date.now()};recoveryPreview=null;
 if(!transmit({type:'restore-find',oldId,request})){recoveryPending=null;message='ロビーに再接続してください';return false;}
 message='対戦相手に引き継ぎを依頼しました。相手がオンラインで「送る」を押すまでお待ちください。';
 for(const delay of [2500,6000])setTimeout(()=>{if(recoveryPending?.request===request&&!recoveryPreview)transmit({type:'restore-find',oldId,request});},delay);
 setTimeout(()=>{if(recoveryPending?.request===request&&!recoveryPreview){recoveryPending=null;message='引き継ぎ元が見つからないか、応答がありません。相手がロビーにいる状態で再度お試しください。';render(true);}},RECOVERY_TTL);
 return true;
}
function relayRecoveryLookup(id,entry,m){
 if(!validId(m.oldId)||!validId(m.request)||m.oldId===id||entry.room||members.has(m.oldId))return;
 if(entry.recoveryAt&&Date.now()-entry.recoveryAt<1500)return;
 const peerId=entry.conn?.peer||peer?.id;if(!peerIdOk(peerId))return;
 entry.recoveryAt=Date.now();const request={type:'restore-request',oldId:m.oldId,request:m.request,requester:id,requesterName:entry.profile.name,peerId};
 for(const [target,e] of members){if(target===id||e.room)continue;if(e.conn)safeSend(e.conn,request);else recoveryMessage(request);}
}
function sendRecovery(request){
 const offer=recoveryOffers.get(request);if(!offer||Date.now()-offer.at>RECOVERY_TTL||!peer||room){message='引き継ぎ依頼の期限が切れました';return;}
 recoveryOffers.delete(request);recoveryHandled.set(request,Date.now());
 const payload=JSON.stringify(offer.payload),chunks=[];for(let i=0;i<payload.length;i+=RECOVERY_CHUNK)chunks.push(payload.slice(i,i+RECOVERY_CHUNK));
 let c;try{c=peer.connect(offer.peerId,{reliable:true,metadata:{restore:428,request:offer.request,oldId:offer.oldId,donor:profile().id}});}catch{message='引き継ぎ先に接続できません';return;}
 let closed=false,timer=null,part=0;const end=()=>{closed=true;clearTimeout(timer);};
 const fail=()=>{if(closed)return;end();message='引き継ぎデータを送信できませんでした。再度依頼してください。';try{c.close();}catch{}render(true);};
 timer=setTimeout(fail,RECOVERY_TTL);
 c.on('error',fail);c.on('close',()=>{if(!closed)fail();});
 c.on('data',m=>{if(m?.type==='restore-ack'&&m.request===request){end();message='引き継ぎデータを送りました。';try{c.close();}catch{}render(true);}});
 c.on('open',()=>{
  message='引き継ぎデータを送信中…';render(true);
  const step=()=>{if(closed)return;if(!c.open){fail();return;}if(c.bufferSize||c.dataChannel?.bufferedAmount>65536){setTimeout(step,60);return;}
   if(part>=chunks.length)return;
   try{c.send({type:'restore-part',request,i:part,n:chunks.length,data:chunks[part]});part++;}catch{fail();return;}
   if(part<chunks.length)setTimeout(step,12);
  };step();
 });
}
function acceptRecoveryChannel(c){
 const m=c.metadata,pending=recoveryPending;
 if(!pending||Date.now()-pending.at>RECOVERY_TTL||m?.restore!==428||m.request!==pending.request||m.oldId!==pending.oldId||!validId(m.donor)||m.donor===profile().id||recoveryPreview||room){try{c.close();}catch{}return;}
 let parts=[],size=0,n=0,closed=false;
 const end=()=>{closed=true;clearTimeout(timeout);};
 const timeout=setTimeout(()=>{end();try{c.close();}catch{}},RECOVERY_TTL);
 c.on('error',end);c.on('close',end);
 c.on('data',part=>{
  if(closed||recoveryPending!==pending||part?.type!=='restore-part'||part.request!==pending.request||part.i!==parts.length||!Number.isInteger(part.n)||part.n<1||part.n>Math.ceil(RECOVERY_MAX/RECOVERY_CHUNK)||typeof part.data!=='string'||part.data.length>RECOVERY_CHUNK||n&&n!==part.n){end();try{c.close();}catch{}return;}
  n=part.n;size+=part.data.length;if(size>RECOVERY_MAX){end();try{c.close();}catch{}return;}parts.push(part.data);if(parts.length!==n)return;
  try{const data=JSON.parse(parts.join(''));if(data.source?.id!==m.donor)throw Error('source');const next=recoveredProfile(data,pending.oldId);if(!next)throw Error('history');
   recoveryPreview=next;message='対戦履歴を受信しました。内容を確認して「引き継ぐ」を押してください。';tab='friends';detailFriend=null;
   c.send({type:'restore-ack',request:pending.request});end();render(true);
  }catch{end();message='引き継ぎデータを確認できませんでした';render(true);try{c.close();}catch{}}
 });
}
function applyRecovery(){
 const next=recoveryPreview;if(!next||room||!freshForRecovery(state())||snapshot.members.some(p=>p.id===next.id)){message='現在のデータまたは接続状態を確認してください';return false;}
 try{
  // Preserve a snapshot of the fresh local identity before replacement.
  const before=localStorage.getItem(KEY);if(before)localStorage.setItem(KEY+'.before-recovery',before);
  localStorage.setItem(KEY,JSON.stringify(next));
 }catch{message='端末に保存できませんでした。現在のデータは変更していません。';return false;}
 try{const legacy=JSON.parse(localStorage.getItem('nightball.online')||'null');if(!legacy?.history?.length&&!Object.keys(legacy?.byOpponent||{}).length)localStorage.setItem('nightball.online',JSON.stringify(legacyRecovery(next)));}catch{}
 memory=next;recoveryPreview=null;recoveryPending=null;recoveryOffers.clear();stop();message='引き継ぎました。旧フレンドコードと対戦成績を確認してください。';tab='friends';detailFriend=null;start();render(true);handlers?.restored?.();return true;
}
function recoveryPanel(){
 let out='<section class="cl-recovery"><h3>データ引き継ぎ</h3><p class="cl-hint">以前のフレンドコードで、対戦相手に残っている共同の試合履歴を復元できます。相手もロビーを開いてください。</p><div class="cl-inline"><input id="cl-restore-code" placeholder="消す前のフレンドコード" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false">'+button('引き継ぎ依頼','restore-find','','primary',status!=='ready')+'</div>';
 if(recoveryPending&&!recoveryPreview)out+='<p class="cl-hint">引き継ぎ元の応答待ち：'+esc(recoveryPending.oldId)+'</p>'+button('取消','restore-cancel');
 if(recoveryPreview){const r=recoveryPreview.recovery;out+='<div class="cl-next"><b>'+esc(recoveryPreview.name)+'：'+r.total+'試合の通算戦績</b><small>詳細 '+r.rows+'試合 / 個人成績 '+r.boxes+'試合分。レート：'+(r.rating==='estimated'?'推定値':'未復元（暫定1500）')+'</small>'+button('引き継ぐ','restore-apply','','primary')+button('取消','restore-cancel')+'</div>';}
 return out+'<p class="cl-hint">双方の保存データが消えている場合や、元の端末が保存していなかった試合は復元できません。</p></section>';
}
function recoveryNotices(){
 const now=Date.now();for(const [id,o] of recoveryOffers)if(now-o.at>RECOVERY_TTL)recoveryOffers.delete(id);
 return [...recoveryOffers.values()].map(o=>'<section class="cl-recovery cl-next"><b>戦績引き継ぎの依頼</b><small>'+esc(o.requesterName||o.requester)+' さんが旧コード '+esc(o.oldId)+' の復元を依頼しています。共同の試合履歴だけを送ります。</small><div class="cl-actions">'+button('送る','restore-send',o.request,'primary')+button('送らない','restore-decline',o.request)+'</div></section>').join('');
}

function setStatus(s){status=s;render();}
function safeSend(c,v){try{if(c?.open&&!c.bufferSize&&!(c.dataChannel?.bufferedAmount>65536)){c.send(v);return true;}}catch{}return false;}
function cancelNetwork(){
 generation++;clearTimeout(retry);retry=null;clearTimeout(timer);timer=null;clearTimeout(broadcastTimer);broadcastTimer=null;
 const old=peer;peer=null;link=null;leader=false;opening=false;connections.clear();members.clear();
 try{old?.destroy();}catch{}
}
function scheduleRetry(){
 if(!started||retry)return;
 setStatus('retry');retry=setTimeout(()=>{retry=null;connect();},retryDelay+Math.random()*800);
 retryDelay=Math.min(12000,retryDelay*1.5);
}
function fail(gen){if(gen!==generation)return;cancelNetwork();scheduleRetry();}
async function connect(){
 if(!started||opening||peer)return;
 opening=true;const gen=++generation;setStatus('connecting');
 try{
  await G.NightOnline.loadPeer();const options=await G.NightOnline.peerOptions();
  if(gen!==generation||!started)return;
  const attempt=(isLeader)=>{
   if(gen!==generation||!started)return;
   let p;try{p=isLeader?new G.Peer(HUB,options):new G.Peer(options);}catch{fail(gen);return;}
   peer=p;leader=isLeader;let opened=false,timeout=setTimeout(()=>{if(peer===p&&!opened)fail(gen);},10000);
   p.on('error',e=>{
    if(peer!==p||gen!==generation)return;clearTimeout(timeout);
    if(isLeader&&!opened&&e?.type==='unavailable-id'){peer=null;try{p.destroy();}catch{}attempt(false);return;}
    fail(gen);
   });
   p.on('disconnected',()=>{if(peer===p)fail(gen);});
   p.on('close',()=>{if(peer===p)fail(gen);});
   p.on('open',()=>{
    if(peer!==p||gen!==generation)return;clearTimeout(timeout);opened=true;opening=false;
    if(isLeader){
     // A departed leader may be replaced by a browser that saw its last snapshot.
     tournaments=JSON.parse(JSON.stringify(snapshot.tournaments||[])).filter(c=>c.at>Date.now()-8*3600000).slice(0,10);
     ready();return;
    }
    let c;try{c=p.connect(HUB,{reliable:true,metadata:{community:274}});}catch{fail(gen);return;}
    link=c;const wait=setTimeout(()=>{if(link===c&&status!=='ready')fail(gen);},9000);
    c.on('open',()=>{if(link===c){clearTimeout(wait);ready();}});
    c.on('data',m=>{if(link!==c)return;if(m?.type==='restore-request'){recoveryMessage(m);return;}if(m?.type!=='snapshot'||!Array.isArray(m.members)||!Array.isArray(m.rooms)||!Array.isArray(m.tournaments))return;lastSnapshot=Date.now();snapshot={members:m.members.slice(0,MAX_PEERS).map(safeProfile).filter(Boolean),rooms:m.rooms.slice(0,MAX_PEERS).map(r=>{const p=safeProfile({id:r.owner,name:r.host});return p?safeRoom(r,p):null;}).filter(Boolean),tournaments:m.tournaments.slice(0,10).map(safeTournament).filter(Boolean)};render();});
    c.on('close',()=>{if(link===c){clearTimeout(wait);fail(gen);}});
    c.on('error',()=>{if(link===c){clearTimeout(wait);fail(gen);}});
   });
   p.on('connection',c=>{if(peer===p&&c.metadata?.restore===428)acceptRecoveryChannel(c);});
   if(isLeader)p.on('connection',c=>{
    if(c.metadata?.restore===428)return;
    if(peer!==p||c.metadata?.community!==274||connections.size>=MAX_PEERS){try{c.close();}catch{}return;}
    connections.set(c,null);let idle=setTimeout(()=>{if(!connections.get(c))try{c.close();}catch{}},10000);
    c.on('data',m=>{if(peer!==p||!connections.has(c))return;receive(c,m);});
    const gone=()=>{clearTimeout(idle);const id=connections.get(c);connections.delete(c);if(id&&members.get(id)?.conn===c)members.delete(id);queueBroadcast();};
    c.on('close',gone);c.on('error',gone);
   });
  };
  attempt(true);
 }catch{fail(gen);}
}
function ready(){retryDelay=1200;lastSnapshot=Date.now();setStatus('ready');heartbeat();clearTimeout(timer);timer=setTimeout(pulse,8500);}
function start(){if(started||!hasName())return;started=true;connect();}
function pulse(){
 if(!started||status!=='ready')return;
 if(!leader&&Date.now()-lastSnapshot>30000){fail(generation);return;}
 heartbeat();timer=setTimeout(pulse,8500);
}
function setRoom(v){const old=JSON.stringify(room);room=v||null;if(room)start();if(old!==JSON.stringify(room))heartbeat();}
function transmit(v){
 if(status!=='ready')return false;
 if(leader){receive(null,v);return true;}return safeSend(link,v);
}
function heartbeat(){
 if(status!=='ready')return;
 transmit({type:'hello',profile:profile(),room});
 const st=state();
 for(const v of st.pending)transmit({type:'report',...v});
}
function receive(c,m){
 if(!m||typeof m!=='object')return;
 if(m.type==='hello'){
  const p=safeProfile(m.profile);if(!p)return;
  if(c){const prev=connections.get(c);if(prev&&prev!==p.id)return;if(members.has(p.id)&&members.get(p.id).conn!==c)return;connections.set(c,p.id);}
  else if(p.id!==profile().id)return;
  members.set(p.id,{profile:p,room:safeRoom(m.room,p),at:Date.now(),conn:c});queueBroadcast();return;
 }
 const id=c?connections.get(c):profile().id,entry=members.get(id);if(!entry||entry.conn!==c)return;
 if(m.type==='restore-find'){relayRecoveryLookup(id,entry,m);return;}
 const active=()=>tournaments.some(x=>x.status!=='done'&&x.players.some(p=>p.id===id));
 let cup=tournaments.find(x=>x.id===m.tournament);
 if(m.type==='create'&&!active()&&tournaments.filter(x=>x.status!=='done').length<8){
  tournaments=tournaments.filter(x=>x.status!=='done'||x.at>Date.now()-3600000).slice(-9);
  tournaments.push(newTournament(entry.profile,m.title,m.size));queueBroadcast();return;
 }
 if(m.type==='join'&&cup&&!active()){enroll(cup,entry.profile);queueBroadcast();return;}
 if(m.type==='leave'&&cup?.status==='open'){cup.players=cup.players.filter(p=>p.id!==id);if(!cup.players.length)tournaments=tournaments.filter(x=>x!==cup);else if(cup.owner===id)cup.owner=cup.players[0].id;queueBroadcast();return;}
 if(m.type==='start'&&cup?.owner===id){drawBracket(cup);queueBroadcast();return;}
 if(m.type==='cancel'&&cup?.owner===id&&cup.status!=='done'){tournaments=tournaments.filter(x=>x!==cup);queueBroadcast();return;}
 if(m.type==='report'&&cup&&reportTournament(cup,id,m)){queueBroadcast();return;}
}
function queueBroadcast(){if(!leader||broadcastTimer)return;broadcastTimer=setTimeout(()=>{broadcastTimer=null;if(!leader)return;broadcast();},300);}
function broadcast(){
 const now=Date.now();for(const [id,e]of members)if(now-e.at>TTL){members.delete(id);try{e.conn?.close();}catch{}}
 tournaments=tournaments.filter(c=>c.at>now-8*3600000).slice(-10);
 for(const c of tournaments)if(c.status!=='done'&&!members.has(c.owner)){const active=c.players.find(p=>members.has(p.id));if(active)c.owner=active.id;}
 const list=[...members.values()];snapshot={members:list.map(e=>e.profile),rooms:list.map(e=>e.room).filter(Boolean),tournaments:JSON.parse(JSON.stringify(tournaments))};
 for(const c of connections.keys())safeSend(c,{type:'snapshot',...snapshot});
 lastSnapshot=now;render();
}
function resolvePending(){
 const st=state(),before=st.pending.length;
 st.pending=st.pending.filter(v=>{if(!Number.isFinite(v.at)||v.at<Date.now()-8*3600000)return false;const c=snapshot.tournaments.find(x=>x.id===v.tournament),m=c?.matches?.find(x=>x.id===v.fixture);return !(m&&(m.lastGame===v.game||m.finished?.includes(v.game)||m.winner));});
 if(st.pending.length!==before)persist();
}
function leaveIfIdle(){if(!room&&!state().pending.length&&!snapshot.tournaments.some(c=>c.status!=='done'&&c.players.some(p=>p.id===profile().id)))stop();}
function stop(){started=false;cancelNetwork();status='idle';room=null;snapshot={members:[],rooms:[],tournaments:[]};}
function addFriend(id){const st=state();if(!validId(id)||id===st.id||st.friends.some(f=>f.id===id)||st.friends.length>=100)return false;const p=snapshot.members.find(p=>p.id===id);st.friends.push({id,name:p?.name||'Player-'+id.slice(-5)});persist();return true;}
function removeFriend(id){const st=state();st.friends=st.friends.filter(f=>f.id!==id);persist();}
function findAssignmentFor(code){for(const c of snapshot.tournaments){const a=assignment(c,profile().id);if(a?.code===code)return a;}return null;}
// Lightweight spectator canvas (separate connection, no control input).
function fieldFrame(g){
 if(!g)return null;const f=g.field;
 const coord=p=>[Math.round(Math.max(-180,Math.min(180,Number(p?.x)||0))*10)/10,Math.round(Math.max(-180,Math.min(180,Number(p?.y)||0))*10)/10];
 return {home:cleanName(g.teams?.home?.name),away:cleanName(g.teams?.away?.name),hs:int(g.homeScore,0,999),as:int(g.awayScore,0,999),inning:int(g.inning,1,999),half:g.half==='top'?'top':'bottom',outs:int(g.outs,0,3),balls:int(g.balls,0,4),strikes:int(g.strikes,0,3),bases:Array.from(g.bases||[]).slice(0,3).map(Boolean),phase:cleanName(g.phase),batter:cleanName(g.batter?.name),pitcher:cleanName(g.pitcher?.name),last:cleanName(g.lastPitch?.name),speed:int(Math.round(g.lastPitch?.speed||0),0,250),ball:f?.ball?coord(f.ball):null,fielders:Array.from(f?.fielders||[]).slice(0,9).map(coord),runners:Array.from(f?.runners||[]).filter(r=>!r.out&&!r.scored).slice(0,4).map(coord),ended:g.phase==='ended',paused:!!g.paused};
}
function fieldSVG(f){
 const pos=(p,color,r)=>'<circle cx="'+(140+Math.max(-140,Math.min(140,+p[0]||0))*.82)+'" cy="'+(180-Math.max(-12,Math.min(170,+p[1]||0))*.82)+'" r="'+r+'" fill="'+color+'" stroke="#172f37" stroke-width="1"/>';
 return '<svg class="cl-field" viewBox="0 0 280 205" role="img" aria-label="'+t('フィールドの実況表示')+'"><path d="M140 180L25 65Q140 -35 255 65Z" fill="#32784a" stroke="#a9dc99" stroke-width="2"/><path d="M140 180L164 156L140 132L116 156Z" fill="#ba8a59"/><path d="M140 180L25 65M140 180L255 65" stroke="#fff" stroke-opacity=".7"/><circle cx="140" cy="165" r="4" fill="#c99965"/>'+[[164,156],[140,132],[116,156]].map(([x,y],i)=>'<rect x="'+(x-3.5)+'" y="'+(y-3.5)+'" transform="rotate(45 '+x+' '+y+')" width="7" height="7" fill="'+(f.bases?.[i]?'#ffdc65':'#fff')+'"/>').join('')+(Array.isArray(f.fielders)?f.fielders.slice(0,9).filter(Array.isArray).map(p=>pos(p,'#69b8ff',4)).join(''):'')+(Array.isArray(f.runners)?f.runners.slice(0,4).filter(Array.isArray).map(p=>pos(p,'#ffb751',4)).join(''):'')+(Array.isArray(f.ball)?pos(f.ball,'#fff',3):'')+'</svg>';
}
function endWatch(){const old=watchSession;watchSession=null;watchCode='';watchFrame=null;watchStatus='';try{old?.destroy();}catch{}}
async function observe(code){
 if(!validCode(code))return;
 endWatch();watchCode=code;watchStatus='connecting';tab='watch';render(true);
 try{
  const s=await G.NightOnline.watch(code,{onData:m=>{if(watchCode!==code||m?.t!=='spectate-frame'||!m.frame)return;watchFrame=m.frame;watchStatus='ready';render(true);},onOpen:()=>{if(watchCode===code){watchStatus='ready';render(true);}},onClose:()=>{if(watchCode===code){watchStatus='closed';render(true);}},onError:()=>{if(watchCode===code){watchStatus='closed';render(true);}}});
  if(watchCode!==code){s.destroy();return;}watchSession=s;
 }catch{if(watchCode===code){watchStatus='closed';render(true);}}
}
function button(label,action,id='',kind='',disabled=false){return '<button type="button" class="cl-btn '+kind+'" data-cl-action="'+action+'" data-id="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+t(label)+'</button>';}
function empty(s){return '<p class="cl-empty">'+t(s)+'</p>';}
function roomRow(r){
 const friend=state().friends.some(f=>f.id===r.owner);
 return '<article class="cl-row"><div><b>'+esc(r.host)+(friend?' ★':'')+'</b><small>'+esc(r.club)+' · '+(r.mode==='draft'?'ドラフト · '+r.innings+t('回'):r.mode==='derby'?'HR':r.mode==='board'?t('リアル野球盤')+' · '+r.innings+t('回'):r.innings+t('回'))+' · '+t(r.status==='playing'?'試合中':r.status==='full'?'準備中':'募集中')+(r.rated?' · '+t('レート対象'):'')+'</small></div><div>'+ (r.status==='waiting'?button('参加','join-room',r.code,'primary'):r.watch&&r.status==='playing'?button('観戦','watch',r.code,'primary'):t('対戦中'))+'</div></article>';
}
function renderRooms(){
 const rooms=snapshot.rooms.filter(r=>r.owner!==profile().id);
 return '<div class="cl-actions">'+button('公開ルーム作成','host-public','','primary')+'<button type="button" class="cl-btn" data-action="online-host">'+t('非公開ルーム作成')+'</button>'+'</div><p class="cl-hint">'+t('公開ルームは一覧に載り、通常対戦は観戦可能です。非公開ルームは合言葉のみ。')+'</p><h3>'+t('対戦ルーム')+' <span>'+rooms.length+'</span></h3>'+(rooms.length?rooms.map(roomRow).join(''):empty(status==='ready'?'公開ルームはまだありません':'接続を確認しています'))+'<h3>'+t('合言葉で参加')+'</h3><div class="cl-inline"><input id="online-code-input" class="online-code-input" placeholder="'+t('合言葉を入力')+'" maxlength="8" autocomplete="off"><button class="cl-btn primary" data-action="online-join">'+t('参加')+'</button>'+'</div>';
}
let detailFriend=null;
function resultHTML(r){
 const label=r.result==='win'?'勝利':r.result==='loss'?'敗戦':'引分',date=new Date(r.at);
 const table=(b,pitch)=>!b?'':(''+(pitch?b.pitchers:b.batters).map(p=>'<div class="cl-history-player"><b>'+esc(p.name)+'</b><span>'+(pitch?Math.floor(p.outs/3)+'.'+p.outs%3+'回 / '+p.k+'K / '+p.runs+'失点':p.ab+'打数 '+p.h+'安打 '+p.hr+'本塁打 '+p.rbi+'打点')+'</span></div>').join(''));
 const boxHTML=(b,name)=>b?'<h4>'+esc(name)+'</h4><p class="cl-hint">イニング別：'+b.line.map(x=>x??'－').join(' | ')+'</p>'+table(b,false)+table(b,true):'';
 return '<details class="cl-history"><summary><b>'+label+' '+r.rs+' — '+r.ra+'</b><span>'+esc(r.myClub||'—')+' vs '+esc(r.opClub||'—')+' · '+(r.mode==='draft'?'ドラフト':r.mode==='board'?'野球盤':r.mode==='variety'?'バラエティ':r.mode==='derby'?'HR':'通常')+' · '+(r.innings?r.innings+'回 · ':'')+esc(Number.isFinite(date.getTime())?date.toLocaleString('ja-JP'):'')+'</span></summary><p class="cl-hint">'+(r.rated?(r.before==null||r.after==null?'レート未取得':(r.ratingApproximate?'推定レート ':'レート ')+r.before+' → '+r.after+' ('+(r.delta>=0?'+':'')+r.delta+')'):'レート対象外')+'</p>'+boxHTML(r.myBox,r.myClub)+boxHTML(r.opBox,r.opClub)+(r.myBox?'':'<p class="cl-hint">個人成績なし</p>')+'</details>';
}
function renderFriendDetail(id){
 const {summary:s,history}=friendRecord(id),name=state().friends.find(f=>f.id===id)?.name||s.name||defaultName(id),games=s.w+s.l+s.d;
 return button('フレンド一覧へ戻る','friend-back')+'<h3>'+esc(name)+' との対戦成績</h3><div class="cl-rating"><div><small>通算 '+games+'試合</small><strong>'+s.w+'勝 '+s.l+'敗 '+s.d+'分</strong></div><div><small>勝率（引分除く）</small><b>'+(s.w+s.l?(100*s.w/(s.w+s.l)).toFixed(1)+'%':'—')+'</b></div></div><div class="cl-history-stats"><span>得点 / 失点 <b>'+s.rs+' / '+s.ra+'</b></span><span>打率 <b>'+(s.ab?(s.h/s.ab).toFixed(3):'—')+'</b></span><span>本塁打 <b>'+s.hr+'</b></span><span>奪三振 <b>'+s.k+'</b></span><span>防御率 <b>'+(s.outs?(s.earned*27/s.outs).toFixed(2):'—')+'</b></span></div>'+(state().recovery?.source===id?'<p class="cl-hint">引き継ぎ：通算 '+games+'試合、詳細 '+history.length+'試合、個人成績 '+s.boxes+'試合分。</p>':'')+'<h3>試合履歴</h3>'+(history.length?history.map(resultHTML).join(''):empty('まだこのプレイヤーとの対戦履歴はありません'));
}
function renderFriends(){
 if(detailFriend)return renderFriendDetail(detailFriend);
 const me=state(),onlineMap=new Map(snapshot.members.map(p=>[p.id,p]));
 const list=me.friends.map(f=>{const p=onlineMap.get(f.id),r=snapshot.rooms.find(r=>r.owner===f.id);return '<article class="cl-row"><div><b>'+esc(p?.name||f.name)+'</b><small>'+t(p?'オンライン':'オフライン')+' · '+esc(f.id)+'</small></div><div class="cl-actions">'+(r&&r.status==='waiting'?button('参加','join-room',r.code,'primary'):r?.watch&&r.status==='playing'?button('観戦','watch',r.code,'primary'):'') +button('戦績','friend-detail',f.id)+button('解除','remove-friend',f.id)+'</div></article>';}).join('');
 const others=snapshot.members.filter(p=>p.id!==me.id&&!me.friends.some(f=>f.id===p.id));
 return '<div class="cl-id"><small>'+t('あなたのフレンドコード')+'</small><b>'+esc(me.id)+'</b>'+button('コピー','copy-id')+'</div><div class="cl-inline"><input id="cl-friend" placeholder="'+t('フレンドコード')+'" maxlength="20" autocomplete="off">'+button('登録','add-by-code','','primary')+'</div>'+recoveryPanel()+'<h3>'+t('フレンド')+'</h3>'+(list||empty('フレンドがいません'))+'<h3>'+t('オンラインのプレイヤー')+'</h3>'+(others.length?others.map(p=>'<article class="cl-row"><div><b>'+esc(p.name)+'</b><small>'+esc(p.id)+'</small></div>'+button('登録','add-friend',p.id)+'</article>').join(''):empty('他のプレイヤーはまだいません'));
}
function renderRanking(){
 const me=profile(),rows=[...snapshot.members];if(!rows.some(p=>p.id===me.id))rows.push(me);
 rows.sort((a,b)=>b.rating-a.rating||b.games-a.games||a.id.localeCompare(b.id));
 return '<div class="cl-rating"><div><small>'+t('あなたのレート')+'</small><strong>'+me.rating+'</strong>'+(state().recovery?'<small>'+t(state().recovery.rating==='estimated'?'推定レート':'暫定レート')+'</small>':'')+'</div><div><small>'+t('勝 / 敗 / 分')+'</small><b>'+me.w+' / '+me.l+' / '+me.d+'</b><small>'+t('連勝')+' '+Math.max(0,me.streak)+'</small></div></div><p class="cl-hint">'+t('公開・非公開・フレンドの通常対戦のEloレート。戦績は端末に保存されます。ランキングは現在接続中のプレイヤーのみで、公式の認証付きランキングではありません。')+'</p><h3>'+t('オンラインランキング')+'</h3>'+rows.map((p,i)=>'<article class="cl-row"><div><b>'+ (i+1)+'. '+esc(p.name)+(p.id===me.id?' (YOU)':'')+'</b><small>'+p.w+' W · '+p.l+' L · '+p.d+' D</small></div><strong>'+p.rating+'</strong></article>').join('');
}
function renderCups(){
 const me=profile().id,cups=snapshot.tournaments;
 let out='<p class="cl-hint">'+t('4人または8人の勝ち抜き戦。両者の結果が一致した場合だけ勝者を確定。引き分けは再戦です。')+'</p><div class="cl-inline"><input id="cl-cup-name" maxlength="24" placeholder="'+t('大会名')+'"><select id="cl-cup-size"><option value="4">4'+t('人')+'</option><option value="8">8'+t('人')+'</option></select>'+button('大会作成','create-cup','','primary',status!=='ready')+'</div>';
 for(const c of cups){
  if(!c||!Array.isArray(c.players)||!Array.isArray(c.matches)||!validId(c.id))continue;
  const joined=c.players.some(p=>p.id===me),name=id=>esc(c.players.find(p=>p.id===id)?.name||'—'),mine=assignment(c,me);
  out+='<section class="cl-cup"><div class="cl-row"><div><b>'+esc(c.title)+'</b><small>'+c.players.length+' / '+c.size+' · '+t(c.status==='open'?'募集中':c.status==='done'?'終了':'開催中')+'</small></div>'+(c.status==='open'?(joined?button('退出','leave-cup',c.id):button('参加','join-cup',c.id,'primary')):'')+'</div>';
  if(c.status==='open')out+='<div class="cl-entrants">'+c.players.map(p=>'<span>'+esc(p.name)+'</span>').join('')+'</div>'+(c.owner===me?button('抽選・開始','start-cup',c.id,'primary',c.players.length!==c.size):'');
  else{
   if(c.champion)out+='<p class="cl-win">🏆 '+name(c.champion)+'</p>';
   for(const round of [...new Set(c.matches.map(m=>m.round))])out+='<div class="cl-round"><small>'+t(round===Math.log2(c.size)-1?'決勝':round===Math.log2(c.size)-2?'準決勝':'1回戦')+'</small>'+c.matches.filter(m=>m.round===round).map(m=>'<div class="cl-bracket"><div class="'+(m.winner===m.a?'winner':'')+'">'+name(m.a)+' <b>'+(m.score?.[0]??'—')+'</b></div><div class="'+(m.winner===m.b?'winner':'')+'">'+name(m.b)+' <b>'+(m.score?.[1]??'—')+'</b></div>'+(m.draws&&!m.winner?'<small>'+t('引き分け・再戦')+'</small>':'')+'</div>').join('')+'</div>';
   if(mine)out+='<div class="cl-next"><b>'+t('あなたの次の試合')+'</b><small>'+name(mine.a)+' vs '+name(mine.b)+'</small>'+button(me===mine.a?'試合ルームを開く':'試合に参加','cup-match',mine.code,'primary')+'</div>';
  }
  if(c.owner===me&&c.status!=='done')out+=button('大会中止','cancel-cup',c.id);
  out+='</section>';
 }
 return out+(cups.length?'':empty('開催中の大会はありません'));
}
function renderWatch(){
 const f=watchFrame;return '<div class="cl-watch-head">'+button('観戦終了','watch-exit')+'<b>'+t('LIVE 観戦')+' · '+esc(watchCode)+'</b></div>'+(watchStatus==='closed'?empty('観戦接続が切れました'):'')+(!f?empty(watchStatus==='connecting'?'観戦に接続中':'試合の開始を待っています'):'<div class="cl-score"><div><small>'+esc(f.away)+'</small><strong>'+int(f.as,0,999)+'</strong></div><div><span>'+int(f.inning,1,999)+t('回')+' '+t(f.half==='top'?'表':'裏')+'</span><b>VS</b><small>'+t(f.ended?'試合終了':f.paused?'一時停止':'試合中')+'</small></div><div><small>'+esc(f.home)+'</small><strong>'+int(f.hs,0,999)+'</strong></div></div>'+fieldSVG(f)+'<div class="cl-count"><b>B '+int(f.balls,0,4)+'</b><b>S '+int(f.strikes,0,3)+'</b><b>O '+int(f.outs,0,3)+'</b></div><div class="cl-row"><div><small>'+t('打者')+'</small><b>'+esc(f.batter)+'</b></div><div><small>'+t('投手')+'</small><b>'+esc(f.pitcher)+'</b></div></div><p class="cl-hint">'+esc(f.last)+(f.speed?' · '+int(f.speed,0,250)+' km/h':'')+'</p>')+'<p class="cl-hint">'+t('観戦専用・2D実況。試合操作には影響しません。')+'</p>';
}
function render(force=false){
 resolvePending();
 if(!root?.isConnected)return;
 if(!force&&root.contains(document.activeElement)&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))return;
 const code=root.querySelector('#online-code-input')?.value||handlers?.invite||'';
 const tabs=[['rooms','ルーム'],['friends','フレンド'],['cups','大会'],['ranking','ランキング']];
 root.innerHTML='<section class="cl-shell"><header class="cl-header"><span>'+t('ONLINE COMMUNITY')+'</span><small class="'+(status==='ready'?'connected':'')+'">'+t(status==='ready'?'ロビー接続済み':status==='idle'?'未接続':status==='retry'?'再接続中':'接続準備中')+'</small></header>'+(tab==='watch'?renderWatch():'<div class="cl-profile-summary"><small>'+t('ニックネーム')+'</small><b data-no-localize>'+esc(profile().name)+'</b><small>RATE '+profile().rating+(state().recovery?.rating==='unavailable'?'（暫定）':state().recovery?.rating==='estimated'?'（推定）':'')+' · '+profile().w+'勝 '+profile().l+'敗 '+profile().d+'分</small></div><nav class="cl-tabs">'+tabs.map(([id,label])=>button(label,'tab',id,tab===id?'selected':'')).join('')+'</nav>'+(message?'<p class="cl-message" role="status">'+t(message)+'</p>':'')+recoveryNotices()+(tab==='friends'?renderFriends():tab==='cups'?renderCups():tab==='ranking'?renderRanking():renderRooms())+'<p class="cl-hint">'+t('ニックネーム・レートはオンライン中のみ公開。ロビーは接続中の端末が管理するため、全員の退出や通信状態により一覧・大会が消えることがあります。')+'</p>')+'</section>';
 const el=root.querySelector('#online-code-input');if(el&&code)el.value=code;
}
function mount(el,callbacks){
 if(!el||!hasName())return;root=el;handlers=callbacks;message='';if(tab==='watch'||callbacks.invite)tab='rooms';start();
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-cl-action]');if(!b)return;e.stopPropagation();const action=b.dataset.clAction,id=b.dataset.id,read=k=>el.querySelector('#'+k)?.value||'';
  if(action==='tab'){tab=id;detailFriend=null;message='';endWatch();}
  else if(action==='friend-detail'&&validId(id)){detailFriend=id;}
  else if(action==='friend-back'){detailFriend=null;}
  else if(action==='host-public'||action==='host-private'){handlers.host(action==='host-public');return;}
  else if(action==='join-room'){handlers.join(id);return;}
  else if(action==='code-join'){const code=read('online-code-input').trim().toUpperCase();if(!validCode(code)){message='合言葉を確認してください';render(true);return;}handlers.join(code);return;}
  else if(action==='copy-id'){handlers.copy(profile().id);return;}
  else if(action==='add-friend'||action==='add-by-code'){message=addFriend(action==='add-friend'?id:read('cl-friend').trim().toLowerCase())?'フレンドを登録しました':'コードを確認してください';}
  else if(action==='remove-friend'){removeFriend(id);}
  else if(action==='restore-find'){requestRecovery(read('cl-restore-code'));}
  else if(action==='restore-send'){sendRecovery(id);}
  else if(action==='restore-decline'){recoveryOffers.delete(id);recoveryHandled.set(id,Date.now());message='引き継ぎ依頼を閉じました';}
  else if(action==='restore-cancel'){recoveryPending=null;recoveryPreview=null;message='引き継ぎを中止しました';}
  else if(action==='restore-apply'){applyRecovery();}
  else if(action==='create-cup'){if(!transmit({type:'create',title:read('cl-cup-name'),size:Number(read('cl-cup-size'))}))message='ロビーに再接続してください';}
  else if(action==='cancel-cup'){if(G.confirm?.(tr('大会を中止しますか？')))transmit({type:'cancel',tournament:id});}
  else if(['join-cup','leave-cup','start-cup'].includes(action)){if(!transmit({type:action.split('-')[0],tournament:id}))message='ロビーに再接続してください';}
  else if(action==='cup-match'){const a=findAssignmentFor(id);if(!a)return;if(a.a===profile().id)handlers.host(true,a);else handlers.join(id,a);return;}
  else if(action==='watch'){observe(id);return;}
  else if(action==='watch-exit'){endWatch();tab='rooms';}
  render(true);
 });
 render(true);
}
function unmount(){root=null;handlers=null;endWatch();if(tab==='watch')tab='rooms';}
G.NightCommunity={profile,friendRecord,buildRecovery,recoveredProfile,openRecovery,requestRecovery,applyRecovery,hasName,setName,safeProfile,safeRoom,safeTournament,ratedResult,newTournament,enroll,drawBracket,reportTournament,assignment,beginMatch,acceptMatch,finishMatch,findAssignmentFor,fieldFrame,start,stop,setRoom,mount,unmount,render,leaveIfIdle,getSnapshot:()=>JSON.parse(JSON.stringify(snapshot)),command:transmit};
})();
