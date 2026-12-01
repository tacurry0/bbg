"""Build a 36-view transparent WebP atlas from the existing in-game mesh export.
Run render-menu-momonga-v297.mjs <scene-dir> neutral --turntable first.
No WebGL context or model download is required at runtime.
"""
import json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

FRAME_W,FRAME_H,COUNT,COLS=192,232,36,6
SS=2
W,H=FRAME_W*SS,FRAME_H*SS
d=Path(sys.argv[1])
s=json.loads((d/'scene.json').read_text())
center=np.array(s['center'])
meshes=[]
textures={}
for o in s['meshes']:
    mat=np.array(o['matrix']).reshape((4,4),order='F')
    xyz=np.array(o['position']).reshape(-1,3)@mat[:3,:3].T+mat[:3,3]-center
    normals=np.array(o['normal']).reshape(-1,3)@np.linalg.inv(mat[:3,:3])
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-8)
    uv=np.array(o['uv']).reshape(-1,2) if o['uv'] else None
    tex=None
    if o['texture']:
        key=o['texture']
        if key not in textures:textures[key]=np.array(Image.open(d/key).convert('RGB'))
        tex=textures[key]
    color=np.clip(np.array(o['color']),0,1)**(1/2.2)*255
    indices=np.array(o['index'] if o['index'] is not None else range(len(xyz))).reshape(-1,3)
    meshes.append((xyz,normals,uv,tex,color,indices))
vertices=np.concatenate([m[0] for m in meshes])
extent=max(np.linalg.norm(vertices[:,[0,2]],axis=1))
scale=min((W-10*SS)/(2*extent),(H-10*SS)/(vertices[:,1].max()-vertices[:,1].min()))
offset_y=H/2+scale*(vertices[:,1].max()+vertices[:,1].min())/2

def render(i):
    angle=-2*math.pi*i/COUNT
    forward=np.array([math.sin(angle),.012,math.cos(angle)])
    forward/=np.linalg.norm(forward)
    right=np.cross([0,1,0],forward);right/=np.linalg.norm(right)
    up=np.cross(forward,right)
    basis=np.array([right,up,forward])
    light=-.4*right+.7*up+.8*forward;light/=np.linalg.norm(light)
    depth=np.full((H,W),-np.inf,dtype=np.float32)
    pixels=np.zeros((H,W,4),np.uint8)
    for xyz,normals,uv,tex,color,inds in meshes:
        pos=xyz@basis.T
        pos[:,:2]*=scale
        pos[:,0]+=W/2;pos[:,1]=offset_y-pos[:,1]
        shade=.78+.22*np.clip(normals@light,0,1)
        for ids in inds:
            a,b,c=pos[ids]
            xmin=max(0,int(np.floor(min(a[0],b[0],c[0]))));xmax=min(W,int(np.ceil(max(a[0],b[0],c[0]))))
            ymin=max(0,int(np.floor(min(a[1],b[1],c[1]))));ymax=min(H,int(np.ceil(max(a[1],b[1],c[1]))))
            if xmin>=xmax or ymin>=ymax:continue
            dy1,dx1=b[1]-a[1],b[0]-a[0];dy2,dx2=c[1]-a[1],c[0]-a[0];det=dx1*dy2-dy1*dx2
            if abs(det)<1e-9:continue
            yy,xx=np.ogrid[ymin:ymax,xmin:xmax]
            x=xx+.5-a[0];y=yy+.5-a[1]
            v=(x*dy2-y*dx2)/det;w=(dx1*y-dy1*x)/det;u=1-v-w
            z=u*a[2]+v*b[2]+w*c[2]
            region=depth[ymin:ymax,xmin:xmax]
            mask=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)&(z>region)
            if not mask.any():continue
            weight=np.stack([u[mask],v[mask],w[mask]],axis=-1)
            intensity=weight@shade[ids]
            rgb=np.broadcast_to(color,(len(intensity),3))
            if tex is not None and uv is not None:
                t=np.clip(weight@uv[ids],0,1)
                tx=np.rint(t[:,0]*(tex.shape[1]-1)).astype(int)
                ty=np.rint((1-t[:,1])*(tex.shape[0]-1)).astype(int)
                rgb=tex[ty,tx]
            region[mask]=z[mask]
            area=pixels[ymin:ymax,xmin:xmax]
            area[mask,:3]=np.clip(rgb*intensity[:,None],0,255).astype(np.uint8)
            area[mask,3]=255
    # A thin exterior-only contour follows the visible model silhouette.
    # It cannot introduce a material seam across the face/back boundary.
    image=Image.fromarray(np.ascontiguousarray(pixels[:,::-1]))
    alpha=image.getchannel('A')
    contour=Image.new('RGBA',image.size,(28,29,32,255))
    contour.putalpha(alpha.filter(ImageFilter.MaxFilter(2*SS+1)))
    contour.alpha_composite(image)
    return contour.resize((FRAME_W,FRAME_H),Image.Resampling.LANCZOS)

if __name__=='__main__':
    atlas=Image.new('RGBA',(FRAME_W*COLS,FRAME_H*(COUNT//COLS)))
    with ProcessPoolExecutor(max_workers=min(6,os.cpu_count() or 1)) as pool:
        for i,pixels in enumerate(pool.map(render,range(COUNT))):
            atlas.paste(pixels,((i%COLS)*FRAME_W,(i//COLS)*FRAME_H))
    atlas.save(sys.argv[2],format='WEBP',quality=90,method=6)
    print(atlas.size,sys.argv[2])
