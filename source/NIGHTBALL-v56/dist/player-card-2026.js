(()=>{
 'use strict';
 const roster=globalThis.NightRoster26, traits=globalThis.NightTraits26;
 if(!roster||!traits)return;
 const {effects,rules}=traits;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const hand={R:'右',L:'左',S:'両'};
 const forms={standard:'スタンダード',legkick:'足上げ',open:'オープン',closed:'クローズド',upright:'直立',nostride:'ノーステップ',
  overhand:'オーバースロー',threequarter:'スリークォーター',sidearm:'サイドスロー',submarine:'アンダースロー'};
 const skills=p=>[...(effects[p.id]||[]),...(globalThis.NightHistorySkills?.get(p)||[])];
 const labels={exit:'打球初速',rivalTime:'相手のタイミング許容幅',rivalWidth:'相手のミート範囲',running:'打者走者の速度',stealSuccess:'二盗成功率',sacrifice:'送りバント成功率',swingProbability:'スイング確率',control:'制球',pitchWeight:'球種の選択比重',stealAttemptProbability:'二盗の試行率',
  timingErrorWidth:'相手CPUのタイミング誤差',strikeAimProbability:'ストライク狙い',outsideAimProbability:'ボール狙い',
  pullIntentProbability:'引っ張り狙い',groundIntentProbability:'ゴロ狙い',sweetSpotWidth:'ミート範囲',
  verticalContactWidth:'縦のミート範囲',horizontalContactWidth:'横のミート範囲',foulConversionProbability:'ファウルにする確率',
  earlyAllowanceMs:'早振りの許容時間',lateAllowanceMs:'振り遅れの許容時間',timingWindowMs:'タイミング許容幅'};
 const titles={batting:'打撃',pitching:'投球',fielding:'守備'};
 const cols={g:'試合',pa:'打席',ab:'打数',h:'安打',hr:'本塁打',rbi:'打点',sb:'盗塁',bb:'四球',so:'三振',avg:'打率',obp:'出塁率',
  slg:'長打率',ops:'OPS',ipText:'投球回',w:'勝',l:'敗',sv:'セーブ',hld:'ホールド',era:'防御率',whip:'WHIP',er:'自責点',
  po:'刺殺',a:'補殺',e:'失策',dp:'併殺',fpct:'守備率','2b':'二塁打','3b':'三塁打',tb:'塁打',sh:'犠打',sf:'犠飛',hbp:'死球',
  cs:'盗塁死',r:'得点',bf:'打者',gs:'先発'};
 const order={batting:'avg g pa ab h hr rbi sb ops obp slg so bb 2b 3b r tb hbp sh sf cs',
  pitching:'era g ipText w l sv hld so whip bb h hr er r bf gs hbp',fielding:'fpct g po a e dp'};
 const heading=(kind,k)=>kind==='pitching'?({so:'奪三振',h:'被安打',hr:'被本塁打',r:'失点',bb:'与四球',hbp:'与死球'})[k]||cols[k]:cols[k];
 const fmt=(k,v)=>v==null?'—':['era','whip'].includes(k)?v.toFixed(2):['avg','obp','slg','ops','fpct'].includes(k)?v.toFixed(3).replace(/^0\./,'.'):v;
 const normal=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[\s・,.-]/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const form=p=>forms[globalThis.NightValues26[p.id]?.[p.pos==='P'?'pitchingForm':'battingForm']];
 function search(p,q){
  const b=roster.info(p);
  if(!b)return false;
  if(/^#?\d+$/.test(q))return String(p.no)===q.replace(/^#/,'')||String(b.number)===q.replace(/^#/,'');
  const needle=normal(q);
  return !!needle&&[p.name,b.name,b.native,b.reading,b.latin,p.englishName,b.back,form(p),p.trait,b.history,
   ...skills(p).map(e=>rules[e.abilityId][0]),...(b.tags||[]).map(([id])=>rules[id][0])]
   .some(v=>normal(v).includes(needle));
 }
 function bioHTML(p){
  const b=roster.info(p);if(!b)return '';
  const names=[b.name,b.native,b.latin].filter((n,i,a)=>n&&a.indexOf(n)===i&&normal(n)!==normal(p.name));
  const size=[b.height&&esc(b.height)+' cm',b.weight&&esc(b.weight)+' kg'].filter(Boolean).join(' / ');
  const facts=[b.birth&&esc(b.birth)+' 生',size&&(b.converted?'約 ':'')+size,
   b.throws&&b.bats&&hand[b.throws]+'投'+hand[b.bats]+'打',form(p)].filter(Boolean);
  const number=b.numberStatus==='not_applicable'?'該当なし':b.numberStatus==='unverified'?'未確認':
   b.number!=null&&String(p.no)!==String(b.number)?b.number+'（登録時期・所属別）':null;
  const back=roster.korean(p)||roster.japanese(p)?roster.lettering(p):b.back;
  const extra=[['登録番号',number],['背ネーム',back===''?'表記なし':back],['出身地',b.origin],['経歴',b.history],['ドラフト',b.draft],['初出場',b.debut],['受賞歴',b.awards]].filter(([,v])=>v);
  if(!facts.length&&!names.length&&!b.reading&&!extra.length)return '';
  return '<div class="nb26-bio" data-no-localize>'+
   (b.reading&&(!roster.korean(p)||b.approximate)?'<div class="nb26-reading">'+esc(b.reading)+(b.approximate?'（読みの候補）':'')+'</div>':'')+
   (names.length?'<div class="nb26-latin">'+names.map(esc).join(' · ')+'</div>':'')+
   '<div class="nb26-facts">'+facts.map(x=>'<span>'+x+'</span>').join('')+'</div>'+
   (extra.length?'<details><summary>プロフィール詳細</summary><dl>'+extra.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></details>':'')+'</div>';
 }
 // Match-only presentation. No changes to snapshots, the online stream or RNG.
 const history=new WeakMap(),cycles=new WeakMap(),period=3000;
 function rotation(p){
  const items=[],names=new Set();
  function add(name,label,tone){
   if(!name||name==='なし'||names.has(name))return;
   items.push({name,label,tone});names.add(name);
  }
  for(const e of skills(p).sort((a,b)=>Number(a.mode==='CPU')-Number(b.mode==='CPU')||b.level-a.level))
   add(title(e),e.mode==='CPU'?'CPU':'所持',weak(e.abilityId)?'down':e.mode==='CPU'?'cpu':'up');
  for(const [id] of roster.info(p)?.tags||[])add(rules[id]?.[0],'特徴','type');
  add(p.trait,'特徴','type');
  return items;
 }
 const weak=id=>['J03','J04','T08','P04','P05'].includes(id);
 const title=e=>rules[e.abilityId][0];
 function state(g){
  const key=g.plateAppearanceKey+'|'+g.pitcher.id;
  let s=history.get(g);
  if(s?.key!==key){
   s={key,seen:new Map(),pending:[],recent:new Map()};
   history.set(g,s);
  }
  return s;
 }
 function note(g,data){
  if(!g||!data?.abilityId||!rules[data.abilityId]||!globalThis.NightEffects26?.enabled(g))return;
  const s=state(g);
  if(data.cpu){s.pending.push(data);return;}
  const e=skills({id:data.id}).find(x=>x.abilityId===data.abilityId);
  if(!e)return;
  if(!s.seen.has(data.id))s.seen.set(data.id,new Set());
  s.seen.get(data.id).add(e.abilityId);
  const owner=data.id===g.pitcher.id?g.pitcher.id:g.batter.id;
  const last=s.recent.get(owner),now=Date.now();
  const ids=last&&now-last.time<300?last.ids:new Set();
  ids.add(e.abilityId);
  s.recent.set(owner,{e,ids,time:now,runner:owner!==data.id});
 }
 function reveal(g){
  const s=history.get(g);
  if(!s?.pending.length)return;
  for(const evt of s.pending.splice(0))note(g,{...evt,cpu:false});
 }
 function hud(g,bat,arm){
  const show=g?.regularPlay&&g.qualityMatch&&!g.onlineGame&&!g.mirror&&!g.remoteSide&&!g.replayView&&!g.startBlocked&&!g.fastForward;
  for(const [card,p] of [[bat,g.batter],[arm,g.pitcher]]){
   if(!card)continue;
   let row=card.querySelector('.nb26-strip');
   let cycle=cycles.get(card);
   if(cycle)clearTimeout(cycle.timer);
   if(!show||!p){row?.remove();cycles.delete(card);continue;}
   if(!cycle||cycle.game!==g||cycle.id!==p.id){
    cycle={game:g,id:p.id,items:rotation(p),index:0,next:Date.now()+period};
    cycles.set(card,cycle);
   }
   const now=Date.now(),list=cycle.items,recent=state(g).recent.get(p.id);
   const remaining=recent?recent.time+2100-now:0,live=remaining>0;
   if(!live&&!list.length){row?.remove();continue;}
   // Do not restart the clock on every UI refresh or pitch. Brief activation
   // notices interrupt the current item and then resume the same rotation.
   if(!live&&list.length>1&&now>=cycle.next){
    cycle.index=(cycle.index+1)%list.length;cycle.next=now+period;
   }
   if(!row){
    row=document.createElement('span');row.className='nb26-strip';
    row.setAttribute('aria-atomic','true');card.append(row);
   }
   const e=recent?.e,item=list[cycle.index];
   const name=live?title(e):item.name;
   const label=live?(recent.runner?'走者':e.mode==='CPU'?'CPU発動':'発動'):item.label;
   const count=(live?recent.ids.size:list.length)-1;
   const key=[p.id,label,name,count].join('/');
   if(row.dataset.view!==key){
    row.dataset.view=key;row.dataset.active=live?'yes':'no';
    row.dataset.tone=live?(weak(e.abilityId)?'down':e.mode==='CPU'?'cpu':'up'):item.tone;
    row.setAttribute('aria-live',live?'polite':'off');
    row.innerHTML='<i>'+label+'</i><b>'+esc(name)+'</b>'+(count>0?'<em>+'+count+'</em>':'');
    row.setAttribute('aria-label',label+' '+name+(count>0?'、ほか'+count+'件':'')+'。タップで詳細');
    card.title=p.name+' · '+(list.map(item=>item.name).join(' / ')||name);
   }
   if((live||list.length>1)&&!g.paused&&g.phase!=='ended'){
    cycle.timer=setTimeout(()=>{
     if(row.isConnected&&cycles.get(card)===cycle&&!g.paused&&card.closest('#game')?.hidden!==true)hud(g,bat,arm);
    },(live?remaining:cycle.next-now)+10);
   }
  }
 }
 const help={
  sweetSpotWidth:'カーソルが少しずれても芯で捉えやすくなります。',
  verticalContactWidth:'上下のずれに強くなります。',horizontalContactWidth:'左右のずれに強くなります。',
  foulConversionProbability:'わずかに外した球をファウルにして打席を続けやすくなります。',
  earlyAllowanceMs:'少し早く振っても当てやすくなります。',lateAllowanceMs:'振り遅れても当てやすくなります。',
  rivalTime:'相手がタイミングを合わせられる時間が短くなります。',
  rivalWidth:'相手が芯で捉えられる範囲が狭くなります。',
  timingErrorWidth:'相手CPUのスイングのタイミングがばらつきます。',
  running:'打者走者がいつもより速く塁に向かいます。',
  stealSuccess:'二塁に滑り込んだときにセーフになりやすくなります。',
  sacrifice:'走者を次の塁に進めやすくなります。',
  strikeAimProbability:'CPU投手がストライクを狙いやすくなります。',
  outsideAimProbability:'CPU投手がボール球で勝負しやすくなります。',
  pullIntentProbability:'CPU打者が引っ張る打ち方を選びやすくなります。',
  groundIntentProbability:'CPU打者がゴロを狙いやすくなります。'
 };
 function explain(e){
  const up=e.amount>0;
  switch(e.stat){
   case 'timingWindowMs':return up?'スイングのタイミングが少しずれても当てやすくなります。':'タイミングのずれで空振りしやすくなります。';
   case 'exit':return up?'打球が速くなり、遠くまで飛びやすくなります。':'相手の打球の勢いを抑えます。';
   case 'control':return up?'狙ったコースに投げやすくなります。':'狙ったコースから球が外れやすくなります。';
   case 'swingProbability':return up?'CPU打者がバットを出しやすくなります。':'CPU打者が見送りやすくなります。';
   case 'stealAttemptProbability':return 'CPU走者が二盗を仕掛け'+(up?'やすく':'にくく')+'なります。成功率は変わりません。';
   case 'pitchWeight':return 'CPUが対象の球種を選び'+(up?'やすく':'にくく')+'なります。';
   default:return help[e.stat];
  }
 }
 function ability(e,seen){
  const [name,trigger]=rules[e.abilityId],unit={speed:' m/s',rating:'',ms:'ミリ秒',relative_pct:'%',pt:'ポイント'}[e.unit];
  const ids=e.groupIds||(e.pitchId?[e.pitchId]:[]);
  const pitches=ids.map(id=>globalThis.NightGame?.TYPES.find(t=>t.id===id)?.short||id);
  const target=pitches.length?pitches.join('・')+'の':['I11','I12'].includes(e.abilityId)?'直前の球種の':'';
  const text=target+labels[e.stat]+' '+(e.amount>0?'+':'')+e.amount+unit;
  const when=({I01:'初球がゾーン内',I02:'初球がゾーン内',A03:'2ストライクで通常打ちをわずかに外した時',B01:'150km/h以上のストレート',B16:'低めに外れたフォーク・スプリット',B06:'スライダー系・スイーパー・スラーブ',T04:'通常打ちで芯に近く、打球角度が8～28度',P03:'相手が強振し、打球角度が15度以上',P05:'相手が強振し、打球角度が15度以上'})[e.abilityId]||trigger;
  const down=weak(e.abilityId);
  return '<div class="nb26-effect" data-tone="'+(down?'down':e.mode==='CPU'?'cpu':'up')+'"'+(seen?' data-fired="true"':'')+'>'+
   '<div><span class="nb26-'+e.mode+'">'+(e.mode==='CPU'?'CPU':down?'弱点':'試合')+'</span><b>'+esc(name)+'</b><em>Lv.'+e.level+'</em></div>'+
   (seen?'<strong class="nb26-fired">この打席で発動</strong>':'')+
   '<div class="nb26-when">条件　'+esc(when)+'</div><strong class="nb26-value">'+esc(text)+'</strong>'+
   '<div class="nb26-help">'+esc(explain(e))+'</div>'+
   (e.evidence?'<details><summary>査定根拠</summary><small class="nb26-source">'+esc(e.evidence)+'</small></details>':'')+'</div>';
 }
 function traitsHTML(p,b,g){
  const seen=g&&history.get(g)?.key===g.plateAppearanceKey+'|'+g.pitcher.id?history.get(g).seen.get(p.id):null;
  const fired=e=>seen?.has(e.abilityId)||false;
  const fx=skills(p).sort((a,b)=>Number(fired(b))-Number(fired(a))||Number(a.mode==='CPU')-Number(b.mode==='CPU')||b.level-a.level),tags=b?.tags||[];
  if(!fx.length&&!tags.length)return '';
  return '<section class="nb26-skills nb26-record">'+(fx.length?'<h4>特殊能力<small>通常対戦 · オフライン</small></h4>'+fx.map(e=>ability(e,fired(e))).join(''):'')+
   (tags.length?'<details><summary>2026年の特徴<span class="nb26-tags">'+tags.map(([id,level])=>'<span>'+esc(rules[id][0])+' Lv.'+level+'</span>').join('')+'</span></summary><div class="nb26-tag-info">同じリーグ・役割での評価。基本能力への再加算はありません。</div>'+
    tags.map(([id,,pct])=>'<div class="nb26-metric"><b>'+esc(rules[id][0])+'</b> '+esc(rules[id][2].replace(/↑$/,''))+' · 上位'+Math.max(1,Math.ceil(100-pct))+'%以内</div>').join('')+'</details>':'')+'</section>';
 }
 function historyHTML(p,kind){
  const rows=roster.history(p,kind);if(!rows.length)return '';
  const league=roster.league(p);
  const lines=rows.map(row=>({label:row[0],year:row[1],pos:typeof row.at(-1)==='string'&&row.length>2?row.at(-1):'',s:roster.stats(kind,row)}));
  lines.sort((a,b)=>Number(b.label===league)-Number(a.label===league));
  const keys=order[kind].split(' ').filter(k=>lines.some(l=>l.s[k]!=null));
  const th=k=>'<th scope="col">'+heading(kind,k)+'</th>';
  return '<details class="nb26-records"><summary>'+titles[kind]+'成績 · 年度別 / 通算</summary>'+
   '<div tabindex="0" role="region" aria-label="'+titles[kind]+'成績"><table><thead><tr><th scope="col">年度・区分</th>'+keys.map(th).join('')+'</tr></thead><tbody>'+
   lines.map(({label,year,pos,s})=>'<tr'+(typeof year==='string'?' class="nb26-total"':'')+'><th scope="row">'+esc(year)+' <small>'+esc(label)+' '+esc(pos)+'</small></th>'+
    keys.map(k=>'<td>'+fmt(k,s[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
   (lines.some(l=>String(l.year).startsWith('確認'))?'<div class="nb26-note">「確認○年計」は確定成績を取得できた年度の合計です。</div>':'')+'</details>';
 }
 function recordsHTML(p,includeSkills=true){
  const b=roster.info(p);if(!b)return '';
  const pit=p.pos==='P',kind=pit?'pitching':'batting',s=roster.season(p);
  const keys=pit?['era','ipText','so','w','sv','whip']:['avg','hr','rbi','sb','pa','ops'];
  const summary=s?'<h4>2026 <small>'+esc(roster.league(p))+' · レギュラーシーズン</small></h4><div class="nb26-grid">'+
   keys.map(k=>'<div><span>'+heading(kind,k)+'</span><b>'+fmt(k,s[k])+'</b></div>').join('')+'</div>':'';
  const book=[kind,pit?'batting':'pitching','fielding'].map(k=>historyHTML(p,k)).join('');
  return '<div class="nb26-record">'+ (includeSkills?traitsHTML(p,b):'')+summary+book+'</div>';
 }
 function portrait(club,p){
  const c=document.querySelector('canvas.nb26-portrait');
  if(!c)return;
  const g={regularPlay:true,qualityMatch:true,teams:{home:club}};
  if(globalThis.NightDrawRosterCard?.(c.getContext('2d'),g,'home',p,null))c.hidden=false;
 }
 globalThis.NightCard26=Object.freeze({rotation,bioHTML,recordsHTML,search,portrait,form,skillHTML:(p,g)=>traitsHTML(p,roster.info(p),g),note,reveal,hud});
})();
