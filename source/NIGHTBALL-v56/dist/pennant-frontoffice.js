/* NIGHTBALL: only the active league owns these economies and training plans.
 * No global roster writes, background timers, network, or Math.random calls. */
(()=>{
 'use strict';
 const tr=(ja,zh,ko)=>({ko,'zh-TW':zh}[window.NightI18n?.language]||ja);
 const own=(obj,key)=>Object.hasOwn(obj||{},key);
 const safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999999;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const sum=(a,fn)=>a.reduce((s,x)=>s+fn(x),0);
 const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
 const draw=(p,key)=>hash(p.id+'/'+p.season+'/'+key);
 const roster=(p,c=p.clubId)=>{const r=p.clubRoster(c);return [...r.batters,...r.pitchers];};
 const member=(p,id,c=p.clubId)=>roster(p,c).find(q=>q.id===id);
 const club=id=>id&&id!=='fa'?(NightTeams.get(id)?.mark||NightTeams.get(id)?.short||id):'FA';
 const pitch=q=>q.pos==='P'||!!q.velocity;
 const pos=q=>pitch(q)?'P':q.pos;
 const stat=(p,id,c=p.clubId)=>p.playerStats?.[c+'/'+id]||{};
 const label=k=>({
   contact:tr('ミート','打擊','정확'),power:tr('パワー','長打','파워'),run:tr('走力','速度','주력'),field:tr('守備','守備','수비'),
   velocity:tr('球速','球速','구속'),control:tr('制球','控球','제구'),movement:tr('変化','變化','변화'),stamina:tr('持久力','體力','체력'),
   rest:tr('休養','休息','휴식'),auto:tr('おまかせ','自動','자동')
 })[k]||k;
 const grades=q=>pitch(q)?['control','velocity','movement','stamina']:['contact','power','run','field'];
 const val=q=>round(sum(grades(q),k=>k==='velocity'?q[k]-75:(q[k]||60))/4);
 const year=p=>p.season||1;
 const age=(p,q)=>p.ageOf?.(q.id)??p.ages?.[q.id]??(21+hash(p.id+'/'+q.id)%13);

 function fresh(p){
   return {v:1,season:year(p),cash:4600,earned:0,spent:0,ledger:[],moves:[],contracts:{},holds:{},
    plan:{},lock:{},development:{},lastGames:[],monthly:{},monthlyAwards:[],trained:{},annual:[],salaryBase:0,
    watch:[],scans:[],market:[],pipeline:[],auto:true,bidDay:1,flags:{},coach:null,log:[],terms:{},release:[],
    awards:{},seen:[],forms:{},notices:[],foreign:{},players:{},streak:0,opening:4600};
 }
 function onRestore(p){
   if(!p.office)return true;
   const o=p.office;
   if(o.v!==1||o.season!==year(p)||!['cash','earned','spent','opening','salaryBase'].every(k=>safe(o[k]))||
     !['contracts','holds','plan','lock','development','trained','monthly','flags','forms','foreign','terms','players','awards'].every(k=>o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))||
     !['ledger','moves','annual','watch','scans','market','pipeline','log','release','lastGames','monthlyAwards','seen','notices'].every(k=>Array.isArray(o[k]))||
     !Object.values(o.contracts).every(c=>c&&safe(c.until)&&safe(c.wage)&&c.wage<=250&&(!c.next||safe(c.next)&&c.next<=250))||
     !o.ledger.every(r=>r&&Number.isSafeInteger(r.amount)&&safe(r.balance))||
     sum(o.ledger,r=>Math.max(r.amount,0))!==o.earned||sum(o.ledger,r=>Math.max(-r.amount,0))!==o.spent||
     o.lastGames.some(x=>!x||!safe(x.homeScore)||!safe(x.awayScore))||
     o.market.some(q=>!q||typeof q.id!=='string'||!safe(q.fee)||!safe(q.wage)||q.wage>250)||
     o.scans.some(x=>!x||![1,2,3].includes(x.level)||!safe(x.until))||
     o.bid&&(!safe(o.bid.amount)||!safe(o.bid.reply)||!Array.isArray(o.bid.rivals)||![1,2,3].includes(o.bid.years))||
     o.protectedIds&&!Array.isArray(o.protectedIds)||
     !safe(o.bidDay)||o.cash!==o.opening+o.earned-o.spent)throw Error('Invalid pennant ledger');
   return true;
 }
 function post(p,amount,text,tag){
   const o=book(p);
   if(tag&&own(o.flags,tag))return false;
   if(!safe(o.cash+amount)||!safe(o.earned+Math.max(0,amount))||!safe(o.spent+Math.max(0,-amount)))return false;
   o.cash+=amount;o.earned+=Math.max(0,amount);o.spent+=Math.max(0,-amount);
   o.ledger.unshift({year:year(p),day:p.played,text,amount,balance:o.cash});
   if(tag)o.flags[tag]=true;
   return true;
 }
 const wage=(p,q)=>p.office?.contracts?.[q.id]?.wage??clamp(round((val(q)-30)*1.15),14,110);
 const wish=(p,q)=>{const s=stat(p,q.id);return clamp(wage(p,q)+round(((s.rbi||0)+(s.hr||0)*2+(s.k||0))/Math.max(1,p.totalGamesAll)*4)+(age(p,q)>34?-3:1),12,135);};
 function book(p){
   if(!p.office){
    const o=p.office=fresh(p);
    for(const q of roster(p))o.contracts[q.id]={wage:wage(p,q),until:year(p)};
    o.salaryBase=sum(Object.values(o.contracts),x=>x.wage);
    // Existing saves begin accounting on the first visit. No phantom back-pay or gate receipts.
    if(o.salaryBase>o.cash)post(p,o.salaryBase-o.cash+500,'開幕補助');
    post(p,-o.salaryBase,'今季年俸一括','payroll');
   }
   return p.office;
 }
 function funds(p){
   const o=book(p),all=roster(p),now=sum(all,q=>wage(p,q)),future=n=>sum(all,q=>{
    const c=o.contracts[q.id];return c?.until>=year(p)+n?(c.next??c.wage):0;
   });
   return {cash:o.cash,earned:o.earned,spent:o.spent,now,committed:future(1),later:future(2),
    budget:Math.max(0,Math.min(1200,o.cash-Math.max(360,future(1)-1450)))};
 }
 function note(p,t){const o=book(p);o.log.unshift({year:year(p),day:p.played,text:t});o.log.length=Math.min(o.log.length,32);p.pushNews?.(t);}
 function countForeign(p,id=p.clubId){return roster(p,id).filter(q=>p.office?.foreign?.[q.id]||q.registration==='foreign').length;}
 function limit(p){let n=p.foreignLimit??p.customLeague?.foreignLimit;return Number.isInteger(n)&&n>=0?n:Infinity;}
 function canMove(p,id,to){
   if(!p.office?.foreign?.[id]&&p.customPlayers?.[id]?.registration!=='foreign')return true;
   return !to||to==='fa'||!Number.isFinite(limit(p))||countForeign(p,to)<limit(p);
 }
 function protectedId(p,id){return !!p.office?.lock?.[id];}
 function onMove(p,id,from,to){
   if(!p.managed&&!p.office)return;
   const o=book(p),q=to!=='fa'&&to?member(p,id,to):null;
   if(o.trade&&[o.trade.give,o.trade.get].includes(id))o.trade=null;
   if(o.bid?.id===id)o.bid=null;
   if(q&&!o.contracts[id])o.contracts[id]={wage:wage(p,q),until:year(p)};
   if(from===p.clubId&&to!==from){
    delete o.lock[id];delete o.plan[id];delete o.holds[id];delete o.forms[id];
    if(Array.isArray(p.order))p.order=p.order.filter(x=>x!==id);
    if(p.fielding)p.fielding=Object.fromEntries(Object.entries(p.fielding).filter(([,v])=>v!==id));
   }
   o.moves.unshift({id,name:q?.name||o.contracts[id]?.name||id,from,to,season:year(p),day:p.played});
   o.moves.length=Math.min(o.moves.length,180);
 }
 function onDraft(p,c,q){
   if(!p.managed&&!p.office)return;
   const o=book(p);
   o.contracts[q.id]={wage:18,from:year(p)+1,until:year(p)+1,role:'rookie'};
 }
 function onSeasonEnd(p){
   if(!p.managed&&!p.office)return;
   const o=book(p);if(o.closed===year(p))return;
   const rank=p.standings().find(r=>r.id===p.clubId)?.rank||p.clubs.length;
   post(p,Math.max(60,600-rank*50)+(p.postseason?.champion===p.clubId?250:0),'分配金 '+rank+'位','finish');
   // Auto renew is conservative. No unsigned release, bidding or surrender of a protected player.
   const retiring=new Set((p.retirementList?.()||[]).map(q=>q.id));
   for(const q of roster(p)){
    if(retiring.has(q.id))continue;
    const c=o.contracts[q.id]||={wage:wage(p,q),until:year(p)};
    if(c.until<=year(p)){c.next=o.auto&&!o.lock[q.id]&&!o.holds[q.id]?wish(p,q):c.wage;c.until=year(p)+1;}
   }
   finishMonth(p,o.month);
   o.annual.unshift({season:year(p),opening:o.opening,earned:o.earned,spent:o.spent,cash:o.cash,monthly:o.monthlyAwards,rank,
    games:p.totalGamesAll,innings:p.rulesFor?.(p.fixture)?.innings||1,payroll:o.salaryBase,retired:o.notices.filter(x=>x.retiring)});
   o.closed=year(p);
 }
 function onSeasonStart(p){
   if(!p.managed&&!p.office)return;
   const prev=book(p);if(prev.season===year(p))return;
   const o=p.office=fresh(p);
   for(const k of ['plan','lock','annual','moves','contracts','auto','foreign','log','coach','players','awards'])o[k]=prev[k];
   o.cash=o.opening=prev.cash;
   for(const id of p.departed||[]){delete o.contracts[id];delete o.lock[id];delete o.plan[id];delete o.foreign[id];}
   const all=roster(p);
   for(const q of all){
    const c=o.contracts[q.id]||={wage:wage(p,q),until:year(p)};
    if(c.next){c.wage=c.next;delete c.next;}
    if(c.until<year(p))c.until=year(p);
   }
   o.salaryBase=sum(all,q=>wage(p,q));
   if(o.cash>9000)post(p,-(o.cash-9000),'上限超過分を本部へ');
   post(p,1450,'年間運営費','allowance');
   if(o.salaryBase+350>o.cash)post(p,o.salaryBase+350-o.cash,'選手雇用の維持補助','aid');
   post(p,-o.salaryBase,'今季年俸一括','payroll');
   if(o.coach&&(!o.auto||!post(p,-80,'コーチ継続','coach')))o.coach=null;
 }
 // Temporary effects are applied only to copied pennant rosters, never their static source.
 function form(p,out){
   const o=p.office;if(!o||out.id!==p.clubId||o.season!==year(p))return out;
   for(const k of ['batters','pitchers'])out[k]=out[k].map(q=>{
    const t=o.forms[q.id];if(!t||!t.delta||!grades(q).includes(t.attr))return q;
    return {...q,[t.attr]:clamp((q[t.attr]||60)+t.delta,t.attr==='velocity'?100:20,t.attr==='velocity'?170:99)};
   });
   return out;
 }
 const defPlan=q=>pitch(q)?(q.role==='SP'?'stamina':'control'):['C','SS','2B'].includes(q.pos)?'field':q.power>=q.contact?'power':'contact';
 function train(p,b,player,s){
   const o=book(p),id=player.id,attr=o.plan[id]||(o.auto?defPlan(player):null);
   if(!attr)return;
   const m=o.development[id]||={fatigue:0,progress:0,gained:0,work:0,age:age(p,player),curve:hash(p.id+id)%2?'early':'late'};
   const injured=p.injuredIds(p.clubId).includes(id),rest=attr==='rest'||injured,farm=!!p.farmMoves?.[id];
   const used=(s.pa||0)+(s.outs||0)+(s.pitches||0)>0;
   m.work+=used?1:0;m.fatigue=clamp(m.fatigue+(rest?-35:!used?-8:pitch(player)?Math.min(50,(s.pitches||12)/2):7),0,100);
   if(rest){
    if(injured&&attr==='rest'&&p.injuries[id].returnRound>p.round+1&&draw(p,'rehab'+b+id)%3===0)p.injuries[id].returnRound--;
    delete o.forms[id];m.reason=injured?'rehab':'rest';return;
   }
   const coach=(o.coach==='pitch')===pitch(player)&&!!o.coach;
   const prime=m.curve==='early'?m.age<=24:m.age>=26&&m.age<=31;
   const f=grades(player).includes(attr)?attr:defPlan(player),strong=used&&((s.hr||0)>0||s.h>=2||((s.k||0)>=3&&!s.runs));
   const delta=m.fatigue>=78?-3:strong?2:used&&((s.ab>=4&&!s.h)||(s.runs||0)>=4)?-2:0;
   o.forms[id]={attr:f,delta,reason:delta===-3?'fatigue':delta<0?'slump':delta>0?'hot':'normal'};
   // Exposure and practice, normalized against total fixtures. At most two points per season.
   m.progress+=(used?1:.42)*(farm?1.15:1)*(coach?1.35:1)*(prime?1.28:1)*(m.fatigue>=78?.6:1)*170/Math.max(p.totalGamesAll,1);
   if(m.progress>=100&&m.gained<2){
    m.progress-=100;const rating=p.ratingMods[id]||={};
    const before=(player[f]||60)-(m.prev===f?m.prevDelta||0:0);
    if(before<(f==='velocity'?170:99)){
     rating[f]=(rating[f]||0)+1;m.gained++;m.attr=f;m.before=before;m.after=before+1;
     m.reason=prime&&m.gained===2?'breakout':coach?'coach':farm?'farm':'practice';
     if(m.reason==='breakout')note(p,player.name+' が覚醒！ '+label(f)+' +1');
    }
   }
   m.prev=f;m.prevDelta=delta;
 }
 const points=s=>(s.h||0)*2+(s.hr||0)*4+(s.rbi||0)+(s.k||0)+(s.outs||0)*.3-(s.runs||0);
 function finishMonth(p,month){
   const o=book(p);if(!month||o.monthlyAwards.some(a=>a.month===month))return;
   const winner=Object.values(o.monthly).filter(a=>a.count>0).sort((a,b)=>b.score-a.score)[0];
   if(winner)o.monthlyAwards.unshift({month,...winner});o.monthly={};
 }
 function onGame(p,f,result,g){
   if((!p.managed&&!p.office)||!f||!result||![f.home,f.away].includes(p.clubId)||p.postseason)return;
   const o=book(p);if(o.seen.includes(f.id))return;o.seen.push(f.id);
   const n=p.played,status=p.standings().find(r=>r.id===p.clubId);
   const margin=(result.homeScore-result.awayScore)*(f.home===p.clubId?1:-1);
   o.streak=margin>0?Math.max(1,o.streak+1):margin<0?Math.min(-1,o.streak-1):0;
   if(f.home===p.clubId)post(p,round((1850+(status.rank<=2?250:0)+(margin>0?200:0))/Math.ceil(p.totalGamesAll/2)),'主催 · '+club(f.away),f.id);
   const c=p.calendar?.().find(x=>x.id===f.id),month=c?.date?.slice(0,7)||String(Math.floor((n-1)/25)+1);
   if(o.month!==month){finishMonth(p,o.month);o.month=month;}
   let star=null;
   for(const q of roster(p)){
    const id=q.id,k=p.clubId+'/'+id;
    const fromLive=g?.box||g?.pitchingStats;
    // Batting k = times struck out, pitching h = hits allowed. Never count
    // those as strikeouts earned or the pitcher's own base hits.
    const bat=fromLive?g.box?.[id]:g?.stats?.[k],arm=fromLive?g.pitchingStats?.[id]:g?.stats?.[k];
    const diff={};
    for(const i of ['pa','ab','h','hr','rbi'])diff[i]=bat?.[i]||0;
    for(const i of ['outs','k','runs','pitches'])diff[i]=arm?.[i]||0;
    if(diff.pa||diff.outs||diff.pitches){
     o.trained[id]={day:n,date:c?.date,id:f.id,h:diff.h,k:diff.k,outs:diff.outs,pa:diff.pa};
     const a=o.monthly[id]||={id,name:q.name,score:0,count:0};a.score+=points(diff);a.count++;
     if(!star||points(diff)>star.value)star={id,name:q.name,value:points(diff),...diff};
    }
    train(p,n,q,diff);
   }
   const latest={...f,homeScore:result.homeScore,awayScore:result.awayScore,rank:status.rank,day:n,date:c?.date,star:star?.value>0?star:null,
     prevRank:o.lastGames[0]?.rank||null,streak:o.streak};
   o.lastGames.unshift(latest);o.lastGames.length=Math.min(16,o.lastGames.length);
   if(o.trade&&(n>o.trade.expiry||p.completed)){note(p,'トレード打診の期限が終了');o.trade=null;}
   if(p.completed)finishMonth(p,month);
 }
 const reject=t=>({ok:false,text:t||tr('条件が変わりました。選び直してください','條件已變更，請重新選擇','조건이 변경되었습니다. 다시 선택해 주세요')});
 const ok=text=>({ok:true,text:text||tr('保存しました','已儲存','저장 완료')});
 const noCash=()=>reject(tr('補強予算が足りません','補強預算不足','영입 예산이 부족합니다'));
 const closed=()=>reject(tr('受付期間外です','非受理期間','접수 기간이 아닙니다'));
 function pending(p){
   const o=p.office;
   return o?.bid&&p.faActive?tr('FAの返答を確認','查看 FA 回覆','FA 답변 확인'):o?.trade&&p.played>=o.trade.reply?tr('トレードの返答','交易回覆','트레이드 답변'):o?.scans?.some(s=>!s.read&&s.until<=p.played)?tr('調査報告が届きました','收到球探報告','스카우트 보고 도착'):'';
 }
 function pendingTab(p){
   const o=p.office;
   return o?.scans.some(x=>!x.read&&x.until<=p.played)&&!o.bid&&!(o.trade&&p.played>=o.trade.reply)?'training':'front';
 }
 function feasible(p,c,id){
   const r=p.clubRoster(c),away=new Set([...p.injuredIds(c),...p.farmIds(c),id]);
   const hit=r.batters.filter(q=>!away.has(q.id)),pit=r.pitchers.filter(q=>!away.has(q.id));
   return hit.length>=10&&pit.length>=5&&hit.some(q=>q.pos==='C'||q.positions?.includes('C'))&&pit.some(q=>!q.role||q.role==='SP');
 }
 const rivals=p=>p.clubs.filter(c=>c.id!==p.clubId);
 const need=(a,q)=>a.filter(x=>pos(x)===pos(q)).length<=(pitch(q)?9:2);
 function tradeQuote(p,team,get,give){
   if(p.completed||p.postseason||p.offseason||p.played>Math.floor(p.totalGamesAll*.8)&&!p.office?.trade)return closed();
   if(!rivals(p).some(c=>c.id===team))return reject();
   const mine=roster(p),theirs=roster(p,team),take=theirs.find(q=>q.id===get),send=mine.find(q=>q.id===give);
   if(!take||!send||take.id===send.id||protectedId(p,give))return reject(tr('所属または保護設定を確認','請確認所屬或保護設定','소속 또는 보호 설정 확인'));
   if(!canMove(p,get,p.clubId)||!canMove(p,give,team))return reject('登録枠');
   const price=(q,arr)=>val(q)+round((27-age(p,q))*.55)+Math.max(0,(p.office?.contracts[q.id]?.until||0)-year(p))*2+(need(arr,q)?5:0)-round(wage(p,q)*.1);
   const req=price(take,theirs),value=price(send,theirs);
   const diff=value-req;
   const fee=Math.max(0,wage(p,take)-wage(p,send));
   const alt=mine.filter(q=>q.id!==give&&!protectedId(p,q.id)&&pitch(q)===pitch(take)&&price(q,theirs)>=req-2)
    .sort((a,b)=>price(a,theirs)-price(b,theirs)).find(q=>feasible(p,p.clubId,q.id));
   const reason=diff>=-2?'OK':need(theirs,take)?tr('相手の薄いポジション','對方陣容薄弱','상대 뎁스 부족'):tr('年齢・戦力・契約が不均衡','年齡、實力、合約不對等','나이·전력·계약 불균형');
   return {ok:true,fee,diff,alt:alt?.id,reason,get,give,team,rating:val(take)-val(send),take:take.name,send:send.name};
 }
 const allowedPos=['P','C','1B','2B','3B','SS','LF','CF','RF'];
 const zones=()=>[tr('北部','北部','북부'),tr('中部','中部','중부'),tr('南部','南部','남부')];
 const zone=(p,id)=>draw(p,id+'zone')%3;
 const aim=(q,k)=>k==='all'||pos(q)===k;
 const rookies=p=>p.offseason?.pool||Array.from({length:p.clubs.length*2+4},(_,i)=>p.makeRookie(year(p),i));
 function survey(p,q){
   const list=book(p).scans.filter(s=>s.zone===zone(p,q.id)&&aim(q,s.position)&&s.until<=p.played);
   const level=Math.min(3,sum(list,s=>s.level));
   return {level,spread:[13,8,4,1][level]};
 }
 function importPool(p,position){
   if(!allowedPos.includes(position))return [];
   const a=[],nick=['アンダー','マルロ','ハーディ','ロハン','ルイス','マッキー','ディーン','ニコ','モレノ','アラン','バリー','ラルフ'];
   for(let i=0;i<3;i++){
    const seed=draw(p,'import/'+position+'/'+i),q=p.makeVeteran(year(p),90+allowedPos.indexOf(position)*9+i*3+(position==='P'?2:0));
    const id='international-'+year(p)+'-'+position+'-'+i;
    a.push({...q,id,pos:position,name:nick[seed%12]+'・'+String.fromCharCode(65+(seed>>>8)%26),registration:'foreign',
     role:position==='P'?(i===0?'SP':'RP'):undefined,no:61+i,fee:50+val(q)+seed%41,wage:val(q),adapt:55+seed%43});
   }
   return a;
 }
 function protectedList(p,c){
   const o=book(p),list=roster(p,c).filter(q=>!o.foreign[q.id]&&!q.id.startsWith('draft-'+year(p)+'-'));
   const cap=Math.min(8,list.length);
   const ids=list.sort((x,y)=>val(y)-val(x)).map(x=>x.id);
   return c===p.clubId&&o.protectedIds?o.protectedIds.filter(id=>ids.includes(id)).slice(0,cap):ids.slice(0,cap);
 }
 function eligibleComp(p,c){
   if(!p.isNPB)return [];
   const keep=new Set(protectedList(p,c)),o=book(p);
   return roster(p,c).filter(q=>!keep.has(q.id)&&!o.lock[q.id]&&q.registration!=='foreign'&&!o.foreign[q.id]&&
    !q.id.startsWith('draft-'+year(p)+'-')&&!p.offseason?.retiring?.some(x=>x.id===q.id)&&!p.injuries[q.id]&&o.contracts[q.id]?.from!==year(p)+1&&feasible(p,c,q.id))
    .sort((a,b)=>val(b)-val(a));
 }
 function offerPool(p,q){
   return rivals(p).filter(t=>t.id!==q.previousClub).map(c=>{
    const score=draw(p,q.id+c.id+'fa'),bonus=need(roster(p,c.id),q)?4:0;
    return {club:c.id,amount:Math.max(1,Math.min(p.offseason.fa.points[c.id],p.faCost(q)-8+bonus+score%11)),years:score%2+1,role:bonus?'first':'bench'};
   }).filter(x=>x.amount>=p.faCost(q)-10).sort((a,b)=>b.amount-a.amount).slice(0,2);
 }
 function actualDraft(p,chosen,lottery){
   const d=p.offseason;if(!d||p.draftDone)return closed();
   const available=()=>d.pool.filter(x=>!d.picks.some(y=>y.playerId===x.id)).sort((a,b)=>val(b)-val(a));
   const o=book(p);
   if(lottery&&d.pickIndex===0){
    const q=available().find(q=>q.id===chosen);if(!q)return reject();
    // Simultaneous first choices. Draw one winner per contested nomination;
    // remaining clubs reselect in reverse table order, same candidate IDs on restore.
    const bets=new Map();
    for(const c of d.order){
     const id=c===p.clubId?q.id:available()[draw(p,'first/'+c)%Math.min(3,d.pool.length)].id;
     if(!bets.has(id))bets.set(id,[]);bets.get(id).push(c);
    }
    const picks=new Map(),taken=new Set();
    for(const [id,clubs] of bets){
     const c=clubs[draw(p,'lottery/'+id)%clubs.length];picks.set(c,id);taken.add(id);
     if(clubs.length>1)o.pipeline.push({id,clubs,winner:c,name:d.pool.find(x=>x.id===id).name});
    }
    for(const c of d.order){
     const candidate=available().find(q=>q.id===picks.get(c))||available().find(q=>!taken.has(q.id));
     if(!candidate)return reject();
     p.applyDraftPick(c,candidate);
    }
    return ok(tr('第1巡が決まりました','第一輪完成','1라운드 완료'));
   }
   if(chosen&&chosen!=='auto'){
    if(!p.draftUserPick(chosen))return reject();p.runCpuPicks();
   }else if(chosen==='auto'){
    while(!p.draftDone){
     if(p.draftCpuPick())continue;
     const a=available(),q=o.watch.map(id=>a.find(x=>x.id===id)).find(Boolean)||a[0];
     if(!q||!p.draftUserPick(q.id))return reject();
    }
   }else if(!p.runCpuPicks())return reject();
   if(p.draftDone)p.ensureFaMarket();return ok();
 }
 function act(p,action,a={}){
   const o=book(p),q=member(p,a.id),off=p.offseason,s=year(p);
   if(p.currentGame)return reject(tr('試合を終えてから変更できます','請先完成比賽','경기를 마친 뒤 변경하세요'));
   switch(action){
    case'policy':o.auto=!o.auto;return ok();
    case'lock':
     if(!q)return reject();
     if(o.lock[q.id])delete o.lock[q.id];else o.lock[q.id]=true;
     return ok();
    case'coach':
     if(!['hit','pitch'].includes(a.kind)||o.coach===a.kind)return reject();
     if(funds(p).budget<80||!post(p,-80,a.kind==='pitch'?'投手コーチ':'打撃コーチ'))return noCash();
     o.coach=a.kind;return ok();
    case'practice':
     if(!q||![...grades(q),'rest','auto'].includes(a.kind))return reject();
     if(a.kind==='auto')delete o.plan[q.id];else o.plan[q.id]=a.kind;
     if(a.kind==='rest')delete o.forms[q.id];return ok();
    case'farm':
     if(!q||p.completed||p.postseason||a.on===!!p.farmMoves[q.id]||!p.setFarm(q.id,!!a.on))return reject(tr('登録人数・日程を確認','請確認人數與日期','정원·일정 확인'));
     if(a.on&&pitch(q)&&p.clubRoster(p.clubId).pitchers[p.pitcher]?.id===q.id)p.pitcher=p.starterIndexFor(p.clubId);
     return ok();
    case'pitch':{
     if(!q||!pitch(q)||!window.NightGame||p.completed||p.postseason||p.injuries[q.id])return closed();
     const r=p.trainNewPitch(q.id,a.kind);
     return r?ok(r.learned?tr('新球種を習得！','學到新球路！','새 구종 습득!'):tr('次の節で再挑戦','下輪再試','다음 라운드에 다시 도전')):reject();
    }
    case'hold':case'contract':case'release':{
     if(!q||!off||o.contracts[q.id]?.until>s||p.retirementList?.().some(k=>k.id===q.id))return closed();
     if(action==='hold'){o.holds[q.id]=true;return ok();}
     if(action==='release'){
      if(protectedId(p,q.id)||!feasible(p,p.clubId,q.id))return reject(tr('保護中か代替選手が足りません','名單受保護或人數不足','보호 중이거나 선수 부족'));
      if(!a.confirm)return reject();
      if(p.customPlayers[q.id])p.customPlayers[q.id]={...p.customPlayers[q.id],clubId:'fa'};
      else p.rosterMoves[q.id]='fa';
      delete p.farmMoves[q.id];delete o.contracts[q.id];delete o.holds[q.id];delete o.plan[q.id];
      if(p.injuries[q.id])p.injuries[q.id].clubId='fa';
      onMove(p,q.id,p.clubId,'fa');o.moves[0].name=q.name;
      o.release.push({id:q.id,pos:pos(q),name:q.name});note(p,q.name+' は契約満了');return ok();
     }
     const next=a.wage,yrs=a.years;
     if(![1,2,3].includes(yrs)||!safe(next)||next<1||next>200)return reject();
     const min=wish(p,q)-2*(yrs-1);
     if(next<min){o.holds[q.id]=true;return ok(tr('再提示の希望額','希望再報價','재제안 희망액')+' '+min+' B');}
     if(funds(p).committed+next>o.cash+1450-200)return noCash();
     o.contracts[q.id]={wage:wage(p,q),next,until:s+yrs,from:s+1};delete o.holds[q.id];
     note(p,q.name+' と'+yrs+'年契約（年俸'+next+' B）');return ok();
    }
    case'bulk':{
     if(!off)return closed();
     const retire=new Set((p.retirementList?.()||[]).map(x=>x.id));
     for(const pl of roster(p))if(!retire.has(pl.id)&&!o.holds[pl.id]&&!o.lock[pl.id]&&!(o.contracts[pl.id]?.until>s)){
      const next=wish(p,pl);if(funds(p).committed+next>o.cash+1250)break;
      o.contracts[pl.id]={wage:wage(p,pl),next,until:s+1,from:s+1};
     }
     return ok();
    }
    case'trade':{
     if(o.trade)return reject();
     const d=tradeQuote(p,a.team,a.get,a.give);if(!d.ok)return d;
     if(d.fee>funds(p).budget)return noCash();
     o.trade={...d,reply:p.played+1,expiry:p.played+3};return ok(tr('次戦終了後に返答','下一場比賽結束後回覆','다음 경기 후 답변'));
    }
    case'withdraw':o.trade=null;return ok();
    case'accept':{
     const t=o.trade;
     if(!t||t.reply>p.played||t.expiry<p.played||t.diff<-2)return closed();
     const d=tradeQuote(p,t.team,t.get,t.give);
     if(!d.ok||d.diff<-2||d.fee>funds(p).budget)return reject(tr('条件が変わりました','條件已變動','조건이 변경되었습니다'));
     if(!p.exchange?.(p.clubId,t.give,t.team,t.get))return reject(tr('投手・捕手などの登録条件を確認','請確認登錄條件','등록 요건 확인'));
     if(d.fee)post(p,-d.fee,'トレード差額 '+d.take);
     o.trade=null;note(p,d.take+' ⇄ '+d.send+'　トレード成立');return ok();
    }
    case'scout':{
     if(off||![0,1,2].includes(a.zone)||!['all',...allowedPos].includes(a.position)||![1,3,6].includes(a.length)||p.played+a.length>p.totalGamesAll)return closed();
     if(o.scans.some(x=>x.until>p.played))return reject(tr('派遣中','調查中','파견 중'));
     const cost=10+a.length*8;
     if(cost>funds(p).budget||!post(p,-cost,'スカウト '+zones()[a.zone]))return noCash();
     o.scans.push({zone:a.zone,position:a.position,level:[1,3,6].indexOf(a.length)+1,until:p.played+a.length,read:false});return ok();
    }
    case'report':for(const x of o.scans)if(x.until<=p.played)x.read=true;return ok();
    case'watch':
     if(!rookies(p).some(x=>x.id===a.id))return reject();
     if(o.watch.includes(a.id))o.watch=o.watch.filter(x=>x!==a.id);else o.watch.push(a.id);return ok();
    case'prepareDraft':
     if(!p.completed||p.playoffs!==false&&!p.postseasonCompleted||!p.beginOffseason())return closed();
     return ok();
    case'draft':return actualDraft(p,a.id,!!a.lottery);
    case'foreignLimit':
     if(p.customLeague?.foreignLimit!=null||p.played||year(p)!==1||![0,1,2,3,4,-1].includes(a.limit)||a.limit>=0&&countForeign(p)>a.limit)return closed();
     p.foreignLimit=a.limit===-1?null:a.limit;return ok();
    case'search':{
     if(!allowedPos.includes(a.position)||![125,155,195].includes(a.amount))return reject();
     const key=a.position+':'+a.amount;
     if(!o.flags['scan'+key]&&(funds(p).budget<12||!post(p,-12,'海外調査 '+a.position,'scan'+key)))return noCash();
     o.search={position:a.position,amount:a.amount};
     o.market=importPool(p,a.position).filter(x=>x.fee<=a.amount&&!p.customPlayers[x.id]);return ok();
    }
    case'import':{
     const r=o.market.find(x=>x.id===a.id);if(!r||p.customPlayers[r.id]||!a.confirm)return reject();
     if(countForeign(p)>=limit(p))return reject(tr('登録枠がいっぱいです','名額已滿','등록 정원 마감'));
     if(funds(p).budget<r.fee||!post(p,-r.fee,'海外契約 '+r.name,'fee:'+r.id))return noCash();
     p.customPlayers[r.id]={...r,clubId:p.clubId};p.ages[r.id]=24+draw(p,'age'+r.id)%9;
     o.foreign[r.id]=true;o.contracts[r.id]={wage:r.wage,until:s+1,from:s};
     o.market=o.market.filter(k=>k.id!==a.id);
     if(r.adapt<70)o.forms[r.id]={reason:'adjust',attr:grades(r)[0],delta:-2};
     onMove(p,r.id,'fa',p.clubId);note(p,'海外から '+r.name+' が加入');return ok();
    }
    case'protect':{
     if(!p.isNPB||!q||o.bid||o.foreign[q.id]||q.id.startsWith('draft-'+s+'-'))return reject();
     const a=protectedList(p,p.clubId);
     if(a.includes(q.id))o.protectedIds=a.filter(id=>id!==q.id);
     else if(a.length<8)o.protectedIds=[...a,q.id];
     else return reject(tr('先に保護枠を1つ空けてください','請先取消一個保護名額','보호 명단 한 자리를 비워 주세요'));
     return ok();
    }
    case'openFA':return p.ensureFaMarket()?ok():closed();
    case'bid':{
     const fa=off?.fa,r=fa?.pool.find(x=>x.id===a.id),old=o.terms[a.id];
     if(!r||!p.faActive||o.bid||!safe(a.amount)||a.amount<1||a.amount>fa.points[p.clubId]||![1,2,3].includes(a.years)||!['first','bench'].includes(a.role)||o.bidDay>10)return closed();
     if(old?.offers>=3||a.amount<=old?.amount)return reject(tr('前回より高い条件が必要です（3回まで）','請提高報價（最多3次）','이전보다 높은 제안(3회 이내)'));
     const rivals=offerPool(p,r),best=rivals[0],need=Math.max(p.faCost(r)-3,(best?.amount||0)+(best?.years||0)-a.years+(a.role==='first'?0:3));
     const comp=p.isNPB&&r.previousClub&&r.previousClub!==p.clubId&&r.previousClub!=='fa'?eligibleComp(p,p.clubId)[0]:null;
     const accepted=a.amount>=need;
     o.bid={id:a.id,amount:a.amount,years:a.years,role:a.role,comp:comp?.id||null,reply:o.bidDay+1,need,rivals,accepted,name:r.name};
     o.terms[a.id]={amount:a.amount,offers:(old?.offers||0)+1};return ok();
    }
    case'wait':if(!o.bid||o.bidDay>=o.bid.reply)return closed();o.bidDay++;return ok();
    case'declineBid':{
     const b=o.bid,best=b?.rivals?.[0];
     if(!b||!best||b.reply>o.bidDay||!p.faActive||!a.confirm)return closed();
     if(!p._faSignAt(b.id,best.club,best.amount))return reject();
     const c=o.contracts[b.id];
     if(c){c.until=s+best.years;c.from=s+1;c.role=best.role;}
     o.bid=null;note(p,b.name+' → '+club(best.club));return ok();
    }
    case'cancelBid':o.bid=null;return ok();
    case'sign':{
     const b=o.bid,r=off?.fa?.pool.find(x=>x.id===b?.id);
     if(!b||!p.faActive||!r||o.bidDay<b.reply||!b.accepted||!canMove(p,r.id,p.clubId)||!a.confirm)return closed();
     const comp=p.isNPB&&r.previousClub&&r.previousClub!=='fa'&&r.previousClub!==p.clubId;
     if(comp&&b.comp&&!eligibleComp(p,p.clubId).some(q=>q.id===b.comp))return reject();
     if(comp&&!b.comp&&funds(p).budget<40)return noCash();
     const prev=copy(p);
     if(!p._faSignAt(r.id,p.clubId,b.amount))return reject();
     if(comp&&b.comp&&!p.transfer?.(p.clubId,b.comp,r.previousClub)){Object.assign(p,prev);return reject();}
     if(comp&&!b.comp)post(p,-40,'FA金銭補償');
     o.contracts[r.id]={wage:wage(p,r),from:s+1,until:s+b.years,role:b.role};
     o.bid=null;note(p,r.name+' とFA契約');return ok();
    }
    case'outgoing':{
     if(!p.isNPB||!p.faActive||!q||protectedId(p,q.id)||o.contracts[q.id]?.until>s||!feasible(p,p.clubId,q.id)||o.foreign[q.id])return closed();
     const to=rivals(p).filter(c=>off.fa.points[c.id]>=p.faCost(q)).sort((a,b)=>val(roster(p,a.id)[0])-val(roster(p,b.id)[0]))[0];
     if(!to)return reject();
     o.out={id:q.id,name:q.name,pos:pos(q),to:to.id,cost:p.faCost(q)};return ok();
    }
    case'settleOut':{
     const t=o.out;if(!p.isNPB||!p.faActive||!t||!a.confirm||!member(p,t.id)||protectedId(p,t.id)||o.contracts[t.id]?.until>s||off.fa.points[t.to]<t.cost)return closed();
     const pool=eligibleComp(p,t.to);
     if(pool.length&&!pool.some(x=>x.id===a.id))return reject();
     const prev=copy(p);
     const moved=pool.length?p.exchange(p.clubId,t.id,t.to,a.id):p.transfer(p.clubId,t.id,t.to);
     if(!moved){Object.assign(p,prev);return reject();}
     off.fa.points[t.to]-=t.cost;off.fa.signed.push({clubId:t.to,playerId:t.id,pos:t.pos,name:t.name,cost:t.cost});
     if(!pool.length)post(p,40,'FA金銭補償');o.out=null;note(p,t.name+' → '+club(t.to));return ok();
    }
    case'cancelOut':o.out=null;return ok();
    case'farewell':{
     const rr=p.retirementList?.().filter(r=>r.clubId===p.clubId);
     if(!p.completed||!rr?.length||o.flags.farewell)return closed();
     o.flags.farewell=true;o.notices=rr.map(x=>({...x,retiring:true,last:o.trained[x.id]||null}));return ok();
    }
    default:return reject();
   }
 }
 // Panels share tab and selector state only with the current in-memory league.
 // Roster ownership, proposals and their deadlines live in the serialized league instead.
 const ui=new WeakMap();
 function view(p){if(!ui.has(p)||ui.get(p).year!==year(p))ui.set(p,{year:year(p)});return ui.get(p);}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text=x=>'<p class="fo-text">'+esc(x)+'</p>';
 const section=(title,body,css='')=>'<section class="fo-sheet '+css+'"><h3>'+esc(title)+'</h3>'+body+'</section>';
 const sub=(title,body,open=false)=>'<details class="fo-more"'+(open?' open':'')+'><summary>'+esc(title)+'</summary>'+body+'</details>';
 const row=(a,b)=>'<div class="fo-row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
 const pair=(a,b)=>'<div class="fo-pair">'+a+b+'</div>';
 const group=body=>'<div class="fo-flex">'+body+'</div>';
 const btn=(action,title,args={},css='',disabled=false)=>'<button type="button" class="fo-btn '+css+'" data-fo-act="'+esc(action)+'" data-fo-value="'+esc(JSON.stringify(args))+'"'+(disabled?' disabled':'')+'>'+esc(title)+'</button>';
 const choose=(key,title,list,value)=>'<label class="fo-field"><span>'+esc(title)+'</span><select data-fo-field="'+key+'">'+list.map(x=>{const [id,c]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(id)+'"'+(String(value)===String(id)?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></label>';
 const nav=(v,key,items,active)=>group(items.map(([k,title])=>btn('view',title,{[key]:k},k===active?'is-gold':'')).join(''));
 const money=n=>Number(n).toLocaleString('en-US')+' B';
 const who=q=>q?(q.pos||'P')+'　'+q.name:'—';
 const list=a=>a.map(q=>[q.id,who(q)]);
 const activate=(v,key,a)=>a.find(q=>q.id===v[key])||a[0];
 const clubList=p=>p.clubs.map(t=>[t.id,t.short]);
 const hitterLine=s=>'H '+(s.h||0)+' / '+(s.ab||0)+'　HR '+(s.hr||0)+'　RBI '+(s.rbi||0);
 const pitcherLine=s=>'IP '+Math.floor((s.outs||0)/3)+'.'+((s.outs||0)%3)+'　K '+(s.k||0)+'　R '+(s.runs||0);
 const gameLine=s=>(s.pos==='P'||s.outs&&!s.ab)?pitcherLine(s):hitterLine(s);
 const change=n=>n>=0?'+'+n:String(n);
 const summary=(p,q)=>row(who(q),age(p,q)+' '+tr('歳','歲','세')+' ・ '+money(wage(p,q)))+text(gameLine({...stat(p,q.id),pos:pos(q)}));
 function confirmButton(v,cmd,title,args){
   const confirmed=v.confirm===cmd+JSON.stringify(args);
   return btn(cmd,confirmed?tr('確定する','確認','확정')+' · '+title:title,{...args,confirm:confirmed},confirmed?'is-danger':'is-gold')+
    (confirmed?btn('view',tr('やめる','取消','취소'),{confirm:null}):'');
 }
 function board(p){
   const o=book(p),m=funds(p),carry=tr('翌年の確約','下季已簽','다음 시즌 확정');
   return '<div class="fo-kpis">'+[[tr('球団資金','球團資金','구단 자금'),m.cash],[tr('補強予算','補強預算','영입 예산'),m.budget],[tr('名簿年俸','年薪總額','연봉 합계'),m.now],[carry,m.committed]].map(([t,x])=>'<div><span>'+esc(t)+'</span><b>'+esc(money(x))+'</b></div>').join('')+'</div>'+
    text(tr('B はゲーム内の単位。FAの交渉ポイントとは別会計です。','B 為遊戲單位，與 FA 點數分開。','B는 게임 내 단위입니다. FA 포인트와는 별도입니다.'))+
    sub(tr('収支と来季の見通し','收支與明年預估','수입·지출과 내년 전망'),row(tr('収入／支出','收入／支出','수입／지출'),money(m.earned)+' / '+money(m.spent))+row(tr('翌々年の確約','後年已簽','다다음 시즌 확정'),money(m.later))+
    text(tr('開幕時に年俸を一括支払い。主催・成績・順位で収入。来季の確約と予備費を除き、補強には最大1,200 B。予備費は360 B以上。','開幕支付全年薪資，收入看主場與戰績。補強最多 1,200 B，預留至少 360 B。','개막 시 연봉 지급, 홈 경기와 성적에 따라 수입. 영입 1,200 B 이하, 예비비 360 B 이상.'))+
    o.ledger.map(x=>row('#'+x.day+' '+x.text,change(x.amount)+' → '+money(x.balance))).join('')+
    o.annual.map(x=>row('Y'+x.season,x.earned+' − '+x.spent+' → '+money(x.cash))).join(''));
 }
 const contractItems=()=>[['cost',tr('収支','收支','수지')],['renew',tr('契約更改','續約','재계약')],['trade',tr('トレード','交易','트레이드')],['fa','FA'],['foreign',tr('海外補強','海外補強','외국인 영입')],['draft',tr('ドラフト','選秀','지명')]];
 function financePanel(p,v){
   const o=book(p),m=funds(p),all=roster(p),q=activate(v,'player',all);
   return section(tr('クラブ会計','球團財務','구단 재정'),board(p)+row(tr('年間の運営方針','全年方針','연간 방침'),o.auto?label('auto'):tr('手動','手動','수동'))+
    btn('policy',o.auto?tr('自動練習・更改をやめる','停用自動訓練與續約','자동 훈련·갱신 해제'):tr('自動練習・更改を任せる','啟用自動訓練與續約','자동 훈련·갱신 사용'))+
    text(tr('おまかせでも指定練習・契約は優先。未更改は手動なら現状維持、おまかせなら査定で更新。移籍や補償は手動のみ。','已指定訓練或合約優先。手動時依原價，自動則按評價續約。交易需手動確認。','지정 훈련·계약 우선. 미갱신은 수동이면 동결, 자동이면 평가액 적용. 이적은 직접 확인.'))+
    sub(tr('移籍から守る選手','保護選手','보호 선수'),choose('player',tr('選手','球員','선수'),list(all),q.id)+btn('lock',o.lock[q.id]?tr('保護を解除','解除保護','보호 해제'):tr('交渉・補償から保護','不列入交易或補償','협상·보상에서 제외'),{id:q.id})+text(all.filter(q=>o.lock[q.id]).map(q=>q.name).join('・')||'—'),!!v.player));
 }
 function renewPanel(p,v){
   const o=book(p),m=funds(p),all=roster(p),q=activate(v,'player',all),c=o.contracts[q.id],ask=wish(p,q),yrs=+v.years||1,
    cash=ask+(+v.offer||0),signed=c?.until>year(p),last=p.retirementList?.().some(x=>x.id===q.id);
   return section(tr('契約更改','續約','재계약'),choose('player',tr('選手','球員','선수'),all.map(k=>[k.id,who(k)+(o.contracts[k.id]?.until>year(p)?' ✓':o.holds[k.id]?' …':'')]),q.id)+summary(p,q)+
    row(tr('起用実績','出場紀錄','출장 기록'),pitch(q)?(stat(p,q.id).pitches||0)+' '+tr('球','球','구'):(stat(p,q.id).pa||0)+' PA')+
    row(tr('希望額','希望年薪','희망액'),money(ask))+
    (last?text(tr('今季限りで引退予定','本季結束後退休','올 시즌 종료 후 은퇴 예정')):
     signed?row(tr('契約済み','已簽約','계약 완료'),money(c.next??c.wage)+' × '+(c.until-year(p))+' '+tr('年','年','년')):!p.offseason?
      text(tr('シーズン終了後、ドラフト会議の開会から契約可能。','球季結束後，選秀開始即可續約。','시즌 종료 후 드래프트 개회부터 계약 가능합니다.')):
      pair(choose('years',tr('年数','年數','기간'),[1,2,3],yrs),choose('offer',tr('提示額','報價','제시액'),[-5,-3,0,2,5].map(x=>[x,money(x+ask)]),+v.offer||0))+
      row(tr('来季の仮残高','預估餘額','예상 잔액'),money(m.cash+1450-m.committed-cash))+
      text(tr('今の資金＋年間運営費 − 確約分 − 今回の提示。未更改分は別途必要。','資金加年度撥款，扣除已簽球員及本次報價。未續約者另計。','현금과 연간 지원금에서 확정액 및 제시액 제외. 미계약자 별도.'))+
      group(btn('contract',tr('条件を提示','提出報價','조건 제시'),{id:q.id,wage:cash,years:yrs},'is-gold')+btn('hold',tr('保留','保留','보류'),{id:q.id}))+
      sub(tr('契約を結ばない','不續約','계약 종료'),text(tr('今季の成績は残し、名簿から外します。','保留成績，移出名單。','성적은 남기고 명단에서 제외합니다.'))+confirmButton(v,'release',tr('退団','離隊','방출'),{id:q.id}),!!v.confirm))+
    row(tr('翌年の契約済み額','下季已簽','다음 시즌 계약액'),money(m.committed))+
    (p.offseason?btn('bulk',tr('保護・保留を除き一括更改','批次續約（保護、保留除外）','보호·보류 제외 일괄 갱신')):''));
 }
 function tradePanel(p,v){
   const o=book(p),team=activate(v,'team',rivals(p)),mine=roster(p),theirs=roster(p,team.id),t=o.trade;
   const take=activate(v,'get',theirs),give=activate(v,'give',mine);
   const d=t||tradeQuote(p,team.id,take.id,give.id);
   const pending=t&&p.played<t.reply;
   return section(tr('こちらから打診','主動交易','트레이드 제안'),row(tr('打診期限','交易期限','제안 기한'),'#'+Math.floor(p.totalGamesAll*.8))+
    (t?row(club(t.team),t.take+' ⇄ '+t.send):
    choose('team',tr('相手球団','對方球隊','상대 구단'),rivals(p).map(c=>[c.id,c.short]),team.id)+
    choose('get',tr('獲得希望','希望獲得','영입 희망'),list(theirs),take.id)+
    choose('give',tr('提示選手','提出球員','제안 선수'),list(mine),give.id))+
    (!t?text([take,give].map(x=>x.name+'　'+age(p,x)+' '+tr('歳','歲','세')+' ／ '+money(wage(p,x))).join(' · ')):'')+
    (!d.ok?text(d.text):row(tr('総合値差／移籍差額','戰力差／交易費','전력 차／이적료'),change(d.rating)+' / '+money(d.fee))+
    row(tr('合意後の補強予算','交易後預算','거래 후 예산'),money(funds(p).budget-d.fee))+
    (!t?btn('trade',tr('打診する','提出交易','제안하기'),{team:team.id,get:take.id,give:give.id},'is-gold'):
     row(tr('返答／失効','回覆／失效','답변／만료'),'#'+t.reply+' / #'+t.expiry)+
     (pending?text(tr('返答待ち','等待回覆','답변 대기')):d.diff>=-2?confirmButton(v,'accept',tr('合意して交換','同意交換','교환 확정'),{}):
     text(d.reason)+(d.alt?btn('counter',tr('対案','對方提議','역제안')+' · '+who(member(p,d.alt)),{team:d.team,give:d.alt,get:d.get}):''))+
     btn('withdraw',tr('打診を取り下げる','撤回','제안 철회'))))+
    text(tr('年齢・契約・層の薄さを含む独自査定。返答後も双方の人数と所属を再確認。','評估年齡、合約與守位深度。確認前再次檢查人數。','나이·계약·뎁스를 평가하고 최종 인원을 재확인합니다.')));
 }
 function protectPanel(p){
   const o=book(p),ids=protectedList(p,p.clubId);
   return sub(tr('プロテクト','保護名單','보호 명단')+'　'+ids.length+'/8',
    text(tr('セ・パ限定。前所属があるFAの競合交渉のみ。8名を保護。新人・海外登録・負傷・固定・編成に必要な選手は除外。候補なしは40 B。','日職分聯盟有原球隊的競爭 FA。保護八人，新人、洋將、傷員、鎖定和必要人數除外。無人時 40 B。','일본 양대리그 경합 FA만 적용. 8명 보호. 신인·외국인·부상·고정·필수 선수 제외. 후보 없으면 40 B.'))+
    group(roster(p).filter(q=>!q.id.startsWith('draft-'+year(p)+'-')&&!o.foreign[q.id]).map(q=>btn('protect',(ids.includes(q.id)?'✓ ':'')+q.name,{id:q.id},ids.includes(q.id)?'is-gold':'',!!o.bid)).join('')),!!view(p).showProtect);
 }
 function faPanel(p,v){
   const o=book(p),fa=p.offseason?.fa,b=o.bid;
   const title=tr('FA交渉','FA 洽談','FA 협상');
   if(!p.faActive)return section(title,(p.draftDone&&!p.faDone?btn('openFA',tr('市場を開く','開啟市場','시장 열기')):
    text(tr('ドラフト終了後に10日間の交渉。FA終了で未決の交渉は失効。','選秀後有十天可談約。結束後未決提案失效。','드래프트 후 10일간 협상. FA 종료 시 미결 제안은 만료됩니다.')))+(p.isNPB?protectPanel(p):''));
   const r=activate(v,'target',fa.pool),cost=r?p.faCost(r):0,pts=fa.points[p.clubId],out=o.out;
   const mine=roster(p).filter(q=>!o.lock[q.id]&&!(o.contracts[q.id]?.until>year(p))&&!o.foreign[q.id]&&!p.offseason?.retiring?.some(r=>r.id===q.id)),send=activate(v,'offerPlayer',mine);
   const comp=out&&eligibleComp(p,out.to),replacement=out&&activate(v,'comp',comp);
   const actions=b?
    row(b.name,b.amount+' pt / '+b.years+'Y')+
    text(tr('他球団の提示','其他球隊開價','타 구단 제안')+'　'+(b.rivals.map(x=>club(x.club)+'　'+x.amount+'pt / '+x.years+'Y').join('・')||'—'))+
    (o.bidDay<b.reply?btn('wait',tr('翌日の返答へ','下一天看回覆','다음날 답변'),{},'is-gold'):
      b.accepted?row(tr('人的補償','補償球員','보상 선수'),b.comp?who(member(p,b.comp)):p.isNPB&&fa.pool.find(x=>x.id===b.id)?.previousClub?'40 B':'—')+
      confirmButton(v,'sign',tr('入団合意','簽約','영입 합의'),{}):text(tr('再提示を希望','希望再議','재제안 희망')+' · '+b.need+' pt'))+
    (o.bidDay>=b.reply&&b.rivals.length?confirmButton(v,'declineBid',club(b.rivals[0].club)+tr('に譲る','簽約','에 양보'),{}):'')+
    btn('cancelBid',tr('交渉を終了・再提示へ','結束本輪、重新提案','이번 협상 종료·재제안')):
    !r||o.bidDay>10?text(tr('受付終了','已結束','마감')):
    choose('target',tr('獲得候補','目標','영입 후보'),list(fa.pool),r.id)+
    row(club(r.previousClub),cost+' pt / '+money(wage(p,r)))+
    pair(choose('faYears',tr('契約年数','合約年限','계약 기간'),[1,2,3],v.faYears||1),choose('role',tr('役割','角色','역할'),[['first',tr('主力候補','主力','주전')],['bench',tr('控え','替補','백업')]],v.role||'first'))+
    choose('amount',tr('提示額','報價','제시액'),[-8,-3,0,3,7].map(x=>[x,(x+cost)+' pt']),+v.amount||0)+
    btn('bid',tr('競合交渉に入る','開始競標','경합 협상'),{id:r.id,amount:cost+(+v.amount||0),years:+v.faYears||1,role:v.role||'first'},'is-gold',pts<cost+(+v.amount||0));
   return section(title,row('FA · '+o.bidDay+'/10',pts+' pt')+actions+
    (p.isNPB?protectPanel(p)+sub(tr('自軍からのFA移籍','本隊 FA 轉出','FA 이적 협의'),out?
     row(who(member(p,out.id)),club(out.to))+(replacement?choose('comp',tr('補償選手を選ぶ','選補償球員','보상 선수 선택'),list(comp),replacement.id):text('40 B'))+
     confirmButton(v,'settleOut',tr('移籍に合意','同意轉隊','이적 합의'),{id:replacement?.id})+btn('cancelOut',tr('保留','保留','보류')):send?
     choose('offerPlayer',tr('契約満了予定','合約到期','계약 만료'),list(mine),send.id)+btn('outgoing',tr('移籍先と相談','洽談轉隊','이적 상담'),{id:send.id}):text('—'),!!out||!!v.offerPlayer):'')+
    sub(tr('契約履歴','合約紀錄','계약 이력'),fa.signed.map(x=>row(x.name,club(x.clubId)+' · '+x.cost+' pt')).join('')||text('—')));
 }
 function foreignPanel(p,v){
   const o=book(p),n=limit(p),position=v.foreignPos||'P',amount=+v.foreignPrice||155;
   return section(tr('海外スカウト','海外球探','해외 스카우트'),row(tr('海外登録','洋將登錄','외국인 등록'),countForeign(p)+' / '+(Number.isFinite(n)?n:'∞'))+
    (year(p)===1&&!p.played&&p.customLeague?.foreignLimit==null?pair(choose('limit',tr('開幕前設定','開幕前設定','개막 전 설정'),[[-1,'∞'],0,1,2,3,4],v.limit??(Number.isFinite(n)?n:-1)),btn('foreignLimit',tr('枠を決定','設定名額','정원 설정'),{limit:+(v.limit??(Number.isFinite(n)?n:-1))})): '')+
    text(tr('人数は海外登録を持つ選手のみ。名前や国籍から分類しません。','僅計算明確登記的洋將，不依姓名或國籍推測。','해외 등록 선수만 계산합니다. 이름·국적으로 추측하지 않습니다.'))+
    pair(choose('foreignPos',tr('ポジション','守位','포지션'),allowedPos,position),choose('foreignPrice',tr('移籍金上限','轉會費上限','이적료 한도'),[125,155,195].map(n=>[n,money(n)]),amount))+
    btn('search',tr('調査する','調查','조사')+' · '+money(o.flags['scan'+position+':'+amount]?0:12),{position,amount},'is-gold')+
    (o.search?row(tr('調査結果','結果','조사 결과'),o.search.position+' · '+money(o.search.amount)):'')+
    (o.market.length?o.market.map(q=>{
     const fields=grades(q).sort((a,b)=>(q[b]-(b==='velocity'?75:0))-(q[a]-(a==='velocity'?75:0)));
     return '<div class="fo-player">'+row(who(q),money(q.fee))+text(tr('年俸','年薪','연봉')+' '+money(q.wage)+' · '+tr('適応','適應','적응')+' '+q.adapt+'%')+
      row('▲ '+label(fields[0])+' ／ ▼ '+label(fields.at(-1)),(val(q)-4)+'–'+(val(q)+4))+
      confirmButton(v,'import',tr('獲得','簽下','영입')+' · '+q.name,{id:q.id})+'</div>';
    }).join(''):o.search?text(tr('予算内の未契約選手なし','預算內無球員','예산 내 선수 없음')):'')+
    roster(p).filter(q=>o.foreign[q.id]).map(q=>row('✓ '+who(q),money(wage(p,q)))).join(''));
 }
 function scoutPanel(p,v){
   const o=book(p),length=+v.length||3,position=v.roleAim||'all',region=+v.region||0;
   const c=o.scans.at(-1),a=rookies(p).filter(q=>zone(p,q.id)===region&&aim(q,position));
   return section(tr('スカウト派遣','球探派遣','스카우트 파견'),
    pair(choose('region',tr('地区','地區','지역'),zones().map((n,i)=>[i,n]),region),choose('roleAim',tr('重点守備位置','守位','우선 포지션'),[['all',tr('全員','全部','전체')],...allowedPos],position))+
    choose('length',tr('調査期間','調查期間','파견 기간'),[1,3,6].map(n=>[n,n+' '+tr('試合','場','경기')+' · '+money(10+n*8)]),length)+
    (c&&c.until>p.played?row(zones()[c.zone],tr('あと','剩餘','남은 경기')+' '+(c.until-p.played)):
     c&&!c.read?btn('report',tr('調査報告を受け取る','查收報告','조사 보고 확인'),{},'is-gold'):
     p.played+length<=p.totalGamesAll&&a.length?btn('scout',tr('派遣する','派遣','파견'),{length,zone:region,position},'is-gold'):text(tr('日程または候補者を確認','請確認日程與名單','일정·후보 확인')))+
    row(tr('指名リスト','指名清單','지명 목록'),o.watch.length)+
    a.map(q=>{const s=survey(p,q),score=val(q);
     return '<div class="fo-player">'+row(who(q),Math.max(20,score-s.spread)+' – '+Math.min(99,score+s.spread))+
      text((s.level?'★'.repeat(s.level):'☆☆☆')+'　'+(s.level?(pitch(q)?q.pitches?.join(' / '):label(grades(q).sort((a,b)=>q[b]-q[a])[0])+' '+q.hand):tr('未調査','未調查','미조사')))+
      btn('watch',o.watch.includes(q.id)?tr('候補から外す','移除','목록에서 제외'):tr('候補に追加','加入候選','후보 추가'),{id:q.id},o.watch.includes(q.id)?'is-gold':'')+'</div>';
    }).join(''));
 }
 function draftPanel(p,v){
   const o=book(p),d=p.offseason;
   const title=tr('ドラフト会議','選秀會','드래프트');
   if(!d)return section(title,text(tr('開会後、第1巡の競合抽選か従来の順番指名を選択。','開會後首輪可競抽或依順位選秀。','개회 후 첫 라운드 추첨 또는 순차 지명을 선택하세요.'))+
   (p.completed&&(p.playoffs===false||p.postseasonCompleted)?btn('prepareDraft',tr('開会','開始','개회'),{},'is-gold'):'')+
    rookies(p).filter(q=>o.watch.includes(q.id)).map(q=>row(who(q),zones()[zone(p,q.id)])).join(''));
   const pool=d.pool.filter(q=>!d.picks.some(x=>x.playerId===q.id)).sort((a,b)=>Number(o.watch.includes(b.id))-Number(o.watch.includes(a.id))||val(b)-val(a));
   const pick=activate(v,'rookie',pool),turn=d.order[d.pickIndex%d.order.length];
   return section(title,(p.draftDone?text(tr('全巡終了','選秀結束','지명 완료')):row('#'+(Math.floor(d.pickIndex/d.order.length)+1)+' ／ '+d.rounds,club(turn))+
    choose('rookie',tr('指名選手','指名球員','지명 선수'),pool.map(q=>[q.id,(o.watch.includes(q.id)?'★ ':'')+who(q)]),pick.id)+
    (d.pickIndex===0?btn('draft',tr('競合抽選で第1巡を決める','首輪抽籤','1라운드 추첨'),{id:pick.id,lottery:true},'is-gold')+
      text(tr('重複は抽選。外れは残りの評価上位から自動で再指名。','重複即抽籤，落選後自動選剩下的評價最高者。','중복은 추첨 후 잔여 선수 중 자동 재지명.')):'')+
    group(turn===p.clubId?btn('draft',tr('順番で指名','依順位指名','순차 지명'),{id:pick.id}):btn('draft',tr('自分の順番へ','輪到我','내 차례로')))+
    confirmButton(v,'draft',tr('リスト順に一括指名','依清單自動指名','목록 순서로 일괄 지명'),{id:'auto'}))+
    o.pipeline.map(t=>'<div class="fo-draw">'+row(t.name,club(t.winner)+' ✓')+text(t.clubs.map(club).join(' / '))+'</div>').join('')+
    d.picks.map((q,i)=>row('#'+(Math.floor(i/d.order.length)+1)+'　'+club(q.clubId),who(q))).join('')+
    (p.draftDone?btn('view',tr('FA市場へ','FA 市場','FA 시장'),{office:'fa'},'is-gold'):''));
 }
 const reason=k=>({hot:tr('好調','狀態佳','상승세'),slump:tr('スランプ','低潮','슬럼프'),fatigue:tr('疲労','疲勞','피로'),adjust:tr('環境適応中','適應中','적응 중'),practice:tr('通常練習','練習','연습'),coach:tr('コーチ指導','教練指導','코치 지도'),breakout:tr('覚醒','覺醒','각성'),farm:tr('二軍練習','二軍訓練','2군 훈련'),rehab:tr('リハビリ','復健','재활'),rest:label('rest')})[k]||tr('平常','平常','보통');
 const pitchLabel=id=>window.NightGame?.TYPES?.find(k=>k.id===id)?.name||id;
 function usage(p,q,v){
   if(p.completed||p.postseason)return '';
   const id=q.id,on=!!p.farmMoves[id],out=!!p.injuries[id],learn=pitch(q)&&window.NightGame?p.learnablePitches(id):[],state=p.pitchLearning[id];
   const next=learn.includes(v.nextPitch)?v.nextPitch:learn[0];
   const up=next&&p.round!==state?.round&&!out;
   return sub(tr('登録・新球種','登錄與新球路','등록·새 구종'),
    row(out?tr('負傷中','受傷','부상'):who(q),on?tr('二軍','二軍','2군'):tr('一軍','一軍','1군'))+
    btn('farm',on?tr('一軍に戻す','回到一軍','1군 복귀'):tr('二軍で調整','下放二軍','2군 조정'),{id,on:!on})+
    (pitch(q)?text(tr('球種・熟練度','球種與熟練度','구종·숙련도'))+
     (q.pitches||[]).map(k=>row(pitchLabel(k),p.mastery?.[id]?.[k]||0)).join('')+
     (up?choose('nextPitch',tr('覚えたい球種','學習球種','배울 구종'),learn.map(k=>[k,pitchLabel(k)]),next)+
      btn('pitch',tr('習得に挑戦','嘗試學習','습득 도전')+' · '+(state?.pitch===next&&state.attempts>=NightGame.LEARN_PITY_ATTEMPTS?100:round(100*p.learnChance(id)))+'%',{id,kind:next},'is-gold'):
      text(!next?tr('習得上限','球種已滿','습득 상한'):out?tr('回復後に挑戦','復原後再試','회복 후 도전'):tr('今節は練習済み','本輪已練習','이번 라운드 완료'))):''),!!v.showUsage);
 }
 function training(p,v){
   const o=book(p),all=roster(p),q=activate(v,'player',all),id=q.id,m=o.development[id],form=o.forms[id],plan=o.plan[id]||'auto';
   return section(tr('育成プラン','培育計畫','육성 계획'),choose('player',tr('選手','球員','선수'),list(all),q.id)+summary(p,q)+
    group(grades(q).map(k=>'<div class="fo-grade"><small>'+esc(label(k))+'</small><b>'+esc(q[k])+'</b></div>').join(''))+
    row(tr('練習／進捗','訓練／進度','훈련／진행'),(plan==='auto'&&o.auto?label(defPlan(q)):label(plan))+' · '+(m?.gained>=2?'MAX':round(m?.progress||0)+'%'))+
    '<progress max="100" value="'+(m?.gained>=2?100:round(m?.progress||0))+'"></progress>'+
    row(tr('成長／疲れ','成長／疲勞','성장／피로'),((m?.curve|| (hash(p.id+id)%2?'early':'late'))==='early'?tr('早熟','早熟','조숙'):tr('晩成','晚成','대기만성'))+' · '+round(m?.fatigue||0)+'%')+
    row(tr('一時効果','暫時效果','일시 효과'),reason(form?.reason)+' '+change(form?.delta||0))+
    (m?.attr?row(label(m.attr)+' · '+reason(m.reason),m.before+' → '+m.after):'')+
    group([...grades(q),'rest','auto'].map(k=>btn('practice',label(k),{id,kind:k},plan===k?'is-gold':'')).join(''))+usage(p,q,v)+
    text(tr('出場・年齢・コーチで成長。年間最大 +2。休養は練習のみ休止し、起用は変えません。','依出場、年齡與教練成長，每年最多 +2。休息時只停訓，不會停止出賽。','출장·나이·코치에 따라 성장, 연간 최대 +2. 휴식은 훈련만 중지합니다.')))+
    section(tr('専任コーチ','專任教練','전담 코치'),text(tr('招聘 80 B。専門分野の進捗 ×1.35。おまかせなら来季も継続。','聘任 80 B，專長成長 ×1.35。自動模式下續約。','영입 80 B. 전문 분야 성장 ×1.35. 자동 모드 시 연장.'))+
     pair(...[['hit',tr('打撃','打擊','타격')],['pitch',tr('投手','投手','투수')]].map(([k,t])=>btn('coach',(o.coach===k?'✓ ':'')+t,{kind:k},o.coach===k?'is-gold':'',o.coach===k))))+scoutPanel(p,v);
 }
 function news(p,v){
   const o=book(p),l=p.latestHeadline,g=o.lastGames.find(x=>x.id===v.game)||o.lastGames[0]||null;
   const q=p.qualification?.(),titleRows=p.aggregateRows?.(p.playerStats,new Set(p.memberIds))||{};
   const qualifying=Object.values(titleRows),leader=(key,pred)=>qualifying.filter(pred).sort((a,b)=>key(b)-key(a))[0];
   const avg=leader(x=>x.h/x.ab,x=>x.pa>=q?.pa&&x.ab>0&&x.pos!=='P');
   const era=leader(x=>-x.runs*27/x.outs,x=>x.outs>=q?.outs);
   const m=p.magic?.(),rr=(p.retirementList?.()||[]).filter(k=>k.clubId===p.clubId);
   let story='';
   if(g){
    const margin=(g.home===p.clubId?1:-1)*(g.homeScore-g.awayScore);
    const moment=l&&l.id===g.id&&l.season===year(p)&&l.homeScore===g.homeScore&&l.awayScore===g.awayScore?l.moment:null;
    const mark=margin>0?(g.streak>1?g.streak+tr('連勝！','連勝！','연승!'):tr('勝利！','勝利！','승리!')):margin===0?tr('引き分け','和局','무승부'):tr('敗戦','落敗','패배');
    const games=p.calendar?.(true).filter(x=>x.date===g.date&&x.id!==g.id&&x.result)||[];
    story='<div class="fo-paper"><header><strong>NIGHTBALL</strong> '+esc(g.date||'#'+g.day)+'</header><h4>'+esc(club(p.clubId)+'　'+mark)+'</h4>'+
     '<div class="fo-score"><span>'+esc(club(g.away))+'</span><b>'+esc(g.awayScore)+' – '+esc(g.homeScore)+'</b><span>'+esc(club(g.home))+'</span></div>'+
     row(tr('試合後の順位','賽後排名','경기 후 순위'),(g.prevRank?g.prevRank+' → ':'')+g.rank)+
     (moment?text(moment.text||moment.name):'')+
     (g.star?row(g.star.name,g.star.outs!=null?
       [g.star.pa?hitterLine(g.star):'',g.star.pitches||g.star.outs?pitcherLine(g.star):''].filter(Boolean).join(' · '):
       'H '+g.star.h+'　HR '+g.star.hr+'　K '+g.star.k)+'<button type="button" class="fo-btn" data-pen-detail="'+esc(g.star.id)+'">'+esc(tr('選手記録','球員紀錄','선수 기록'))+'</button>':'')+
     '<button type="button" class="fo-btn" data-pen-tab="calendar">'+esc(tr('日程・試合結果へ','賽程・結果','일정·결과'))+'</button>'+
     sub(tr('同日の他球場','同日其他球場','다른 구장 결과'),games.map(x=>row(club(x.away)+' · '+club(x.home),x.result.awayScore+' – '+x.result.homeScore)).join('')||text('—'))+
     '</div>'+choose('game',tr('試合を選ぶ','選擇比賽','경기 선택'),o.lastGames.map(x=>[x.id,(x.date||'#'+x.day)+' '+club(x.away)+' '+x.awayScore+' – '+x.homeScore+' '+club(x.home)]),g.id);
   }
   return story+section(tr('首位争い','首位爭奪','순위 경쟁'),(Number.isInteger(m)?row(tr('マジック','魔術數字','매직넘버'),m):'')+
    (p.completed?row(tr('レギュラー首位','例行賽首位','정규 시즌 1위'),club(p.playoffSeeds()?.[0]?.clubId)):'')+
    (p.postseason?.champion?row(tr('ポストシーズン優勝','季後賽冠軍','포스트시즌 우승'),club(p.postseason.champion)):'')+
    sub(tr('現在の順位表','目前排名','현재 순위'),p.standings().map(r=>row(r.rank+'　'+club(r.id),r.wins+' W　'+r.losses+' L　'+(r.draws||0)+' D')).join(''))+
    (q?sub(tr('タイトル争い','個人獎項','개인 타이틀'),
     row(tr('首位打者','打擊王','타격왕')+' · '+q.pa+' PA',avg?avg.name+'  '+(avg.h/avg.ab).toFixed(3):'—')+
     row(tr('最少失点率','最低失分率','최저 실점률')+' · '+q.outs+' OUT',era?era.name+'  '+(era.runs*27/era.outs).toFixed(2):'—')+
     text(tr('打率＝安打／打数、失点率＝失点×27／投球アウト。年間規定到達者のみ。','打擊率＝安打／打數，失分率＝失分×27／投球出局數。限達整季門檻。','타율＝안타／타수, 실점률＝실점×27／아웃. 연간 규정 충족자만.'))):'')+
    o.monthlyAwards.map(x=>row(x.month+' · MVP',x.name+' '+round(x.score)+' pt')).join('')+
    (o.monthlyAwards.length?text(tr('自軍の月間MVP：安打×2＋本塁打×4＋打点＋奪三振＋投球アウト×0.3−失点。記録のある試合のみ。','本隊月 MVP：安打×2＋全壘打×4＋打點＋三振＋出局數×0.3−失分。僅統計有紀錄場次。','팀 월간 MVP: 안타×2＋홈런×4＋타점＋탈삼진＋아웃×0.3−실점. 기록 경기만.')):''))+
    (rr.length?section(tr('今季限りの引退予定','本季退休預告','은퇴 예고'),rr.map(q=>{
     const app=o.trained[q.id];
     return row(who(q),gameLine({...stat(p,q.id),pos:q.pos}))+text(app?tr('直近の出場','最後出場','최근 출장')+' '+(app.date||'#'+app.day)+
       (p.completed&&app.day===p.played?' · '+tr('最終戦に出場','最後一戰出場','최종전 출장'):''):tr('今季の出場記録なし','本季無出場紀錄','시즌 출장 기록 없음'));
    }).join('')+
    (!p.completed&&p.totalGamesAll-p.played===1?text(tr('次は最終戦。出場させる場合は試合前のオーダーで選択。','下一場為最後一戰，可在賽前安排出賽。','다음은 최종전. 출전 선수는 경기 전 오더에서 선택.')):'')+
     (p.completed&&!o.flags.farewell?btn('farewell',tr('引退セレモニー','退休儀式','은퇴식'),{},'is-gold'):'')+
     (v.ceremony?'<div class="fo-celebrate" role="status">💐　'+esc(tr('お疲れさまでした！','謝謝你們！','수고하셨습니다!'))+text(rr.map(q=>q.name).join(' · '))+btn('view',tr('閉じる','關閉','닫기'),{ceremony:false})+'</div>':'')):'')+
    section(tr('球団ニュース','球隊新聞','구단 소식'),(p.news||[]).slice(0,10).map(x=>text(x.text)).join('')||text(tr('開幕を待っています','等待開幕','개막 대기')));
 }
 function records(p,v){
   const o=book(p),hist=p.seasonHistory||[],selected=hist.find(x=>x.season===+v.archive);
   const clubId=v.filterClub||p.clubId,career=Object.values(p.careerStats||{}),now=p.seasonAwards?.(),season=selected||{season:year(p),innings:p.innings,games:p.totalGamesAll,awards:now,table:p.standings(),picks:p.offseason?.picks||[],retired:[],champion:p.postseason?.champion};
   const current=selected?(p.seasonArchive||[]).find(x=>x.season===selected.season)?.stats:p.playerStats;
   const selectedRows=Object.entries(current||{}).filter(([,r])=>r.clubId===clubId).map(([k,r])=>({...r,id:k.slice(k.indexOf('/')+1)}));
   const careerLeague=career.filter(x=>x.clubId===clubId),a=season.awards||{};
   const wins=hist.filter(x=>x.champion===clubId).length;
   const qual=!selected?p.qualification?.():null;
   const top=(rows,prop)=>rows.slice().sort((a,b)=>b[prop]-a[prop]).filter(x=>x[prop]>0).slice(0,5);
   const rankRows=(rows,prop)=>top(rows,prop).map((x,i)=>row((i+1)+'. '+x.name,x[prop])).join('')||text('—');
   const best=Object.create(null);for(const h of hist)for(const r of h.awards?.bestNine||[]){
    const q=r.player;if(!q)continue;const ratings=best[r.pos]||=Object.create(null);const key=q.pid||q.id;if(!key)continue;
    const record=ratings[key]||={name:q.name,count:0};record.count++;
   }
   const hall=career.filter(q=>q.h>=500||q.k>=500);
   const ids=[...new Set([...selectedRows.map(x=>x.id),...careerLeague.map(x=>x.pid),...(season.retired||[]).filter(x=>x.clubId===clubId).map(x=>x.id)])];
   const selectedPlayer=ids.includes(v.recordPlayer)?v.recordPlayer:ids[0];
   const names=new Map([...selectedRows.map(x=>[x.id,x.name]),...careerLeague.map(x=>[x.pid,x.name]),...(season.retired||[]).map(x=>[x.id,x.name])]);
   const player=selectedRows.find(x=>x.id===selectedPlayer),tot=p.careerStats?.[selectedPlayer];
   const yearly=selected?(o.annual||[]).find(x=>x.season===season.season)?.monthly||[]:o.monthlyAwards;
   const lines=selectedPlayer?p.playerSeasonHistory?.(selectedPlayer)||[]:[];
   const currentClub=selectedPlayer&&p.clubs.find(c=>member(p,selectedPlayer,c.id));
   const cohort=selectedPlayer&&hist.find(y=>y.picks?.some(r=>r.playerId===selectedPlayer));
   return section(tr('記録室','紀錄室','기록실'),
    pair(choose('archive',tr('年度','年度','시즌'),[[year(p),'Y'+year(p)],...hist.slice().reverse().map(x=>[x.season,'Y'+x.season])],season.season),choose('filterClub',tr('球団','球隊','구단'),clubList(p),clubId))+
    row('Y'+season.season+' · '+((season.format||p.scheduleType)==='npb143'?'143':tr('通常','一般','일반')), (season.games??'—')+' '+tr('試合','場','경기')+' × '+(season.innings??'—')+' '+tr('回','局','이닝'))+
    row(club(clubId),tr('通算優勝','累計冠軍','통산 우승')+' '+wins+'　／　#'+(season.table?.find(x=>x.id===clubId)?.rank||'—'))+
    (qual?row(tr('規定打席・投球アウト','規定打席與投球出局','규정 타석·투구 아웃'),qual.pa+' / '+qual.outs):'')+
    row('MVP',a.mvp?.name||'—')+row(tr('最優秀投手','最佳投手','최우수 투수'),a.bestPitcher?.name||'—')+row(tr('新人王','新人王','신인왕'),a.rookie?.name||'—')+
    sub(tr('年度別順位・表彰','年度排名與獎項','시즌 순위·수상'),(season.table||[]).map(r=>row('#'+r.rank+'　'+club(r.id),r.wins+' W　'+r.losses+' L')).join('')+
      (a.bestNine||[]).map(r=>row(r.pos,r.player?.name)).join('')+
      (clubId===p.clubId?yearly.map(x=>row(x.month+' MVP',x.name+' · '+round(x.score)+' pt')).join(''):'')+
      (season.picks||[]).map(r=>row('★ '+club(r.clubId),who(r))).join('')+
      (season.retired||[]).map(r=>row(tr('引退','退休','은퇴')+' · '+club(r.clubId),who(r))).join(''))+
    sub(tr('球団の安打・奪三振','球隊安打、三振','안타·탈삼진'),current?'H'+rankRows(selectedRows,'h')+'K'+rankRows(selectedRows,'k'):text(tr('明細保存期間外','明細保存期限已過','세부 기록 보존 기간 경과')))+
    (ids.length?choose('recordPlayer',tr('選手','球員','선수'),ids.map(id=>[id,names.get(id)||id]),selectedPlayer)+
      (player?row('Y'+season.season,gameLine(player)):'')+(tot?row(tr('完了年度の通算','已結束球季合計','완료 시즌 누계'),gameLine(tot)):'')+
      (currentClub?row(tr('現在の所属','目前球團','현재 팀'),club(currentClub.id)):'')+
      (lines.length?sub(tr('年度別推移・移籍年は合算','年度紀錄・含轉隊合計','연도별 합산 기록'),lines.map(r=>row('Y'+r.season+' · '+r.clubs.map(club).join('/'),gameLine(r))).join('')):'')+
      (cohort?sub('Y'+cohort.season+' · '+tr('ドラフト同期','選秀同梯','드래프트 동기'),cohort.picks.map(x=>row(club(x.clubId),who(x))).join('')):'')+
      o.moves.filter(x=>x.id===selectedPlayer).map(x=>row('Y'+x.season,club(x.from)+' → '+club(x.to))).join(''):'')+
    sub(tr('歴代 · 完了年度','歷代・已結束球季','역대·종료 시즌'),'H'+rankRows(career,'h')+'K'+rankRows(career,'k')+
     text(tr('殿堂：通算500安打または500奪三振','名人堂：累計500安打或500三振','명예의 전당: 통산 500안타 또는 탈삼진'))+
     hall.map(x=>row(x.name,'H '+x.h+'　K '+x.k)).join('')+
     text(tr('歴代ベストナイン：守備位置ごとの受賞回数（同数は先に受賞した選手）','歷代最佳九人：守位得獎次數，同分以先獲獎者為準','역대 베스트 나인: 포지션별 수상 횟수, 동률 시 선 수상자'))+
     Object.entries(best).map(([k,a])=>{const top=Object.values(a).sort((x,y)=>y.count-x.count)[0];return top?row(k,top.name+' × '+top.count):'';}).join('')));
 }
 function render(p,tab){
   const v=view(p);let body='';
   if(tab==='front'){
    const areas={cost:financePanel,trade:tradePanel,fa:faPanel,foreign:foreignPanel,draft:draftPanel,renew:renewPanel};
    const urgent=p.office?.bid&&p.faActive?'fa':p.office?.trade&&p.played>=p.office.trade.reply?'trade':null;
    const status=urgent|| (p.offseason?(p.draftDone?'fa':'draft'):'cost');
    if(v.default!==status){v.default=status;v.office=status;v.confirm=null;}
    const key=own(areas,v.office)?v.office:status;
    body=nav(v,'office',contractItems(),key)+areas[key](p,v);
   }else if(tab==='training')body=training(p,v);
   else if(tab==='news')body=news(p,v);
   else if(tab==='records')body=records(p,v);
   else return '';
   return '<div class="fo" data-fo-tab="'+esc(tab)+'">'+(v.feedback?'<div class="fo-feedback" role="status">'+esc(v.feedback)+'</div>':'')+body+'</div>';
 }
 function handle(e,p,ctx={}){
   const el=e?.target?.closest?.(e.type==='change'?'[data-fo-field]':'[data-fo-act]');
   if(!el||el.isConnected===false||!p||!el.closest('.fo')||!['click','change'].includes(e.type))return false;
   const v=view(p),cmd=el.dataset.foAct,a=JSON.parse(el.dataset.foValue||'{}');
   e.stopPropagation?.();v.feedback='';
   if(e.type==='change'){
    v[el.dataset.foField]=el.value;v.confirm=null;v.ceremony=false;
    if(el.dataset.foField==='team')v.get=null;
    if(el.dataset.foField==='nextPitch')v.showUsage=true;
    if(el.dataset.foField==='target')v.amount=0;
   }else if(cmd==='view'){Object.assign(v,{confirm:null},a);}
   else if(a.confirm===false){delete a.confirm;v.confirm=cmd+JSON.stringify(a);}
   else{
    const prev=copy(p);
    let result;
    try{
     if(cmd==='counter'&&p.office?.trade){p.office.trade=null;Object.assign(v,a);result=ok(tr('対案を選びました。内容を確認してください','已選對方提案，請確認','역제안을 확인하세요'));}
     else result=act(p,cmd,a);
     if(result.ok&&ctx.onSave?.()===false)result=reject(tr('保存できないため変更を戻しました','儲存失敗，已復原','저장 실패로 변경 취소'));
    }catch{result=reject();}
    if(!result.ok){for(const k of Object.keys(p))if(!own(prev,k))delete p[k];Object.assign(p,prev);}
    else{
     if(cmd==='farewell')v.ceremony=true;
     if(cmd==='protect')v.showProtect=true;
     if(cmd==='farm'||cmd==='pitch')v.showUsage=true;
     if(cmd==='draft'||cmd==='farewell')ctx.sound?.('win');
    }
    v.confirm=null;v.feedback=result.text;ctx.toast?.(result.text);
   }
   ctx.render?.();return true;
 }
 window.NightPennantOffice={render,handle,pending,pendingTab,onRestore,onGame,onDraft,onMove,onSeasonEnd,onSeasonStart,form,canMove,protected:protectedId,
  act,funds,tradeQuote,survey,eligibleComp,protectedList};
})();
