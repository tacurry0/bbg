// Normal-match centre-field lens. Metres, degrees, CSS pixels. No gameplay state.
// ID -> [distance, horizontal offset, eye height, vertical FOV @ 16:9,
//        plate centre x/y @ 16:9, look-at height, portrait plate x, portrait separation].
// The lens is calibrated on BBG's pitch geometry, not a claim of actual camera
// placement. Reference coverage / unobserved points are in the pack's ledger.
import * as T from './vendor/three.module.min.js';
const lenses = {
 'tokyo-dome':        [102, -21.84,  6.66, 4.025, 0.65625, 0.75000, 1.25, 0.610, 0.335],
 'koshien':           [101, -19.02, 10.00, 4.577, 0.59688, 0.61667, 1.25, 0.598, 0.308],
 'es-con':            [ 97, -15.55,  5.23, 4.924, 0.53125, 0.73889, 1.25, 0.579, 0.291],
 'jingu':             [ 99, -18.67,  9.69, 4.748, 0.59062, 0.62778, 1.25, 0.596, 0.307],
 'yokohama':          [ 99, -18.21,  7.52, 4.759, 0.59062, 0.67222, 1.25, 0.596, 0.304],
 'zozo-marine':       [ 99, -31.01,  7.38, 4.617, 0.63438, 0.72222, 1.25, 0.608, 0.335],
 'belluna-dome':      [ 99, -14.74,  6.78, 4.789, 0.54375, 0.72778, 1.25, 0.582, 0.285],
 'miyagi':            [ 99, -18.21,  7.73, 4.759, 0.60313, 0.71667, 1.25, 0.599, 0.304],
 'paypay-dome':       [ 99, -19.99,  8.66, 4.740, 0.57500, 0.68889, 1.25, 0.591, 0.314],
 'nagoya-dome':       [ 99, -18.66,  8.61, 4.752, 0.55625, 0.67778, 1.25, 0.586, 0.307],
 'kyocera-dome':      [ 99, -17.33,  7.06, 4.768, 0.54688, 0.70000, 1.25, 0.583, 0.300],
 'mazda':             [ 99, -22.46,  8.55, 4.716, 0.60625, 0.72778, 1.25, 0.600, 0.328],
 'niigata-eco':       [ 99, -21.32,  7.84, 4.729, 0.58437, 0.71111, 1.25, 0.594, 0.321],
 'shimizu-ihara':     [ 99, -21.99,  6.34, 4.727, 0.60313, 0.68333, 1.25, 0.599, 0.325],
 'toyama':            [ 99, -22.45,  7.45, 4.719, 0.61562, 0.71667, 1.25, 0.603, 0.328],
 'taipei-dome':       [ 99, -17.07, 12.08, 4.750, 0.49688, 0.59444, 1.25, 0.569, 0.298],
 'dome':              [ 99, -17.06, 10.88, 4.756, 0.49688, 0.65556, 1.25, 0.569, 0.298],
 'night':             [ 99, -17.02,  5.15, 4.775, 0.52812, 0.70556, 1.25, 0.578, 0.298],
 'brick':             [ 99, -17.04,  8.29, 4.767, 0.57500, 0.68889, 1.25, 0.591, 0.298],
 'sky':               [ 99, -17.07, 12.08, 4.750, 0.50000, 0.58333, 1.25, 0.570, 0.298],
 'harbor':            [ 99, -14.53,  7.73, 4.787, 0.44375, 0.74500, 1.25, 0.560, 0.284],
 'river':             [ 99, -10.31,  9.20, 4.808, 0.47813, 0.71667, 1.25, 0.563, 0.279],
 'jamsil':            [ 99, -20.45,  9.77, 4.731, 0.60938, 0.71111, 1.25, 0.601, 0.317],
 'gocheok':           [ 99, -22.70,  9.22, 4.711, 0.59062, 0.67222, 1.25, 0.596, 0.329],
 'sajik':             [ 99, -21.37, 12.47, 4.710, 0.57500, 0.67222, 1.25, 0.591, 0.321],
 'incheon-landers':   [ 99, -23.64, 11.27, 4.692, 0.56875, 0.71667, 1.25, 0.589, 0.334],
 'daegu-lions':       [ 99, -20.48, 12.64, 4.718, 0.55625, 0.68333, 1.25, 0.586, 0.317],
 'gwangju-kia':       [ 99,  -9.07, 12.77, 4.796, 0.56875, 0.62222, 1.25, 0.589, 0.279],
 'changwon-nc':       [ 99, -17.25, 10.56, 4.756, 0.54375, 0.63889, 1.25, 0.582, 0.299],
 'suwon-kt':          [ 99, -18.24, 10.76, 4.747, 0.58125, 0.62778, 1.25, 0.593, 0.304],
 'daejeon-hanwha':    [ 99, -19.15, 13.45, 4.725, 0.56875, 0.63889, 1.25, 0.589, 0.309],
};
const profiles=new Map();
for(const [id,row] of Object.entries(lenses)){
 const [distance,lateral,height,fov,homeX,homeY,targetHeight,phoneX,phoneSpread]=row;
 if(row.length!==9||!row.every(Number.isFinite)||distance<60||distance>120||
   lateral>=0||lateral< -36||height<4||height>24||fov<3||fov>12||
   homeX<.43||homeX>.8||homeY<.51||homeY>.85||targetHeight<.8||targetHeight>1.8||
   phoneX<.52||phoneX>.68||phoneSpread<.2||phoneSpread>.38)continue;
 profiles.set(id,Object.freeze({id,distance,lateral,height,fov,homeX,homeY,targetHeight,phoneX,phoneSpread}));
}
export function pitchLens(g){
 if(!g?.regularPlay||g.mode!=='match'||!g.centerFieldView||g.onlineGame||g.onlineMatch||g.remoteSide||g.mirror||
    g.replayView||g.spectate||g.boardLocal||g.competition||g.apbcFixtureId||g.ctFixture||g.worldFixture||
    g.fastForward||g.training||g.practice||g.scrimmageGame||g.campaign||g.survival||g.park?.customSpec)return null;
 return profiles.get(g.park?.id)||null;
}

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const rad=Math.PI/180;
function rectangle(pts){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const {x,y} of pts){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return {left,right,top,bottom};
}

// Use the legacy search first. Do not replace it if none of the profile's
// safety-checked positions fit. Called once per park/viewport, not per frame.
export function fitPitchLens(lens,{w,h,deck,park,plate,points,mound,scratch,box,obstacles,ceiling,key}){
 if(!lens||w<240||h<240||!Number.isFinite(w+h))return null;
 const {distance,lateral,height,fov,homeX,homeY,targetHeight,phoneX,phoneSpread}=lens;
 const target=new T.Vector3(0,targetHeight,-.6),ground=new T.Vector3(0,0,0);
 const legal=box([-1.55*.68,1.55*.68],[1.25-1.55*.62,1.25+1.55*.62],[-.6]);
 const aspect=w/h,portrait=aspect<1;
 // Blend from a separate close-axis phone shot on narrow devices to the
 // broadcast lens, without a centre crop or distortion of world coordinates.
 const wide=clamp((aspect-1)/.7,0,1),mix=(a,b)=>a+(b-a)*wide;
 const pixelsPerMetre=.127*w;
 const phoneAngle=phoneSpread*w/pixelsPerMetre*(distance-18.4)/18.4/distance;
 const compact=!!deck&&!portrait&&h<=450&&w<=650;
 const dx=mix(-distance*phoneAngle,lateral);
 // Keep the sight line above even a generous hat envelope in the narrow
 // player lanes. A true 16:9 stage has lateral clearance instead.
 const phoneHeight=.156*distance+clamp((height-9)*.21,0,2);
 const dy=compact?phoneHeight:mix(phoneHeight,height);
 const anchorX=(compact?phoneX:mix(phoneX,homeX))*w,anchorY=mix(.588+(homeY-.67)*.18,homeY)*h;
 const safe=deck?deck.bottom+Math.min(14,h*.025):0;
 for(const ratio of [1,.92,.82]){
  const p=new T.Vector3(dx*ratio,dy*ratio,-distance*ratio);
  // The optical centre must remain inside the playable shell, below the
  // ceiling and clear along both rays. Safety takes priority over the preset.
  const limit=globalThis.NightPlayers?.wallDistance?.(park,Math.atan2(p.x,-p.z))??park.center;
  if(Math.hypot(p.x,p.z)>limit-4.5)continue;
  const roof=ceiling(p);
  if(Number.isFinite(roof))p.y=Math.min(p.y,roof);
  if(p.y<4||!obstacles.clearCamera(p,plate)||obstacles.blocked(p,new T.Vector3(0,1.6,-18.4)))continue;
  scratch.position.copy(p);scratch.lookAt(target);scratch.updateMatrixWorld(true);
  const local=q=>{
   const v=q.clone().applyMatrix4(scratch.matrixWorldInverse);
   return {x:v.x/-v.z,y:-v.y/-v.z};
  };
  const base=local(ground);
  const relative=q=>{const v=local(q);return {x:v.x-base.x,y:v.y-base.y};};
  const bodies=rectangle(points.map(relative)),aim=rectangle(legal.map(relative)),pitcher=rectangle(mound.map(relative));
  const nominal=mix(pixelsPerMetre*p.distanceTo(target),h*ratio/(2*Math.tan(fov*rad/2)));
  const deckRight=deck?deck.left+deck.width+Math.min(14,w*.025):0;
  // Use physical x/y intervals, not a guessed HUD rectangle. This covers both
  // batter boxes and both pitcher hands, including a complete wind-up.
  for(let step=0;step<=20;step++){
   const focal=nominal*(1-step*.022);
   const f=2*Math.atan(h/(2*focal))/rad;
   if(f>35||focal/p.distanceTo(target)*1.32<Math.min(40,w*.10,h*.09))break;
   const minX=w*.035-bodies.left*focal,maxX=w*.975-bodies.right*focal;
   const minY=h*.100-bodies.top*focal,maxY=h*.968-bodies.bottom*focal;
   if(maxX<minX||maxY<minY)continue;
   let x=clamp(anchorX,minX,maxX),y=clamp(anchorY,minY,maxY);
   if(deck){
    // A 390-high landscape viewport normally gives a 538 × 342 CSS stage.
    // Keep even the outer aiming corners left of the lower 30 cqw card,
    // including the enlarged HUD. Do not reflow when a card's text changes.
    if(compact){
     x=Math.min(x,w*.663-aim.right*focal);
     if(x<minX)continue;
    }
    // Prefer the gap below the picker on tall screens. At short landscape
    // heights move the legal aim rectangle right instead of zooming the game.
    const under=safe-aim.top*focal,east=deckRight-aim.left*focal;
    if(y<under&&x<east){
     if(compact&&under>maxY)continue;
     if((portrait||compact||under-y<(east-x)*h/w)&&under<=maxY)y=under;
     else if(east<=maxX)x=east;
     else if(under<=maxY)y=under;
     else continue;
    }
    if(y+pitcher.top*focal<safe&&x+pitcher.right*focal>deck.left-4){
     if(safe-pitcher.top*focal>maxY)continue;
     y=safe-pitcher.top*focal;
    }
   }
   const offsetX=w/2+base.x*focal-x,offsetY=h/2+base.y*focal-y;
   return {key,p,t:target,fov:f,offsetX,offsetY,clear:true,lens:lens.id};
  }
 }
 return null;
}
