'use strict';
// Independent measurement of the visible geometry, including its real scales.
exports.surfaceGap=(T,bat,center,radius)=>{
 const tri=new T.Triangle(),q=new T.Vector3(),normal=new T.Vector3();let best=Infinity,signed=Infinity;
 bat.updateWorldMatrix(true,true);
 bat.traverseVisible(mesh=>{if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position,index=mesh.geometry.index,count=index?index.count:p.count;
  for(let i=0;i<count;i+=3){for(const [v,j] of [[tri.a,0],[tri.b,1],[tri.c,2]])v.fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);
   tri.closestPointToPoint(center,q);const distance=q.distanceTo(center);if(distance<best){best=distance;tri.getNormal(normal);if(mesh.matrixWorld.determinant()<0)normal.negate();signed=distance*Math.sign(normal.dot(center.clone().sub(q))||1);}
  }
 });return signed-radius;
};
