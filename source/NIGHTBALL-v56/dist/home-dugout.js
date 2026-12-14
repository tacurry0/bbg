// The home page only describes existing saves. Opening a slot (the only
// operation that can update the active-slot pointer) belongs to app.js.
export const word=(ja,tw,kr)=>({'zh-TW':tw,ko:kr}[NightI18n.language]||ja);
const text=v=>NightI18n.text(String(v||''));
const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):0;
const atBat=g=>g.inning+word(g.half==='top'?'回表':'回裏',g.half==='top'?'局上':'局下',g.half==='top'?'회초':'회말')+'  '+g.awayScore+'–'+g.homeScore;
const read=(storage,key)=>JSON.parse(storage.getItem(key)||'null');
const load=fn=>{try{return fn()}catch{return null}};
const validState=g=>g&&typeof g.phase==='string'&&g.phase!=='ended'&&Number.isInteger(g.inning)&&g.inning>0&&
 ['top','bottom'].includes(g.half)&&[g.awayScore,g.homeScore].every(n=>Number.isInteger(n)&&n>=0);
export function matchSummary(storage){
 const data=read(storage,'nightball.match'),s=data?.state;
 if(!validState(s)||s.mode!=='match'||!s.teams?.home?.id||!s.teams?.away?.id||
    s.worldFixture||s.apbcFixtureId||s.ctFixture||s.onlineGame||s.career||!s.park?.id)return null;
 const g=NightGame.restore(data,()=>{});
 if(!g)return null;
 return {key:'match',kind:'match',club:g.teams.home.id,title:text(g.teams.away.short)+' vs '+text(g.teams.home.short),
   detail:text('対戦')+'  '+atBat(g),at:time(data.updatedAt)};
}
function seasonSummary(storage,id,slot){
 const data=read(storage,NightPennantSlots.key(id,slot));
 if(!data)return null;
 // Restore validates custom schedules by registering their embedded roster.
 // Do not let inspecting another save change the current editor/league.
 const custom=data.customLeague?.id,previous=custom&&NightPennant.customLeague(custom);
 try{
  const p=NightPennant.restore(data);
  if(!p||p.leagueId!==id)return null;
  const rank=p.standings().find(r=>r.id===p.clubId)?.rank;
  const f=p.preseasonActive?p.preseasonFixture:p.activeFixture;
  const opponent=f&&[f.away,f.home].includes(p.clubId)?NightTeams.get(f.home===p.clubId?f.away:f.home):null;
  const g=p.currentGame?.state;
  const live=!!(f&&opponent&&validState(g)&&g.mode==='pennant'&&g.leagueFixtureId===f.id&&
    (p.preseasonActive||!p.activeRoundDone)&&load(()=>NightGame.restore(p.currentGame,()=>{})));
  const next=live?atBat(g):p.faActive?word('FA交渉','FA交涉','FA 협상'):
    p.offseason&&!p.draftDone?word('ドラフト','選秀','드래프트'):
   p.tradeOffer?word('トレード交渉','交易協商','트레이드 협상'):
   p.offseason?word('オフ交渉','季後協商','시즌 협상'):
    p.postseasonCompleted?word('シーズン終了','球季結束','시즌 종료'):
    !p.preseasonActive&&p.activeRoundDone?word('日程を進める','推進日程','일정 진행'):
    opponent?'vs '+text(opponent.short):word('日程へ','前往賽程','일정');
  return {key:'pennant:'+id+':'+slot,kind:'pennant',id,slot,club:p.clubId,live,at:time(data.updatedAt),
    title:text('ペナント')+'  '+(p.season||1)+word('年目','年','년차')+'  '+text(p.club.short),
    detail:(rank?rank+word('位','名','위')+' · ':'')+next};
 }finally{
  if(previous)NightPennant.registerCustomLeague(previous);
  else if(custom)NightPennant.unregisterCustomLeague(custom);
 }
}
function worldSummary(storage,slot,active){
 const slots=NightCareerWorldSlots;
 const w=active?slots.load():NightCareerWorld.restore(NightCareerWorldSave.decode(storage.getItem(slots.key(slot.id))));
 if(!w?.name)return null;
 const g=w.currentGame?.state;
 const live=!!(validState(g)&&w.active?.id&&g.worldFixture===w.active.id);
 return {key:'career:'+slot.id,kind:'career',slot:slot.id,live,at:time(slot.updated),
   title:text('選手キャリア'),detail:w.name+(live?' · '+atBat(g):'')};
}
export function readSaves(storage,leagues){
 const entries=[];
 const append=fn=>{const e=load(fn);if(e)entries.push(e)};
 append(()=>matchSummary(storage));
 for(const id of Object.keys(leagues)){
  for(let slot=1;slot<=NightPennantSlots.COUNT;slot++)append(()=>seasonSummary(storage,id,slot));
 }
 // The career subsystem performs v0 migration at startup. Merely painting
 // this page should never create a registry or touch an archived save.
 const meta=load(()=>read(storage,NightCareerWorldSlots.registryKey));
 if(meta?.version===1&&Array.isArray(meta.slots)&&meta.slots.length<=NightCareerWorldSlots.capacity&&
    meta.slots.every(s=>Number.isInteger(s?.id)&&s.id>=0&&s.id<NightCareerWorldSlots.capacity)&&
    new Set(meta.slots.map(s=>s.id)).size===meta.slots.length){
  for(const s of meta.slots)
   append(()=>worldSummary(storage,s,meta.active===s.id));
 }
 append(()=>{
  const data=read(storage,NightCareer.key);
  const c=data&&NightCareer.restore(data);
  if(!c)return null;
  const g=c.currentGame?.state;
  return {key:'legacy-career',kind:'legacy-career',title:text('選手キャリア'),detail:c.name,
    at:time(data.updatedAt),live:!!(validState(g)&&g.career?.fixtureId&&g.career.fixtureId===c.fixture?.id)};
 });
 return entries.sort((a,b)=>b.at-a.at);
}
export function displaySaves(entries){
 const primary=document.getElementById('resume-game'),label=document.getElementById('resume-label'),more=document.getElementById('resume-choice');
 const entry=entries[0];
 primary.hidden=!entry;
 primary.dataset.saveKind=entry?.kind||'';
 more.hidden=entries.length<2;
 more.textContent=word('一覧','列表','목록')+' '+entries.length;
 label.replaceChildren();
 if(!entry)return;
 label.dataset.noLocalize='';
 for(const line of [entry.title,entry.detail]){
  const span=document.createElement('span');span.textContent=line;label.append(span);
 }
 primary.title=entry.title+' · '+entry.detail;
}
export function saveOptions(entries,esc,badge){
 return entries.map((e,i)=>{
  const date=e.at?new Date(e.at).toLocaleString(NightI18n.language,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):word('日時不明','時間不明','시간 미상');
  const slot=e.slot==null?'':'#'+(e.slot+Number(e.kind==='career'))+' · ';
  return '<button type="button" class="resume-row" data-resume-index="'+i+'">'+(e.club?badge(e.club,true):'<b>★</b>')+
   '<span data-no-localize><strong>'+esc(e.title)+'</strong><span>'+esc(e.detail)+'</span><small>'+esc(slot+date)+'</small></span><b>›</b></button>';
 }).join('');
}
// Existing exterior still of the one chosen venue, never its GLB. Keep the
// clubhouse artwork below it, including while this optional image is loading.
export function showGround(hero,club){
 const id=club&&!club.custom&&navigator.onLine&&!navigator.connection?.saveData?club.park:'';
 const prev=hero.querySelector('.dugout-ground');
 if(prev&&prev.dataset.park===id)return;
 prev?.remove();
 if(!id||!/^[a-z0-9-]+$/.test(id)||!NightPlayers.parks.some(p=>p.id===id&&!p.customSpec))return;
 const still=new Image();
 still.alt='';still.className='dugout-ground';still.dataset.park=id;
 still.decoding='async';still.fetchPriority='low';still.hidden=true;
 still.onload=()=>{still.hidden=false};still.onerror=()=>still.remove();
 still.src='./assets/pack-exterior-07/'+id+'-day.webp';
 hero.querySelector('.menu-key-art').after(still);
}
export function ace(club){
 return club?.pitchers?.reduce((best,p)=>!best||NightSquad.overall(p)>NightSquad.overall(best)?p:best,null);
}
export function scouting(club){
 const rating=(players,stat)=>Math.round(players.reduce((n,p)=>n+(Number(p[stat])||0),0)/Math.max(1,players.length));
 const bats=club.batters.filter(p=>p.pos!=='P').slice(0,9);
 return [[text('ミート'),rating(bats,'contact')],[text('パワー'),rating(bats,'power')],[text('制球'),rating(club.pitchers,'control')]]
  .map(([label,n])=>'<span>'+label+' <b class="grade-'+NightPlayers.grade(n)+'">'+NightPlayers.grade(n)+'</b></span>').join('');
}

// At most one shared preview lives at any time. Replacing the canvas fences
// asynchronous uniform/jersey callbacks to that selection, never the next one.
export class DugoutPortrait {
 constructor(Preview){this.Preview=Preview}
 clear(){
  clearTimeout(this.delay);cancelAnimationFrame(this.frame);
  this.model?.dispose();this.model=null;
  this.canvas?.remove();this.canvas=null;
  this.host=null;this.signature=null;
 }
 show(host,club,side,animate){
  const player=ace(club);
  if(!host||!player){this.clear();return}
  const kit=NightUniforms.kit(club,side);
  const signature=JSON.stringify([club.id,side,kit,player.id,animate]);
  if(this.host===host&&signature===this.signature)return;
  this.clear();this.host=host;this.signature=signature;
  if(club.logo){
   const image=new Image();image.alt='';image.src=club.logo;
   image.addEventListener('error',()=>image.remove(),{once:true});
   host.replaceChildren(image);
  }else host.textContent=club.short;
  this.delay=setTimeout(()=>{
   if(!host.isConnected||!host.getClientRects().length||document.hidden)return;
   try{
    const canvas=this.canvas=document.createElement('canvas');
    canvas.dataset.club=club.id;canvas.dataset.kit=side;canvas.setAttribute('aria-hidden','true');
    const preview=this.model=new this.Preview(canvas);
    host.append(canvas);
    preview.update(club,side,kit,'pitcher',-17,player.no,null,player);
    host.replaceChildren(canvas);
    if(animate)this.greet(preview);
   }catch{this.clear()}
  },110);
 }
 greet(preview){
  const start=performance.now(),actor=preview.players.pitcher;
  const hand=actor.hands?.[1],initial=hand?.position.clone();
  let last=-1;
  const tick=now=>{
   if(this.model!==preview||document.hidden||!this.host.isConnected)return;
   const t=Math.min(1,(now-start)/1450),step=Math.floor(t*24);
   if(step!==last){
    last=step;
    const nod=Math.sin(t*Math.PI)**2;
    actor.head.rotation.x=.13*nod;
    actor.body.rotation.y=.14*nod;
    preview.angle=-17+15*nod;
    // Generic palms only. Bespoke rigs keep their authored hand placement.
    if(hand&&initial&&!actor.isMochi&&!actor.mascotRig&&!actor.isStudioUG){
     hand.position.set(initial.x+.08*nod,initial.y+.62*nod,initial.z+.14*nod);
     preview.r.poseArm(actor,1,[.245,.94,0],hand.position.toArray());
    }
    preview.render();
   }
   if(t<1)this.frame=requestAnimationFrame(tick);
  };
  this.frame=requestAnimationFrame(tick);
 }
}
