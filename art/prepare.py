"""Process the Gemini sheets from prompts.json. Run from the repository root."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage
src = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/art')
out = Path('public/art')
out.mkdir(exist_ok=True,parents=True)
def load(file):
    return Image.open(src / (file+'.png')).convert('RGB')
def save(image,name):
    image.save(out/(name+'.png'),optimize=True)
def grid(file,n,m,side,margin):
    im=load(file)
    x,y=im.width/n,im.height/m
    for j in range(m):
        for i in range(n):
            img=im.crop((i*x+margin,j*y+margin,(i+1)*x-margin,(j+1)*y-margin))
            img=img.resize((side,side),Image.Resampling.LANCZOS)
            save(ImageEnhance.Sharpness(img).enhance(1.6),file+str(i+j*n))
grid('heroes',3,1,260,22)
grid('skills',4,4,128,5)
grid('items',2,2,128,16)
def sprite(source,left,right,name,height,both=False):
    im=load(source)
    im=im.crop((int(left*im.width),0,int(right*im.width),im.height))
    r,g,b=np.asarray(im).astype(float).transpose(2,0,1)
    alpha=~((r>g*1.3+34)&(b>g*1.23+34)&(r+b>155))
    labels,n=ndimage.label(alpha)
    alpha=np.isin(labels,np.where(np.bincount(labels.ravel())>80)[0][1:])
    im.putalpha(Image.fromarray(alpha.astype('uint8')*255))
    im=im.crop(im.getbbox())
    im=im.resize((round(im.width*height/im.height),height),Image.Resampling.LANCZOS)
    im.putalpha(im.getchannel(3).point(lambda x: 0 if x<110 else 255))
    im=ImageEnhance.Sharpness(im).enhance(1.8)
    save(im,name)
    if both:
        hsv=np.array(im.convert('RGB').convert('HSV'))
        hue,s,v=hsv.transpose(2,0,1)
        cold=(hue>=107)&(hue<180)
        hue[cold]=((hue[cold].astype(float)*.75+147)%256).astype('uint8')
        s[cold]=np.minimum(255,s[cold]*1.02)
        v[cold]=np.minimum(255,v[cold]*1.13)
        red=Image.fromarray(hsv,'HSV').convert('RGB')
        red.putalpha(im.getchannel(3))
        save(red,name+'-red')
for i in range(3):
    sprite('sprites',i/3,(i+1)/3,'sprite'+str(i),64)
sprite('units',0,.4,'tower',88,True)
sprite('units',.4,.7,'soldier',36,True)
sprite('units',.7,1,'caster',30,True)
sprite('core',0,1,'core',100,True)

# Repeat lamp-to-lamp spans past either end of the central view.
base=load('river')
W,H=base.size
def tint(scene):
    scene=ImageEnhance.Color(scene).enhance(1.14)
    p=np.array(scene).astype(float)
    return Image.fromarray(np.clip(p*[.85,.87,.99]+[1,0,3],0,255).astype('uint8'))

# The skyline, banks and decorative bridge rails stay in the far plane.
# Only the scrolling road needs to tile past the ends of the viewport.
base=tint(base)
base.save(out/'river.webp',quality=96,method=6)
scene=Image.new('RGBA',(W+1480,H+800))
y,x=np.mgrid[:H,:W].astype('float32')
def ramp(x,d):
    return np.clip(x/d,0,1)
edge=np.minimum.reduce([x,y,W-1-x,H-1-y])
for k in [2,-2,1,-1,0]:
    mask=Image.fromarray((ramp(edge,48)*255).astype('uint8'))
    scene.paste(base,(740+408*k,400-221*k),mask)
y,x=np.mgrid[:scene.height,:scene.width].astype('float32')
d=y-400+(x-740)*221/408
alpha=ramp(d-602,17)*ramp(914-d,17)
scene.putalpha(Image.fromarray((alpha*255).astype('uint8')))
scene.save(out/'lane.webp',quality=93,method=6)
