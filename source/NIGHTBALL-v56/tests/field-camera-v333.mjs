import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {StadiumObstacles,fieldward,guardFieldCamera} from '../dist/field-camera.js';
import '../dist/field-visuals.js';
const group=new T.Group(),wall=new T.Mesh(new T.BoxGeometry(20,15,2),new T.MeshBasicMaterial());wall.position.set(0,7.5,7);group.add(wall);
const ground=new T.Mesh(new T.BoxGeometry(100,.1,100));ground.position.y=-.05;group.add(ground);
const obstacle=new StadiumObstacles([group]);assert.equal(obstacle.entries.length,1);
assert(obstacle.blocked(new T.Vector3(0,7,15),new T.Vector3(0,1,0)));
assert(!obstacle.blocked(new T.Vector3(0,7,-15),new T.Vector3(0,1,0)));
const park={id:'test',center:120,foulWidth:18},roof=()=>30;
const p=fieldward(new T.Vector3(90,45,45),park,roof);assert(p.z<=11&&p.y===30&&Math.abs(p.x)<=13);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,.55,.8,750);
scene.add(group);camera.position.set(0,8,15);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
const r={scene,parkDecor:group,parkKey:'test',parkSig:'1',camera,cameraFocus:new T.Vector3(0,1,0),canvas:{dataset:{}}};
const game={phase:'field',park,field:{ball:{x:0,y:0,z:1},fielders:[],runners:[]}};
const result=guardFieldCamera(r,game,roof);assert(result.clear&&result.corrected,JSON.stringify(result));assert(!obstacle.blocked(camera.position,new T.Vector3(0,1.08,0)));
// Dense indexed geometry must agree with the normal two-sided raycast,
// including a mirrored and non-uniformly scaled stadium model.
const dense=new T.Mesh(new T.SphereGeometry(3,48,24),new T.MeshBasicMaterial({side:T.DoubleSide}));dense.position.set(2,4,-3);dense.scale.set(-1.3,.85,1.2);dense.updateMatrixWorld(true);
const denseIndex=new StadiumObstacles([dense]);assert(denseIndex.entries[0].tree);
const ray=new T.Raycaster();for(let i=0;i<100;i++){const angle=i*.193,a=new T.Vector3(Math.cos(angle)*12,4+(i%7)-3,Math.sin(angle)*12),b=new T.Vector3(2+(i%5)*2,4,-3),delta=b.clone().sub(a),length=delta.length();ray.set(a,delta.normalize());ray.near=.025;ray.far=length-.18;assert.equal(denseIndex.blocked(a,b),ray.intersectObject(dense).length>0,'BVH equivalence '+i);}
const v=NightFieldVisuals;for(let n=1;n<150;n++)assert(v.visibleBallRadius(n/10)>v.visibleBallRadius((n-1)/10));
assert(v.meshBallScale(.1)<=v.BALL_MESH_SCALE*6);
console.log('PASS v333 actual geometry occlusion, near-plane clearance, safe park envelope and perspective ball');
