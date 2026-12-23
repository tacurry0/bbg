/* Custom-park identity, ad compositor and display extension. No changes to real parks.
   Public atlas references below use v396 typeset names, not private logo artwork. */
(() => {
'use strict';
const W=globalThis,PI=Math.PI,sin=Math.sin,cos=Math.cos,EPS=.001;
const names={all:'全体',home:'本塁裏',dug1:'一塁ベンチ',dug3:'三塁ベンチ',first:'一塁側',third:'三塁側',lf:'左翼',lc:'左中間',cf:'中堅両脇',rc:'右中間',rf:'右翼',upper:'上段',large:'大型看板',ribbon:'LED帯',field:'芝'};
const counts={home:2,dug1:1,dug3:1,first:2,third:2,lf:2,lc:2,cf:2,rc:2,rf:2,upper:2,large:2,ribbon:2,field:2};
const slots=Object.entries(counts).flatMap(([z,n])=>Array.from({length:n},(_,i)=>z+':'+i));
const modes={team:'チーム中心',real:'実在広告',custom:'自分の素材',minimal:'少なめ',off:'なし'};
const parts={seatColor:'客席',wallColor:'フェンス',railColor:'手すり',dugoutColor:'ベンチ',adColor:'看板',eyeColor:'中堅の壁'};
const logoFiles=['all-star.svg','brothers.png','dragons.png','guardians.png','hawks.png','lions.png','miichan.svg','mochi-lions.svg','momonga.png','momonga.webp','monkeys.png','monkeys-thumb-v383.webp','studio-ug.svg','yosistamp.svg'];
const leagueFiles=['g','db','t','c','d','s','h','f','e','m','b','l','a','v'].map(x=>'npb-'+x+'.png')
 .concat(['ht','ss','lg','ob','kt','sk','lt','hh','nc','wo'].map(x=>'kbo-'+x+'.png'));
const realId='./assets/real-ads/tokyo-dome/boards.webp';
const originals=[
 ['lf-malt',424,1386,412,90],['lf-shinjuku',4,1763,412,79],['lc-art',4,1378,412,92],['lc-takenaka',588,1075,412,96],
 ['lc-fukoku',424,1484,412,89],['cf-senon',4,1478,412,90],['cf-canon',588,1179,412,96],['rc-sekisui',424,1676,412,83],
 ['rc-bic',4,1576,412,87],['rc-asahi',424,1581,412,87],['rf-konami',588,969,412,98],['rf-sankyo',4,1671,412,84],
 ['rf-daiwa',588,1283,412,95],['f1-kewpie',588,851,412,110],['hp-acn',4,1238,576,132],['hp-konami',424,1767,576,76]];
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const pick=(v,choices,d)=>choices.includes(v)?v:d;
const clamp=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,+v)):d;
const clean=(v,n=40)=>typeof v==='string'?Array.from(v.replace(/[<>&"'\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join(''):'';
const escape=v=>String(v??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const hex=(v,d='#145984')=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
const rgb=v=>[1,3,5].map(i=>parseInt(hex(v).slice(i,i+2),16));
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
function lum(color){return rgb(color).map(n=>n/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
const contrast=(a,b='#ffffff')=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const readable=color=>contrast(color,'#10213a')>contrast(color)?'#10213a':'#ffffff';
function batSafe(color,min=5){
 let r=hex(color);
 for(let i=0;i<12&&contrast(r)<min;i++)r=mix(r,'#081d2d',.16);
 return r;
}
const local=id=>typeof id==='string'&&/^su-[a-f0-9]{64}$/.test(id)?id:'';
const logo=src=>{const id=typeof src==='string'?src.replace(/^\.\/assets\/(clubs|npb|kbo)\//,''):'';return logoFiles.includes(id)||leagueFiles.includes(id)?id:'';};
function teamShape(t={}){
 const name=clean(t?.name)||'NIGHTBALL';
 return {name,short:clean(t?.scoreMark||t?.mark||t?.short,8)||Array.from(name).slice(0,2).join(''),
  primary:hex(t?.primary||t?.color),accent:hex(t?.accent,'#ffcf38'),logo:logo(t?.logo)};
}
const zoneOf=id=>id.split(':')[0];
function faceShape(x){
 const draft={mode:pick(x?.mode,[...Object.keys(modes),'blank'],'team')};
 if(x?.lock===true)draft.lock=true;
 if(x?.text)draft.text=clean(x.text);
 if(local(x?.image))draft.image=x.image;
 if(hex(x?.bg,''))draft.bg=x.bg;
 if(logo(x?.logo))draft.logo=logo(x.logo);
 if(x?.idx!=null)draft.idx=Math.round(clamp(x.idx,0,originals.length-1,0));
 if(x?.style)draft.style=pick(x.style,['auto','vertical','white','color'],'auto');
 return draft;
}
function normalize(raw={}){
 const out={},b=raw?.brand,a=raw?.ads,v=raw?.vision;
 if(obj(b)){
  const team=teamShape(b.team);
  out.brand={team,initials:b.initials===true,frame:hex(b.frame,batSafe(team.primary)),mark:local(b.mark),
   placement:pick(b.placement,['off','both','left','right','home','foul'],'both'),
   scale:clamp(b.scale,.5,1.6,1),angle:clamp(b.angle,-180,180,0),word:clean(b.word,16)};
 }
 if(obj(a)){
  const zones={},faces={};
  for(const z of Object.keys(counts))if(obj(a.zones?.[z]))zones[z]=faceShape(a.zones[z]);
  for(const id of slots)if(obj(a.faces?.[id]))faces[id]=faceShape(a.faces[id]);
  out.ads={mode:pick(a.mode,Object.keys(modes),'team'),text:clean(a.text),image:local(a.image),style:pick(a.style,['auto','vertical','white','color'],'auto'),zones,faces};
 }
 if(obj(v))out.vision={clock:v.clock===true,ribbon:v.ribbon===true,aux:v.aux===true?'both':pick(v.aux,['off','left','right','both'],'off'),
   leftScale:clamp(v.leftScale,.5,1.65,1),rightScale:clamp(v.rightScale,.5,1.65,1),leftOffset:clamp(v.leftOffset,0,10,0),rightOffset:clamp(v.rightOffset,0,10,0)};
 if(obj(raw?.events))out.events=W.NightParkEvents?.normalize(raw.events)||{preset:'off'};
 return out;
}
function locked(s,k){return !!(s.ultra?.locks?.[k]||s.ultra?.locks?.['ultra.'+k]||W.NightStadiumLayout?.isLocked?.(s,k));}
function put(s,data){return {...s,ultra:{v:1,...s.ultra,...data}};}
function applyTeam(s,t){
 if(typeof t==='string')t=W.NightTeams?.get?.(t);
 const team=teamShape(t||s.ultra?.brand?.team),p=team.primary,a=team.accent,night=batSafe(p,6.5);
 const palette={seatColor:mix(p,'#192c46',.23),railColor:contrast(a,night)<2.2?mix(a,'#f7efce',.68):a,
  wallColor:night,dugoutColor:mix(night,p,.34),eyeColor:mix(night,'#051523',.63),adColor:batSafe(mix(p,'#082737',.38))};
 const norm=normalize(s.ultra),brand={placement:'both',...norm.brand,team,initials:true,frame:mix(night,a,.25)};
 for(const k of ['frame','placement','mark','initials','team'])if(locked(s,'brand.'+k)&&norm.brand?.[k]!==undefined)brand[k]=norm.brand[k];
 const ads={...norm.ads,mode:locked(s,'ads.mode')?norm.ads?.mode||'team':'team'};
 const vis={...norm.vision,ribbon:locked(s,'vision.ribbon')?!!norm.vision?.ribbon:true};
 const out=put(s,normalize({...s.ultra,brand,ads,vision:vis}));
 for(const [k,val] of Object.entries(palette))if(!locked(s,k))out[k]=val;
 if(s.ultra?.benches){
  out.ultra.benches={...s.ultra.benches};
  for(const [z,q] of Object.entries(s.ultra.benches)){
   if(q&&!locked(s,'benches.'+z+'.color')&&!locked(s,'dugoutColor'))out.ultra.benches[z]={...q,color:out.dugoutColor};
  }
 }
 if(s.ultra?.sections){
  out.ultra.sections={...s.ultra.sections};
  for(const [z,section] of Object.entries(out.ultra.sections)){
   if(!section||locked(s,'sections.'+z+'.color')||locked(s,'seatColor'))continue;
   out.ultra.sections[z]={...section,...(!locked(s,'sections.'+z+'.accent')&&!locked(s,'railColor')?{accent:out.railColor}:{}),color:['lf','rf'].includes(z)?mix(out.seatColor,night,.28):out.seatColor};
  }
 }
 return out;
}
// Snapshot generated copy when fixing a face, so even a future club rename is harmless.
function resolve(s,id,previous=''){
 const {brand,ads}=s.ultra||{},z=zoneOf(id),n=slots.indexOf(id);
 if(n<0||!ads)return {mode:'off'};
 const custom=ads.faces?.[id]||ads.zones?.[z]||{},team=brand?.team||teamShape({name:s.name,color:s.adColor,mark:s.adText==='NIGHTBALL'?'NB':''});
 const q={mode:custom.mode||ads.mode,style:custom.style||ads.style||'auto',lock:!!custom.lock};
 if(q.mode==='minimal')q.mode=['home:0','lf:0','rf:1','first:0','third:0'].includes(id)?'team':'off';
 if(q.mode==='off')return q;
 q.bg=hex(custom.bg,n%2?batSafe(s.adColor):batSafe(mix(team.primary,'#102339',.27)));
 if(q.mode==='blank')return q;
 if(q.mode==='real'){q.idx=custom.idx??n%originals.length;q.text='NIGHTBALL';return q;}
 const labels=brand?.team?[team.name,team.short,s.name,s.adText,'NIGHTBALL'].filter(Boolean):[s.name,s.adText||'NIGHTBALL','PLAY BALL','NIGHTBALL'];
 q.text=custom.text||(q.mode==='custom'?(custom.mode?s.adText:ads.text||s.adText):labels[n%labels.length])||s.name;
 if(q.mode==='custom')q.image=custom.mode?custom.image||'':ads.image||'';
 else{
  if(!custom.text&&q.text===previous)q.text=labels.find(x=>x!==previous)||'PLAY BALL';
  if(custom.logo||(!custom.text&&(n%3===0||z==='field')))q.logo=logo(custom.logo||team.logo);
  if(custom.image||(!custom.text&&z==='field'&&brand?.mark))q.image=custom.image||brand.mark;
 }
 return q;
}
function designs(s){
 const copy={};let prev='';
 for(const id of slots){
  const q=resolve(s,id,prev),neighbor=copy[zoneOf(id)+':0'];
  // Never replace a deliberately fixed face. Alternate repeated bulk artwork
  // with quieter club copy rather than stretching one raster across seams.
  if(neighbor&&q.mode==='custom'&&neighbor.mode==='custom'&&(q.image||q.text)===(neighbor.image||neighbor.text)){
   const target=!q.lock?q:!neighbor.lock?neighbor:null;
   if(target){
    target.mode='team';delete target.image;
    target.text=[s.ultra?.brand?.team?.short,s.name,'NIGHTBALL','PLAY BALL'].find(t=>t&&t!==q.text);
   }
  }
  copy[id]=q;prev=q.text||'';
 }
 return copy;
}
function editAd(s,scope,mode,values={}){
 const ads=normalize({ads:s.ultra?.ads||{}}).ads;
 const q=faceShape({...values,mode});
 if(scope==='all'){
  Object.assign(ads,{mode:q.mode,text:q.text||'',image:q.image||'',style:q.style||'auto',zones:{}});
  for(const [id,f] of Object.entries(ads.faces))if(!f.lock)delete ads.faces[id];
 }else if(slots.includes(scope)){
  ads.faces[scope]={...q,lock:true};
 }else if(Object.hasOwn(counts,scope)){
  ads.zones[scope]=q;
  for(const [id,f] of Object.entries(ads.faces))if(zoneOf(id)===scope&&!f.lock)delete ads.faces[id];
 }
 return put(s,{ads});
}
function toggleFace(s,id){
 const ads=normalize({ads:s.ultra?.ads||{}}).ads;
 if(!slots.includes(id))return s;
 if(ads.faces[id]?.lock)ads.faces[id]={...ads.faces[id],lock:false};
 else ads.faces[id]=faceShape({...designs(put(s,{ads}))[id],lock:true});
 return put(s,{ads});
}
function swap(s,x,y){
 if(x===y||![x,y].every(id=>slots.includes(id)))return s;
 const ads=normalize({ads:s.ultra?.ads||{}}).ads;
 if(ads.faces[y]?.lock)return s;
 const design=designs(put(s,{ads}));
 ads.faces[x]=faceShape({...design[y],lock:true});
 ads.faces[y]=faceShape({...design[x],lock:true});
 return put(s,{ads});
}
function seatInk(s){
 const b=s.ultra?.brand;
 if(!b?.initials||!W.document)return ()=>null;
 const c=document.createElement('canvas');c.width=32;c.height=20;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 if(!ctx)return ()=>null;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 19px sans-serif';
 ctx.fillText(Array.from(b.team?.short||'NB').slice(0,2).join(''),16,11,29);
 const pixels=ctx.getImageData(0,0,32,20).data;
 const color=contrast(b.team?.accent,s.seatColor)>2.25?b.team.accent:readable(s.seatColor);
 return (u,v)=>u>=0&&v>=0&&u<1&&v<1&&pixels[4*(Math.floor(u*32)+32*Math.floor(v*20))+3]>95?color:null;
}


// Self-contained, scoped panels. Drafting a label never dirties the park until Apply.
const E=()=>W.NightParkEvents;
const btn=(key,label,css='')=>'<button type="button" class="'+css+'" data-nb-do="'+key+'">'+escape(label)+'</button>';
const label=(t,inside)=>'<label class="nb-field"><span>'+escape(t)+'</span>'+inside+'</label>';
const textBox=(k,t,val,n=40)=>label(t,'<input type="text" maxlength="'+n+'" data-nb="'+k+'" value="'+escape(val)+'">');
const num=(k,t,v,min,max,step=1)=>label(t,'<input type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'" data-nb="'+k+'" value="'+escape(v)+'">');
const colorBox=(k,t,v)=>label(t,'<input type="color" data-nb="'+k+'" value="'+hex(v)+'">');
const select=(key,t,options,value)=>label(t,'<select data-nb="'+key+'">'+Object.entries(options).map(([k,n])=>'<option value="'+escape(k)+'"'+(k===String(value)?' selected':'')+'>'+escape(n)+'</option>').join('')+'</select>');
const check=(k,t,v)=>'<label class="nb-check"><input type="checkbox" data-nb="'+k+'" '+(v?'checked':'')+'><span>'+escape(t)+'</span></label>';
const group=(...html)=>'<div class="nb-grid">'+html.join('')+'</div>';
const note=t=>'<p class="nb-note">'+escape(t)+'</p>';
const upload=(k,t,audio=false)=>'<label class="nb-upload"><input type="file" data-nb="'+k+'" accept="'+(audio?'audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/webm':'image/png,image/jpeg,image/webp')+'">'+escape(t)+'</label>';
const hint=t=>'<div class="nb-hint">'+escape(t)+'</div>';
function clubs(o){
 const list=Array.isArray(o.teams)?o.teams:W.NightTeams?.all||[];
 return [o.team,...list].filter(Boolean);
}
function chips(s){
 const wall=contrast(s.wallColor),eye=contrast(s.eyeColor);
 return '<div class="nb-strip">'+Object.entries(parts).map(([k,v])=>'<span style="background:'+hex(s[k])+';color:'+readable(s[k])+'">'+v+(locked(s,k)?' ✓':'')+'</span>').join('')+'</div>'+
 hint('白球との明暗差　壁 '+wall.toFixed(1)+' : 1 ／ 中堅 '+eye.toFixed(1)+' : 1')+
 (wall<4.5||eye<5?btn('safe','白球を見やすく調整'):'');
}
function brandPanel(s,o){
 const list=clubs(o),u=normalize(s.ultra),b=u.brand||normalize({brand:{team:list[0],initials:false,placement:'off'}}).brand,t=b.team;
 return '<h4>本拠地カラー</h4>'+select('club','チーム',Object.fromEntries(list.map((v,i)=>[i,(i===0&&o.team?'現在の編成 ／ ':'')+v.name])),0)+
  btn('team','本拠地に反映','nb-main')+
  note('客席・フェンス・手すり・ベンチ・外枠・芝・LED帯・看板に展開。✓ は固定色。')+
  chips(s)+
  '<h4>配色と略称</h4>'+group(colorBox('primary','主色',t.primary),colorBox('accent','差し色',t.accent),textBox('short','座席の文字',t.short,8),colorBox('frame','ビジョン枠',b.frame))+
  btn('palette','この配色を反映')+check('initials','客席に頭文字を描く',b.initials)+
  '<h4>芝のマーク</h4>'+select('placement','配置',{off:'なし',both:'左右の外野',left:'左翼',right:'右翼',home:'ホーム後方',foul:'ファウルゾーン両側'},b.placement)+
  textBox('word','表示文字（空欄でチームマーク）',b.word,16)+group(num('scale','倍率',b.scale,.5,1.6,.1),num('angle','向き °',b.angle,-180,180))+
  upload('mark',b.mark?'画像を変更':'画像を選ぶ')+(b.mark?btn('clearMark','画像を外す'):'')+
  note('画像がない場合は略称を使用。狭い場所では縮小・非表示。入力した文字を画像より優先します。');
}
const slotLabel=id=>names[zoneOf(id)]+' '+(1+Number(id.split(':')[1]));
function adsPanel(s,o){
 const u=normalize(s.ultra),ads=u.ads||normalize({ads:{}}).ads;
 const scope=pick(o.scope,['all',...Object.keys(counts),...slots],Object.hasOwn(counts,o.zone)?o.zone:'all');
 const z=zoneOf(scope),single=slots.includes(scope),id=single?scope:z+':0';
 const data=designs(put(s,{ads})),q=single?data[scope]:ads.zones[scope]||ads;
 const fixed=slots.filter(key=>data[key]?.lock).length;
 const choices=Object.fromEntries(slots.filter(k=>k!==id&&!data[k].lock).map(k=>[k,slotLabel(k)]));
 return '<h4>広告の配置</h4>'+
 (!u.ads?hint('従来の表示を維持中。「配置を反映」で新方式に切り替えます。'):'')+
 select('zone','範囲',names,z)+
 (z!=='all'?select('scope','対象',Object.fromEntries([[z,'区画全体'],...slots.filter(k=>zoneOf(k)===z).map(k=>[k,slotLabel(k)+(data[k].lock?' ・固定':'')])]),scope):'')+
 select('mode','原稿',single?{...modes,blank:'無地'}:modes,q.mode)+
 '<div class="nb-custom"'+(q.mode==='custom'?'':' hidden')+'>'+textBox('copy','広告文',q.mode==='custom'?q.text||s.adText:s.adText)+
 upload('image',q.image?'画像を差し替えて反映':'画像を選んで反映')+(q.image?btn('noImage','画像を外して文字にする'):'')+'</div>'+
 (single?'<div class="nb-original"'+(q.mode==='real'?'':' hidden')+'>'+select('idx','既存の文字看板',Object.fromEntries(originals.map(([name],i)=>[i,name])),q.idx??slots.indexOf(id)%originals.length)+'</div>':'')+
 select('style','組み方',{auto:'おまかせ',white:'白抜き文字',color:'カラー',vertical:'縦組み文字'},q.style)+
 btn('ads',single?'この面に反映・固定':'配置を反映','nb-main')+
 note('固定 '+fixed+' 面。固定面は一括変更から除外。同じ区画では重複する一括原稿をチームの文字と交互に配置。距離・中堅の無地部分・扉・通路を優先し、収まらない面は保留します。')+
 (single?group(btn('lock',q.lock?'固定を解除':'この面を固定'),btn('delete','表面を撤去'))+
 (Object.keys(choices).length?select('moveTo','交換先（固定面を除く）',choices)+btn('swap','２面の原稿を交換・固定'):''):'')+
 '<details><summary>実在広告の出典</summary>'+note('v396 東京ドーム用の公開文字看板（boards.webp）から選択。登録ロゴの複製ではなく、スポンサー契約を示すものでもありません。')+'</details>';
}
function visionPanel(s){
 const v=normalize({vision:s.ultra?.vision||{}}).vision;
 return '<h4>メインビジョン</h4>'+group(btn('wide','ワイドにする'),btn('classic','クラシック'))+
  group(select('boardPosition','位置',{left:'左中間',center:'中堅',right:'右中間'},s.boardPosition),select('boardStyle','表示',{digital:'デジタル',classic:'クラシック'},s.boardStyle),
  num('boardWidth','幅 m',s.boardWidth,8,60),num('boardHeight','高さ m',s.boardHeight,4,24),num('boardElevation','中心の高さ m',s.boardElevation,4,35))+
  note('スタンドに隠れないよう中心の高さを自動補正。試合時はスコアと選手情報を各画面で共有します。')+
  check('clock','時計をつける',v.clock)+check('ribbon','客席前にLED帯を設置',v.ribbon)+
  '<h4>サブビジョン</h4>'+select('aux','配置',{off:'なし',left:'左',right:'右',both:'左右'},v.aux)+
  group(...['left','right'].flatMap(side=>{const l=side==='left'?'左':'右';return [num(side+'Scale',l+' 倍率',v[side+'Scale'],.5,1.65,.05),num(side+'Offset',l+' 高さ加算 m',v[side+'Offset'],0,10)];}))+
  note('主画面の位置と幅に応じて左右に退避。屋根に収まらない場合は小さくします。');
}
function eventsPanel(s,o){
 const ev=E(),e=ev.normalize(s.ultra?.events||{preset:'off'}),k=pick(o.kind,ev.kinds,'hr'),q=e[k];
 const songs={off:'なし',...Object.fromEntries(ev.tracks().map(t=>[t.id,t.name]))};
 if(local(q.track))songs[q.track]='端末の音源 ・'+q.track.slice(3,9);
 return '<h4>場内演出</h4>'+select('preset','演出セット',{off:'なし',subtle:'控えめ',festive:'華やか'},e.preset)+
 (e.preset==='off'?note('セットを選ぶと、映像・照明・音を場面別に編集できます。'):
  select('event','場面',ev.labels,k)+group(check('board','画面の縁',q.board),check('ribbon','LED帯',q.ribbon),check('lights','場内灯',q.lights),
  k==='hr'?check('fireworks','花火',q.fireworks):'')+
  (k==='hr'?hint(ev.indoor(s)?'閉鎖中は花火を外枠と場内灯に変更します。':'屋外の花火は本塁打の確定後だけ点灯します。'):'')+
  select('track','この場面の曲',songs,q.track)+upload('song','端末から曲を選ぶ',true)+
  group(btn('play','映像と音を試す','nb-main'),btn('stop','停止'))+
  '<h4>全場面共通</h4>'+label('球場BGM音量　'+e.volume+'%','<input type="range" min="0" max="100" data-nb="volume" value="'+e.volume+'">')+
  check('homeOnly','得点と本塁打はホームの攻撃時のみ',e.homeOnly)+
  note('本体のミュート・音量にも連動。控えめ・華やかを切り替えると場面ごとの設定を入れ替えます。'));
}
const view={};
function panel(spec,options={}){
 const o={...options},sec=o.section||'brand';
 if(sec==='ads'){
  const origin=slots.includes(o.slot)?o.slot:o.zone||'all';
  if(origin!==view.zone||view.section!==sec)view.scope=origin;
  view.zone=origin;o.scope=view.scope;
 }
 view.section=sec;
 if(sec==='events')o.kind=view.kind||'hr';
 const body=sec==='ads'?adsPanel(spec,o):sec==='vision'?visionPanel(spec):sec==='events'?eventsPanel(spec,o):brandPanel(spec,o);
 return '<div class="nb-tools" data-nb-panel="'+escape(sec)+'">'+body+'<p class="nb-note" data-nb-status role="status"></p></div>';
}
function bind(container,o){
 const el=container?.querySelector('.nb-tools')||(container?.matches?.('.nb-tools')?container:null);
 if(!el)return ()=>{};
 let alive=true,ticket=0;
 const sec=el.dataset.nbPanel,fetch=k=>el.querySelector('[data-nb="'+k+'"]'),val=k=>fetch(k)?.value,notify=t=>{if(alive)el.querySelector('[data-nb-status]').textContent=t;};
 const refresh=()=>{
  const spec=o.getSpec();
  el.innerHTML=(sec==='ads'?adsPanel(spec,{scope:view.scope}):eventsPanel(spec,{kind:view.kind}))+'<p class="nb-note" data-nb-status role="status"></p>';
  loadSongs();
 };
 const kind=()=>pick(val('event'),E()?.kinds||[],'hr');
 const boardKeys=['boardPosition','boardStyle','boardWidth','boardHeight','boardElevation'];
 function loadSongs(){
  const box=fetch('track');
  if(box)E().imported().then(list=>{
   if(!alive||!el.contains(box))return;
   for(const item of list)box.add(new Option('楽曲庫 ／ '+item.name,item.id));
  });
 }
 loadSongs();
 const stop=()=>{++ticket;E()?.stopPreview();o.previewEvent?.('stop');};
 const redraw=(s,next,key,title)=>{
  const out=put(s,normalize({...s.ultra,[key]:next}));
  o.commit(out,title);
 };
 async function execute(ev){
  const input=ev.target.closest?.('[data-nb],[data-nb-do]');
  if(!input||!el.contains(input)||(ev.type==='click')!==input.hasAttribute('data-nb-do'))return;
  const a=input.dataset.nb||input.dataset.nbDo,s=o.getSpec(),u=normalize(s.ultra),value=input.type==='checkbox'?input.checked:['number','range'].includes(input.type)?+input.value:input.value;
  if(input.type==='number'&&(input.value===''||!Number.isFinite(value)))return;
  const id=++ticket;
  const commit=(next,t)=>{if(alive&&id===ticket)o.commit(next,t);};
  const stale=()=>!alive||id!==ticket;
  try{
   if(sec==='events'){
    const k=kind(),e=E().normalize(u.events||{preset:'off'});
    if(a==='stop'){stop();notify('停止しました。');return;}
    if(a==='play'){
     o.previewEvent?.(k);
     const status=await E().preview(s,k);
     if(!stale())notify(({silent:'映像のみ。曲・ミュート・音量を確認してください。',playing:'試聴中（最大12秒）',fallback:'素材がないためマーチで代用します。',cancelled:'停止しました。',unavailable:'音源を再生できません。'})[status]);
     return;
    }
    E().stopPreview();o.previewEvent?.('stop');
    if(a==='event'){view.kind=value;refresh();return;}
    if(a==='preset'){
     const full=E().normalize({preset:value,volume:e.volume,homeOnly:e.homeOnly});
     redraw(s,full,'events','演出セット');return;
    }
    if(a==='track'&&value.startsWith('user:')||a==='song'){
     if(a==='song'&&!input.files?.length)return;
     notify('曲を確認しています…');
     e[k].track=(await E().importSong(a==='song'?input.files[0]:value)).id;
     if(stale())return;
    }else if(['volume','homeOnly'].includes(a))e[a]=value;
    else e[k][a]=value;
    redraw(s,e,'events',E().labels[k]+'の演出');return;
   }
   if(sec==='ads'){
    const scope=val('scope')||val('zone'),mode=val('mode');
    if(a==='zone'||a==='scope'){view.scope=value;refresh();return;}
    if(a==='mode'){
     el.querySelector('.nb-custom').hidden=value!=='custom';
     const real=el.querySelector('.nb-original');if(real)real.hidden=value!=='real';return;
    }
    if(a==='lock'){commit(toggleFace(s,scope),'広告の固定');return;}
    if(a==='swap'){commit(swap(s,scope,val('moveTo')),'広告の入れ替え');return;}
    if(a==='delete'){commit(editAd(s,scope,'off'),'広告を撤去');return;}
    if(!['ads','image','noImage'].includes(a))return;
    const prev=slots.includes(scope)?designs(s)[scope]:u.ads?.zones[scope]||u.ads;
    const form={style:val('style')};
    if(mode==='custom'){
     form.text=clean(val('copy'));
     if(a==='image'){
      if(!input.files?.length)return;
      notify('画像を確認しています…');form.image=(await W.NightStadiumData.putAsset(input.files[0])).id;
     }else if(a!=='noImage')form.image=prev?.image;
    }else if(mode==='real'&&val('idx')!=null)form.idx=Number(val('idx'));
    commit(editAd(s,scope,mode,form),'広告 ／ '+(names[scope]||slotLabel(scope)));return;
   }
   if(sec==='vision'){
    let v=u.vision||{},out={...s};
    if(a==='wide'||a==='classic'){
     const data=a==='wide'?{boardStyle:'digital',boardWidth:47,boardHeight:12}:{boardStyle:'classic',boardWidth:31,boardHeight:14};
     for(const [key,n] of Object.entries(data))if(!locked(s,key))out[key]=n;
     if(!locked(s,'vision.clock'))v.clock=a==='classic';
    }else if(boardKeys.includes(a))out[a]=value;
    else v[a]=value;
    redraw(out,v,'vision','ビジョン');return;
   }
   const list=clubs(o),b=u.brand||normalize({brand:{team:list[0],placement:'off'}}).brand;
   if(a==='team'){
    const t=list[Number(val('club'))];if(t){o.onTeam?.(t);commit(applyTeam(s,t),'本拠地 ／ '+clean(t.name));}else notify('チームを選択してください。');return;
   }
   if(a==='palette'){
    const next=applyTeam(s,{...b.team,primary:val('primary'),accent:val('accent'),short:clean(val('short'),8)});
    if(!locked(s,'brand.frame'))next.ultra.brand.frame=hex(val('frame'));
    commit(next,'手動配色');return;
   }
   if(a==='safe'){
    const out={...s};for(const key of ['wallColor','eyeColor'])if(!locked(s,key))out[key]=batSafe(s[key],key==='eyeColor'?8:6);
    commit(out,'白球の明暗差を調整');return;
   }
   if(a==='mark'){
    if(!input.files?.length)return;
    notify('画像を確認しています…');b.mark=(await W.NightStadiumData.putAsset(input.files[0])).id;
    if(stale())return;
    if(b.placement==='off')b.placement='both';b.word='';
   }else if(a==='clearMark')b.mark='';
   else if(['word','scale','angle','placement','initials'].includes(a))b[a]=value;
   else return;
   redraw(s,b,'brand','グラウンドと座席');
  }catch(err){if(!stale())notify(clean(err?.message,110)||'素材を読み込めません。形式とサイズを確認してください。');}
 }
 el.addEventListener('change',execute);el.addEventListener('click',execute);
 return ()=>{alive=false;++ticket;if(sec==='events')stop();el.removeEventListener('change',execute);el.removeEventListener('click',execute);};
}


// ---- Print geometry. Coordinates follow the live game's +Z centre, +X first.
const radial=(a,r,h)=>[sin(a)*r,h,cos(a)*r];
const move=(pt,x,y,z,a)=>[pt[0]+x*cos(a)+z*sin(a),pt[1]+y,pt[2]-x*sin(a)+z*cos(a)];
const dist=(x,y)=>Math.hypot(x[0]-y[0],x[2]-y[2]);
const sidePoint=(d,along,off,y)=>[d*(along+off)/Math.SQRT2,y,(along-off)/Math.SQRT2];
function surfaces(p,env){
 const s=p.customSpec,{stand,benches,board,boundary}=env,u=normalize(s.ultra);
 const list=[],cuts=[],layouts=designs({...s,ultra:u});
 const wall=a=>W.NightPlayers.wallDistance(p,a),height=a=>W.NightPlayers.fenceHeight(p,a),K=PI/4;
 const room=(a,pt)=>p.roofProfile?W.NightPlayers.roofSurface(p,pt[0],pt[2])-.6:Infinity;
 function add(id,xs,h,opt={}){
  const q=opt.q||layouts[id];
  if(!q||q.mode==='off')return;
  const lengths=[0];for(let i=1;i<xs.length;i++)lengths.push(lengths[i-1]+dist(xs[i-1],xs[i]));
  const w=lengths.at(-1);
  if(h<.22||w<.9||!Number.isFinite(w*h)||xs.some(pt=>!pt.every(Number.isFinite))){cuts.push(id);return;}
  list.push({id,q,section:zoneOf(id),xs,lengths,w,h,...opt});
 }
 function flat(id,o,w,h,a,opt){add(id,[move(o,-w/2,0,0,a),move(o,w/2,0,0,a)],h,opt);}
 function strip(id,a,b,n,path,h,opt){
  if(b<=a){cuts.push(id);return;}
  const pts=Array.from({length:n+1},(_,i)=>path(a+(b-a)*i/n));
  add(id,pts,h,opt);
 }
 const mascot=!!W.NightStadium?.mochi?.(p);
 for(const dir of [-1,1]){
  const side=dir<0?'third':'first',ix=dir<0?'0':'1',of=dir<0?'lf':'rf',gap=dir<0?'lc':'rc';
  if(u.ads){
   // Leave an unprinted margin around each of the nine distance plates,
   // the two poles and the projected width of the centre-field eye.
   const d=i=>K*i/4,edge=i=>Math.atan2(2.5,wall(dir*d(i)));
   const mark=(id,l,r)=>{
    const a=dir<0?-r:l,b=dir<0?-l:r,n=Math.max(3,Math.ceil((b-a)*85));
    if(!(b>a)){cuts.push(id);return;}
    const minR=Math.min(...Array.from({length:n+1},(_,i)=>wall(a+(b-a)*i/n)));
    if(minR*sin(Math.min(Math.abs(a),Math.abs(b)))<s.eyeWidth/2+1){cuts.push(id);return;}
    const mh=Math.min(...Array.from({length:n+1},(_,i)=>height(a+(b-a)*i/n))),h=Math.min(3.3,.71*mh);
    strip(id,a,b,n,t=>radial(t,wall(t)-.105,mh*.493),h);
   };
   const start=Math.max(.045,Math.asin(Math.min(1,(s.eyeWidth/2+1.4)/Math.min(wall(0),wall(dir*d(1))))));
   mark('cf:'+ix,start,d(1)-edge(1));
   mark(gap+':'+(1-ix),d(1)+edge(1),d(1.5)-.006);
   mark(gap+':'+ix,d(1.5)+.006,d(2)-edge(2));
   mark(of+':'+(1-ix),d(2)+edge(2),d(3)-edge(3));
   mark(of+':'+ix,d(3)+edge(3),d(4)-edge(4));
   const ab=PI-dir*.314,ss=mascot?Math.min(2,s.wallHeight):2;
   strip('home:'+ix,ab-.172,ab+.172,6,a=>radial(a,boundary(Math.atan2(sin(a),cos(a)))-.075,ss*.495),ss*.70);
   const bench=benches?.[side],roof=s.ultra.benches?.[side]?.roof!==false;
   if(bench){
    const pt=sidePoint(dir,17,bench.offset-(roof?1.462:1.24),roof?2.23:.46);
    flat((dir<0?'dug3':'dug1')+':0',pt,Math.max(2,bench.size-(roof?0:2.3)),roof?.335:.64,dir*3*K);
   }
   const sideWidth=wall(dir*K);
   for(let n=0;n<2;n++){
    const lo=(s.ultra.benches?.[side]?.bullpen||s.bullpen)==='inside'?47.6:32;
    const w=Math.min(15,(sideWidth-lo-2.1)/2-.62),a=lo+(w+.6)*n+w/2;
    const id=side+':'+(dir<0?n:1-n);
    if(mascot){
     const mid=dir*(K+.23+.19*n);
     strip(id,mid-.072,mid+.072,6,t=>radial(t,boundary(t)-.11,ss*.5),ss*.69);
    }else if(w>.9)flat(id,sidePoint(dir,a,s.foulWidth-.056,1.02),w,1.42,dir*3*K);
    else cuts.push(id);
   }
   // Long roofline panels are anchored to the rear parapet, not the live board.
   for(const [z,delta,size,depth] of [['upper',.94,9,1.62],['large',.682,13,3.20]]){
    const a=dir*delta,r=stand(a),nr=Math.max(r.radius,1),angle=Math.atan2(size/2+1,nr);
    if(r.height<=0||Math.abs(a-board.angle)<angle+Math.atan2(board.width/2+2,dist(board.pos,[0,0,0]))){cuts.push(z+':'+ix);continue;}
    const pos=radial(a,nr,r.height+.70);
    const h=Math.min(depth,room(a,pos)-pos[1]);
    if(h<.48){cuts.push(z+':'+ix);continue;}
    flat(z+':'+ix,move(pos,0,h/2,0,a),size,h,a,{support:true});
   }
   // Two broad turf impressions clear of foul lines, bases, mound and logo sites.
   const a=dir*.57,r=Math.min(.75*wall(a),66);
   if(r>=42&&wall(a)-r>s.trackWidth+4&&!mascot)flat('field:'+ix,radial(a,r,.055),Math.min(10,r*.165),3.1,dir*.23,{ground:true});
   else cuts.push('field:'+ix);
  }
  const rid='ribbon:'+ix,show=u.vision?.ribbon;
  if(show||u.ads&&layouts[rid]?.mode!=='off'){
   const q=show&&(!u.ads||layouts[rid].mode==='off')?{mode:'blank',bg:batSafe(s.adColor)}:layouts[rid];
   // Stay within a single deck, interrupted before each step in the profile.
   const a=dir*.347,front=stand(a);
   if(front.height>0&&front.frontHeight-height(a)>.85){
    strip(rid,a-.132,a+.132,16,t=>radial(t,stand(t).frontRadius-.13,front.frontHeight-.78),.78,{q,led:true});
   }else if(front.height>0){
    // Low OF rows: put LED on the back parapet rather than behind the fence.
    strip(rid,a-.13,a+.13,16,t=>radial(t,stand(t).radius-.26,front.height+.35),.61,{q,led:true});
   }else cuts.push(rid);
  }
 }
 const b=u.brand;
 if(b&&b.placement!=='off'&&!mascot){
  const k=b.placement;
  for(const f of k==='home'?[0]:k==='left'?[-1]:k==='right'?[1]:[-1,1]){
   const a=f*.265,fa=k==='foul',hw=k==='home';
   const room=hw?s.foulWidth-5.7:fa?Math.min(7,s.foulWidth-1.35):wall(a)-s.trackWidth-43;
   const size=Math.min((hw?5.2:fa?6:12)*b.scale,room*.76);
   if(size<1.25){cuts.push('mark:'+f);continue;}
   const o=hw?[0,.059,-(s.foulWidth+4.3)/2]:fa?sidePoint(f,30.22,Math.min(6,s.foulWidth/2),.059):radial(a,44+room*.54,.059);
   flat('mark:'+f,o,size,size,b.angle*PI/180+(fa?f*K:0),{ground:true,crest:true,
    q:{mode:'team',bg:batSafe(b.team.primary),text:b.word||b.team.short,logo:b.word?'':b.team.logo,image:b.word?'':b.mark}});
  }
 }
 return {list,cuts};
}
function paintCell(c,x,y,w,h,q,ratio,team,img,crest=false,ground=false){
 c.save();c.translate(x,y);c.clearRect(0,0,w,h);c.beginPath();c.rect(0,0,w,h);c.clip();
 // Draw in physical proportions before mapping to a rectangular atlas cell.
 const H=112,Wd=H*ratio;c.scale(w/Wd,h/H);
 const colorful=q.style==='color',base=hex(q.bg),accent=colorful?team.accent:mix(team.accent,'#ffffff',.25);
 const letter=contrast(base,accent)>3&&colorful?accent:readable(base);
 if(!crest&&!ground){c.fillStyle=base;c.fillRect(0,0,Wd,H);}
 if(q.mode==='blank'){c.restore();return;}
 let left=Wd*.045,right=Wd*.955;
 const title=clean(q.text)||team.short;
 const imageOnly=q.mode==='real'||q.mode==='custom'||crest;
 if(img){
  const [,sx,sy,sw,sh]=q.mode==='real'?originals[q.idx]:[null,0,0,img.naturalWidth||img.width,img.naturalHeight||img.height];
  const wmax=imageOnly?Wd*.94:Math.min(H*1.3,Wd*.31),sc=Math.min(wmax/sw,H*.92/sh),dw=sw*sc,dh=sh*sc;
  const mx=imageOnly?(Wd-dw)/2:left;
  c.drawImage(img,sx,sy,sw,sh,mx,(H-dh)/2,dw,dh);
  if(imageOnly){c.restore();return;}
  left+=dw+Math.min(18,Wd*.045);
 }
 if(crest&&!img){
  c.fillStyle=base;c.beginPath();c.arc(Wd/2,56,52,0,2*PI);c.fill();
  c.lineWidth=3;c.strokeStyle=accent;c.stroke();left=Wd*.11;right=Wd*.89;
 }
 const tall=q.style==='vertical'||q.style==='auto'&&ratio<1.35;
 const chars=Array.from(title),size=tall?Math.min(68,99/chars.length,Wd*.8):crest?53:68;
 c.fillStyle=ground&&!crest?'#f1f7dc':q.style==='white'?'#ffffff':letter;c.textAlign='center';c.textBaseline='middle';
 c.font='900 '+size+'px system-ui,sans-serif';
 if(tall&&!crest)chars.forEach((t,i)=>c.fillText(t,(right+left)/2,H/2+(i-(chars.length-1)/2)*size,right-left));
 else{
  if(!crest&&!ground&&ratio>4.5&&q.style!=='white'){
   c.fillStyle=accent;c.fillRect(8,10,6,92);c.fillRect(Wd-14,10,6,92);c.fillStyle=letter;
  }
  c.fillText(title,(right+left)/2,54,right-left);
 }
 c.restore();
}


function mount(T,group,p,env={}){
 if(!p?.custom||!p.customSpec?.ultra||!env.board)return null;
 const s=p.customSpec,u=normalize(s.ultra),team=u.brand?.team||teamShape({name:s.name,color:s.adColor,mark:s.adText==='NIGHTBALL'?'NB':''});
 const board=env.board,boardDepth=-.78,v=u.vision||{},brand=hex(u.brand?.frame,s.boardStyle==='classic'?'#504630':'#153251');
 const root=new T.Group();root.name='Studio · identity & displays';group.add(root);
 const textures=new Set(),materials=new Set(),geometries=new Set(),loading=new Map(),animation=[],report={mounted:[],suppressed:[],images:[],aux:[]};
 let dead=false,raf=0,event=null;
 function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw?.(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;textures.add(t);return t;
 }
 function material(opts){const m=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,...opts});materials.add(m);return m;}
 function mesh(name,geo,mat,data={}){
  geometries.add(geo);const m=new T.Mesh(geo,mat);m.name=name;m.userData={kind:'board',section:'cf',...data};root.add(m);return m;
 }
 function plane(name,o,angle,w,h,mat,data){
  const m=mesh(name,new T.PlaneGeometry(w,h),mat,data);m.position.set(...o);m.rotation.y=angle;return m;
 }
 const frameMaterial=material({color:brand});
 function frame(pt,a,w,h,thick=.48){
  const m=mesh('Studio · housing',new T.BoxGeometry(w,h,thick),frameMaterial);
  m.position.set(...pt);m.rotation.y=a;return m;
 }
 function redraw(){
  if(dead)return;
  let scene=root;while(scene.parent)scene=scene.parent;
  scene.userData.staticRevision=(scene.userData.staticRevision||0)+1;env.onArtReady?.();
 }
 // Only these two project-relative sources and validated, origin-private
 // raster blobs are loadable. One in-flight request per unique artwork.
 function art(key){
  if(loading.has(key))return loading.get(key);
  const pending=(async()=>{
   if(local(key)){
    const blob=await W.NightStadiumData?.asset?.(key);
    if(dead||!blob||!/^image\/(png|jpeg|webp)$/.test(blob.type))return null;
    if(W.createImageBitmap){
     const bitmap=await createImageBitmap(blob);
     if(dead){bitmap.close();return null;}
     return bitmap;
    }
    const url=URL.createObjectURL(blob);try{return await decode(url);}finally{URL.revokeObjectURL(url);}
   }
   if(key===realId)return decode(realId);
   if(!logo(key))return null;
   if(leagueFiles.includes(key))return decode('./assets/'+key.slice(0,3)+'/'+key);
   return decode('./assets/clubs/'+(key==='momonga.png'?'momonga.webp':key==='monkeys.png'?'monkeys-thumb-v383.webp':key));
  })().catch(()=>null);
  loading.set(key,pending);return pending;
 }
 function decode(src){
  return new Promise(resolve=>{
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;
  });
 }
 function signs(){
  const {list,cuts}=surfaces(p,env);report.suppressed=cuts;
  if(!list.length)return;
  // x4 cells/row, 4px gutters and canvas mipmaps shared by every section.
  const C=384,H=132,cols=Math.min(4,list.length),W0=C*cols,H0=H*Math.ceil(list.length/cols),gap=4;
  const atlas=texture(W0,H0),c=atlas.image.getContext('2d');
  const wall=material({map:atlas,side:T.BackSide}),field=material({map:atlas,transparent:true,depthWrite:false,opacity:.57});
  const queue=new Map(),sets=new Map();
  for(let index=0;index<list.length;index++){
   const q=list[index],{id,w,h,xs,lengths,ground,crest,section}=q,x=index%cols*C+gap,y=Math.floor(index/cols)*H+gap;
   const key=q.q.mode==='real'?realId:q.q.image||q.q.logo;
   const ink=img=>paintCell(c,x,y,C-gap*2,H-gap*2,q.q,w/h,team,img,crest,ground);
   ink(null);
   if(key){if(!queue.has(key))queue.set(key,[]);queue.get(key).push(ink);}
   if(q.support)frame(move(xs[0],w/2,0,.135,Math.atan2(xs[0][2]-xs[1][2],xs[1][0]-xs[0][0])),Math.atan2(xs[0][2]-xs[1][2],xs[1][0]-xs[0][0]),w+.19,h+.2,.22);
   const zone=section==='mark'?'field':section;
   if(!sets.has(zone))sets.set(zone,{pos:[],uv:[],indices:[],ranges:[],ground});
   const set=sets.get(zone),base=set.pos.length/3;
   const a=Math.atan2(xs[0][2]-xs.at(-1)[2],xs.at(-1)[0]-xs[0][0]);
   const start=set.indices.length;
   for(let j=0;j<xs.length;j++){
    for(let up=0;up<2;up++){
     const d=(up-.5)*h,point=ground?move(xs[j],0,0,d,a):move(xs[j],0,d,0,a);
     set.pos.push(...point);
     set.uv.push((x+1+(C-gap*2-2)*lengths[j]/w)/W0,1-(y+1+(H-gap*2-2)*(1-up))/H0);
    }
    if(j){const z=base+2*j;set.indices.push(z-2,z,z-1,z-1,z,z+1);}
   }
   set.ranges.push({id,first:start/3,end:set.indices.length/3});
   report.mounted.push(id);
   if(q.led){
    const geo=new T.BufferGeometry(),points=[],idx=[];
    for(const [j,pt] of xs.entries()){
     const dir=Math.atan2(pt[0],pt[2]);
     points.push(...move(pt,0,h*.5,-.025,dir),...move(pt,0,h*.5+.17,-.025,dir));
     if(j){const n=j*2;idx.push(n-2,n,n-1,n-1,n,n+1);}
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);
    const m=mesh('Studio · LED cue',geo,glow,{dynamic:true,unpickable:true});
    m.visible=false;animation.push([m,'ribbon']);
   }
  }
  for(const [zone,{pos,uv,indices,ranges,ground}] of sets){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
   const m=mesh('Studio · '+zone,geo,ground?field:wall,{kind:'ad',section:zone,slots:ranges,signRanges:!ground,fieldGroundMarker:!!ground});
   if(ground)m.renderOrder=1;
  }
  for(const [key,cells] of queue)art(key).then(img=>{
   if(!img||dead)return;
   for(const ink of cells)ink(img);
   report.images.push(key);atlas.needsUpdate=true;redraw();
  });
 }
 const bright=mix(team.accent,'#fff0bf',.58);
 const glow=material({color:bright,transparent:true,depthWrite:false});
 signs();
 function previewCanvas(){
  return texture(768,336,(c,w,h)=>{
   const old=s.boardStyle==='classic';
   const g=c.createLinearGradient(0,0,w,h);
   g.addColorStop(0,old?'#4f4934':batSafe(team.primary,9));g.addColorStop(1,old?'#1b221a':'#071627');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.fillStyle='rgba(255,255,255,.11)';for(let i=-160;i<w;i+=12)c.fillRect(i,0,1,h);
   c.fillStyle=bright;c.fillRect(23,22,w-46,5);c.fillRect(23,h-27,w-46,5);
   c.textBaseline='middle';c.textAlign='center';c.font='800 29px system-ui';c.fillText(old?'NIGHTBALL     /     HERITAGE':'N I G H T B A L L',w/2,67,w-66);
   c.fillStyle='#ffffff';c.font='900 96px system-ui';c.fillText(team.name,w/2,162,w-50);
   c.fillStyle='#d6e6eb';c.font='700 36px system-ui';c.fillText(s.name===team.name?'PLAY BALL':s.name,w/2,261,w-65);
  });
 }
 const map=env.boardTexture||previewCanvas(),face=material({map});
 const liveFace=(o,w,h,a,isMain=false)=>{
  const inset=isMain?boardDepth:-.29;
  if(!isMain||env.preview){
   const m=plane('Studio · '+(isMain?'main':'aux'),move(o,0,0,inset,a),a,w*.947,h*.884,face);
   m.userData.section=a<-.145?'lc':a>.145?'rc':'cf';
  }
  for(const sign of [-1,1]){
   const m=plane('Studio · vision cue',move(o,0,sign*h*.473,inset-.03,a),a,w*.975,h*.048,glow,{dynamic:true,unpickable:true});
   m.visible=false;animation.push([m,'board']);
  }
 };
 liveFace(board.pos,board.width,board.height,board.angle,true);
 for(const side of ['left','right'])if(v.aux===side||v.aux==='both'){
  const dir=side==='left'?-1:1,mainSpan=Math.atan2(board.width/2+3,dist(board.pos,[0,0,0]));
  const a=dir*(dir*board.angle>.1?.177:.465),r=env.stand(a);
  const avail=Math.max(0,Math.abs(a-board.angle)-mainSpan-.014);
  let w=Math.min(v[side+'Scale']*13,Math.max(0,2*r.radius*Math.tan(avail)));
  const edge=Math.atan2(w/2+.5,r.radius),support=[r,env.stand(a-edge),env.stand(a+edge)];
  const pos=radial(a,Math.max(...support.map(q=>q.radius))+2,Math.max(...support.map(q=>q.height),Math.abs(a)<.215?s.eyeHeight:0)+1.12);
  const top=p.roofProfile?W.NightPlayers.roofSurface(p,pos[0],pos[2])-1.2:Infinity;
  w=Math.min(w,2.285*(top-pos[1]));
  if(w<3){report.suppressed.push('aux-'+side);continue;}
  const h=w/2.285;pos[1]=Math.min(top-h/2,pos[1]+h/2+v[side+'Offset']);
  frame(pos,a,w,h);liveFace(pos,w,h,a);
  for(const d of [-1,1])frame(move(pos,d*w*.323,-(pos[1]+h/2)*.5,.1,a),a,.34,pos[1]-h/2,.55);
  report.aux.push({side,angle:a,width:w,height:h});
 }
 let clock=null,minute=-1;
 function drawTime(){
  const now=new Date(),t=now.getHours()*60+now.getMinutes();if(minute===t)return;
  minute=t;
  const c=clock.image.getContext('2d');c.clearRect(0,0,160,160);
  c.save();c.translate(80,80);c.fillStyle='#0c1729';c.lineWidth=5;c.strokeStyle=bright;c.beginPath();c.arc(0,0,75,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle='#e7f3ff';for(let i=0;i<12;i++){c.fillRect(-2,-69,4,i%3?7:12);c.rotate(Math.PI/6);}
  for(const [a,w,l] of [[t*PI/360,7,37],[t*PI/30,4,58]]){
   c.save();c.rotate(a);c.fillRect(-w/2,-l,w,l+4);c.restore();
  }
  c.restore();clock.needsUpdate=true;
 }
 if(v.clock){
  const d=Math.min(board.height*.68,5.6),at=move(board.pos,(board.angle>0?-1:1)*(board.width+d)/2,0,-.15,board.angle);
  clock=texture(160,160);drawTime();plane('Studio · clock',at,board.angle,d,d,material({map:clock,transparent:true,depthWrite:false}));
 }


 // All cues are world-space decoration, never HUD overlays or gameplay objects.
 // Existing score textures remain untouched even when an event is active.
 const lamps=material({color:bright,transparent:true,depthWrite:false});
 for(const side of [-1,1])for(const d of [.22,.565]){
  const a=side*d,pt=env.stand(a);if(!pt.height)continue;
  const m=plane('Studio · house lights',radial(a,pt.radius-.42,pt.height+.68),a,11.2,.32,lamps,{dynamic:true,unpickable:true});
  m.visible=false;animation.push([m,'lights']);
 }
 const bursts=[];
 function fireworks(){
  const sparks=texture(192,192,c=>{
   c.translate(96,96);c.lineCap='round';
   for(let j=0;j<56;j++){
    c.rotate(2*PI/56);c.strokeStyle=[team.accent,'#ffedd0','#ffc761','#dcf8ff'][j%4];
    c.lineWidth=j%3?1.4:2.7;
    const d=40+31*(.5+.5*cos(j*1.3));c.beginPath();c.moveTo(0,d*.23);c.lineTo(0,d);c.stroke();
    c.fillStyle='#ffffff';c.beginPath();c.arc(0,d+6,1.75,0,2*PI);c.fill();
   }
  });
  for(const [i,a] of [-.316,.345,-.568,.597].entries()){
   const mat=new T.SpriteMaterial({map:sparks,transparent:true,depthWrite:false,fog:false});
   materials.add(mat);const m=new T.Sprite(mat);
   const surf=env.stand(a),y=Math.max(board.pos[1]+board.height*.5,surf.height)+10+i*2;
   m.position.set(...radial(a,surf.radius+12,y));m.userData={kind:'board',dynamic:true,unpickable:true};
   m.name='Studio · fireworks';m.visible=false;root.add(m);bursts.push({m,y});
  }
 }
 let last=null;
 function animate(cue,now){
  if(clock)drawTime();
  if(!cue&&!last)return;
  last=cue;
  const t=cue?clamp((now-cue.start)/cue.duration,0,1,0):1,light=cue?.reduced ? .73 : Math.min(1,t*6,(1-t)*3.2);
  glow.opacity=light;lamps.opacity=light*.85;
  const shade=cue?.kind==='hr'?bright:cue?.kind==='score'?'#d3feff':team.accent;
  glow.color.set(shade);
  for(const [obj,type] of animation)obj.visible=!!cue?.[type]&&t<1;
  if(cue?.fireworks&&!bursts.length)fireworks();
  for(const [i,{m,y}] of bursts.entries()){
   const f=(t-i*.108)*1.75;
   m.visible=!!cue?.fireworks&&(!cue.low||i===0)&&f>0&&f<1;
   if(!m.visible)continue;
   m.scale.setScalar((cue.rich?27:17)*(1-(1-f)**3));m.position.y=y-3*f*f;
   m.material.opacity=Math.min(1,8*f,1.9*(1-f));
  }
 }
 // The standard 1024×448 board leaves its last 64px empty between pitches.
 // Only for this workshop instance, on the actual shared score texture: never
 // cover pitch speeds, result calls, special-mode cards, or legacy/real boards.
 let printed='',revision=-1;
 function lineup(game){
  const canvas=env.boardTexture?.image;
  if(!game?.inMatch||game.phase!=='aim'||game.variety||game.realBoard||game.derby||
     !game.park?.custom||game.park.id!==p.id||canvas?.width!==1024||canvas.height!==448)return;
  const hitter=game.batter?.name,thrower=game.pitcher?.name;
  if(!hitter||!thrower)return;
  const count='B '+game.balls+'   S '+game.strikes+'   O '+game.outs;
  const line=hitter+' / '+thrower+' / '+count;
  if(revision===env.boardTexture.version&&printed===line)return;
  const c=canvas.getContext('2d');if(!c)return;
  c.save();c.fillStyle=s.boardStyle==='classic'?'#28291f':'#040b14';c.fillRect(0,384,1024,64);
  c.textAlign='left';c.textBaseline='middle';c.font='800 28px system-ui,sans-serif';
  c.fillStyle='#eff7ff';c.fillText('打  '+hitter,30,416,346);
  c.fillStyle='#acdfff';c.fillText('投  '+thrower,393,416,346);
  c.fillStyle='#ffdf8d';c.textAlign='right';c.fillText(count,991,416,218);c.restore();
  printed=line;env.boardTexture.needsUpdate=true;revision=env.boardTexture.version;redraw();
 }
 function update(game){
  if(dead||env.preview)return;
  lineup(game);animate(E()?.state(game),performance.now());
 }
 function preview(kind){
  if(dead||!env.preview)return;
  if(raf)cancelAnimationFrame(raf);raf=0;
  event=kind==='stop'?null:E()?.effect(s,kind);
  function tick(now){
   raf=0;if(dead)return;
   if(event&&now>=event.start+event.duration)event=null;
   animate(event,now);env.onArtReady?.(true);
   if(event&&!dead)raf=requestAnimationFrame(tick);
  }
  tick(performance.now());
 }
 function dispose(){
  if(dead)return;dead=true;
  if(raf)cancelAnimationFrame(raf);
  group.remove(root);root.clear();
  for(const item of [...geometries,...materials,...textures])item.dispose();
  for(const task of loading.values())task.then(img=>img?.close?.());
  loading.clear();event=null;
 }
 return {dispose,update,preview,report};
}

W.NightBrand=Object.freeze({normalize,applyTeam,teamShape,seatInk,designs,editAd,swap,toggleFace,contrast,batSafe,slots:Object.freeze(slots),panel,bind,surfaces,mount});
})();
