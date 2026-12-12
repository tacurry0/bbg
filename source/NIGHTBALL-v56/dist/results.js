const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Existing pennant reports store the logo path at the time of the game.
const reportLogo=path=>path?.replace(/^(\.\/assets\/(?:npb\/npb|kbo\/kbo)-[a-z]+)\.svg$/,'$1.png');
const ip=outs=>`${Math.floor((outs||0)/3)}.${(outs||0)%3}`;
// v155 hero interview (checker item "hero-interview"). The hero is the
// user's own player with the highest score under the exact same formula
// NightGame.matchSummary() uses for its "heroes" list (bat: rbi*2 + h +
// hr*2 + r*.5, pitch: outs*.35 + k*.8 - runs*1.7), so the interview pick
// always agrees with the existing 活躍した選手 display. Only a user win
// produces an interview; losses, draws, umpire mode and spectate get none.
const heroScoreBat=b=>b?((b.rbi||0)*2+(b.h||0)+(b.hr||0)*2+(b.r||0)*.5):0;
const heroScorePitch=q=>q?((q.outs||0)*.35+(q.k||0)*.8-(q.runs||0)*1.7):0;
export function buildHeroInterview(g,report){
 if(g.umpireMode||g.spectate)return null;
 if(!(g.userScore>g.opponentScore))return null;
 const t=report.teams[g.userSide];if(!t)return null;
 const cands=[];
 for(const b of t.batters){const s=heroScoreBat(b);if(s>0)cands.push({id:b.id,name:b.name,kind:'bat',bat:b,score:s});}
 for(const p of t.pitchers){if(cands.some(c=>c.id===p.id))continue;const s=heroScorePitch(p);if(s>0)cands.push({id:p.id,name:p.name,kind:'pitch',pitch:p,score:s});}
 if(!cands.length)return null;
 cands.sort((a,b)=>b.score-a.score);
 const hero=cands[0];
 if(hero.kind==='bat'){
  const b=hero.bat,hr=b.hr||0,h=b.h||0,rbi=b.rbi||0;
  const stat=`${b.ab||0}打数 ${h}安打${hr?` ${hr}本塁打`:''} ${rbi}打点`;
  let type,comment;
  if(g.walkoffWin&&rbi>0){type='walkoff';comment='最後は自分が決めるつもりで打席に入りました。サヨナラ打を打てて、チームのみんなと喜べて最高です';}
  else if(hr>=2){type='homer';comment=`今日はバットがよく振れていました。${hr}本塁打は自分でも驚きです。この調子を続けていきたいです`;}
  else if(hr===1){type='homer';comment='完璧に捉えられました。あの一発が勝ちにつながってよかったです';}
  else if(h>=3){type='multihit';comment=`${h}安打と、状態は上がってきています。つなぐ意識が結果に出ました。次もこの調子でいきます`;}
  else if(h===2){type='multihit';comment='2安打できて、少しずつ自分の形になってきました。チームの勝利が何よりうれしいです';}
  else if(rbi>=2){type='clutch';comment='チャンスで回ってきたら、とにかく走者を還すことだけを考えていました。仕事ができてよかったです';}
  else{type='bat';comment='チームの勝利に貢献できてうれしいです。この勢いのまま、次も勝ちにいきます';}
  return {name:hero.name,role:'打者',type,comment,stat};
 }
 const q=hero.pitch,win=report.decision?.winner?.id===hero.id;
 const stat=`${ip(q.outs)}回 ${(q.k||0)}奪三振 ${q.runs||0}失点${win?' ・ 勝利投手':''}`;
 let type,comment;
 if((q.runs||0)===0&&(q.outs||0)>=6){type='shutout';comment='最後まで集中して投げられました。無失点で抑えられたのは、野手のみんなのおかげです';}
 else if((q.k||0)>=5){type='strikeout';comment=`今日は球が走っていました。${q.k}個の三振を奪えて、自分の投球ができたと思います`;}
 else if(win){type='winner';comment='勝ち投手になれてほっとしています。チームの勝利に貢献できてうれしいです';}
 else{type='pitch';comment='自分の役割は果たせたと思います。チームの勝利が何よりうれしいです';}
 return {name:hero.name,role:'投手',type,comment,stat};
}
export function heroInterviewHTML(report){
 const iv=report?.interview;if(!iv)return '';
 return `<section class="hero-interview"><h3 class="report-heading">ヒーローインタビュー</h3><div class="hero-interview-card"><div class="hero-interview-name"><strong>${escape(iv.name)}</strong><span>${escape(iv.role)}</span></div><p class="hero-interview-comment">「${escape(iv.comment)}」</p><small class="hero-interview-stat">${escape(iv.stat)}</small></div></section>`;
}
export function buildMatchReport(g){
 const summary=g.matchSummary();
 const report={innings:g.inning,ended:g.phase==='ended',decision:summary.decision,heroes:summary.heroes,teams:Object.fromEntries(['away','home'].map(side=>{
  const club=g.teams[side],used=new Set(side===g.userSide?g.usedPitchers:g.usedCpuPitchers);
  return [side,{name:club.name,logo:club.logo,score:g[side+'Score'],hits:g[side+'Hits'],line:g[side].slice(),batters:[...new Set(g.participants[side])].map(id=>{const p=club.batters.find(p=>p.id===id);return {id,name:p?.name||id,removed:g.removedPlayers[side].includes(id),...(g.box[id]||{})};}),pitchers:club.pitchers.filter((p,i)=>used.has(i)).map(p=>({id:p.id,name:p.name,...(g.pitchingStats[p.id]||{})}))}];
 }))};
 report.interview=buildHeroInterview(g,report);
 return report;
}
// Online: the host is authoritative for the *completed* box score. The
// guest's streamed render state can be one frame behind and does not carry
// all participants or the winning/losing pitcher decision.
export function buildOnlineMatchEnd(g,matchId){
 const {interview,...report}=buildMatchReport(g);
 return {t:'end',matchId,hs:g.homeScore,as:g.awayScore,report:{...report,walkoff:!!g.walkoffWin},
  variety:g.variety?{log:g.variety.log,tally:g.variety.tally}:null};
}
const onlineBatKeys=['pa','ab','h','r','rbi','hr','bb','k','doubles','triples'];
const onlinePitchKeys=['outs','pitches','h','k','bb','runs','earned'];
const validCount=v=>Number.isSafeInteger(v)&&v>=0;
const readStats=(v,keys)=>Object.fromEntries(keys.map(k=>[k,validCount(v?.[k])?v[k]:0]));
export function readOnlineMatchReport(g,m){
 const source=m?.report;
 if(!source?.ended||!Number.isInteger(source.innings)||source.innings<1||source.innings>1000||!validCount(m.hs)||!validCount(m.as))return null;
 const teams={},rosters={};
 for(const side of ['away','home']){
  const t=source.teams?.[side],club=g.teams?.[side],score=side==='home'?m.hs:m.as;
  if(!club||!t||t.score!==score||!validCount(t.hits)||!Array.isArray(t.line)||t.line.length>1000||!t.line.every(v=>v==null||Number.isSafeInteger(v))||!Array.isArray(t.batters)||!Array.isArray(t.pitchers))return null;
  rosters[side]=new Map([...club.batters,...club.pitchers].map(p=>[p.id,p]));
  const rows=(list,roster,keys,batting=false)=>{
   const known=new Map(roster.map(p=>[p.id,p])),seen=new Set();
   if(list.length>roster.length)return null;
   for(const p of list){if(!p||!known.has(p.id)||seen.has(p.id))return null;seen.add(p.id);}
   return list.map(p=>({id:p.id,name:known.get(p.id).name,...(batting?{removed:p.removed===true}:{}),...readStats(p,keys)}));
  };
  const batters=rows(t.batters,club.batters,onlineBatKeys,true),pitchers=rows(t.pitchers,club.pitchers,onlinePitchKeys);
  if(!batters||!pitchers)return null;
  teams[side]={name:club.name,logo:club.logo,score,hits:t.hits,line:t.line.map(v=>v??null),batters,pitchers};
 }
 const knownPlayer=(p,side)=>{if(side!=='home'&&side!=='away')return null;const found=rosters[side].get(p?.id);return found?{id:found.id,name:found.name,side}:null;};
 const winner=m.hs===m.as?null:m.hs>m.as?'home':'away',loser=winner==='home'?'away':'home';
 const decision=winner&&source.decision?{winner:knownPlayer(source.decision.winner,winner),loser:knownPlayer(source.decision.loser,loser)}:null;
 const heroes=(Array.isArray(source.heroes)?source.heroes.slice(0,3):[]).flatMap(h=>{
  const side=h?.player?.side,p=knownPlayer(h?.player,side);if(!p)return [];
  return [{player:p,bat:h.bat?readStats(h.bat,onlineBatKeys):null,pitch:h.pitch?readStats(h.pitch,onlinePitchKeys):null}];
 });
 const report={innings:source.innings,ended:true,decision,heroes,teams};
 // Recompute only the local interview, not any scores or game statistics.
 const userSide=g.userSide,other=userSide==='home'?'away':'home';
 report.interview=buildHeroInterview({userSide,userScore:teams[userSide].score,opponentScore:teams[other].score,walkoffWin:source.walkoff===true},report);
 return report;
}
export function lineScoreHTML(report){
 const {teams,highlight,changes=[],hideHits=false}=report;
 const n=Math.max(report.innings,teams.away.line.length,teams.home.line.length);
 return `<div class="scoreline-scroll"><table class="scoreline-table"><caption>イニング別スコア</caption>
 <thead><tr><th scope="col">チーム</th>${Array.from({length:n},(_,i)=>`<th scope="col"${i+1===highlight?' class="scoreline-current" aria-current="true"':''}>${i+1}</th>`).join('')}<th scope="col">計</th>${hideHits?'':'<th scope="col">安打</th>'}</tr></thead>
 <tbody>${['away','home'].map(side=>{
  const t=teams[side];
  return `<tr><th scope="row">${t.logo?`<img src="${escape(reportLogo(t.logo))}" alt="">`:''}${escape(t.name)}</th>
  ${Array.from({length:n},(_,i)=>{
   const changed=changes.some(x=>x.side===side&&x.inning===i+1);
   const value=t.line[i]??(side==='home'&&i===report.innings-1&&report.ended&&t.score>teams.away.score?'×':'－');
   return `<td class="${i+1===highlight?'scoreline-current ':''}${changed?'scoreline-changed':''}">${value}</td>`;
  }).join('')}<td class="scoreline-total">${t.score}</td>${hideHits?'':`<td>${t.hits}</td>`}</tr>`;
 }).join('')}</tbody></table></div>`;
}
// v222: inning-break scoreboard. Reuse the recorded line score rather than
// recomputing the result; the large totals make 9+ inning scrolls readable.
export function halfBreakScoreHTML(report,clubs={}){
 const {teams}=report,away=teams.away.score,home=teams.home.score;
 const team=side=>{
  const t=teams[side],name=clubs[side]?.short||t.name;
  return `<div class="half-break-team">${t.logo?`<img src="${escape(reportLogo(t.logo))}" alt="">`:''}<strong>${escape(name)}</strong></div>`;
 };
 return `<div class="half-break-matchup" aria-hidden="true">${team('away')}<div class="half-break-totals" data-wide="${Math.max(away,home)>=100}"><b class="${away>home?'is-leading':''}">${escape(away)}</b><i>–</i><b class="${home>away?'is-leading':''}">${escape(home)}</b></div>${team('home')}</div>${lineScoreHTML(report)}`;
}
export function resultReportHTML(report){
 const d=report.decision;
 return `<section class="match-report">${lineScoreHTML(report)}<div class="pitcher-decisions"><div><small>勝利投手</small><strong>${escape(d?.winner?.name||'—')}</strong></div><div><small>敗戦投手</small><strong>${escape(d?.loser?.name||'—')}</strong></div></div>${report.heroes.length?`<h3 class="report-heading">活躍した選手</h3><div class="hero-players">${report.heroes.map(({player:p,bat:b,pitch:q})=>`<div><span class="hero-team"><img src="${escape(reportLogo(report.teams[p.side].logo))}" alt=""></span><div><strong>${escape(p.name)}</strong><small>${b?`${b.ab}打数 ${b.h}安打${b.hr?' '+b.hr+'本塁打':''} ${b.rbi}打点`:q?`${ip(q.outs)}回 ${(q.k||0)}奪三振 ${q.runs}失点`:''}</small></div></div>`).join('')}</div>`:''}<small class="record-basis">勝敗投手は短縮試合用のゲーム内記録。決勝のリードと走者の責任投手から算出。</small></section>`;
}
export function playerBoxHTML(report,side){
 const t=report.teams[side];
 return `<div class="box-team-heading">${t.logo?`<img src="${escape(reportLogo(t.logo))}" alt="">`:''}<b>${escape(t.name)}</b></div><div class="box-scroll"><table class="box-table detailed-box"><caption>打撃成績</caption><thead><tr><th>選手</th><th>打数</th><th>安打</th><th>得点</th><th>打点</th><th>HR</th><th>四球</th><th>三振</th></tr></thead><tbody>${t.batters.map(p=>`<tr><th>${escape(p.name)}${p.removed?'<small>交代</small>':''}</th>${['ab','h','r','rbi','hr','bb','k'].map(k=>`<td>${p[k]||0}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="box-scroll"><table class="box-table detailed-box"><caption>投手成績</caption><thead><tr><th>投手</th><th>回</th><th>球数</th><th>被安打</th><th>奪三振</th><th>四球</th><th>失点</th></tr></thead><tbody>${t.pitchers.map(p=>`<tr><th>${escape(p.name)}</th><td>${ip(p.outs)}</td>${['pitches','h','k','bb','runs'].map(k=>`<td>${p[k]||0}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="modal-note">失点は走者を出した投手へ記録。自責点とは異なります。旧セーブの未記録項目は再開後から集計します。</p>`;
}

 // v208: result presentation. Uses the recorded report, never recomputes the score.
 export function finalScoreCard(report,userSide='home'){
  const {teams}=report,draw=teams.home.score===teams.away.score,winner=draw?null:teams.home.score>teams.away.score?'home':'away';
  const team=side=>{const t=teams[side];return `<div class="ui-final-team ${winner===side?'is-winner':''}">${t.logo?`<img src="${escape(reportLogo(t.logo))}" alt="">`:''}<strong>${escape(t.name)}</strong><small>${side==='away'?'先攻':'後攻'}</small></div>`;};
  return `<section class="ui-final-card" data-outcome="${draw?'draw':winner===userSide?'win':'loss'}"><div class="ui-final-status">${draw?'引き分け':winner===userSide?'勝利':'敗戦'}</div><div class="ui-final-grid">${team('away')}<div class="ui-final-score"><b class="${winner==='away'?'is-winner':''}">${teams.away.score}</b><i>–</i><b class="${winner==='home'?'is-winner':''}">${teams.home.score}</b></div>${team('home')}</div><div class="ui-final-hits"><span>${teams.away.hits??'—'}</span><small>安打</small><span>${teams.home.hits??'—'}</span></div></section>`;
 }

 export function replayHighlightsHTML(clips=[]){
  if(!clips.length)return '';
  const lang=globalThis.NightI18n?.language||'ja',col=lang==='zh-TW'?1:lang==='ko'?2:0,word=(...s)=>s[col];
  const results={本塁打:['本塁打','全壘打','홈런'],安打:['安打','安打','안타'],バント安打:['バント安打','觸擊安打','번트 안타'],二塁打:['二塁打','二壘安打','2루타'],三塁打:['三塁打','三壘安打','3루타'],三振:['三振','三振','삼진'],併殺:['併殺','雙殺','병살'],フライアウト:['フライアウト','飛球出局','뜬공 아웃'],ゴロアウト:['ゴロアウト','滾地球出局','땅볼 아웃'],フォースアウト:['フォースアウト','封殺','포스 아웃'],バントアウト:['バントアウト','觸擊出局','번트 아웃'],四球:['四球','保送','볼넷'],犠牲フライ:['犠牲フライ','高飛犧牲打','희생 플라이'],犠打:['犠打','犧牲打','희생타'],失策:['失策','失誤','실책'],好プレー:['好プレー','精彩守備','호수비']};
  return `<section class="ui-result-section replay-gallery" aria-label="${word('ハイライト','精彩回放','하이라이트')}"><div class="replay-gallery-heading"><h3>${word('ハイライト','精彩回放','하이라이트')}</h3><button type="button" class="secondary-button" data-highlight="all">${word('続けて再生','連續播放','연속 재생')}</button></div><div class="replay-gallery-list">${clips.map(c=>`<button type="button" class="replay-gallery-row" data-highlight="${escape(c.id)}"><span class="replay-gallery-inning">${c.inning}${word('回','局','회')}${c.half==='top'?word('表','上','초'):word('裏','下','말')}</span><span><b>${escape(c.batter)}</b><small>${escape((results[c.result]||[c.result,c.result,c.result])[col])}${c.walkoff?' · '+word('サヨナラ','再見','끝내기'):c.lead?' · '+word('逆転','逆轉','역전'):c.tie?' · '+word('同点','追平','동점'):''}</small></span><span class="replay-gallery-score">${c.away}–${c.home}${c.runs>0?`<small>+${c.runs}</small>`:''}</span><span aria-hidden="true">▶</span></button>`).join('')}</div></section>`;
 }
 export function resultHighlightsHTML(report){
  const d=report.decision,heroes=report.heroes||[];
  const homers=['away','home'].flatMap(side=>(report.teams[side].batters||[]).filter(b=>b.hr>0).map(b=>({name:b.name,hr:b.hr,logo:report.teams[side].logo})));
  const decisions=`<div class="pitcher-decisions"><div><small>勝利投手</small><strong>${escape(d?.winner?.name||'—')}</strong></div><div><small>敗戦投手</small><strong>${escape(d?.loser?.name||'—')}</strong></div></div>`;
  const homerHTML=`<section class="ui-result-section"><h3>本塁打</h3>${homers.length?homers.map(h=>`<div class="ui-homer-row">${h.logo?`<img src="${escape(reportLogo(h.logo))}" alt="">`:''}<b>${escape(h.name)}</b><strong>${h.hr}本</strong></div>`).join(''):'<p class="modal-note">なし</p>'}</section>`;
  const heroHTML=heroes.length?`<section class="ui-result-section"><h3>活躍した選手</h3><div class="hero-players">${heroes.map(({player:p,bat:b,pitch:q},i)=>`<div><span class="hero-team"><img src="${escape(reportLogo(report.teams[p.side]?.logo))}" alt=""></span><div><strong>${escape(p.name)}</strong><small>${b?`${b.ab||0}打数 ${b.h||0}安打 ${b.rbi||0}打点`:q?`${ip(q.outs)}回 ${q.k||0}奪三振 ${q.runs||0}失点`:''}</small></div>${i===0?'<span class="ui-star">★</span>':''}</div>`).join('')}</div></section>`:'';
  const turn=globalThis.NightMatchQuality?.turningPoint({away:report.teams.away.line,home:report.teams.home.line});
  const turning=turn?`<div class="match-turning-point"><small>試合の流れ</small><strong>${turn.inning}回${turn.side==='away'?'表':'裏'} ${escape(report.teams[turn.side].name)}が${turn.runs}得点</strong><span>${turn.away} - ${turn.home}</span></div>`:'';
  return lineScoreHTML(report)+turning+decisions+homerHTML+heroHTML+heroInterviewHTML(report)+'<small class="record-basis">勝敗投手は短縮試合用のゲーム内記録。決勝のリードと走者の責任投手から算出。</small>';
 }
