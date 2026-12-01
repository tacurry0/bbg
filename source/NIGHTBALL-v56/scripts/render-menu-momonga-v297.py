"""Rasterize the exported game model into a transparent, phone-friendly WebP.
Run render-menu-momonga-v297.mjs first, then this script with its output directory.
Requires NumPy and Pillow; neither renderer nor dependencies ship to the client.
"""
from pathlib import Path
import json, sys
import numpy as np
from PIL import Image
d=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/momonga-menu-v297')
out=Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parent.parent/'dist/assets/menu/momonga-v297.webp'
s=json.loads((d/'scene.json').read_text())
N=640
radius=s['radius']; center=np.array(s['center']); eye=np.array(s['eye'])
forward=(eye-center); forward/=np.linalg.norm(forward)
right=np.cross([0,1,0],forward);right/=np.linalg.norm(right)
up=np.cross(forward,right)
basis=np.array([right,up,forward])
light=np.array([-.4,.7,.8]);light/=np.linalg.norm(light)
depth=np.full((N,N),-np.inf,dtype=np.float32)
pixels=np.zeros((N,N,4),np.uint8)
textures={}
for obj in s['meshes']:
    mat=np.array(obj['matrix']).reshape((4,4),order='F')
    pos=np.array(obj['position']).reshape(-1,3)
    pos=pos@mat[:3,:3].T+mat[:3,3]
    pos=(pos-center)@basis.T
    pos[:,:2]*=N/(2*radius)
    pos[:,0]+=N/2;pos[:,1]=N/2-pos[:,1]
    normals=np.array(obj['normal']).reshape(-1,3)@np.linalg.inv(mat[:3,:3])
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-8)
    shade=.78+.22*np.clip(normals@light,0,1)
    color=np.clip(np.array(obj['color']),0,1)**(1/2.2)*255
    uv=np.array(obj['uv']).reshape(-1,2) if obj['uv'] else None
    tex=None
    if obj['texture']:
        key=obj['texture']
        if key not in textures:textures[key]=np.array(Image.open(d/key).convert('RGB'))
        tex=textures[key]
    inds=np.array(obj['index'] if obj['index'] is not None else list(range(len(pos)))).reshape(-1,3)
    for ids in inds:
        a,b,c=pos[ids]
        xmin=max(0,int(np.floor(min(a[0],b[0],c[0]))));xmax=min(N,int(np.ceil(max(a[0],b[0],c[0]))))
        ymin=max(0,int(np.floor(min(a[1],b[1],c[1]))));ymax=min(N,int(np.ceil(max(a[1],b[1],c[1]))))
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
image=Image.fromarray(pixels)
# Game world uses negative X for artwork-right; match the game's reflected view.
image=image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
b=image.getbbox();image=image.crop((max(0,b[0]-18),max(0,b[1]-18),min(N,b[2]+18),min(N,b[3]+18)))
image.thumbnail((440,440),Image.Resampling.LANCZOS)
# Optional fixed menu canvas keeps reactions aligned with the existing neutral art.
if '--menu-frame' in sys.argv:
    image.thumbnail((366,440),Image.Resampling.LANCZOS)
    framed=Image.new('RGBA',(366,440))
    framed.paste(image,((366-image.width)//2,440-image.height))
    image=framed
image.save(out,format='WEBP',lossless=True,method=6)
print(out,image.size)
