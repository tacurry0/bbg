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
  const extra=[['登録番号',number],['背ネーム',b.back===''?'表記なし':b.back],['出身地',b.origin],['経歴',b.history],['ドラフト',b.draft],['初出場',b.debut],['受賞歴',b.awards]].filter(([,v])=>v);
  if(!facts.length&&!names.length&&!b.reading&&!extra.length)return '';
  return '<div class="nb26-bio" data-no-localize>'+
   (b.reading?'<div class="nb26-reading">'+esc(b.reading)+(b.approximate?'（読みの候補）':'')+'</div>':'')+
   (names.length?'<div class="nb26-latin">'+names.map(esc).join(' · ')+'</div>':'')+
   '<div class="nb26-facts">'+facts.map(x=>'<span>'+x+'</span>').join('')+'</div>'+
   (extra.length?'<details><summary>プロフィール詳細</summary><dl>'+extra.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></details>':'')+'</div>';
 }
 function ability(e){
  const [name,trigger]=rules[e.abilityId],unit={speed:' m/s',rating:'',ms:' ms',relative_pct:'%',pt:' pt'}[e.unit];
  const pitches=(e.groupIds||[]).map(id=>globalThis.NightGame?.TYPES.find(t=>t.id===id)?.short||id);
  const text=(pitches.length?pitches.join('・')+'の':'')+labels[e.stat]+' '+(e.amount>0?'+':'')+e.amount+unit;
  const when=['I01','I02'].includes(e.abilityId)?'初球がゾーン内':trigger;
  return '<div class="nb26-effect"><div><span class="nb26-'+e.mode+'">'+(e.mode==='CPU'?'CPU':e.evidence?'査定':'試合')+'</span><b>'+esc(name)+'</b><em>Lv.'+e.level+
   '</em></div><div>'+esc(when)+'　'+esc(text)+'</div>'+
   (e.evidence?'<small class="nb26-source">成績から査定 · '+esc(e.evidence)+'</small>':'')+'</div>';
 }
 function traitsHTML(p,b){
  const fx=skills(p),tags=b.tags||[];
  if(!fx.length&&!tags.length)return '';
  return '<section class="nb26-skills">'+(fx.length?'<h4>特殊能力<small>通常対戦 · オフライン</small></h4>'+fx.map(ability).join(''):'')+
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
 function recordsHTML(p){
  const b=roster.info(p);if(!b)return '';
  const pit=p.pos==='P',kind=pit?'pitching':'batting',s=roster.season(p);
  const keys=pit?['era','ipText','so','w','sv','whip']:['avg','hr','rbi','sb','pa','ops'];
  const summary=s?'<h4>2026 <small>'+esc(roster.league(p))+' · レギュラーシーズン</small></h4><div class="nb26-grid">'+
   keys.map(k=>'<div><span>'+heading(kind,k)+'</span><b>'+fmt(k,s[k])+'</b></div>').join('')+'</div>':'';
  const book=[kind,pit?'batting':'pitching','fielding'].map(k=>historyHTML(p,k)).join('');
  return '<div class="nb26-record">'+traitsHTML(p,b)+summary+book+'</div>';
 }
 function portrait(club,p){
  const c=document.querySelector('canvas.nb26-portrait');
  if(!c)return;
  const g={regularPlay:true,qualityMatch:true,teams:{home:club}};
  if(globalThis.NightDrawRosterCard?.(c.getContext('2d'),g,'home',p,null))c.hidden=false;
 }
 globalThis.NightCard26=Object.freeze({bioHTML,recordsHTML,search,portrait,form});
})();
