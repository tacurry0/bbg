// This form selects state; the stadium, score and controls are the real app.
(async()=>{
 for(let next=0;next<250&&(!window.NightballLocalPreview||!window.NightPlayers);next++)await new Promise(r=>setTimeout(r,40));
 const view=window.NightballLocalPreview;if(!view)return;
 const region=document.createElement('details');
 region.style.cssText='position:fixed;z-index:99999;inset:auto 8px max(8px,env(safe-area-inset-bottom)) auto;background:#edf8ff;color:#173752;border:1px solid #80a5cb;border-radius:8px;padding:5px 9px;font:13px/1.35 system-ui;max-width:min(320px,95vw)';
 region.innerHTML='<summary>確認用プレビュー</summary><form style="display:grid;grid-template-columns:auto 1fr;gap:4px;margin-top:4px"></form>';
 const form=region.querySelector('form'),params=new URLSearchParams(location.search);
 const add=(name,label,choices)=>{const wrapper=document.createElement('label'),select=document.createElement('select');wrapper.textContent=label;wrapper.htmlFor='preview-'+name;select.id=wrapper.htmlFor;select.name=name;for(const [val,text] of choices){const option=new Option(text,val);select.add(option);}if(choices.some(([k])=>k===params.get(name)))select.value=params.get(name);form.append(wrapper,select);};
 const parks=NightPlayers.parks.filter(p=>p.id!=='random');
 parks.sort((a,b)=>a.id==='tokyo-dome'?-1:b.id==='tokyo-dome'?1:a.name.localeCompare(b.name,'ja'));
 add('park','球場',parks.map(p=>[p.id,p.name]));
 add('view','視点',[['pitch','投球（センター側）'],['bat','打撃']]);
 add('throws','投手',[['R','右'],['L','左']]);add('bats','打者',[['R','右'],['L','左']]);
 add('bases','走者',Array.from({length:8},(_,i)=>[String(i),[0,1,2].filter(b=>i&(1<<b)).map(b=>(b+1)+'塁').join('・')||'なし']));
 add('full','カウント',[['0','0対0・無死'],['1','12対10・2死 フルカウント']]);
 add('light','時間帯',[['auto','球場の既定'],['day','昼'],['night','夜']]);
 add('crowd','観客',[['full','満員'],['empty','空席']]);
 const info=document.createElement('small');info.textContent='確認専用。戦績・試合のセーブは更新しません。';form.append(info);
 document.body.append(region);
 let revision=0,current=null;
 const paint=()=>{
  const thisRevision=++revision;current=Object.fromEntries(new FormData(form));current.bases=Number(current.bases);current.full=current.full==='1';
  view.paint(current);
  // Poll a bounded time to repaint when a lazily loaded stadium or uniform arrives.
  for(const ms of [100,300,600,1000,1600,2500,4000,7000,10000]){
   setTimeout(()=>{if(thisRevision===revision)view.paint(current,true);},ms);
  }
 };
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('change',paint);
 // Preserve app input surface locations without letting the adjustment preview advance.
 document.querySelector('#game')?.setAttribute('inert','');
 window.addEventListener('resize',()=>{if(current)view.paint(current,true);});
 paint();
})();
