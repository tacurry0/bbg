// NIGHTBALL / FIELD EDITION. Uses the current HUD's slots and clock only.
// No timer, audio, simulation changes or additional request per pitch.
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color=v=>/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(v||'')?v:'#7f93ac';
const words=lang=>(ja,tw,kr)=>/^zh/i.test(lang)?tw:/^ko/i.test(lang)?kr:ja;
const active=g=>!!(g?.regularPlay&&g.qualityMatch!==false&&!g.onlineGame&&!g.mirror&&!g.spectate&&!g.challenge);
const skin={
 day:  {accent:'#8af5da',ink:'#071c2f',label:'DAY GAME'},
 night:{accent:'#ffde80',ink:'#111a34',label:'NIGHT GAME'},
 dome: {accent:'#94e2ff',ink:'#11243a',label:'DOME'}
};
function light(g,mode=globalThis.nightSettings?.gameLighting){
 const park=g?.park||{};
 if(park.theme==='dome'||park.roofHeight||park.id==='tokyo-dome')return 'dome';
 if(mode==='day'||mode==='night')return mode;
 return park.daylight||park.school||globalThis.NightStadium?.momonga?.(park)||['sky','brick','toyama','taoyuan'].includes(park.theme||park.id)?'day':'night';
}
export function digestPalette(g){return {...skin[light(g)]};}
const set=(el,k,v)=>{if(el.dataset[k]!==v)el.dataset[k]=v;};
const themeCache=new WeakMap();
export function applyDesk(stage,g,mode){
 if(!active(g)){if(stage.dataset.air){delete stage.dataset.air;delete stage.dataset.airRisp;themeCache.delete(stage);}return;}
 const kind=light(g,mode),away=color(g.teams.away.color),home=color(g.teams.home.color);
 const side=g.side==='away'?'away':'home',key=kind+away+home+side;
 if(themeCache.get(stage)!==key){
  themeCache.set(stage,key);set(stage,'air',kind);set(stage,'airSide',side);
  for(const [k,v] of Object.entries({accent:skin[kind].accent,ink:skin[kind].ink,away,home,bat:side==='home'?home:away,arm:side==='home'?away:home}))
   stage.style.setProperty('--air-'+k,v);
 }
 const risp=!!(g.bases?.[1]||g.bases?.[2])&&!g.field&&!g.batFinished;
 if(risp!==stage.hasAttribute('data-air-risp'))stage.toggleAttribute('data-air-risp',risp);
}
export const matchPresentationActive=active;
export function intro(root,g,kind,lang){
 root.toggleAttribute('data-bbg-presentation',active(g));
 if(!active(g))return;
 const t=words(lang);
 if(kind==='versus'){
  const sides=root.querySelectorAll('.mi-club small');
  if(sides.length===2){sides[0].textContent='AWAY  /  '+t('先攻','先攻','선공');sides[1].textContent='HOME  /  '+t('後攻','後攻','후공');}
  const park=g.park?.name||g.park?.label;
  if(park){const tag=document.createElement('span');tag.className='air-place';tag.textContent=park;root.querySelector('.mi-versus')?.append(tag);}
 }
}
const cuts={
 'batter-intro':['打席','打席','타석'], relief:['投手交代','投手更換','투수 교체'],
 'pinch-hit':['代打','代打','대타'],strikeout:['奪三振','三振','탈삼진'],
 catch:['好守','精彩守備','호수비'],doubleplay:['併殺','雙殺','병살'],
 'inning-end':['攻守交代','攻守交換','공수 교대'],pressure:['得点圏','得點圈','득점권'],
 'big-hit':['長打','長打','장타'],walkoff:['サヨナラ','再見','끝내기'],'walkoff-party':['サヨナラ','再見','끝내기'],
 homer:['本塁打','全壘打','홈런']
};
function frameTag(t,inning,half){return String(inning)+(half==='bottom'?t('回裏','局下','회말'):t('回表','局上','회초'));}
export function live(root,g,c,lang){
 root.toggleAttribute('data-bbg-presentation',active(g));
 if(!active(g)||!cuts[c.kind])return;
 const t=words(lang),side=c.side==='home'?'home':'away',team=g.teams[side],name=root.querySelector('.lc-name');
 let label=t(...cuts[c.kind]),extra='';
 if(c.kind==='homer'){
  if(!g.field?.resolved||g.field.outcome!=='hr'||g.hit?.kind!=='hr'||g.field.foul||g.baseCall?.pending)return;
  const delta=g[side+'Score']-g[side==='home'?'awayScore':'homeScore'],prev=delta-c.runs;
  const lead=c.walkoff&&g.walkoffWin?t(...cuts.walkoff):prev<0&&delta>0?t('逆転','逆轉','역전'):prev<0&&delta===0?t('同点','追平','동점'):prev===0&&delta>0?g.awayScore+g.homeScore===c.runs?t('先制','先馳得點','선제'):t('勝ち越し','超前','결승 리드'):'';
  label=[lead,c.runs===4?t('満塁本塁打','滿貫全壘打','만루 홈런'):label].filter(Boolean).join(' ');
  extra=g.awayScore+' : '+g.homeScore;
 }else if(c.kind==='batter-intro'){
  if(g.bases?.[1]||g.bases?.[2])extra=t(...cuts.pressure);
 }else if(c.kind==='big-hit'&&(c.base===2||c.base===3)){
  label=c.base===2?t('二塁打','二壘安打','2루타'):t('三塁打','三壘安打','3루타');
 }else if(c.kind==='pressure'&&!(g.bases?.[1]||g.bases?.[2]))label=t('勝負どころ','關鍵時刻','승부처');
 if(c.kind==='doubleplay'||c.kind==='inning-end')name.textContent=team.name;
 name.title=name.textContent;
 const tag=root.querySelector('.lc-tag');
 tag.textContent=[frameTag(t,g.inning,g.half),label,extra].filter(Boolean).join('  ·  ');
 const detail=root.querySelector('.lc-detail');
 if(['doubleplay','inning-end','pressure'].includes(c.kind))detail.textContent=g.awayScore+' : '+g.homeScore;
 // Only the current cut supplies a player/role; never retain previous cut metadata.
 const positions={P:['投手','投手','투수'],C:['捕手','捕手','포수'],'1B':['一塁手','一壘手','1루수'],'2B':['二塁手','二壘手','2루수'],'3B':['三塁手','三壘手','3루수'],SS:['遊撃手','游擊手','유격수'],LF:['左翼手','左外野手','좌익수'],CF:['中堅手','中外野手','중견수'],RF:['右翼手','右外野手','우익수'],DH:['指名打者','指定打擊','지명타자']};
 if(c.kind==='relief')detail.textContent=t(...positions.P);
 if(c.kind==='pinch-hit')detail.textContent='';
 if(c.kind==='batter-intro'){
  const pos=g.batter?.fieldPos||g.batter?.pos||g.batter?.position;
  if(Object.hasOwn(positions,pos))detail.textContent=t(...positions[pos]);
 }
 if(c.kind==='homer'){
  // The result score lives in the HUD, not a second duplicate strip.
  tag.textContent=[frameTag(t,g.inning,g.half),label].filter(Boolean).join('  ·  ');
 }
 root.style.setProperty('--air-club',color(team.color));
}
// Shared with the optional digest canvas. Ignore values that aren't in a clip.
export function metrics(hit,pitch,lang='ja',close=false){
 if(close)return [];
 const t=words(lang),items=[];
 const add=(label,x,suffix,lo,hi)=>{if(Number.isFinite(x)&&x>=lo&&x<=hi)items.push({label,value:Math.round(x)+suffix});};
 if(Number.isFinite(hit?.exitKmh)&&hit.exitKmh>0){
  add(t('打球初速','擊球初速','타구 속도'),hit.exitKmh,' km/h',1,500);
  add(t('打球角度','仰角','발사각'),hit.launchAngle,'°',-90,90);
  if(!['live','foul','groundout','doubleplay'].includes(hit.kind))add(t('飛距離','飛行距離','비거리'),hit.distance,' m',1,500);
 }
 add(t('球速','球速','구속'),pitch?.speed,' km/h',1,500);
 if(pitch?.name&&items.length<3)items.push({label:t('球種','球種','구종'),value:String(globalThis.NightI18n?.text?.(pitch.name)||pitch.name).slice(0,20)});
 return items.slice(0,3);
}
export function replay(node,g,clip,lang){
 if(!active(g)||!clip||clip.challenge||clip.closeMoment||g.baseCall?.pending)return;
 const stats=metrics(clip.hit,clip.pitch||clip.leadIn?.pitch,lang);
 if(!stats.length)return;
 const row=document.createElement('span');row.className='air-metrics';row.setAttribute('data-no-localize','');
 for(const {label,value} of stats){
  const item=document.createElement('span'),key=document.createElement('small'),v=document.createElement('b');
  key.textContent=label;v.textContent=value;item.append(key,v);row.append(item);
 }
 node.append(row);
}
export function moment(clips,report){
 // The score itself is authoritative. Ignore stale/invalidated or unconfirmed clips.
 const a=report.teams.away.score,h=report.teams.home.score;
 const kept=new Map();
 for(const c of clips||[]){
  if(!c.id)continue;kept.delete(c.id);
  if(!c.challenge&&!c.invalid&&!c.pending&&c.inning>=1&&c.inning<=report.innings&&
    c.home>=0&&c.home<=h&&c.away>=0&&c.away<=a&&c.result&&c.batter)kept.set(c.id,c);
 }
 const rank=c=>c.walkoff?100:c.deciding?92:c.lead?88:c.tie?80:c.runs>0?65:0;
 return [...kept.values()].sort((a,b)=>rank(b)-rank(a)||(b.importance||0)-(a.importance||0)||b.inning-a.inning)[0];
}
function interview(hero,t){
 const b=hero?.bat,p=hero?.pitch;
 if(b&&b.h>0){
  if(b.hr>0)return t('本塁打が'+b.hr+'本。打席で長打力を発揮した。',b.hr+' 支全壘打，展現長打火力。','홈런 '+b.hr+'개로 장타력을 보여 줬다.');
  if(b.rbi>0)return t('安打は'+b.h+'本。計'+b.rbi+'打点を挙げた。',b.h+' 支安打，貢獻 '+b.rbi+' 分打點。',b.h+'안타로 활약해 총 '+b.rbi+'타점을 올렸다.');
  return t(b.h+'安打で打線をつないだ。',b.h+' 支安打串聯攻勢。',b.h+'안타로 공격을 이어 갔다.');
 }
 if(p&&p.outs>0&&Number.isFinite(p.runs))return t(p.outs+'個のアウトを取り、'+(p.runs===0?'無失点で抑えた。':p.runs+'失点。'),p.outs+' 個出局數，失 '+p.runs+' 分。','아웃 '+p.outs+'개, '+p.runs+'실점.');
 return '';
}
export function recap(g,report,clips,lang,tab){
 if(!active(g)||!report.ended||tab!=='summary')return '';
 const t=words(lang),home=report.teams.home.score,away=report.teams.away.score,draw=home===away;
 const best=report.heroes?.[0],key=moment(clips,report),quote=!draw&&interview(best,t);
 const format=g.inning>g.totalInnings?t('延長','延長','연장'):g.totalInnings<9?t('短縮試合','短局比賽','단축 경기'):t('試合終了','比賽結束','경기 종료');
 const result=key&&globalThis.NightI18n?.text?.(key.result)||key?.result;
 const play=key?[frameTag(t,key.inning,key.half),key.batter,result,key.away+' : '+key.home].join('  ·  '):
   draw&&home===0?t('両チーム無得点','雙方未得分','양 팀 무득점'):t('該当する記録なし','沒有相關紀錄','해당 기록 없음');
 const text=quote&&best?.player?.name?'<details><summary>'+t('ヒーローインタビュー','賽後訪問','수훈 선수 인터뷰')+' <small>'+t('ゲーム内成績から再構成','依遊戲成績編寫','게임 기록으로 재구성')+'</small></summary><p>'+t('今日の見どころは？','今日的亮點？','오늘의 활약은?')+' '+safe(quote)+'</p></details>':'';
 return '<section class="air-recap" data-no-localize><header><span>FIELD EDITION</span>'+format+'  ·  '+safe(report.innings)+t('回','局','회')+'</header><div><b>'+t('勝負どころ','關鍵時刻','승부처')+'</b><strong>'+safe(play)+'</strong></div><div><b>'+ (draw?t('注目選手','焦點球員','주목 선수'):'MVP')+'</b><strong>'+safe(best?.player?.name||t('該当なし','未選出','해당 없음'))+'</strong></div>'+text+'</section>';
}
export function summary(g,report){return active(g)?{...report,interview:null}:report;}
globalThis.NightBroadcastDesk=Object.freeze({metrics,digestPalette});
