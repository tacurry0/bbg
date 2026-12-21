import {paintReplay} from './live-vision.js?v=412';
import {paintFrame} from './match-frames.js?v=391';
import * as T from './vendor/three.module.min.js';
import { logo, portrait } from './venue-vision.js?v=390';
import { drawVarietyVision } from './variety-stage.js?v=290';
import { panels } from './vision-panels.js?v=390';

export const scenes = {
  intro: '試合開始',
  lineup: 'スタメン発表',
  batter: '打者紹介',
  score: '通常スコア',
  loaded: '満塁',
  pitch: '投球結果',
  single: 'ヒット',
  double: '二塁打',
  triple: '三塁打',
  hr: 'ホームラン',
  strikeout: '三振',
  steal: '盗塁成功',
  'steal-out': '盗塁阻止',
  doubleplay: 'ダブルプレー',
  next: '攻守交代',
  duel: '投打対決', full: 'フルカウント', chance: '得点圏',
  relief: '投手交代', 'pinch-hit': '代打登場', last: '最終回',
  slam: '満塁ホームラン', walkoff: 'サヨナラ', defense: 'ファインプレー',
  sacfly: '犠牲フライ', walk: 'フォアボール', zone: '投球コース', replay: '打球リプレイ',
  final: '試合終了',
};
const calls = {
  single: 'HIT',
  double: 'DOUBLE',
  triple: 'TRIPLE',
  hr: 'HOME RUN',
  strikeout: 'STRIKEOUT',
  steal: 'STOLEN BASE',
  'steal-out': 'CAUGHT STEALING',
  doubleplay: 'DOUBLE PLAY',
  loaded: 'BASES LOADED',
  pitch: 'PITCH',
  intro: 'PLAY BALL',
  lineup: 'STARTING LINEUP',
  batter: 'NOW BATTING',
  next: 'ON DECK',
  duel: 'MATCHUP', full: 'FULL COUNT', chance: 'CHANCE',
  relief: 'NEW PITCHER', 'pinch-hit': 'PINCH HITTER', last: 'FINAL INNING',
  slam: 'GRAND SLAM', walkoff: 'WALK-OFF', defense: 'GREAT PLAY',
  sacfly: 'SAC FLY', walk: 'WALK', zone: 'PITCH TRACK', replay: 'REPLAY',
  final: 'FINAL',
  derby: 'HOME RUN DERBY',
};
const reverse = (side) => (side === 'home' ? 'away' : 'home');
const short = (t) => t.short || t.name;
const sideList = ['away', 'home'];
const extra = new Set(['duel','full','chance','relief','pinch-hit','last','slam','walkoff','defense','sacfly','walk','zone','replay']);
const hot = new Set([...extra, 'hr', 'single', 'double', 'triple', 'strikeout', 'steal', 'steal-out', 'doubleplay']);
export function sceneFor(g, frame) {
  if (g.phase === 'ended') return 'final';
  if (g.phase === 'change') return 'next';
  if (frame?.kind === 'lineup') return 'lineup';
  if (g.phase === 'intro') return 'intro';
  const cut = g.phase === 'cinematic' ? g.broadcastCut?.kind : null;
  if (cut === 'inning-end') return 'next';
  const homer = g.field?.homerCelebration;
  const homeRun = homer?.walkoff ? 'walkoff' : homer?.runs === 4 ? 'slam' : 'hr';
  if (cut === 'homer') return homeRun;
  if (cut === 'pressure') return 'chance';
  if (cut === 'final-inning') return 'last';
  if (g.regularPlay && g.replayView && g.field?.ball) return 'replay';
  if (cut === 'batter-intro') return 'batter';
  if (hot.has(cut)) return cut;
  if (g.phase === 'result' || cut === 'big-hit' || (g.phase === 'field' && g.field?.resolved)) {
    const outcome = g.field?.outcome || g.hit?.kind || g.pitch?.paResult;
    if (g.walkoffWin) return 'walkoff';
    if (outcome === 'hr') return homeRun;
    if (outcome === 'sacrificefly') return 'sacfly';
    if (g.field?.greatPlay?.confirmed && ['groundout','flyout','forceout'].includes(outcome)) return 'defense';
    if (hot.has(outcome)) return outcome;
    if (g.pitch?.strikeCelebration || (!g.field && g.log?.at(-1)?.en === 'STRIKEOUT')) return 'strikeout';
    if (g._visualSteal && !g.field) return g._visualSteal.safe ? 'steal' : 'steal-out';
    if (g.pitch?.speed) return g.regularPlay && Number.isFinite(g.pitch.targetX) && Number.isFinite(g.pitch.targetY) ? 'zone' : 'pitch';
  }
  if (g.derby) return 'derby';
  if (g.bases?.length === 3 && g.bases.every(Boolean)) return 'loaded';
  if (g.regularPlay && ['aim','windup','pitch'].includes(g.phase)) {
    if (g.balls===3 && g.strikes===2) return 'full';
    if (g.bases?.[1] || g.bases?.[2]) return 'chance';
    if (g.balls===0 && g.strikes===0 && g.inning>1) return 'duel';
  }
  return 'score';
}

export function visionState(g, override = null, frame = null) {
  const mode = override?.mode || sceneFor(g, frame);
  const preview = !!override?.sample;
  const score = preview
    ? { away: ['hr','slam'].includes(mode) ? 5 : 3, home: mode === 'final' ? 2 : 1 }
    : g.displayScore?.() || { away: g.awayScore, home: g.homeScore };
  const defense = reverse(g.side);
  let side = ['strikeout', 'doubleplay','defense','relief','zone','pitch'].includes(mode) ? defense : g.side;
  let player = side === defense ? g.pitcher : g.batter;
  if (mode === 'defense') {
    const f = g.field?.fielders?.[g.field.greatPlay?.fielder];
    player = (f && g.fielder?.(f.name)) || g.lineups[defense][5] || player;
  }
  if (mode === 'lineup') {
    const S = globalThis.NightStartingLineup;
    if (frame && S) {
      const sel = S.selection(frame),
        rows = S.roster(g, sel.side, sel.role);
      side = sel.side;
      player = rows[S.membersFor(rows, sel)[0]]?.player || g.lineups[side][0];
    } else player = g.lineups[side][override?.slot || 0];
  }
  if (mode === 'steal' || mode === 'steal-out') {
    const runner = g.broadcastCut?.playerId || g._visualSteal?.playerId;
    player = g.lineups[side].find((p) => p.id === runner) || player;
  }
  if (mode === 'next' && g.phase === 'cinematic') side = defense;
  let mvp = null;
  if (mode === 'final') {
    mvp = preview ? g.batter : override?.hero || g.matchSummary?.()?.heroes?.[0]?.player;
    side = mvp?.side || side;
    player = mvp || player;
  }
  // The in-flight pitch and the selected pitch type must stay private until the play is decided.
  const pitch = preview
    ? { name: 'ストレート', speed: 152 }
    : ['pitch','zone','strikeout','single','double','triple','hr','slam'].includes(mode)
      ? g.pitch || g.lastPitch
      : null;
  const hit = preview ? { distance: 128, exitKmh: 171 } : g.hit;
  const k = preview ? 8 : (g.pitchingStats?.[g.pitcher.id]?.k ?? 0);
  const title = mode === 'pitch' && pitch ? Math.round(pitch.speed) + ' km/h' : calls[mode];
  const detail =
    mode === 'zone' ? pitch?.name : mode === 'strikeout'
      ? k + ' K' + (pitch?.speed ? '   /   ' + Math.round(pitch.speed) + ' km/h' : '')
      : mode === 'pitch'
        ? pitch?.name
        : ['single', 'double', 'triple', 'hr','slam'].includes(mode)
          ? [
              ['hr','slam'].includes(mode) && hit?.distance ? Math.round(hit.distance) + ' m' : '',
              hit?.exitKmh ? Math.round(hit.exitKmh) + ' km/h' : '',
            ]
              .filter(Boolean)
              .join('   /   ')
          : mode === 'derby'
            ? (g.derby.turnHR || 0) + ' HR   /   ' + (g.derby.streak || 0) + ' STREAK'
            : '';
  const inning = preview ? 7 : g.inning;
  return {
    g,
    mode,
    score,
    side,
    player,
    mvp,
    pitch,
    detail,
    title,
    inning,
    preview,
    counts: preview ? [2, 2, 1] : [g.balls, g.strikes, g.outs],
    turn: (g.half === 'top' ? '▲ ' : '▼ ') + inning,
    bases: mode === 'loaded' ? [true, true, true] : preview ? [true, false, true] : g.bases || [],
    tick: override?.tick || 0,
  };
}

// Render in physical proportions. Font sizes are reduced uniformly for long names.
export function drawPanel(canvas, p, s, r) {
  const c = canvas.getContext('2d'),
    { mode, g, side, score, player, preview } = s;
  const classic = p.id === 'koshien',
    wide = p.aspect >= 3.95,
    compact = p.aspect < 1.95;
  const h = 360,
    w = h * p.aspect;
  const ink = classic ? '#0a261f' : '#061322',
    white = classic ? '#fff0c5' : '#f8fbff',
    gold = '#ffd457';
  const accents = {
    'nagoya-dome': '#76a9ff',
    'es-con': '#68e7ff',
    'tokyo-dome': '#ffa754',
    yokohama: '#57c2ff',
    koshien: '#badda8',
    mazda: '#ff8885',
    'paypay-dome': '#ffda52',
  };
  const mint = accents[p.id] || '#65e5d8',
    blue = classic ? '#174339' : p.id === 'yokohama' ? '#025cb0' : '#103b60';
  const club = g.teams[side],
    images = r.clubImages || new Map(),
    celebrate = hot.has(mode);
  const teamColor = (t) => (/^#[0-9a-f]{6}$/i.test(t.color) ? t.color : blue);
  const box = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  };
  function type(text, x, y, size, color, limit, italic = false) {
    if (text == null || text === '') return;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const font = (n) => (italic ? 'italic ' : '') + '900 ' + n + 'px Arial,"Noto Sans CJK JP",sans-serif';
    c.font = font(size);
    size *= Math.min(1, limit / Math.max(1, c.measureText(text).width));
    c.font = font(size);
    c.fillText(text, x, y + size * 0.035);
  }
  function block(x, width, draw) {
    c.save();
    c.beginPath();
    c.rect(x, 0, width, h);
    c.clip();
    c.translate(x, 0);
    draw(width);
    c.restore();
  }
  // Graphics use the physical aspect of the selected LED wall. Keeping the
  // artwork vector-based avoids decoding video while the game is running.
  const t = s.tick || 0;
  function slant(x,y,width,height,color,skew=.28) {
    c.save();c.translate(x,y);c.transform(1,0,-skew,1,0,0);
    box(0,0,width,height,color);c.restore();
  }
  function lights(W,color,edge,burst=false) {
    const grad=c.createLinearGradient(0,h,W,0);
    grad.addColorStop(0,'#030b19');grad.addColorStop(.6,color);grad.addColorStop(1,'#061221');
    box(0,0,W,h,grad);box(0,0,W,h,'#03142b45');
    c.save();c.beginPath();c.rect(0,0,W,h);c.clip();
    const q=(t*9) % (W+330);
    for(let j=0;j<7;j++){
      slant(W*(.74+j*.057),0,W*.031,h,j%2?'#ffffff10':'#000f2033',.53);
      slant(W*.075-j*29,0,13,h,edge+'62',.48);
    }
    if(t)slant(q-40,0,64,h,'#ffffff16',.55);
    if(burst){
      c.save();c.translate(W*.55,172);
      for(let j=0;j<48;j++){
        c.rotate(Math.PI/24);
        const len=90+(j*83+t*11)%(W*.52);
        box(len,0,55+j%7*18,j%3+1,j%5?'#ffffff30':edge);
      }
      c.restore();
      for(let j=0;j<32;j++){
        const x=(j*179+t*2)%W,y=(j*63+3*t)%h;
        slant(x,y,4+j%10,3+j%5,j%2?edge:'#ffffffab',Math.sin(j+t*.1));
      }
    }
    c.restore();
    box(0,0,W,5,edge);box(0,h-5,W,5,edge);
  }
  function headline(value,x,y,size,width,edge) {
    const fill=c.createLinearGradient(0,y-size*.36,0,y+size*.38);
    fill.addColorStop(0,'#fff');fill.addColorStop(.47,'#fff');fill.addColorStop(1,edge);
    type(value,x+3,y+10,size,'#000919',width,true);
    type(value,x+1,y+5,size,'#152444',width,true);
    type(value,x,y,size,fill,width,true);
  }
  function duel(W) {
    const left=reverse(g.side),right=g.side;
    lights(W,teamColor(g.teams[left]),mint);
    slant(W*.5+55,4,W*.65,352,teamColor(g.teams[right]),.31);
    slant(W*.5+55,4,W*.65,352,'#020a2377',.31);
    slant(W*.5+55,4,5,352,white,.31);
    const d=Math.min(W*.31,215);
    for(const [j,who] of [g.pitcher,g.batter].entries()){
      const cx=W*(j?.77:.23),team=j?right:left;
      type((j?'BATTER':'PITCHER')+'   /   '+short(g.teams[team]),cx,38,32,white,W*.4);
      face(team,who,cx-d/2,160-d/2,d);
      box(j?W*.51:0,267,W*.49,88,'#031326dc');
      type(who.name,cx,309,55,white,W*.42);
    }
    headline('VS',W*.5,170,85,W*.18,gold);
  }
  function zone(W) {
    lights(W,'#124267','#58e6e1');
    const x=W*.74,y=178,d=Math.min(W*.32,182);
    const trace=preview?[[-.5,.7],[1.22,.18],[.1,-.48],[.76,.78]]:
      (g.pitchTrace||[]).filter(p=>p.pitcherId===g.pitcher.id&&p.inning===g.inning&&p.half===g.half)
      .slice(-6).map(p=>[p.x,p.y]);
    if(!preview&&Number.isFinite(s.pitch?.targetX)&&Number.isFinite(s.pitch?.targetY)){
      const {targetX:a,targetY:b}=s.pitch;
      if(trace.at(-1)?.[0]!==a||trace.at(-1)?.[1]!==b)trace.push([a,b]);
    }
    box(x-d*.73,y-d*.78,d*1.46,d*1.56,'#030c1dbb');
    for(let i=0;i<=3;i++){
      const f=i%3?'#ffffff49':'#bceaff';
      box(x-d/2,y+d*(i/3-.5),d,2,f);box(x+d*(i/3-.5),y-d/2,2,d,f);
    }
    trace.forEach(([a,b],i)=>{
      if(!Number.isFinite(a+b))return;
      const last=i===trace.length-1;
      const px=x+Math.max(-1.32,Math.min(1.32,a))*d*.5,py=y+Math.max(-1.4,Math.min(1.4,b))*d*.5;
      c.beginPath();c.arc(px,py,last?13:8,0,Math.PI*2);c.fillStyle=last?gold:'#89dcec99';c.fill();
      if(last){c.beginPath();c.arc(px,py,18+(t%10),0,Math.PI*2);c.strokeStyle='#ffdc7c';c.lineWidth=2;c.stroke();}
    });
    type(g.pitcher.name,W*.26,63,44,white,W*.42);
    headline(Math.round(s.pitch?.speed||0),W*.225,169,130,W*.3,mint);
    type('km/h',W*.43,201,35,mint,W*.115);
    type(s.pitch?.name,W*.26,283,48,gold,W*.4);
  }
  function spotlight(W){
    const big=['hr','slam','walkoff'].includes(mode);
    const fielding=['defense','doubleplay','steal-out','strikeout'].includes(mode);
    const edge=big?'#ffcf41':fielding?'#64e2ff':'#66f6da';
    const color=big?'#c02c0f':fielding?'#124eb7':teamColor(club);
    lights(W,color,edge,true);
    const show=W>=580,d=Math.min(W*.30,334),cx=show?W*.65:W*.5,limit=W*(show?.62:.86);
    if(big){
      for(let j=0;j<3;j++){
        const burst=t?((t+8*j)%24)/24:.55;
        c.save();c.translate(W*(.18+.36*j),j===1?59:112);
        c.globalAlpha=.85*(1-burst);
        for(let i=0;i<18;i++){
          c.rotate(Math.PI/9);
          box(70*burst,0,12+26*burst,3,i%2?gold:white);
        }
        c.restore();
      }
    }
    if(show && mode==='strikeout'){
      const x=W*.16;
      for(let i=2;i>=0;i--)type('K',x+i*9,173,310,['#daf8ff','#198ed8','#123c93'][i],W*.25,true);
    }else if(show && ['chance','loaded','full'].includes(mode)){
      const x=W*.164,a=Math.min(71,W*.081);
      c.save();c.translate(x,181);c.rotate(Math.PI/4);
      c.strokeStyle='#eefffd';c.lineWidth=5;c.strokeRect(-a,-a,2*a,2*a);
      for(const [i,[px,py]] of [[1,-1],[-1,-1],[-1,1],[1,1]].entries()){
        box(px*a-18,py*a-18,36,36,s.bases[i]?gold:i===3?white:'#173655');
        c.strokeStyle=s.bases[i]?gold:white;c.lineWidth=3;c.strokeRect(px*a-18,py*a-18,36,36);
      }
      c.restore();
    }else if(show){
      const offset=t?Math.max(0,1-t/7)**2*45:0;
      slant(W*.12,5,W*.23,350,'#00102f77');
      face(side,player,W*.157-d/2-offset,178-d/2,d);
    }
    const name=player.name,subtitle=s.detail||short(club);
    const legend=mode==='walkoff'?short(club)+'   '+score.away+' – '+score.home:mode==='full'?'3 BALLS   /   2 STRIKES':mode==='chance'?'SCORING POSITION':
      mode==='defense'?g.field?.greatPlay?.label||'DEFENSE':subtitle;
    const strip=Math.min(limit*.91,Math.max(200,W*.48));
    slant(cx-strip*.5+7,23,strip,57,edge);
    type(name,cx,51,41,'#07162d',strip*.91);
    const lift=t?Math.max(0,1-t/8)**2*22:0;
    headline(s.title,cx,169+lift,Math.min(155,W*.24),limit,edge);
    slant(cx-limit*.48+10,264,limit*.96,68,'#020c22db');
    type(legend,cx,297,46,white,limit*.88);
  }
  function replay(W,feed){
    lights(W,'#114678',mint);
    const frames=preview?Array.from({length:35},(_,j)=>({x:j*1.22,y:3.18*j})):feed?.frames;
    const end=preview?(t?Math.min(34,Math.floor(t*1.65)):34):feed?.index;
    paintReplay(c,W*.51,10,W*.49,340,frames,end);
    type('REPLAY',W*.26,56,47,gold,W*.4,true);
    headline(preview?'DOUBLE':feed?.result||s.title,W*.26,165,88,W*.44,mint);
    type(player.name,W*.26,258,40,white,W*.42);
    type(preview?'171 km/h':g.hit?.exitKmh?Math.round(g.hit.exitKmh)+' km/h':short(club),W*.26,315,34,mint,W*.39);
  }

  function sweep(W,color,edge=mint){
    if(classic)box(0,0,W,h,blue);
    else lights(W,color,edge);
  }
  function face(target, who, x, y, d) {
    const photo = r.visionPhoto?.(g, target, who);
    if (photo) c.drawImage(photo, x, y, d, d);
    else if (globalThis.NightDrawRosterCard?.(c,g,target,who,null,'neutral',x,y,d)) return;
    else
      portrait(
        c,
        g.teams[target],
        who,
        x,
        y,
        d,
        d,
        target,
        g.uniformKits?.[target],
        who !== g.pitcher,
        g.conditionSeed,
      );
  }
  function scoreLine(W) {
    box(0,0,W,h,ink);
    for(const [i,team] of sideList.entries()){
      const grad=c.createLinearGradient(W*i,0,W*.5,0);
      grad.addColorStop(0,teamColor(g.teams[team]));grad.addColorStop(1,ink);
      box(i*W*.5,62,W*.5,224,grad);
    }
    box(0,62,W,224,'#020d275f');
    box(0,0,W,65,blue);
    box(0,62,W,3,mint);
    type(s.turn, W * 0.19, 32, 42, white, W * 0.32);
    if (s.title && p.id === 'tokyo-dome' && mode!=='score') {
      const headline = mode === 'pitch' ? s.title + '   ' + s.detail : mode === 'lineup' ? player.name : s.title;
      type(headline, W * 0.66, 32, 45, gold, W * 0.61, true);
    } else if (mode === 'final') type('FINAL', W * 0.75, 32, 42, gold, W * 0.42);
    else {
      if(W>630){
        const pitches=preview?86:g.pitchingLine?.(g.pitcher)?.pitches;
        if(pitches!=null)type(pitches+' P',W*.46,33,37,'#c4e6f9',W*.19);
      }
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(W * 0.74 + [38, 0, -38][i], i === 1 ? 19 : 43);
        c.rotate(Math.PI / 4);
        box(-12, -12, 24, 24, s.bases[i] ? gold : '#78909f');
        c.restore();
      }
    }
    for (const [i, t] of sideList.entries()) {
      const x = W * (0.23 + 0.54 * i);
      type(short(g.teams[t]), x, 111, 48, white, W * 0.43);
      const badge=images.get(g.teams[t]?.id),hasLogo=W>580 && badge?.complete && badge.naturalWidth;
      if(hasLogo){
        const cx=W*(i?.88:.12);
        c.beginPath();c.arc(cx,208,60,0,Math.PI*2);c.fillStyle='#ffffffec';c.fill();
        logo(c,g.teams[t],images,cx,208,105);
      }
      headline(score[t],hasLogo?W*(i?.68:.32):x,205,134,hasLogo?W*.21:W*.4,i?gold:mint);
    }
    type('–', W * 0.5, 195, 74, mint, W * 0.15);
    box(0, 284, W, 76, blue);
    for (let i = 0; i < 3; i++) {
      const cx=W*(i+.5)/3,color=[mint,gold,'#ff8269'][i],n=i?2:3;
      if(W<540||s.counts[i]>n)type('BSO'[i]+' '+(s.counts[i]||0),cx,322,46,color,W*.29);
      else {
        type('BSO'[i],cx-n*18-9,322,43,white,39);
        for(let j=0;j<n;j++){
          c.beginPath();c.arc(cx+(j-n/2)*34+36,322,13,0,Math.PI*2);
          c.fillStyle=j<s.counts[i]?color:'#071629';c.fill();
          c.strokeStyle=color;c.lineWidth=2;c.stroke();
        }
      }
    }
  }
  function innings(W) {
    const n = preview ? 9 : Math.min(9, Math.max(s.inning, Number(g.totalInnings) || 9)),
      first = Math.max(1, s.inning - n + 1);
    const team = W * 0.24,
      step = (W - team) / (n + 3);
    box(0, 0, W, h, ink);
    box(0, 0, W, 77, blue);
    type(mode === 'final' ? 'FINAL' : s.turn, team / 2, 39, 48, gold, team * 0.87);
    const col = (i) => team + step * (i + 0.5);
    for (let i = 0; i < n + 3; i++)
      type(i < n ? i + first : 'RHE'[i - n], col(i), 39, 42, i === n ? gold : white, step * 0.84);
    for (const [j, t] of sideList.entries()) {
      const y = 136 + 112 * j;
      type(short(g.teams[t]), team * 0.5, y, 59, white, team * 0.88);
      const row = preview ? (j ? [0, 0, 0, 1, 0, 0] : [1, 0, 0, 0, 2, 0, mode === 'hr' ? 2 : 0]) : g[t] || [];
      for (let i = 0; i < n + 3; i++) {
        const index = i + first - 1;
        const run =
          index >= s.inning || (index === s.inning - 1 && j === 1 && g.half === 'top' && mode !== 'final')
            ? ''
            : row[index];
        type(
          i < n ? run : [score[t], preview ? 8 - j * 3 : g[t + 'Hits'], preview ? 0 : g[t + 'Errors']][i - n],
          col(i),
          y,
          69,
          i === n ? gold : white,
          step * 0.91,
        );
        box(team + step * i, 77, 2, 220, '#ffffff2c');
      }
    }
    box(0, 190, W, 2, '#ffffff38');
    box(0, 301, W, 59, blue);
    if (classic && s.title) {
      const lead =
        { hr: '本 塁 打', strikeout: '三 振', single: '安 打', double: '二塁打', triple: '三塁打' }[mode] ||
        s.title;
      type(
        [lead, mode === 'pitch' ? g.pitcher.name : player.name, s.detail].filter(Boolean).join('    '),
        W / 2,
        331,
        43,
        gold,
        W * 0.96,
      );
    } else
      for (let i = 0; i < 3; i++)
        type(
          'BSO'[i] + '   ' + (s.counts[i] || 0),
          (W * (i + 0.5)) / 3,
          330,
          39,
          [mint, gold, '#ff9981'][i],
          W * 0.29,
        );
  }
  function card(W, t = side, who = player, heading = s.title) {
    const team = g.teams[t],
      pitcher = who === g.pitcher || who.pos === 'P';
    sweep(W, classic ? blue : teamColor(team));
    const d = Math.min(340, W * 0.38),
      cx = (W + d) * 0.5,
      limit = (W - d) * 0.91;
    if (W > 4.9 * h) type(who.no ?? '', W * 0.3, 186, 287, '#ffffff29', W * 0.24, true);
    face(t, who, 2, (h - d) / 2, d);
    type((heading || short(team)) + '   /   #' + (who.no ?? '–'), cx, 64, 53, mint, limit);
    type(who.name, cx, 173, 108, white, limit);
    const stats = who.stats || {},
      b = g.box?.[who.id] || {};
    const avg = stats.avg ?? (b.ab ? b.h / b.ab : null);
    const line = pitcher
      ? (g.pitchingStats?.[who.id]?.k ?? 0) + ' K    /    ' + (g.pitchingStats?.[who.id]?.pitches ?? 0) + ' PITCHES'
      : 'AVG ' +
        (avg == null ? '---' : Number(avg).toFixed(3).replace(/^0/, '')) +
        '    HR ' +
        (stats.hr ?? b.hr ?? 0) +
        '    RBI ' +
        (stats.rbi ?? b.rbi ?? 0);
    type(line, cx, 282, 48, gold, limit);
  }
  function event(W) {
    if(mode==='duel')return duel(W);
    if(mode==='zone')return zone(W);
    if(mode==='replay'&&(preview||r.liveFeed?.index>=0))return replay(W,r.liveFeed);
    if(['relief','pinch-hit'].includes(mode))return card(W);
    if (mode === 'intro') {
      sweep(W, blue);
      for (const [i, t] of sideList.entries()) {
        logo(c, g.teams[t], images, W * (0.2 + 0.6 * i), 140, Math.min(W * 0.32, 206));
        type(short(g.teams[t]), W * (0.2 + 0.6 * i), 288, 53, white, W * 0.37);
      }
      type('VS', W * 0.5, 154, 106, gold, W * 0.22, true);
      return;
    }
    if (mode === 'next') {
      sweep(W, blue);
      type('DUE UP    /    ' + short(club), W / 2, 48, 48, mint, W * 0.92);
      const lineup = g.lineups[side],
        start = g.battingIndex[side];
      for (let i = 0; i < 3; i++) {
        const pos = (start + i) % lineup.length,
          who = lineup[pos],
          x = (W * (i + 0.5)) / 3;
        const d = Math.min(W * 0.29, 172);
        face(side, who, x - d / 2, 174 - d / 2, d);
        type(pos + 1 + '  ' + who.name, x, 294, 49, white, W * 0.3);
      }
      return;
    }
    if (mode === 'final') {
      sweep(W, blue, gold);
      type(
        'FINAL     ' + short(g.teams.away) + '  ' + score.away + ' – ' + score.home + '  ' + short(g.teams.home),
        W / 2,
        56,
        57,
        white,
        W * 0.94,
      );
      type(
        score.away === score.home ? 'DRAW' : short(g.teams[score.away > score.home ? 'away' : 'home']) + ' WIN',
        W / 2,
        165,
        98,
        gold,
        W * 0.92,
        true,
      );
      if (s.mvp) {
        // Reserve a lane for the game-record hero only on the wide result
        // panel. Do not take any space from a narrow live display.
        const featured = p.role==='summary' && W>=980 && g.regularPlay && !g.onlineGame && g.qualityMatch!==false;
        if (featured) face(side, s.mvp, W*.04, 209, 118);
        type('MVP    #' + s.mvp.no + '   ' + s.mvp.name, W * (featured?.557:.5), 280, 64, white, W * (featured?.80:.90));
      }
      return;
    }
    if (!s.title || ['lineup', 'batter'].includes(mode)) return card(W);
    spotlight(W);
  }
  function lineup(W, t) {
    box(0, 0, W, h, ink);
    box(0, 0, W, 48, blue);
    type(short(g.teams[t]), W * 0.5, 24, 33, mint, W * 0.91);
    g.lineups[t].slice(0, 9).forEach((who, i) => {
      const y = 66 + i * 33,
        focus = who.id === player.id && t === side;
      if (focus) box(0, y - 16, W, 33, gold);
      type(i + 1, W * 0.08, y, 27, focus ? ink : mint, W * 0.12);
      type(who.name, W * 0.58, y, 28, focus ? ink : white, W * 0.76);
    });
  }
  c.save();
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  box(0, 0, w, h, ink);
  if (g.variety && p.role === 'main' && drawVarietyVision(c, g, w, h)) {
    c.restore();
    return;
  }
  const replaying=!preview && r.liveFeed?.index>=0 && g.regularPlay && !g.variety &&
    (mode==='replay'||(g.phase==='result'&&!['hr','slam','walkoff','defense','doubleplay'].includes(mode)));
  if (p.role === 'summary') event(w);
  else if (p.role==='main' && replaying && !classic) {
    if(wide){
      block(0,w*.35,scoreLine);
      block(w*.35,w*.65,W=>replay(W,r.liveFeed));
    }else replay(w,r.liveFeed);
  }
  else if (p.role === 'ribbon') {
    const t = g.teams[p.index % 2 ? side : g.side];
    sweep(w, teamColor(t), gold);
    logo(c, t, images, w * 0.1, 174, 240);
    type(s.title || 'LET’S GO', w * 0.4, 176, 205, white, w * 0.44, true);
    type(s.detail || short(t), w * 0.8, 176, 164, gold, w * 0.32);
  } else if (p.role === 'portrait') {
    sweep(w, teamColor(club));
    const d = Math.min(w * 0.96, 153);
    if (mode === 'pitch' && s.pitch) {
      type(s.pitch.name, w / 2, 62, 42, mint, w * 0.92);
      type(Math.round(s.pitch.speed), w / 2, 172, 132, gold, w * 0.92);
      type('km/h', w / 2, 290, 43, white, w * 0.87);
    } else {
      const mark = {
        hr: 'HR',
        strikeout: 'K',
        single: 'H',
        double: '2B',
        triple: '3B',
        doubleplay: 'DP',
        steal: 'SB',
        'steal-out': 'OUT',
      }[mode];
      type(mark || player.no || '–', w / 2, 57, 93, gold, w * 0.87);
      face(side, player, (w - d) / 2, 190 - d / 2, d);
      type(player.name, w / 2, 301, 46, white, w * 0.92);
    }
  } else if (p.role === 'away' || p.role === 'home') {
    const bat = p.role === 'home',
      t = bat ? g.side : reverse(g.side);
    if (
      (celebrate && t === side) ||
      (!bat && mode === 'pitch') ||
      (bat && ['lineup', 'loaded', 'next'].includes(mode)) ||
      mode === 'intro' ||
      mode === 'final'
    )
      event(w);
    else card(w, t, bat ? g.batter : g.pitcher, bat ? 'BATTER' : 'PITCHER');
  } else if (p.role === 'lineup' && ['score', 'lineup', 'batter'].includes(mode)) {
    if (compact) scoreLine(w);
    else if (wide) {
      block(0, w * 0.23, (W) => lineup(W, 'away'));
      block(w * 0.23, w * 0.54, innings);
      block(w * 0.77, w * 0.23, (W) => lineup(W, 'home'));
    } else {
      block(0, w / 2, (W) => lineup(W, 'away'));
      block(w / 2, w / 2, (W) => lineup(W, 'home'));
    }
  } else if (p.role === 'aux' || p.role === 'lineup') {
    if (mode === 'score') scoreLine(w);
    else event(w);
  } else if (classic && !extra.has(mode)) innings(w);
  else if ((celebrate||mode==='loaded'||mode==='pitch') && p.role==='main') {
    if(wide){
      block(0,w*.32,scoreLine);
      block(w*.32,w*.68,event);
    }else event(w);
  }
  else if (p.id === 'tokyo-dome') scoreLine(w);
  else if (wide) {
    const mid = Math.min(0.42, Math.max(0.27, 2.12 / p.aspect)),
      edge = (1 - mid) / 2;
    block(0, w * edge, (W) => {
      if (mode === 'pitch' || (celebrate && side !== g.side)) event(W);
      else card(W, reverse(g.side), g.pitcher, 'PITCHER');
    });
    block(w * edge, w * mid, scoreLine);
    block(w * (edge + mid), w * edge, (W) => {
      if (mode === 'pitch' || (celebrate && side !== g.side)) card(W, g.side, g.batter, 'BATTER');
      else event(W);
    });
  } else if (mode === 'score' && compact) scoreLine(w);
  else if ((mode === 'score' || mode === 'pitch') && !compact) {
    block(0, w * 0.42, scoreLine);
    block(w * 0.42, w * 0.58, event);
  } else event(w);
  paintFrame(c,w,h,p,s);
  c.restore();
}

export function attachScoreboard(r, model, id) {
  const specs = panels(id);
  const faces = [];
  model.getObjectByName('Vision').traverse((mesh) => {
    if (!mesh.isMesh) return;
    const p = specs.find((a) => a.name === mesh.name.replace(' scoreboard', ''));
    if (!p) return;
    const canvas = document.createElement('canvas');
    // Allocate the backing bitmap only if the camera actually sees this panel.
    canvas.width = canvas.height = 1;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    // glTF uses a top-left origin. All panels now occupy their entire UV range.
    map.flipY = false;
    if (p.repeat > 1) {
      map.wrapS = T.RepeatWrapping;
      map.repeat.x = p.repeat;
    }
    mesh.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, fog: false, toneMapped: false });
    const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    faces.push({
      ...p,
      mesh,
      canvas,
      map,
      center: bounds.getCenter(new T.Vector3()),
      height: bounds.max.y - bounds.min.y,
    });
  });
  model.boards = new Set(faces.map((p) => p.mesh.material));
  r.realBoards = faces;
}

export function paintVisible(r, g) {
  const boards = r.realBoards;
  const sample = r.visionPreview;
  // Keep the exact same textures through windup and flight. A camera change may
  // expose a new panel, so still populate surfaces that have never been drawn.
  const frozen =
    !sample &&
    !g.replayView &&
    ['windup', 'pitch'].includes(g.phase) &&
    boards.game === g &&
    ['score', 'loaded', 'derby','duel','full','chance'].includes(boards.state?.mode);
  if (frozen && boards.every((p) => !p.mesh.visible || p.revision === boards.revision)) return;
  const frame = !sample && globalThis.NightIntro?.enabled(g) ? NightIntro.frame(g) : null;
  const mode = sample?.mode || sceneFor(g, frame);
  const moving =
    !r.gl.isSoftwareRenderer &&
    !r._presentationPaused &&
    !globalThis.nightSettings?.reduceMotion &&
    !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
    !['aim', 'pitch', 'windup', 'field'].includes(g.phase) &&
    (hot.has(mode) || ['intro', 'batter', 'lineup', 'next'].includes(mode));
  const tick = sample?.tick ?? (moving ? Math.min(30, Math.floor((g.phaseTime || 0) * 0.015)) : 0);
  const lineup = frame?.kind === 'lineup' ? visionState(g, sample, frame) : null;
  const stamp = [
    r.boardKey,
    mode,
    r.boardLanguage,
    sample?.slot,
    g.bases?.join(''),
    g.variety?.last?.serial,
    g.derby?.turnHR,
    g.pitchingStats?.[g.pitcher.id]?.k,
    lineup?.side,
    lineup?.player.id,
    mode === 'pitch' || hot.has(mode)
      ? [g.pitch?.name, g.pitch?.speed, g.hit?.distance, g.hit?.exitKmh, g.broadcastCut?.id].join()
      : '',
    r.visionRevision || 0,
  ].join('|');
  if (!frozen && (boards.game !== g || boards.stamp !== stamp)) {
    boards.game = g;
    boards.stamp = stamp;
    boards.state = lineup || visionState(g, sample, frame);
    boards.revision = (boards.revision || 0) + 1;
  }
  const state = boards.state;
  let dirty = false;
  const scale = (r.canvas.height || 0) / (2 * Math.tan((r.camera.fov * Math.PI) / 360));
  for (const p of boards) {
    if (!p.mesh.visible) continue;
    const large = p.role === 'main' || p.role === 'home' || p.role === 'away';
    const animate =
      tick &&
      large &&
      !(p.id === 'tokyo-dome' && p.role === 'main' && mode==='score') &&
      (sample || p.height * scale > 35 * r.camera.position.distanceTo(p.center));
    const beat = animate ? tick : 0;
    if (p.revision === boards.revision && p.beat === beat) continue;
    if (p.canvas.width === 1) {
      const height = Math.min(large ? 540 : 320, (large ? (p.aspect>4 ? 1920 : 1440) : p.role === 'ribbon' ? 512 : 720) / p.aspect);
      p.canvas.width = Math.round(height * p.aspect);
      p.canvas.height = Math.round(height);
    }
    state.tick = beat;
    drawPanel(p.canvas, p, state, r);

    dirty = true;
    p.map.needsUpdate = true;
    p.revision = boards.revision;
    p.beat = beat;
  }
  if (dirty && r.gl.isSoftwareRenderer)
    r.scene.userData.staticRevision = (r.scene.userData.staticRevision || 0) + 1;
}

// A single reusable portrait studio shares the game's GL context. Async readback
// keeps the GPU out of the input path. Never capture during a pitch or a live ball.
export function playerPhoto(r, g, side, who) {
  if (!r.gl?.readRenderTargetPixelsAsync || r.gl.isSoftwareRenderer || !who) return;
  const role = who === g.pitcher || who.pos === 'P' ? 'pitcher' : 'batter';
  const key = [side, role, who.id, who.no, globalThis.NightUniforms?.revision()].join('/');
  if (r.photoGame !== g) {
    r.photoGame = g;
    r.photos = new Map();
  }
  const cache = r.photos;
  if (cache.has(key)) return cache.get(key);
  if (['windup', 'pitch', 'field', 'miss'].includes(g.phase) || g.fastForward || r.photoPending || r.photoFailed)
    return;
  const n = 320;
  const gl = r.gl,
    alpha = gl.getClearAlpha(),
    prior = gl.getRenderTarget(),
    target = new T.WebGLRenderTarget(n, n, { colorSpace: T.SRGBColorSpace });
  const pixels = new Uint8Array(n * n * 4);
  try {
    const studio = (r.photoStudio ??= makeStudio());
    const actor = (studio[role] ??= r.makeVisionActor(role));
    studio.scene.add(actor.root);
    r.styleGamePlayer(actor, g, side, who);
    actor.root.visible = true;
    actor.bat.visible = actor.glove.visible = false;
    actor.root.rotation.y = side === 'home' ? -0.18 : 0.18;
    studio.scene.updateMatrixWorld(true);
    const bounds = new T.Box3(),
      box = new T.Box3();
    actor.root.traverseVisible((m) => {
      if (!m.isMesh) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bounds.union(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    });
    const size = bounds.getSize(new T.Vector3()),
      center = bounds.getCenter(new T.Vector3());
    const span = Math.max(size.x * 1.08, size.y * 0.77, 0.5);
    const camera = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.1, 60);
    camera.position.set(center.x, bounds.max.y - span * 0.46, center.z - 14);
    camera.lookAt(center.x, camera.position.y, center.z);
    gl.setClearAlpha(0);
    gl.setRenderTarget(target);
    gl.render(studio.scene, camera);
    actor.root.removeFromParent();
    const read = gl.readRenderTargetPixelsAsync(target, 0, 0, n, n, pixels);
    r.photoPending = read
      .then(() => {
        if (cache !== r.photos) {
          r.visionRevision = (r.visionRevision || 0) + 1;
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = n;
        const c = canvas.getContext('2d'),
          img = c.createImageData(n, n);
        for (let i = 0; i < n; i++) img.data.set(pixels.subarray(i * n * 4, (i + 1) * n * 4), (n - 1 - i) * n * 4);
        c.putImageData(img, 0, 0);
        if (cache.size >= 24) cache.delete(cache.keys().next().value);
        cache.set(key, canvas);
        r.visionRevision = (r.visionRevision || 0) + 1;
      })
      .catch(() => {
        r.photoFailed = true;
      })
      .finally(() => {
        target.dispose();
        r.photoPending = null;
      });
  } catch {
    r.photoFailed = true;
    target.dispose();
  } finally {
    gl.setClearAlpha(alpha);
    gl.setRenderTarget(prior);
  }
}

function makeStudio() {
  const scene = new T.Scene();
  scene.scale.z = -1;
  const key = new T.DirectionalLight(0xfff5ef, 2.6),
    rim = new T.DirectionalLight(0x91c6ff, 1.9);
  key.position.set(3, 4, -4);
  rim.position.set(-3, 2, 4);
  scene.add(new T.HemisphereLight(0xe7f1ff, 0x5a6271, 2.1), key, rim);
  return { scene };
}
