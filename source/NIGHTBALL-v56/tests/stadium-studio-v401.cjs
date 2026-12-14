'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['ratings-data','players','pro-parks','stadium-data-ultra','stadium-editor','share-codes','stadium-layout-ultra'])require('../dist/'+name+'.js');
const D=NightStadiumData,L=NightStadiumLayout,S=NightStadium;
const catalog=[...L.templates,...L.designs];
assert.equal(catalog.length,14);
for(const {id} of catalog){
 const spec=L.template(id);
 assert.equal(spec.ultra.template,id);
 assert.deepEqual(D.decode(D.share(spec)).spec,spec);
 assert.equal(L.reset(spec,'all','all',{unlock:true}).name,spec.name);
 const s=L.edit(spec,{finish:'metal',boardShift:12,boardDepth:17,lightTurn:-18,'sections.lf.covered':true,center:70,foulWidth:5,dugoutOffset:18});
 const round=D.decode(D.share(s)).spec;
 assert.equal(round.ultra.sections.lf.covered,true);
 assert.equal(round.ultra.boardShift,12);
 assert.equal(round.ultra.finish,'metal');
 assert(L.inspect(s).some(i=>i.zone==='home'));
 const repaired=L.repair(s);
 assert.equal(repaired.dugoutOffset,5);
 assert.equal(s.dugoutOffset,18);
 assert.deepEqual(S.DISTANCES.map(k=>repaired[k]),S.DISTANCES.map(k=>s[k]));
 const park=S.makePark(repaired,'custom-test');
 assert.equal(NightPlayers.wallDistance(park,0),70);
 for(let i=0;i<=96;i++){
  const a=Math.PI*(i/192-.25);
  assert(Number.isFinite(NightPlayers.wallDistance(park,a)));
  assert(Number.isFinite(NightPlayers.fenceHeight(park,a)));
 }
}
for(const park of NightPlayers.parks.filter(p=>p.pro)){
 const s=L.sourceSpec(park);
 assert.equal(s.center,park.center);
 assert.equal(s.standLayout,'full');
 D.decode(D.share(s));
}
console.log('PASS 14 studio designs, saved geometry, repair, section canopy, equipment and pro copies');
