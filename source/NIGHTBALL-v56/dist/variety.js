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
 const clone=v=>JSON.parse(JSON.stringify(v));
 const other=s=>s==='home'?'away':'home';
 function config(raw={}){
  const enabled=ids.filter(id=>!Array.isArray(raw.enabled)||raw.enabled.includes(id));
  const hand=[3,5,7].includes(Number(raw.hand))?Number(raw.hand):3;
  const deck=Array.isArray(raw.deck)?raw.deck.filter(id=>enabled.includes(id)).slice(0,hand):[];
  return {mode:modes.includes(raw.mode)?raw.mode:'draw',hand,limit:[1,2,3,99].includes(Number(raw.limit))?Number(raw.limit):1,duplicate:raw.duplicate===true,combo:raw.combo!==false,bow:raw.bow!==false,bowRule:['card','unlimited','common'].includes(raw.bowRule)?raw.bowRule:'common',enabled,deck};
 }
 function draw(v,side,count){
  let hand=v.hands[side];for(let i=0;i<count;i++){const pool=v.config.enabled.filter(id=>(id!=='bow'||v.config.bowRule==='card')&&(v.config.duplicate||!hand.includes(id)));if(!pool.length||hand.length>=7)break;hand.push(pool[Math.floor(Math.random()*pool.length)]);}
 }
 function create(raw){const c=config(raw),v={config:c,hands:{home:[],away:[]},used:{home:0,away:0},effects:{},window:null,serial:0,last:null,log:[],halfKey:null};
  for(const side of ['home','away']){if(c.mode==='select'){v.hands[side]=c.deck.filter((id,i,a)=>c.duplicate||a.indexOf(id)===i);draw(v,side,c.hand-v.hands[side].length);}else if(c.mode!=='free'&&c.mode!=='chaos')draw(v,side,c.hand);}return v;
 }
 function begin(g){const v=g.variety,key=g.inning+'/'+g.half;if(v.halfKey===key)return;
  const old=v.halfKey;v.halfKey=key;v.effects={};v.used={away:0,home:0};v.window=null;g.outsNeeded=3;g.variantRules.noBreaking=false;g._varietyUndo=null;g._varietyLastAtBat=null;
  if(old&&g.half==='top'&&v.config.mode==='draw')for(const s of ['home','away'])draw(v,s,1);
 }
 function inventory(v,side){return v.config.mode==='free'||v.config.mode==='chaos'?v.config.enabled:v.hands[side];}
 function available(g,side,id,kind=g.variety?.window?.kind){
  const v=g.variety,e=v?.effects;if(!v||!['home','away'].includes(side)||!v.config.enabled.includes(id)||id==='bow'||!inventory(v,side).includes(id)||v.used[side]>=v.config.limit||(!v.config.combo&&Object.keys(e).length)||(e[id]&&!['rewind','repeat','bet','super'].includes(id))||id==='bet'&&e.bet&&!e.bet.settled||id==='super'&&e.super&&!e.super.paid&&g.baseIds.includes(e.super.id))return false;
  const attack=g.side===side,open=kind==='half',safe=open||kind==='result',next=g.next;
  if(!safe)return false;
  const continuing=g.outs<g.outsNeeded&&next!=='finish';
  switch(id){
   case 'four':return attack&&next!=='finish'&&g.outs<=3;
   case 'loaded':return attack&&open&&!g.bases.some(Boolean);
   case 'all':return !attack&&open&&!e.solo;
   case 'solo':return attack&&open&&!e.all;
   case 'straight':return attack&&(open||continuing);
   case 'far':return !attack&&open&&!e.reverse;
   case 'reverse':return open&&!e.far;
   case 'repeat':return attack&&continuing&&kind==='result'&&g.batFinished&&['strikeout','groundout','flyout','forceout','doubleplay','sacrifice','sacrificefly'].includes(g._varietyLastAtBat)&&!g.baseIds.includes(g.batter.id);
   case 'super':return attack&&continuing&&g.bases.some(Boolean);
   case 'bet':return attack&&continuing&&(open||g.batFinished||!g.balls&&!g.strikes)&&g[side+'Score']>0;
   case 'rewind':return kind==='result'&&!!g._varietyUndo&&g._varietyUndo.key===v.halfKey&&!v.window?.changed;
   default:return false;
  }
 }
 function consume(v,side,id){if(!['free','chaos'].includes(v.config.mode)){const i=v.hands[side].indexOf(id);if(i<0)return false;v.hands[side].splice(i,1);}v.used[side]++;return true;}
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
 function apply(g,side,id,params={}){
  const v=g.variety,w=v?.window;if(!w||g.mirror||g.startBlocked||g.paused||w.ready[side]||!available(g,side,id,w.kind))return false;
  if(id==='super'&&(!Number.isInteger(params.base)||params.base<0||params.base>2||!g.baseIds[params.base]))return false;
  if(id==='bet'&&(!Number.isInteger(params.bet)||params.bet<1||params.bet>Math.min(3,g[side+'Score'])))return false;
  if(!consume(v,side,id))return false;
  let value=true;
  if(id==='four'){g.outsNeeded=4;if(g.next==='half'&&g.outs<4)g.next='pitch';}
  if(id==='loaded')g.seedRunners(3,0);
  if(id==='all')value=positions(g,params);
  if(id==='straight'){g.variantRules.noBreaking=true;g.pitchType='fast';}
  if(id==='repeat'){g.batFinished=false;g.next='pitch';g.resetCount();}
  if(id==='super'){const runner=g.baseIds[params.base];const roster=g.teams[side].batters.filter(p=>!g.lineups[side].some(b=>b.id===p.id)&&!g.removedPlayers[side].includes(p.id));const sub=roster.find(p=>p.id===params.player)||roster.sort((a,b)=>b.run-a.run)[0];if(sub){const idx=g.lineups[side].findIndex(p=>p.id===runner);if(idx>=0){const old=g.lineups[side][idx];g.lineups[side][idx]={...sub,fieldPos:old.fieldPos};g.baseIds[params.base]=sub.id;g.removedPlayers[side].push(old.id);if(!g.participants[side].includes(sub.id))g.participants[side].push(sub.id);}}value={id:g.baseIds[params.base],paid:false};}
  if(id==='bet')value={amount:params.bet,start:g[side+'Score'],settled:false};
  if(id==='rewind'){const undo=g._varietyUndo;g.restoreVarietyPitch(undo);g._varietyUndo=null;w.resume='prepare';}
  v.effects[id]=value;w.changed=true;v.last={id,side,serial:++v.serial};v.log.push({...v.last,inning:g.inning,half:g.half});if(v.log.length>100)v.log.shift();
  // A brief shared card reveal, and players may continue after it.
  w.revealUntil=g.phaseTime+950;g.touch=null;g.notify();return true;
 }
 function open(g,kind){const v=g.variety;if(!v||g.mirror)return false;
  if(kind==='half')begin(g);
  const w={id:++v.serial,kind,ready:{away:false,home:false},resume:kind==='half'?'prepare':'result',changed:false,revealUntil:0};v.window=w;
  const legal=side=>inventory(v,side).filter(id=>available(g,side,id,kind));
  const human=s=>g.onlineGame||g.boardLocal||s===g.userSide;
  for(const s of ['away','home'])if(!legal(s).length)w.ready[s]=true;
  if(w.ready.away&&w.ready.home){v.window=null;return false;}
  g.setPhase('variety-window');
  for(const s of ['away','home'])if(!w.ready[s]&&(!human(s)||v.config.mode==='chaos')){
   const options=legal(s),id=options[Math.floor(Math.random()*options.length)];
   if(id&&(v.config.mode==='chaos'||Math.random()<(kind==='half'?.8:.35)))apply(g,s,id,{base:g.baseIds.findIndex(Boolean),bet:Math.min(3,g[s+'Score']),preset:'spread'});
   w.ready[s]=true;
  }
  g.notify();return true;
 }
 function ready(g,side,id){const w=g.variety?.window;if(!w||w.id!==id||g.mirror||g.startBlocked||!['away','home'].includes(side)||w.ready[side])return false;w.ready[side]=true;g.notify();return true;}
 function timeout(w){return w.kind==='half'?25000:10000;}
 function tick(g,dt){const v=g.variety,w=v.window;if(!w)return;g.phaseTime+=dt;g.time+=dt;
  if(g.phaseTime>=timeout(w))w.ready={home:true,away:true};
  if(!w.ready.home||!w.ready.away||g.phaseTime<w.revealUntil)return;
  v.window=null;
  if(w.resume==='prepare'){g.prepare();return;}
  g.setPhase('result');g._varietyResultSeen=true;g.phaseTime=19000;g.notify();
 }
 function wire(v,side){if(!v)return null;return {config:{...v.config,deck:[]},hands:{[side]:v.hands[side].slice(),[other(side)]:[]},otherCount:v.hands[other(side)].length,used:{...v.used},effects:clone(v.effects),window:v.window?clone(v.window):null,serial:v.serial,last:v.last,lastBet:v.lastBet,log:v.log.slice(),halfKey:v.halfKey};}
 globalThis.NightVariety={cards,ids,config,create,begin,available,inventory,consume,apply,open,tick,timeout,ready,wire,extraRoster,positions,other};
})();
