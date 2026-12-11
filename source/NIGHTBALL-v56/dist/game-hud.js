const lamps=[['B',3,'green'],['S',2,'gold'],['O',3,'red']];

function cubeHTML(g){
 return `<div class="score-cube" role="img"><svg viewBox="0 0 156 120" aria-hidden="true">
  <defs>
   <linearGradient id="cube-blue" x2="1" y2="1"><stop stop-color="#223d64"/><stop offset=".42" stop-color="#0e2546"/><stop offset="1" stop-color="#081a35"/></linearGradient>
   <linearGradient id="cube-black" x2="0" y2="1"><stop stop-color="#182129"/><stop offset="1" stop-color="#080e15"/></linearGradient>
   <linearGradient id="cube-top" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#202930"/><stop offset=".55" stop-color="#131b22"/><stop offset="1" stop-color="#0b1118"/></linearGradient>
   <linearGradient id="cube-rim-top" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#bfcfdd"/></linearGradient>
   <linearGradient id="cube-rim-left" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8fbff"/><stop offset=".58" stop-color="#dce7f0"/><stop offset="1" stop-color="#abbac9"/></linearGradient>
   <linearGradient id="cube-rim-right" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#edf3f8"/><stop offset="1" stop-color="#91a3b3"/></linearGradient>
   <linearGradient id="cube-bag-off" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#e2ebf1"/></linearGradient>
   <linearGradient id="cube-bag-on" x2="0" y2="1"><stop stop-color="#ff6358"/><stop offset="1" stop-color="#e72d32"/></linearGradient>
   <radialGradient id="cube-lamp-off" cx=".36" cy=".28" r=".88"><stop stop-color="#465865"/><stop offset=".75" stop-color="#30414d"/><stop offset="1" stop-color="#202b34"/></radialGradient>
   <radialGradient id="cube-green" cx=".34" cy=".22" r=".78"><stop stop-color="#e2ffb2"/><stop offset=".34" stop-color="#8bff2c"/><stop offset="1" stop-color="#00a521"/></radialGradient>
   <linearGradient id="cube-gold" x2="1" y2="1"><stop stop-color="#fff5a0"/><stop offset=".4" stop-color="#ffe12b"/><stop offset="1" stop-color="#f2ae00"/></linearGradient>
   <radialGradient id="cube-red" cx=".32" cy=".23" r=".75"><stop stop-color="#ffb5a1"/><stop offset=".34" stop-color="#ff3a2b"/><stop offset="1" stop-color="#bb0c17"/></radialGradient>
  </defs>
  <path d="M3 25 74 3 153 25 88 46Z" fill="url(#cube-rim-top)" stroke="#e8f1f8" stroke-width="1.2" stroke-linejoin="round"/>
  <path class="cube-surface" d="M7 25 74 5.1 149 25 88 43.7Z" fill="url(#cube-top)" stroke="#51616c" stroke-width=".45"/>
  <path d="M3 25 88 46 88 117 3 96Z" fill="url(#cube-rim-left)" stroke="#dce8f2" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="cube-surface" d="M5.2 28 85.8 48 85.8 114 5.2 94.3Z" fill="url(#cube-blue)" stroke="#53677d" stroke-width=".45"/>
  <path d="M5.2 59.6 85.8 79.6" stroke="#061527" stroke-width="1.1"/>
  <path d="M5.2 59 85.8 79" stroke="#89a2ba" stroke-width=".65"/>
  ${['away','home'].map((side,i)=>{
   const club=g.teams[side],useMark=club.scoreMark&&!(club.custom&&club.logo),official=club.logo&&!useMark&&(club.custom||['npb','kbo'].includes(club.league));
   const badgeBackground=official?'#f7f8f7':club.color;
   return `<g transform="translate(5 ${28+i*35}) skewY(14)"><rect x="3.4" width="27" height="32" rx="1" fill="${badgeBackground}"/>
    ${useMark?`<text x="17" y="21" fill="#fff" font-size="${club.scoreMark.length>1?13:19}" font-weight="900" text-anchor="middle">${club.scoreMark}</text>`:`<image href="${club.logo}" x="5" y="3" width="23" height="26" preserveAspectRatio="xMidYMid meet"/>`}
    <rect data-at-bat="${side}" x="-1.2" y="1" width="3.2" height="30" rx="1" fill="#ff343b" stroke="#85151c" stroke-width=".35"/><text data-score="${side}" x="57" y="26" text-anchor="middle" fill="white" font-size="24" font-weight="900"></text>
   </g>`;
  }).join('')}
  <path d="M88 46 153 25 153 96 88 117Z" fill="url(#cube-rim-right)" stroke="#d0deea" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="cube-surface" d="M90.2 48 150.8 28 150.8 94.4 90.2 114Z" fill="url(#cube-black)" stroke="#4c5b67" stroke-width=".45"/>
  <path d="M3 25 88 46 153 25M88 46 88 117" fill="none" stroke="#f6faff" stroke-width=".85" stroke-linejoin="round"/>
  <g>${[
   [1,136,25,145,22,153,25,145,28],
   [2,64,5,74,2,86,5,76,9],
   [3,10,25,21,22,33,25,22,29]
  ].map(([n,lx,ly,bx,by,rx,ry,fx,fy])=>`<g class="cube-base">
   <path class="cube-bag-side cube-bag-side-left" d="M${lx} ${ly} ${fx} ${fy} ${fx} ${fy+1.8} ${lx} ${ly+1.8}Z"/>
   <path class="cube-bag-side cube-bag-side-right" d="M${fx} ${fy} ${rx} ${ry} ${rx} ${ry+1.8} ${fx} ${fy+1.8}Z"/>
   <path class="cube-bag" data-bag="${n}" d="M${lx} ${ly} ${bx} ${by} ${rx} ${ry} ${fx} ${fy}Z"/>
  </g>`).join('')}</g>
  <text x="82" y="32" text-anchor="middle" fill="white" font-size="20" font-weight="900"><tspan data-inning></tspan><tspan data-half dx="3" font-size="10"></tspan></text>
  <g transform="translate(95 52) skewY(-18)">${lamps.map(([l,max,color],row)=>`<g transform="translate(0 ${row*20})"><text y="11" fill="white" font-size="13" font-weight="900">${l}</text>${Array.from({length:l==='O'?g.outsNeeded||3:max},(_,i)=>
   `<ellipse class="cube-lamp" data-count="${l}" data-count-index="${i}" data-color="${color}" cx="${l==='O'&&g.outsNeeded===4?17+i*10:20+i*12}" cy="6" rx="${l==='O'&&g.outsNeeded===4?4:5}" ry="6.4"/>`
  ).join('')}</g>`).join('')}</g>
 </svg></div>`;
}
const cubeKeys=new WeakMap();
export function updateScoreCube(board,g){
 const key=[g.outsNeeded||3,!!g.variety?.effects.reverse,...[g.teams.away,g.teams.home].flatMap(({id,logo,scoreMark,color})=>[id,logo,scoreMark,color])];
 const previous=cubeKeys.get(board);
 const rebuilt=!previous||key.some((v,i)=>v!==previous[i])||!board.firstElementChild?.classList.contains('score-cube');
 if(rebuilt){
  board.innerHTML=cubeHTML(g);cubeKeys.set(board,key);board.dataset.cube='ready';
 }
 const cube=board.firstElementChild,{home,away}=g.displayScore(),changes=[];
 const flash=(node,name)=>{node.classList.remove(name);changes.push([node,name]);};
 const half=g.half==='top'?'表':'裏',bases=g.bases.map((v,i)=>v?`${i+1}塁`:null).filter(Boolean).join('・')||'走者なし';
 cube.dataset.attack=g.half==='top'?'away':'home';
 const label=`${g.inning}回${half} 攻撃：${g.teams[g.half==='top'?'away':'home'].name} ${g.teams.away.name} ${away}対${home} ${g.teams.home.name}、${bases}、${g.balls}ボール ${g.strikes}ストライク ${g.outs}アウト`;
 if(cube.getAttribute('aria-label')===label)return;
 cube.setAttribute('aria-label',label);
 for(const [selector,value] of [['inning',g.inning],['half',half],['score="away"',away],['score="home"',home]]){
  const node=cube.querySelector(`[data-${selector}]`);
  if(node.textContent===String(value))continue;
  if(selector.startsWith('score=')){
   const old=node.textContent;
   node.classList.remove('score-changed');
   if(!rebuilt&&old!==''&&Number(old)<Number(value))flash(node,'score-changed');
  }
  node.textContent=value;
 }

 // Light only newly occupied bases or newly lit count lamps. A rebuild or
 // unchanged render (including online snapshots) never replays an effect.
 function setLight(node,lit,animation){
  if(node.classList.contains('lit')===lit)return;
  node.classList.toggle('lit',lit);
  node.classList.remove(animation);
  if(lit&&!rebuilt)flash(node,animation);
 }
 for(const path of cube.querySelectorAll('[data-bag]'))setLight(path,!!g.bases[g.variety?.effects.reverse?3-Number(path.dataset.bag):Number(path.dataset.bag)-1],'cube-bag-flash');
 const counts={B:g.balls,S:g.strikes,O:g.outs};
 for(const lamp of cube.querySelectorAll('[data-count]'))setLight(lamp,Number(lamp.dataset.countIndex)<counts[lamp.dataset.count],'cube-lamp-flash');
 // Restart all changed CSS animations together, at most one layout per update.
 if(changes.length){cube.getBoundingClientRect();for(const [node,name] of changes)node.classList.add(name);}
}

const posLabels={P:'投',C:'捕','1B':'一','2B':'二','3B':'三',SS:'遊',LF:'左',CF:'中',RF:'右',DH:'指',OF:'外',IF:'内'};
const colors={P:'pitch',C:'catch',LF:'outfield',CF:'outfield',RF:'outfield',OF:'outfield',DH:'dh'};
function face(condition,ident){
 return `<svg class="hud-face" viewBox="0 0 24 24" role="img" aria-label="調子 ${condition.label}" style="--face:${condition.color}">
  <defs><radialGradient id="hud-face-${ident}" cx=".35" cy=".24" r=".74"><stop stop-color="#fff6ff"/><stop offset=".39" stop-color="${condition.color}"/><stop offset="1" stop-color="${condition.color}" stop-opacity=".72"/></radialGradient></defs>
  <circle cx="12" cy="12" r="10.9" fill="url(#hud-face-${ident})" stroke="#07101c" stroke-width=".6"/>
  <circle cx="8.4" cy="9.6" r="1.4" fill="#101124"/><circle cx="15.6" cy="9.6" r="1.4" fill="#101124"/>
  <path d="${condition.mouth}" fill="${condition.label==='絶好調'?'#101124':'none'}" stroke="#101124" stroke-width="1.55" stroke-linecap="round"/>
 </svg>`;
}
function card(el,p,pos,order,condition,ratings,club){
 const style=colors[pos]||'infield';
 const grades=ratings.map(([label,value])=>[label,NightPlayers.grade(value)]);
 if(club?.onlineDraft)club=globalThis.NightOnlineDraft.appearance(club,p);
 const shownName=club?.custom&&club.uniformBaseId==='npb-g'?p.name+' #'+p.no:p.name;
 const key=JSON.stringify([p.id,shownName,pos,order,condition.label,grades,club?.id]);
 if(el.dataset.key===key)return;
 el.dataset.key=key;
 el.dataset.positionStyle=style;if(club?.name)el.title=club.name+' · '+shownName;
 el.setAttribute('aria-label',`${shownName}、調子 ${condition.label}、${grades.map(([l,g])=>l+' '+g).join('、')}。選手の能力を見る`);
 el.innerHTML=`<span class="hud-player-main"><b class="hud-order">${order}</b><strong class="hud-name"><span class="hud-name-text"></span></strong>${face(condition,el.id)}<b class="hud-position">${posLabels[pos]||'野'}</b></span>
  <span class="hud-player-ratings">${grades.map(([l,k])=>`<span><small class="hud-rating-label">${l}</small><b data-hud-grade="${k}">${k}</b></span>`).join('')}</span>`;
 const name=el.querySelector('.hud-name-text');
 const units=Array.from(shownName).reduce((width,char)=>width+(/[\u0000-\u007f]/u.test(char) ? .85 : 1),.2);
 name.style.setProperty('--hud-name-units',units);
 name.textContent=shownName;
}
export function updatePlayerHUD(batterCard,pitcherCard,g){
 const b=g.batter,p=g.pitcher;
 const match=g.matchup(),fatigue=g.pitchFatigue();
 const battingOrder=g.mode==='career-bat'&&!g.career.continuous?g.lineups[g.side].findIndex(x=>x.id===b.id)+1:(g.battingIndex[g.side]%9)+1;
 const position=g.lineups[g.side].find(x=>x.id===b.id)?.fieldPos||b.pos;
 card(batterCard,b,position,battingOrder||1,NightGame.conditionInfo(g.conditionFor(b)),[['ミート',match.contact],['パワー',match.power],['走力',g.runnerRating(b)]],g.teams?.[g.side]);
 card(pitcherCard,p,'P','P',NightGame.conditionInfo(g.conditionFor(p)),[
  ['コントロール',p.control+g.conditionFor(p)*3],['スタミナ',p.stamina*(1-fatigue)]
 ],g.teams?.[g.side==='home'?'away':'home']);
}
