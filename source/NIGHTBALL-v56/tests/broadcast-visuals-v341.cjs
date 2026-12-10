const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
const read=name=>fs.readFileSync(path.join(root,'dist',name),'utf8');
for(const n of ['ratings-data','players','pennant','broadcast-visuals','game'])vm.runInThisContext(read(n+'.js'),{filename:n+'.js'});
const V=NightBroadcastVisuals;
const create=()=>{const g=new NightGame('match','standard',()=>{},{userHome:true,controlDefenders:true,weather:'clear',conditionSeed:'v341'});g.half='bottom';g.phase='aim';g.phaseTime=300;g.outs=0;g.pitch=null;g.field=null;g.log=[];return g;};
const g=create();let randoms=0;const random=Math.random;
try{
 Math.random=()=>{randoms++;return .5;};
 const check=(kind,phase,time)=>{assert(g.maybeBroadcastCut());assert.equal(g.broadcastCut.kind,kind);assert(g.endBroadcastCut());assert.equal(g.phase,phase);assert.equal(g.phaseTime,time);assert(!g.maybeBroadcastCut());};
 check('batter-intro','aim',300);
 g.inning=4;g.phase='result';g.phaseTime=410;g.field={resolved:true,foul:false,outcome:'doubleplay'};g.outs=2;check('doubleplay','result',410);assert.equal(g.outs,2);
 g.field={resolved:true,foul:false,outcome:'groundout'};g.outs=3;check('inning-end','result',410);
 g.field=null;g.outs=1;g._visualSteal={safe:true,side:g.side,playerId:g.batter.id,name:g.batter.name,base:2,inning:g.inning,half:g.half,seen:false};check('steal','result',410);
 g._visualSteal={...g._visualSteal,safe:false,seen:false};check('steal-out','result',410);
 g.walkoffWin=true;check('walkoff-party','result',410);
 g.walkoffWin=false;g.phase='field';assert(!g.maybeBroadcastCut());g.phase='aim';g.autoBatting=true;assert(!V.batterIntro(g));
 assert.equal(randoms,0,'new broadcast plans do not consume match RNG');
 const styles=new Set(Array.from({length:100},(_,i)=>V.celebration({id:'p'+i},{})));assert.equal(styles.size,6);assert(['watch','flip','sprint','quiet','fist','team'].every(x=>styles.has(x)));
 assert.equal(V.celebration(g.batter,{walkoffWin:true}),'walkoff');
 assert.equal(V.celebration(g.batter,{},'GO-AHEAD HOME RUN'),'team');
 assert.deepEqual(V.idle(g.batter,'batter',800,400),V.idle(g.batter,'batter',800,400));
 for(const kind of ['doubleplay','inning-end','big-hit','steal','steal-out','batter-intro','walkoff'])for(const aspect of [.5,1.6]){const s=V.shot(kind,'p1',.8,aspect);assert(Number.isFinite(s.x+s.height+s.back+s.fov));assert(s.fov>=39&&s.fov<=62);}
 assert(!V.detail({gl:{isSoftwareRenderer:true}}).dof);assert(!V.detail({frameAvg:40,graphicsRatio:1.5}).dof);assert(V.detail({frameAvg:16,graphicsRatio:1.5}).dof);
 const html=read('index.html'),sw=read('sw.js'),app=read('app.js'),stadium=read('stadium3d.js');
 assert(sw.includes(app.match(/stadium3d\.js\?v=\d+/)[0]));
 for(const name of ['broadcast-visuals.js','cinematic-render.js','ballpark-life.js','game-lighting.js','stadium-fx.js','play-review.js','real-board-stage.js','venue-vision.js']){const pin=(html+'\n'+stadium+'\n'+app).match(new RegExp(name.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert(pin&&sw.includes(pin),name);}
 assert(/broadcast-visuals\.js\?v=\d+/.test(html));assert(stadium.includes('cinematic-render.js?v=341'));assert(app.includes('APP_BUILD_VERSION='+Number(fs.readFileSync(path.join(root,'VERSION'),'utf8').trim()))&&app.includes('NightballAppVersion=APP_BUILD_VERSION'));
 assert(!/Math\.random\(\)/.test(app.slice(app.indexOf(' function rainFrame('),app.indexOf(" $('derby-watch-exit')"))),'rain visual RNG independent');
 assert(read('cinematic-render.js').includes("g.phase==='cinematic'")&&read('cinematic-render.js').includes('DepthTexture'));
 console.log('PASS v341: new cuts, skippable phase restoration, RNG isolation, character styles, framing plans, adaptive budget, update pins and rain RNG');
}finally{Math.random=random;}
