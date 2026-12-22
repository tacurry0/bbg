const lamps=[['B',3,'green'],['S',2,'gold'],['O',3,'red']];

// Custom teams can supply their own logo or mark. Keep it in its SVG slot.
const cubeText=value=>String(value??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function cubeHTML(g){
 return `<div class="score-cube" role="img"><svg viewBox="0 0 156 120" aria-hidden="true">
  <defs>
   <linearGradient id="cube-blue" x2="0" y2="1"><stop stop-color="#197ed5"/><stop offset=".48" stop-color="#074795"/><stop offset="1" stop-color="#062553"/></linearGradient>
   <linearGradient id="cube-black" x2="0" y2="1"><stop stop-color="#182c42"/><stop offset="1" stop-color="#050d1b"/></linearGradient>
   <linearGradient id="cube-top" x2="0" y2="1"><stop stop-color="#172d49"/><stop offset=".56" stop-color="#08172c"/><stop offset="1" stop-color="#030a16"/></linearGradient>
   <linearGradient id="cube-rim-top" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".55" stop-color="#e4edf4"/><stop offset="1" stop-color="#9eafc0"/></linearGradient>
   <linearGradient id="cube-rim-left" x2="1" y2="1"><stop stop-color="#f4f8fc"/><stop offset=".55" stop-color="#c4d1df"/><stop offset="1" stop-color="#72869a"/></linearGradient>
   <linearGradient id="cube-rim-right" x2="1" y2="1"><stop stop-color="#c8d7e1"/><stop offset="1" stop-color="#5e7184"/></linearGradient>
   <linearGradient id="cube-spine" x2="1" y2="0"><stop stop-color="#7e91a5"/><stop offset=".28" stop-color="#f7fbff"/><stop offset=".56" stop-color="#e4edf5"/><stop offset="1" stop-color="#7e91a5"/></linearGradient>
   <linearGradient id="cube-bag-off" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#dfe9ef"/></linearGradient>
   <linearGradient id="cube-bag-on" x2="0" y2="1"><stop stop-color="#ff584b"/><stop offset="1" stop-color="#ee1828"/></linearGradient>
   <linearGradient id="cube-lamp-off" x2="0" y2="1"><stop stop-color="#35495d"/><stop offset="1" stop-color="#101d2d"/></linearGradient>
   <radialGradient id="cube-green" cx=".35" cy=".25" r=".85"><stop stop-color="#b9ff77"/><stop offset=".42" stop-color="#53ed29"/><stop offset="1" stop-color="#0ba32d"/></radialGradient>
   <radialGradient id="cube-gold" cx=".35" cy=".25" r=".85"><stop stop-color="#fff4a4"/><stop offset=".42" stop-color="#ffe335"/><stop offset="1" stop-color="#e7a800"/></radialGradient>
   <radialGradient id="cube-red" cx=".35" cy=".25" r=".85"><stop stop-color="#ffac91"/><stop offset=".42" stop-color="#ff4738"/><stop offset="1" stop-color="#cf1422"/></radialGradient>
  </defs>
  <!-- Three rigid faces share the same projected edges. No layout or hit area changes. -->
  <path d="M4 26 78 3 152 26 78 49Z" fill="url(#cube-rim-top)" stroke="#f1f6fa" stroke-width="1.1" stroke-linejoin="round"/>
  <path class="cube-surface" d="M11.4 26 78 5.3 144.6 26 78 46.7Z" fill="url(#cube-top)" stroke="#60717d" stroke-width=".7"/>
  <path d="M11.4 26 78 5.3 144.6 26" fill="none" stroke="#0a1218" stroke-width=".8"/>
  <g transform="matrix(1 .3108108108 0 1 4 26)">
   <rect width="74" height="67" fill="url(#cube-rim-left)"/>
   <rect x="2.8" y="2.8" width="68.4" height="61.4" rx=".7" fill="#071321" stroke="#5f7387" stroke-width=".6"/>
   ${['away','home'].map((side,i)=>{
    const club=g.teams[side],useMark=club.scoreMark&&!(club.custom&&club.logo),official=club.logo&&!useMark&&(club.custom||['npb','kbo'].includes(club.league));
    const badgeBackground=official?'#f7f8f7':club.color;
    return `<g class="cube-score-row" transform="translate(3.7 ${3.7+i*30.6})">
     <rect class="cube-score-panel" width="66.6" height="29" rx="1.3" fill="url(#cube-blue)" stroke="#6aa2d9" stroke-width=".55"/>
     <path d="M1 1H65" fill="none" stroke="#a7edff" stroke-width=".7" opacity=".72"/>
     <path d="M1 28H65.6V1" fill="none" stroke="#071326" stroke-width=".6"/>
     <rect x="3.4" y="1.25" width="26.5" height="26.5" rx=".75" fill="#0b1727" stroke="#526b83" stroke-width=".45"/>
     <rect x="4" y="1.85" width="25.3" height="25.3" rx=".45" fill="${cubeText(badgeBackground)}"/>
     ${useMark?`<text x="16.65" y="20.0" fill="#fff" font-size="${club.scoreMark.length>1?12:18}" font-weight="900" text-anchor="middle">${cubeText(club.scoreMark)}</text>`:`<image href="${cubeText(club.logo)}" x="4.4" y="2.25" width="24.5" height="24.5" preserveAspectRatio="xMidYMid meet"/>`}
     <rect x="-.25" y=".85" width="4" height="27.3" rx=".7" fill="#031226"/>
     <rect data-at-bat="${side}" x=".2" y="1.45" width="2.8" height="26.1" rx=".55" fill="#ff343b"/>
     <path d="M31.1 2V27" stroke="#08162a" stroke-width=".65"/>
     <text data-score="${side}" x="48.6" y="14.5" dominant-baseline="central" text-anchor="middle" fill="white" font-size="24" font-weight="900"></text>
    </g>`;
   }).join('')}
   <path d="M0 67H74V64.5H0Z" fill="#6c8093"/>
   <path d="M0 1V66" stroke="#edf5fb" stroke-width="1.1"/>
  </g>
  <g transform="matrix(1 -.3108108108 0 1 78 49)">
   <rect width="74" height="67" fill="url(#cube-rim-right)"/>
   <rect class="cube-surface" x="2.8" y="2.8" width="68.4" height="61.4" rx=".7" fill="url(#cube-black)" stroke="#40525e" stroke-width=".6"/>
   ${lamps.map(([l,max,color],row)=>`<g class="cube-count-row" transform="translate(3.7 ${3.7+row*20.3})">
    <rect class="cube-count-panel" width="66.6" height="19" rx=".7" fill="url(#cube-black)" stroke="#3f505b" stroke-width=".5"/>
    <rect x="1" y="1" width="15" height="17" rx=".5" fill="#121c24" stroke="#3e4e59" stroke-width=".45"/>
    <text x="8.5" y="14.25" text-anchor="middle" fill="white" font-size="13.5" font-weight="900">${l}</text>
    ${Array.from({length:l==='O'?g.outsNeeded||3:max},(_,i)=>{
     const compact=l==='O'&&g.outsNeeded===4,cx=compact?22.5+i*12.2:25+i*16,rx=compact?4.2:5.7;
     return `<g class="cube-lamp-well"><ellipse cx="${cx}" cy="9.5" rx="${rx+.85}" ry="7.35" fill="#0a1219" stroke="#607789" stroke-width=".55"/><ellipse class="cube-lamp" data-count="${l}" data-count-index="${i}" data-color="${color}" cx="${cx}" cy="9.3" rx="${rx}" ry="6.35"/></g>`;
    }).join('')}
   </g>`).join('')}
   <path d="M0 67H74V64.5H0Z" fill="#53687a"/>
   <path d="M73.5 1V66" stroke="#a3b5c4" stroke-width=".8"/>
  </g>
  <!-- Wide, shared central bevel and top cap, rather than a thin outline. -->
  <path class="cube-center-spine" d="M76 48.3784 78 49 80 48.3784 80 115.3784 78 116 76 115.3784Z" fill="url(#cube-spine)"/>
  <path d="M4 26 78 49 152 26" fill="none" stroke="#f6f9fc" stroke-width="1.2" stroke-linejoin="round"/>
  <g>${[[1,140,23.8],[2,78,4.6],[3,16,23.8]].map(([n,x,y])=>`<g class="cube-base" transform="translate(${x} ${y})">
   <path class="cube-bag-shadow" d="M-10.6 2.8 0 6.8 10.6 2.8 0 5.6Z" fill="#05090d" opacity=".65"/>
   <path class="cube-bag-side cube-bag-side-left" d="M-10.6 0 0 3.4 0 6.2 -10.6 2.8Z"/>
   <path class="cube-bag-side cube-bag-side-right" d="M0 3.4 10.6 0 10.6 2.8 0 6.2Z"/>
   <path class="cube-bag" data-bag="${n}" d="M-10.6 0 0 -3.4 10.6 0 0 3.4Z"/>
  </g>`).join('')}</g>
  <text x="78" y="34" text-anchor="middle" fill="white" font-size="22" font-weight="900"><tspan data-inning></tspan><tspan data-half dx="3" font-size="11"></tspan></text>
 </svg></div>`;
}
const cubeKeys=new WeakMap();
// Use a single effect per SVG node. No geometry reads on modern browsers;
// older engines without Web Animations retain the grouped CSS restart.
const pulses=new WeakMap();
function settle(node,css){
 pulses.get(node)?.cancel();
 if(node.classList.contains(css))node.classList.remove(css);
}
function pulse(cube,changes){
 if(!changes.length||cube.closest?.('.reduce-motion')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 if(typeof cube.animate!=='function'){
  cube.getBoundingClientRect();
  for(const [node,name] of changes)node.classList.add(name);
  return;
 }
 for(const [node,name] of changes){
  const score=name==='score-changed',base=name==='cube-bag-flash';
  const frames=score?[{fill:'#fff19b',offset:0},{fill:'#fff19b',offset:.27},{fill:'#fff'}]:
   [{filter:'brightness(1.4)'},{filter:'brightness(1)'}];
  pulses.set(node,node.animate(frames,{duration:score?420:base?280:220,easing:'ease-out'}));
 }
}
export function updateScoreCube(board,g){
 const key=[g.outsNeeded||3,!!g.variety?.effects.reverse,...[g.teams.away,g.teams.home].flatMap(({id,logo,scoreMark,color,league,custom})=>[id,logo,scoreMark,color,league,custom])];
 const previous=cubeKeys.get(board);
 const rebuilt=!previous||key.some((v,i)=>v!==previous.key[i])||!board.firstElementChild?.classList.contains('score-cube');
 const cache=rebuilt?{key}:previous;
 if(rebuilt){
  board.innerHTML=cubeHTML(g);cubeKeys.set(board,cache);board.dataset.cube='ready';
 }
 const cube=board.firstElementChild,{home,away}=g.displayScore(),changes=[];
 const half=g.half==='top'?'表':'裏',bases=g.bases.map((v,i)=>v?`${i+1}塁`:null).filter(Boolean).join('・')||'走者なし';
 const attack=g.half==='top'?'away':'home';
 const label=`${g.inning}回${half} 攻撃：${g.teams[g.half==='top'?'away':'home'].name} ${g.teams.away.name} ${away}対${home} ${g.teams.home.name}、${bases}、${g.balls}ボール ${g.strikes}ストライク ${g.outs}アウト`;
 // The i18n observer may have translated the DOM attribute since our last call.
 // Compare the source, not its localized rendering, to avoid translation loops.
 if(cache.label===label)return;
 cache.label=label;
 if(cube.dataset.attack!==attack)cube.dataset.attack=attack;
 cube.setAttribute('aria-label',label);
 for(const [selector,value] of [['inning',g.inning],['half',half],['score="away"',away],['score="home"',home]]){
  const node=cube.querySelector(`[data-${selector}]`);
  if(node.textContent===String(value))continue;
  if(selector.startsWith('score=')){
   const old=node.textContent;
   const digits=String(value).length;
   node.classList.toggle('cube-score-wide',digits===3);
   node.classList.toggle('cube-score-extra-wide',digits>=4);
   settle(node,'score-changed');
   if(!rebuilt&&old!==''&&Number(old)<Number(value))changes.push([node,'score-changed']);
  }
  node.textContent=value;
 }

 // Light only newly occupied bases or newly lit count lamps. A rebuild or
 // unchanged render (including online snapshots) never replays an effect.
 function setLight(node,lit,animation){
  if(node.classList.contains('lit')===lit)return;
  node.classList.toggle('lit',lit);
  settle(node,animation);
  if(lit&&!rebuilt)changes.push([node,animation]);
 }
 for(const path of cube.querySelectorAll('[data-bag]'))setLight(path,!!g.bases[g.variety?.effects.reverse?3-Number(path.dataset.bag):Number(path.dataset.bag)-1],'cube-bag-flash');
 const counts={B:g.balls,S:g.strikes,O:g.outs};
 for(const lamp of cube.querySelectorAll('[data-count]'))setLight(lamp,Number(lamp.dataset.countIndex)<counts[lamp.dataset.count],'cube-lamp-flash');
 pulse(cube,changes);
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
// Estimate glyph widths only when a player changes. A name-plate container
// selects its compact form on narrow cards; layout never depends on a DOM read.
function nameUnits(name){
 let units=.16;
 for(const ch of name)units+=/[ilI'., ]/.test(ch) ? .38 : /[a-z0-9]/.test(ch) ? .66 : /[A-Z]/.test(ch) ? .8 : 1;
 return units;
}
function labelName(node,full,korean=false){
 const units=nameUnits(full);
 node.style.setProperty('--hud-name-units',units);
 node.title=full;
 if(korean){
  // Keep the complete name even on the narrowest name plate.
  node.dataset.korean='';
  node.textContent=full;
  return;
 }
 if(units<=5){node.textContent=full;return;}
 const plain=full.replace(/(?: #\d+)+$/u,'').trim();
 const words=plain.split(/[\s・]+/u);
 const latin=/^[A-Za-z]/.test(plain);
 const surname=latin||plain.includes('・')?words.at(-1):words[0];
 const short=words.length>1&&latin?words[0][0]+'. '+surname:surname;
 const compact=units>=7&&short&&nameUnits(short)<units?short:plain||full;
 const narrow=surname||compact;
 const narrowChars=Array.from(narrow);
 const mini=nameUnits(narrow)>5?narrowChars.slice(0,latin?4:3).join('')+'…':narrow;
 for(const [mode,label] of [['full',full],['short',compact],['mini',mini]]){
  const span=document.createElement('span');
  span.className='hud-name-'+mode;span.textContent=label;
  node.append(span);
 }
 node.dataset.compact='';
 node.style.setProperty('--hud-short-units',nameUnits(compact));
 node.style.setProperty('--hud-mini-units',nameUnits(mini));
}
function card(el,p,pos,order,condition,ratings,club){
 const style=colors[pos]||'infield';
 const grades=ratings.map(([label,value])=>[label,NightPlayers.grade(value)]);
 if(club?.onlineDraft)club=globalThis.NightOnlineDraft.appearance(club,p);
 const shownName=club?.custom&&club.uniformBaseId==='npb-g'?p.name+' #'+p.no:p.name;
 const key=JSON.stringify([p.id,shownName,pos,order,condition.label,condition.color,condition.mouth,grades,club?.id,club?.name]);
 if(el.dataset.key===key)return;
 el.dataset.key=key;
 el.dataset.positionStyle=style;el.title=club?.name?club.name+' · '+shownName:shownName;
 el.setAttribute('aria-label',`${shownName}、調子 ${condition.label}、${grades.map(([l,g])=>l+' '+g).join('、')}。選手の能力を見る`);
 // A locale glossary should never rewrite a name (e.g. a custom player named
 // 野球). Keep an untranslated full accessible name, even with compact plates.
 el.setAttribute('aria-labelledby',`${el.id}-full-name ${el.id}-attributes`);
 el.innerHTML=`<span id="${el.id}-full-name" data-no-localize hidden></span><span id="${el.id}-attributes" hidden></span>
  <span class="hud-player-main"><b class="hud-order">${order}</b><strong class="hud-name"><span class="hud-name-text" data-no-localize dir="auto"></span></strong>${face(condition,el.id)}<b class="hud-position">${posLabels[pos]||'野'}</b></span>
  <span class="hud-player-ratings">${grades.map(([l,k])=>`<span><small class="hud-rating-label"><span class="hud-rating-full">${l}</span><span class="hud-rating-short" aria-hidden="true">${l==='コントロール'?'制球':l}</span></small><b data-hud-grade="${k}">${k}</b></span>`).join('')}</span>`;
 el.querySelector('[data-no-localize][hidden]').textContent=shownName;
 el.querySelector('[id$="-attributes"]').textContent=`調子 ${condition.label}、${grades.map(([l,g])=>l+' '+g).join('、')}。選手の能力を見る`;
 labelName(el.querySelector('.hud-name-text'),shownName,globalThis.NightRoster26?.korean(p));
}
export function updatePlayerHUD(batterCard,pitcherCard,g){
 const b=g.batter,p=g.pitcher;
 const match=g.matchup(),fatigue=g.pitchFatigue();
 const battingOrder=g.mode==='career-bat'&&!g.career.continuous?g.lineups[g.side].findIndex(x=>x.id===b.id)+1:(g.battingIndex[g.side]%9)+1;
 const position=g.lineups[g.side].find(x=>x.id===b.id)?.fieldPos||b.pos;
 card(batterCard,b,position,battingOrder||1,NightGame.conditionInfo(g.conditionFor(b)),[['ミート',match.contact],['パワー',match.power],['走力',g.runnerRating(b)]],g.teams?.[g.side]);
 card(pitcherCard,p,'P','P',NightGame.conditionInfo(g.conditionFor(p)),[
  ['コントロール',p.control+g.conditionFor(p)*3],['スタミナ',g.regularPlay?p.stamina:p.stamina*(1-fatigue)]
 ],g.teams?.[g.side==='home'?'away':'home']);
 updateBattery(batterCard,pitcherCard,g);
}

export function energyColor(pct){
 return pct>60?'#5af48d':pct>40?'#ffdf52':pct>20?'#ff953c':pct>0?'#ff565a':'#9e1c34';
}
function resultLabel({kind,pos,spray}){
 const direction=spray<-15?'左':spray>15?'右':'中';
 const field={P:'投',C:'捕','1B':'一','2B':'二','3B':'三',SS:'遊',LF:'左',CF:'中',RF:'右'}[pos]||'';
 return ({single:direction+'安',double:direction+'二',triple:direction+'三',hr:direction+'本',
  groundout:field+'ゴ',flyout:field+'飛',strikeout:'三振',walk:'四球',hbp:'死球',doubleplay:'併殺',
  forceout:'封殺',sacfly:'犠飛',sacrificefly:'犠飛',sacrifice:'犠打',error:'失策',buntsingle:'バ安',buntout:'バ失',fielderschoice:'野選'})[kind]||'アウト';
}
function updateExtras(el,kind,key,markup,label){
 const prev=el.querySelector('.hud-extra');
 if(!key){prev?.remove();return;}
 if(prev?.dataset.state===key)return;
 const extra=prev||document.createElement('span');
 extra.className='hud-extra '+kind;extra.dataset.state=key;
 extra.innerHTML=markup;
 extra.id=el.id+'-extra';extra.setAttribute('aria-label',label);
 if(!prev)el.append(extra);
 el.setAttribute('aria-describedby',extra.id);
}
function updateBattery(batter,pitcher,g){
 if(!g.regularPlay){
  for(const el of [batter,pitcher]){el.querySelector('.hud-extra')?.remove();el.removeAttribute('aria-describedby');}
  return;
 }
 const p=g.pitcher,left=g.remainingFor(p),count=g.pitchingLine(p)?.pitches||0;
 updateExtras(pitcher,'hud-energy',left+'/'+count,
  `<span>${count}球</span><i style="--fill:${left}%;--energy:${energyColor(left)}"></i>`,
  count+'球、スタミナ残り'+left+'%');
 const recent=(g.box[g.batter.id]?.recent||[]).filter(play=>play.side===g.side),labels=recent.map(resultLabel);
 updateExtras(batter,'hud-recent',labels.join('/'),labels.map((l,i)=>
  `<span class="${['single','double','triple','hr','buntsingle'].includes(recent[i].kind)?'base-hit':''}">${l}</span>`).join(''),labels.join('、'));
 if(!labels.length)batter.removeAttribute('aria-describedby');
}
