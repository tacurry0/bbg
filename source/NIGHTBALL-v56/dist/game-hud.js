const lamps=[['B',3,'green'],['S',2,'gold'],['O',3,'red']];

function cubeHTML(g){
 return `<div class="score-cube" role="img"><svg viewBox="0 0 156 120" aria-hidden="true">
  <defs>
   <linearGradient id="cube-blue" x2="0" y2="1"><stop stop-color="#254771"/><stop offset=".48" stop-color="#173256"/><stop offset="1" stop-color="#0b1b36"/></linearGradient>
   <linearGradient id="cube-black" x2="0" y2="1"><stop stop-color="#202c34"/><stop offset="1" stop-color="#0a1118"/></linearGradient>
   <linearGradient id="cube-top" x2="0" y2="1"><stop stop-color="#29343d"/><stop offset=".56" stop-color="#141d24"/><stop offset="1" stop-color="#080e14"/></linearGradient>
   <linearGradient id="cube-rim-top" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".55" stop-color="#e4edf4"/><stop offset="1" stop-color="#9eafc0"/></linearGradient>
   <linearGradient id="cube-rim-left" x2="1" y2="1"><stop stop-color="#f4f8fc"/><stop offset=".55" stop-color="#c4d1df"/><stop offset="1" stop-color="#72869a"/></linearGradient>
   <linearGradient id="cube-rim-right" x2="1" y2="1"><stop stop-color="#c8d7e1"/><stop offset="1" stop-color="#5e7184"/></linearGradient>
   <linearGradient id="cube-spine" x2="1" y2="0"><stop stop-color="#7e91a5"/><stop offset=".28" stop-color="#f7fbff"/><stop offset=".56" stop-color="#e4edf5"/><stop offset="1" stop-color="#7e91a5"/></linearGradient>
   <linearGradient id="cube-bag-off" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#dfe9ef"/></linearGradient>
   <linearGradient id="cube-bag-on" x2="0" y2="1"><stop stop-color="#ff705c"/><stop offset="1" stop-color="#ef292f"/></linearGradient>
   <linearGradient id="cube-lamp-off" x2="0" y2="1"><stop stop-color="#253540"/><stop offset="1" stop-color="#15212b"/></linearGradient>
   <radialGradient id="cube-green" cx=".35" cy=".25" r=".85"><stop stop-color="#b9ff77"/><stop offset=".42" stop-color="#53ed29"/><stop offset="1" stop-color="#0ba32d"/></radialGradient>
   <radialGradient id="cube-gold" cx=".35" cy=".25" r=".85"><stop stop-color="#fff4a4"/><stop offset=".42" stop-color="#ffe335"/><stop offset="1" stop-color="#e7a800"/></radialGradient>
   <radialGradient id="cube-red" cx=".35" cy=".25" r=".85"><stop stop-color="#ffac91"/><stop offset=".42" stop-color="#ff4738"/><stop offset="1" stop-color="#cf1422"/></radialGradient>
  </defs>
  <!-- Three rigid faces share the same projected edges. No layout or hit area changes. -->
  <path d="M4 26 75 3 152 26 81 50Z" fill="url(#cube-rim-top)" stroke="#f1f6fa" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="cube-surface" d="M11 26 75 7 145 26 81 45Z" fill="url(#cube-top)" stroke="#60717d" stroke-width=".7"/>
  <path d="M11 26 75 7 145 26" fill="none" stroke="#070e14" stroke-width="1.3"/>
  <g transform="matrix(1 .31169 0 1 4 26)">
   <rect width="77" height="66" fill="url(#cube-rim-left)"/>
   <rect x="3" y="3" width="71" height="60" rx="1" fill="#071321" stroke="#708599" stroke-width=".7"/>
   ${['away','home'].map((side,i)=>{
    const club=g.teams[side],useMark=club.scoreMark&&!(club.custom&&club.logo),official=club.logo&&!useMark&&(club.custom||['npb','kbo'].includes(club.league));
    const badgeBackground=official?'#f7f8f7':club.color;
    return `<g class="cube-score-row" transform="translate(4 ${4+i*30})">
     <rect class="cube-score-panel" width="69" height="28" rx=".8" fill="url(#cube-blue)" stroke="#4b637e" stroke-width=".7"/>
     <path d="M1 27H68V1" fill="none" stroke="#061226" stroke-width=".8"/>
     <rect x="3.6" y="1.5" width="25" height="25" rx="1.2" fill="#061321" stroke="#5c7187" stroke-width=".6"/>
     <rect x="4.4" y="2.3" width="23.4" height="23.4" rx=".7" fill="${badgeBackground}"/>
     ${useMark?`<text x="16" y="19.4" fill="#fff" font-size="${club.scoreMark.length>1?12:18}" font-weight="900" text-anchor="middle">${club.scoreMark}</text>`:`<image href="${club.logo}" x="4.4" y="2.3" width="23.4" height="23.4" preserveAspectRatio="xMidYMid meet"/>`}
     <rect x=".1" y="2" width="2.8" height="24" rx=".7" fill="#26374a"/>
     <rect data-at-bat="${side}" x=".1" y="2" width="2.8" height="24" rx=".7" fill="#ff3941"/>
     <path d="M31 2V26" stroke="#08162a" stroke-width="1"/>
     <text data-score="${side}" x="50.5" y="22.2" text-anchor="middle" fill="white" font-size="24" font-weight="900"></text>
    </g>`;
   }).join('')}
   <path d="M0 66H77V63.5H0Z" fill="#6c8093"/>
   <path d="M0 1V65" stroke="#edf5fb" stroke-width="1.1"/>
  </g>
  <g transform="matrix(1 -.338028 0 1 81 50)">
   <rect width="71" height="66" fill="url(#cube-rim-right)"/>
   <rect class="cube-surface" x="3" y="3" width="65" height="60" rx="1" fill="url(#cube-black)" stroke="#40525e" stroke-width=".8"/>
   ${lamps.map(([l,max,color],row)=>`<g class="cube-count-row" transform="translate(4 ${4+row*20})">
    <rect class="cube-count-panel" width="63" height="18" rx="1" fill="url(#cube-black)" stroke="#44535d" stroke-width=".65"/>
    <rect x="1" y="1" width="15" height="16" rx=".65" fill="#121c24" stroke="#465660" stroke-width=".6"/>
    <text x="8.5" y="13.8" text-anchor="middle" fill="white" font-size="13.5" font-weight="900">${l}</text>
    ${Array.from({length:l==='O'?g.outsNeeded||3:max},(_,i)=>{
     const compact=l==='O'&&g.outsNeeded===4,cx=compact?22.1+i*11.4:25+i*14.8,rx=compact?4.3:5.6;
     return `<g class="cube-lamp-well"><ellipse cx="${cx}" cy="9" rx="${rx+1}" ry="7.5" fill="#080e13" stroke="#56646e" stroke-width=".65"/><ellipse class="cube-lamp" data-count="${l}" data-count-index="${i}" data-color="${color}" cx="${cx}" cy="8.8" rx="${rx}" ry="6.3"/></g>`;
    }).join('')}
   </g>`).join('')}
   <path d="M0 66H71V63.7H0Z" fill="#53687a"/>
   <path d="M70.6 1V65" stroke="#a3b5c4" stroke-width=".8"/>
  </g>
  <!-- Wide, shared central bevel and top cap, rather than a thin outline. -->
  <path class="cube-center-spine" d="M78.4 49.2 81 50 83.6 49.1 83.6 115.1 81 116 78.4 115.2Z" fill="url(#cube-spine)"/>
  <path d="M4 26 81 50 152 26" fill="none" stroke="#f6f9fc" stroke-width="1.6" stroke-linejoin="round"/>
  <g>${[
   [1,132,24,141,20.5,152,24,142,28.4],
   [2,63,4.3,75,.8,88,4.3,76,8.5],
   [3,4,24,15,20.5,28,24.3,16,28.5]
  ].map(([n,lx,ly,bx,by,rx,ry,fx,fy])=>`<g class="cube-base">
   <path class="cube-bag-shadow" d="M${lx} ${ly+3.5} ${fx} ${fy+4.2} ${rx} ${ry+3.5} ${fx} ${fy+1.8}Z" fill="#03080c" opacity=".75"/>
   <path class="cube-bag-side cube-bag-side-left" d="M${lx} ${ly} ${fx} ${fy} ${fx} ${fy+3.2} ${lx} ${ly+3.2}Z"/>
   <path class="cube-bag-side cube-bag-side-right" d="M${fx} ${fy} ${rx} ${ry} ${rx} ${ry+3.2} ${fx} ${fy+3.2}Z"/>
   <path class="cube-bag" data-bag="${n}" d="M${lx} ${ly} ${bx} ${by} ${rx} ${ry} ${fx} ${fy}Z"/>
  </g>`).join('')}</g>
  <text x="80" y="34" text-anchor="middle" fill="white" font-size="22" font-weight="900"><tspan data-inning></tspan><tspan data-half dx="3" font-size="11"></tspan></text>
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
   const digits=String(value).length;
   node.classList.toggle('cube-score-wide',digits===3);
   node.classList.toggle('cube-score-extra-wide',digits>=4);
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
