/* Variety Baseball: independent, serializable rules, host-authoritative cards. */
(()=>{
 const cards=[
  ['bow','泣きのもう1イニング','逆転','🙇','敗戦時に延長をお願いする'],
  ['four','その回だけ4アウト','攻撃','④','攻撃終了が4アウトになる'],
  ['loaded','満塁スタート','攻撃','◆','空いている塁に走者を追加して満塁にする'],
  ['all','全員守備','守備','🧤','最大25人で1打席だけ守備'],
  ['solo','守備1人','妨害','①','相手の守備は投手1人だけ'],
  ['straight','ストレートのみ','妨害','⚡','相手投手の変化球を封印'],
  ['far','遠すぎる一塁','守備','↗','一塁が約2倍遠くなる'],
  ['reverse','革命','特殊','↶','三塁→二塁→一塁→本塁'],
  ['repeat','おかわり','攻撃','⟳','アウトになった打者が再打席'],
  ['super','スーパー代走','攻撃','🏃','指定した走者が生還すると3点'],
  ['bet','ギャンブルバット','攻撃','✦','今の打席の得点に1～3点をBET'],
  ['rewind','時を戻そう','特殊','◷','直前の投球前に巻き戻す']
 ].map(([id,name,type,icon,desc])=>({id,name,type,icon,desc}));
 const ids=cards.map(c=>c.id), modes=['full','select','random','draw','roulette','chaos','free'];
 const meta={
  bow:{timing:'敗戦時・手動選択',duration:'延長1イニング',weight:1,side:'finish'},
  four:{timing:'攻撃中・3アウト直後まで',duration:'この半回の攻撃終了まで',weight:2,side:'attack'},
  loaded:{timing:'攻撃中・空き塁がある時',duration:'発動時のみ',weight:2,side:'attack'},
  all:{timing:'守備中・投球前',duration:'1打席終了まで',weight:2,side:'defense'},
  solo:{timing:'攻撃開始～半回の初球前',duration:'この半回終了まで',weight:1,timed:true,side:'attack'},
  straight:{timing:'攻撃中・投球前',duration:'1打席終了まで',weight:4,side:'attack'},
  far:{timing:'守備中・投球前',duration:'この半回終了まで',weight:2,side:'defense'},
  reverse:{timing:'攻守開始～半回の初球前',duration:'この半回終了まで',weight:3,both:true,side:'both'},
  repeat:{timing:'打者アウト直後・攻撃継続時',duration:'再打席の1打席',weight:4,side:'attack'},
  super:{timing:'攻撃中・走者がいる時',duration:'対象走者の生還・アウト・交代まで',weight:3,side:'attack'},
  bet:{timing:'攻撃中・投球前・得点1以上',duration:'1打席終了まで',weight:3,side:'attack'},
  rewind:{timing:'投球・プレー結果の直後',duration:'直前の1プレーを取り消す',weight:2,both:true,side:'both'}
 };
 const presets={standard:{mode:'full',hand:12,limit:99,drawCount:0,bowRule:'card'},strategy:{mode:'select',hand:5,limit:1,drawCount:0},roulette:{mode:'roulette',hand:3,limit:1,chance:100,trigger:'half'},party:{mode:'draw',hand:5,limit:2,drawCount:2,duplicate:true},chaos:{mode:'chaos',hand:5,limit:3,chance:55,trigger:'all'},free:{mode:'free',hand:7,limit:99,duplicate:true}};
 const fixedPlate=new Set(['all','straight','bet']);
 const duration=(id,c)=>id==='solo'&&c?.rules?.solo?.duration==='plate'?'1打席終了まで':meta[id].duration;
 const timing=(id,c)=>id==='solo'&&c?.rules?.solo?.duration==='plate'?'攻撃中・打席の初球前':meta[id].timing;
 const summary=(id,c)=>timing(id,c)+' / '+duration(id,c);
 const clamp=(n,min,max,d)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Math.round(Number(n)))):d;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const other=s=>s==='home'?'away':'home';
 function config(raw={}){
  const mode=modes.includes(raw.mode)?raw.mode:'full',full=mode==='full',enabled=ids.filter(id=>!Array.isArray(raw.enabled)||raw.enabled.includes(id)),hand=full?12:[3,5,7,12].includes(Number(raw.hand))?Number(raw.hand):3;
  const bow=raw.bow!==false,bowRule=['card','unlimited','common'].includes(raw.bowRule)?raw.bowRule:full?'card':'common';
  const duplicate=!full&&raw.duplicate===true,pool=enabled.filter(id=>id!=='bow'||bow&&bowRule==='card');
  const cleanDeck=d=>(Array.isArray(d)?d.filter((id,i,a)=>pool.includes(id)&&(duplicate||a.indexOf(id)===i)):[]).slice(0,hand);
  const rules={};for(const id of ids){const r=raw.rules?.[id]||{},m=meta[id];rules[id]={weight:clamp(r.weight,0,10,m.weight),max:full?1:clamp(r.max,1,99,99),duration:fixedPlate.has(id)||m.timed&&r.duration==='plate'?'plate':'half',side:m.both&&['attack','defense'].includes(r.side)?r.side:'any',combo:full||r.combo!==false,auto:r.auto!==false};}
  return {betTerm:'plate',mode,hand,limit:full?99:[1,2,3,99].includes(Number(raw.limit))?Number(raw.limit):1,duplicate,combo:full||raw.combo!==false,bow,bowRule,enabled,deck:cleanDeck(raw.deck),drawCount:full?0:clamp(raw.drawCount,0,3,1),chance:clamp(raw.chance,0,100,100),trigger:raw.trigger==='half'?'half':'all',nominate:raw.nominate!==false,rules};
 }
 function preset(id){return config(presets[id]||{});}
 function weighted(pool,v,rng=Math.random){let total=pool.reduce((n,id)=>n+(v.config.rules[id]?.weight||0),0);if(!total)return null;let r=rng()*total;for(const id of pool){r-=v.config.rules[id]?.weight||0;if(r<0)return id;}return pool.at(-1);}
 function draw(v,side,count){const hand=v.hands[side],added=[];for(let i=0;i<count;i++){const pool=v.config.enabled.filter(id=>(id!=='bow'||v.config.bow&&v.config.bowRule==='card')&&(v.config.duplicate||!hand.includes(id)));if(!pool.length||hand.length>=Math.max(7,v.config.hand))break;const card=weighted(pool,v);if(!card)break;hand.push(card);added.push(card);}return added;}
 function create(raw){const c=config(raw),v={config:c,hands:{home:[],away:[]},used:{home:0,away:0},usedMatch:{home:{},away:{}},effects:{},expire:[],outed:[],window:null,serial:0,last:null,log:[],halfKey:null,halfStarted:false,armed:{home:null,away:null},clashes:[],tally:{home:{bet:0,super:0,rewind:0,bow:0},away:{bet:0,super:0,rewind:0,bow:0}},deal:{id:0,home:0,away:0}};
  for(const side of ['home','away']){if(c.mode==='full'){v.hands[side]=c.enabled.filter(id=>id!=='bow'||c.bow&&c.bowRule==='card');}else if(c.mode==='select'){v.hands[side]=c.deck.slice();draw(v,side,c.hand-v.hands[side].length);}else if(!['free','chaos','roulette'].includes(c.mode))draw(v,side,c.hand);v.deal[side]=v.hands[side].length;}return v;
 }
 function migrate(v){v.config=config(v.config);v.usedMatch??={home:{},away:{}};v.expire??=[];v.outed??=[];v.armed??={home:null,away:null};v.clashes??=[];v.tally??={home:{bet:0,super:0,rewind:0,bow:0},away:{bet:0,super:0,rewind:0,bow:0}};v.deal??={id:0,home:0,away:0};if(v.window)v.window.ack??={};return v;}
 function begin(g){const v=g.variety,key=g.inning+'/'+g.half;if(v.halfKey===key)return;
  const old=v.halfKey;v.halfKey=key;v.halfStarted=false;v.effects={};v.clashes=[];v.regular=null;v.expire=[];v.autoRewind={home:false,away:false};v.outed=[];v.used={away:0,home:0};v.window=null;g.outsNeeded=3;g.variantRules.noBreaking=false;g._varietyUndo=null;g._varietyLastAtBat=null;g._varietyRepeat=null;
  if(old&&g.half==='top'&&v.config.mode==='draw'){v.deal={id:++v.serial};for(const s of ['home','away'])v.deal[s]=draw(v,s,v.config.drawCount).length;}
 }
 function inventory(v,side){return ['free','chaos','roulette'].includes(v.config.mode)?v.config.enabled.filter(id=>id!=='bow'||v.config.bow&&v.config.bowRule==='card'):v.hands[side];}
 function activeEffects(g){
  const v=g.variety,e=v?.effects||{};
  return Object.keys(e).filter(k=>!['loaded','repeat','rewind'].includes(k)&&!(v.expire||[]).includes(k)&&!(k==='bet'&&e.bet?.settled)&&!(k==='super'&&(e.super?.paid||!g.baseIds.includes(e.super?.id))));
 }
 function reasons(g,side,id,kind=g.variety?.window?.kind){
  const v=g.variety,e=v?.effects;
  if(!v||!['home','away'].includes(side)||!v.config.enabled.includes(id))return 'このカードは無効です';
  const r=v.config.rules[id],used=v.usedMatch?.[side]?.[id]||0;
  if(used>=r.max)return '試合の使用上限';
  if(!inventory(v,side).includes(id))return '手札にありません';
  if(id==='bow')return '敗戦時に手動で使用';
  if(v.used[side]>=v.config.limit)return 'この半回の使用上限';
  const counter=id==='all'?'solo':id==='solo'?'all':null;
  const active=activeEffects(g).filter(k=>k!==counter);
  if((!v.config.combo||!r.combo||active.some(k=>v.config.rules[k]?.combo===false))&&active.length)return '他の効果と併用不可';
  if(active.includes(id)||id==='loaded'&&g.bases.every(Boolean))return id==='loaded'?'すでに満塁です':'効果が発動中';
  const attack=g.side===side,open=kind==='half',pitch=kind==='pitch',result=kind==='result',safe=open||pitch||result,next=g.next;
  if(!safe)return '次の投球前またはプレー結果で使用';
  if((meta[id].side==='attack'||r.side==='attack')&&!attack)return '自分の攻撃中に使用できます';
  if((meta[id].side==='defense'||r.side==='defense')&&attack)return '自分の守備中に使用できます';
  const continuing=g.outs<g.outsNeeded&&next!=='finish',halfStart=open||pitch&&!v.halfStarted&&!g.outs&&!g.balls&&!g.strikes&&!g.atBatPitches?.length,plateStart=halfStart||pitch&&!g.balls&&!g.strikes&&!g.atBatPitches?.length||result&&g.batFinished;
  switch(id){
   case 'four':return next!=='finish'&&g.outs<=3&&!e.four?'':'攻撃終了後は使用できません';
   case 'loaded':return continuing&&!g.bases.every(Boolean)?'':'空いている塁が必要です';
   case 'all':return !continuing?'次の守備まで待ってください':v.clashes?.includes('defense')?'この半回は守備カード相殺済み':'';
   case 'solo':return !continuing?'次の攻撃まで待ってください':v.clashes?.includes('defense')?'この半回は守備カード相殺済み':(r.duration==='plate'?plateStart:halfStart)?'':timing(id,v.config)+'に使用できます';
   case 'straight':case 'far':return continuing?'':'次の'+(attack?'攻撃':'守備')+'まで待ってください';
   case 'reverse':return halfStart?'':'この半回の初球前までに使用';
   case 'repeat':return continuing&&result&&g.batFinished&&isOut(g._varietyLastAtBat)&&repeatCandidates(g).length>0?'':'攻撃が続く打者アウト直後に使用';
   case 'super':return !continuing?'次の攻撃まで待ってください':g.bases.some(Boolean)?'':'走者がいる時に使用';
   case 'bet':return !continuing?'次の攻撃まで待ってください':g[side+'Score']<=0?'自チームの得点が1点以上必要です':'';
   case 'rewind':return result&&!!g._varietyUndo&&g._varietyUndo.key===v.halfKey&&!v.window?.changed?'':'直前のプレー直後・他カード発動前に使用';
  }
  return '使用条件：'+timing(id,v.config);
 }
 function isOut(kind){return ['strikeout','groundout','flyout','forceout','doubleplay','sacrifice','sacrificefly'].includes(kind);}
 function repeatCandidates(g){const current=g.batter.id,ids=g.variety.config.nominate?[current,...(g.variety.outed||[])]:[current];return [...new Set(ids)].filter(id=>!g.baseIds.includes(id)&&g.lineups[g.side].some(p=>p.id===id));}
 function available(g,side,id,kind=g.variety?.window?.kind){return !reasons(g,side,id,kind);}
 function consume(v,side,id){if(!['free','chaos','roulette'].includes(v.config.mode)){const i=v.hands[side].indexOf(id);if(i<0)return false;v.hands[side].splice(i,1);}v.used[side]++;v.usedMatch??={home:{},away:{}};v.usedMatch[side][id]=(v.usedMatch[side][id]||0)+1;return true;}
 function afterAtBat(g,kind){const v=g.variety;if(isOut(kind)&&!g.baseIds.includes(g.batter.id)&&!v.outed.includes(g.batter.id))v.outed.push(g.batter.id);v.expire=Object.keys(v.effects).filter(id=>['all','straight','solo'].includes(id)&&v.config.rules[id].duration==='plate');}
 function beforePitch(g){const v=g.variety;for(const id of v.expire||[]){delete v.effects[id];if(id==='all')v.regular=null;if(id==='straight')g.variantRules.noBreaking=false;}v.expire=[];if(v.effects.super&&!v.effects.super.paid&&!g.baseIds.includes(v.effects.super.id))delete v.effects.super;}
 function chooseCPU(g,side,options,kind,rng=Math.random){
  const attack=g.side===side,lead=g[side+'Score']-g[other(side)+'Score'],late=g.inning>=g.totalInnings-1,runners=g.bases.filter(Boolean).length,risp=!!(g.bases[1]||g.bases[2]),hard=g.difficulty==='expert'||g.difficulty==='hard',easy=g.difficulty==='easy';
  const before=g._varietyUndo?.state,loss=before?g[other(side)+'Score']-before[other(side)+'Score']:0,ownLoss=before?g[side+'Score']-before[side+'Score']:0;
  const score=id=>({four:38+g.outs*15+(lead<0?20:0)+(late?12:0),loaded:73+(lead<0?18:0),all:60+(lead>0?20:0)+(late?8:0),solo:68+(lead<0?16:0),straight:39+(lead<0?12:0)+g.strikes*7,far:55+(lead>0?16:0),reverse:31+(lead>0&&!attack?12:0),repeat:35+g.outs*9+(risp?18:0),super:risp?76:36,bet:risp&&g.outs<2?65:8,rewind:attack?(isOut(g._varietyLastAtBat)&&g.batFinished?56+g.outs*13:ownLoss>0?-100:g.strikes===2?24:3):loss>0?95+loss*8:g.outs>(before?.outs??g.outs)?-80:28}[id]??0)+(late?8:0)-(g.inning<g.totalInnings-1&&!['free','chaos','draw'].includes(g.variety.config.mode)?17:0)+(easy?rng()*40:rng()*9);
  const best=options.map(id=>({id,value:score(id)})).sort((a,b)=>b.value-a.value)[0];if(!best||best.value<(easy?65:hard?49:56))return null;
  return best.id;
 }
 function decisionParams(g,side,id){return {base:g.baseIds[2]?2:g.baseIds[1]?1:0,bet:Math.min(g.outs===0&&g.bases[2]?3:1,g[side+'Score']),preset:g[side+'Score']>g[other(side)+'Score']?'infield':'spread'};}
 const MAX_FIELDERS=25;
 function extraRoster(g){const side=other(g.side),used=new Set([g.pitcher.id,...g.lineups[side].filter(p=>p.fieldPos!=='DH').map(p=>p.id)]);
  return [...g.teams[side].batters,...g.teams[side].pitchers].filter(p=>{if(used.has(p.id)||g.removedPlayers[side]?.includes(p.id))return false;used.add(p.id);return true;}).slice(0,MAX_FIELDERS-9);
 }
 function positions(g,params={}){
  const list=extraRoster(g),n=Math.max(0,Math.min(MAX_FIELDERS-9,list.length,Number.isInteger(params.count)?params.count:list.length));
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
  if(!consume(v,side,id))return false;if(v.armed?.[side]===id)v.armed[side]=null;v.expire=(v.expire||[]).filter(x=>x!==id);
  let value=true, rewindFrom=id==='rewind'?replay(g):null;
  if(id==='four'){g.outsNeeded=4;if(g.next==='half'&&g.outs<4)g.next='pitch';}
  if(id==='loaded'){const order=g.lineups[side],index=g.battingIndex[side],used=new Set([...g.baseIds,g.batter.id]);if(g.batFinished)used.add(order[(g._varietyRepeat?.next??(index+1)%9)].id);const filled=[];for(let i=0;i<3;i++){if(g.baseIds[i])continue;let runner;for(let j=1;j<=order.length;j++){const p=order[(index-j+order.length)%order.length];if(!used.has(p.id)){runner=p;break;}}if(!runner)continue;used.add(runner.id);g.bases[i]=true;g.baseIds[i]=runner.id;g.basePitcherIds[i]=g.pitcher.id;filled.push(i);}value={filled};}
  if(id==='all'){value=positions(g,params);v.regular=regularPositions(g,params);}
  if(id==='straight'){g.variantRules.noBreaking=true;g.pitchType='fast';}
  if(id==='repeat'){const player=params.player||g.batter.id;g._varietyRepeat={id:player,next:g._varietyRepeat?.next??(g.battingIndex[g.side]+1)%9};g.batFinished=false;g.next='pitch';g.resetCount();}
  if(id==='super'){const runner=g.baseIds[params.base];const roster=g.teams[side].batters.filter(p=>!g.lineups[side].some(b=>b.id===p.id)&&!g.removedPlayers[side].includes(p.id));const sub=roster.find(p=>p.id===params.player)||roster.sort((a,b)=>b.run-a.run)[0];if(sub){const idx=g.lineups[side].findIndex(p=>p.id===runner);if(idx>=0){const old=g.lineups[side][idx];g.lineups[side][idx]={...sub,fieldPos:old.fieldPos};g.baseIds[params.base]=sub.id;g.removedPlayers[side].push(old.id);if(!g.participants[side].includes(sub.id))g.participants[side].push(sub.id);}}value={id:g.baseIds[params.base],paid:false};}
  if(id==='bet')value={amount:params.bet,start:g[side+'Score'],term:v.config.betTerm,settled:false,side};
  if(id==='rewind'){const undo=g._varietyUndo;g.restoreVarietyPitch(undo);g._varietyUndo=null;w.resume='prepare';}
  let clash=false;
  if(id==='all'&&activeEffects(g).includes('solo')||id==='solo'&&activeEffects(g).includes('all')){delete v.effects.all;delete v.effects.solo;v.regular=null;v.clashes.push('defense');v.expire=v.expire.filter(x=>x!=='all'&&x!=='solo');clash=true;}
  else v.effects[id]=value;
  if(id==='rewind')v.tally[side].rewind++;
  const combo=!clash&&(id==='super'&&v.effects.loaded?'満塁×スーパー代走':id==='repeat'&&v.effects.four?'4アウト×おかわり':id==='straight'&&v.effects.loaded?'満塁×直球限定':id==='bet'&&v.effects.super?'スーパー代走×BET':null);
  w.changed=true;v.last={clash,combo,id,side,serial:++v.serial,at:g.time,window:w.id,detail:id==='bet'?value.amount:id==='all'?9+value.length:id==='loaded'?value.filled:id==='super'?value.id:id==='rewind'?rewindFrom:null};v.log.push({...v.last,detail:id==='rewind'?null:v.last.detail,inning:g.inning,half:g.half});if(v.log.length>100)v.log.shift();
  // A brief shared card reveal, and players may continue after it.
  w.revealDuration=id==='rewind'?2700:clash?2300:['loaded','all','solo','far','reverse'].includes(id)?2400:1900;if(w.roulette)w.revealDuration=Math.max(w.revealDuration,2200);w.revealUntil=g.phaseTime+w.revealDuration;g.touch=null;g.notify();return true;
 }
 function legalCards(g,side,kind=g.variety?.window?.kind){return [...new Set(inventory(g.variety,side))].filter(id=>available(g,side,id,kind));}
 // Arm one card without consuming it. Hidden from the other team until it activates.
 function arm(g,side,id){
  const v=g.variety,w=v?.window;if(!w||g.mirror||g.paused||g.startBlocked||!w.holding[side]||w.ready[side]||!['home','away'].includes(side)||['chaos','roulette'].includes(v.config.mode))return false;
  if(id!==null&&(!inventory(v,side).includes(id)||id==='bow'||!v.config.enabled.includes(id)||(v.usedMatch[side][id]||0)>=v.config.rules[id].max))return false;
  v.armed[side]=v.armed[side]===id?null:id;v.serial++;g.notify();return true;
 }
 function inspectable(g){
  if(!g.variety||g.startBlocked||g.paused||['chaos','roulette'].includes(g.variety.config.mode))return false;
  return g.phase==='aim'||g.phase==='result'&&g.phaseTime>=200&&(!g.field||g.field.runners.every(r=>r.out||Math.abs(r.progress-(r.target??r.start))<=.01));
 }
 function inspect(g,side){
  if(g.mirror||!inspectable(g)||!['away','home'].includes(side))return false;
  return open(g,g.phase==='result'?'result':'pitch',{inspect:side});
 }
 function open(g,kind,opts={}){const v=g.variety;if(!v||g.mirror||v.window)return false;
  if(kind==='half')begin(g);if(kind==='result')capture(g);
  const auto=['chaos','roulette'].includes(v.config.mode),human=s=>g.onlineGame||g.boardLocal||s===g.userSide;
  const w={id:++v.serial,kind,ready:{away:false,home:false},holding:{away:false,home:false},resume:kind==='half'?'prepare':kind==='pitch'?'aim':'result',changed:false,revealUntil:0,offerUntil:kind==='half'?2700:kind==='result'?1800:0,deadlines:{home:0,away:0},ack:{},roulette:auto&&kind==='half'};
  v.window=w;
  const options={},choices={};
  for(const side of ['away','home']){
   const legal=legalCards(g,side,kind),armed=v.armed[side];
   // Ordinary result windows no longer interrupt play for cards usable at the next pitch.
   const urgent=legal.filter(id=>id==='rewind'||id==='repeat'||id==='four'&&g.outs>=3);
   options[side]=kind==='result'&&v.config.mode!=='chaos'?urgent:legal;
   let pick=null;
   if(opts.inspect!==side&&armed&&legal.includes(armed))pick=armed;
   else if(auto){
    const roulette=v.config.mode==='roulette';
    if((roulette?kind==='half':kind!=='pitch'&&(v.config.trigger!=='half'||kind==='half'))&&Math.random()*100<v.config.chance)
     pick=weighted(options[side].filter(id=>v.config.rules[id].auto&&(id!=='rewind'||!v.autoRewind?.[side])),v);
   }else if(!opts.inspect&&!human(side))pick=chooseCPU(g,side,options[side].filter(id=>id!=='rewind'||!v.autoRewind?.[side]),kind);
   choices[side]=pick;
   // Only a half start or a real third-out/repeat opportunity creates a passive offer.
   // Rewind can be armed beforehand or the hand can be opened during the result.
   const offer=!opts.autoOnly&&!auto&&human(side)&&(kind==='half'&&legal.length||kind==='result'&&urgent.length);
   w.ready[side]=!(offer||opts.inspect===side||pick);
   if(opts.inspect===side){w.holding[side]=true;w.deadlines[side]=25000;}
  }
  if(w.ready.away&&w.ready.home){v.window=null;return false;}
  g.setPhase('variety-window');g.touch=null;
  for(const side of ['away','home']){
   const id=choices[side];if(id&&apply(g,side,id,decisionParams(g,side,id))&&id==='rewind'){v.autoRewind??={home:false,away:false};v.autoRewind[side]=true;}
   if(opts.inspect!==side&&(id||auto||!human(side)))w.ready[side]=true;
  }
  if(w.ready.away&&w.ready.home&&!w.revealUntil){v.window=null;g.setPhase(kind==='pitch'?'aim':kind==='result'?'result':'intro');return false;}
  if(auto&&kind==='half'&&w.revealUntil){w.revealDuration=Math.max(w.revealDuration,2200);w.revealUntil=w.revealDuration;}
  if(kind==='result')g._varietyResultSeen=true;
  g.notify();return true;
 }
 // Compact authoritative recording used for the rewind animation, not physics.
 function capture(g){
  if(!g.variety||g.mirror||!['pitch','miss','field','result'].includes(g.phase))return;
  const r=g._varietyReplay??={frames:[],at:-1e9};
  if(g.time-r.at<85&&g.phase!=='result')return;r.at=g.time;
  const point=(x,y,z)=>[x,y,z].map(n=>Math.round((Number(n)||0)*100)/100);
  let ball,actors=[];
  if(g.field){const f=g.field;ball=point(f.ball.x,f.ball.y,f.ball.z);actors=f.fielders.slice(0,9).map((p,i)=>[i,...point(p.x,p.y,0).slice(0,2)]);actors.push(...f.runners.slice(0,4).map((p,i)=>[9+i,...point(p.x,p.y,0).slice(0,2)]));}
  else if(g.pitch){const u=Math.min(1.24,g.pitch.progress||0),p=g.pitchAt(u);ball=point(p.x*.68,17.2*(1-u)+.6,2.1-.85*u-p.y*.62);}
  if(!ball)return;const last=r.frames.at(-1);if(last&&JSON.stringify(last[0])===JSON.stringify(ball)&&JSON.stringify(last[1])===JSON.stringify(actors))return;
  r.frames.push([ball,actors]);if(r.frames.length>96)r.frames.shift();
 }
 function replay(g){capture(g);const a=g._varietyReplay?.frames||[];return a.length?Array.from({length:Math.min(a.length,24)},(_,i)=>a[Math.round(i*(a.length-1)/Math.max(1,Math.min(a.length,24)-1))]):[];}
 function hold(g,side,id){const w=g.variety?.window;if(!w||w.id!==id||g.mirror||g.startBlocked||g.paused||!['away','home'].includes(side)||w.ready[side]||w.holding[side])return false;
  w.holding[side]=true;w.deadlines??={home:0,away:0};w.deadlines[side]=g.phaseTime+25000;g.notify();return true;}
 function ready(g,side,id){const w=g.variety?.window;if(!w||w.id!==id||g.mirror||g.startBlocked||!['away','home'].includes(side)||w.ready[side])return false;w.ready[side]=true;w.holding[side]=false;g.notify();return true;}
 function timeout(w,side){return w.holding?.[side]?(w.deadlines?.[side]||w.deadline||25000):w.offerUntil??w.deadline??(w.kind==='half'?2700:1800);}
 function tick(g,dt){const v=g.variety,w=v.window;if(!w)return;g.phaseTime+=dt;g.time+=dt;
  for(const side of ['home','away'])if(!w.ready[side]&&g.phaseTime>=timeout(w,side)){w.ready[side]=true;w.holding[side]=false;g.notify();}
  if(!w.ready.home||!w.ready.away||g.phaseTime<w.revealUntil)return;
  v.window=null;
  if(w.resume==='prepare'){g.prepare();return;}
  if(w.resume==='aim'){g.setPhase('aim');g.notify();return;}
  g.setPhase('result');g._varietyResultSeen=true;g.phaseTime=19000;g.notify();
 }
 function wire(v,side){if(!v)return null;return {config:{...v.config,deck:[]},halfStarted:!!v.halfStarted,expire:[...(v.expire||[])],hands:{[side]:v.hands[side].slice(),[other(side)]:[]},otherCount:v.hands[other(side)].length,used:{...v.used},usedMatch:clone(v.usedMatch),effects:clone(v.effects),regular:v.regular,outed:v.outed,armed:{[side]:v.armed?.[side]||null,[other(side)]:null},clashes:v.clashes,tally:v.tally,deal:v.deal,window:v.window?clone(Object.fromEntries(Object.entries(v.window).filter(([k])=>k!=='remoteCommands'))):null,serial:v.serial,last:v.last?{...v.last,detail:v.last.id==='rewind'&&v.last.window!==v.window?.id?null:v.last.detail}:null,lastBet:v.lastBet,log:v.log.slice(-40).map(({detail,...l})=>({...l,detail:l.id==='rewind'?null:detail})),halfKey:v.halfKey};}
 globalThis.NightVariety={cards,ids,meta,presets,MAX_FIELDERS,duration,timing,summary,activeEffects,config,preset,create,migrate,draw,begin,available,reasons,legalCards,inventory,consume,apply,open,hold,tick,timeout,ready,wire,extraRoster,positions,regularPositions,other,repeatCandidates,beforePitch,afterAtBat,chooseCPU,inspect,inspectable,arm,capture,replay};
})();
