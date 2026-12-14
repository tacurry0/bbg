import {supporterPulse,supporterProp} from './pack-supporters.js?v=394';
import {paintSupport} from './match-frames.js?v=391';
import * as T from './vendor/three.module.min.js';

// The random stream belongs to the artwork only. All four frames use the
// same face, clothes and seating order, independent of game RNG and camera.
const accent = { 'npb-t': '#edbf26', 'npb-db': '#1769bb', 'npb-c': '#cc3038' };
function palette(club, fallback) {
  const base = new T.Color(accent[club?.id] || club?.color || fallback);
  return [0.62, 0.78, 0.94, 1.06].map(
    (k) => '#' + base.clone().multiplyScalar(k).lerp(new T.Color(0x455469), 0.06).getHexString(),
  );
}
export function paintAtlas(canvas, home, away, decorated=true, supporters=false) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const colors = [palette(home, '#df732a'), palette(away, '#3579b7')];
  for (let frame = 0; frame < 4; frame++) {
    let seed = 33;
    const R = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const pick = (ar) => ar[Math.floor(ar.length * R())],
      disk = (x, y, w, h, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
      },
      trace = (pts, w, col) => {
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.stroke();
      };
    for (let i = 0; i < 128; i++) {
      ctx.save();
      ctx.translate((frame % 2) * 1024 + (i % 16) * 64, Math.floor(frame / 2) * 1024 + Math.floor(i / 16) * 128);
      ctx.beginPath();
      ctx.rect(0, 0, 64, 128);
      ctx.clip();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const sideIndex = i < 64 ? 0 : 1,
        club = sideIndex ? away : home;
      const team = pick(colors[sideIndex]),
        shirt = pick([
          team,
          team,
          team,
          team,
          team,
          team,
          team,
          team,
          '#c5bfb1',
          '#aaa99f',
          '#c2c6c7',
          '#30384a',
          '#243141',
          '#434658',
          '#283d51',
        ]),
        skin = pick(['#bf8765', '#cb926f', '#dcab84', '#b78163', '#a16c50', '#d5a77e']),
        hair = pick(['#1a1d24', '#222332', '#433230', '#312c29', '#674736', '#151b23']),
        cap = pick([team, '#202639', '#222534', '#273041']),
        hat = R() < 0.53,
        side = R() * 5 - 2.5,
        long = R() < 0.28,
        prop = R(),
        pose = supporters && i%16<4 ? .5 : frame < 2 ? (prop < 0.34 || frame === 1 ? 0.9 : 0.5) : prop * 0.2,
        trim = shirt === team ? '#e7d6ac' : team;
      ctx.translate(0, 5 * R() - 2);
      disk(32, 106, 23, 19, '#1c273a');
      for (let s of [-1, 1])
        trace(
          [
            [32 + s * 9, 103],
            [32 + s * 11, 119],
          ],
          17,
          pick(['#263145', '#303b4a', '#242730']),
        );
      if (long) disk(32 + side, 56, 16, 27, hair);
      trace(
        [
          [32, 66],
          [32, 93],
        ],
        36,
        shirt,
      );
      trace(
        [
          [20, 64],
          [44, 64],
        ],
        16,
        shirt,
      );
      disk(32, 57, 7, 6, skin);
      trace(
        [
          [24, 56],
          [32, 64],
          [40, 56],
        ],
        2,
        trim,
      );
      trace(
        [
          [32, 66],
          [32, 98],
        ],
        1.5,
        '#00000035',
      );
      trace(
        [
          [36, 72],
          [44, 70],
        ],
        3,
        trim,
      );
      if (R() < 0.26)
        for (let s of [-1, 1])
          trace(
            [
              [32 + s * 9, 56],
              [32 + s * 7, 80],
            ],
            5,
            pick([team, trim]),
          );
      for (let s of [-1, 1]) {
        const armOffset = 7 + R() * 6;
        const x = 32 + s * 18,
          up = pose < 0.16 || (pose < 0.24 && s === 1),
          clap = pose > 0.68;
        let hand = up
            ? [32 + s * 23, pose < 0.075 ? 19 + (frame === 2 ? 3 : -3) : 31 + (frame === 2 ? 6 : -4)]
            : clap
              ? [32 + s * (frame === 1 ? 4 : 9), 67]
              : [32 + s * armOffset, 91],
          elbow = up ? [32 + s * 26, 48] : [32 + s * 22, 82];
        trace([[x, 64], elbow, hand], 8, skin);
        trace(
          [
            [x, 64],
            [x * 0.3 + elbow[0] * 0.7, 64 * 0.3 + elbow[1] * 0.7],
          ],
          12,
          shirt,
        );
        disk(...hand, 4.7, 5, skin);
      }
      if (pose < 0.075) {
        const tilt = frame === 2 ? 4 : -4;
        if (globalThis.NightGame?.crowdLeague?.(club?.id) === 'cpbl' && prop < 0.22) {
          for (const s of [-1, 1])
            trace(
              [
                [32 + 23 * s, 19 + tilt],
                [32 + 22 * s + tilt, 6],
              ],
              6,
              team,
            );
        } else {
          trace(
            [
              [7, 17 + tilt],
              [56, 17 - tilt],
            ],
            11,
            trim,
          );
          trace(
            [
              [14, 17 + tilt],
              [49, 17 - tilt],
            ],
            4,
            team,
          );
        }
      }
      if(decorated&&!(supporters&&supporterProp(ctx,i,frame,team,trim,skin,trace,disk)))paintSupport(ctx,club,i%64,pose,prop,team,trim,frame,disk,trace);
      let grad = ctx.createLinearGradient(0, 66, 0, 115);
      grad.addColorStop(0, '#0b182004');
      grad.addColorStop(1, '#07111eb0');
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 64, 64, 63);
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(32 + side, 40);
      ctx.rotate((R() - 0.5) * 0.34);
      disk(0, -1, 14, 15, hair);
      disk(0, 3, 12, 13, skin);
      disk(-11, 4, 2.6, 3.4, skin);
      disk(11, 4, 2.6, 3.4, skin);
      for (let s of [-1, 1]) disk(5 * s, 3, 1.25, 1.95, '#242027');
      if (frame >= 2 || prop > 0.82) disk(0, 9, 2.5, 2.6, '#703d38');
      else
        trace(
          [
            [-2, 9],
            [0, 10],
            [2, 9],
          ],
          1.2,
          '#834838',
        );
      if (hat) {
        disk(0, -8, 14.7, 9.5, cap);
        disk(0, -2, 15.5, 3, '#0c172799');
        disk(0, -4, 15.5, 2.4, cap);
        disk(0, -10, 2, 2.6, trim);
      } else {
        disk(-4, -8, 10, 6.7, hair);
        disk(7, -7, 6, 7, hair);
      }
      ctx.restore();
    }
  }
}

// GPU animation uses one shared atlas and two triangles per person. Keep
// the sprite upright and use camera right to avoid edge-on fans on foul shots.
function makeMaterial(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.42, toneMapped: false });
  const u = renderer.vfx?.crowdUniforms || {};
  const uniforms = {bowlOcclusion:{value:0},sectionBeat:{value:0},sectionStyle:{value:0},sectionPower:{value:0},sectionSide:{value:0},quiet: { value: 0 }, plateLayer: { value: 0 }, detail: { value: 1 }, chanceSide: { value: 0 } };
  for (const key of [
    'Time',
    'Home',
    'Away',
    'HomeStyle',
    'AwayStyle',
    'Motion',
    'Reaction',
    'BallX',
    'BallZ',
    'EventStrength',
    'EventSide',
    'EventAge',
  ]) {
    const name = 'uCrowd' + key;
    uniforms[name] = u[name] || { value: 0 };
  }
  mat.customProgramCacheKey = () => 'bbg-crowd-south-395';
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
   attribute vec4 fan;
   uniform float bowlOcclusion;
   varying float vBowl;
   uniform float sectionBeat,sectionStyle,sectionPower,sectionSide;
   varying float vPlateDepth;
   uniform float quiet,plateLayer,detail,chanceSide,uCrowdTime,uCrowdHome,uCrowdAway,uCrowdHomeStyle,uCrowdAwayStyle,uCrowdMotion;
   uniform float uCrowdReaction,uCrowdBallX,uCrowdBallZ,uCrowdEventStrength,uCrowdEventSide,uCrowdEventAge;
  `,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
   float seed=fan.z, side=fan.w;
   vec3 anchor=instanceMatrix[3].xyz;
   float d=distance(anchor,cameraPosition);
   // Local authored +Z is behind home. This only modifies existing atlas fans.
   float atPlate=step(8.,anchor.z)*(1.-smoothstep(28.,46.,anchor.z))*(1.-smoothstep(19.,47.,abs(anchor.x)));
   float front=atPlate*(1.-smoothstep(2.5,9.,anchor.y));
   vPlateDepth=plateLayer*atPlate*(1.-front);
   float style=side>0.?uCrowdHomeStyle:uCrowdAwayStyle;
   float beat=style==1.?6.9:style==2.?6.1:4.8;
   float stagger=style==2.?.7:5.9;
   float t=uCrowdTime*beat+seed*stagger;
   float distBall=distance(vec2(anchor.x,-anchor.z),vec2(uCrowdBallX,uCrowdBallZ));
   float delay=seed*.36+distBall*.0025;
   float event=uCrowdEventStrength*smoothstep(delay,delay+.3,uCrowdEventAge)*step(-.1,side*uCrowdEventSide);
   float excitement=max(max(side>0.?uCrowdHome:uCrowdAway,event),.57*step(.5,side*chanceSide));
   float motion=uCrowdMotion*(1.-quiet);
   float nearFan=1.-smoothstep(32.,115.,d);
   // Darker risers, lighter crowns. Retain all seats even on low.
   float deck=smoothstep(3.5,24.,anchor.y);
   vBowl=(1.-bowlOcclusion*(.31+.69*deck))*(.88+.12*uv.y+.075*(seed-.5)*nearFan);
   float strength=motion*mix(.52,1.,detail)*mix(.58,1.,nearFan);
   float stand=smoothstep(.28+seed*.45,.44+seed*.45,excitement)*motion;
   float flinch=uCrowdReaction*(1.-smoothstep(3.,19.,distBall))*motion;
   float lead=step(.5,side*sectionSide)*step(.01,sectionPower)*motion;
   float section=mod(floor(anchor.x*.093)+floor(anchor.z*.075),2.);
   float measure=sectionBeat*.25;
   float answer=step(.5,fract(measure*.5+section*.5));
   float pulse=sectionBeat*(.5+.5*mod(sectionStyle,2.))+.11*seed+.13*section;
   float onset=sectionPower*(.62+.28*answer+.1*mod(sectionStyle,3.));
   if(lead>0.){
     t=6.283185*(pulse+.072*sectionStyle);
     stand=max(stand,lead*smoothstep(.24+.45*seed,.47+.45*seed,onset));
   }
   float wave=sin(t);
   float clap=step(.76,seed)*step(.12,wave)*step(.22,strength);
   // Slow distant sections on low quality while keeping every seat occupied.
   float gesture=detail<.5&&nearFan<.2?step(.5,seed):step(.0,wave);
   float pose=stand>.5?2.+gesture:clap;
   if(lead>0.){
     if(fan.x<4.){
       // Flag, towel, drummer, call. Two-beat swings and antiphonal sections.
       float rate=fan.x==0.?.5:fan.x==2.?1.:.75;
       pose=floor(fract(pulse*rate)*4.);
       if(fan.x==3.&&answer<.5)pose=0.;
     }else if(stand<.5)pose=step(.47,wave)*step(.28,seed);
   }
   if(flinch>.1)pose=0.;
   vec2 cell=fan.xy+vec2(mod(pose,2.),1.-floor(pose*.5))*vec2(16.,8.);
   vMapUv=(cell+mix(vec2(.024,.012),vec2(.976,.988),uv))/vec2(32.,16.);
  `,
      )
      .replace(
        '#include <project_vertex>',
        `
   vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
   right=length(right)>.001?normalize(right):vec3(1.,0.,0.);
   float sway=wave*(.012+.065*stand)*strength+.085*flinch*sign(anchor.x-uCrowdBallX);
   float jump=stand*(.19+.14*abs(wave)*strength)-.23*flinch;
   vec3 point=anchor+right*(position.x*length(instanceMatrix[0].xyz)*(1.+plateLayer*front*(.035+.045*seed))+sway*uv.y);
   point.y+=position.y*instanceMatrix[1].y*(1.+.076*nearFan*(seed-.5))+jump;
   vec4 mvPosition=modelViewMatrix*vec4(point,1.);
   gl_Position=projectionMatrix*mvPosition;
  `,
      );
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vPlateDepth; varying float vBowl;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float neutral=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(neutral),vPlateDepth*.20)*(1.-vPlateDepth*.19)*vBowl;
      `);
  };
  return { mat, uniforms };
}

const hash = (n) => ((Math.imul(n + 197, 1597334677) >>> 0) % 104729) / 104729;
export function buildSections(renderer, model, rows) {
  const mesh = new T.Group();
  mesh.name = 'Tokyo Dome live audience';
  mesh.count = rows.length;
  model.add(mesh);
  const { mat, uniforms } = makeMaterial(renderer);
  const sections = Array.from({ length: 24 }, () => []);
  const crowd = { mesh, uniforms, mat, rows, sections: [], submitted: 0 };
  // Rows arrive sorted by the independent occupancy seed. Each section has
  // its own prefix so changing attendance never moves an existing fan.
  for (const f of rows) {
    const angle = Math.atan2(f.x, f.z + 51);
    sections[Math.min(23, Math.floor(((angle + Math.PI) * 12) / Math.PI))].push(f);
  }
  const obj = new T.Object3D(),
    color = new T.Color();
  for (const list of sections) {
    if (!list.length) continue;
    const geom = new T.PlaneGeometry(1, 1);
    const attr = new T.InstancedBufferAttribute(new Float32Array(list.length * 4), 4);
    geom.setAttribute('fan', attr);
    const batch = new T.InstancedMesh(geom, mat, list.length);
    batch.name = 'Audience section';
    batch.onBeforeRender = () => {
      crowd.submitted += batch.count;
    };
    list.forEach((f, i) => {
      const n = Math.round(f.seed * 100003),
        yaw = Math.atan2(-f.x, -51 - f.z);
      const home = hash(n * 13) < (f.x > 0 ? 0.91 : 0.19);
      const tile = Math.floor(hash(n * 17) * 64) + (home ? 0 : 64);
      attr.setXYZW(i, tile % 16, 7 - Math.floor(tile / 16), hash(n * 19), home ? 1 : -1);
      const h = 1.33 + hash(n * 23) * 0.2;
      obj.position.set(
        f.x + Math.sin(yaw) * 0.04 + hash(n * 27) * 0.06 - 0.03,
        f.y + 0.56 + hash(n * 29) * 0.1,
        f.z + Math.cos(yaw) * 0.04,
      );
      obj.scale.set(Math.min(f.width * 1.075, h * 0.54), h, 1);
      obj.updateMatrix();
      batch.setMatrixAt(i, obj.matrix);
      batch.setColorAt(i, color.setScalar(0.7 + hash(n * 37) * 0.3));
    });
    batch.computeBoundingSphere();
    batch.boundingSphere.radius += 0.75;
    mesh.add(batch);
    crowd.sections.push({ batch, list });
  }
  return crowd;
}
export function syncSections(crowd, g, attendance, renderer) {
  const { home, away } = g?.teams || {};
  const decorated=!!g?.regularPlay;
  const booked=!!g?.qualityMatch&&!g.onlineGame&&!g.mirror&&!g.spectate&&globalThis.nightSettings?.music?.supporters===true;
  const key = [home?.id, away?.id, home?.color, away?.color,decorated,booked].join('/');
  if (key !== crowd.key) {
    paintAtlas(crowd.mat.map.image, home, away, decorated,booked);
    crowd.mat.map.needsUpdate = true;
    crowd.key = key;
  }
  const u = crowd.uniforms;
  u.quiet.value =
    g?.phase === 'windup' || g?.phase === 'pitch' || g?.phase === 'play-review' || g?.phase === 'play-call' ? 1 : 0;
  u.chanceSide.value = g?.bases?.some(Boolean) && !g.field ? (g.side === 'home' ? 1 : -1) : 0;
  u.bowlOcclusion.value = renderer?.spectatorShade || 0;
  u.detail.value = renderer?.qualityBudget?.detail ?? 1;
  u.plateLayer.value=globalThis.BbgPlateLife?.plateVisible(g,renderer?.canvas?.dataset.cameraView)?1:0;
  const pulse=booked&&supporterPulse(g);
  u.sectionPower.value=pulse?.energy||0;u.sectionSide.value=pulse?.side||0;
  u.sectionBeat.value=pulse?.beat||0;u.sectionStyle.value=pulse?.style||0;
  if(pulse){
   u.chanceSide.value=!g.field&&(g.bases?.[1]||g.bases?.[2])?pulse.side:0;
   if(!pulse.energy)u.quiet.value=1;
  }
  if (crowd.attendance === attendance) return;
  crowd.attendance = attendance;
  crowd.mesh.count = 0;
  for (const { batch, list } of crowd.sections) {
    let lo = 0,
      hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].seed < attendance) lo = mid + 1;
      else hi = mid;
    }
    batch.count = lo;
    batch.visible = lo > 0;
    crowd.mesh.count += lo;
  }
}
