import {crowdMoment,presentationGround} from './visual-foundation.js?v=383';
import * as T from './vendor/three.module.min.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createStadiumEnvMap(gl) {
  if (gl.isSoftwareRenderer || typeof T.PMREMGenerator !== 'function') return null;
  try {
    const pmrem = new T.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader?.();
    const envScene = new T.Scene();
    envScene.background = new T.Color(0x0d1b30);

    // Sky dome + emerald turf bounce hemisphere for natural PBR reflections
    const domeGeo = new T.SphereGeometry(40, 24, 16);
    const domeMat = new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vDir; void main(){
        vec3 turf = vec3(0.14, 0.30, 0.18);
        vec3 horizon = vec3(0.22, 0.36, 0.52);
        vec3 zenith = vec3(0.05, 0.10, 0.22);
        vec3 col = vDir.y < 0.0 ? mix(horizon * 0.65, turf, smoothstep(0.0, -0.45, vDir.y))
                                : mix(horizon, zenith, smoothstep(0.0, 0.65, vDir.y));
        gl_FragColor = vec4(col, 1.0);
      }`
    });
    envScene.add(new T.Mesh(domeGeo, domeMat));

    // Bright HDR floodlight panels so clearcoat helmets & metal catch crisp stadium highlights
    const panelGeo = new T.PlaneGeometry(7.5, 4.2);
    const warmMat = new T.MeshBasicMaterial({ color: new T.Color(5.5, 5.1, 4.2), side: T.DoubleSide });
    const coolMat = new T.MeshBasicMaterial({ color: new T.Color(2.4, 3.5, 5.0), side: T.DoubleSide });
    for (const [i, a] of [-2.2, -1.15, -0.45, 0.45, 1.15, 2.2].entries()) {
      const m = new T.Mesh(panelGeo, i % 3 === 0 ? coolMat : warmMat);
      m.position.set(Math.sin(a) * 26, 16 + (i % 2) * 4, Math.cos(a) * 26);
      m.lookAt(0, 1, 0);
      envScene.add(m);
    }
    const topLight = new T.Mesh(new T.CircleGeometry(6, 16), new T.MeshBasicMaterial({ color: new T.Color(2.0, 2.3, 2.8), side: T.DoubleSide }));
    topLight.position.set(0, 34, 0);
    topLight.rotation.x = Math.PI / 2;
    envScene.add(topLight);

    const target = pmrem.fromScene(envScene, 0.035);
    domeGeo.dispose();
    domeMat.dispose();
    panelGeo.dispose();
    warmMat.dispose();
    coolMat.dispose();
    topLight.geometry.dispose();
    topLight.material.dispose();
    pmrem.dispose();
    return target.texture;
  } catch {
    return null;
  }
}

export function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 256);

  // 4-way stadium floodlight cross-shadow lobes
  for (const angle of [0.62, -0.62, 2.48, -2.48]) {
    x.save();
    x.translate(128, 128);
    x.rotate(angle);
    x.scale(1.0, 0.46);
    const lobe = x.createRadialGradient(26, 0, 4, 34, 0, 86);
    lobe.addColorStop(0, 'rgba(3, 18, 14, 0.24)');
    lobe.addColorStop(0.55, 'rgba(3, 18, 14, 0.10)');
    lobe.addColorStop(1, 'rgba(3, 18, 14, 0)');
    x.fillStyle = lobe;
    x.beginPath();
    x.arc(30, 0, 88, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  // Soft central ambient occlusion core right beneath the cleats
  const core = x.createRadialGradient(128, 128, 6, 128, 128, 68);
  core.addColorStop(0, 'rgba(2, 14, 12, 0.56)');
  core.addColorStop(0.42, 'rgba(2, 16, 13, 0.30)');
  core.addColorStop(0.78, 'rgba(2, 18, 14, 0.08)');
  core.addColorStop(1, 'rgba(2, 18, 14, 0)');
  x.fillStyle = core;
  x.fillRect(0, 0, 256, 256);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function createLightBeamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 248, 220, 0.42)');
  g.addColorStop(0.22, 'rgba(225, 240, 255, 0.18)');
  g.addColorStop(0.65, 'rgba(190, 225, 255, 0.05)');
  g.addColorStop(1, 'rgba(180, 220, 255, 0)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(46, 0);
  x.lineTo(82, 0);
  x.lineTo(126, 256);
  x.lineTo(2, 256);
  x.closePath();
  x.fill();

  // Soft horizontal feather
  x.globalCompositeOperation = 'destination-in';
  const h = x.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)');
  h.addColorStop(0.25, 'rgba(0,0,0,1)');
  h.addColorStop(0.75, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = h;
  x.fillRect(0, 0, 128, 256);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function createParticleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,252,240,0.82)');
  g.addColorStop(0.64, 'rgba(255,244,218,0.28)');
  g.addColorStop(1, 'rgba(255,240,210,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function createSkyMaterial() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new T.Color(0x061024) },
      horizon: { value: new T.Color(0x284b6b) },
      uNight: { value: 1.0 },
      uRural: { value: 0.0 },
      uOvercast: { value: 0.0 },
      uDusk: {value:0.0},
      uTime: { value: 0.0 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform float uNight;
      uniform float uRural;
      uniform float uOvercast;
      uniform float uDusk;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        // Center field is +Z in scene-local coordinates (scene.scale.z = -1), so atan(d.x, d.z) puts ±pi behind home plate
        float az = atan(d.x, d.z);
        vec2 azCircle = vec2(sin(az), cos(az));

        // Multi-stop atmospheric sky gradient
        vec3 mid = mix(horizon, zenith, 0.56);
        vec3 sky = h < 0.16
          ? mix(horizon, mid, smoothstep(-0.04, 0.16, h))
          : mix(mid, zenith, smoothstep(0.16, 0.68, h));

        // Outdoor twilight evolves smoothly between innings, not during a pitch.
        sky=mix(sky,mix(vec3(0.35,0.24,0.31),vec3(0.04,0.10,0.23),smoothstep(0.0,0.55,h)),uDusk*0.78);
        // Stadium horizon light dome glow at night
        float stadiumGlow = exp(-max(0.0, h + 0.02) * 9.5) * (0.55 + 0.45 * cos(az * 2.0));
        sky += max(uNight,uDusk*.7) * vec3(0.10, 0.19, 0.30) * stadiumGlow;

        // Crisp twinkling stars at night (seamless periodic azimuth cells)
        if (max(uNight,uDusk) > 0.5 && h > 0.08) {
          vec2 starUV = vec2((az / 6.2831853 + 0.5) * 180.0, h * 52.0);
          vec2 cell = vec2(mod(floor(starUV.x), 180.0), floor(starUV.y));
          vec2 gv = fract(starUV) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.86) {
            vec2 offset = (vec2(hash21(cell + 7.1), hash21(cell + 13.7)) - 0.5) * 0.6;
            float dist = length(gv - offset);
            float twinkle = 0.72 + 0.28 * sin(uTime * 2.3 + rnd * 40.0);
            float star = smoothstep(0.09, 0.012, dist) * smoothstep(0.08, 0.28, h) * twinkle;
            vec3 starCol = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.95, 0.82), fract(rnd * 17.0));
            sky += starCol * star * 0.85 * max(uNight,smoothstep(.55,1.0,uDusk));
          }
        }

        // Seamless 3D-projected cumulus clouds during day games (zero azimuth seam)
        if (uNight < 0.5 && h > 0.03) {
          vec2 cuv = d.xz / max(0.22, h + 0.16) * 1.45 + vec2(uTime * 0.010, uTime * 0.004);
          float c = noise2(cuv) * 0.62 + noise2(cuv * 2.3 + 4.1) * 0.38;
          float cloud = smoothstep(0.53, 0.82, c) * smoothstep(0.03, 0.16, h) * smoothstep(0.62, 0.24, h);
          sky = mix(sky, vec3(0.97, 0.99, 1.0), cloud * 0.60*(1.0-uDusk*.72));
        }

        // Distant horizon silhouette: city skyline + lit windows (urban) or seamless mountain ridge (rural/Toyama)
        if (h > -0.05 && h < 0.14) {
          if (uRural > 0.5) {
            float ridge = 0.028 + 0.038 * noise2(azCircle * 3.8 + 1.2) + 0.016 * noise2(azCircle * 9.2 + 3.7);
            float mMask = smoothstep(ridge + 0.004, ridge - 0.003, h);
            vec3 mCol = uNight > 0.5 ? vec3(0.04, 0.08, 0.14) : vec3(0.36, 0.52, 0.60);
            sky = mix(sky, mCol, mMask * 0.88);
          } else {
            float azNorm = (az / 6.2831853 + 0.5) * 240.0;
            float colIdx = mod(floor(azNorm), 240.0);
            float bRnd = hash21(vec2(colIdx, 3.1));
            float bHeight = (bRnd > 0.22 ? 0.018 + pow(bRnd, 2.2) * 0.068 : 0.010);
            float bMask = smoothstep(bHeight + 0.002, bHeight - 0.002, h) * step(-0.04, h);
            vec3 bCol = uNight > 0.5 ? vec3(0.035, 0.065, 0.115) : vec3(0.56, 0.70, 0.80);
            if (uNight > 0.5 && bMask > 0.5 && h > 0.004) {
              vec2 winUV = vec2(fract(azNorm) * 5.0, h * 260.0);
              vec2 wCell = floor(winUV);
              vec2 wFrac = fract(winUV);
              float wOn = step(0.64, hash21(wCell + colIdx * 1.7));
              float wShape = step(0.22, wFrac.x) * step(wFrac.x, 0.78) * step(0.25, wFrac.y) * step(wFrac.y, 0.75);
              vec3 wColor = mix(vec3(1.0, 0.84, 0.50), vec3(0.58, 0.86, 1.0), step(0.65, hash21(wCell + 9.3)));
              bCol += wColor * wOn * wShape * 0.42 * smoothstep(bHeight, bHeight - 0.008, h);
            }
            sky = mix(sky, bCol, bMask * 0.92);
          }
        }

        float grey = dot(sky,vec3(0.2126,0.7152,0.0722));
        sky = mix(sky, mix(vec3(grey)*0.74, vec3(0.51,0.57,0.61), (1.0-uNight)*0.46), uOvercast);
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }
    `
  });
}

export function enhanceGrassMaterial(material, gl) {
  if (gl.isSoftwareRenderer) return null;
  if(material.userData.fxUniforms)return material.userData.fxUniforms;
  const uniforms = {
    uSurfaceDetail:{value:.65},uArtificial:{value:0},
    uFenceAnchors: { value: new T.Vector4(99.06, 112.7, 121.92, 112.7) },
    uFenceRight: { value: 99.06 },
    uStraightFence: { value: 0.0 },
    uIsSchool: { value: 0.0 },
    uIsDome: { value: 0.0 },
    uWet: { value: 0.0 },
    uVenueMow: { value: new T.Vector2(0, 1) },
    uPhotoTurf: { value: 0 },
    uTurfNear: { value: new T.Color() },
    uConcourseColor: { value: new T.Color(0x16212c) }
  };
  material.userData.fxUniforms = uniforms;
  const before=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.()||'';
  material.customProgramCacheKey = () => priorKey+'/nb-photo-turf-v383';
  material.onBeforeCompile = (shader,renderer) => {
    before?.call(material,shader,renderer);Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNbWorld;')
      .replace('#include <project_vertex>', 'vec4 nbWorldPos = modelMatrix * vec4(transformed, 1.0);\nvNbWorld = nbWorldPos.xyz;\n#include <project_vertex>');

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vNbWorld;
        uniform vec4 uFenceAnchors;
        uniform float uFenceRight;
        uniform float uStraightFence;
        uniform float uIsSchool;
        uniform float uIsDome;
        uniform float uWet,uSurfaceDetail,uArtificial;
        uniform vec2 uVenueMow;
        uniform float uPhotoTurf;
        uniform vec3 uTurfNear;
        uniform vec3 uConcourseColor;

        float nbHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        float nbNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(nbHash(i), nbHash(i + vec2(1.0, 0.0)), f.x),
                     mix(nbHash(i + vec2(0.0, 1.0)), nbHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        float nbStripe(float coord, float period) {
          float phase = coord / period * 3.14159265;
          float s = sin(phase);
          float fw = max(0.02, fwidth(phase) * 0.85);
          return smoothstep(-fw, fw, s) * (1.0 - smoothstep(1.2, 3.0, fw));
        }

        float nbFenceDist(float angle) {
          float pos = clamp(angle / 0.39269908 + 2.0, 0.0, 4.0);
          float a0 = uFenceAnchors.x, a1 = uFenceAnchors.y, a2 = uFenceAnchors.z, a3 = uFenceAnchors.w, a4 = uFenceRight;
          float idx = min(3.0, floor(pos));
          float u = pos - idx;
          float p0 = idx < 0.5 ? a0 : idx < 1.5 ? a1 : idx < 2.5 ? a2 : a3;
          float p1 = idx < 0.5 ? a1 : idx < 1.5 ? a2 : idx < 2.5 ? a3 : a4;
          if (uStraightFence > 0.5) {
            float q = 0.39269908;
            return p0 * p1 * sin(q) / (p1 * sin(q * (1.0 - u)) + p0 * sin(q * u));
          }
          float t0 = idx < 0.5 ? (a1 - a0) : idx < 1.5 ? ((a1 - a0) * (a2 - a1) > 0.0 ? 2.0 * (a1 - a0) * (a2 - a1) / (a2 - a0) : 0.0) : idx < 2.5 ? 0.0 : ((a3 - a2) * (a4 - a3) > 0.0 ? 2.0 * (a3 - a2) * (a4 - a3) / (a4 - a2) : 0.0);
          float t1 = idx < 0.5 ? ((a1 - a0) * (a2 - a1) > 0.0 ? 2.0 * (a1 - a0) * (a2 - a1) / (a2 - a0) : 0.0) : idx < 1.5 ? 0.0 : idx < 2.5 ? ((a3 - a2) * (a4 - a3) > 0.0 ? 2.0 * (a3 - a2) * (a4 - a3) / (a4 - a2) : 0.0) : (a4 - a3);
          float u2 = u * u, u3 = u2 * u;
          return p0 + (p1 - p0) * (3.0 * u2 - 2.0 * u3) + t0 * (u3 - 2.0 * u2 + u) + t1 * (u3 - u2);
        }
      `)
      .replace('#include <map_fragment>', `
        vec2 fp = vec2(vNbWorld.x, -vNbWorld.z);
        float distHome = length(fp);
        float ang = atan(fp.x, max(0.001, fp.y));
        float fDist = nbFenceDist(ang);

        // Outside outfield wall or foul perimeter -> stadium concourse apron instead of infinite green grass
        float beyondOutfield = smoothstep(fDist - 0.10, fDist + 0.35, distHome) * step(-0.795, ang) * step(ang, 0.795) * step(15.0, fp.y);
        float foulLimit = max(max(uFenceAnchors.x, uFenceRight), 85.0);
        float beyondFoul = smoothstep(foulLimit + 6.0, foulLimit + 10.0, distHome) * smoothstep(0.775, 0.805, abs(ang));
        float behindBackstop = smoothstep(-24.0, -28.0, fp.y);
        float apronMask = clamp(max(max(beyondOutfield, beyondFoul), behindBackstop), 0.0, 1.0);

        // Crisp world-space ballpark mowing stripes
        float diamondDist = abs(fp.x) + abs(fp.y - 19.4);
        float inInfield = (1.0 - smoothstep(15.2, 16.0, diamondDist)) * smoothstep(2.8, 3.8, fp.y);

        // Infield: classic 45-degree crisscross checkerboard
        float diagA = nbStripe(fp.x + fp.y, 3.45);
        float diagB = nbStripe(fp.x - fp.y, 3.45);
        float infieldCut = mix(diagA * 0.58 + diagB * 0.42, 0.5, uIsSchool * 0.65);

        // Outfield: radial fan mowing lanes + concentric outfield arcs
        float fanAngle = atan(fp.x, fp.y + 3.0);
        float radialCut = nbStripe(fanAngle, 0.062);
        float arcCut = nbStripe(distHome, 7.6);
        float outfieldCut = mix(radialCut * 0.66 + arcCut * 0.34, 0.5, uIsSchool * 0.72);

        float stadiumCut = mix(outfieldCut, infieldCut, inInfield);
        float straightCut = nbStripe(fp.x + fp.y * 0.17, 5.3);
        float mow = clamp(0.5 + (mix(stadiumCut, straightCut, uVenueMow.x) - 0.5) * uVenueMow.y, 0.0, 1.0);

        // Fine grass blade micro-grain (gracefully filtered at distance)
        float fwBlade = fwidth(fp.x) + fwidth(fp.y);
        float detailFade = (1.0 - smoothstep(0.06, 0.45, fwBlade))*uSurfaceDetail;
        float blade=(nbNoise(vec2(fp.x*39.0,fp.y*13.0))-.5)*.075*detailFade;
        float micro = (nbNoise(fp * mix(14.0,23.0,uArtificial)) - 0.5) * 0.11 * detailFade + (nbNoise(fp * 2.3) - 0.5) * 0.06+blade;

        // Keep photographed turf shades separate from the older school-field palette.
        vec3 baseGrass = diffuseColor.rgb;
        vec3 darkCut = baseGrass * (uIsDome > 0.5 ? vec3(0.84, 0.90, 0.88) : vec3(0.80, 0.88, 0.78));
        vec3 lightCut = baseGrass * (uIsDome > 0.5 ? vec3(1.06, 1.11, 1.05) : vec3(1.12, 1.15, 1.02));
        vec3 turfCol = mix(darkCut, lightCut, mow) * (1.0 + micro);
        if (uPhotoTurf > 0.5) {
          float byHomePlate = 1.0 - smoothstep(8.0, 39.0, fp.y);
          vec3 photoColor = mix(baseGrass, uTurfNear, byHomePlate);
          float mottling = (nbNoise(fp * 0.35) - 0.5) * 0.12;
          turfCol = photoColor * (1.0 + (mow - 0.5) * 0.32 + mottling + micro);
        }

        // Subtle turf wear & ambient lip near warning track
        float nearTrack = smoothstep(fDist - 7.5, fDist - 4.1, distHome) * (1.0 - smoothstep(fDist - 4.1, fDist - 3.6, distHome));
        turfCol *= 1.0 - nearTrack * 0.06;
        float wearNoise = nbNoise(fp * 0.48);
        float wear = (1.0 - smoothstep(1.6, 5.8, distance(fp,vec2(0.0,18.4)))) * 0.07;
        wear += (1.0-smoothstep(2.0,5.4,min(distance(fp,vec2(19.4,19.4)),min(distance(fp,vec2(-19.4,19.4)),distance(fp,vec2(0.0,38.8)))))) * 0.08;
        float lane = (nbNoise(vec2(fp.x * 12.0,fp.y * 2.2)) - 0.5) * 0.043 * detailFade;
        turfCol *= vec3(1.0 + wear*0.25,1.0-wear*wearNoise,1.0-wear*0.48) * (1.0 + lane);

        // Concourse concrete expansion grid outside the fence
        float grid = (1.0 - smoothstep(0.0, 0.08, abs(fract(fp.x * 0.16) - 0.5))) * 0.06;
        vec3 apronCol = uConcourseColor * (0.94 + grid + (nbNoise(fp * 0.8) - 0.5) * 0.05);

        diffuseColor.rgb = mix(turfCol, apronCol, apronMask) * (1.0 - uWet * 0.18);
        float nbMowRough = mix(mix(0.90, 0.74, mow),.84,uArtificial*.45)+blade*.30;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(nbMowRough, 0.92, apronMask) * (1.0 - uWet * 0.42);
      `)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        if (uPhotoTurf > 0.5) {
          // The photo samples are already display colors. Keep a little of the
          // scene lighting, including shadows, without tone-mapping them twice.
          vec3 luminance = vec3(0.2126, 0.7152, 0.0722);
          float direct = dot(reflectedLight.directDiffuse, luminance) / max(dot(turfCol, luminance), 0.01);
          float brightness = mix(0.78, 1.0, smoothstep(0.02, 0.25, direct));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, turfCol * brightness, (1.0 - apronMask) * 0.94);
        }
      `);
  };
  return uniforms;
}

export function enhanceDirtMaterial(material, gl) {
  if (gl.isSoftwareRenderer) return null;
  if(material.userData.dirtUniforms)return material.userData.dirtUniforms;
  const uniforms={uDirtWet:{value:0},uSurfaceDetail:{value:.65}};material.userData.dirtUniforms=uniforms;
  const before=material.onBeforeCompile,priorKey=material.customProgramCacheKey?.()||'';
  material.customProgramCacheKey = () => priorKey+'/nb-dirt-v383';
  material.onBeforeCompile = (shader,renderer) => {
    before?.call(material,shader,renderer);Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNbDirtWorld;')
      .replace('#include <project_vertex>', 'vec4 nbDirtWp = modelMatrix * vec4(transformed, 1.0);\nvNbDirtWorld = nbDirtWp.xyz;\n#include <project_vertex>');

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vNbDirtWorld;
        uniform float uDirtWet,uSurfaceDetail;
        float nbDirtHash(vec2 p) {
          p = fract(p * vec2(234.13, 567.89));
          p += dot(p, p + 19.19);
          return fract(p.x * p.y);
        }
        float nbDirtNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(nbDirtHash(i), nbDirtHash(i + vec2(1.0, 0.0)), f.x),
                     mix(nbDirtHash(i + vec2(0.0, 1.0)), nbDirtHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
      `)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 fp = vec2(vNbDirtWorld.x, -vNbDirtWorld.z);
        float fw = fwidth(fp.x) + fwidth(fp.y);
        float detail = (1.0 - smoothstep(0.05, 0.35, fw))*uSurfaceDetail;

        // Groundskeeping concentric rake rings on mound & home circle + arc raking on infield skin
        float dMound = distance(fp, vec2(0.0, 18.4));
        float dHome = length(fp);
        float rakeMound = sin(dMound * 26.0) * smoothstep(3.1, 2.2, dMound);
        float rakeHome = sin(dHome * 24.0) * smoothstep(3.8, 2.6, dHome);
        float rakeArc = sin(distance(fp, vec2(0.0, 18.0)) * 20.0) * smoothstep(15.0, 18.0, distance(fp, vec2(0.0, 18.0)));
        float rake = (rakeMound + rakeHome + rakeArc * 0.65) * 0.032 * detail;

        // Damp clay richness near mound rubber & batter's boxes
        float damp = smoothstep(2.9, 0.5, dMound) * 0.10 + smoothstep(2.8, 0.7, dHome) * 0.08;
        float grain = (nbDirtNoise(fp * 22.0) - 0.5) * 0.13 * detail + (nbDirtNoise(fp * 3.5) - 0.5) * 0.05;
        grain+=(nbDirtNoise(fp*47.0)-.5)*.045*detail;

        float patches = nbDirtNoise(fp * 0.7) * 0.08;
        diffuseColor.rgb *= (1.0 - damp + rake + grain - patches * uDirtWet) * (1.0 - uDirtWet * 0.13);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(0.92 - damp * 0.35 - rake * 1.5 - uDirtWet * (0.17 + patches), 0.52, 0.98);
      `);
  };
  return uniforms;
}

export function enhanceCrowdMaterial(material, gl, crowdUniforms) {
  if (gl.isSoftwareRenderer || material.userData.crowdEnhanced) return;
  material.userData.crowdEnhanced = true;
  if(material.userData.fanModel){
    material.customProgramCacheKey=()=> 'nb-fan-model-v383/'+(material.userData.crowdZSign||1);
    material.onBeforeCompile=(shader)=>{
      for(const [name,uniform] of Object.entries(crowdUniforms))shader.uniforms[name]=uniform;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        uniform float uCrowdTime,uCrowdHome,uCrowdAway,uCrowdHomeStyle,uCrowdAwayStyle,uCrowdReaction,uCrowdMotion,uCrowdBallX,uCrowdBallZ,uCrowdEventAge,uCrowdEventSide,uCrowdEventStrength;
        attribute float fanPart,fanSide,fanSeed;
      `).replace('#include <color_vertex>',`#include <color_vertex>
        #if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
          if(fanPart>0.5&&fanPart<1.5){vColor.rgb=mix(vec3(0.36,0.20,0.12),vec3(0.91,0.70,0.52),fract(fanSeed*13.71));}
          if(fanPart>3.5&&fanPart<4.5)vColor.rgb=mix(vColor.rgb,vec3(0.10,0.12,0.17),0.22);
        #endif
      `).replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float excite=fanSide>0.5?uCrowdHome:fanSide< -0.5?uCrowdAway:(uCrowdHome+uCrowdAway)*0.22;
          float sectionDistance=length(vec2(instanceMatrix[3].x,instanceMatrix[3].z*${material.userData.crowdZSign===-1?'-1.0':'1.0'})-vec2(uCrowdBallX,uCrowdBallZ));
          float reached=smoothstep(sectionDistance/90.0+fanSeed*.18,sectionDistance/90.0+fanSeed*.18+.24,uCrowdEventAge);
          float supporting=abs(uCrowdEventSide)<.5?1.0:step(.5,fanSide*uCrowdEventSide);
          excite=max(excite,uCrowdEventStrength*reached*supporting);
          float style=fanSide< -0.5?uCrowdAwayStyle:uCrowdHomeStyle;
          float phase=uCrowdTime*(style==1.0?5.8:style==2.0?7.0:style==3.0?6.4:4.7)+fanSeed*28.0;
          float stand=smoothstep(fanSeed*0.72+0.12,fanSeed*0.72+0.26,excite);
          float wave=sin(phase),beat=abs(wave),fanActivity=smoothstep(0.20,0.82,excite)*uCrowdMotion;
          float type=fract(fanSeed*91.37),jump=type>.72?max(0.0,sin(phase*1.4)):0.0;
          float nearby=1.0-smoothstep(12.0,65.0,abs(instanceMatrix[3].x-uCrowdBallX));
          float flinch=uCrowdReaction*nearby*max(0.0,1.0-abs(sin(phase*.42)))*step(.40,type)*uCrowdMotion;
          transformed.x+=nearby*uCrowdReaction*sign(uCrowdBallX-instanceMatrix[3].x)*.045*uCrowdMotion;
          transformed.y+=stand*(0.28+(beat*.10+jump*.16)*fanActivity)-0.10-flinch*.13;
          transformed.x+=wave*(type<.35?.055:.022)*fanActivity;
          if(fanPart>1.5&&fanPart<3.5){
            float signArm=fanPart<2.5?-1.0:1.0;
            float clap=type<.36?abs(sin(phase*1.65))*.55:0.0;
            float raise=stand*(.85+.56*beat+clap)*fanActivity+.10*beat*uCrowdMotion+flinch*.8;
            vec2 pivot=vec2(signArm*0.25,0.78),rel=transformed.xy-pivot;
            float a=signArm*raise;transformed.xy=pivot+mat2(cos(a),sin(a),-sin(a),cos(a))*rel;
          }
          // Props differ by league, and only a subset of supporters hold them.
          if(fanPart>4.5){
            float prop=fract(fanSeed*37.0);
            bool stick=fanPart<5.5&&style<2.5&&prop<0.21;
            bool towel=fanPart>5.5&&fanPart<6.5&&style>0.5&&prop>=0.21&&prop<0.36;
            bool flag=fanPart>6.5&&prop>=0.36&&prop<0.43;
            if(!(stick||towel||flag)||abs(fanSide)<0.5)transformed=vec3(0.0,-0.12,0.0);
            else{transformed.y+=stand*0.52+beat*fanActivity*0.18;transformed.x+=wave*fanActivity*0.15;if(flag||towel)transformed.z+=sin(phase+transformed.x*14.0)*.055*uCrowdMotion;}
          }
        #endif
      `);
    };
    return;
  }
  material.customProgramCacheKey = () => 'nb-crowd-v205';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCrowdTime = crowdUniforms.uCrowdTime;
    shader.uniforms.uCrowdExcite = crowdUniforms.uCrowdExcite;
    shader.uniforms.uCrowdTempo = crowdUniforms.uCrowdTempo;
    shader.uniforms.uCrowdAttendance = crowdUniforms.uCrowdAttendance;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uCrowdTime;
        uniform float uCrowdExcite;
        uniform float uCrowdTempo;
        uniform float uCrowdAttendance;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
          vec2 section = floor(instPos.xz * 0.2);
          float seed = fract(sin(dot(section, vec2(12.9898, 78.233))) * 43758.5453);
          float speed = mix(3.4, 9.2, uCrowdExcite) * uCrowdTempo;
          float amp = mix(0.018, 0.24, uCrowdExcite);
          float bounce = abs(sin(uCrowdTime * speed + seed * 6.2831 + instPos.x * 0.035));
          float sy = max(0.05, length(instanceMatrix[1].xyz));
          transformed.y += (seed < uCrowdAttendance ? bounce * amp : -1500.0) / sy;
        #endif
      `);
  };
}

const RIBBON_POINTS = 18;
const MAX_PARTICLES = 120;

// Derby pyrotechnics are stadium-local 3D geometry. The emitters sit just
// beyond the wall in the actual landing sector, not on the phone's screen.
// Sprite flame/smoke textures and line trails also render in CanvasSceneRenderer.
export class DerbyStadiumShow{
 constructor(renderer){this.r=renderer;this.group=null;this.last=null;}
 makeTexture(seed=0,smoke=false,color=0xff7a20){
  const rgb=new T.Color(color).getHex(T.SRGBColorSpace),cr=(rgb>>16)&255,cg=(rgb>>8)&255,cb=rgb&255;
  // Irregular soft turbulent gas puffs, not a fixed flame silhouette.
  const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),im=ctx.createImageData(96,96);
  const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7+seed*19.1)*43758.5453;return v-Math.floor(v);};
  const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(ix,iy)*(1-a)+hash(ix+1,iy)*a)*(1-b)+(hash(ix,iy+1)*(1-a)+hash(ix+1,iy+1)*a)*b;};
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
   const u=(x-47.5)/47.5,v=(y-47.5)/47.5,r=Math.hypot(u,v);
   const n=.52*noise(x*.059,y*.059)+.30*noise(x*.12,y*.12)+.18*noise(x*.29,y*.29);
   const edge=clamp((.86-r+(n-.47)*.63)*3.8,0,1),density=Math.pow(edge,1.3);
   const heat=clamp((.87-r)*1.9+(n-.49)*1.55,0,1),i=(y*96+x)*4;
   const core=Math.pow(heat,2.1),radiance=.66+.34*heat;
   im.data[i]=smoke?123:Math.round(cr*radiance+(255-cr*radiance)*core);im.data[i+1]=smoke?123:Math.round(cg*radiance+(255-cg*radiance)*core);im.data[i+2]=smoke?124:Math.round(cb*radiance+(255-cb*radiance)*core);
   im.data[i+3]=Math.round(density*(smoke?63:255)*(1-.08*n));
  }
  ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 init(){
  this.group=new T.Group();this.group.name='Derby stadium gas jets';this.group.userData.dynamic=true;this.group.visible=false;this.r.scene.add(this.group);
  this.flameTex=Array.from({length:4},(_,i)=>this.makeTexture(i+2));this.paletteTextures=new Map();this.smokeTex=this.makeTexture(7,true);
  const baseGeo=new T.BoxGeometry(.92,.36,.92),baseMat=new T.MeshStandardMaterial({color:0x30363a,metalness:.65,roughness:.55});
  const tubeGeo=new T.CylinderGeometry(.19,.25,.32,8),tubeMat=new T.MeshStandardMaterial({color:0x171c20,metalness:.45});
  this.jets=Array.from({length:11},(_,i)=>{
   const root=new T.Group(),base=new T.Mesh(baseGeo,baseMat),tube=new T.Mesh(tubeGeo,tubeMat);base.position.y=.12;tube.position.y=.43;root.add(base,tube);
   const flame=Array.from({length:17},(_,j)=>{const f=new T.Sprite(new T.SpriteMaterial({map:this.flameTex[(i*3+j)%4],transparent:true,depthWrite:false,blending:T.NormalBlending,fog:false,toneMapped:false,opacity:0}));f.visible=false;root.add(f);return f;});
   const smoke=new T.Sprite(new T.SpriteMaterial({map:this.smokeTex,transparent:true,depthWrite:false,opacity:0}));root.add(smoke);
   this.group.add(root);return {root,flame,smoke};
  });
  // Pooled multi-layer trails and luminous heads, real 3D directions and
  // gravity. No per-frame creation of meshes or particle objects.
  this.bursts=Array.from({length:5},(_,i)=>{
   const count=72,root=new T.Group();root.name='Derby aerial shell '+i;
   const makeLines=(opacity=1)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*6),3));const lines=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity,depthWrite:false,fog:false,toneMapped:false,blending:T.NormalBlending}));lines.frustumCulled=false;root.add(lines);return lines;};
   const lines=makeLines(),cores=makeLines(),glow=new T.Sprite(new T.SpriteMaterial({map:this.r.glowTexture(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));root.add(glow);
   const stars=new T.InstancedMesh(new T.SphereGeometry(.105,4,3),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:1,depthWrite:false,fog:false,toneMapped:false}),count);stars.frustumCulled=false;root.add(stars);
   this.group.add(root);return {root,lines,cores,glow,stars,count,dummy:new T.Object3D()};
  });
 }
 colors(g,plan){
  const club=(plan.card?g?.teams?.[g.variety.last.side]:g?.teams?.home)||{},hsl={h:0,s:0,l:0};
  const brighten=value=>{const col=new T.Color(value||'#fdaf39');col.getHSL(hsl,T.SRGBColorSpace);return new T.Color().setHSL(hsl.h,hsl.s<.16?.08:Math.max(.66,hsl.s),Math.max(.52,Math.min(.68,hsl.l)),T.SRGBColorSpace).getHex(T.SRGBColorSpace);};
  const primary=brighten(club.color),accent=brighten(club.accent||club.color);
  return plan.theme==='rainbow'?[0xff424b,0xffb43c,0xffff57,0x3cfba6,0x4ccaff,0xa979ff,0xff63c7]:plan.theme==='gold'?[0xffac29,0xffe58a,0xff883a]:[primary,accent,primary,0xfff1ce,primary];
 }
 texture(color,i){
  const key=color+'/'+(i%3);let tex=this.paletteTextures.get(key);
  if(!tex){tex=this.makeTexture(i%3+2,false,color);this.paletteTextures.set(key,tex);
   // This is shared across all puffs. Keep the small cache bounded when
   // switching teams repeatedly; active materials remain valid.
   if(this.paletteTextures.size>108){const oldest=this.paletteTextures.keys().next().value;this.paletteTextures.get(oldest)?.dispose();this.paletteTextures.delete(oldest);}
  }return tex;
 }
 visionAnchor(park){
  const r=this.r,key=(r.parkKey||park.id)+'/'+(r.canvas?.dataset?.parkModel||'')+'/'+(r.scene.userData.staticRevision||0);
  if(this.visionKey===key)return this.vision;
  this.visionKey=key;let [x,y,z,w,h]=park.board||[0,15,park.center+12,32,10],visible=[];
  r.scene.updateMatrixWorld(true);
  const good=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
  r.parkDecor?.traverse(o=>{if(o.isMesh&&o.name==='LED steel cabinet'&&good(o))visible.push(o);});
  const actual=r.scene.getObjectByName('Live scoreboard');if(actual&&good(actual))visible.unshift(actual);
  if(visible.length){const chosen=visible.sort((a,b)=>Math.abs(a.getWorldPosition(new T.Vector3()).x)-Math.abs(b.getWorldPosition(new T.Vector3()).x))[0],box=new T.Box3().setFromObject(chosen),c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());if(size.x>4&&size.y>2){x=c.x;y=c.y;z=Math.abs(c.z);w=size.x;h=size.y;}}
  else if(r.board?.visible){x=r.board.position.x;y=r.board.position.y;z=r.board.position.z;w=30*r.board.scale.x;h=14*r.board.scale.y;}
  this.vision={x,y:y+h/2+.45,z:z-1.0,w};return this.vision;
 }
 standAnchor(park,a){
  // Put launchers on the stand's top concourse (not in the seat rows).
  // Explicit terrace geometry is used when a detailed stadium provides it.
  const r=this.r,key=(r.parkKey||park.id)+'/'+(r.scene.userData.staticRevision||0)+'/'+(r.canvas?.dataset?.parkModel||'');
  if(this.standKey!==key){
   this.standKey=key;this.standPoints=[];r.scene.updateMatrixWorld(true);
   const v=new T.Vector3();
   r.parkDecor?.traverse(o=>{if(!o.isMesh||!/(top concourse|top walkway|terrace top)/i.test(o.name)||!o.geometry?.attributes?.position)return;const attr=o.geometry.attributes.position;for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);let z=Math.abs(v.z),angle=Math.atan2(v.x,z);if(z>55&&Math.abs(angle)<.84&&Math.hypot(v.x,z)>NightPlayers.wallDistance(park,angle)+2)this.standPoints.push([angle,v.x,v.y+.36,z]);}});
  }
  const points=this.standPoints.filter(p=>Math.abs(p[0]-a)<.12).sort((p,q)=>Math.abs(p[0]-a)-Math.abs(q[0]-a)||q[2]-p[2]);
  if(points.length)return {x:points[0][1],y:points[0][2],z:points[0][3]};
  const range=(park.stands||[]).find(([l,r])=>a>=l&&a<=r);
  const distance=NightPlayers.wallDistance(park,a),h=NightPlayers.fenceHeight(park,a);
  // The rendered generic terraces use the 129m arc and a 29m rise/run.
  const detailed=park.pro||['tokyo-dome','taipei-dome','night','sky','harbor','dome','brick','toyama'].includes(park.id);
  const radius=!detailed&&range?129+29*range[2]+.5:distance+9;
  const y=!detailed&&range?15*range[2]+.32:h+1.4;
  return {x:Math.sin(a)*radius,y,z:Math.cos(a)*radius};
 }
 layout(g,plan=NightGame.derbyShowPlan(g)){
  const park=g.park,board=plan.lanes.some(l=>l.site==='vision')?this.visionAnchor(park):null,colors=this.colors(g,plan);
  const anchors=plan.lanes.map((lane,i)=>{
   const a=lane.angle,h=NightPlayers.fenceHeight(park,a),d=NightPlayers.wallDistance(park,a),site=lane.site;
   const p=site==='vision'?{x:board.x+board.w*.42*lane.fraction,y:board.y,z:board.z}:site==='stands'?this.standAnchor(park,a):
      site==='field'?{x:Math.sin(a)*(d-11),y:.15,z:Math.cos(a)*(d-11)}:{x:Math.sin(a)*(d+2),y:h+.6,z:Math.cos(a)*(d+2)};
   const roof=NightPlayers.roofSurface(park,p.x,p.z);p.y=Math.min(p.y,Number.isFinite(roof)?roof-3:p.y);
   return {...p,lane,color:colors[i%colors.length],clearance:Number.isFinite(roof)?Math.max(1,roof-p.y):Infinity};
  });
  // At least two shells for EVERY home run, including a single normal HR.
  const fireCount=plan.victory?5:plan.wide?3:2;
  const shells=Array.from({length:fireCount},(_,i)=>{
   const idx=Math.round((i+.25)/(fireCount-.5)*(anchors.length-1)),p=anchors[Math.min(anchors.length-1,idx)],outdoor=!Number.isFinite(p.clearance);
   const maxH=outdoor?24:Math.max(2,p.clearance-2.5),radius=Math.min(plan.wide?9.8:7.2,outdoor?12:Math.max(1.1,maxH*.35));
   const lift=Math.min(plan.wide?16:11,Math.max(1.4,maxH-radius-0.7)),x=p.x,z=p.z-2;
   return {x,y:p.y+lift,z,launchY:p.y+.4,radius,delay:.10+i*.065,color:colors[(i*2+1)%colors.length],shape:(i+(plan.kind==='fan'?1:plan.kind==='vision'?2:0))%3};
  });
  return {anchors,shells,plan};
 }
 update(g){
  const f=g?.field,v=g?.derbyVictory,w=g?.phase==='variety-window'?g.variety?.window:null,l=g?.variety?.last,
   card=w&&l?.window===w.id&&g.phaseTime<w.revealUntil&&!(globalThis.nightSettings?.reduceMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)?l:null,
   show=!!card||!!g?.derby?.enhanced&&(v||g.phase==='result'&&f?.outcome==='hr')&&!g.replayView;
  if(!show){if(this.group)this.group.visible=false;this.last=null;return;}
  if(!this.group)this.init();
  // Use the same 3D gas jets and aerial shells as HR competitions, arranged
  // around the outfield and vision for a distinct team-colored card reveal.
  const cardPlan=card?{card:true,kind:'finale',level:3,wide:true,victory:['loaded','all','far','reverse','rewind'].includes(card.id),theme:card.clash?'rainbow':card.id==='bet'||card.id==='super'?'gold':card.id==='reverse'||card.id==='rewind'?'rainbow':'team',lanes:Array.from({length:7},(_,i)=>({angle:(i-3)*.22,delay:Math.abs(i-3)*.032,height:1.38,tilt:(i-3)*.24,pulses:2,site:i===3?'vision':i%2?'stands':'field',fraction:(i-3)/3}))}:null;
  const park=g.park,indoors=park.theme==='dome'||!!park.roofHeight,age=Math.max(0,(card?g.phaseTime-(w.revealUntil-w.revealDuration):v?.elapsed??g.phaseTime)/1000),layout=this.layout(g,cardPlan||NightGame.derbyShowPlan(g)),{anchors,shells,plan}=layout,level=plan.level;
  this.group.visible=age<(v?3:plan.kind==='finale'?2.2:1.8);this.kind=card?'variety-'+card.id:plan.kind;this.anchorSites=anchors.map(a=>a.lane.site);
  this.jets.forEach((jet,i)=>{
   const p=anchors[i],lane=p?.lane;jet.root.visible=!!p&&age<(v?2.8:plan.kind==='finale'?2.05:1.55);
   if(!jet.root.visible)return;jet.root.position.set(p.x,p.y,p.z);
   const t=age-lane.delay,burstDuration=plan.kind==='sweep'?.45:level>=3?.77:.66,life=indoors?.55:.61;
   const travel=Math.min((indoors?6.7:8.5)*lane.height*(1+.08*(level-1)),p.clearance*.68);
   const cycle=(v||plan.kind==='finale')&&t>1.1?t-1.1:t;
   for(let j=0;j<jet.flame.length;j++){
    const spr=jet.flame[j],birth=j*.045,elapsed=cycle-birth,progress=elapsed/life;
    const active=(lane.pulses!==2||birth<.22||birth>.35)&&birth<=burstDuration&&progress>=0&&progress<1;
    spr.visible=active;if(!active)continue;
    spr.material.map=this.texture(p.color,j);const flow=clamp(progress,0,1),spread=.93+2.05*Math.pow(flow,.82),yy=.54+travel*(flow*.77+flow*flow*.23);
    const wx=(Math.sin(i*2.2+j*4.73)*.22+Math.sin(t*9+j*1.9)*.16)*flow+Math.cos(lane.angle)*lane.tilt*flow;
    const wz=Math.cos(i*1.5+j*3.49)*.24*flow-Math.sin(lane.angle)*lane.tilt*flow;
    spr.position.set(wx,Math.min(yy,p.clearance*.82),wz);
    spr.scale.set(spread*(.8+.25*Math.sin(j*2.3+i)),(1.32+spread*.98)*(1-.12*flow),1);
    spr.material.opacity=clamp(Math.min(1,flow*18)*(1-Math.pow(flow,3.4)),0,1);
   }
   jet.smoke.visible=t>.80&&t<1.35;jet.smoke.position.set(Math.sin(i*3+t)*.45,Math.min(p.clearance*.80,travel*.62+Math.max(0,t-.45)*1.8),-.2);
   jet.smoke.scale.setScalar(1.2+Math.max(0,t-.4)*1.9);jet.smoke.material.opacity=.12*clamp(1-Math.abs(t-.86)/.55,0,1);
  });
  this.bursts.forEach((b,i)=>{
   const p=shells[i],elapsed=age-(p?.delay??0),t=v&&elapsed>1.42?elapsed-1.42:elapsed;
   b.root.visible=!!p&&t>=0&&t<1.38;if(!b.root.visible)return;
   b.root.position.set(p.x,p.y,p.z);const launched=t<.18;
   const u=clamp((t-.18)/1.2,0,1),fade=clamp(1-Math.pow(u,1.45),0,1);
   b.lines.visible=b.cores.visible=b.stars.visible=!launched;b.glow.visible=true;
   b.glow.position.set(0,launched?(p.launchY-p.y)*(1-t/.18):0,0);
   b.glow.scale.setScalar(launched?.85:Math.max(.1,p.radius*(.42-u)*1.8));b.glow.material.color.setHex(p.color,T.SRGBColorSpace);b.glow.material.opacity=launched?.85:Math.max(0,.8-u*2.5);
   if(launched)return;
   b.lines.material.color.setHex(p.color,T.SRGBColorSpace);b.lines.material.opacity=.94*fade;b.cores.material.opacity=.88*fade;b.stars.material.opacity=fade;
   const trail=b.lines.geometry.attributes.position,core=b.cores.geometry.attributes.position;
   const at=(age,dx,dy,dz,speed)=>{const k=1-Math.exp(-age*3.4);return [dx*p.radius*k*speed,dy*p.radius*k*speed-age*age*(p.shape===2?7:3.7),dz*p.radius*k*speed];};
   for(let j=0;j<b.count;j++){
    const q=(j+.5)/b.count,phi=j*2.399963+i*.61;
    const dy=p.shape===1?Math.sin(phi*3)*.13:1-2*q,rad=Math.sqrt(Math.max(0,1-dy*dy)),dx=Math.cos(phi)*rad,dz=Math.sin(phi)*rad,speed=.80+.22*Math.sin(j*5.23+i)+.14*(j%3===0);
    const head=at(u,dx,dy,dz,speed),tail=at(Math.max(0,u-(p.shape===2?.28:.18)),dx,dy,dz,speed),near=at(Math.max(0,u-.055),dx,dy,dz,speed);
    trail.setXYZ(j*2,...tail);trail.setXYZ(j*2+1,...head);core.setXYZ(j*2,...near);core.setXYZ(j*2+1,...head);
    b.dummy.position.set(...head);b.dummy.scale.setScalar((.75+.38*Math.sin(14*t+j*3.1))*fade+.22);b.dummy.updateMatrix();b.stars.setMatrixAt(j,b.dummy.matrix);
   }
   trail.needsUpdate=core.needsUpdate=true;b.stars.instanceMatrix.needsUpdate=true;
  });
 }

}

export class StadiumVFX {
  constructor(renderer) {
    this.r = renderer;
    this.software = renderer.gl.isSoftwareRenderer;
    this.derbyShow=new DerbyStadiumShow(renderer);
    this.crowdUniforms = {
      uCrowdTime: { value: 0 },
      uCrowdExcite: { value: 0 },
      uCrowdTempo: { value: 1 },
      uCrowdAttendance: { value: 1 },
      uCrowdHome: { value: .15 }, uCrowdAway: { value: .15 },
      uCrowdHomeStyle: { value: 1 }, uCrowdAwayStyle: { value: 1 },uCrowdReaction:{value:0},uCrowdMotion:{value:1},uCrowdBallX:{value:0},uCrowdBallZ:{value:70},uCrowdEventAge:{value:0},uCrowdEventSide:{value:0},uCrowdEventStrength:{value:0}
    };
    if (this.software) return;

    const scene = renderer.scene;
    this.particleTex = createParticleTexture();

    // 1. Tapered 3D camera-facing ribbon for batted and fielded balls
    const ribbonGeo = new T.BufferGeometry();
    this.ribbonPos = new Float32Array(RIBBON_POINTS * 2 * 3);
    this.ribbonCol = new Float32Array(RIBBON_POINTS * 2 * 4);
    const ribbonIdx = [];
    for (let i = 0; i < RIBBON_POINTS - 1; i++) {
      const k = i * 2;
      ribbonIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    ribbonGeo.setAttribute('position', new T.BufferAttribute(this.ribbonPos, 3));
    ribbonGeo.setAttribute('color', new T.BufferAttribute(this.ribbonCol, 4));
    ribbonGeo.setIndex(ribbonIdx);
    this.ribbon = new T.Mesh(ribbonGeo, new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      fog: false
    }));
    this.ribbon.frustumCulled = false;
    this.ribbon.visible = false;
    this.ribbon.userData.dynamic = true;
    scene.add(this.ribbon);

    // 2. Bat-swing motion-blur crescent arc
    const arcSegs = 14;
    const arcGeo = new T.BufferGeometry();
    this.arcPos = new Float32Array((arcSegs + 1) * 2 * 3);
    this.arcCol = new Float32Array((arcSegs + 1) * 2 * 4);
    const arcIdx = [];
    for (let i = 0; i < arcSegs; i++) {
      const k = i * 2;
      arcIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    arcGeo.setAttribute('position', new T.BufferAttribute(this.arcPos, 3));
    arcGeo.setAttribute('color', new T.BufferAttribute(this.arcCol, 4));
    arcGeo.setIndex(arcIdx);
    this.swingArc = new T.Mesh(arcGeo, new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      fog: false
    }));
    this.swingArc.frustumCulled = false;
    this.swingArc.visible = false;
    this.swingArc.userData.dynamic = true;
    scene.add(this.swingArc);

    // 3. Contact shockwave ring (bat-ball contact & mitt pop)
    this.shockRing = new T.Mesh(
      new T.RingGeometry(0.68, 1.0, 36),
      new T.MeshBasicMaterial({
        color: 0xfff3a8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        fog: false
      })
    );
    this.shockRing.visible = false;
    this.shockRing.userData.dynamic = true;
    scene.add(this.shockRing);
    this.shockState = null;

    // 4. Unified 3D Instanced Particle Pool (sparks, dirt dust, slide plumes, HR fireworks)
    const pGeo = new T.PlaneGeometry(1, 1);
    this.sparkMesh = new T.InstancedMesh(pGeo, new T.MeshBasicMaterial({
      map: this.particleTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      fog: false
    }), MAX_PARTICLES);
    this.dustMesh = new T.InstancedMesh(pGeo, new T.MeshBasicMaterial({
      map: this.particleTex,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      side: T.DoubleSide
    }), MAX_PARTICLES);
    for (const m of [this.sparkMesh, this.dustMesh]) {
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      m.userData.dynamic = true;
      scene.add(m);
    }

    this.sparks = [];
    this.dust = [];
    this.lastField = null;
    this.lastImpactTime = -1;
    this.lastSlideEmit = 0;
    this.lastFirework = 0;
    this.lastTimeSec = null;
    this._dummy = new T.Object3D();
    this._color = new T.Color();
    this._camLocal = new T.Vector3();
    this._dir = new T.Vector3();
    this._side = new T.Vector3();
    this._p = new T.Vector3();
    this._next = new T.Vector3();
  }

  cosmeticRandom(){let x=this.cosmeticSeed||0x726f7131;x^=x<<13;x^=x>>>17;x^=x<<5;this.cosmeticSeed=x>>>0;return this.cosmeticSeed/4294967296;}

  spawnSpark(x, y, z, vx, vy, vz, colorHex, size = 0.22, maxLife = 0.38, gravity = 9.0, trim = 0) {
    const limit=Math.min(MAX_PARTICLES,this.r.qualityBudget?.particles??MAX_PARTICLES);if(limit<=0)return;
    while (this.sparks.length >= limit) this.sparks.shift();
    this.sparks.push({ x, y, z, vx, vy, vz, colorHex, size, age: 0, maxLife, gravity, trim });
  }

  spawnDust(x, y, z, vx, vy, vz, colorHex = 0xd7ad84, size = 0.45, maxLife = 0.55) {
    const limit=Math.min(MAX_PARTICLES,this.r.qualityBudget?.particles??MAX_PARTICLES);if(limit<=0)return;
    while (this.dust.length >= limit) this.dust.shift();
    this.dust.push({ x, y, z, vx, vy, vz, colorHex, size, age: 0, maxLife });
  }

  spawnBodyDust(g, body, runner, turn = false) {
    const surface=globalThis.NightGame?.fieldSurface?.(g.park,body.x,body.y)||'natural';
    const dirt=surface==='dirt',artificial=surface==='artificial',wet=g.weather==='rain'||!!g.field?.ball?.wetField;
    const grain=dirt?1:artificial?.30:.56,moisture=wet?.58:1;
    let dx=0,dz=0;
    if(runner){
      const bases=g.baseCoords||globalThis.NightGame?.BASES,slide=turn?null:body.slide;
      if(slide&&Number.isFinite(slide.base)){
        const to=bases?.[slide.base],from=bases?.[clamp(slide.base+(slide.returning?1:-1),0,4)];
        if(to&&from){dx=to.x-from.x;dz=to.y-from.y;}
      }else{
        const progress=Number.isFinite(body.progress)?body.progress:body.base||0;
        const direction=Math.sign((body.command??body.target??body.base??progress)-progress)||body.lastRunDirection||1;
        const leg=clamp(direction<0?Math.ceil(progress)-1:Math.floor(progress),0,3),from=bases?.[leg],to=bases?.[leg+1];
        if(from&&to){dx=(to.x-from.x)*direction;dz=(to.y-from.y)*direction;}
      }
    }else{
      // A dive follows its recorded body impulse; a stop keeps the incoming
      // running momentum. Both are read-only samples of the official action.
      const dive=body.action?.type==='dive';
      dx=dive?body.action?.dx:body.moveX;dz=dive?body.action?.dy:body.moveY;
      if(!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)<.001){dx=body.action?.dx||0;dz=body.action?.dy||0;}
    }
    const length=Math.hypot(dx,dz),pace=clamp((body.moveSpeed||body.speed||7)/7,.4,1.4),flow=(.85+.35*pace)*grain*moisture;
    if(length>.001){dx=dx/length*flow;dz=dz/length*flow;}else dx=dz=0;
    // Retain the existing five runner / two fielder cosmetic samples. Surface
    // and weather never consume the match RNG or change emission frequency.
    const x=body.x+(runner?(this.cosmeticRandom()-.5)*.4:0),z=body.y+(runner?(this.cosmeticRandom()-.5)*.4:0);
    const scatter=(runner?1.1:1.3)*grain*moisture,vx=dx+(this.cosmeticRandom()-.5)*scatter;
    const vy=(runner?.7+this.cosmeticRandom()*.6:.8)*grain*moisture,vz=dz+(this.cosmeticRandom()-.5)*scatter;
    const color=dirt?(wet?0x98785c:0xe2ba91):artificial?(wet?0x627c70:0x839b84):(wet?0x647e5e:0x8ab882);
    const size=(runner?(turn?.40:.68):.55)*(dirt?1:artificial?.48:.72)*(wet?.64:1);
    const life=(runner?.52:.46)*(dirt?1:artificial?.72:.85)*(wet?.58:1);
    this.spawnDust(x,Math.max(runner?.18:.20,(presentationGround(x,z,g.park)||0)+.035),z,vx,vy,vz,color,size,life);
  }

  burstContact(x, y, z, perfect, power) {
    const count = perfect ? 26 : power ? 18 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 3) * 0.21;
      const spd = (perfect ? 5.5 : 3.6) + (i % 5) * 1.45;
      const col = perfect ? (i % 3 === 0 ? 0x8ef6ff : 0xffdf5e) : power ? 0xffae42 : 0xfff1b8;
      this.spawnSpark(
        x, y, z,
        Math.cos(a) * spd,
        Math.sin(a) * spd * 0.72 + 1.4,
        1.8 + (i % 4) * 1.3,
        col,
        perfect ? 0.26 : 0.18,
        perfect ? 0.42 : 0.28,
        8.5
      );
    }
    this.shockState = {
      x, y, z,
      age: 0,
      maxLife: perfect ? 0.28 : 0.20,
      maxScale: perfect ? 1.85 : 1.15,
      color: perfect ? 0x9cf8ff : power ? 0xffbe55 : 0xfff0aa
    };
  }

  burstFirework(x, y, z, palette) {
    for (let i = 0; i < 28; i++) {
      const phi = Math.acos(1 - 2 * ((i + 0.5) / 28));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spd = 9 + (i % 4) * 3.2;
      this.spawnSpark(
        x, y, z,
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 2.2,
        Math.sin(phi) * Math.sin(theta) * spd,
        palette[i % palette.length],
        0.95,
        0.95,
        6.2
      );
    }
  }

  updateRibbonFromPoints(points, headWidth, headHex, tailHex, opacity = 0.78) {
    if (!points || points.length < 2) {
      this.ribbon.visible = false;
      return;
    }
    const cam = this.r.camera.position;
    // Convert camera world pos to scene local space (scene.scale.z = -1)
    this._camLocal.set(cam.x, cam.y, -cam.z);
    const headCol = new T.Color(headHex);
    const tailCol = new T.Color(tailHex);
    const n = points.length;

    for (let i = 0; i < RIBBON_POINTS; i++) {
      const u = i / (RIBBON_POINTS - 1);
      const srcIdx = u * (n - 1);
      const i0 = Math.floor(srcIdx), i1 = Math.min(n - 1, i0 + 1), f = srcIdx - i0;
      const a = points[i0], b = points[i1];
      this._p.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);

      const adj = i < RIBBON_POINTS - 1 ? points[Math.min(n - 1, i0 + 1)] : points[Math.max(0, i0 - 1)];
      this._dir.set(adj.x - a.x, adj.y - a.y, adj.z - a.z);
      if (this._dir.lengthSq() < 1e-6) this._dir.set(0, 0, 1);
      this._dir.normalize();

      this._side.subVectors(this._camLocal, this._p).cross(this._dir);
      if (this._side.lengthSq() < 1e-6) this._side.set(1, 0, 0);
      this._side.normalize();

      // u=0 is tail, u=1 is head at ball
      const width = headWidth * (0.08 + 0.92 * Math.pow(u, 1.35));
      const alpha = opacity * Math.pow(u, 1.65) * (u > 0.96 ? 0.65 : 1.0);
      this._color.copy(tailCol).lerp(headCol, Math.pow(u, 0.85));

      const vIdx = i * 6, cIdx = i * 8;
      this.ribbonPos[vIdx] = this._p.x + this._side.x * width;
      this.ribbonPos[vIdx + 1] = this._p.y + this._side.y * width;
      this.ribbonPos[vIdx + 2] = this._p.z + this._side.z * width;
      this.ribbonPos[vIdx + 3] = this._p.x - this._side.x * width;
      this.ribbonPos[vIdx + 4] = this._p.y - this._side.y * width;
      this.ribbonPos[vIdx + 5] = this._p.z - this._side.z * width;

      for (const off of [0, 4]) {
        this.ribbonCol[cIdx + off] = this._color.r;
        this.ribbonCol[cIdx + off + 1] = this._color.g;
        this.ribbonCol[cIdx + off + 2] = this._color.b;
        this.ribbonCol[cIdx + off + 3] = alpha;
      }
    }
    this.ribbon.geometry.attributes.position.needsUpdate = true;
    this.ribbon.geometry.attributes.color.needsUpdate = true;
    this.ribbon.visible = true;
  }

  updateSwingArc(g, batter, fieldMode) {
    const swinging = !fieldMode && g && !g.bunt && g.swingAge >= 0 && g.swingAge < 230;
    const contactFollow = fieldMode && g?.field && !g.replayView && g.field.elapsed < 0.14 && !g.field.foul && !g.derby;
    if (!swinging && !contactFollow) {
      this.swingArc.visible = false;
      return;
    }
    const progress = contactFollow ? clamp(0.45 + g.field.elapsed * 3.8, 0, 1) : clamp(g.swingAge / 210, 0, 1);
    const side = (g.battingHand || g.batter?.hand) === 'L' ? -1 : 1;
    const bx = side === -1 ? 1.65 : -1.65, bz = -0.25;
    const hotCol = g.power || g.field?.perfect ? new T.Color(0xffb84a) : new T.Color(0xb8f0ff);
    const tipCol = g.power || g.field?.perfect ? new T.Color(0xfff6c4) : new T.Color(0xffffff);
    const arcSegs = 14;
    const span = 0.42;
    const startP = Math.max(0, progress - span);
    const fade = 1 - Math.pow(progress, 2.2);

    for (let i = 0; i <= arcSegs; i++) {
      const t = i / arcSegs;
      const s = startP + (progress - startP) * t;
      const yaw = (side === -1 ? -0.65 : 0.65) - side * s * 3.15;
      const baseR = 0.52, tipR = 2.18;
      const yBase = 1.72 - s * 0.12, yTip = 1.88 - Math.sin(s * Math.PI) * 0.28;

      const sinY = Math.sin(yaw + side * 1.15), cosY = Math.cos(yaw + side * 1.15);
      const vIdx = i * 6, cIdx = i * 8;
      this.arcPos[vIdx] = bx + sinY * baseR;
      this.arcPos[vIdx + 1] = yBase;
      this.arcPos[vIdx + 2] = bz + cosY * baseR;
      this.arcPos[vIdx + 3] = bx + sinY * tipR;
      this.arcPos[vIdx + 4] = yTip;
      this.arcPos[vIdx + 5] = bz + cosY * tipR;

      const aInner = 0.08 * Math.pow(t, 1.8) * fade;
      const aOuter = (g.power ? 0.56 : 0.40) * Math.pow(t, 1.6) * fade;
      this.arcCol[cIdx] = hotCol.r; this.arcCol[cIdx + 1] = hotCol.g; this.arcCol[cIdx + 2] = hotCol.b; this.arcCol[cIdx + 3] = aInner;
      this.arcCol[cIdx + 4] = tipCol.r; this.arcCol[cIdx + 5] = tipCol.g; this.arcCol[cIdx + 6] = tipCol.b; this.arcCol[cIdx + 7] = aOuter;
    }
    this.swingArc.geometry.attributes.position.needsUpdate = true;
    this.swingArc.geometry.attributes.color.needsUpdate = true;
    this.swingArc.visible = fade > 0.02;
  }

  update(g, timeMs, fieldMode) {
    const tSec = timeMs * 0.001;
    const reset=this.crowdOwner!==g||timeMs<(this.crowdLastTime??0);const crowdDt=reset?0:clamp((timeMs-(this.crowdLastTime??timeMs))/1000,0,.1);this.crowdOwner=g;this.crowdLastTime=timeMs;
    const approach=(current,target,tau)=>reset?target:current+(target-current)*(1-Math.exp(-crowdDt/tau));
    const moment=crowdMoment(g);this.r.crowdMoment=moment;
    this.crowdUniforms.uCrowdEventAge.value=moment.age;this.crowdUniforms.uCrowdEventSide.value=moment.side;this.crowdUniforms.uCrowdEventStrength.value=moment.strength;this.crowdUniforms.uCrowdBallZ.value=moment.z;
    const reduced=!!(globalThis.nightSettings?.reduceMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this.crowdUniforms.uCrowdTime.value = reduced?0:tSec;
    this.crowdUniforms.uCrowdMotion.value=reduced?0:1;
    const foul=g?.field?.foul&&g.field.elapsed<3?1:0;
    this.crowdUniforms.uCrowdBallX.value=approach(this.crowdUniforms.uCrowdBallX.value,clamp(g?.field?.ball?.x||0,-110,110),.11);
    this.crowdUniforms.uCrowdReaction.value=approach(this.crowdUniforms.uCrowdReaction.value,foul,.13);
    const isHR = g?.hit?.kind === 'hr' || g?.field?.outcome === 'hr';
    const isHit = fieldMode && g?.field && !g.field.foul;
    const a=window.NightGame?.stadiumAtmosphere(g)||{attendance:1,excitement:0,tempo:1};
    this.crowdUniforms.uCrowdAttendance.value=a.attendance;this.crowdUniforms.uCrowdTempo.value=a.tempo;
    const styleCode={npb:0,cpbl:1,kbo:2,international:3,school:4};
    this.crowdUniforms.uCrowdHomeStyle.value=styleCode[a.homeLeague]??0;this.crowdUniforms.uCrowdAwayStyle.value=styleCode[a.awayLeague]??0;
    for(const [key,v] of [['uCrowdHome',a.homeExcite],['uCrowdAway',a.awayExcite]]){const u=this.crowdUniforms[key];const target=v??.15;u.value=approach(u.value,target,target>u.value?.10:.17);}
    const targetExcite=a.reaction==='review'?.035:a.reaction==='close'?.20:a.reaction==='great'?1:isHR?1:g?.pitch?.strikeCelebration&&(g.phase==='result'||g.phase==='cinematic')?(g.pitch.strikeCelebration.level>=2?.90:.60):Math.max(a.excitement*.72,(g?.phase==='result'&&['single','double','triple'].includes(g?.hit?.kind))?.82:isHit?.48:0);
    this.crowdUniforms.uCrowdExcite.value=approach(this.crowdUniforms.uCrowdExcite.value,targetExcite,.20);

    if (this.r.sky?.material?.uniforms?.uTime) {
      this.r.sky.material.uniforms.uTime.value = tSec;
    }
    this.derbyShow.update(g);
    if (this.software) return;

    const parkId = g?.park?.id || null;
    if (this.lastParkId !== parkId) {
      this.lastParkId = parkId;
      this.sparks.length = 0;
      this.dust.length = 0;
      this.shockState = null;
      this.hrCelebratedField = null;
    }

    const dt = this.lastTimeSec == null ? 0.016 : clamp(tSec - this.lastTimeSec, 0, 0.05);
    this.lastTimeSec = tSec;
    // Short localised water spray for an already-confirmed walk-off; the
    // cosmetic clock and pool never consume match RNG or obscure live play.
    const walk=g?.phase==='cinematic'&&['walkoff','walkoff-party'].includes(g.broadcastCut?.kind)||g?.phase==='board-extension'&&g.walkoffWin&&g.boardExtension?.stage==='final';
    const waterKey=walk?[g.inning,g.homeScore,g.awayScore,g.broadcastCut?.id||'final'].join('/'):null;
    if(waterKey&&waterKey!==this.waterKey&&!reduced){
      this.waterKey=waterKey;const count=globalThis.NightBroadcastVisuals?.detail(this.r).particles||0;
      for(let i=0;i<count;i++){const a=i*2.39996323,force=1.4+(i%7)*.36;this.spawnSpark(Math.cos(a)*1.2,2.2,3+Math.sin(a)*1.2,Math.cos(a)*force,2.9+(i%4)*.48,Math.sin(a)*force,0xbde9ff,.10,.75,9.8);}
    }
    const pitch=g?.pitch,pitchKey=pitch?[g.inning,g.half,g.battingIndex?.[g.side],g.pitchingStats?.[g.pitcher?.id]?.pitches,g._mirrorPitchSeq??'',pitch.id,pitch.targetX,pitch.targetY].join('/'):null;
    if(this.bouncePitchKey!==pitchKey){this.bouncePitchKey=pitchKey;this.bounceDust=false;}
    if(!reduced&&!g?.replayView&&!this.bounceDust&&pitch?.bounceAt&&pitch.bounceSound&&['pitch','miss','result'].includes(g.phase)){
     this.bounceDust=true;const q=g.pitchAt(pitch.bounceAt),z=17.2*(1-pitch.bounceAt)+.6;
     for(let i=0;i<6;i++){const a=i*2.39996;this.spawnDust(q.x*.68,.08,z,Math.cos(a)*.62,.55+(i%3)*.12,Math.sin(a)*.62,0xd9ae82,.25,g.weather==='rain'?.24:.44);}
    }
    // Update 3D Ball Ribbon Trail
    if (fieldMode && g?.field) {
      const f = g.field;
      // Trigger contact flash once per new live batted ball
      if (this.lastField !== f) {
        this.lastField = f;
        this.lastImpactTime = -1;
        if (f.elapsed < 0.12 && !f.foul && !g.replayView && (g.derby||g.variety)) {
          this.burstContact(0, 1.05, 0.55, !!f.perfect, !!g.power || (g.hit?.exitKmh >= 150));
        }
      }
      // A real baseball remains the only flight indicator. Do not build a
      // second ribbon, even for a perfect contact or a home run.
      this.ribbon.visible = false;

      // Bounce / wall impact particles
      if (f.impact && f.impact.time !== this.lastImpactTime && f.elapsed - f.impact.time < 0.25) {
        this.lastImpactTime = f.impact.time;
        const wall = f.impact.type === 'wall';
        for (let i = 0; i < (wall ? 12 : 9); i++) {
          const a = (i / 9) * Math.PI * 2;
          const spd = 1.6 + (i % 3) * 1.1;
          if (wall) {
            this.spawnSpark(f.impact.x, Math.max(0.8, f.ball.z), f.impact.y, Math.cos(a) * spd, 1.5 + (i % 3), -Math.abs(Math.sin(a)) * spd, 0xffe394, 0.24, 0.34, 7.5);
          } else {
            const surface=globalThis.NightGame?.fieldSurface?.(g.park,f.impact.x,f.impact.y),onDirt=surface?surface==='dirt':Math.hypot(f.impact.x,f.impact.y-18.4)<28&&f.impact.y<43;
            const wet=g.weather==='rain',grain=onDirt?1:surface==='artificial'?.32:.56;this.spawnDust(f.impact.x,.12,f.impact.y,Math.cos(a)*spd*.7*grain,(.85+(i%3)*.45)*grain,Math.sin(a)*spd*.7*grain,onDirt?wet?0x98785c:0xd8aa7e:surface==='artificial'?0x839b84:0x8fc088,(.27+grain*.16)*(wet?.7:1),onDirt?.44:.30);
          }
        }
      }

      // Runner slide dust plumes & Fielder dive dust
      if (tSec - this.lastSlideEmit > 0.045) {
        this.lastSlideEmit = tSec;
        const elapsed = f.elapsed + (g.phase === 'result' ? g.phaseTime / 1000 : 0);
        for (const r of f.runners) {
          const sAge = elapsed - (r.slide?.time ?? -9);
          const turnAge=elapsed-(r.runTurn?.time??-9),turn=turnAge>=0&&turnAge<.18;
          if ((sAge>=0&&sAge<.42||turn) && (!r.out||sAge<.22)) {
            this.spawnBodyDust(g,r,true,turn);
          }
        }
        for (const fd of f.fielders) {
          const aAge = elapsed - (fd.action?.time ?? -9);
          if (['dive','stop','wall'].includes(fd.action?.type) && aAge >= 0 && aAge < 0.32) {
            this.spawnBodyDust(g,fd,false);
          }
        }
      }

      // Home Run Stadium Fireworks!
      if (isHR && (!g.regularPlay||(!reduced&&!g.fastForward&&!g.paused&&g.presentationMode!=='fast'&&!globalThis.NightBroadcastVisuals?.detail(this.r)?.low)) && !g.derby && !g.replayView && g.phase==='result' && !g.park?.roofHeight && (f.homerCelebration?.level||1)>=3) {
        const palettes = globalThis.NightStadium?.mie(g.park)||g.teams?.[g.side]?.uniformBaseId==='npb-l'&&g.teams?.[g.side]?.custom?[[0xff86bd,0xffffff,0xffc9df],[0xf3acd4,0xffffff,0xffe3ef],[0xff68a4,0xffffff,0xffb9d6]]:[
          [0xffdf59, 0xff7b39, 0xffffff],
          [0x6ce8ff, 0x4f9dff, 0xfff5c0],
          [0xff66a3, 0xffe46b, 0x9effb8]
        ];
        const indoors=!!g.park?.roofHeight, centerZ=(g.park?.center||122)-(indoors?20:0);
        if (this.hrCelebratedField !== f) {
          this.hrCelebratedField = f;
          this.lastFirework = tSec;
          this.burstFirework(-11, 17.5, centerZ + 7, palettes[0]);
          this.burstFirework(11, 19.5, centerZ + 9, palettes[1]);
        }
      }
    } else {
      this.lastField = null;
      this.ribbon.visible = false;
    }

    if(g?.derby||g?.variety)this.updateSwingArc(g,this.r.batter,fieldMode);else this.swingArc.visible=false;

    // Update shockwave ring
    if (this.shockState) {
      this.shockState.age += dt;
      const u = this.shockState.age / this.shockState.maxLife;
      if (u >= 1) {
        this.shockRing.visible = false;
        this.shockState = null;
      } else {
        this.shockRing.visible = true;
        this.shockRing.position.set(this.shockState.x, this.shockState.y, this.shockState.z);
        this.shockRing.lookAt(this.r.camera.position);
        const sc = 0.18 + this.shockState.maxScale * (1 - Math.pow(1 - u, 2.4));
        this.shockRing.scale.setScalar(sc);
        this.shockRing.material.color.setHex(this.shockState.color);
        this.shockRing.material.opacity = (1 - u) * 0.85;
      }
    } else {
      this.shockRing.visible = false;
    }

    // Step & upload instanced sparks (billboarded in scene-local space where scene.scale.z = -1)
    const camPos = this.r.camera.position;
    this._camLocal.set(camPos.x, camPos.y, -camPos.z);
    let sCount = 0;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      if(p.trim&&(reduced||!g?.regularPlay||g.replayView||g.fastForward||g.paused||g.presentationMode==='fast'||g.phase!==(p.trim===2?'field':'result'))){this.sparks.splice(i,1);continue;}
      p.age += dt;
      if (p.age >= p.maxLife) { this.sparks.splice(i, 1); continue; }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const life = 1 - p.age / p.maxLife;
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.lookAt(this._camLocal);
      this._dummy.scale.setScalar(p.size * (0.35 + 0.65 * life));
      if(p.trim===1){
       this._dummy.rotateZ(p.x*4+p.age*8);
       this._dummy.scale.x*=.27+.28*Math.abs(Math.sin(p.z*3+p.age*17));
       this._dummy.scale.y*=1.88;
      }
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(sCount, this._dummy.matrix);
      this._color.setHex(p.colorHex).multiplyScalar(life);
      this.sparkMesh.setColorAt(sCount, this._color);
      sCount++;
    }
    this.sparkMesh.count = sCount;
    if (sCount > 0) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }

    // Step & upload instanced dust plumes
    let dCount = 0;
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const p = this.dust[i];
      p.age += dt;
      if (p.age >= p.maxLife) { this.dust.splice(i, 1); continue; }
      const drag=Math.pow(.94,dt*60);p.vx*=drag;p.vz*=drag;p.vy=p.vy*Math.pow(.96,dt*60)-4.2*dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if(p.y<=(presentationGround(p.x,p.z,g?.park)||0)+.01&&p.vy<0){this.dust.splice(i,1);continue;}
      const u = p.age / p.maxLife;
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.lookAt(this._camLocal);
      this._dummy.scale.setScalar(p.size * (0.55 + 1.35 * u) * (1 - u * 0.45));
      this._dummy.updateMatrix();
      this.dustMesh.setMatrixAt(dCount, this._dummy.matrix);
      this._color.setHex(p.colorHex).multiplyScalar(0.65 + 0.35 * (1 - u));
      this.dustMesh.setColorAt(dCount, this._color);
      dCount++;
    }
    this.dustMesh.count = dCount;
    if (dCount > 0) {
      this.dustMesh.instanceMatrix.needsUpdate = true;
      if (this.dustMesh.instanceColor) this.dustMesh.instanceColor.needsUpdate = true;
    }
  }
}

