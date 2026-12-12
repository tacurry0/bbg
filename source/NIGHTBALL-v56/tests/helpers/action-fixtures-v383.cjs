'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const engineFiles=['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','studio-ug-reference','custom-teams','mochi-face','yosi-face','match-polish','derby','game','match-intro','match-quality','play-feel','broadcast-visuals'];
function loadEngine(){
 global.window=global;global.localStorage={getItem:()=>null,setItem(){}};global.matchMedia=()=>({matches:false});global.dispatchEvent=()=>{};global.CustomEvent=class{};
 for(const file of engineFiles)vm.runInThisContext(fs.readFileSync('dist/'+file+'.js','utf8'),{filename:file+'.js'});
}
function seeded(seed){let state=seed>>>0,calls=0;const random=()=>{calls++;state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};random.calls=()=>calls;return random;}
// Found by a fixed grid of legal batted-ball inputs. Every action below is
// emitted naturally by update(), without writing action/slide/tag descriptors.
const fixtures=[
 ['human','owls','slide',25,6,-.6,383700],['human','owls','tag',25,6,.6,383706],['human','owls','dive',25,38,-.6,383735],['human','owls','jump',30,12,-.2,383765],['human','owls','return',40,18,-.6,383882],
 ['mochi','custom-team-mochinyami','slide',25,6,-.6,383700],['mochi','custom-team-mochinyami','dive',25,18,.4,383719],['mochi','custom-team-mochinyami','jump',30,12,-.2,383765],['mochi','custom-team-mochinyami','tag',30,62,-.6,383805],['mochi','custom-team-mochinyami','return',45,6,.4,383929]
].map(([family,clubId,kind,speed,launch,spray,seed])=>({family,clubId,kind,speed,launch,spray,seed}));
function createGame(config){
 const club=NightTeams.get(config.clubId),g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:3,park:'night',weather:'clear',wind:0,conditionSeed:'action383/'+config.seed,manualRunning:false});
 g.half='bottom';g.seedRunners(3,0);g.startField(config.speed,config.launch,config.spray,false);return g;
}
function actionSubject(g,kind){
 const f=g.field;if(!f)return null;
 if(kind==='slide'||kind==='return'){
  const index=f.runners.findIndex(r=>r.slide&&!!r.slide.returning===(kind==='return'));
  return index<0?null:{role:'runner',index,at:f.runners[index].slide.time};
 }
 const index=f.fielders.findIndex(p=>kind==='tag'?!!p.tagPose:p.action?.type===kind);
 return index<0?null:{role:'fielder',index,at:kind==='tag'?f.fielders[index].tagPose.time:f.fielders[index].action.time};
}
async function mathRenderer(){
 const T=await import('../../dist/vendor/three.module.min.js'),{StadiumRenderer}=await import('../../dist/stadium3d.js');
 const gradient={addColorStop(){}};const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 global.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 // Canvas/Path2D are raster-only in this math fixture; no model transform or
 // pose is substituted. Browser evidence uses the real APIs and textures.
 global.Path2D??=class{addPath(){}};
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.scene.scale.z=-1;r.materials=new Map();r.gl={isSoftwareRenderer:false,capabilities:{getMaxAnisotropy:()=>1}};
 r.geometries={sphere:new T.SphereGeometry(1,16,12),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};r.players=[];r.fielders=[];r.runners=[];r.foleyContacts=[];r.canvas={dataset:{}};r.width=390;r.height=844;r.camera=new T.PerspectiveCamera(49,390/844,.8,750);r.cameraFocus=new T.Vector3();
 return {r,T};
}
module.exports={engineFiles,loadEngine,seeded,fixtures,createGame,actionSubject,mathRenderer};
