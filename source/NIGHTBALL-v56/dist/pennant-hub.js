// The UI holds no results: just the currently open page and the fast-forward job.
// Every decision is based on NightPennant / NightGame's current state.
globalThis.NightPennantHub=(()=>{
 'use strict';
 const t=(ja,tw,ko)=>({ko,'zh-TW':tw}[globalThis.NightI18n?.language]||ja);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const team=id=>esc(NightTeams.get(id)?.short||id);
 const button=(key,val,label,cls='',attr='')=>`<button type="button" class="pen-btn ${cls}" data-${key}="${esc(val)}" ${attr}>${label}</button>`;
 const go=(val,label,cls='',attr='')=>button('league-action',val,label,cls,attr);
 const select=(key,val,label,on,disabled=false)=>button('pen-'+key,val,label,'',`aria-pressed="${on}" ${disabled?'disabled':''}`);
 const tabs=()=>({
  home:t('ホーム','主頁','홈'),calendar:t('日程','賽程','일정'),roster:t('編成','陣容','선수단'),control:t('操作','操作','조작'),
  training:t('育成','培育','육성'),front:t('補強','補強','영입'),records:t('記録室','紀錄室','기록실'),news:t('新聞','新聞','신문')
 });
 const modes=()=>({full:t('フル操作','全程操作','전체 조작'),chance:t('チャンス・ピンチ','關鍵時刻','승부처'),focus:t('注目選手','焦點球員','관심 선수'),manager:t('監督','總教練','감독')});
 const stage=k=>({preseason:t('オープン戦','熱身賽','시범 경기'),playoff:t('プレーオフ','季後賽','포스트시즌'),interleague:t('交流戦','交流賽','교류전'),regular:t('公式戦','例行賽','정규 시즌')})[k];
 const fmt=n=>t(n+'回制',n+'局制',n+'회제');
 const rules=r=>fmt(r.innings)+' · '+(r.loadedStart?t('毎回二死満塁','每局兩出局滿壘','매회 2사 만루'):t('無死走者なし','無人出局、壘上無人','무사 주자 없음'))+' · '+
  (r.maxInnings?t(`${r.maxInnings}回まで・引分あり`,`最多${r.maxInnings}局・可和局`,`${r.maxInnings}회까지・무승부 있음`):t('延長無制限','延長無限局','무제한 연장'));
 const current=p=>p.preseasonActive?p.preseasonFixture:p.activeFixture;
 const date=r=>r?.date?.slice(5).replace('-','/')||'';
 const month=r=>r?.date?.slice(0,7);
 const gap=(a,b)=>((a.wins-a.losses)-(b.wins-b.losses))/2;
 const rankInfo=(p,table=p.standings())=>{
  const row=table.find(r=>r.id===p.clubId),behind=gap(table[0],row);
  return {row,behind,label:row.rank===1?t('首位','領先','선두'):t(behind+'ゲーム差',behind+' 勝差',behind+'게임 차')};
 };
 const sides=(p,f)=>f.home===p.clubId?['home','away']:['away','home'];
 const other=(p,f)=>f[sides(p,f)[1]];
 const place=f=>esc(NightPlayers.parks.find(park=>park.id===NightTeams.get(f.home).park)?.name||'');
 const pButton=(id,name)=>button('pen-detail',id,esc(name),'pen-link');
 const tabButton=(id,txt=tabs()[id],cls='')=>button('pen-tab',id,txt,cls,`aria-pressed="${tab===id}"`);
 const hash=key=>Array.from(key).reduce((x,c)=>Math.imul(x^c.codePointAt(0),16777619)>>>0,2166136261);
 const seed=(p,f)=>hash([p.id,p.season,p.clubId,f.id,f.home,f.away].join('/'));
 const defaults=()=>({innings:1,scheduleType:'standard',limit:'cap',mode:'full',dh:true,playoffs:true});
 let setup=defaults(),activeKey='',tab='home',pickedDay=0,detail='',from='',batch=null,summary='',settingsOpen=false;
 function reset(){
  tab='home';pickedDay=0;detail=from=summary='';batch=null;
 }
 function initPicker(){setup=defaults();settingsOpen=false;reset();}
 function canAnnual(id,club){return /^npb-(central|pacific)$/.test(id)&&NightPennant.can143(club);}
 function options(id,club){
  const customLeague=NightLeague.get(id),s=setup;
  const maxInnings=s.innings===1||s.limit==='unlimited'?null:s.innings+(s.limit==='cap'?3:0);
  return {customLeague,innings:s.innings,maxInnings,scheduleType:canAnnual(id,club)?s.scheduleType:'standard',dh:customLeague?.dh??s.dh,playoffs:customLeague?.playoffs??s.playoffs};
 }
 function picker({id,club,count,slot,badge,slots,leagueTabs,previous,invalid}){
  const c=NightPennant.clubsFor(id),npb=id.startsWith('npb-'),o=options(id,club);
  if(!canAnnual(id,club))setup.scheduleType='standard';
  const annual=o.scheduleType==='npb143',custom=o.customLeague;
  const il=annual?18:NightPennant.interleaguePartners[id]?NightPennant.clubsFor(NightPennant.interleaguePartners[id]).length:0;
  const reg=annual?125:(c.length-1)*count;
  const ok=t('あり','有','사용'),no=t('なし','無','없음');
  const top=`<div class="pen-top">${go('home','◀ '+t('戻る','返回','뒤로'))}<h1>${t('ペナント設定','球季設定','시즌 설정')}</h1></div>${leagueTabs}
   <section class="pen-file">${previous?go('dashboard',badge(previous.clubId,true)+team(previous.clubId)+' · '+t('続きから','繼續','계속하기'),'pen-primary'):''}
   <details ${invalid?'open':''}><summary>${t('保存先','存檔','저장')}  ${slot}　${invalid?t('破損・上書き不可','損毀・禁止覆寫','손상・덮어쓰기 불가'):previous?team(previous.clubId):t('空き','空白','비어 있음')}</summary>${slots}</details></section>`;
  if(id==='npb')return `<div class="pen-shell">${top}<p class="pen-card">旧NPBペナント · ${t('読込専用','僅供讀取','불러오기 전용')}</p></div>`;
  return `<div class="pen-shell pen-setup">${top}
    <h2>${t('球団を選ぼう','選擇球隊','구단 선택')}</h2>
    <div class="club-grid">${c.map(v=>`<button class="club-choice ${v.id===club?'selected':''}" data-club-choice="${esc(v.id)}" aria-label="${esc(v.name)}" aria-pressed="${v.id===club}">${badge(v.id)}<strong>${esc(v.short)}</strong><span class="choice-check">${v.id===club?'✓':''}</span></button>`).join('')}</div>
    <div class="pen-card pen-pick">
    <h2>${annual?t('12球団・年間日程','12隊・全年賽程','12구단・연간 일정'):t('シーズン','球季','시즌')} <b>${reg+il}${t('試合','場','경기')}</b></h2>
    <p>${stage('regular')} ${reg} + ${stage('interleague')} ${il} · DH ${o.dh?ok:no} · ${stage('playoff')} ${o.playoffs?ok:no}</p>
    <p>${rules({...o,loadedStart:o.innings===1})}</p>
    <p>${modes()[setup.mode]} · ${t('スロット','存檔','슬롯')} ${slot} ${previous?' / '+team(previous.clubId)+' '+t('を上書き','將被覆寫','덮어쓰기'):''}</p>
    ${invalid?`<p role="alert">${t('別の空きスロットを選んでください','請選擇其他空白存檔','다른 빈 슬롯을 선택하세요')}</p>`:go('create',team(club)+t('で開幕',' 開始',' 개막')+'　▶','pen-primary')}
    <details id="pen-advanced" ${settingsOpen?'open':''}><summary>${t('試合の長さ・日程・操作を変更','局數・賽程・操作','이닝・일정・조작 변경')}</summary>
    <h3>${t('試合の長さ','比賽局數','경기 길이')}</h3><div class="pen-grid g4">${[1,3,5,9].map(n=>select('innings',n,fmt(n),setup.innings===n)).join('')}</div>
    ${setup.innings===1?'':`<div class="pen-grid g3">${['draw','cap','unlimited'].map((k,i)=>select('limit',k,[t('延長なし','不延長','연장 없음'),t('延長3回','延長3局','연장 3회'),t('無制限','無限制','무제한')][i],setup.limit===k)).join('')}</div>`}
    <p>${t('オープン戦は決着まで。プレーオフは大会規定。','熱身賽決勝負，季後賽依賽制。','시범 경기는 무승부 없음. 포스트시즌은 대회 규정 적용.')}</p>
    <h3>${tabs().calendar}</h3>
    ${npb?`<div class="pen-grid g2">${select('schedule','standard',t('従来・7球団','傳統・7隊','기본・7구단'),!annual)}${select('schedule','npb143',t('12球団・143試合','12隊・143場','12구단・143경기'),annual,!canAnnual(id,club))}</div>
     <p>${canAnnual(id,club)?t('年間日程はBBG独自の設定（5球団×25＋交流6球団×3）','BBG 原創賽程（5×25＋6×3）','BBG 자체 일정 (5×25＋6×3)'):t('この球団は従来の日程で参加できます','此隊可選傳統賽程','이 구단은 기본 일정만 가능합니다')}</p>`:''}
    ${custom||annual?'':`<p>${t('各相手との試合数','每隊對戰場數','상대별 경기 수')}</p><div class="pen-grid g5">${Array.from({length:10},(_,i)=>selectLeagueCount(i+1,count)).join('')}</div>`}
    ${custom?'':`<div class="pen-grid g2">${select('dh',!setup.dh,'DH '+(o.dh?ok:no),o.dh)}${select('playoffs',!setup.playoffs,stage('playoff')+' '+(o.playoffs?ok:no),o.playoffs)}</div>`}
    <h3>${tabs().control}</h3><div class="pen-grid g2">${Object.entries(modes()).map(([k,label])=>select('startmode',k,label,k===setup.mode)).join('')}</div>
    ${button('pen-defaults','reset',t('おすすめに戻す','還原推薦值','추천 설정으로'),'pen-wide')}</details></div>
    ${go('league-editor','＋ '+t('カスタムリーグを作成','新增自訂聯盟','커스텀 리그 만들기'),'pen-wide')}
    ${custom?`<div class="pen-grid g2">${go('league-editor-edit','リーグを編集')}${go('league-editor-delete','リーグを削除')}</div>`:''}</div>`;
 }
 const selectLeagueCount=(n,count)=>button('league-games',n,n,'',`aria-pressed="${n===count}"`);
 function pickerAction(b,rerender){
  const d=b.dataset;
  if(d.penDefaults){setup=defaults();settingsOpen=false;rerender();return true;}
  settingsOpen=!!document.getElementById('pen-advanced')?.open;
  if(d.penInnings)setup.innings=Number(d.penInnings);
  else if(d.penLimit)setup.limit=d.penLimit;
  else if(d.penSchedule)setup.scheduleType=d.penSchedule;
  else if(d.penDh)setup.dh=d.penDh==='true';
  else if(d.penPlayoffs)setup.playoffs=d.penPlayoffs==='true';
  else if(d.penStartmode)setup.mode=d.penStartmode;
  else return false;
  rerender();return true;
 }
 function create(id,club,count){
  const p=new NightPennant(club,count,options(id,club));
  p.controlPlan={mode:setup.mode,side:'both',id:p.clubRoster(p.clubId).startingOrder?.[0]||p.clubRoster(p.clubId).batters[0]?.id};
  p.managed=true;reset();return p;
 }
 function players(p,id=p.clubId){const c=p.clubRoster(id);return [...c.batters,...c.pitchers];}
 function orderFor(p){return NightGame.arrangeLineup(p.clubRoster(p.clubId),p.order,p.fielding);}
 function reason(p,id){
  const c=p.clubRoster(p.clubId),a=players(p).find(b=>b.id===id);
  const g=p.currentGame?.state,side=g?.userHome?'home':'away';
  if(g?.removedPlayers?.[side]?.includes(id)||g?.substitutions?.some(x=>x.side===side&&x.outId===id))return t('この試合では交代済み','本場已換下','이번 경기 교체 완료');
  if(!a)return t('登録外・移籍または退団','未登錄或已離隊','미등록 또는 이적');
  if(p.injuredIds(p.clubId).includes(id))return t('負傷中','受傷','부상');
  if(!p.preseasonActive&&p.farmIds(p.clubId).includes(id))return t('二軍登録中','二軍','2군');
  if(c.pitchers.some(v=>v.id===id))return c.pitchers[p.pitcher]?.id===id?'':t('先発予定なし・登板時のみ操作','非先發・登板時操作','선발 제외・등판 시 조작');
  const lineup=orderFor(p);
  if(!lineup.some(v=>v.id===id&&!(p.dh===false&&v.fieldPos==='DH')))return t('先発外・出場時のみ操作','未先發・上場時操作','선발 제외・출전 시 조작');
  return '';
 }
 function control(p){
  const plan=p.controlPlan||{mode:'full'},mode=plan.mode,people=players(p);
  const focus=mode==='focus'?`<label for="pen-player">${modes().focus}</label>
   <select id="pen-player">${people.some(b=>b.id===plan.id)?'':`<option value="" selected disabled>${reason(p,plan.id)}</option>`}
   ${people.map(b=>`<option value="${esc(b.id)}" ${b.id===plan.id?'selected':''}>${esc(b.name)}（${esc(b.pos)}）</option>`).join('')}</select><p>${reason(p,plan.id)}</p>
   <p>${t('打者は打席、投手は登板中のみ操作。出番がなければ自動で試合終了。','僅在該球員打擊或投球時操作。','선택 선수의 타석 또는 등판 시에만 조작합니다.')}</p>`:'';
  return `<section class="pen-card"><h2>${t('試合の遊び方','比賽操作','경기 방식')}</h2>
   <div class="pen-grid g2">${Object.entries(modes()).map(([k,label])=>select('mode',k,label,k===mode)).join('')}</div>
   ${mode==='chance'?`<div class="pen-grid g3">${['both','bat','pitch'].map((k,i)=>select('side',k,[t('両方','攻守','둘 다'),t('攻撃','攻擊','공격'),t('守備','守備','수비')][i],k===plan.side)).join('')}</div>
    <p>${t('得点圏・終盤1点差以内・同点の走者がいる打席を操作。1回制は点差で判定。','得點圈、後段一分差內、追平跑者在壘時操作。1局制依分差。','득점권, 막판 1점 차 이내, 동점 주자 시 조작. 1회제는 점수 차 기준.')}</p>`:focus}
   ${mode==='manager'?`<p>${t('各打席の前に采配します。打撃・投球・走塁は選手におまかせ。','每打席前下達戰術，球員自動執行。','매 타석 전 작전 지시, 선수는 자동으로 플레이.')}</p>`:''}
   <p>${p.currentGame?t('変更は次の試合から有効','下場生效','다음 경기부터 적용'):t('一時停止で手動・自動に変更可能','暫停時可切換手動或自動','일시정지 시 수동・자동 전환 가능')}</p>
   ${tabButton('home','◀ '+tabs().home,'pen-wide')}</section>`;
 }

 function head(p,slot,rows,badge){
  const {row,label}=rankInfo(p),today=rows.find(v=>v.active),magic=p.played?p.magic?.():null;
  const ribbon=rows.filter(v=>v.played&&v.kind!=='preseason').slice(-5).map(v=>{
   const [a,b]=sides(p,v),n=v.result[a+'Score']-v.result[b+'Score'];
   return `<i class="${n>0?'w':n<0?'l':''}">${n>0?'○':n<0?'●':'△'}</i>`;
  }).join('');
  return `<div class="pen-top">${go('home','◀ '+t('戻る','返回','뒤로'))}<b>${p.season}${t('年目','年','년차')}　${p.offseason?t('オフ','休季','비시즌'):p.postseason?stage('playoff'):date(today)}</b>${go('picker',t('セーブ','存檔','저장')+' '+slot)}</div>
   <section class="pen-team">${badge(p.clubId)}
    <div><h1>${team(p.clubId)}</h1><strong>${row.rank}${t('位','名','위')}　${label}${magic!=null?'　M'+magic:''}</strong></div>
    <div><b>${row.wins}${t('勝','勝','승')} ${row.losses}${t('敗','敗','패')} ${row.draws||0}${t('分','和','무')}</b>
     <div class="pen-streak">${ribbon||`${p.played} / ${p.totalGamesAll}`}</div></div>
   </section>`;
 }
 const actions=(p,r)=>{
  if(p.currentGame)return go('play',t('試合を再開','繼續比賽','경기 재개')+'　▶','pen-primary');
  if(p.offseason||p.postseasonCompleted||!p.postseason&&p.completed&&!p.playoffs)
   return go('offseason',p.offseason?t('ドラフト・翌季へ','選秀・下一季','드래프트・다음 시즌'):t('オフに進む','進入休季','비시즌으로'),'pen-primary');
  if(!p.postseason&&p.completed)return go('playoff-start',(p.isNPB?'CS':stage('playoff'))+'　▶','pen-primary');
  if(r)return go(p.postseason?'playoff-next':p.interleagueActive?'interleague-next':'next',t('次の試合へ','下一場','다음 경기')+'　▶','pen-primary');
  const play=p.postseason&&!p.userInActiveFixture?go('playoff-simulate',t('他球団の試合を進める','模擬其他球隊','타 구단 경기 진행'),'pen-primary'):go('play',t('試合へ','比賽','경기 시작')+'　▶','pen-primary');
  return `<div class="pen-grid g2">${play}${tabButton('calendar',t('日程を進める','推進賽程','일정 진행')+'　≫','pen-gold')}</div>`;
 };
 function starter(p,id){
  const roster=p.clubRoster(id),s=id===p.clubId?p.pitcher:p.starterIndexFor(id),q=roster.pitchers[s];
  return q?pButton(q.id,q.name):'—';
 }
 function card(p,f,r,o,rows){
  if(!f)return '';
  const rule=p.rulesFor(f),g=p.currentGame?.state,home=p.clubId===f.home,op=other(p,f);
  const side=id=>`<div>${o.clubBadge(id,true)}<b>${team(id)}</b>${r?'':starter(p,id)}</div>`;
  const info=g?g.inning+t('回','局','회')+(g.half==='top'?t('表','上','초'):t('裏','下','말'))+' · '+g.outs+' OUT':r?r.cold?t('雨天コールド','因雨裁定','우천 콜드'):r.homeScore===r.awayScore?t('引き分け','和局','무승부'):t('試合終了','比賽結束','경기 종료'):home?t('後攻','後攻','후공'):t('先攻','先攻','선공');
  const forecast=g||o.forecast(f),weather=forecast.weather;
  const plan=g?.pennantPlan||(!g&&p.controlPlan)||{mode:'full'},person=players(p).find(a=>a.id===plan.id);
  const notice=plan.mode==='focus'&&!r?(person?esc(person.name)+' · ':'')+(reason(p,plan.id)||t('注目の一戦','焦點賽','주목할 경기')):'';
  const oppRow=p.standings().find(v=>v.id===op),our=rankInfo(p);
  const opener=!r&&!p.played&&!p.postseason?(p.preseasonActive?t('公式戦の成績には入りません','不列入正式成績','정규 시즌 기록 제외'):t('開幕戦','開幕戰','개막전')):'';
  const note=notice||opener||(!r&&oppRow?oppRow.rank===1&&our.row.rank>1?t('首位と直接対決','挑戰榜首','선두와 맞대결'):t(`${oppRow.rank}位と対戦`,`迎戰第${oppRow.rank}名`,`${oppRow.rank}위와 대결`):'');
  const round=p.preseasonActive?p.preseason.index+1:f.playoff?f.game:p.played+(r?0:1);
  return `<section class="pen-card pen-match"><header><span>${stage(rule.kind)} ${round||''} ${!p.preseasonActive&&!p.postseason?' / '+p.totalGamesAll:''}</span><b>${info}</b></header>
   <div class="pen-vs">${side(f.away)}<strong>${r||g?`${(r||g).awayScore} : ${(r||g).homeScore}`:'VS<small>'+t('予告先発','預告先發','선발 예정')+'</small>'}</strong>${side(f.home)}</div>
   <p data-weather-forecast data-weather="${weather}">${place(f)}　${weather==='rain'?t('雨','雨','비'):weather==='cloudy'?t('曇り','陰','흐림'):t('晴れ','晴','맑음')} ${Math.abs(forecast.wind||0)}m/s</p>
   <p>${rules(rule)} · DH ${p.dh?'ON':'OFF'}</p>
   ${note?`<p class="pen-notice">★ ${note}</p>`:''}
   ${actions(p,r)}
   ${!r&&!g&&(p.preseasonActive||p.userInActiveFixture)?`<div class="pen-grid g2">${go('lineup',t('オーダー編成','排定陣容','라인업'))}${tabButton('control',modes()[plan.mode]||modes().full)}</div>`:''}
   ${p.preseasonActive&&!g?`<div class="pen-grid g2">${go('preseason-sim',t('この試合を自動','模擬此賽','이 경기 자동'))}${go('preseason-skip',t('開幕へスキップ','跳至開幕','개막으로'))}</div>`:''}</section>`;
 }
 const paLabels={single:'安打',double:'二塁打',triple:'三塁打',hr:'本塁打',sacrificefly:'犠飛',walk:'四球',hbp:'死球',strikeout:'三振',doubleplay:'併殺',groundout:'内野ゴロ',flyout:'飛球アウト',sacrifice:'犠打',error:'失策',out:'アウト',forceout:'封殺',force:'封殺',lineout:'ライナーアウト',fc:'野選',fielderschoice:'野選',popup:'内野フライ'};
 function headline(p,g,f,day){
  const winner=g.homeScore===g.awayScore?null:g.homeScore>g.awayScore?'home':'away';
  const decider=g.pennantDecider?.side===winner?g.pennantDecider:null;
  const play=decider||g.pennantIntervention;
  const label=paLabels;
  const text=play?`${play.inning}回${play.half==='top'?'表':'裏'}、${play.name}の${label[play.kind]||'打席'}${decider?'で'+(g.walkoffWin?'サヨナラ':'勝ち越し'):''}`:'';
  p.latestHeadline={id:f.id,season:p.season,day,home:f.home,away:f.away,homeScore:g.homeScore,awayScore:g.awayScore,
   noTurn:g.pennantPlan?.mode==='focus'&&!g.pennantIntervention?(reason(p,g.pennantPlan.id)||t('注目選手の操作機会なし','焦點球員無操作機會','관심 선수 조작 기회 없음')):'',
   kind:p.rulesFor(f).kind,moment:play?{...play,text,decisive:!!decider}:null,intervention:g.pennantIntervention||null};
  if(text)p.pushNews(text);
 }
 function recap(p){
  const h=p.latestHeadline;
  if(!h||h.season!==p.season)return '';
  const m=h.moment,extra=h.intervention;
  const [a,b]=sides(p,h),n=h[a+'Score']-h[b+'Score'];
  const star=m?.id?pButton(m.id,m.name):'';
  return `<section class="pen-card pen-recap">
   <h2>${stage(h.kind)} · ${n===0?t('引き分け','和局','무승부'):n>0?t('勝利','勝利','승리'):t('敗戦','落敗','패배')}</h2>
   <b>${team(h.away)} ${h.awayScore} − ${h.homeScore} ${team(h.home)}</b>
   ${m?`<p>${esc(m.text)}</p>${star}`:''}
   ${h.noTurn?`<p>${esc(h.noTurn)}</p>`:''}
   ${extra&&extra.id!==m?.id?`<p>${t('操作した打席','操作打席','플레이한 타석')} · ${pButton(extra.id,extra.name)}　${extra.inning}回${extra.half==='top'?'表':'裏'} · ${paLabels[extra.kind]||'打席'}</p>`:''}
   ${tabButton('news',t('新聞を読む','閱讀報紙','신문 보기'))}</section>`;
 }
 function alerts(p){
  if(p.currentGame)return '';
  const offer=p.tradeOffer,alert=globalThis.NightPennantOffice?.pending?.(p);
  return `${alert?tabButton(globalThis.NightPennantOffice?.pendingTab?.(p)||'front',esc(alert),'pen-wide pen-gold'):''}
   ${p.allstarDue?go('allstar',t('オールスターに出場','參加明星賽','올스타 출전'),'pen-wide'):''}
   ${offer?`<div class="pen-card"><h3>トレード · ${offer.expiresRound+1}節まで</h3>
    <p>${team(offer.fromClub)} ${esc(offer.giveName)} ⇄ ${esc(offer.takeName)}</p>
    <div class="pen-grid g3">${go('trade-negotiate','交渉')}${go('trade-accept','承諾')}${go('trade-decline','断る')}</div></div>`:''}`;
 }
 function roster(p){
  const group=players(p),order=orderFor(p).map(a=>a.id);
  return `<section class="pen-card"><div class="pen-grid g2">
   ${p.currentGame?'':go('lineup','オーダー編成')+go('farm','一軍・二軍')+go('scrimmage','紅白戦')+(!p.completed&&!p.preseasonActive?go('scout','相手スカウト'):'')}
   ${go('roster','選手データ') + go('form','調子・成績')}</div></section>
   <div class="pen-card"><h2>${team(p.clubId)}</h2>
   ${group.map(a=>`<div class="pen-player-row"><b>${order.includes(a.id)?order.indexOf(a.id)+1:'−'} · ${esc(a.pos)}</b>${pButton(a.id,a.name)}<small>${esc(reason(p,a.id).split('・')[0])}</small></div>`).join('')}</div>`;
 }
 function profile(p,id,rows){
  let owner,player;
  const clubs=new Set([p.clubId,...rows.map(r=>other(p,r))]);
  for(const c of clubs){const a=players(p,c).find(v=>v.id===id);if(a){owner=c;player=a;break;}}
  const back=button('pen-back','return','◀ '+(tabs()[from]||tabs().home));
  if(!player)return `<div class="pen-card">${back}<p>${t('現在の登録なし','目前未登錄','현재 미등록')}</p></div>`;
  const stats=p.playerStats?.[owner+'/'+id],mine=owner===p.clubId;
  return `<section class="pen-card">${back}<h2>${esc(player.name)}　${esc(player.pos)}</h2>
   <p>${team(owner)} · ${mine?reason(p,id)||'先発予定':''}</p>
   <p>${player.velocity?`${player.velocity} km/h · 制球 ${player.control} · 体力 ${player.stamina}`:`ミート ${player.contact} · パワー ${player.power} · 走力 ${player.run}`}</p>
   <p>${!stats?'今季出場記録なし':player.velocity?`${Math.floor(stats.outs/3)}.${stats.outs%3}回 · ${stats.k}奪三振 · ${stats.runs}失点`:`${stats.pa}打席 · ${stats.h}安打 · ${stats.hr}本塁打 · ${stats.rbi}打点`}</p>
   <div class="pen-grid g2">${mine?button('pen-follow',id,'注目選手にする')+(!p.currentGame?go('lineup','オーダー編成')+tabButton('training'):''):''}${tabButton('front')}</div></section>`;
 }

 const dayDate=(p,n)=>new Date(Date.UTC(2025+p.season,2,n));
 const dayIndex=(p,d)=>1+Math.round((d.getTime()-Date.UTC(2025+p.season,2,1))/86400000);
 function probable(p,row,rows,id){
  if(row.active)return starter(p,id);
  // Forecast only: advance a read-only projection of the rotation, never
  // the actual save or injury schedule. A manual opener can still change.
  const forecast=Object.create(p);
  const n=rows.filter(v=>!v.played&&v.day<row.day&&v.kind!=='preseason'&&(v.home===id||v.away===id)).length;
  forecast.rotation={...p.rotation,[id]:(p.rotation[id]||0)+n};
  const c=p.clubRoster(id),sp=c.pitchers[forecast.starterIndexFor(id,c)];
  return sp?pButton(sp.id,sp.name):'—';
 }
 function calendar(p,rows){
  const active=rows.find(v=>v.active)||rows.at(-1);
  if(!active)return '';
  if(!pickedDay)pickedDay=active.day;
  const d=dayDate(p,pickedDay),yr=d.getUTCFullYear(),mo=d.getUTCMonth(),first=new Date(Date.UTC(yr,mo,1));
  const start=dayIndex(p,first),days=new Date(Date.UTC(yr,mo+1,0)).getUTCDate(),last=start+days-1;
  const isRest=t('休養','休息','휴식'),travel=t('移動','移動','이동');
  const rowsByDay=new Map(rows.map(v=>[v.day,v]));
  const rest=n=>{
   const a=rows.filter(r=>r.day<n).at(-1),b=rows.find(r=>r.day>n);
   return a&&b&&b.day===n+1&&a.home!==b.home?travel:isRest;
  };
  const r=rowsByDay.get(pickedDay);
  const day=(_,i)=>{
   const v=rowsByDay.get(start+i),label=v?team(other(p,v)):rest(start+i),score=v?.result;
   const H=v?.home===p.clubId;
   const c=score?(H?score.homeScore-score.awayScore:score.awayScore-score.homeScore):null;
   return button('pen-day',start+i,`<b>${i+1}</b><small>${score?c>0?'○':c<0?'●':'△':v?H?'H':'V':''}${label}</small>`,
      v?(score?'done':v.kind):'rest',`aria-pressed="${start+i===pickedDay}" aria-label="${mo+1}/${i+1} ${label}" ${active.day===start+i?'aria-current="date"':''}`);
  };
  const history=p.history?.find(x=>x.round===r?.round),deadline=p.tradeOffer?rows.find(v=>v.kind==='regular'&&v.round===p.tradeOffer.expiresRound):null;
  const ball=rows.find(v=>v.kind==='regular'&&v.round>=(p.scheduleType==='npb143'?p.interleague.startRound:Math.floor(p.schedule.length/2)));
  const controls=p.postseason||p.offseason||p.completed||p.currentGame?'':`<div class="pen-grid g2">
   ${['one','card','target','month','event'].map((v,i)=>button('pen-sim',v,[t('1試合','1場','한 경기'),t('このカードまで','此系列','이번 시리즈'),t('指定日まで','至指定日','지정일까지')+' '+(mo+1)+'/'+d.getUTCDate(),t('月末まで','至月底','월말까지'),t('次の重要イベントまで','至下一事件','다음 주요 이벤트까지')][i],
    i===0?'pen-primary':i===4?'pen-last':'',i===2&&pickedDay<active.day||i===3&&last<active.day?'disabled':'')).join('')}</div>
    <p>${t('交渉・球宴・ステージ切替で停止。完了した試合ごとに保存。','談判、明星賽或階段變更時停止，每場存檔。','협상, 올스타, 단계 전환 시 정지. 매 경기 저장.')}</p>`;
  const rank=r?.played&&r.kind==='regular'?history?.ranks?.[p.clubId]:null;
  return `<section class="pen-card">
   <div class="pen-month">${button('pen-month',start-1,'◀','',start<=rows[0].day?'disabled':'')}<b>${yr}.${mo+1}</b>${button('pen-today',1,t('今日','今天','오늘'))}${button('pen-month',last+1,'▶','',last>=rows.at(-1).day?'disabled':'')}</div>
   <div class="pen-days">${Array.from(t('日月火水木金土','日一二三四五六','일월화수목금토'),c=>`<b>${c}</b>`).join('')}${'<i></i>'.repeat(first.getUTCDay())}${Array.from({length:days},day).join('')}</div>
   <p class="pen-notice">${mo+1}/${d.getUTCDate()}　${r?stage(r.kind)+' · '+team(r.away)+' '+(r.result?`${r.result.awayScore} − ${r.result.homeScore}`:'vs')+' '+team(r.home):rest(pickedDay)}${rank?' · '+rank+t('位','名','위'):''}</p>
   ${r?`<p>${place(r)}　${!r.played&&r.day>=active.day&&!p.postseason&&!p.offseason&&!p.completed?t('先発予想','預計先發','예상 선발')+' '+probable(p,r,rows,p.clubId)+(r.active?' / '+starter(p,other(p,r)):''):''}${r.result?.cold?' · 雨天コールド':''}</p>`:''}
   ${p.currentGame?actions(p,null):controls||tabButton('home','◀ '+tabs().home,'pen-wide')}
   <p>H · HOME　V · VISITOR　${ball?'★ '+date(ball)+' '+t('球宴期','明星賽','올스타'):''}${deadline?' · '+date(deadline)+' '+t('交渉期限','期限','협상 마감'):''}</p>
   ${alerts(p)}</section>`;
 }
 function validRoster(p,f){
  return [f.home,f.away].every(id=>{
   const roster=p.clubRoster(id),off=new Set([...p.injuredIds(id),...(p.preseasonActive?[]:p.farmIds(id))]);
   return roster.batters.filter(x=>!off.has(x.id)).length>=9&&roster.pitchers.some(x=>!off.has(x.id));
  });
 }
 function fast(p,goal,o){
  if(batch||p.currentGame||p.completed||p.offseason||p.postseason)return;
  const rows=p.calendar(),now=rows.find(r=>r.active);
  if(!now)return;
  const target=dayDate(p,pickedDay||now.day);
  const until=goal==='target'?pickedDay:goal==='month'?dayIndex(p,new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0))):Infinity;
  let count=0,last=now;
  const token=batch={};
  const finish=(msg,boundary)=>{
   if(batch!==token)return;
   batch=null;summary=`${date(last)} · ${count}${t('試合完了','場完成','경기 완료')}　${msg}`;
   pickedDay=boundary||p.calendar().find(r=>r.active)?.day||0;
   if(o.visible())o.render();
  };
  const run=()=>{
   if(batch!==token)return;
   if(!o.visible()||document.hidden||token.stop){finish(t('停止','停止','정지'));return;}
   try{
    if(p.tradeOffer||globalThis.NightPennantOffice?.pending?.(p)||p.allstarDue&&!now.allstar&&count>0){finish('イベントを確認');return;}
    if(!p.preseasonActive&&p.activeRoundDone){
     const next=rows.find(v=>!v.played&&v.day>last.day);
     if(last.day>=until||next?.day>until){
      finish(t('指定の範囲を完了','已完成指定範圍','지정 기간 완료'),until);return;
     }
     if(!p.advanceCompleted()){finish(t('日程終了','賽程結束','일정 종료'));return;}
     p.advanceInterleagueByes();
    }
    const f=current(p),r=rows.find(v=>v.id===f?.id);
    const event=!!p.tradeOffer||!!globalThis.NightPennantOffice?.pending?.(p)||p.allstarDue&&!now.allstar&&count>0;
    const stop=!r||event||r.day>until||r.kind!==now.kind||goal==='card'&&other(p,r)!==other(p,now);
    if(stop||!validRoster(p,f)){
     const ok=o.onSave();finish(!ok?'保存失敗':event?'イベントを確認':stop?'区切りに到達':'登録選手が不足');return;
    }
    if(!p.simulateNext()){finish(t('試合を開始できません','無法開始比賽','경기를 시작할 수 없습니다'));return;}
    const score=(r.kind==='preseason'?p.preseason.results[f.id]:p.activeResult);
    if(score)headline(p,score,f,r.day);
    last=r;count++;
    if(!o.onSave()){finish(t('保存失敗','儲存失敗','저장 실패'));return;}
    const meter=document.getElementById('pen-meter');
    if(meter)meter.textContent=`${date(last)} · ${count}${t('試合完了','場完成','경기 완료')}`;
    if(goal==='one'||r.day===until||p.completed||r.kind==='preseason'&&!p.preseasonActive||p.tradeOffer||globalThis.NightPennantOffice?.pending?.(p)||goal==='event'&&p.allstarDue&&!now.allstar){finish('');return;}
    setTimeout(run,60);
   }catch(err){console.error(err);finish(t('進行停止','停止','정지'));}
  };
  now.allstar=p.allstarDue;
  o.render();setTimeout(run,80);
 }
 function panel(p,o){
  const key=p.id+'/'+p.season;
  if(key!==activeKey){reset();activeKey=key;}
  const rows=p.calendar(),f=current(p),r=p.preseasonActive?null:p.activeResult;
  const notice=o.failed?`<div class="pen-card pen-warn" role="alert">${t('未保存。前回の保存は残っています。空き容量を確保して再試行してください。','尚未儲存。請清出空間後重試。','미저장. 공간 확보 후 다시 시도하세요.') }${button('pen-retry','save',t('再保存','重試','다시 저장'))}</div>`:'';
  if(batch)return `<div class="pen-shell"><section class="pen-card pen-busy" role="status"><h2>${t('日程を進めています','正在模擬','진행 중')}</h2><b id="pen-meter">…</b>${button('pen-stop','stop',t('試合後に停止','賽後停止','경기 후 정지'),'pen-wide pen-gold')}</section></div>`;
  const nav=`<nav class="pen-grid g4">${Object.keys(tabs()).map(id=>tabButton(id)).join('')}</nav>`;
  let content;
  const offices=['front','training','records','news'];
  if(tab==='detail')content=profile(p,detail,rows);
  else if(tab==='control')content=control(p);
  else if(tab==='calendar')content=calendar(p,rows);
  else if(tab==='roster')content=roster(p);
  else if(p.currentGame&&['front','training'].includes(tab)){
   content=`<div class="pen-card"><p>${t('試合終了後に編成・育成を変更できます','比賽結束後可變更球員與訓練','경기 종료 후 선수단과 훈련을 변경할 수 있습니다')}</p>${actions(p,null)}</div>`;
  }
  else if(offices.includes(tab)){
   content=(p.offseason&&tab==='front'?actions(p,null):'')+(tab==='news'?recap(p):'')+(tab==='records'?`<div class="pen-grid g2">${go('leaders','個人成績')}${go('form','順位推移')}${p.completed?go('awards','年間表彰'):''}</div>`:'')
    +(globalThis.NightPennantOffice?.render(p,tab,o)||`<div class="pen-card">${(p.news||[]).map(v=>`<p>${esc(v.text)}</p>`).join('')}</div>`);
  }else{
   const d=p.offseason,money=d&&globalThis.NightPennantOffice?.funds?.(p);
   const main=d?`<section class="pen-card"><h2>オフ · ${p.draftDone?'契約・補強':'ドラフト'}</h2><p>${p.draftDone?'翌季開始前までに契約を確認':'残り '+(d.order.length*d.rounds-d.pickIndex)+' 指名'}${money?' · 補強予算 '+money.budget.toLocaleString()+' B':''}</p>${actions(p,r)}${tabButton('front','契約・FA交渉','pen-wide')}</section>`:
    p.postseason&&!p.postseasonCompleted?o.playoff():(f&&!p.postseasonCompleted?card(p,f,r,o,rows):actions(p,r));
   const details=r?.report?`<details class="pen-card"><summary>${t('試合成績・ヒーロー','賽事紀錄','경기 기록')}</summary>${o.report(r.report)}${o.hasBox?go('box','スコアブック'):''}</details>`:'';
   const schedule=p.postseason?p.postseasonCompleted?o.playoff():'':p.preseasonActive?'':`<details class="pen-card"><summary>${stage(f?.interleague?'interleague':'regular')} · ${t('同日の対戦','當日對戰','당일 경기')}</summary>${(p.interleagueActive?p.interleague.rounds[p.interleague.index]:p.schedule[p.round])?.map(o.fixture).join('')||''}</details>`;
   content=main+alerts(p)+recap(p)+details+schedule+o.standings()+o.otherStandings()+(p.completed?go('awards','年間表彰','pen-wide'):'')+
    `<details class="pen-card pen-choose-league"><summary>${t('リーグ変更','更換聯盟','리그 변경')}</summary>${o.leagueTabs()}</details>`;
  }
  return `<div class="pen-shell">${head(p,o.slot,rows,o.clubBadge)}${notice}${nav}${summary?`<p role="status" class="pen-notice">${esc(summary)}</p>`:''}${content}</div>`;
 }
 function change(p,d,o){
  if(!p)return;
  const plan=p.controlPlan||{mode:'full',side:'both'};
  if(d.penMode)plan.mode=d.penMode;
  if(d.penSide)plan.side=d.penSide;
  if(d.penFollow){plan.mode='focus';plan.id=d.penFollow;}
  if(plan.mode==='focus'&&!plan.id)plan.id=orderFor(p)[0].id;
  p.controlPlan=plan;o.onSave();
 }
 function handle(e,p,o){
  const b=e.type==='change'?e.target:e.target.closest('button');
  if(!p||!b)return false;
  const d=b.dataset;
  const focus=tab==='detail'&&['front','training'].includes(d.penTab)?detail:null;
  if(batch){if(d.penStop)batch.stop=true;return true;}
  if(e.type==='change'){
   if(b.id!=='pen-player')return false;
   change(p,{penFollow:b.value},o);
  }else if(d.penTab){tab=d.penTab;summary='';}
  else if(d.penBack)tab=from||'home';
  else if(d.penDetail){from=tab;tab='detail';detail=d.penDetail;}
  else if(d.penMode||d.penSide||d.penFollow){change(p,d,o);if(d.penFollow)tab='control';}
  else if(d.penDay||d.penMonth)pickedDay=Number(d.penDay||d.penMonth);
  else if(d.penToday)pickedDay=0;
  else if(d.penRetry)o.onSave();
  else if(d.penSim){fast(p,d.penSim,o);return true;}
  else return false;
  o.render();
  if(focus&&!p.currentGame){
   // Reuse the player's normal change event so office state stays in
   // sync with the visible selection; don't write roster data on entry.
   const sel=document.querySelector?.('.fo [data-fo-field="player"]');
   if(sel&&Array.from(sel.options).some(q=>q.value===focus)){
    sel.value=focus;sel.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }
  return true;
 }
 function coach(g){
  const cmd=(id,label,ok=true)=>`<button class="pen-btn" data-action="pen-command" data-call="${id}" ${ok?'':'disabled'}>${label}</button>`;
  const bunt=g.outs<2&&g.bases.some(Boolean);
  const out=g.lineups[g.userSide],reserve=g.bench();
  const defense=g.defending&&reserve.length?`<details><summary>守備固め</summary>
   <p>捕手は捕手適性のある選手だけ。守備適性のない位置では守備力が下がります。</p>
   <label>交代する選手<select id="pen-field-slot">${out.map((a,i)=>['DH','P'].includes(a.fieldPos||a.pos)?'':`<option value="${i}">${i+1} · ${esc(a.fieldPos||a.pos)} · ${esc(a.name)}</option>`).join('')}</select></label>
   <label>控え選手<select id="pen-field-sub">${reserve.map(a=>`<option value="${esc(a.id)}">${esc(a.name)} · ${esc(a.pos)} · 守 ${a.field}</option>`).join('')}</select></label>
   <button class="pen-btn pen-wide" data-action="pen-defense">守備交代を決定</button></details>`:'';
  return `<div class="pen-shell"><div class="pen-card"><h2>${g.inning}回${g.half==='top'?'表':'裏'}　${g.awayScore} − ${g.homeScore}　${g.outs} OUT</h2>
   <p>${esc(g.pitcher.name)} vs ${esc(g.batter.name)} · ${g.bases.map((v,i)=>v?(i+1)+'塁':'').filter(Boolean).join('・')||'走者なし'}</p>
   <p>作戦はこの打席のみ。「任せる」は指示なし。選手交代は取り消せません。</p>
   <div class="pen-grid g2">${g.defending?cmd('ibb','申告敬遠')+cmd('in','前進守備')+cmd('double','併殺シフト')+cmd('deep','深め')+cmd('outfield-in','外野前進')+cmd('normal','定位置'):cmd('bunt','送りバント',bunt)+cmd('steal','盗塁',g.stealAvailable)}</div>
   ${g.defending?'':'<p>送りバントは一死まで・走者あり。盗塁は次の塁が空いている一・二塁走者のみ。</p>'}
   ${defense}<button class="secondary-button" data-action="bench">${g.defending?'継投・守備位置':'代打・代走'}</button>
   <button class="primary-button" data-action="pen-command" data-call="cpu">${t('この打席を任せる','交給球員','이번 타석 맡기기')}</button>
   <div class="pen-grid g2"><button class="pen-btn" data-action="fast-forward">残りを自動</button><button class="pen-btn" data-action="leave">中断して保存</button></div>
  </div></div>`;
 }
 return {picker,options,pickerAction,initPicker,create,panel,handle,coach,headline,rules,seed,validRoster,
  open(id='home'){tab=id;summary='';},view:()=>batch?'progress':tab,busy:()=>!!batch};
})();
