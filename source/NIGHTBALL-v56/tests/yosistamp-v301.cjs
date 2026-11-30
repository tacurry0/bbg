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
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/mochi-face.js','utf8'));
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/yosi-face.js','utf8'));
 const {sculptYosi,YOSI_SCULPTS,yosiAssets}=await import('../dist/yosi-model.js'),{UniformPreview}=await import('../dist/stadium3d.js'),{mochiExpression}=await import('../dist/mochi-model.js');
 const shapes=new Set();
 for(const k of NightYosiFace.types){const {full}=sculptYosi(k);const b=full.boundingBox;assert(b.max.z-b.min.z>.75);assert([...full.attributes.normal.array].every(Number.isFinite));
  const edges=new Map(),ix=full.index.array;for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],key=[Math.min(a,b),Math.max(a,b)].join('/');edges.set(key,(edges.get(key)||0)+1);}assert([...edges.values()].every(v=>v===2),'closed manifold');
  const top=full.attributes.normal.count-1;assert(full.attributes.normal.getY(top)>.9);shapes.add(JSON.stringify(Array.from(full.attributes.position.array.slice(0,700))));
 }
 assert.equal(shapes.size,6);
 let preview;const error=console.error;try{console.error=()=>{};preview=new UniformPreview(canvas());}finally{console.error=error;}
 const r=preview.r;
 const profileByType=Object.fromEntries([...c.batters,...c.pitchers].map(p=>[p.mascot,p]));
 for(const type of NightYosiFace.types){const profile=profileByType[type];assert(profile);const p=preview.players.batter;r.stylePlayer(p,'home',profile.no,c);assert(p.isYosi);assert.equal(p.yosiType,type);
 const y=p.mochiParts.yosiParts[type],a=yosiAssets(r,type);assert(y.root.visible);assert(!p.mochiParts.hat.visible);assert(y.root.getObjectByName(type==='pig'?'yosi-pig-snout':type==='chick'?'yosi-beak':'yosi-muzzle'));
 assert.equal(y.ears.length,type==='chick'?0:2);assert(a.pieces.length>0);mochiExpression(r,p,'happy');assert(y.expressions.happy.visible&&!y.expressions.neutral.visible);
 r.animatePlayer(p,0,0,0,1000,true,.5);for(const h of p.hands)assert(h.position.toArray().every(Number.isFinite));
 r.stylePlayer(p,'home',21,teams.get('npb-f'));assert(!p.isYosi&&!y.root.visible);
 }
 console.log('PASS v301: six distinct closed sculpts, raised faces, ears, rig, expressions, model switching and preserved Fighters data');
})().catch(e=>{console.error(e);process.exitCode=1;});
