const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,structuredClone,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))}});
ctx.window=ctx;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','variety','game','squad','online-derby'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const {NightCustomTeams:T,NightStadium:S,NightTeams:teams,NightGame:G,NightPlayers:P,NightUniforms:U,NightShare:share}=ctx;
const c=T.get(T.YOSI_ID),b=teams.get('npb-f');assert.equal(c.customModel,'yosi');assert.equal(c.uniformBaseId,'npb-f');assert.equal(c.park,S.YOSI_FACE_ID);assert.equal(c.batters.length,b.batters.length);assert.equal(c.pitchers.length,b.pitchers.length);assert.equal(new Set([...c.batters,...c.pitchers].map(p=>p.mascot)).size,6);for(const k of ['batters','pitchers'])for(let i=0;i<b[k].length;i++){assert.equal(c[k][i].no,b[k][i].no);for(const f of T.fields[k==='pitchers'?'p':'b'])assert.equal(c[k][i][f],b[k][i][f]);}
assert.equal(T.receive(c.id,T.wire(c)).customModel,'yosi');assert.equal(S.yosi(P.parks.find(p=>p.id===S.YOSI_LOGOS_ID)),true);const g=new G('match','standard',()=>{},{homeTeamId:c.id,awayTeamId:'npb-f',park:c.park,innings:3});assert.equal(G.restore(g.snapshot(),()=>{}).teams.home.id,c.id);
(async()=>{
 Object.assign(globalThis,{window:globalThis,NightGame:G,NightTeams:teams,NightPlayers:P,NightUniforms:U,NightStadium:S,devicePixelRatio:1});
 const gradient={addColorStop(){}},context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 const canvas=()=>({width:320,height:360,clientWidth:320,clientHeight:360,dataset:{},style:{},addEventListener(){},getContext:t=>t==='2d'?context:null});
 globalThis.document={createElement:canvas};globalThis.Path2D=class {};
 for(const f of ['mochi-face','yosi-face'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'));
 const {sculptYosi,yosiAssets,PROFILES,EAR_PROFILES}=await import('../dist/yosi-model.js'),{REFERENCE,parsePoints}=await import('../dist/yosi-reference.js'),{UniformPreview}=await import('../dist/stadium3d.js'),{mochiExpression}=await import('../dist/mochi-model.js');
 function closed(full){const edges=new Map(),ix=full.index.array;for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');edges.set(k,(edges.get(k)||0)+1);}assert([...edges.values()].every(v=>v===2),'closed manifold');assert([...full.attributes.normal.array].every(Number.isFinite));}
 for(const k of Object.keys(REFERENCE)){const {full}=sculptYosi(k);closed(full);const b=full.boundingBox,width=b.max.x-b.min.x,depth=b.max.z-b.min.z;assert(depth/width>.70&&depth/width<1.15,k+' round side view');assert(full.attributes.normal.getY(0)>.90);const src=PROFILES[k];assert(src.length>=12);const max=Math.max(...src.map(p=>p[2]-p[1]));assert(Math.abs(width-max*1.64/256)<.035,k+' reference width');
 // Equatorial normal continuity (no planar seams or jagged triangulation).
 const n=full.attributes.normal,segments=72;let min=1;for(let i=1;i<n.count-1;i++){if((i-1)%segments===segments-1)continue;const dot=n.getX(i)*n.getX(i+1)+n.getY(i)*n.getY(i+1)+n.getZ(i)*n.getZ(i+1);min=Math.min(min,dot);}assert(min>.80,k+' smooth normals '+min);
 }
 let preview;const error=console.error;try{console.error=()=>{};preview=new UniformPreview(canvas());}finally{console.error=error;}
 const r=preview.r,profileByType=Object.fromEntries([...c.batters,...c.pitchers].map(p=>[p.mascot,p]));
 for(const type of Object.keys(REFERENCE)){const profile=profileByType[type],p=preview.players.batter;r.stylePlayer(p,'home',profile.no,c);assert(p.isYosi&&p.yosiType===type);
 const y=p.mochiParts.yosiParts[type],a=yosiAssets(r,type);assert(y.root.visible&&!p.mochiParts.hat.visible&&p.feet[0].visible&&p.arms[0].visible);assert.equal(y.ears.length,type==='chick'?0:2);for(const e of a.ears){closed(e.full);assert(e.full.boundingBox.max.z-e.full.boundingBox.min.z>.08);}
 const before=a.shape.full.attributes.position.array.slice();r.animatePlayer(p,0,0,0,1000,true,.5);assert(before.every((v,i)=>v===a.shape.full.attributes.position.array[i]));assert(p.hands.every(h=>h.position.toArray().every(Number.isFinite)));mochiExpression(r,p,'blink');assert.equal(y.face.material,a.blink);
 r.stylePlayer(p,'home',21,teams.get('npb-f'));assert(!p.isYosi&&!y.root.visible&&p.feet[0].visible&&p.arms[0].visible);
 }
 const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8'),home=fs.readFileSync(__dirname+'/../dist/home-motion.js','utf8');assert(html.includes('class="nb-home-momonga"')&&html.includes('momonga-v297.webp'));assert(!home.includes('NightYosiFace')&&!home.includes('nb-home-yosi'));
 console.log('PASS v303: six smooth rounded sculpts, reference widths, closed ears, normal continuity, stable body, moving limbs, Momonga-only menu');
})().catch(e=>{console.error(e);process.exitCode=1;});
