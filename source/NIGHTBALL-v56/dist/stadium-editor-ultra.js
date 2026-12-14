/* NIGHTBALL / 球場工房
 * Editor only. The game owns match selection and the single-PA sandbox.
 * No mutation of active-park, match or network state from this module.
 */
import { CustomParkPreview } from './custom-park3d.js?v=401';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cp = v => JSON.parse(JSON.stringify(v));
const num = v => Number.isFinite(+v) ? String(Math.round(+v * 100) / 100) : '—';
const attr = (name,v) => ' '+name+'="'+esc(v)+'"';
const press = on => attr('aria-pressed',!!on);
const off = disabled => disabled ? ' disabled' : '';
const button = (action,text,value='',cls='',extra='') =>
 '<button type="button" data-su="'+action+'"'+attr('data-value',value)+attr('class','su-btn '+cls)+extra+'>'+text+'</button>';
const nav = (id,text,cls='') => button('panel',text,id,cls);
const row = (...items) => '<div class="su-row">'+items.join('')+'</div>';
const note = s => '<div class="su-note">'+s+'</div>';
const title = s => '<div class="su-title">'+s+'</div>';
const icoPaths = {
 back:'M15 5 8 12l7 7', undo:'M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v2', redo:'m16 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
 check:'m5 12 5 5L20 7', plus:'M4 12h16M12 4v16', more:'M5 12h.1M12 12h.1M19 12h.1',
 save:'M4 4h13l3 3v13H4ZM8 4v5h8V4M8 20v-7h8v7', play:'M6 4v16l13-8Z',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
 unlock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0m-4 7v3',
 flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0', edit:'M3 21l5-1L21 7l-4-4L4 16Zm11-15 4 4',
 aim:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3-3v6',
 dice:'M4 4h16v16H4ZM8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1',
 grid:'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z',
 pin:'M12 21V10M7 3h10l-1 7 3 4H5l3-4Z', compare:'M12 3v18M8 5H3v14h5m8 0h5V5h-5',
 x:'m6 6 12 12M6 18 18 6', reset:'M4 11a8 8 0 1 1 1 5M4 4v7h7',
};
const icon = k => '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="'+(k==='more'?4:2.3)+'" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="'+icoPaths[k]+'"/></svg>';
const ib = (act,k,label,v='',disabled=false) => button(act, icon(k),v,'su-icon',attr('aria-label',label)+attr('title',label)+off(disabled));
const names = ['左翼','左翼寄り','左中間','左中堅','中堅','右中堅','右中間','右翼寄り','右翼'];
const zones = ['lf','lc','cf','rc','rf','first','home','third'];
const zoneNames = {lf:'左翼',lc:'左中間',cf:'中堅',rc:'右中間',rf:'右翼',first:'一塁側',third:'三塁側',home:'本塁裏'};
const views = {overview:'全景',plan:'真上',batter:'打席',pitcher:'投球',defense:'守備',seats:'客席',free:'自由'};
const tabs={ground:'グラウンド',shape:'フェンス',seats:'スタンド',facilities:'設備',brand:'装飾',environment:'環境'};
const tabOf={stands:'seats',roof:'seats',bench:'facilities',backstop:'facilities',vision:'facilities',ads:'brand',landscape:'brand',events:'environment'};
const fenceTools={monster:'左翼の大壁',deck:'本塁打テラス',lucky:'ラッキーゾーン',asym:'左右非対称',short:'中堅70m',polygon:'多角形',high:'巨大フェンス',shrink:'全体 −5%',grow:'全体 ＋5%'};
const blocks=[['一層','standard',1],['二層','standard',2],['三層','standard',3],['芝生席','lawn',1],['立ち見','standing',1],['テラス','deck',1],['VIP席','box',1],['屋根付き','standard',1,true],['席なし','none',1]];
const groups = {all:'全体',shape:'形状',ground:'地面',colors:'色',seats:'座席',equipment:'設備',environment:'環境'};
const panels = {audit:'球場チェック',quick:'かんたん設計',base:'ベース',ideas:'見せ場',variants:'別案を見る',copy:'好きな球場から作る',locks:'固定した場所',
 shape:'フェンス',ground:'グラウンド',stands:'スタンド全体',seats:'区画の席',bench:'ベンチ',roof:'屋根・照明',landscape:'球場の外',
 backstop:'本塁裏',facilities:'設備',environment:'試合環境',brand:'配色・マーク',ads:'広告',vision:'ビジョン',events:'音・演出',
 details:'数値・詳細設定',save:'保存・共有',share:'共有',import:'読み込む',try:'試し打ち',conditions:'試写条件',menu:'編集メニュー'};
const targets = {wall:'shape',seats:'seats',roof:'roof',bench:'bench',board:'vision',field:'ground',ad:'ads',lights:'roof',backstop:'backstop',landscape:'landscape'};
const groupsByPanel={shape:'shape',seats:'seats',stands:'seats',ground:'ground',environment:'environment',bench:'equipment',roof:'equipment',facilities:'equipment',brand:'colors'};
const labels = {harbor:'海と橋を望む低い外野席',dome:'光の帯でつなぐ二階席',classic:'土の内野と緑の大屋根',local:'山並みに浮かぶ照明塔',asymmetric:'左翼の大壁と深い右中間',team:'主役はチームの色とマーク'};
const seatNames={standard:'指定席',lawn:'芝生',cheer:'応援席',box:'ボックス',standing:'立ち見',deck:'デッキ',concourse:'通路',none:'なし'};
const distance = s => [s.left,s.center,s.right].map(num).join(' / ')+' m';
const indoor = s => s.venue==='dome'||s.venue==='retractable'&&s.roofOpen==='closed';
const rail = (action,map,active,cls='') => '<div class="su-rail '+cls+'">'+Object.entries(map).map(([k,v])=>button(action,esc(v),k,'',press(k===String(active)))).join('')+'</div>';
const swatches = s => '<span class="su-swatches" aria-hidden="true">'+[s.wallColor,s.seatColor,s.railColor,s.turfColor].filter(c=>/^#[\da-f]{6}$/i.test(c)).map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>';
const sectionOf = i => zones[[0,0,1,1,2,3,3,4,4][i]];
const cast = (k,v) => v==='true'?true:v==='false'?false:typeof v==='string'&&v!==''&&isFinite(v)?Number(v):v;
const values = key => key.split('.').at(-1);
const safeTeam = team => team&&typeof team==='object'?team:null;

// Static WebGL/canvas thumbnails are rendered sequentially and released.
// Never allocate a renderer per candidate; cap the small CPU-only LRU too.
const thumbnailCache=new Map();
function idle(fn){return window.requestIdleCallback?requestIdleCallback(fn,{timeout:650}):setTimeout(fn,30);}
function stopIdle(id){if(window.cancelIdleCallback)cancelIdleCallback(id);else clearTimeout(id);}
function previewCacheKey(s,view){return view+':'+JSON.stringify(s);}
function open(options){
 const {host,sections=[],labels:optionLabels={},onClose,onMatch,onPractice,testHit,onDeleted}=options;
 const S=window.NightStadium, L=window.NightStadiumLayout, D=window.NightStadiumData, B=window.NightBrand, P=window.NightPlayers;
 const teamList=Array.isArray(options.teams)?options.teams:Object.values(options.teams||{});
 const team=safeTeam(options.team)||teamList.find(t=>t.id===options.team)||teamList[0];
 const fields=new Map(sections.flatMap(s=>s[2]).map(f=>[f[0],f]));
 const controller=new AbortController(),signal=controller.signal;
 const listen=(el,ev,fn,opts={})=>el.addEventListener(ev,fn,{...opts,signal});
 const q=sel=>host.querySelector(sel),qa=sel=>Array.from(host.querySelectorAll(sel));
 let hist, spec=null, editId=null,baseline,initial,prior,selectedTeam=team, dirty=false, draftsError='', pending=null;
 let view='overview',thumbView='overview',panel='quick',kind='',zone='rf',index=8,mode='9',angleMode='dist',mirror=false;
 let side='first',linked=false,hideRoof=true,camSaved=null,temp={};
 let thumbFrame,idleJob,thumbPreview,thumbQueue=[],thumbs=[],thumbTimer,thumbJob,thumbHeld=false;
 let strikeCorners,preview,previewFrame,toastTimer,deltaTimer,draftTimer,addonCleanup,observer,disposed=false,summary='',status='',delta=false,showOld=false;
 let gestures=new Map(),gesture=null,pinch=0,dragSpec=null,trial=null,trailFrame,paintZones=[];
 let direction=4,shotType='wall',landing='templates',copyGroup='all',copySource=null,copySort='all',search='',detailsSearch='',detailsTab='shape';
 let variantOptions={group:'all',width:'normal',zone:'all',appearanceOnly:false,generation:0,keepColors:false,feature:''},variants=null;
 let pickedAd=null,confirmCallback=null,previousPanel='quick',saveErr='',showPoints=true,shapeContext=false,rangeTarget='one',seatZones=[];
 let paused=false,trialCompare='initial',challenge=null;
 const readDraft=()=>{try{return D.recover();}catch(e){draftsError=e.message;return null;}};
 const saved=()=>{try{return D.list();}catch(e){draftsError=e.message;return [];}};
 const get=(key,s=spec)=>key==='name'?s.name:L.get(s,key)??s[key];
 const editing=()=>!!hist&&!!spec;
 const currentCamera=()=>preview?{angle:preview.angle,elev:preview.elev,zoom:preview.zoom}:{angle:.01,elev:.88,zoom:1};
 const snapshot=()=>editing()?cp({spec,editId,baseline,initial,prior,history:hist.serialize(),panel,view,cam:currentCamera(),zone,index,kind,scroll:q('.su-scroll')?.scrollTop||0,mode,dirty,temp,pending,hideRoof,mirror,direction,shotType,side,angleMode,selectedTeam:selectedTeam?.id,detailsTab,detailsSearch,rangeTarget,seatZones,linked,camSaved,trialCompare}):null;
 function notify(message){
  const t=q('.su-toast');if(!t)return;
  t.textContent=String(message);t.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2850);
 }
 function fail(e){notify(e?.message||e||'変更できませんでした。');}
 function setStatus(){
  const el=q('.su-status');
  if(el){el.textContent=draftsError?'下書き保存失敗':status|| (dirty?'編集中':editId?'保存済み':'新しい球場');el.classList.toggle('is-error',!!draftsError);}
  const warn=q('.su-warning');if(warn){warn.hidden=!draftsError&&!saveErr;
   warn.innerHTML=warn.hidden?'':'<span>'+esc(saveErr||draftsError)+'</span>'+button(saveErr?'save':'draft-retry','再試行')+nav('share','書き出す');}
 }
 function flush(){
  clearTimeout(draftTimer);
  if(disposed||!editing()||paused)return true;
  try{D.draft(snapshot());draftsError='';if(dirty)status='下書き保存済み';setStatus();return true;}
  catch(e){draftsError=e.message||'下書きを保存できません';setStatus();return false;}
 }
 function defer(){clearTimeout(draftTimer);if(editing()&&!disposed)draftTimer=setTimeout(flush,240);}
 function clearThumbs(){
  clearTimeout(thumbTimer);thumbHeld=false;thumbJob=null;
  cancelAnimationFrame(thumbFrame);stopIdle(idleJob);thumbQueue.length=0;thumbs=[];
  thumbPreview?.dispose();thumbPreview=null;q('.su-offscreen')?.remove();
 }
 function cleanPanel(){
  addonCleanup?.();addonCleanup=null;
  clearThumbs();
 }
 function clearPreview(){
  cleanPanel();stopTrial();observer?.disconnect();observer=null;
  cancelAnimationFrame(previewFrame);previewFrame=null;
  clearTimeout(deltaTimer);preview?.dispose();preview=null;
 }
 function dispose(){
  if(disposed)return;
  flush();disposed=true;controller.abort();clearPreview();clearTimeout(toastTimer);clearTimeout(draftTimer);gestures.clear();
 }
 function ask(head,body,verb,fn){
  dismiss();confirmCallback=fn;
  const layer=document.createElement('div');layer.className='su-ask';layer.innerHTML='<div role="alertdialog" aria-modal="true" aria-label="'+esc(head)+'">'+title(esc(head))+note(esc(body))+row(button('cancel','やめる'),button('confirm',esc(verb),'','su-primary'))+'</div>';
  host.append(layer);q('[data-su="cancel"]').focus({preventScroll:true});
 }
 function dismiss(){q('.su-ask')?.remove();confirmCallback=null;}
 function askReplace(fn){
  const d=editing()?snapshot():readDraft();
  if(!d?.dirty){fn();return;}
  ask('編集中の球場を切り替える？','「'+d.spec.name+'」の未保存の下書きは置き換わります。残す場合は先に保存してください。','切り替える',fn);
 }
 function close(){
  if(!flush()){ask('下書きを保存できません','閉じると未保存の変更は失われます。先に書き出すことをおすすめします。','保存せず閉じる',()=>{paused=true;onClose?.();});return;}
  onClose?.();
 }
 function shell(inner){host.innerHTML=inner+'<div class="su-toast" role="status" aria-live="polite" hidden></div>';}
 function thumb(s,v=thumbView,poster=null){
  const n=thumbs.push({s,v})-1,key=previewCacheKey(s,v),src=thumbnailCache.get(key)||(poster&&poster!=='team'?'./assets/stadium-studio/'+poster+'-'+v+'.webp':null);
  return '<div class="su-thumb"><img data-su-thumb="'+n+'" '+(src?'src="'+src+'"':'')+' alt="" decoding="async"><span>'+swatches(s)+'</span></div>';
 }
 function renderThumbs(){
  // A cache miss offline must never make a card unselectable. Rebuild it
  // using the same runtime renderer as personalized and user-made parks.
  for(const img of qa('[data-su-thumb][src^="./assets/stadium-studio/"]')){
   const fallback=()=>{if(!img.isConnected)return;img.removeAttribute('src');queueThumb(img);};
   if(img.complete&&!img.naturalWidth)fallback();else img.addEventListener('error',fallback,{once:true});
  }
  function queueThumb(img){
   if(!thumbQueue.some(t=>t.img===img))thumbQueue.push({img,...thumbs[+img.dataset.suThumb]});
   if(thumbJob&&!thumbHeld)planThumb();
  }
  thumbQueue=qa('[data-su-thumb]:not([src])').map(img=>({img,...thumbs[+img.dataset.suThumb]}));
  const next=()=>{
   if(thumbHeld)return;
   if(disposed||!thumbQueue.length){thumbPreview?.dispose();thumbPreview=null;q('.su-offscreen')?.remove();return;}
   const {img,s,v}=thumbQueue.shift();
   if(!img.isConnected||!s){planThumb();return;}
   try{
    if(!thumbPreview){
     const c=document.createElement('canvas');c.className='su-offscreen';c.setAttribute('aria-hidden','true');host.append(c);thumbPreview=new CustomParkPreview(c,{interactive:false});
    }
    const t=thumbPreview;
    t.update(S.makePark(s,'studio-thumbnail'),{view:v,hideRoof:v==='overview',lights:s.daylight==='night',crowd:Math.min(s.crowd,45)});
    const src=t.capture();
    if(/^data:image\//.test(src)){img.src=src;const key=previewCacheKey(s,v);thumbnailCache.set(key,src);if(thumbnailCache.size>36)thumbnailCache.delete(thumbnailCache.keys().next().value);}
   }catch(e){img.parentElement.classList.add('no-thumb');}
   planThumb();
  };
  thumbJob=next;
  if(thumbQueue.length)thumbFrame=requestAnimationFrame(()=>planThumb(editing()?140:600));
 }
 function planThumb(ms=80){
  clearTimeout(thumbTimer);stopIdle(idleJob);
  if(!thumbJob||thumbHeld||disposed)return;
  thumbTimer=setTimeout(()=>{if(thumbJob&&!thumbHeld)idleJob=idle(thumbJob);},ms);
 }
 const catalogue=[...L.templates,...L.designs];
 const templateSpec=t=>{
  const s=L.template(t.id);
  return t.id==='team'&&selectedTeam&&B?.applyTeam?B.applyTeam(s,selectedTeam):s;
 };
 const templateCards=()=>'<div class="su-cards">'+catalogue.map((t,i)=>{
  const s=templateSpec(t);
  return button('template',thumb(s,thumbView,t.seed?null:t.id)+'<span class="su-card-body"><b>'+esc(t.name)+'</b><small>'+esc(labels[t.id]||t.summary)+'</small><strong>'+distance(s)+'</strong></span>',t.id,'su-card',attr('aria-label',t.name));
 }).join('')+'</div>';
 const thumbsRail=()=>rail('thumb-view',{overview:'全景',batter:'打席'},thumbView);
 const parkRows=()=>{
  const list=saved();
  return '<div class="su-works">'+list.map(s=>'<article class="su-work"><div class="su-overline">'+thumb(s,'overview')+'<div><b>'+esc(s.name)+'</b><small>'+distance(s)+'</small><small>'+esc(s.ultra?.updatedAt||s.updatedAt?new Date(s.ultra?.updatedAt||s.updatedAt).toLocaleString('ja-JP'):'旧データ')+'</small></div></div>'+
   row(button('edit','編集',s.id,'su-primary'),button('duplicate','複製',s.id),button('share','共有',s.id),button('delete','削除',s.id,'su-danger'))+'</article>').join('')+
   (!list.length?note('保存した球場がここに並びます。'):'')+'</div>';
 };
 function showEntry(where='templates'){
  resetGesture();clearPreview();clearTimeout(draftTimer);
  hist=spec=null;landing=where;search='';copySource=null;
  const d=readDraft();
  const tabs=[['templates','完成例','から作る'],['copy','好きな球場','から作る'],['saved','続き','から作る']];
  shell('<div class="su-entry"><header class="su-bar">'+ib('back','back','戻る')+'<div class="su-brand" id="modal-title"><span>球場エディタ</span><small>STADIUM STUDIO 2.0</small></div>'+button('import',icon('plus')+'取込','','su-ghost')+'</header>'+
   (d?.spec?button('resume',icon('edit')+'<span><small>下書きから再開</small><b>'+esc(d.spec.name)+'</b></span><span>›</span>','','su-resume'):'')+
   '<nav class="su-start">'+tabs.map(([k,l,h])=>button('entry','<b>'+l+'</b><small>'+h+'</small>',k,'',press(k===landing))).join('')+'</nav>'+
   '<div class="su-library">'+(landing==='templates'?'<div class="su-split">'+title('球場を選ぼう')+thumbsRail()+'</div>'+templateCards():landing==='saved'?parkRows():copyMarkup())+'</div></div>');
  renderThumbs();if(draftsError)notify(draftsError);
 }
 function start(s,id=null,state=null){
  clearPreview();clearTimeout(draftTimer);resetGesture();
  spec=cp(s);editId=id;baseline=cp(state?.baseline||s);initial=cp(state?.initial||s);prior=cp(state?.prior||baseline);
  hist=L.history(spec,state?.history);
  dirty=state?.dirty??!id;kind=state?.kind||'';index=clamp(Number(state?.index??4),0,8);zone=zones.includes(state?.zone)?state.zone:'rf';
  panel=panels[state?.panel]?state.panel:'quick';previousPanel='quick';pending=state?.pending||null;
  mode=['3','9'].includes(state?.mode)?state.mode:'9';mirror=!!state?.mirror;angleMode=state?.angleMode==='height'?'height':'dist';view=views[state?.view]||state?.view==='backstop'?state.view:'overview';
  page=angleMode;fine=!!(index%2);proposal=null;large=false;
  if(panel==='shape'){view=page==='height'?'elevation':'plan';kind='wall';}
  camSaved=null;temp=state?.temp||{};hideRoof=state?.hideRoof??view==='overview';
  status='';summary='';delta=false;showOld=false;side=state?.side||'first';direction=state?.direction??4;shotType=state?.shotType||'wall';
  variants=null;search='';detailsSearch=String(state?.detailsSearch||'');detailsTab=state?.detailsTab||'shape';
  saveErr='';shapeContext=false;trial=null;copySource=null;rangeTarget=state?.rangeTarget||'one';seatZones=state?.seatZones||[zone];linked=!!state?.linked;camSaved=state?.camSaved||null;
  trialCompare=state?.trialCompare==='prior'?'prior':'initial';pickedAd=null;selectedTeam=teamList.find(t=>t.id===state?.selectedTeam)||team;
  shell('<div class="su-editor"><header class="su-bar">'+ib('back','back','戻る')+
    '<div class="su-name"><label id="modal-title" for="stadium-name" class="su-status">球場名</label><input id="stadium-name" aria-label="球場名" maxlength="40" type="text" autocomplete="off" value="'+esc(spec.name)+'"></div>'+
    '<div class="su-history">'+ib('undo','undo','戻す')+ib('redo','redo','やり直す')+'</div>'+button('try',icon('play')+'試す','','su-ghost')+button('save',icon('save')+'保存','','su-save')+ib('more','more','保存・共有・その他')+'</header>'+
    '<div class="su-warning" role="alert" hidden></div>'+
    '<div class="su-workspace"><section class="su-left"><div class="su-stage">'+
    '<canvas id="stadium-preview3d" aria-label="球場の3Dプレビュー。球場をタップして編集、ドラッグで回転、ピンチで拡大"></canvas>'+
    '<canvas class="su-overlay" aria-hidden="true"></canvas><div class="su-handles"></div><div class="su-aids"></div><div class="su-diff" hidden></div></div>'+
    '<div class="su-views"></div></section><section class="su-dock"><div class="su-top"></div><div class="su-scroll" tabindex="-1"></div></section></div><nav class="su-tabs" aria-label="編集カテゴリー"></nav></div>');
  const canvas=q('#stadium-preview3d');
  try{
   preview=new CustomParkPreview(canvas,{interactive:false});refresh3d();
   if(state?.cam&&panel!=='shape'){Object.assign(preview,state.cam);preview.render();}
   observer=new ResizeObserver(()=>{resetGesture();placeHistory();if(strikeCorners)schedule3d();scheduleProjection();});
   observer.observe(canvas);
  }catch(e){console.error('Stadium editor preview',e);notify('3Dを表示できません。設定・保存は続けられます。');}
  syncHeader();mountPanel(state?.scroll||0);refreshChrome();scheduleProjection();defer();
 }
 function syncHeader(){
  if(!editing())return;const n=q('#stadium-name');if(n&&document.activeElement!==n)n.value=spec.name;
  q('[data-su="undo"]').disabled=!hist.canUndo;q('[data-su="redo"]').disabled=!hist.canRedo;setStatus();
 }
 function save(ok,accepted=false){
  const fixes=L.inspect(spec).filter(i=>i.patch);
  if(fixes.length&&!accepted){ask('球場チェック',fixes.map(i=>i.label).join(' ／ ')+'。このまま保存しますか？','そのまま保存',()=>save(ok,true));return;}
  try{
   const saved=D.save(saveSpec(),{asNew:!editId});didSave(saved);ok?.(saved);
  }catch(e){saveErr=e.message||'保存できませんでした';setStatus();fail(e);}
 }
 function didSave(s){
  if(!s?.id){fail('保存先を確認できませんでした。');return;}
  spec=cp(s);editId=s.id;hist.markSaved(s);baseline=cp(s);dirty=false;status='保存済み';saveErr='';flush();syncHeader();mountPanel(q('.su-scroll').scrollTop);notify('「'+s.name+'」を保存しました');
 }
 function match(s,accepted=false){
  if(!accepted&&L.inspect(s).some(i=>i.patch)){ask('試合前チェック','調整できる設備があります。現在の設定で対戦しますか？','対戦へ',()=>match(s,true));return;}
  const p=P.parks.find(p=>p.id===s.id)||S.makePark(s,s.id);
  if(p){flush();onMatch?.(p);}
 }
 function persistChange(before,text,redraw=true){
  prior=cp(before);dirty=true;status='編集中';saveErr='';variants=null;showOld=false;summary=L.summary?.(before,spec)||text;stopTrial();
  if(summary===text||!summary)summary=text;
  delta=true;clearTimeout(deltaTimer);deltaTimer=setTimeout(()=>{delta=false;updateOverlay();},4400);
  syncHeader();if(redraw)mountPanel(q('.su-scroll')?.scrollTop||0);
  refreshChrome();schedule3d();defer();
 }
 function commit(s,text='変更を反映',redraw=true){
  if(!s||!editing())return false;
  if(JSON.stringify(spec)===JSON.stringify(s)){notify('変更はありません');return false;}
  const before=spec;spec=hist.commit(s)||hist.current;pending=null;persistChange(before,text,redraw);return true;
 }
 function history(step){
  const before=spec;spec=hist[step]()||hist.current;pending=null;persistChange(before,step==='undo'?'元に戻しました':'やり直しました');
 }
 function updatePatch(patch,opts={}){
  if(!editing())return;
  const next=L.edit(spec,patch,{lock:opts.lock!==false,mirror:opts.mirror??(mirror&&panel==='shape'),simple:opts.simple??(mode==='3'&&panel==='shape')});
  commit(next,opts.text,opts.redraw!==false);
 }

 // Shared controls: familiar +/- and a true editable decimal, never clamp on input.
 function numeric(key,label,v,min,max,step=1,unit='',lockable=true){
  const val=pending?.key===key?pending.value:num(v);
  return '<div class="su-field"><div class="su-split"><label for="su-'+esc(key)+'">'+esc(label)+'</label><small>'+min+'–'+max+' '+esc(unit)+'</small></div><div class="su-numeric">'+
   button('step','−',key,'su-step',attr('data-dir',-1)+attr('aria-label',label+'を減らす'))+
   '<input type="text" inputmode="'+(min<0?'text':'decimal')+'" enterkeyhint="done" data-num data-stadium-field="'+esc(key)+'" id="su-'+esc(key)+'" '+attr('aria-label',label+' 数値')+attr('data-min',min)+attr('data-max',max)+attr('data-step',step)+attr('value',val)+' autocomplete="off">'+
   button('step','＋',key,'su-step',attr('data-dir',1)+attr('aria-label',label+'を増やす'))+
   '<input type="range" class="su-slider" min="'+min+'" max="'+max+'" step="'+step+'" value="'+num(v)+'"'+attr('aria-label',label+' スライダー')+attr('data-slide',key)+'>'+
   (lockable?lockButton(key):'')+'</div></div>';
 }
 function lockButton(k){
  const yes=L.isLocked(spec,k);
  return button('lock',icon(yes?'lock':'unlock'),k,'su-icon su-lock',press(yes)+attr('title',yes?'固定を解除':'自動変更から保護')+attr('aria-label',(fields.get(k)?.[1]||keyLabel(k))+'を'+(yes?'固定解除':'固定')));
 }
 function picker(key,label,v,map){
  return '<div class="su-field su-inline"><label for="su-'+esc(key)+'">'+esc(label)+'</label><select '+attr('id','su-'+key)+attr('data-stadium-field',key)+'>'+Object.entries(map).map(([k,t])=>'<option '+attr('value',k)+(String(k)===String(v)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'+lockButton(key)+'</div>';
 }
 function color(key,label,v){
  return '<div class="su-field su-inline"><label for="su-'+esc(key)+'">'+esc(label)+'</label><input type="color" '+attr('value',v)+attr('id','su-'+key)+attr('data-stadium-field',key)+'><small>'+esc(v)+'</small>'+lockButton(key)+'</div>';
 }
 function field(key){
  const [k,label,unit,step]=fields.get(key)||[key,key],v=get(k),range=S.LIMITS[k];
  if(range)return numeric(k,label,v,...range,S.HEIGHTS.includes(k)?.5:S.DISTANCES.includes(k)?1:step,unit);
  if(S.COLORS[k])return color(k,label,v);
  if(S.OPTIONS[k])return picker(k,label,v,Object.fromEntries(S.OPTIONS[k].map(o=>[o,optionLabels[o]||o])));
  return '<div class="su-field su-inline"><label for="su-'+k+'">'+esc(label)+'</label><input type="text" maxlength="40" data-stadium-field="'+k+'" id="su-'+k+'" '+attr('value',v)+'>'+lockButton(k)+'</div>';
 }
 const legacy=keys=>keys.map(field).join('');
 const keyLabel=k=>{
  const t=String(k).split('.');
  const base={type:'席種',tiers:'階層',rows:'列数',slope:'傾斜',color:'色',crowd:'観客',accent:'差し色',features:'遠景',distance:'遠景の距離',elevation:'高低差',angle:'遠景の向き',backstop:'本塁裏',canopy:'庇',roof:'ベンチ屋根',rail:'手すり',interior:'内装',seats:'ベンチ席',mowAngle:'刈り向き',name:'球場名'};
  return fields.get(k)?.[1]||[zoneNames[t[1]],base[t.at(-1)]||t.at(-1)].filter(Boolean).join(' ');
 };
 const groupKeys=()=>L.keys(spec,groupsByPanel[panel]||'all',['shape','seats','bench'].includes(panel)?zone:'all');
 function fieldValue(key){
  if(key.startsWith('terrace:'))return spec.ultra?.terraces?.[key.split(':')[1]]?.depth||0;
  if(key.startsWith('temp:'))return get(key.slice(5),testSpec(spec));
  return get(key);
 }
 function setField(key,value,redraw=true){
  if(key.startsWith('terrace:'))return terrace(key.split(':')[1],+value);
  if(key.startsWith('temp:')){const k=key.slice(5);temp[k]=+value;if(k.startsWith('wind'))temp.windMode='fixed';refresh3d();if(redraw)mountPanel(q('.su-scroll').scrollTop);refreshChrome();defer();return;}
  const patch=measuring()?fencePatch(key,value):{[key]:value};
  if(key.startsWith('sections.')){
   const targets=rangeTarget==='all'?zones:rangeTarget==='out'?zones.slice(0,5):rangeTarget==='in'?zones.slice(5):rangeTarget==='paint'?seatZones:[zone];
   for(const z of targets){const other='sections.'+z+'.'+values(key);if(z===zone||!L.isLocked(spec,other))patch[other]=value;}
   if(!targets.includes(zone))delete patch[key];
  }
  if(key.startsWith('benches.')&&linked){const other='benches.'+(side==='first'?'third':'first')+'.'+values(key);if(!L.isLocked(spec,other))patch[other]=value;}
  if(key==='wallHeight')for(const k of S.HEIGHTS)if(!L.isLocked(spec,k))patch[k]=value;
  updatePatch(patch,{redraw});
 }
 function inputNumber(el){
  const k=el.dataset.stadiumField,v=el.value.normalize('NFKC').trim(),before=fieldValue(k);
  if(!v||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v)||!Number.isFinite(+v)){
   el.value=num(before);pending=null;notify('数値を確認してください');defer();return;
  }
  const lo=+el.dataset.min, hi=+el.dataset.max,n=clamp(+v,lo,hi);
  pending=null;if(n!==+before)setField(k,n,false);
  if(measuring())syncMeasure();
  el.value=num(fieldValue(k));const slider=el.parentNode?.querySelector('[data-slide]');if(slider)slider.value=el.value;
  if(+v!==n)notify(lo+'〜'+hi+' に調整しました');
  qa('button[data-su="lock"]').forEach(b=>{if(b.dataset.value===k)b.outerHTML=lockButton(k);});
  for(const f of qa('[data-num]'))if(f!==el){
   const val=fieldValue(f.dataset.stadiumField);if(val!=null){f.value=num(val);const range=f.parentNode.querySelector('[data-slide]');if(range)range.value=f.value;}
  }
 }
 function quick(){
  const id=spec.ultra?.template||'harbor', t=catalogue.find(t=>t.id===id);
  const hot={harbor:'右翼テラス',dome:'左翼デッキ',classic:'芝生席',local:'三塁応援席',asymmetric:'大壁の上の席',team:'席の頭文字'}[id];
  const teamTitle=selectedTeam?.short||selectedTeam?.name||'ホーム';
  const right=!!spec.ultra?.terraces?.right;
  return '<div class="su-quick">'+
   '<div class="su-line"><b>ベース</b>'+nav('base','<span>'+esc(t&&spec.ultra?.template?t.name:'選び直す')+'</span><small>'+distance(spec)+'</small>','su-choice')+'</div>'+
   '<div class="su-line"><b>見せ場</b><div class="su-two">'+
    (t?.seed?nav('shape','フェンスを設計'):id==='harbor'?button('terrace',right?'✓ 右翼テラス':'＋ 右翼テラス','right','su-highlight',press(right)):button('showpiece','＋ '+esc(hot||'デッキ'),id,'su-highlight'))+
    nav('ideas','ほかの設備')+'</div></div>'+
   '<div class="su-line"><b>配色</b><div class="su-two">'+button('team',swatches(spec)+'チーム色','','su-team',attr('title',teamTitle+'の配色を反映'))+nav('brand','色を選ぶ')+'</div></div>'+
   row(button('variants',icon('dice')+'おまかせ3案','','su-primary'),nav('details',icon('edit')+'数値で調整'))+
   '<div class="su-mainnav">'+['shape','seats','ads','events','menu','save'].map(k=>nav(k,({menu:'設備一覧',save:'共有・対戦'})[k]||panels[k])).join('')+'</div>'+
   note('球場をタップして直接編集。変更した場所は自動で固定されます。')+'</div>';
 }
 function zoneRail(){
  return rail('zone',Object.fromEntries(zones.map(z=>[z,zoneNames[z]])),zone,'su-zones');
 }
 function resetRow(){
  return row(button('zone-reset','この区画を元に戻す'),button('auto','自動に戻す'),nav('locks','固定一覧'));
 }
 const fencePages={dist:'距離',height:'高さ',style:'色・素材',preset:'形を選ぶ',look:'見え方'};
 const toolNotes={monster:'左翼を高さ11.3mの緑の壁に',deck:'右翼側に奥行き6mの客席を追加',lucky:'外野を左右で最大8m手前へ',asym:'左翼91m・中堅120m・右翼102m',short:'中堅を浅くし、両翼の距離を維持',polygon:'測定点どうしを直線で結ぶ',high:'全区間を高さ18mに統一',shrink:'全区間の距離を5%短縮',grow:'全区間の距離を5%延長'};
 let page='dist',fine=false,proposal=null,large=false;
 const measuring=()=>panel==='shape'&&(page==='dist'||page==='height');
 const points=()=>mode==='3'?[0,4,8]:fine?[0,1,2,3,4,5,6,7,8]:[0,2,4,6,8];
 function fencePage(next){
  page=next;proposal=null;showOld=false;delta=false;
  if(measuring())angleMode=page;
  focusFence();redraw(true);
 }
 function fencePatch(key,value){
  const patch={[key]:value},arr=S.HEIGHTS.includes(key)?S.HEIGHTS:S.DISTANCES;
  if(mirror&&arr.includes(key))patch[arr[8-arr.indexOf(key)]]=value;
  return patch;
 }
 function silhouette(s,side){
  const park=S.makePark(s,'diagram'),pts=[];
  for(let j=0;j<=48;j++){
   const a=(j/48-.5)*Math.PI/2,r=P.wallDistance(park,a);
   pts.push(side?[4+j*1.5,45-P.fenceHeight(park,a)*1.65]:[40+Math.sin(a)*r*.25,52-Math.cos(a)*r*.25]);
  }
  const line=pts.map(p=>p.join(',')).join(' ');
  return '<svg aria-hidden="true" viewBox="0 0 80 56"><polygon points="'+(side?'4,48 '+line+' 76,48':'40,52 '+line)+'" fill="'+(side?'#137e79':'#70bb85')+'"/><polyline points="'+line+'" fill="none" stroke="#104d76" stroke-width="3"/>'+(side?'':'<path d="M40 49l-7 -7 7 -7 7 7Z" fill="#ffd28c"/>')+'</svg>';
 }
 function shape(){
  if(page==='look')return '<div class="fe-look">'+rail('view',views,view,'su-wrap')+note(view==='free'?'指で回転、2本指で拡大・縮小できます。':'視点を選んで完成後の球場を確認できます。')+button('f-page','編集に戻る',angleMode,'su-primary')+'</div>';
  if(page==='style')return title('フェンスの色')+color('wallColor','壁面',spec.wallColor)+color('railColor','上端',spec.railColor)+title('壁面の素材')+
   rail('finish',{pads:'クッション',metal:'金属',concrete:'コンクリート'},get('finish'))+title('外野のつなぎ方')+
   rail('contour',{curve:'丸くつなぐ',straight:'直線でつなぐ'},spec.fenceShape)+
   '<details class="fe-extra"><summary>グラウンドとファウルゾーン</summary>'+legacy(['foulWidth','fieldArt'])+'</details>';
  if(page==='preset'){
   if(proposal){
    const {key,next}=proposal;
    return '<div class="fe-confirm"><b>'+fenceTools[key]+'を試しています</b><p>'+toolNotes[key]+'</p>'+
     row(button('discard-shape','やめる'),button('apply-shape','この形に決定','','su-primary'))+
     '<table><thead><tr><th>場所</th><th>距離（m）</th><th>高さ（m）</th></tr></thead><tbody>'+names.map((name,i)=>{
      const cell=k=>'<td>'+(spec[k]===next[k]?num(spec[k]):num(spec[k])+' → <b>'+num(next[k])+'</b>')+'</td>';
      return '<tr><th>'+name+'</th>'+cell(S.DISTANCES[i])+cell(S.HEIGHTS[i])+'</tr>';
     }).join('')+'</tbody></table></div>';
   }
   return '<div class="fe-cards">'+Object.entries(fenceTools).map(([key,label])=>{
    const next=toolSpec(key);
    return button('fence-tool',silhouette(next,['monster','high'].includes(key))+'<span><b>'+label+'</b><small>'+toolNotes[key]+'</small></span>',key);
   }).join('')+'</div>'+nav('ideas','テラスの位置・奥行きを指定');
  }
  const height=dragHeight(),k=(height?S.HEIGHTS:S.DISTANCES)[index],value=spec[k],step=height?.5:1,[lo,hi]=S.LIMITS[k];
  const jump=amount=>button('nudge',(amount>0?'＋':'−')+Math.abs(amount),amount,'',off(amount<0?value<=lo:value>=hi));
  const list=points();
  return '<div class="fe-edit">'+
   '<div class="fe-locations'+(list.length===9?' fe-nine':'')+'">'+list.map(i=>button('location','<b>'+names[i]+'</b><small>'+num(spec[(height?S.HEIGHTS:S.DISTANCES)[i]])+'m</small>',i,'',press(i===index))).join('')+'</div>'+
   '<div class="fe-value">'+jump(-step*5)+jump(-step)+'<label><input aria-label="'+names[index]+'の'+fencePages[page]+'（m）" type="text" inputmode="decimal" enterkeyhint="done" data-num data-stadium-field="'+k+'" data-min="'+lo+'" data-max="'+hi+'" value="'+num(value)+'">m</label>'+jump(step)+jump(step*5)+'</div>'+
   '<div class="fe-range"><span>'+lo+'m</span><input aria-label="'+names[index]+'の'+fencePages[page]+'" type="range" data-fence-range="'+k+'" min="'+lo+'" max="'+hi+'" value="'+value+'" step="'+step+'"><span>'+hi+'m</span></div>'+
   '<div class="fe-options">'+button('mirror',(mirror?'☑ ':'☐ ')+'左右を同時に変更','','',press(mirror))+button('point-count',list.length===9?'5か所に戻す':'9か所で調整',list.length===9?'5':'9')+'</div>'+
   '<details class="fe-extra"><summary>全体の調整・固定・リセット</summary>'+rail('shape-mode',{3:'両翼と中堅で自動補間',9:'各地点を個別調整'},mode)+
   note('自動補間では、両翼と中堅の距離に合わせて固定されていない地点を調整します。')+
   row('<b>'+names[index]+'の'+fencePages[page]+'を固定</b>',lockButton(k))+field('wallHeight')+row(button('mirror-from','左側を右にコピー','left'),button('mirror-from','右側を左にコピー','right'))+resetRow()+'</details></div>';
 }
 function toolSpec(v){
  if(v==='deck')return L.terrace(spec,'right',6);
  const patch={fieldArt:'standard',detailShape:true};
  if(v==='monster')Object.assign(patch,{height0:11.3,height1:11.3,height2:8,wallColor:'#18543e'});
  if(v==='high')Object.assign(patch,{wallHeight:18,...Object.fromEntries(S.HEIGHTS.map(k=>[k,18]))});
  if(v==='polygon')patch.fenceShape='straight';
  if(v==='short'||v==='asym'||v==='grow'||v==='shrink'||v==='lucky'){
   S.DISTANCES.forEach((k,i)=>{
    patch[k]=v==='short'?[spec.left,100,94,79,70,79,94,100,spec.right][i]:
     v==='asym'?[91,98,104,113,120,125,121,112,102][i]:
     v==='lucky'?spec[k]-[6,8,7,3,0,3,7,8,6][i]:Math.round(spec[k]*(v==='grow'?1.05:.95));
   });
   if(v==='short')patch.fenceShape='curve';
  }
  return L.edit(spec,patch,{mirror:false,simple:false});
 }
 function block(i){
  const [,type,tiers,covered=false]=blocks[i],patch={};
  const targets=rangeTarget==='all'?zones:rangeTarget==='out'?zones.slice(0,5):rangeTarget==='in'?zones.slice(5):rangeTarget==='paint'?seatZones:[zone];
  for(const z of targets)for(const [k,v] of Object.entries({type,tiers,covered,rows:Math.max(tiers,L.get(spec,'sections.'+z+'.rows'))})){
   const key='sections.'+z+'.'+k;if(z===zone||!L.isLocked(spec,key))patch[key]=v;
  }
  hideRoof=!covered&&!indoor(spec);updatePatch(patch);
 }
 function checks(){
  const issues=L.inspect(spec);
  return (issues.some(i=>i.patch)?button('repair','自動修正','','su-primary'):'')+
   (issues.length?issues.map(i=>button('issue',esc(i.label),i.zone,i.patch?'su-alert':'')).join(''):note('調整が必要な箇所は見つかりませんでした。'))+
   row(button('view','打席で確認','batter'),nav('try','試し打ち'));
 }
 function seats(){
  const key=k=>'sections.'+zone+'.'+k;
  const v=(k,d)=>get(key(k))??d;
  const paint=rangeTarget==='paint';
  return rail('scope',{one:'この場所だけ',out:'外野',in:'内野',all:'全て',paint:'なぞる'},rangeTarget,'su-wrap')+
   (paint?note('画面の客席か下の列をなぞり、選んだ区画をまとめて変更。')+'<div class="su-paint">'+zones.map(z=>button('paint',zoneNames[z],z,'',press(seatZones.includes(z)))).join('')+'</div>':zoneRail())+
   '<div class="su-blocks">'+blocks.map(([name,type,count,roof],i)=>button('block','<svg viewBox="0 0 60 32" aria-hidden="true">'+(roof?'<path d="M5 6L50 2V27" fill="none" stroke="#327ab1" stroke-width="3"/>':'')+(type==='none'?'<path d="M20 18h20" stroke="#779bb1" stroke-width="2"/>':Array.from({length:count},(_,j)=>'<path d="M7 '+(29-j*8)+'l36 -10v7l-36 5Z" fill="'+(type==='lawn'?'#4fa343':type==='box'?'#b98a36':type==='deck'?'#ae6043':type==='standing'?'#708497':'#228acc')+'"/>').join(''))+'</svg>'+name,i,'',press(type===v('type','standard')&&count===v('tiers',1)&&!!roof===!!v('covered',false)))).join('')+'</div>'+
   row(nav('roof','屋根・照明'),nav('stands','全体設定'))+title('席の種類')+rail('seat-type',seatNames,v('type','standard'),'su-wrap')+
   title('階層')+rail('tiers',{1:'一層',2:'二階席',3:'三階席'},v('tiers',1))+
   numeric(key('rows'),'列数',v('rows',spec.standRows),1,64,1,'列')+numeric(key('slope'),'傾斜',v('slope',spec.standSlope),8,42,1,'°')+
   color(key('color'),'座席',v('color',spec.seatColor))+color(key('accent'),'差し色',v('accent',spec.railColor))+
   numeric(key('crowd'),'観客の入り',v('crowd',spec.crowd),0,100,5,'%')+
   row(button('opposite','反対側にコピー','','',off(['cf','home'].includes(zone))),nav('stands','スタンド全体'))+resetRow();
 }
 function bench(){
  const key=k=>'benches.'+side+'.'+k;
  const flag=(k,n)=>picker(key(k),n,get(key(k))??true,{true:'あり',false:'なし'});
  return row(rail('side',{first:'一塁側',third:'三塁側'},side),button('link',linked?'✓ 両側連動':'片側のみ','','',press(linked)))+
   color(key('color'),'前縁色',get(key('color'))||spec.dugoutColor)+color(key('interior'),'内装色',get(key('interior'))||'#243854')+
   flag('roof','屋根')+flag('rail','手すり')+flag('seats','ベンチ席')+
   picker(key('bullpen'),'ブルペン',get(key('bullpen'))||spec.bullpen,{inside:'場内',outside:'場外',none:'なし'})+
   legacy(['dugoutOffset','dugoutSize','foulWidth']);
 }
 function landscape(){
  const feats=get('landscape.features')||[];
  return title('遠景を組み合わせる')+'<div class="su-grid">'+Object.entries({sea:'海',bridge:'橋',mountains:'山並み',town:'街並み',city:'ビル群',rail:'鉄道'}).map(([k,v])=>button('feature',(feats.includes(k)?'✓ ':'')+v,k,'',press(feats.includes(k)))).join('')+'</div>'+
   numeric('landscape.angle','向き',get('landscape.angle')??0,-180,180,1,'°')+numeric('landscape.distance','距離',get('landscape.distance')??220,160,380,1,'m')+
   numeric('landscape.elevation','高低差',get('landscape.elevation')??0,-10,50,1,'m')+field('daylight');
 }
 function roof(){
  const covered=['dome','retractable'].includes(spec.venue);
  return field('venue')+picker('canopy','庇・構造',get('canopy')||'none',{none:'なし',infield:'内野の大屋根',first:'一塁側大屋根',third:'三塁側大屋根',membrane:'膜屋根',truss:'トラス',partial:'部分開口'})+
   (spec.venue==='retractable'?field('roofOpen'):'')+
   (covered?legacy(['roofShape','roofHeight','roofColor']):note('屋外では庇だけが付き、風と雨は有効です。'))+
   row(button('roof-toggle',hideRoof?'屋根を表示':'編集用に屋根を隠す'),nav('environment','試合環境'))+
   legacy(['lightLayout','lightCount','lightHeight']);
 }
 function details(){
  const sec=sections.filter(([k])=>k!=='saved');
  return '<input type="search" class="su-detail-search" aria-label="全ての設定を検索" placeholder="設定を検索（例：反発、照明）" '+attr('value',detailsSearch)+'>'+
   rail('details-tab',Object.fromEntries(sec.map(([k,v])=>[k,v])),detailsTab,'su-wrap')+
   '<div class="su-search-results">'+matchingFields()+'</div>';
 }
 function matchingFields(){
  const text=detailsSearch.trim().toLowerCase();
  const items=sections.filter(([k])=>text||k===detailsTab).flatMap(s=>s[2]).filter(([k,l])=>!text||(l+' '+k).toLowerCase().includes(text));
  return items.length?items.map(([k])=>field(k)).join(''):note('該当する設定がありません。');
 }
 function ideas(){
  const both=['right','left'].map(s=>{
   const t=spec.ultra?.terraces?.[s],name=(s==='right'?'右翼':'左翼')+'テラス';
   return row(button('terrace',(t?'✓ ':'＋ ')+name,s,'su-highlight',press(!!t)),t?button('remove-terrace','外す',s):'')+
    (t?numeric('terrace:'+s,'奥行き',t.depth,0,12,.5,'m',false):'');
  }).join('');
  return (challenge?'<div class="su-conflict">'+title(challenge.depth>challenge.maxNoLocks?'配置できる範囲を超えています':'固定箇所と重なります')+note(esc(challenge.reason)+' 固定を守れる最大値は '+num(challenge.maxDepth)+' m。')+
   row(button('keep-lock','最大値で配置','','',off(!challenge.maxDepth)),button('unlock-terrace','固定を外して配置','','',off(challenge.depth>challenge.maxNoLocks)))+
   note(esc(challenge.after||''))+button('cancel-terrace','変更しない')+'</div>':'')+
   both+'<div class="su-grid">'+Object.entries({wall:'左翼の大壁',deck:'左翼デッキ',lawn:'外野芝生席',cheer:'三塁応援席',tiers:'内野三階席',board:'大型ビジョン'}).map(([k,v])=>button('feature-set',v,k)).join('')+'</div>'+
   row(nav('shape','壁を調整'),nav('seats','席を調整'),nav('locks','固定一覧'));
 }
 function terrace(which,depth=6,unlock=false){
  const info=L.terraceInfo(spec,which,depth);
  if(!unlock&&depth&&!info.canApply){
   const next=L.terrace(spec,which,depth,{unlock:true});
   challenge={...info,which,depth,after:L.summary(spec,next)};go('ideas');return;
  }
  challenge=null;
  const next=L.terrace(spec,which,depth,{unlock});
  if(!commit(next,'テラス更新')&&depth)go('ideas');
 }
 function showpiece(k){
  if(k==='harbor')return terrace('right');
  if(L.templates.some(t=>t.id===k)){commit(L.suggest(spec),'見せ場を反映');return;}
  const sets={wall:{height0:11,height1:11,height2:7},deck:{'sections.lf.type':'deck'},lawn:Object.fromEntries(zones.slice(0,5).map(z=>['sections.'+z+'.type','lawn'])),cheer:{'sections.third.type':'cheer'},tiers:Object.fromEntries(zones.slice(5).map(z=>['sections.'+z+'.tiers',3])),board:{boardWidth:52,boardHeight:18,boardStyle:'digital'},asymmetric:{'sections.lf.type':'deck','sections.lf.tiers':2}};
  const patch=sets[({dome:'deck',classic:'lawn',local:'cheer'})[k]||k];
  if(patch){const free=Object.fromEntries(Object.entries(patch).filter(([key])=>!L.isLocked(spec,key)));
   if(!Object.keys(free).length){notify('変更する場所は固定中です。');go('locks');return;}
   updatePatch(free,{mirror:false});
  }
 }
 function locks(){
  const locked=Object.keys(spec.ultra?.locks||{}).filter(k=>L.isLocked(spec,k));
  return note('固定した場所はおまかせ・部分コピーの対象外です。自分での変更はできます。')+
   row(button('lock-all','全て固定'),button('unlock-all','全て解除'))+
   (locked.length?locked.map(k=>'<div class="su-split"><b>'+esc(keyLabel(k))+'</b>'+button('lock',icon('unlock')+'解除',k)+'</div>').join(''):note('まだ固定した場所はありません。'));
 }
 function variantMarkup(){
  const opt=variantOptions,grp={all:'全体',colors:'配色だけ',seats:'客席',shape:'形状',equipment:'設備',environment:'環境'};
  const select=(key,map,v)=>'<select '+attr('data-variant',key)+attr('aria-label',({zone:'変更範囲',group:'変更対象',width:'広さ',feature:'見せ場'})[key])+'>'+Object.entries(map).map(([k,n])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const choice=(s,i)=>button('variant',thumb(s,view)+'<span class="su-card-body"><b>'+esc(i===0?'現在の案':L.variantName?.(s)||'別案 '+i)+'</b><small>'+esc(i===0?distance(s):L.summary(spec,s))+'</small></span>',i,'su-card',press(!i));
  return '<div class="su-filter">'+select('group',grp,opt.group)+select('zone',{all:'全区画',...zoneNames},opt.zone)+select('width',{small:'小さめ',normal:'標準',large:'広め'},opt.width)+'</div>'+
   '<details class="su-filters"><summary>配色・見せ場の条件</summary>'+row(
      button('keep-colors',(opt.keepColors?'✓ ':'')+'今の配色を維持','','',press(opt.keepColors&&opt.group!=='colors')+off(opt.group==='colors')),
      (opt.group==='all'&&opt.zone==='all'&&!opt.appearanceOnly?select('feature',{'':'見せ場は自由',suggest:'おすすめを追加',right:'右翼テラス',left:'左翼テラス'},opt.feature):''))+'</details>'+
   row(button('appearance',(opt.appearanceOnly?'✓ ':'')+'外観だけ変更','','',press(opt.appearanceOnly)),button('roll',icon('dice')+'再提案','','su-primary'))+
   (!variants?.length?note('固定や条件により変更できる場所がありません。')+nav('locks','固定を確認'):
    '<div class="su-cards su-variants">'+[spec,...variants].map(choice).join('')+'</div>')+note('案を選ぶと適用。変更は1回で戻せます。');
 }
 function suggest(increment=false){
  if(increment)variantOptions.generation++;
  if(variantOptions.generation<1)variantOptions.generation=(spec.ultra?.generation||0)+1;
  variants=L.variants(spec,{...variantOptions, generation:variantOptions.generation});
 }
 function copyMarkup(){
  const optional=editing()?'<div class="su-grid">'+Object.entries(groups).map(([k,v])=>button('copy-group',v,k,'',press(k===copyGroup))).join('')+'</div>':'';
  return '<input class="su-park-search" type="search" placeholder="球場名で検索" aria-label="球場名で検索" '+attr('value',search)+'>'+
   rail('sort',{all:'全て',built:'収録',own:'自作',shared:'共有取込'},copySort,'su-wrap')+optional+
   '<div class="su-copy-rows">'+copyRows()+'</div>';
 }
 function copyRows(){
  if(copySort==='shared')return note('共有コードやファイルから読み込めます。')+button('import','共有から取り込む');
  const parks=P.parks.filter(p=>(!search.trim()||p.name.toLowerCase().includes(search.trim().toLowerCase()))&&(copySort==='all'||(copySort==='own')===!!(p.custom&&!p.preset)));
  if(copySource){
   const p=parks.find(p=>p.id===copySource);if(p){
    const src=L.sourceSpec(p),s=editing()?L.copy(spec,src,copyGroup):src;
    const desc=editing()?L.summary(spec,s):distance(s);
    return '<article class="su-source">'+title(esc(p.name))+
      note(p.custom?'球場のコピーを作ります。元データは変えません。':'距離・壁高はゲームの値。席・屋根・景観は編集可能な部品で近似し、実在モデルは複製しません。')+
      note((editing()?'対象：'+groups[copyGroup]+' / 固定 '+Object.keys(spec.ultra?.locks||{}).length+' 項目を保持。':'')+esc(desc))+
      (editing()?'<details><summary>変更する設定</summary>'+L.compare(spec,s).slice(0,100).map(v=>'<div class="su-note">'+esc(v.label||keyLabel(v.key))+' '+esc(v.before)+' → '+esc(v.after)+'</div>').join('')+'</details>':'')+
      row(button('source-back','選び直す'),button('copy-confirm',editing()?'反映する':'新しい球場を作る',p.id,'su-primary'))+'</article>';
   }
  }
  return parks.map(p=>button('source','<span>'+esc(p.name)+'</span><small>'+distance(p)+'</small>',p.id,'su-listrow')).join('')||note('該当する球場はありません。');
 }

 const weatherNames={clear:'晴れ',rain:'雨',cloudy:'曇り'};
 const windLabel=w=>typeof w==='number'?num(w):num(Math.hypot(w?.x||0,w?.y||0));
 const outcomes={short:'手前で止まる',wall:'フェンス直撃',over:'フェンス越え',pole:'ポール直撃','ground-rule':'バウンド越え',foul:'ファウル'};
 function trialBox(r,name){
  const w=r.wall,height=w.crossingHeight!=null?num(w.crossingHeight)+' m':'未到達';
  const touchdown=r.firstBounce?'着地 '+num(Math.hypot(r.firstBounce.x,r.firstBounce.y))+' m':'着地なし';
  return '<article class="su-result"><small>'+name+'</small><b>'+esc(outcomes[r.outcome]||r.outcome)+'</b><strong>'+num(w.distance)+' m</strong><span>壁高 '+num(w.height)+' m</span><span>到達高 '+height+'</span><span>'+touchdown+'</span><span>'+weatherNames[r.weather]+'・風 '+windLabel(r.wind)+' m/s</span>'+(r.roofHit?'<b>天井に接触</b>':'')+'</article>';
 }
 function tryPanel(){
  const before=trialCompare==='prior'?'直前':'編集開始時';
  return row(button('practice','打撃で1打席','bat','su-primary'),button('practice','投球で1打席','pitch','su-primary'))+
   note('通常の成績・セーブには残りません。')+title('同じ打球で比べる')+
   rail('direction',{0:'左翼線',1:'左中間',2:'中堅',3:'右中間',4:'右翼線'},direction,'su-directions')+
   rail('shot',{liner:'ライナー',fly:'高いフライ',wall:'フェンス際',ground:'ゴロ'},shotType,'su-wrap')+
   '<div class="su-split"><b>比較元</b>'+rail('compare-from',{initial:'編集開始時',prior:'直前'},trialCompare)+'</div>'+
   row(button('hit',icon('play')+'試し打ち','','su-highlight'),nav('conditions','試写条件'))+
   (trial?'<div class="su-grid">'+trialBox(trial.before,before)+trialBox(trial.after,'現在')+'</div>'+
   note('同一の発射条件：初速 '+num(trial.after.shot.speed)+' m/s・角度 '+num(trial.after.shot.launch)+'°・1/120秒刻み。破線が'+before+'、実線が現在。守備・ランダムなイレギュラーは除外。'):'')+
   note('天候や風がランダムのときは晴れ・無風。屋根を閉じると風雨は無効です。');
 }
 function conditions(){
  const s=testSpec(spec),env={...temp};
  return note('この画面の変更は試写だけ。「球場に反映」で保存する設定に移せます。')+
   rail('light-time',{day:'昼',night:'夜'},s.daylight)+rail('lighting',{true:'点灯',false:'消灯'},env.lights??s.daylight==='night')+
   (s.venue==='retractable'?rail('temp-roof',{open:'屋根を開く',closed:'屋根を閉じる'},s.roofOpen):'')+
   (indoor(s)?note('閉鎖中は風雨なし。外の設定は保持します。'):rail('weather',weatherNames,s.weather))+
   (indoor(s)?'':numeric('temp:windSpeed','風速',s.windMode==='fixed'?s.windSpeed:0,0,15,.5,'m/s',false)+numeric('temp:windDirection','風向（中堅＝0°）',s.windDirection,0,359,1,'°',false))+
   numeric('temp:crowd','観客の入り',s.crowd,0,100,5,'%',false)+
   row(button('temp-reset','元の条件'),button('temp-apply','球場に反映','','su-primary'))+
   (temp.lights!=null?note('点灯・消灯は試写専用です。'):'')+nav('try','試し打ちへ');
 }
 function testSpec(s){
  const {lights,...patch}=temp;
  return {...s,...patch};
 }
 function test(){
  const opts={direction,type:shotType};
  const now=testSpec(spec),past=testSpec(trialCompare==='prior'?prior:initial);
  // Compare the same launch and weather. Each roof decides independently
  // whether to admit that weather, just as it does in the live game.
  for(const key of ['windMode','windSpeed','windDirection','weather'])past[key]=now[key];
  const before=testHit(past,opts),after=testHit(now,opts);
  if(!['overview','flight'].includes(view))setView('overview');
  stopTrial();trial={before,after,t:0};
  delta=false;const sc=q('.su-scroll');mountPanel(sc.scrollTop);
  const result=q('.su-result');
  if(result&&result.getBoundingClientRect().bottom>sc.getBoundingClientRect().bottom)sc.scrollTop+=Math.max(0,result.getBoundingClientRect().bottom-sc.getBoundingClientRect().bottom)+4;
  const birth=performance.now(),total=Math.max(before.samples.at(-1)?.t||0,after.samples.at(-1)?.t||0);
  const draw=now=>{
   if(!trial||disposed)return;
   trial.t=matchMedia('(prefers-reduced-motion: reduce)').matches?total:Math.min(total,(now-birth)*.003);updateOverlay();
   if(trial.t<total)trailFrame=requestAnimationFrame(draw);
  };
  draw(birth);
 }
 function stopTrial(){
  cancelAnimationFrame(trailFrame);trial=null;if(editing()&&preview)updateOverlay();
 }
 function editorMenu(){
  const group=(name,items)=>title(name)+'<div class="su-grid">'+items.map(k=>nav(k,panels[k])).join('')+'</div>';
  return group('設計',['base','copy','variants','locks','shape','ground'])+
   group('球場の中と外',['seats','stands','bench','backstop','roof','facilities','landscape','environment'])+
   group('チーム・演出',['brand','ads','vision','events'])+
   group('調整・テスト',['try','conditions','details','save'])+
   row(button('entry','球場一覧へ','saved'),button('reset','球場全体を初期化','','su-danger'));
 }
 function external(){
  if(['brand','ads','vision','events'].includes(panel)){
   const addon=q('.su-addon');
   const config={teams:teamList,team:selectedTeam,section:panel,zone:kind==='ad'?(pickedAd?.section||zone):'all',slot:kind==='ad'?pickedAd?.slot:undefined,onTeam:t=>{if(t?.id)selectedTeam=t;},getSpec:()=>spec,commit:(next,desc)=>commit(next,desc),previewEvent:what=>preview?.group?.userData?.parkDisplay?.preview?.(what)};
   addon.innerHTML=B.panel(spec,config);
   addonCleanup=B.bind(addon,config);
  }
  if(['save','import','share'].includes(panel)){
   const parent=q('.su-addon');
   addonCleanup=D.panel(parent,{spec:saveSpec(),getSpec:saveSpec,section:panel,
    update:(s,desc,opts)=>{
     const apply=()=>{if(opts?.asNew){start({...s,id:undefined},null);notify(desc||'新しい球場を作りました');}else{commit(s,desc||'反映しました');notify(desc||'反映しました');}};
     if(opts?.asNew&&dirty)askReplace(apply);else apply();
    },
    onSave:didSave,onError:e=>{saveErr=e.message||String(e);setStatus();fail(e);},
    onMatch:match,onDelete:id=>deleted(id),notify});
  }
 }
 function saveSpec(){
  const stamp=baseline?.ultra?.updatedAt;
  const s={...spec,id:editId||undefined};
  if(stamp&&s.ultra)s.ultra={...s.ultra,updatedAt:stamp};
  if(baseline.updatedAt)s.updatedAt=baseline.updatedAt;
  return s;
 }
 function deleted(id){
  onDeleted?.(id);if(id===editId||readDraft()?.editId===id)D.discardDraft();
  showEntry('saved');notify('球場を削除しました');
 }
 function panelMarkup(){
  switch(panel){
   case 'audit':return checks();
   case 'quick':return quick();
   case 'menu':return editorMenu();
   case 'base':return row(nav('copy','好きな球場を組み合わせる'),thumbsRail())+note('固定した箇所を残して変更します。')+templateCards();
   case 'ideas':return ideas();
   case 'shape':return shape();
   case 'ground':return row(button('tone','芝を暗く','-1'),button('tone','芝を明るく','1'))+legacy(['turfColor','surface','infield','mow','foulWidth'])+numeric('mowAngle','芝の刈り向き',get('mowAngle')??0,-180,180,1,'°')+nav('brand','芝の文字・マーク')+legacy(['clayColor','trackColor','trackWidth','infieldSize'])+title('打球に影響する設定')+legacy(['bounce','roll','wallRebound'])+resetRow();
   case 'seats':return seats();
   case 'bench':return bench();
   case 'backstop':return rail('backstop',{broadcast:'中継風',close:'最前列が近い',dark:'落ち着いた暗色'},get('backstop')||'broadcast','su-wrap')+row(button('view','投手から見る','pitcher'),button('view','遠景で本塁裏','backstop'),nav('ads','広告'))+legacy(['foulWidth','wallColor']);
   case 'roof':return roof();
   case 'landscape':return landscape();
   case 'environment':return row(nav('events','音・演出'),nav('conditions','試写条件'))+field('daylight')+(indoor(spec)?note('屋根が閉じている間は風雨なし。設定は開いたときに戻ります。')+nav('roof','屋根を変更'):legacy(['weather','windMode'])+(spec.windMode==='fixed'?legacy(['windSpeed','windDirection']):''))+nav('conditions','保存せず試す');
   case 'stands':return row(nav('seats','区画の席'),nav('roof','屋根・照明'))+legacy(['standLayout','standRows','standSlope','seatColor','crowd'])+resetRow();
   case 'facilities':return row(nav('backstop','本塁裏'),nav('roof','照明・屋根'))+row(nav('vision','ビジョン'),nav('bench','ベンチ'),nav('ads','広告'))+field('boardPosition')+numeric('boardShift','ビジョンの左右位置',get('boardShift'),-15,15,1,'°')+numeric('boardDepth','ビジョンの後退',get('boardDepth'),0,28,1,'m')+numeric('lightTurn','照明塔の回転',get('lightTurn'),-30,30,1,'°')+legacy(['eyeWidth','eyeHeight','eyeColor','lightLayout','lightCount','lightHeight','bullpen','dugoutOffset','dugoutSize','dugoutColor','adText','adColor']);
   case 'copy':return copyMarkup();
   case 'locks':return locks();
   case 'details':return details();
   case 'variants':if(!variants)suggest();return variantMarkup();
   case 'try':return tryPanel();
   case 'conditions':return conditions();
   case 'save':case 'share':case 'import':return rail('panel',{save:'保存',share:'共有・書出',import:'取込'},panel)+row(button('entry','球場一覧','saved'),button('entry','新しく作る','templates'))+'<div class="su-addon"></div>';
   case 'brand':case 'events':case 'vision':case 'ads':return (panel==='brand'?row(nav('ads','看板'),nav('landscape','背景'),nav('vision','ビジョン')):'')+(panel==='events'?nav('conditions','昼夜・照明を試す'):'')+'<div class="su-addon"></div>';
   default:return quick();
  }
 }
 function placeHistory(){
  const buttons=q('.su-history'),header=q('.su-bar'),dock=q('.su-top');
  if(!buttons||!header||!dock)return;
  if(header.clientWidth<424){if(buttons.parentNode!==dock)dock.insertBefore(buttons,dock.querySelector('[data-su="home"],[data-su="panel"]'));}
  else if(buttons.parentNode!==header)header.insertBefore(buttons,q('[data-su="try"]'));
 }
 function mountPanel(scroll=0){
  if(!editing()||disposed)return;
  const root=q('.su-editor');
  root.dataset.tool=panel==='shape'?page:panel;
  root.classList.toggle('su-large',large);
  root.classList.toggle('su-review',!!proposal);
  const expanded=q('.fe-extra')?.open&&q('.su-scroll').dataset.page===page;
  q('.su-tabs').innerHTML=rail('tab',tabs,tabOf[panel]||panel);
  cleanPanel();const sc=q('.su-scroll'),head=q('.su-top');
  const historyButtons=q('.su-history');
  if(historyButtons?.parentNode===head)q('.su-bar').insertBefore(historyButtons,q('[data-su="try"]'));
  head.innerHTML=(panel==='quick'?'<strong>'+icon('flag')+'かんたん設計</strong>':ib('parent','back','1つ戻る')+'<strong>'+esc(panels[panel])+'</strong>')+
   (panel!=='quick'?ib('home','flag','かんたん設計'):'')+
   (panel==='menu'?nav('details','詳細'):button('panel',icon('grid')+'<span>メニュー</span>','menu','su-nav',attr('aria-label','メニュー')));
  sc.innerHTML=(shapeContext&&targets[kind]===panel?'<div class="su-context">'+row(button('local','この場所だけ'),button('multi','まとめて変更'),nav('details','数値で調整'))+'</div>':'')+panelMarkup();
  if(panel==='shape'){
   head.innerHTML=ib('parent','back','戻る')+'<strong>'+(measuring()?names[index]+'の'+(page==='height'?'高さ':'距離'):page==='preset'?'形を選ぶ':fencePages[page])+'</strong>'+
    button('expand',large?'縮小':'広げる')+button('panel',icon('grid'),'menu','su-nav',attr('aria-label','メニュー'));
  }else head.insertAdjacentHTML('beforeend',button('expand',large?'縮小':'広げる','','su-expand'));
  sc.dataset.page=page;
  if(expanded&&q('.fe-extra'))q('.fe-extra').open=true;
  placeHistory();external();sc.scrollTop=scroll;renderThumbs();
 }
 function go(k,back=false){
  if(!editing()||!panels[k])return;
  resetGesture();if(k!=='try')stopTrial();
  if(k!=='ideas')challenge=null;
  if(panel!==k){
   if(proposal){proposal=null;schedule3d();}
   if(panel==='shape'){showOld=false;delta=false;setView('overview');camSaved=null;}
   large=false;
   if(k==='shape'){page=angleMode;fine=!!(index%2);showOld=false;delta=false;}
  }
  if(!back&&panel!==k)previousPanel=panel;
  if(k==='copy'){copySource=null;search='';}
  if(k==='variants'&&!variants)suggest();
  panel=k;if(k!=='seats')rangeTarget='one';
  if(targets[kind]!==k)shapeContext=false;
  const act=Object.entries(targets).find(([,p])=>p===k)?.[0];
  if(!shapeContext){kind=act||'';pickedAd=null;}
  if(k==='shape'&&mode==='3')index=Math.round(index/4)*4;
  if(k==='audit'||k==='seats'&&view==='plan')setView('overview');
  if(k==='shape'){shapeContext=false;zone=sectionOf(index);focusFence();}else if(view==='elevation'||view==='plan'&&k==='seats')setView('overview');
  if(k==='seats'){shapeContext=false;seatZones=[zone];if(strikeCorners)setView('overview');}
  if(k==='bench'&&['first','third'].includes(zone))side=zone;
  if(k==='roof'&&!shapeContext){if(strikeCorners)setView('overview');hideRoof=false;}
  if(k==='details'&&!fields.size)notify('既存項目を読み込めません');
  mountPanel();refreshChrome();if(k==='roof')schedule3d();else drawSelection();defer();
 }
 function refreshChrome(){
  if(!editing()||!q('.su-stage'))return;
  if(panel==='shape'){
   q('.su-views').innerHTML=rail('f-page',fencePages,page);
   q('.su-aids').innerHTML=page==='look'?button('return-camera','全景に戻る','','su-float'):page==='preset'&&proposal?'<b class="fe-hint">プレビュー中・未確定</b>':'';
   updateOverlay();return;
  }
  q('.su-views').innerHTML=rail('view',views,view)+ib('return-camera','reset',camSaved?'元の視点と拡大率へ':'視点・拡大率をリセット');
  const issues=L.inspect(spec);
  q('.su-aids').innerHTML=button('panel','チェック'+(issues.length?' '+issues.length:''),'audit','su-float'+(issues.some(i=>i.patch)?' su-alert':''))+button('panel',Object.keys(temp).length?'試写中':'試写条件','conditions','su-float',press(!!Object.keys(temp).length))+
    (['dome','retractable'].includes(spec.venue)||spec.ultra?.canopy&&spec.ultra.canopy!=='none'||Object.values(spec.ultra?.sections||{}).some(z=>z.covered)?button('roof-toggle',hideRoof?'屋根を表示':'屋根を隠す','','su-float'):'')+
    (view==='overview'?button('points',showPoints?'ラベル非表示':'寸法','','su-float'):'')+
    (summary?button('old',icon('compare')+(showOld?'現在へ':'変更前'),'','su-float',press(showOld)):'');
  updateOverlay();
 }
 function setView(v){
  if(!(views[v]||['backstop','flight','elevation'].includes(v))||!preview)return;
  resetGesture();
  if(view!==v&&!camSaved)camSaved={view,...currentCamera(),hideRoof};
  view=v;hideRoof=['overview','free','plan','elevation','defense'].includes(v);preview.view=v;if(v==='overview'){preview.angle=0;preview.elev=.92;preview.zoom=1;}
  refresh3d();refreshChrome();defer();
 }
 function returnCamera(){
  if(camSaved){const {view:v,hideRoof:h,...cam}=camSaved;
   view=v;hideRoof=h;preview.setView(v);Object.assign(preview,cam);camSaved=null;
  }else{view='overview';hideRoof=true;preview.view=view;Object.assign(preview,{angle:0,elev:.88,zoom:1});}
  refresh3d();refreshChrome();defer();
 }
 function refresh3d(){
  if(!preview||!editing()||disposed)return;
  const s=testSpec(proposal?.next||(showOld?prior:spec));
  strikeCorners=null;
  q('.su-still')?.remove();
  if((view==='batter'||view==='pitcher')&&options.renderPlate&&!trial){
   try{strikeCorners=options.renderPlate(q('.su-stage'),s,view,selectedTeam?.id);updateOverlay();return;}
   catch(e){q('.su-still')?.remove();console.warn('Still unavailable',e);notify('球場のみ表示します');}
  }
  preview.update(S.makePark(s,'custom-editor-preview'),{view,index,hideRoof,lights:temp.lights,daylight:s.daylight,crowd:temp.crowd,weather:s.weather});
  drawSelection();
 }
 function schedule3d(){
  cancelAnimationFrame(previewFrame);previewFrame=requestAnimationFrame(()=>{previewFrame=null;refresh3d();});
 }
 function drawSelection(){
  if(!preview||!editing())return;
  preview.setSelection?.(showOld?'':kind,zone);updateOverlay();
 }
 function scheduleProjection(){requestAnimationFrame(()=>{if(!disposed)updateOverlay();});}
 function dragHeight(){return angleMode==='height';}
 function focusFence(){
  if(!preview)return;
  preview.zoom=1;
  setView(measuring()?(dragHeight()?'elevation':'plan'):page==='look'?'batter':page==='preset'?'plan':'overview');
 }
 function syncMeasure(){
  const range=q('[data-fence-range]');if(!range)return;
  const key=range.dataset.fenceRange;range.value=spec[key];
  for(const b of qa('[data-su=location]'))b.querySelector('small').textContent=num(spec[(dragHeight()?S.HEIGHTS:S.DISTANCES)[+b.dataset.value]])+'m';
  for(const b of qa('[data-su=nudge]'))b.disabled=+b.dataset.value<0?spec[key]<=+range.min:spec[key]>=+range.max;
 }
 function wallPoint(s,i,base=false){
  const a=(i-4)*Math.PI/16,r=s[S.DISTANCES[i]];
  return preview.project(Math.sin(a)*r,base?0:s[S.HEIGHTS[i]],Math.cos(a)*r);
 }
 function updateOverlay(){
  if(!preview||!editing()||disposed)return;
  const layer=q('.su-overlay'),handles=q('.su-handles'),diff=q('.su-diff');if(!layer)return;
  const w=layer.clientWidth,h=layer.clientHeight,scale=Math.min(2,devicePixelRatio||1);
  if(w<1||h<1)return;
  if(layer.width!==Math.round(w*scale)||layer.height!==Math.round(h*scale)){layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);}
  const ctx=layer.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  if(strikeCorners){
   handles.innerHTML='';diff.hidden=true;
   ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.beginPath();
   strikeCorners.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke();
   return;
  }
  const draw=(points,stroke,dashed=false,width=2)=>{
   ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dashed?[6,4]:[]);ctx.beginPath();let first=true;
   for(const p of points){
    if(!p?.visible||Math.abs(p.x)>w*2||Math.abs(p.y)>h*2){first=true;continue;}
    if(first){ctx.moveTo(p.x,p.y);first=false;}else ctx.lineTo(p.x,p.y);
   }
   ctx.stroke();ctx.setLineDash([]);
  };
  const wall=(s,col,dash)=>{const p=S.makePark(s,'overlay'),points=[];
   for(let j=0;j<=48;j++){const a=(j/48-.5)*Math.PI/2,r=P.wallDistance(p,a);points.push(preview.project(Math.sin(a)*r,P.fenceHeight(p,a),Math.cos(a)*r));}
   draw(points,col,dash);
  };
  const data=dragSpec||proposal?.next||spec;
  const obscured=view==='overview'&&!hideRoof&&indoor(testSpec(data));
  if(!obscured&&(proposal||dragSpec||panel!=='shape'&&(delta||showOld)))wall(proposal||dragSpec?spec:prior,'#f8ffff',true);
  if(!obscured&&(dragSpec||measuring()||proposal||panel!=='shape'&&delta||trial))wall(data,'#ffe251',false,2.3);
  let html='';
  if(!obscured&&!trial&&!showOld&&(measuring()||showPoints&&view==='overview'&&['quick','ideas'].includes(panel))){
   const candidates=measuring()?[index]:[0,4,8];
   if(measuring()&&!dragHeight()){
    const home=preview.project(0,.1,0),end=wallPoint(data,index);
    draw([home,end],'#092d56',false,5);draw([home,end],'#ffe147',true,3);
    for(const i of points()){
     const pt=wallPoint(data,i);ctx.beginPath();ctx.arc(pt.x,pt.y,i===index?8:5,0,Math.PI*2);
     ctx.fillStyle=i===index?'#ffcf22':'white';ctx.fill();ctx.strokeStyle='#12355e';ctx.lineWidth=2;ctx.setLineDash([]);ctx.stroke();
    }
   }
   const taken=[];
   for(const i of candidates){
    const p=wallPoint(data,i);if(!p?.visible||p.x<0||p.x>w||p.y<0||p.y>h)continue;
    const selected=panel==='shape'&&i===index,height=panel==='shape'&&dragHeight(),v=num(data[height?S.HEIGHTS[i]:S.DISTANCES[i]]);
    const px=clamp(p.x,selected?55:29,w-(selected?55:29)),py=clamp(p.y-27,23,h-24);
    if(taken.some(([x,y])=>Math.abs(px-x)<61&&Math.abs(py-y)<44))continue; taken.push([px,py]);
    ctx.fillStyle=selected?'#ffce22':'#f6fbff';ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();
    html+=button('handle','<span>'+(selected?names[i]+' ':'')+v+'<small>m</small></span>',i,'su-handle'+(selected?' current':''),attr('aria-label',names[i]+(height?' 高さ ':' 距離 ')+v+' m')+attr('style','left:'+px+'px;top:'+py+'px;'));
   }
  }
  if(view==='elevation'){
   const a=(index-4)*Math.PI/16,r=data[S.DISTANCES[index]]-1.2,offset=index<4?2:-2;
   const player=y=>preview.project(Math.sin(a)*r+Math.cos(a)*offset,y,Math.cos(a)*r-Math.sin(a)*offset);
   const foot=player(0),top=player(1.8),size=foot.y-top.y;
   if(size>0){
    ctx.font='bold 12px sans-serif';ctx.fillStyle='#092441';ctx.fillRect(foot.x-21,foot.y+2,42,17);ctx.fillStyle='white';ctx.fillText('1.8 m',foot.x-16,foot.y+15);
   }
  }
  if(panel==='audit')for(const issue of L.inspect(data)){
   const z=preview.group.userData.layout?.zones[issue.zone];if(!z)continue;
   draw(Array.from({length:17},(_,i)=>{const [x,y,d]=z.path(i/16,z.start,z.clearance);return preview.project(x,y,d);}),issue.patch?'#ff354e':'#ffc433',false,6);
  }
  if(handles.innerHTML!==html)handles.innerHTML=html;
  const info=dragSpec&&gesture?names[gesture?.idx]+' '+(dragHeight()?'高さ ':'')+num(dragSpec[gesture?.key])+' m':showOld?'変更前を表示中':delta?'直前の変更：'+summary:'';
  diff.style.top=dragSpec&&gesture?clamp(gesture.y+((gestures.values().next().value?.y??gesture.y)-gesture.y)-layer.getBoundingClientRect().top-66,4,h-38)+'px':'';diff.style.bottom=dragSpec&&gesture?'auto':'';
  diff.hidden=!info||panel==='shape'&&(!dragSpec||!gesture);diff.textContent=info;
  if(trial){
   for(const [value,color,old] of [[trial.before,'#fff',true],[trial.after,'#ffdc35',false]]){
    const points=value.samples.filter(p=>p.t<=trial.t).map(b=>preview.project(b.x,b.z,b.y));
    draw(points,'#0b2c55a6',old,4.5);draw(points,color,old,2.7);
    const tip=points.at(-1);
    if(tip?.visible){ctx.beginPath();ctx.fillStyle=color;ctx.arc(tip.x,tip.y,4.5,0,Math.PI*2);ctx.fill();}
    for(const event of value.events){if(event.t<=trial.t&&Number.isFinite(event.z)){const p=preview.project(event.x,event.z,event.y);if(p.visible){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.arc(p.x,p.y,6,0,Math.PI*2);ctx.stroke();}}}
   }
  }
 }


 // One pointer is a tentative transaction. A second pointer cancels a
 // pending edit before zooming; no geometry/history survives interruption.
 function resetGesture(){
  const stage=q('.su-stage');
  const ids=[...gestures.keys()];gestures.clear();
  gesture=null;pinch=0;dragSpec=null;paintZones=[];
  for(const id of ids){if(stage?.hasPointerCapture(id))stage.releasePointerCapture(id);}
 }
 function relens(){if(!preview)return;preview.render();updateOverlay();defer();}
 function zoom(ratio){
  if(!preview||!Number.isFinite(ratio)||measuring()||proposal)return;
  preview.zoom=clamp(preview.zoom*ratio,.72,1.85);relens();
 }
 function span(){
  const [a,b]=[...gestures.values()];
  return Math.hypot(a.x-b.x,a.y-b.y);
 }
 function paint(z){
  if(!zones.includes(z)||paintZones.includes(z))return;
  paintZones.push(z);
  if(gesture?.erase&&seatZones.length>1)seatZones=seatZones.filter(v=>v!==z);
  else if(!seatZones.includes(z))seatZones.push(z);
  zone=seatZones.includes(z)?z:seatZones.at(-1);
  for(const b of qa('[data-su="paint"]'))b.setAttribute('aria-pressed',String(seatZones.includes(b.dataset.value)));
  drawSelection();
 }
 function chooseZone(z){
  zone=z;
  if(z==='first'||z==='third')side=z;
  if(zones.indexOf(z)<5)index=zones.indexOf(z)*2;
 }
 function chooseIndex(i){
  index=clamp(i,0,8);zone=sectionOf(index);kind='wall';
  if(index%4)mode='9';if(index%2)fine=true;if(view==='elevation')schedule3d();
 }
 function selectPart(p){
  if(!p||!targets[p.kind])return;
  if(zones.includes(p.section))chooseZone(p.section);
  if(p.kind==='wall')chooseIndex(p.index??index);
  pickedAd=p.kind==='ad'?{slot:p.slot,section:p.section}:null;
  kind=p.kind;shapeContext=true;rangeTarget='one';linked=false;go(targets[kind]);
 }
 function pointerDown(e){
  if(!editing()||e.button!==0||confirmCallback)return;
  const stage=q('.su-stage'),canvas=q('#stadium-preview3d'),target=e.target.closest('[data-su="handle"]'),cell=e.target.closest('[data-su="paint"]');
  if(strikeCorners||proposal||!(e.target===canvas||cell||target))return;
  e.preventDefault();
  const x=e.clientX,y=e.clientY;
  gestures.set(e.pointerId,{x,y});
  stage.setPointerCapture(e.pointerId);
  if(gestures.size>1){
   gesture=null;dragSpec=null;paintZones=[];pinch=span();updateOverlay();return;
  }
  let idx=target?+target.dataset.value:null;
  if(idx===null&&measuring()&&page==='dist'){
   const box=stage.getBoundingClientRect();
   let best=23;
   for(const i of points()){
    const pt=wallPoint(spec,i),d=Math.hypot(x-box.left-pt.x,y-box.top-pt.y);
    if(d<best){best=d;idx=i;}
   }
  }
  const height=panel==='shape'&&dragHeight(),key=idx!==null?(height?S.HEIGHTS:S.DISTANCES)[idx]:'';
  const brushing=cell||panel==='seats'&&rangeTarget==='paint';
  gesture={x,y,idx,key,height,cam:currentCamera(),s:spec,brushing:!!brushing,cell:!!cell};
  if(brushing){
   const z=cell?cell.dataset.value:preview?.pick(x,y)?.section;
   gesture.erase=seatZones.includes(z);paint(z);
  }
 }
 function pointerMove(e){
  if(!gestures.has(e.pointerId))return;
  e.preventDefault();
  const x=e.clientX,y=e.clientY;
  gestures.set(e.pointerId,{x,y});
  if(gestures.size>1){
   const d=span();if(pinch>6&&d>6)zoom(pinch/d);pinch=d;return;
  }
  if(!gesture||!preview)return;
  const {idx,key,height,cam,s,brushing,cell}=gesture;
  if(brushing){
   const z=cell?document.elementFromPoint(x,y)?.closest('[data-su="paint"]')?.dataset.value:preview.pick(x,y)?.section;
   paint(z);return;
  }
  const dx=x-gesture.x,dy=y-gesture.y;
  if(!gesture.moved&&Math.hypot(dx,dy)<5)return;
  gesture.moved=true;
  if(key){
   if(spec!==s){resetGesture();updateOverlay();return;}
   const a=wallPoint(s,idx),b=wallPoint({...s,[key]:s[key]+1},idx);
   const vx=b.x-a.x,vy=b.y-a.y,len=Math.hypot(vx,vy);
   const change=height?-dy/Math.max(3,Math.abs(vy)):len<.18?-dy/3:(dx*vx+dy*vy)/(len*Math.max(1,len));
   const step=height?.5:1;
   const value=+((Math.round((s[key]+change)/step)*step).toFixed(2));
   dragSpec=L.edit(s,fencePatch(key,value),{mirror:false,simple:mode==='3'});
   updateOverlay();return;
  }
  if(view==='plan'||view==='elevation'||measuring())return;
  if(view!=='overview'&&view!=='free'){
   if(!camSaved)camSaved={view,...cam,hideRoof};
   view='free';hideRoof=true;refresh3d();refreshChrome();
  }
  preview.angle=cam.angle+dx*.009;preview.elev=clamp(cam.elev+dy*.007,.67,1.48);
  relens();
 }
 function pointerEnd(e){
  if(!gestures.has(e.pointerId))return;
  gestures.delete(e.pointerId);
  if(e.type!=='pointerup'){resetGesture();updateOverlay();return;}
  if(gestures.size)return;
  const g=gesture,next=dragSpec;resetGesture();
  if(!g||showOld)return;
  if(g.brushing){mountPanel(q('.su-scroll').scrollTop);drawSelection();return;}
  if(g.key){
   if(panel!=='shape')angleMode='dist';
   chooseIndex(g.idx);
   if(next&&g.s===spec){commit(next,'壁を変更');if(panel!=='shape')go('shape');}
   else if(measuring()){redraw(true);schedule3d();}else {shapeContext=true;go('shape');}
  }else if(panel==='shape')return;else if(!g.moved&&preview)selectPart(preview.pick(e.clientX,e.clientY));
 }
 function showRows(){
  const el=q('.su-copy-rows');if(el)el.innerHTML=copyRows();
 }
 function redraw(reset=false){
  if(editing()){mountPanel(reset?0:q('.su-scroll').scrollTop);drawSelection();defer();}
  else {const container=q('.su-library');if(container){container.innerHTML=copyMarkup();if(reset)container.scrollTop=0;}}
 }
 function setTemp(patch){
  temp={...temp,...patch};stopTrial();redraw();refreshChrome();schedule3d();
 }
 function activate(b,e){
  const a=b.dataset.su,v=b.dataset.value;
  if(proposal&&!['discard-shape','apply-shape','expand'].includes(a)){notify('「この形に決定」か「やめる」を選んでください');return;}
  if(confirmCallback&&a!=='confirm'&&a!=='cancel')return;
  switch(a){
   case 'back':close();break;
   case 'confirm':{const fn=confirmCallback;dismiss();fn?.();break;}
   case 'cancel':dismiss();break;
   case 'entry':if(!editing()||flush())showEntry(v);break;
   case 'resume':{const d=readDraft();if(d?.spec)start(d.spec,d.editId,d);else notify(draftsError||'下書きを読み込めません');break;}
   case 'thumb-view':thumbView=v;if(editing())redraw();else showEntry(landing);break;
   case 'template':{
    const t=catalogue.find(t=>t.id===v);
    if(editing()){commit(L.template(v,spec,{team:selectedTeam}),'ベースを変更',false);go('quick');}
    else askReplace(()=>start(templateSpec(t)));break;
   }
   case 'edit':case 'duplicate':case 'share':{
    const s=saved().find(p=>p.id===v);if(!s){notify('保存した球場を確認できません');break;}
    askReplace(()=>{
     if(a==='duplicate')start({...s,id:undefined,name:s.name.slice(0,20)+' コピー'});
     else {start(s,s.id);if(a==='share')go('share');}
    });break;
   }
   case 'delete':{
    const s=saved().find(p=>p.id===v);if(!s)break;
    ask('球場を削除しますか？','「'+s.name+'」を一覧から削除します。元に戻せません。','削除',()=>{if(D.remove(v))deleted(v);else notify('削除できませんでした');});break;
   }
   case 'import':
    if(editing())go('import');
    else askReplace(()=>{start(templateSpec(L.templates[0]));dirty=false;go('import');syncHeader();});
    break;
   case 'source':case 'source-back':{
    copySource=a==='source'?v:null;showRows();
    const sc=q('.su-scroll')||q('.su-library');sc.scrollTop=0;break;
   }
   case 'copy-group':copyGroup=v;redraw();break;
   case 'sort':copySort=v;copySource=null;redraw(true);break;
   case 'copy-confirm':{
    const p=P.parks.find(p=>p.id===v);if(!p)break;
    const source=L.sourceSpec(p);
    if(editing()){commit(L.copy(spec,source,copyGroup),'組み合わせました',false);go('quick');}
    else askReplace(()=>start({...source,id:undefined,name:p.name.slice(0,20)+' 改'}));break;
   }
   case 'save': save();break;
   case 'draft-retry':if(flush())notify('下書きを保存しました');break;
   case 'undo':case 'redo':history(a);break;
   case 'more':go('save');break;
   case 'try':go('try');break;
   case 'panel':go(v);break;
   case 'home':go('quick');break;
   case 'parent':{const p=previousPanel;previousPanel='quick';go(p===panel?'quick':p,true);break;}
   case 'team':if(selectedTeam&&B?.applyTeam)commit(B.applyTeam(spec,selectedTeam),'チーム色を反映');else go('brand');break;
   case 'variants':suggest(true);go('variants');break;
   case 'roll':suggest(true);redraw();break;
   case 'keep-colors':variantOptions.keepColors=!variantOptions.keepColors;suggest(true);redraw();break;
   case 'appearance':variantOptions.appearanceOnly=!variantOptions.appearanceOnly;suggest(true);redraw();break;
   case 'variant':if(+v)commit(variants?.[+v-1],'別案を反映',false);go('quick');break;
   case 'step':{
    const el=b.parentNode.querySelector('[data-num]');
    const n=clamp(+fieldValue(v)+Number(b.dataset.dir)*Number(el.dataset.step),+el.dataset.min,+el.dataset.max);
    setField(v,+n.toFixed(2));break;
   }
   case 'zone':chooseZone(v);seatZones=[zone];redraw();break;
   case 'scope':{
    rangeTarget=v;seatZones=[zone];if(v==='out'&&zones.indexOf(zone)>4)chooseZone('rf');if(v==='in'&&zones.indexOf(zone)<5)chooseZone('first');redraw();break;
   }
   case 'paint':if(!e.detail){gesture={erase:seatZones.includes(v)};paint(v);resetGesture();redraw();}break;
   case 'seat-type':setField('sections.'+zone+'.type',v);break;
   case 'tiers':setField('sections.'+zone+'.tiers',+v);break;
   case 'side':chooseZone(v);redraw();break;
   case 'link':linked=!linked;redraw();break;
   case 'opposite':{
    const opposite={first:'third',third:'first',lf:'rf',rf:'lf',lc:'rc',rc:'lc'}[zone];
    if(!opposite)break;
    const patch={};for(const key of ['type','tiers','rows','slope','color','accent','crowd','covered']){
     const target='sections.'+opposite+'.'+key;
     if(!L.isLocked(spec,target))patch[target]=get('sections.'+zone+'.'+key);
    }
    if(Object.keys(patch).length)updatePatch(patch,{mirror:false});
    else notify('反対側は固定されています。');break;
   }
   case 'handle':if(!e.detail){chooseIndex(+v);go('shape');}break;
   case 'shape-mode':mode=v;chooseIndex(v==='3'?Math.round(index/4)*4:index);redraw(true);break;
   case 'expand':large=!large;redraw();break;
   case 'f-page':fencePage(v);break;
   case 'location':chooseIndex(+v);redraw();break;
   case 'point-count':fine=v==='9';mode='9';if(!fine)chooseIndex(Math.round(index/2)*2);redraw(true);break;
   case 'nudge':{
    const k=(dragHeight()?S.HEIGHTS:S.DISTANCES)[index];
    setField(k,+clamp(spec[k]+Number(v),...S.LIMITS[k]).toFixed(2));break;
   }
   case 'apply-shape':{
    if(!proposal)break;
    const {key,next}=proposal;proposal=null;commit(next,fenceTools[key]);chooseIndex(key==='monster'?0:key==='deck'?8:4);
    fencePage(['high','monster'].includes(key)?'height':'dist');break;
   }
   case 'discard-shape':fencePage('preset');break;
   case 'axis':angleMode=v;focusFence();redraw(true);break;
   case 'tab':shapeContext=false;go(v);break;
   case 'finish':setField('finish',v);break;
   case 'contour':setField('fenceShape',v);break;
   case 'block':block(+v);break;
   case 'tone':setField('turfColor','#'+spec.turfColor.slice(1).match(/../g).map(x=>clamp(parseInt(x,16)+16*Number(v),0,255).toString(16).padStart(2,'0')).join(''));break;
   case 'fence-tool':{
    const next=toolSpec(v);
    if(v==='deck'&&!L.terraceInfo(spec,'right',6).canApply){terrace('right');break;}
    if(!L.compare(spec,next).length){notify('現在と同じ設定です');break;}
    proposal={key:v,next};delta=false;redraw(true);refreshChrome();schedule3d();break;
   }
   case 'repair':commit(L.repair(spec),'設備を自動修正');break;
   case 'issue':chooseZone(v);go(v==='first'?'bench':v==='home'?'backstop':'seats');break;
   case 'index-prev':case 'index-next':{
    const d=a==='index-prev'?-1:1;
    chooseIndex(mode==='3'?((index/4+d+3)%3)*4:(index+d+9)%9);redraw();break;
   }
   case 'mirror':mirror=!mirror;redraw();break;
   case 'mirror-from':commit(L.mirror(spec,v),'反対側へコピー');break;
   case 'terrace':terrace(v);break;
   case 'remove-terrace':terrace(v,0);break;
   case 'keep-lock':if(challenge)terrace(challenge.which,challenge.maxDepth);break;
   case 'unlock-terrace':if(challenge)terrace(challenge.which,challenge.depth,true);break;
   case 'cancel-terrace':challenge=null;redraw();break;
   case 'feature-set':case 'showpiece':showpiece(v);break;
   case 'feature':{
    const list=get('landscape.features')||[];
    setField('landscape.features',list.includes(v)?list.filter(t=>t!==v):[...list,v]);break;
   }
   case 'lock':commit(L.lock(spec,v,!L.isLocked(spec,v)),'固定を変更');break;
   case 'lock-all':case 'unlock-all':commit(L.lock(spec,L.keys(spec),a==='lock-all'),'固定を変更');break;
   case 'auto':commit(L.lock(spec,groupKeys(),false),'自動に戻しました');break;
   case 'zone-reset':commit(L.reset(spec,['shape','seats'].includes(panel)?zone:'all',groupsByPanel[panel]||'all',{unlock:true}),'初期化');break;
   case 'reset':ask('球場全体を初期化しますか？','「'+spec.name+'」の固定を解除してベースに戻します。','初期化',()=>{commit(L.reset(spec,'all','all',{unlock:true}),'初期化',false);go('quick');});break;
   case 'local':shapeContext=false;rangeTarget='one';linked=false;mirror=false;redraw(true);break;
   case 'multi':shapeContext=false;if(panel==='seats')rangeTarget=zones.indexOf(zone)<5?'out':'in';else if(panel==='bench')linked=true;else if(panel==='shape')mirror=true;else {go('menu');break;}redraw(true);break;
   case 'backstop':setField('backstop',v);break;
   case 'details-tab':detailsTab=v;detailsSearch='';redraw(true);break;
   case 'points':showPoints=!showPoints;refreshChrome();break;
   case 'old':showOld=!showOld;refresh3d();refreshChrome();break;
   case 'roof-toggle':hideRoof=!hideRoof;refreshChrome();schedule3d();if(panel==='roof')redraw();defer();break;
   case 'view':setView(v);if(panel==='shape')redraw();break;
   case 'return-camera':if(panel==='shape'){setView('overview');redraw();}else returnCamera();break;
   case 'light-time':setTemp({daylight:v});break;
   case 'lighting':setTemp({lights:v==='true'});break;
   case 'temp-roof':hideRoof=v==='open';setTemp({roofOpen:v});break;
   case 'weather':setTemp({weather:v});break;
   case 'temp-reset':temp={};hideRoof=view==='overview';setTemp({});break;
   case 'temp-apply':{
    const {lights,...patch}=temp;temp={};updatePatch(patch);refreshChrome();schedule3d();redraw();break;
   }
   case 'direction':direction=+v;stopTrial();redraw();break;
   case 'shot':shotType=v;stopTrial();redraw();break;
   case 'compare-from':trialCompare=v;stopTrial();redraw();break;
   case 'hit':test();break;
   case 'practice':flush();onPractice?.(testSpec(spec),v);break;
  }
 }
 listen(host,'click',e=>{
  const b=e.target.closest('[data-su]');if(!b||b.disabled)return;
  e.preventDefault();e.stopPropagation();
  try{activate(b,e);}catch(err){console.error('Stadium editor',err);fail(err);}
 });
 listen(host,'pointerdown',()=>{
  if(thumbJob){thumbHeld=true;clearTimeout(thumbTimer);stopIdle(idleJob);}
 },{capture:true,passive:true});
 for(const ev of ['pointerup','pointercancel','blur'])listen(window,ev,()=>{
  if(thumbHeld){thumbHeld=false;planThumb(300);}
 },{capture:true,passive:true});
 listen(host,'pointerdown',pointerDown);
 listen(host,'pointermove',pointerMove);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(host,ev,pointerEnd);
 listen(host,'wheel',e=>{if(preview&&e.target.closest('.su-stage')&&!e.target.closest('.su-aids')){e.preventDefault();zoom(Math.exp(e.deltaY*.001));}},{passive:false});
 listen(host,'input',e=>{
  const el=e.target;
  if(el.matches('.su-park-search')){search=el.value;copySource=null;showRows();}
  if(el.matches('.su-detail-search')){detailsSearch=el.value;q('.su-search-results').innerHTML=matchingFields();}
  if(el.matches('[data-num]')){pending={key:el.dataset.stadiumField,value:el.value};defer();}
  if(el.matches('[data-fence-range]')){
   const key=el.dataset.fenceRange;dragSpec=+el.value===spec[key]?null:L.edit(spec,fencePatch(key,+el.value),{simple:mode==='3'});
   q('.fe-value input').value=el.value;updateOverlay();
  }
  if(el.matches('[data-slide]'))el.parentNode.querySelector('[data-num]').value=el.value;
 });
 listen(host,'change',e=>{
  const el=e.target,k=el.dataset.stadiumField;
  if(!editing()||e.isComposing)return;
  try{
   if(el.id==='stadium-name'){const name=el.value.trim();if(name&&name!==spec.name)updatePatch({name},{redraw:['save','share','import'].includes(panel)});el.value=spec.name;}
   else if(el.matches('[data-num]'))inputNumber(el);
   else if(el.matches('[data-fence-range]')){dragSpec=null;setField(el.dataset.fenceRange,+el.value);}
   else if(el.matches('[data-slide]'))setField(el.dataset.slide,+el.value);
   else if(k)setField(k,k==='adText'?el.value:cast(k,el.value));
   else if(el.matches('.su-where')){chooseIndex(+el.value);redraw();}
   else if(el.matches('[data-variant]')){variantOptions[el.dataset.variant]=el.value;suggest(true);redraw();}
  }catch(err){console.error('Stadium field',err);fail(err);}
 });
 listen(host,'keydown',e=>{
  if(e.isComposing)return;
  if(proposal){if(e.key==='Escape')fencePage('preset');if(e.key==='Escape'||e.ctrlKey||e.metaKey)e.preventDefault();return;}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(confirmCallback)dismiss();else if(editing()&&panel!=='quick')go('quick');else close();return;}
  const writing=e.target.matches('textarea,input,select');
  if(e.key==='Enter'&&e.target.matches('[data-num],#stadium-name')){e.preventDefault();e.target.blur();}
  if(!editing()||confirmCallback||!(e.metaKey||e.ctrlKey))return;
  const k=e.key.toLowerCase();
  if(k==='s'){e.preventDefault();e.target.blur();save();}
  else if(!writing&&(k==='y'||k==='z')){e.preventDefault();const step=k==='y'||e.shiftKey?'redo':'undo';if(step==='redo'?hist.canRedo:hist.canUndo)history(step);}
 });
 listen(window,'blur',()=>{resetGesture();updateOverlay();});
 listen(window,'pagehide',flush);
 listen(document,'visibilitychange',()=>{if(document.hidden){resetGesture();flush();}});
 if(options.resume?.spec)start(options.resume.spec,options.resume.editId,options.resume);
 else if(options.initialSpec)start(options.initialSpec,options.editId);
 else showEntry();
 if(options.practiceResult)notify(typeof options.practiceResult==='string'?options.practiceResult:'試し打ちから戻りました。');
 return Object.freeze({dispose,snapshot,refresh:refresh3d,state:snapshot});
}
export const NightStadiumUltra=Object.freeze({open});
