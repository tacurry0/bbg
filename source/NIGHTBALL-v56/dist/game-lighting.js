import {duskStep,duskProgress} from './visual-foundation.js?v=383';
import * as T from './vendor/three.module.min.js';

export const GAME_LIGHTING_OPTIONS=[
 ['auto','球場標準'],
 ['day','デイゲーム'],
 ['night','ナイター']
];

export function gameLightingMode(value){
 return value==='day'||value==='night'?value:'auto';
}

export function usesDayLight(park){
 return !!globalThis.NightStadium?.momonga(park)||!!park.daylight||!!park.school||['sky','brick','toyama','taoyuan'].includes(park.theme||park.id);
}

const AUTO_SKIES={
 night:{canvas:['#465c83','#8495ae','#e8c6a2'],zenith:0x657b9c,horizon:0xe3c7ad,fog:0xa9a8ae,density:.00185},
 brick:{canvas:['#2d65ab','#6cabe2','#c5ddef'],zenith:0x2a62ae,horizon:0xaad0e6,fog:0x9fbed4,density:.00165},
 sky:{canvas:['#6394be','#b2cde0','#e8dfd1'],zenith:0x688eaf,horizon:0xe3e4dc,fog:0xc5c8c2,density:.00165},
 harbor:{canvas:['#5f748f','#9cafd0','#d4dbe4'],zenith:0x697f9d,horizon:0xd4dbe4,fog:0xacb7c6,density:.00185},
 river:{canvas:['#35628c','#749ab8','#c0c6bb'],zenith:0x4e759e,horizon:0xc3c7bf,fog:0x9aaebc,density:.00195},
 toyama:{canvas:['#3978ad','#90b9d8','#dde8e6'],zenith:0x3978ad,horizon:0xd8e7ef,fog:0xb6ccda,density:.00145}
};
const DAY_SKY={canvas:['#3476bd','#72b1de','#d1e7f5'],zenith:0x3476bd,horizon:0xc5dff3,fog:0xb1cadd,density:.0023};
const NIGHT_SKY={canvas:['#060f24','#142644','#355173'],zenith:0x050c23,horizon:0x253f62,fog:0x253d57,density:.0031};

function applyTurfLighting(renderer,park,night){
 const sampled=!park.school&&park.turf!==undefined;
 const nightSample=night?park.turfNight:undefined;
 const illumination=sampled&&night&&!nightSample ? .86 : 1;
 const turf=renderer.grassMaterial.color;
 turf.setHex(nightSample??park.turf??0x487e4d).multiplyScalar(illumination);
 const near=sampled?new T.Color(nightSample??park.turfNear??park.turf).multiplyScalar(illumination):null;
 renderer.scene.userData.turfNear=near;
 if(renderer.grassUniforms){
  renderer.grassUniforms.uPhotoTurf.value=sampled?1:0;
  renderer.grassUniforms.uTurfNear.value.copy(near??turf);
 }
}

export function applyParkLighting(renderer,park,mode){
 const {scene,sky,skyLight,keyLight,rimLight}=renderer;
 const indoor=park.theme==='dome',tokyo=park.id==='tokyo-dome';
 const auto=mode==='auto',day=auto?usesDayLight(park):mode==='day';
 const named=auto?AUTO_SKIES[park.id]:null;
 const outdoor=auto?named??((park.pro||globalThis.NightStadium?.momonga(park))?(day?DAY_SKY:NIGHT_SKY):null):day?DAY_SKY:NIGHT_SKY;
 applyTurfLighting(renderer,park,mode==='night'||(auto&&!indoor&&!day));
 renderer.lightingMode=mode;
 renderer.canvas.dataset.gameLighting=mode;
 if(!indoor&&outdoor)scene.userData.outdoorSky=outdoor.canvas;
 else delete scene.userData.outdoorSky;
 scene.userData.nightLighting=!auto&&!day;
 scene.userData.indoors=indoor;
 scene.userData.broadcastDome=tokyo;
 scene.fog.density=indoor?(tokyo?.0009:.0011):outdoor?.density??(park.theme==='taoyuan'?.0019:.0036);
 scene.fog.color.setHex(indoor?(auto?tokyo?0x656b66:0x2b3e52:day?0x748688:0x334255):outdoor?.fog??(day?0xb4d8ea:0x0c1b31));
 scene.background.setHex(indoor?(auto?0x455c6d:day?0x526778:0x202e45):outdoor?.horizon??(day?0x8ab9d4:0x081326));
 if(sky){
  sky.visible=!indoor;
  const uniforms=sky.material.uniforms;
  uniforms.zenith.value.setHex(outdoor?.zenith??(day?0x2d6da6:0x050e22));
  uniforms.horizon.value.setHex(outdoor?.horizon??(day?0xbbe0f2:0x1c3a59));
  uniforms.uNight.value=day||named?0:1;if(uniforms.uDusk)uniforms.uDusk.value=0;
  uniforms.uRural.value=(park.school||['brick','toyama','river'].includes(park.theme))?1:0;
 }

 if(indoor){
  skyLight.intensity=auto?(tokyo?1.92:1.87):day?2.30:1.27;
  skyLight.color.setHex(auto?(tokyo?0xf7f4ed:0xf6f0e7):day?0xe8f7fc:0xb8d1fa);
  keyLight.intensity=auto?(tokyo?2.63:2.72):day?2.86:3.48;
  keyLight.color.setHex(auto?(tokyo?0xfff5e6:0xfff5df):day?0xfff8ee:0xe7efff);

 }else{
  skyLight.intensity=day?2.25:auto?1.62:1.17;
  skyLight.color.setHex(day||auto?0xd7e9ff:0xa7c4ec);
  keyLight.intensity=day?3.48:auto?3.42:3.68;
  keyLight.color.setHex(day?0xffedcb:auto?0xfff2dd:0xf1f4ff);
 }
 const roofLighting=renderer.parkDecor.getObjectByName('Roof-edge LED lamps')?.material;
 if(roofLighting)roofLighting.emissiveIntensity=auto?(tokyo?1.05:1):day?.8:1.55;
 rimLight.intensity=indoor?.78:day?.52:1.15;
 rimLight.color.setHex(day?0xdff2ff:0x8eceff);
 renderer.lightsLit=!day&&!indoor&&!park.roofProfile;
 for(const glow of renderer.lightGlows)glow.visible=renderer.lightsLit;
 for(const beam of renderer.lightBeams)beam.visible=renderer.lightsLit;
 renderer.bulbMat.color.setHex(renderer.lightsLit?0xfff9e2:0xbfcbd2);
 scene.userData.staticRevision=(scene.userData.staticRevision||0)+1;
}

// Reapply the existing lighting profile on a weather change, then modify only illumination/sky/fog.
export function applyMatchWeather(renderer,park,weather){
 const P=globalThis.NightMatchPolish;if(!P||!park)return;
 const w=P.weatherProfile(weather,park.theme==='dome'||!!park.roofProfile),key=[renderer.parkKey,renderer.parkSig,renderer.lightingMode,w.key].join('/');
 if(renderer.weatherLightingKey===key)return;
 renderer.weatherLightingKey=key;applyParkLighting(renderer,park,renderer.lightingMode||'auto');
 renderer.gl.toneMappingExposure=1.10*w.exposure;
 renderer.keyLight.intensity*=w.keyLight;renderer.skyLight.intensity*=w.skyLight;
 renderer.scene.fog.density*=w.fog;
 if(w.overcast){renderer.keyLight.color.lerp(new T.Color(0xdbe5ef),w.overcast*.44);renderer.scene.fog.color.lerp(new T.Color(0xa7afb6),w.overcast*.45);renderer.scene.background.lerp(new T.Color(0xa0adb8),w.overcast*.40);
  if(renderer.scene.userData.outdoorSky)renderer.scene.userData.outdoorSky=w.key==='rain'?['#4c586b','#76828e','#a7afb7']:['#647991','#a0b0bf','#d0d5d7'];}
 if(renderer.sky?.material.uniforms.uOvercast)renderer.sky.material.uniforms.uOvercast.value=w.overcast;
 renderer.canvas.dataset.weatherLighting=w.key;
 renderer.weatherLightBase={key:renderer.keyLight.intensity,sky:renderer.skyLight.intensity,rim:renderer.rimLight.intensity,rimColor:renderer.rimLight.color.clone(),keyColor:renderer.keyLight.color.clone(),skyColor:renderer.skyLight.color.clone(),background:renderer.scene.background.clone(),fog:renderer.scene.fog.color.clone(),fogDensity:renderer.scene.fog.density,exposure:renderer.gl.toneMappingExposure,zenith:renderer.sky?.material.uniforms.zenith.value.clone(),horizon:renderer.sky?.material.uniforms.horizon.value.clone()};
}

// Only the auto evening profiles transition over innings; fixed day/night,
// domes and custom stadiums retain the user's lighting selection.
export function replayLighting(renderer,g){
 const mode=gameLightingMode(renderer.lightingMode),state=renderer.duskState;
 const evening=(g?.regularPlay||g?.mode==='pennant')&&mode==='auto'&&!g.park?.custom&&!renderer.scene.userData.indoors&&['night','harbor'].includes(g.park?.id)&&g.weather!=='rain';
 return {mode,dusk:evening?(state?.owner===g?state.value:duskProgress(g)):0};
}
export function applyBroadcastDusk(renderer,g){
 const u=renderer.sky?.material?.uniforms?.uDusk;
 const evening=(g?.regularPlay||g?.mode==='pennant')&&renderer.lightingMode==='auto'&&!g.park?.custom&&!renderer.scene.userData.indoors&&['night','harbor'].includes(g.park?.id)&&g.weather!=='rain';
 const base=renderer.weatherLightBase;
 if(!evening){if(u)u.value=0;if(!g?.replayView)renderer.duskState=null;renderer.canvas.dataset.dusk='0';return;}
 // A replay is a read-only view. Its historical light must neither adopt
 // the end-of-match light nor replace a live transition paused mid-fade.
 let t;
 if(g.replayView)t=Number.isFinite(g.replayLighting?.dusk)?clampLight(g.replayLighting.dusk):duskProgress(g);
 else{renderer.duskState=duskStep(renderer.duskState,g,Number.isFinite(g.time)?g.time:0);t=renderer.duskState.value;}
 if(u)u.value=t;
 if(!base)return;
 // Compose from the weather-adjusted base, never darken last frame again.
 renderer.keyLight.intensity=base.key*(1-.24*t);
 renderer.skyLight.intensity=base.sky*(1-.22*t);
 renderer.rimLight.intensity=base.rim+(1.26-base.rim)*t;
 renderer.keyLight.color.copy(base.keyColor).lerp(new T.Color(0xe8efff),t);
 renderer.skyLight.color.copy(base.skyColor).lerp(new T.Color(0xa8bce5),t*.60);
 renderer.gl.toneMappingExposure=base.exposure*(1+.025*t);
 renderer.scene.background.copy(base.background).lerp(new T.Color(NIGHT_SKY.horizon),t*.88);
 renderer.scene.fog.color.copy(base.fog).lerp(new T.Color(NIGHT_SKY.fog),t*.68);
 renderer.scene.fog.density=base.fogDensity*(1+.16*t);
 if(renderer.sky){const s=renderer.sky.material.uniforms;s.zenith.value.copy(base.zenith).lerp(new T.Color(NIGHT_SKY.zenith),t);s.horizon.value.copy(base.horizon).lerp(new T.Color(NIGHT_SKY.horizon),t*.88);}
 renderer.keyLight.position.set(-27+18*t,55-8*t,-20+12*t);
 renderer.canvas.dataset.dusk=String(Math.round(t*100));
 const enabled=t>.10;renderer.lightsLit=enabled;
 for(const glow of renderer.lightGlows){glow.visible=enabled;glow.material.opacity=.48*clampLight((t-.10)/.55);}
 for(const beam of renderer.lightBeams)beam.visible=enabled&&renderer.qualityBudget?.level!==0;
}
const clampLight=x=>Math.max(0,Math.min(1,x));
