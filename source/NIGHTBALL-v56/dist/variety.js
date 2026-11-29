/* Variety Baseball: independent, serializable rules, host-authoritative cards. */
(()=>{
 const cards=[
  ['bow','泣きのもう1イニング','逆転','🙇','敗戦時に延長をお願いする'],
  ['four','その回だけ4アウト','攻撃','④','攻撃終了が4アウトになる'],
  ['loaded','満塁スタート','攻撃','◆','無死満塁から攻撃開始'],
  ['all','全員守備','守備','🧤','控え選手も自由な位置で守備'],
  ['solo','守備1人','妨害','①','相手の守備は投手1人だけ'],
  ['straight','ストレートのみ','妨害','⚡','相手投手の変化球を封印'],
  ['far','遠すぎる一塁','守備','↗','一塁が約2倍遠くなる'],
  ['reverse','革命','特殊','↶','三塁→二塁→一塁→本塁'],
  ['repeat','おかわり','攻撃','⟳','アウトになった打者が再打席'],
  ['super','スーパー代走','攻撃','🏃','指定した走者が生還すると3点'],
  ['bet','ギャンブルバット','攻撃','✦','次の打席の得点にスコアをBET'],
  ['rewind','時を戻そう','特殊','◷','直前の投球前に巻き戻す']
 ].map(([id,name,type,icon,desc])=>({id,name,type,icon,desc}));
 const ids=cards.map(c=>c.id), modes=['select','random','draw','chaos','free'];
 const meta={
  bow:{timing:'試合終了時',duration:'延長1回',weight:1},four:{timing:'攻撃中・3アウト直後',duration:'この攻撃のみ',weight:2},loaded:{timing:'攻撃開始時',duration:'一度だけ',weight:2},all:{timing:'守備開始時',duration:'この守備のみ',weight:2,timed:true},solo:{timing:'攻撃開始時',duration:'この攻撃のみ',weight:1,timed:true},straight:{timing:'攻撃開始・投球後',duration:'この攻撃のみ',weight:4,timed:true},far:{timing:'守備開始時',duration:'この守備のみ',weight:2},reverse:{timing:'攻守開始時',duration:'この半回のみ',weight:3,both:true},repeat:{timing:'打者アウト後',duration:'1打席',weight:4},super:{timing:'走者がいる時',duration:'生還・アウト・交代まで',weight:3},bet:{timing:'打席開始前',duration:'次の打席',weight:3},rewind:{timing:'投球・プレー直後',duration:'直前の1球',weight:2,both:true}};
 const presets={standard:{mode:'draw',hand:3,limit:1,drawCount:1},strategy:{mode:'select',hand:5,limit:1,drawCount:0},party:{mode:'draw',hand:5,limit:2,drawCount:2,duplicate:true},chaos:{mode:'chaos',hand:5,limit:2,chance:55,trigger:'half'},free:{mode:'free',hand:7,limit:99,duplicate:true}};
 const clamp=(n,min,max,d)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Math.round(Number(n)))):d;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const other=s=>s==='home'?'away':'home';
 function config(raw={}){
  const enabled=ids.filter(id=>!Array.isArray(raw.enabled)||raw.enabled.includes(id)),hand=[3,5,7].includes(Number(raw.hand))?Number(raw.hand):3;
  const bow=raw.bow!==false,bowRule=['card','unlimited','common'].includes(raw.bowRule)?raw.bowRule:'common';
  const duplicate=raw.duplicate===true,pool=enabled.filter(id=>id!=='bow'||bow&&bowRule==='card');
  const cleanDeck=d=>(Array.isArray(d)?d.filter((id,i,a)=>pool.includes(id)&&(duplicate||a.indexOf(id)===i)):[]).slice(0,hand);
  const rules={};for(const id of ids){const r=raw.rules?.[id]||{},m=meta[id];rules[id]={weight:clamp(r.weight,0,10,m.weight),max:clamp(r.max,1,99,99),duration:m.timed&&r.duration==='plate'?'plate':'half',side:m.both&&['attack','defense'].includes(r.side)?r.side:'any',combo:r.combo!==false,auto:r.auto!==false};}
  return {mode:modes.includes(raw.mode)?raw.mode:'draw',hand,limit:[1,2,3,99].includes(Number(raw.limit))?Number(raw.limit):1,duplicate,combo:raw.combo!==false,bow,bowRule,enabled,deck:cleanDeck(raw.deck),drawCount:clamp(raw.drawCount,0,3,1),chance:clamp(raw.chance,0,100,100),trigger:raw.trigger==='half'?'half':'all',nominate:raw.nominate!==false,rules};
 }
 function preset(id){return config(presets[id]||{});}
 function weighted(pool,v,rng=Math.random){let total=pool.reduce((n,id)=>n+(v.config.rules[id]?.weight||0),0);if(!total)return null;let r=rng()*total;for(const id of pool){r-=v.config.rules[id]?.weight||0;if(r<0)return id;}return pool.at(-1);}
 function draw(v,side,count){const hand=v.hands[side],added=[];for(let i=0;i<count;i++){const pool=v.config.enabled.filter(id=>(id!=='bow'||v.config.bow&&v.config.bowRule==='card')&&(v.config.duplicate||!hand.includes(id)));if(!pool.length||hand.length>=7)break;const card=weighted(pool,v);if(!card)break;hand.push(card);added.push(card);}return added;}
 function create(raw){const c=config(raw),v={config:c,hands:{home:[],away:[]},used:{home:0,away:0},usedMatch:{home:{},away:{}},effects:{},expire:[],outed:[],window:null,serial:0,last:null,log:[],halfKey:null,deal:{id:0,home:0,away:0}};
  for(const side of ['home','away']){if(c.mode==='select'){v.hands[side]=c.deck.slice();draw(v,side,c.hand-v.hands[side].length);}else if(c.mode!=='free'&&c.mode!=='chaos')draw(v,side,c.hand);v.deal[side]=v.hands[side].length;}return v;
 }
 function migrate(v){v.config=config(v.config);v.usedMatch??={home:{},away:{}};v.expire??=[];v.outed??=[];v.deal??={id:0,home:0,away:0};return v;}
 function begin(g){const v=g.variety,key=g.inning+'/'+g.half;if(v.halfKey===key)return;
  const old=v.halfKey;v.halfKey=key;v.effects={};v.regular=null;v.expire=[];v.autoRewind={home:false,away:false};v.outed=[];v.used={away:0,home:0};v.window=null;g.outsNeeded=3;g.variantRules.noBreaking=false;g._varietyUndo=null;g._varietyLastAtBat=null;g._varietyRepeat=null;
  if(old&&g.half==='top'&&v.config.mode==='draw'){v.deal={id:++v.serial};for(const s of ['home','away'])v.deal[s]=draw(v,s,v.config.drawCount).length;}
 }
 function inventory(v,side){return v.config.mode==='free'||v.config.mode==='chaos'?v.config.enabled:v.hands[side];}
 function reasons(g,side,id,kind=g.variety?.window?.kind){
  const v=g.variety,e=v?.effects;if(!v||!['home','away'].includes(side)||!v.config.enabled.includes(id)||!inventory(v,side).includes(id))return '手札にありません';
  if(id==='bow')return '試合終了時の切り札';
  if(v.used[side]>=v.config.limit)return 'この半回の使用上限';
  const r=v.config.rules[id],used=v.usedMatch?.[side]?.[id]||0;
  if(used>=r.max)return '試合の使用上限';
  const active=Object.keys(e).filter(k=>!['repeat','rewind'].includes(k)&&!(k==='bet'&&e.bet?.settled)&&!(k==='super'&&e.super?.paid));
  if((!v.config.combo||!r.combo||active.some(k=>v.config.rules[k]?.combo===false))&&active.length)return '他の効果と併用不可';
  if(e[id]&&!['rewind','repeat','bet','super'].includes(id)||id==='bet'&&e.bet&&!e.bet.settled||id==='super'&&e.super&&!e.super.paid&&g.baseIds.includes(e.super.id))return '効果が発動中';
  const attack=g.side===side,open=kind==='half',safe=open||kind==='result',next=g.next;
  if(!safe)return '次のカードチャンスで使用';
  if(r.side==='attack'&&!attack||r.side==='defense'&&attack)return '攻守条件を満たしていません';
  const continuing=g.outs<g.outsNeeded&&next!=='finish';
  let ok=false;
  switch(id){
   case 'four':ok=attack&&next!=='finish'&&g.outs<=3;break;
   case 'loaded':ok=attack&&open&&!g.bases.some(Boolean);break;
   case 'all':ok=!attack&&open&&!e.solo;break;
   case 'solo':ok=attack&&open&&!e.all;break;
   case 'straight':ok=attack&&(open||continuing);break;
   case 'far':ok=!attack&&open&&!e.reverse;break;
   case 'reverse':ok=open&&!e.far;break;
   case 'repeat':ok=attack&&continuing&&kind==='result'&&g.batFinished&&isOut(g._varietyLastAtBat)&&repeatCandidates(g).length>0;break;
   case 'super':ok=attack&&continuing&&g.bases.some(Boolean);break;
   case 'bet':ok=attack&&continuing&&(open||g.batFinished||!g.balls&&!g.strikes)&&g[side+'Score']>0;break;
   case 'rewind':ok=kind==='result'&&!!g._varietyUndo&&g._varietyUndo.key===v.halfKey&&!v.window?.changed;break;
  }
  return ok?'':'使用条件：'+meta[id].timing;
 }
 function isOut(kind){return ['strikeout','groundout','flyout','forceout','doubleplay','sacrifice','sacrificefly'].includes(kind);}
 function repeatCandidates(g){const current=g.batter.id,ids=g.variety.config.nominate?[current,...(g.variety.outed||[])]:[current];return [...new Set(ids)].filter(id=>!g.baseIds.includes(id)&&g.lineups[g.side].some(p=>p.id===id));}
 function available(g,side,id,kind=g.variety?.window?.kind){return !reasons(g,side,id,kind);}
 function consume(v,side,id){if(!['free','chaos'].includes(v.config.mode)){const i=v.hands[side].indexOf(id);if(i<0)return false;v.hands[side].splice(i,1);}v.used[side]++;v.usedMatch??={home:{},away:{}};v.usedMatch[side][id]=(v.usedMatch[side][id]||0)+1;return true;}
 function afterAtBat(g,kind){const v=g.variety;if(isOut(kind)&&!v.outed.includes(g.batter.id))v.outed.push(g.batter.id);v.expire=Object.keys(v.effects).filter(id=>meta[id]?.timed&&v.config.rules[id].duration==='plate');}
 function beforePitch(g){const v=g.variety;for(const id of v.expire||[]){delete v.effects[id];if(id==='all')v.regular=null;if(id==='straight')g.variantRules.noBreaking=false;}v.expire=[];}
 function chooseCPU(g,side,options,kind,rng=Math.random){
  const attack=g.side===side,lead=g[side+'Score']-g[other(side)+'Score'],late=g.inning>=g.totalInnings-1,runners=g.bases.filter(Boolean).length,risp=!!(g.bases[1]||g.bases[2]),hard=g.difficulty==='expert'||g.difficulty==='hard',easy=g.difficulty==='easy';
  const before=g._varietyUndo?.state,loss=before?g[other(side)+'Score']-before[other(side)+'Score']:0,ownLoss=before?g[side+'Score']-before[side+'Score']:0;
  const score=id=>({four:38+g.outs*15+(lead<0?20:0)+(late?12:0),loaded:73+(lead<0?18:0),all:60+(lead>0?20:0)+(late?8:0),solo:68+(lead<0?16:0),straight:39+(lead<0?12:0)+g.strikes*7,far:55+(lead>0?16:0),reverse:31+(lead>0&&!attack?12:0),repeat:35+g.outs*9+(risp?18:0),super:risp?76:36,bet:risp&&g.outs<2?65:8,rewind:attack?(isOut(g._varietyLastAtBat)&&g.batFinished?56+g.outs*13:ownLoss>0?-100:g.strikes===2?24:3):loss>0?95+loss*8:g.outs>(before?.outs??g.outs)?-80:28}[id]??0)+(late?8:0)-(g.inning<g.totalInnings-1&&!['free','chaos','draw'].includes(g.variety.config.mode)?17:0)+(easy?rng()*40:rng()*9);
  const best=options.map(id=>({id,value:score(id)})).sort((a,b)=>b.value-a.value)[0];if(!best||best.value<(easy?65:hard?49:56))return null;
  return best.id;
 }
 function decisionParams(g,side,id){return {base:g.baseIds[2]?2:g.baseIds[1]?1:0,bet:Math.min(g.outs===0&&g.bases[2]?3:1,g[side+'Score']),preset:g[side+'Score']>g[other(side)+'Score']?'infield':'spread'};}
 function extraRoster(g){const side=other(g.side),used=new Set([g.pitcher.id,...g.lineups[side].filter(p=>p.fieldPos!=='DH').map(p=>p.id)]);
  return [...g.teams[side].batters,...g.teams[side].pitchers].filter(p=>!used.has(p.id)&&!g.removedPlayers[side]?.includes(p.id)).slice(0,45);
 }
 function positions(g,params={}){
  const list=extraRoster(g),n=Math.max(0,Math.min(list.length,Number.isInteger(params.count)?params.count:list.length));
  const preset=['spread','infield','outfield'].includes(params.preset)?params.preset:'spread';
  return list.slice(0,n).map((p,i)=>{const z=params.positions?.[i],angle=(i%9-4)*.15,depth=preset==='infield'?24+Math.floor(i/9)*7:preset==='outfield'?60+Math.floor(i/9)*8:34+Math.floor(i/9)*13;
   let x=depth*Math.sin(angle),y=depth*Math.cos(angle);
   if(Array.isArray(z)&&Number.isFinite(z[0])&&Number.isFinite(z[1])){x=Math.max(-75,Math.min(75,z[0]));y=Math.max(3,Math.min(105,z[1]));x=Math.max(-y,Math.min(y,x));}
   const r=Math.hypot(x,y),wall=globalThis.NightPlayers.wallDistance(g.park,Math.atan2(x,y))-2;if(r>wall){x*=wall/r;y*=wall/r;}
   return ['V:'+p.id,x,y];});
 }
 function regularPositions(g,params={}){return g.varietyFieldPositions.slice(0,9).map(([name,x,y],i)=>{const pos=params.regular?.[i];if(i===0||i===1||!Array.isArray(pos)||!Number.isFinite(pos[0])||!Number.isFinite(pos[1]))return [name,x,y];y=Math.max(3,Math.min(105,pos[1]));x=Math.max(-y,Math.min(y,pos[0]));const r=Math.hypot(x,y),wall=NightPlayers.wallDistance(g.park,Math.atan2(x,y))-2;if(r>wall){x*=wall/r;y*=wall/r;}return [name,x,y];});}
 function apply(g,side,id,params={}){
  const v=g.variety,w=v?.window;if(!w||g.mirror||g.startBlocked||g.paused||w.ready[side]||!available(g,side,id,w.kind))return false;
  if(id==='super'&&(!Number.isInteger(params.base)||params.base<0||params.base>2||!g.baseIds[params.base]))return false;
  if(id==='bet'&&(!Number.isInteger(params.bet)||params.bet<1||params.bet>Math.min(3,g[side+'Score'])))return false;
  if(id==='repeat'&&params.player&&!repeatCandidates(g).includes(params.player))return false;
  if(!consume(v,side,id))return false;v.expire=(v.expire||[]).filter(x=>x!==id);
  let value=true, rewindFrom=id==='rewind'?(g.field?.ball?[g.field.ball.x,g.field.ball.y,g.field.ball.z]:[0,18.4,1.5]):null;
  if(id==='four'){g.outsNeeded=4;if(g.next==='half'&&g.outs<4)g.next='pitch';}
  if(id==='loaded')g.seedRunners(3,0);
  if(id==='all'){value=positions(g,params);v.regular=regularPositions(g,params);}
  if(id==='straight'){g.variantRules.noBreaking=true;g.pitchType='fast';}
  if(id==='repeat'){const player=params.player||g.batter.id;g._varietyRepeat={id:player,next:g._varietyRepeat?.next??(g.battingIndex[g.side]+1)%9};g.batFinished=false;g.next='pitch';g.resetCount();}
  if(id==='super'){const runner=g.baseIds[params.base];const roster=g.teams[side].batters.filter(p=>!g.lineups[side].some(b=>b.id===p.id)&&!g.removedPlayers[side].includes(p.id));const sub=roster.find(p=>p.id===params.player)||roster.sort((a,b)=>b.run-a.run)[0];if(sub){const idx=g.lineups[side].findIndex(p=>p.id===runner);if(idx>=0){const old=g.lineups[side][idx];g.lineups[side][idx]={...sub,fieldPos:old.fieldPos};g.baseIds[params.base]=sub.id;g.removedPlayers[side].push(old.id);if(!g.participants[side].includes(sub.id))g.participants[side].push(sub.id);}}value={id:g.baseIds[params.base],paid:false};}
  if(id==='bet')value={amount:params.bet,start:g[side+'Score'],settled:false};
  if(id==='rewind'){const undo=g._varietyUndo;g.restoreVarietyPitch(undo);g._varietyUndo=null;w.resume='prepare';}
  v.effects[id]=value;w.changed=true;v.last={id,side,serial:++v.serial,at:g.time,window:w.id,detail:id==='bet'?value.amount:id==='all'?value.length:id==='super'?value.id:id==='rewind'?rewindFrom:null};v.log.push({...v.last,inning:g.inning,half:g.half});if(v.log.length>100)v.log.shift();
  // A brief shared card reveal, and players may continue after it.
  w.revealUntil=g.phaseTime+950;g.touch=null;g.notify();return true;
 }
 function legalCards(g,side,kind=g.variety?.window?.kind){return [...new Set(inventory(g.variety,side))].filter(id=>available(g,side,id,kind));}
 function open(g,kind){const v=g.variety;if(!v||g.mirror)return false;
  if(kind==='half')begin(g);
  const w={id:++v.serial,kind,ready:{away:false,home:false},holding:{away:false,home:false},resume:kind==='half'?'prepare':'result',changed:false,revealUntil:0,offerUntil:kind==='half'?2700:1800,deadlines:{home:0,away:0}};v.window=w;
  const human=s=>g.onlineGame||g.boardLocal||s===g.userSide;
  for(const s of ['away','home'])if(!legalCards(g,s,kind).length)w.ready[s]=true;
  if(w.ready.away&&w.ready.home){v.window=null;return false;}
  g.setPhase('variety-window');
  for(const s of ['away','home'])if(!w.ready[s]&&(!human(s)||v.config.mode==='chaos')){
   const options=legalCards(g,s,kind).filter(id=>id!=='rewind'||!v.autoRewind?.[s]),chaos=v.config.mode==='chaos';let id=null;
   if(chaos){if((v.config.trigger!=='half'||kind==='half')&&Math.random()*100<v.config.chance)id=weighted(options.filter(c=>v.config.rules[c].auto),v);}
   else id=chooseCPU(g,s,options,kind);
   if(id&&apply(g,s,id,decisionParams(g,s,id))&&id==='rewind'){v.autoRewind??={home:false,away:false};v.autoRewind[s]=true;}
   w.ready[s]=true;
  }
  if(w.ready.away&&w.ready.home&&!w.revealUntil){v.window=null;return false;}
  g.notify();return true;
 }
 function hold(g,side,id){const w=g.variety?.window;if(!w||w.id!==id||g.mirror||g.startBlocked||g.paused||!['away','home'].includes(side)||w.ready[side]||w.holding[side]||!legalCards(g,side).length)return false;
  w.holding[side]=true;w.deadlines??={home:0,away:0};w.deadlines[side]=g.phaseTime+25000;g.notify();return true;}
 function ready(g,side,id){const w=g.variety?.window;if(!w||w.id!==id||g.mirror||g.startBlocked||!['away','home'].includes(side)||w.ready[side])return false;w.ready[side]=true;w.holding[side]=false;g.notify();return true;}
 function timeout(w,side){return w.holding?.[side]?(w.deadlines?.[side]||w.deadline||25000):w.offerUntil??w.deadline??(w.kind==='half'?2700:1800);}
 function tick(g,dt){const v=g.variety,w=v.window;if(!w)return;g.phaseTime+=dt;g.time+=dt;
  for(const side of ['home','away'])if(!w.ready[side]&&g.phaseTime>=timeout(w,side)){w.ready[side]=true;w.holding[side]=false;g.notify();}
  if(!w.ready.home||!w.ready.away||g.phaseTime<w.revealUntil)return;
  v.window=null;
  if(w.resume==='prepare'){g.prepare();return;}
  g.setPhase('result');g._varietyResultSeen=true;g.phaseTime=19000;g.notify();
 }
 function wire(v,side){if(!v)return null;return {config:{...v.config,deck:[]},hands:{[side]:v.hands[side].slice(),[other(side)]:[]},otherCount:v.hands[other(side)].length,used:{...v.used},usedMatch:clone(v.usedMatch),effects:clone(v.effects),regular:v.regular,outed:v.outed,deal:v.deal,window:v.window?clone(Object.fromEntries(Object.entries(v.window).filter(([k])=>k!=='remoteCommands'))):null,serial:v.serial,last:v.last,lastBet:v.lastBet,log:v.log.slice(-12),halfKey:v.halfKey};}
 globalThis.NightVariety={cards,ids,meta,presets,config,preset,create,migrate,draw,begin,available,reasons,legalCards,inventory,consume,apply,open,hold,tick,timeout,ready,wire,extraRoster,positions,regularPositions,other,repeatCandidates,beforePitch,afterAtBat,chooseCPU};
})();
