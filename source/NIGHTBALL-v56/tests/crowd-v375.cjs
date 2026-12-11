const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 global.window=global;
 for(const n of ['ratings-data','players','pennant','game'])vm.runInThisContext(fs.readFileSync('dist/'+n+'.js','utf8'),{filename:n+'.js'});
 const {addCrowdRow,sampleCrowdRows}=await import('../dist/crowd-layout.js');
 const T=await import('../dist/vendor/three.module.min.js');
 const {StadiumRenderer}=await import('../dist/stadium3d.js');
 const {tokyoDerbyCrowd,applyTokyoCrowd}=await import('../dist/tokyo-nightball.js');
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.parkDecor=new T.Group();r.scene.add(r.parkDecor);r.canvas={dataset:{}};r.gl={isSoftwareRenderer:true};r.vfx={crowdUniforms:{}};
 for(let row=0;row<20;row++)for(const [a,b] of [[-.6,-.03],[.03,.6]])addCrowdRow(r.parkDecor,a,b,t=>[Math.sin(t)*(80+row),3+row*.6,Math.cos(t)*(80+row)],(p,t)=>t+Math.PI);
 const rows=r.parkDecor.userData.crowdRows,full=sampleCrowdRows(rows),cheap=sampleCrowdRows(rows,400);
 assert.equal(full.fans.length,full.capacity);assert(full.capacity>2500);
 assert.equal(cheap.fans.reduce((n,f)=>n+f.represented,0),full.capacity);
 assert.equal(new Set(cheap.fans.map(f=>f.y)).size,20);assert(cheap.fans.every(f=>Math.abs(f.x)>1));
 r.prepareSupporters();const g=new NightGame('match','standard',()=>{},{crowdAttendance:'full'});r.updateSupporters(g);
 assert.equal(Number(r.canvas.dataset.crowdOccupied),full.capacity);
 const n=Number(r.canvas.dataset.spectators);r.setSupporterDetail(.55);assert.equal(Number(r.canvas.dataset.spectators),n);
 let previous=full.capacity+1;
 for(const mode of ['full','high','medium','low','empty']){
  g.crowdAttendanceMode=mode;r.updateSupporters(g);
  const occupied=Number(r.canvas.dataset.crowdOccupied);assert(occupied<previous);previous=occupied;
 }
 assert.equal(previous,0);
 const model=new T.Group(),stands=new T.Group();stands.name='Stands';model.add(stands);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-8,5,80,8,5,80,8,5,81,-8,5,81],3));geo.setIndex([0,1,2,0,2,3]);const pan=new T.Mesh(geo,new T.MeshBasicMaterial());pan.name='seat pans';stands.add(pan);
 const live=tokyoDerbyCrowd(r,model);assert(live.rows.length>=20);
 g.crowdAttendanceMode='full';applyTokyoCrowd(live,g);assert.equal(live.mesh.count,live.rows.length);
 g.crowdAttendanceMode='empty';applyTokyoCrowd(live,g);assert.equal(live.mesh.count,0);
 g.crowdAttendanceMode='medium';applyTokyoCrowd(live,g);assert(live.mesh.count>0&&live.mesh.count<live.rows.length);
 g.derby={};applyTokyoCrowd(live,g);assert.equal(live.mesh.count,live.rows.length);
 g.derby=null;g.crowdAttendanceMode='empty';applyTokyoCrowd(live,g);assert.equal(live.mesh.count,0);
 const stadium=fs.readFileSync('dist/stadium3d.js','utf8'),broadcast=fs.readFileSync('dist/broadcast-dome.js','utf8'),custom=fs.readFileSync('dist/custom-park3d.js','utf8');
 assert(stadium.includes('sampleCrowdRows(rows,budget)')&&stadium.includes('addCrowdRow(group,first,last'));
 assert(broadcast.includes('addCrowdRow(group,a+.024,b-.006')&&broadcast.includes('addCrowdRow(group,Math.max(start+.033,gap)'));
 assert(custom.includes('if(!preview)addCrowdRow')&&custom.includes('addCrowdRow(g,angles[first]'));
 console.log('PASS v375: row coverage, grouped fallback, five attendance levels, Tokyo normal/derby switching');
})().catch(e=>{console.error(e);process.exitCode=1;});
