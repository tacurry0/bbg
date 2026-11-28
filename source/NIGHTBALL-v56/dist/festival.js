/* NIGHTBALL HOME RUN FESTIVAL: isolated rules, ball budgets and deterministic
   challenge layout. Both peers derive scores from the same seed and contacts. */
(()=>{
 const modes=[['target','ターゲットHR','得点リングを狙え'],['bowling','HRボウリング','巨大ピンを連鎖で倒せ'],['balloon','バルーンクラッシュ','動く風船を割れ'],['distance','超特大ホームラン','最大飛距離を狙え'],['bingo','パネルビンゴ','縦・横・斜めを揃えよう'],['roulette','ルーレットHR','特殊ボールで高得点']];
 const themes=[['neon','ネオン'],['tropical','トロピカル'],['festival','フェスティバル'],['moon','ムーン']];
 const specials=[['normal','ノーマル'],['gold','ゴールド ×3'],['giant','巨大バット'],['rebound','超反発'],['multi','マルチボール'],['wind','強風']];
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const hash=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
 function config(c={}){
  const kind=modes.some(x=>x[0]===c.kind)?c.kind:'target',form=['solo','cpu','cup','daily','online'].includes(c.form)?c.form:'solo';
  return {kind,form,theme:themes.some(x=>x[0]===c.theme)?c.theme:'neon',seed:String(c.seed||'festival').slice(0,64)};
 }
 function schedule(c){if(c.form!=='cup')return [c.kind];return modes.map(x=>x[0]).sort((a,b)=>hash(c.seed+a)-hash(c.seed+b)).slice(0,3);}
 function create(c){c=config(c);const events=schedule(c);return {config:c,events,total:events.length===3?15:10,per:events.length===3?5:10,used:0,score:0,combo:0,maxCombo:0,cleared:[],history:[]};}
 function current(s,i=s.used){const round=Math.min(s.events.length-1,Math.floor(Math.max(0,i)/s.per)),kind=s.events[round],ball=i%s.per;return {round,kind,ball};}
 function special(s,i=s.used){const {kind,ball}=current(s,i);if(ball%5===4||s.combo>=3)return 'gold';if(kind==='roulette')return specials[1+hash(s.config.seed+'/'+i)%5][0];return ball%3===2?specials[2+hash(s.config.seed+'/'+i)%4][0]:'normal';}
 function pitch(s){const n=hash(s.config.seed+'/pitch/'+s.used);return {x:((n%901)/1000-.45),y:(((n>>>10)%491)/1000-.13)};}
 function targets(s,i=s.used){
  const {kind}=current(s,i),cleared=new Set(s.cleared),out=[];
  if(kind==='target'||kind==='balloon'||kind==='roulette'){
   for(let k=0;k<5;k++){let x=(k-2)*25;out.push({id:k,x,y:76+Math.abs(k-2)*3,z:kind==='balloon'?14+(k%2)*7:10+(k%2)*4,r:kind==='balloon'?6:7,points:[100,200,500,200,100][k],type:kind==='balloon'?'balloon':'target',moving:kind==='balloon'||kind==='roulette'&&k%2===0});}
  }else if(kind==='bingo'){
   for(let k=0;k<9;k++)if(!cleared.has(k))out.push({id:k,x:(k%3-1)*24,y:82,z:5+Math.floor(k/3)*10,r:4.8,points:200,type:'panel'});
  }else if(kind==='bowling'){
   let k=0;for(let row=0;row<4;row++)for(let col=0;col<=row;col++){const id=k++;if(!cleared.has(id))out.push({id,x:(col-row/2)*7,y:68+row*6,z:5,r:4.0,points:100,type:'pin'});}
  }
  return out;
 }
 function position(t,elapsed=0){return {...t,x:t.x+(t.moving?Math.sin(elapsed*1.7+t.id*1.5)*7:0)};}
 function scan(s,contacts,ball,time,layout=targets(s)){if(!ball||ball.bounces>1)return;for(const t of layout){const p=position(t,time);if(!contacts.includes(t.id)&&Math.hypot(ball.x-p.x,ball.y-p.y,ball.z-p.z)<t.r)contacts.push(t.id);}}
 function record(s,r={}){
  if(s.used>=s.total)return null;
  const i=s.used,{kind,round,ball}=current(s),effect=special(s),valid=['hr','in-play'].includes(r.kind),hr=r.kind==='hr';
  const distance=valid?Math.max(0,Math.min(600,Math.round(Number(r.distance)||0))):0;
  const allowed=targets(s),ids=valid&&Array.isArray(r.contacts)?[...new Set(r.contacts.filter(x=>Number.isInteger(x)&&allowed.some(t=>t.id===x)))]:[];
  if(kind==='bowling'){const hits=ids.slice();for(const k of hits){const a=allowed.find(t=>t.id===k);for(const b of allowed)if(Math.hypot(a.x-b.x,a.y-b.y)<9&&!ids.includes(b.id))ids.push(b.id);}}
  let base=hr?100:0,bonus=0;
  if(kind==='distance')base=hr?Math.round(distance*3):Math.round(distance*.5);
  else base+=allowed.filter(t=>ids.includes(t.id)).reduce((n,t)=>n+t.points,0);
  const prev=new Set(s.cleared);
  if(kind==='bowling'||kind==='bingo'){
   s.cleared=[...new Set([...s.cleared,...ids])];
   if(kind==='bowling'&&s.cleared.length===10){bonus+=ball===0?1000:500;s.cleared=[];}
   if(kind==='bingo'){for(const line of lines)if(line.every(x=>s.cleared.includes(x))&&!line.every(x=>prev.has(x)))bonus+=700;if(s.cleared.length===9){bonus+=1200;s.cleared=[];}}
  }
  const success=base>0||bonus>0;s.combo=success?s.combo+1:0;s.maxCombo=Math.max(s.maxCombo,s.combo);
  const multiplier=(effect==='gold'?3:1)*(1+Math.min(4,Math.max(0,s.combo-1))*.25);
  const points=Math.round((base+bonus)*multiplier);s.score+=points;s.used++;
  const item={kind:r.kind||'miss',hr,distance,contacts:ids,points,score:s.score,event:kind,round,ball,effect,combo:s.combo,bonus};
  s.history.push(item);
  if(s.used%s.per===0){s.cleared=[];s.combo=0;}
  return item;
 }
 function bestKey(s,club,batter,park,difficulty){const c=s.config;return [c.form,c.kind,c.theme,club,batter,park,difficulty,c.form==='daily'?c.seed:''].join('/');}
 const name=id=>modes.find(x=>x[0]===id)?.[1]||id;
 const specialName=id=>specials.find(x=>x[0]===id)?.[1]||id;
 window.NightFestival={modes,themes,specials,hash,config,create,current,special,pitch,targets,position,scan,record,bestKey,name,specialName};
})();
