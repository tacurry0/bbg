/* The app supplies its modal and live game lifecycle. All command values
   come from the selected save or roster, and all dynamic markup is escaped. */
export function campaignHub({modal,title,play,notice,isOpen}){
 const F=NightFranchise,E=NightExpedition,L=NightLab;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const label={franchise:'球団経営',expedition:'野球ローグライク',lab:'NIGHTBALL LAB',match:'試合',recruit:'選手獲得',train:'特訓',rest:'休養',event:'特殊イベント',boss:'ボス戦',reward:'報酬を選ぶ',barrel:'長打カード（長打・巧打 +4）',wheels:'走守カード（走力・守備 +4）',command:'制球カード（制球・変化 +4）',casual:'カジュアル',standard:'スタンダード',pro:'プロ',online:'オンライン対戦',career:'選手キャリア',pennant:'ペナント',variety:'バラエティ野球',board:'リアル野球盤',survival:'サバイバル',conquest:'全球団制覇',draft:'ドラフト対決',timeattack:'タイムアタック',apbc:'APBC',scrimmage:'紅白戦',tournament:'トーナメント',umpire:'審判'};
 const text=v=>esc(NightI18n.text(label[v]||v));
 const el=id=>document.getElementById('nbx-'+id);
 const metric=(key,value)=>'<div><small>'+text(key)+'</small><strong>'+esc(value)+'</strong></div>';
 const grid=(...nodes)=>'<div class="nbx-metrics">'+nodes.join('')+'</div>';
 const ratings=p=>p.velocity?grid(metric('球速',p.velocity+' km/h'),metric('制球',p.control),metric('変化',p.movement),metric('スタミナ',p.stamina)):
  grid(metric('ミート',p.contact),metric('パワー',p.power),metric('走力',p.run),metric('守備',p.field));
 const heading=s=>'<h3>'+text(s)+'</h3>';
 const note=s=>'<p class="modal-note">'+text(s)+'</p>';
 const btn=(cmd,name,off=false,primary=false)=>'<button type="button" class="'+(primary?'primary':'secondary')+'-button" data-campaign="'+esc(cmd)+'" '+(off?'disabled':'')+'>'+text(name)+'</button>';
 const opt=(id,name,selected)=>'<option value="'+esc(id)+'" '+(id===selected?'selected':'')+'>'+text(name)+'</option>';
 const select=(id,name,options)=>'<label class="nbx-select"><span>'+text(name)+'</span><select id="nbx-'+id+'">'+options+'</select></label>';
 const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+text(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+text(String(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const panel=(kind,html)=>modal(title('',label[kind])+'<section class="nbx-panel">'+html+'</section>','nbx-'+kind);
 const num=n=>Number(n).toLocaleString();
 const labels=Object.keys(E.CARDS);
 const key=m=>'nightball.'+m+'.v1';
 const snapshotKey=m=>key(m)+'.match';
 let mode,tab,team,selected,offer,rev,labQuery=0,cache=null,cacheDays=null;
 const filters={days:'0',mode:'',role:'batter',player:'',other:''};
 function load(m){
  const s=JSON.parse(localStorage.getItem(key(m))||'null');
  if(s&&m==='franchise'){s.league=NightPennant.restore(s.league);if(!s.league)throw Error('save');}
  return s;
 }
 function persist(m,s){
  s.revision=(s.revision||0)+1;localStorage.setItem(key(m),JSON.stringify(s));rev=s.revision;
 }
 function token(m,s){
  if(!s)return null;
  if(m==='franchise')return !s.league.completed?s.league.id+'/'+s.league.season+'/'+s.league.fixture.id:null;
  return ['match','boss'].includes(s.choice?.type)?s.id+'/'+s.stage:null;
 }
 function snapshot(m,s){
  const v=JSON.parse(localStorage.getItem(snapshotKey(m))||'null');
  return v?.state?.campaign?.token===token(m,s)?v:null;
 }
 function checkpoint(g){
  if(g.phase==='ended')return;
  try{const m=g.campaign.mode,head=JSON.parse(localStorage.getItem(key(m)));
   if(head?.revision===g.campaign.rev)localStorage.setItem(snapshotKey(m),JSON.stringify(g.snapshot()));
  }catch{storageError();}
 }
 let warned=0;
 function storageError(){if(Date.now()-warned>3000){notice('保存できません。端末の空き容量を確認してください。');warned=Date.now();}}
 function open(m){
  mode=m;tab='office';team=null;selected=null;offer=null;cache=null;cacheDays=null;render();
 }
 function render(){
  if(mode==='lab'){renderLab();return;}
  try{const s=load(mode);rev=s?.revision||0;
   panel(mode,mode==='franchise'?franchise(s):expedition(s));
  }catch{panel(mode,note('保存データを読み込めませんでした'));}
 }
 function clubOptions(clubs){return clubs.map(c=>opt(c.id,c.name,team)).join('');}
 function franchise(s){
  if(!s)return select('team','経営する球団',clubOptions(NightPennant.clubPool().filter(c=>['cpbl','npb-central','npb-pacific','kbo'].some(id=>NightPennant.clubsFor(id).includes(c)))))+note('資金・年俸は万円。ホーム入場料とスポンサー収入から毎試合の年俸を支払います。')+btn('create','経営を始める',false,true);
  const l=s.league,payroll=F.contracts(s),locked=!!snapshot(mode,s);
  const nav='<div class="nbx-tabs">'+[['office','球団事務所'],['roster','選手・契約'],['history','経営成績']].map(([id,name])=>'<button data-campaign="tab-'+id+'" aria-pressed="'+(id===tab)+'">'+text(name)+'</button>').join('')+'</div>';
  const top=heading(l.club.name)+grid(metric('年度',l.season),metric('資金（万円）',num(s.cash)),metric('年間年俸',num(payroll)),metric('観客動員',num(s.fans)))+nav;
  if(tab==='history')return top+heading('球団経営の年度記録')+(s.years.length?table(['年度','順位','観客動員','収支'],s.years.map(y=>[y.year,y.rank,num(y.fans),num(y.profit)])):note('未記録'))+heading('本年度の試合収支')+table(['試合','観客動員','収入','支出'],s.ledger.slice().reverse().map(r=>[r.round,num(r.fans),num(r.income),num(r.expense)]));
  if(tab==='roster'){
   const club=l.clubRoster(l.clubId),pool=[...club.batters,...club.pitchers],p=pool.find(p=>p.id===selected)||pool[0],contract=s.contracts[p.id];
   const foreign=F.imports(s),target=foreign.find(r=>r.p.id===offer)||foreign[0];
   const trades=F.tradeTargets(s,p.id);
   return top+select('player','選手・契約',pool.map(a=>opt(a.id,a.name+' · '+a.pos,p.id)).join(''))+
    ratings(p)+grid(metric('年俸',num(contract.salary)),metric('契約最終年度',contract.end),metric('登録',NightI18n.text(l.farmMoves[p.id]?'二軍':'一軍')))+
    btn('farm',l.farmMoves[p.id]?'一軍に昇格':'二軍に降格',locked)+btn('extend','契約を2年延長',locked||contract.end>l.season||s.cash<Math.ceil(contract.salary*.25))+
    btn('train','個別練習（能力 +2・140万円）',locked||l.completed||s.cash<140||s.trainingRound===l.round)+
    note('満了時は年俸5%増で単年更新。延長時は年俸の25%を支払い、年俸を固定します。')+
    (target?heading('海外リーグから獲得（年2人まで）')+select('import','獲得候補',foreign.map(r=>opt(r.p.id,r.p.name+' · '+r.club.short,target.p.id)).join(''))+
     ratings(target.p)+grid(metric('移籍金',num(F.wages(l,target.p)*3)))+btn('import','獲得する',locked||s.imports.length>=2||s.cash<F.wages(l,target.p)*3):'')+
    (trades.length?heading('交換トレード')+note(p.name+' →')+select('trade-target','交換候補',trades.map(r=>opt(r.p.id,r.p.name+' · '+r.club.short)).join(''))+btn('swap','トレードを成立させる',locked):'')+
    (l.tradeOffer?heading('トレード')+note(l.tradeOffer.takeName+' ⇄ '+l.tradeOffer.giveName)+btn('trade','交換に合意',locked):'');
  }
  const f=l.fixture,last=s.last;
  const office=l.completed?offseason(s):heading('次の対戦')+note(NightTeams.get(f.away).name+' @ '+NightTeams.get(f.home).name)+btn('play',locked?'試合を再開':'試合を指揮する',false,true)+btn('sim','試合を委任する',locked);
  return top+office+(last?heading('前の試合')+note(NightTeams.get(last.away).short+' '+last.a+' – '+last.h+' '+NightTeams.get(last.home).short):'')+
   heading('スポンサー契約')+select('sponsor','スポンサー',opt('local','地元企業（固定520・勝利80）',s.sponsor)+opt('national','全国企業（固定260・勝利680）',s.sponsor))+
   grid(metric('本拠地収容人数',num(F.capacity(s))),metric('球場改修',s.level+'/5'))+
   btn('upgrade',textPlain('球場改修')+' · '+num(F.upgradeCost(s)),locked||s.level>=5||s.cash<F.upgradeCost(s));
 }
 function textPlain(s){return NightI18n.text(label[s]||s);}
 function offseason(s){
  const l=s.league,d=l.offseason;
  if(!l.draftDone){const picked=new Set(d.picks.map(p=>p.playerId)),pool=d.pool.filter(p=>!picked.has(p.id)),target=pool.find(p=>p.id===offer)||pool[0];return heading('ドラフト')+select('draft','獲得候補',pool.map(p=>opt(p.id,p.name+' · '+p.pos,target.id)).join(''))+ratings(target)+btn('draft','指名する',false,true);}
  const fa=d.fa,choices=fa?.pool||[],p=choices.find(p=>p.id===offer)||choices[0];
  return heading('FA')+(p?select('fa','獲得候補',choices.map(a=>opt(a.id,a.name+' · '+a.pos,p.id)).join(''))+
   ratings(p)+grid(metric('契約金',num(l.faCost(p)*12)),metric('FA pt',fa.points[l.clubId]))+btn('fa','獲得する',l.faCost(p)>fa.points[l.clubId]||l.faCost(p)*12>s.cash):'')+btn('year','次年度を開始',false,true);
 }
 function expedition(s){
  if(!s||s.status==='setup'){
   const clubs=E.teams(),club=clubs.find(c=>c.id===team)||clubs[0];
   return note('疲労と強化を引き継ぎながら最終地点のボスに勝利しよう。')+select('team','編成元の球団',clubOptions(clubs))+
    select('captain','主将・先頭打者',club.batters.map(p=>opt(p.id,p.name+' · '+p.pos)).join(''))+
    select('cleanup','4番打者',opt('','球団の打順','')+club.batters.map(p=>opt(p.id,p.name+' · '+p.pos)).join(''))+
    select('starter','先発投手',club.pitchers.map(p=>opt(p.id,p.name+' · '+p.velocity+' km/h')).join(''))+
    select('difficulty','難易度',E.LEVELS.map(id=>opt(id,label[id],'standard')).join(''))+btn('create','遠征開始',false,true);
  }
  const db=E.allPlayers();
  const log=heading('攻略記録')+(s.history.length?table(['日付','難易度','勝利','結果'],s.history.slice(0,12).map(h=>[h.date.slice(0,10),label[h.difficulty],h.wins,h.status==='cleared'?'遠征クリア':'遠征終了'])):note('未記録'));
  if(s.status!=='active')return heading(s.status==='cleared'?'遠征クリア':'遠征終了')+note(s.last)+btn('again','次の遠征へ',false,true)+log;
  const node=s.choice,summary=grid(metric('残り体力',s.energy),metric('勝利',s.wins),metric('周回強化','+'+s.legacy),metric('難易度',textPlain(s.difficulty)));
  const map='<div class="nbx-map">'+s.map.map((row,i)=>'<div><small>'+String(i+1)+'</small>'+row.map((n,j)=>'<button data-campaign="node-'+j+'" '+(i===s.stage&&E.reachable(s,j)?'':'disabled')+' class="'+(s.path[i]===j?'visited':'')+'">'+text(n.type)+'</button>').join('')+'</div>').join('')+'</div>';
  let actions='';
  if(node){
   actions=heading(node.type);
   if(['match','boss'].includes(node.type))actions+=note(NightTeams.get(node.opponent).name)+btn('play',snapshot(mode,s)?'試合を再開':'試合を指揮する',false,true);
   if(['reward','train'].includes(node.type))actions+=labels.map(id=>btn('take-'+id,id)).join('');
   if(node.type==='rest')actions+=btn('take-recover','休養する（体力 +35）');
   if(node.type==='event')actions+=btn('take-camp','キャンプ（体力 +20）')+btn('take-coach','投手コーチ（体力 −15・制球カード）');
   if(node.type==='recruit'){
    const id=node.offers.includes(offer)?offer:node.offers[0],p=db.get(id);
    actions+=select('offer','獲得候補',node.offers.map(id=>opt(id,db.get(id).name+' · '+db.get(id).pos,p.id)).join(''))+
     ratings(p)+select('replace','交代する選手',(p.velocity?s.pitchers:s.batters).map(id=>opt(id,db.get(id).name+' · '+db.get(id).pos)).join(''))+btn('recruit','獲得する',false,true);
   }
  }
  return summary+actions+heading('攻略マップ')+note('次の段の同じ列か隣の列へ進めます。')+map+heading('保有カード')+labels.map(id=>'<p>'+text(id)+' × '+s.cards[id]+'</p>').join('')+log;
 }
 function playGame(m,s){
  const snap=snapshot(m,s),l=s.league;
  const f=l?.fixture,clubs=m==='expedition'?E.matchup(s):{home:F.activeClub(l,f.home),away:F.activeClub(l,f.away)};
  const own=m==='franchise'?l.clubId:s.team,userHome=clubs.home.id===own;
  const starter=side=>l?Math.max(0,clubs[side].pitchers.findIndex(p=>p.id===l.clubRoster(clubs[side].id).pitchers[l.starterIndexFor(clubs[side].id)]?.id)):0;
  play({mode:m,token:token(m,s),rev:s.revision},snap,clubs,{userHome,innings:1,park:clubs.home.park,pitcher:starter(userHome?'home':'away'),opponentPitcher:starter(userHome?'away':'home'),difficulty:s.difficulty});
 }
 function act(cmd){
  if(cmd.startsWith('tab-')){tab=cmd.slice(4);render();return;}
  try{
   let s=load(mode);
   if((s?.revision||0)!==rev){notice('他の画面で進行が更新されました。');render();return;}
   if(cmd==='create'&&(!s||s.status==='setup')){
    s=mode==='franchise'?F.create(el('team').value):E.create(el('team').value,el('captain').value,el('difficulty').value,s?.history||[],el('starter').value,el('cleanup').value);
    if(!s)return;s.revision=rev;if(mode==='franchise')F.contracts(s);
   }else if(!s)return;
   else if(cmd==='play'){if(token(mode,s))playGame(mode,s);return;}
   else if(mode==='franchise'){
    if(snapshot(mode,s)){render();return;}
    const actions={sim:()=>F.simulate(s),upgrade:()=>F.upgrade(s),extend:()=>F.extend(s,el('player').value),farm:()=>F.farm(s,el('player').value),train:()=>F.train(s,el('player').value),
     import:()=>F.signImport(s,el('import').value),trade:()=>F.trade(s),swap:()=>F.offerTrade(s,el('player').value,el('trade-target').value),draft:()=>F.draft(s,el('draft').value),fa:()=>F.signFA(s,el('fa').value),year:()=>F.nextYear(s),
     sponsor:()=>{const id=el('sponsor').value;if(!F.SPONSORS[id])return false;s.sponsor=id;return true;}};
    if(!actions[cmd]?.()){notice('この操作は現在選べません。');render();return;}
   }else if(cmd==='again'&&['lost','cleared'].includes(s.status)){s={status:'setup',history:s.history,revision:rev};}
   else if(cmd.startsWith('node-')){if(!E.enter(s,Number(cmd.slice(5))))return;}
   else if(cmd.startsWith('take-')){if(!E.take(s,cmd.slice(5)))return;}
   else if(cmd==='recruit'){if(!E.recruit(s,el('offer').value,el('replace').value))return;}
   else return;
   persist(mode,s);render();
  }catch(e){storageError();console.error(e);}
 }
 function finish(g,fold){
  const m=g.campaign.mode,s=load(m);
  if(token(m,s)!==g.campaign.token||s.revision!==g.campaign.rev)return;
  if(m==='franchise'){fold(g,s.league);F.settle(s,g);}
  else E.finish(s,g.userScore>g.opponentScore,g.userScore+' – '+g.opponentScore);
  persist(m,s);localStorage.removeItem(snapshotKey(m));
 }
 function change(id,value){
  if(mode==='lab'){if(!Object.hasOwn(filters,id))return;filters[id]=value;if(id==='role'){filters.player='';filters.other='';}renderLab();return;}
  if(id==='sponsor'){act('sponsor');return;}
  if(id==='team')team=value;
  else if(id==='player')selected=value;
  else if(['offer','import','fa','draft'].includes(id))offer=value;
  else return;
  render();
 }
 async function renderLab(){
  const ticket=++labQuery;
  if(!cache||cacheDays!==filters.days){
   panel('lab',note('読込中'));
   try{const rows=await L.read(Number(filters.days));if(ticket!==labQuery||mode!=='lab'||!isOpen('nbx-lab'))return;cache=rows;cacheDays=filters.days;}
   catch{if(ticket===labQuery&&isOpen('nbx-lab'))panel('lab',note('投球記録を読み込めません。'));return;}
  }
  const byMode=cache.filter(r=>!filters.mode||r.mode===filters.mode),role=filters.role,players=new Map(byMode.map(r=>[r[role],r[role+'Name']]));
  if(!players.has(filters.player))filters.player='';if(!players.has(filters.other))filters.other='';
  const choices=[...players].sort((a,b)=>a[1].localeCompare(b[1])),list=(id,empty)=>opt('',empty,id)+choices.map(([v,n])=>opt(v,n,id)).join('');
  const modes=[...new Set(cache.map(r=>r.mode))];if(filters.mode&&!modes.includes(filters.mode))modes.push(filters.mode);
  let html=note('実際に投げた球を端末に記録します。委任試合とオンラインのゲスト側は対象外です。')+
   select('days','対象期間',[['0','全期間'],['7','過去7日'],['30','過去30日']].map(([v,n])=>opt(v,n,filters.days)).join(''))+
   select('mode','モード',opt('','全モード',filters.mode)+modes.map(v=>opt(v,label[v]||v,filters.mode)).join(''))+
   select('role','選手別成績',opt('batter','打者で分析',role)+opt('pitcher','投手で分析',role))+
   select('player','選手',list(filters.player,'すべての選手'))+select('other','選手比較',list(filters.other,'比較する選手'));
  if(L.failed)html+=note('投球記録の一部を保存できませんでした。');
  const rows=byMode.filter(r=>!filters.player||r[role]===filters.player),stats=L.aggregate(rows),a=stats.get('all'),avg=g=>g?.ab?(g.h/g.ab).toFixed(3):'—';
  if(!a){panel('lab',html+note('記録された投球はありません。'));return;}
  const zones=Array.from({length:9},(_,i)=>stats.get('zone:'+i)),max=Math.max(1,...zones.map(z=>z?.n||0));
  const types=[...new Map(rows.map(r=>[r.type,r.pitchName]))].map(([id,name])=>({name,g:stats.get('type:'+id)})).sort((a,b)=>b.g.n-a.g.n);
  const counts=[...new Set(rows.map(r=>r.count))].sort();
  const contacts=rows.filter(r=>r.speed!=null).slice(-15).reverse();
  const trend=types.filter(t=>t.g.ab>=3).sort((a,b)=>b.g.h/b.g.ab-a.g.h/a.g.ab);
  html+=note('打率は打席が決着した球で集計します。')+grid(metric('投球数・打率',a.n+' · '+avg(a)),metric('安打／打数',a.h+'/'+a.ab),metric('平均打球速度',a.contacts?(a.speed/a.contacts).toFixed(1)+' km/h':'—'),metric('平均飛距離',a.contacts?(a.distance/a.contacts).toFixed(1)+' m':'—'))+
   heading('コース分布')+'<div class="nbx-heat">'+zones.map(z=>'<div style="--density:'+((z?.n||0)/max).toFixed(2)+'"><b>'+(z?.n||0)+'</b><small>'+avg(z)+'</small></div>').join('')+'</div>'+
   grid(metric('ゾーン外',(stats.get('zone:9')?.n||0)+' · '+avg(stats.get('zone:9'))))+
   heading('球種別成績・配球割合')+table(['球種','配球率','安打／打数','対戦打率'],types.map(({name,g})=>[name,Math.round(g.n/a.n*100)+'%',g.h+'/'+g.ab,avg(g)]))+
   heading('カウント別成績')+table(['B–S','投球数','安打／打数','対戦打率'],counts.map(c=>{const g=stats.get('count:'+c);return [c,g.n,g.h+'/'+g.ab,avg(g)];}))+
   heading('打球方向')+[['left','左方向'],['center','中央'],['right','右方向']].map(([key,name])=>'<div class="nbx-bar"><span>'+text(name)+'</span><progress max="'+Math.max(a.contacts,1)+'" value="'+a[key]+'"></progress><b>'+a[key]+'</b></div>').join('')+
   heading('得意・不得意')+(trend.length>=2?grid(metric('打率上位',textPlain(trend[0].name)+' '+avg(trend[0].g)),metric('打率下位',textPlain(trend.at(-1).name)+' '+avg(trend.at(-1).g))):note('各球種3打数以上で比較します。'));
  if(contacts.length)html+=heading('直近の打球')+table(['打者','方向（°）','km/h','m'],contacts.map(r=>[r.batterName,r.spray??'—',r.speed,r.distance??'—']));
  if(filters.other){const b=L.aggregate(byMode.filter(r=>r[role]===filters.other)).get('all');html+=heading('選手比較')+table(['選手','投球数','安打／打数','対戦打率'],[[players.get(filters.player)||'すべての選手',a.n,a.h+'/'+a.ab,avg(a)],[players.get(filters.other),b.n,b.h+'/'+b.ab,avg(b)]]);}
  panel('lab',html);
 }
 return {open,act,change,finish,checkpoint};
}
