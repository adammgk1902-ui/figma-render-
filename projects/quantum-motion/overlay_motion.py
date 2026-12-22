# Animated overlay: Figma caption word-highlight + physical -455F reveal + bloom/vignette/grain.
# usage: overlay_motion.py frames_dir out_dir
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import os, sys, glob, math
src_dir, dst_dir = sys.argv[1], sys.argv[2]
os.makedirs(dst_dir, exist_ok=True)
FB="/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FR="/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
WORDS=[("This",0),("machine",15),("is",36),("colder",46),("than",72),("outer",87),("space.",108)]
LINES=[[0,1,2],[3,4,5,6]]
def ease(t): return 1-(1-max(0,min(1,t)))**3
files=sorted(glob.glob(os.path.join(src_dir,"*.png")))
for fi,path in enumerate(files):
    frame=int(os.path.basename(path)[:4]); t=(frame-1)/30.0
    im=Image.open(path).convert("RGB"); W,H=im.size; s=W/1080.0
    blur=im.filter(ImageFilter.GaussianBlur(18*s))
    im=ImageChops.screen(im, blur.point(lambda v:int(v*0.32)))
    vig=Image.new("L",(W,H),0); vd=ImageDraw.Draw(vig)
    vd.ellipse([-W*0.35,-H*0.18,W*1.35,H*1.18],fill=255)
    vig=vig.filter(ImageFilter.GaussianBlur(160*s))
    im=Image.composite(im, Image.new("RGB",(W,H),(2,3,7)), vig.point(lambda v:int(115+v*0.55)))
    im=im.convert("RGBA")
    scrim=Image.new("RGBA",(W,H),(0,0,0,0)); sd=ImageDraw.Draw(scrim)
    for i in range(int(360*s)): sd.line([(0,i),(W,i)],fill=(3,5,10,int(155*(1-i/(360*s)))))
    im=Image.alpha_composite(im,scrim); d=ImageDraw.Draw(im,"RGBA")
    def font(p,size): return ImageFont.truetype(p,int(size*s))
    # active word
    active=max([i for i,(w,st) in enumerate(WORDS) if frame>=st], default=-1)
    cap_a=int(255*ease((frame-4)/12)) if frame<168 else int(255*(1-ease((frame-168)/12)))
    if cap_a>0:
        y=100*s
        for line in LINES:
            parts=[]
            for i in line:
                w=WORDS[i][0]; f=font(FB,57) if i==active else font(FR,54)
                parts.append((i,w,f,d.textlength(w,font=f)))
            total=sum(p[3] for p in parts)+d.textlength(" ",font=font(FR,54))*(len(parts)-1)
            x=(W-total)/2
            for i,w,f,ww in parts:
                if i==active:
                    pad=10*s
                    d.rectangle([x-pad,y-5*s,x+ww+pad,y+68*s],outline=(59,130,246,cap_a),width=max(2,int(3*s)))
                    for hx,hy in [(x-pad,y-5*s),(x+ww+pad,y+68*s),(x-pad,y+68*s),(x+ww+pad,y-5*s)]:
                        r=8*s; d.ellipse([hx-r,hy-r,hx+r,hy+r],fill=(255,255,255,cap_a),outline=(59,130,246,cap_a),width=max(2,int(3*s)))
                col=(255,255,255,cap_a) if i<=active else (200,208,224,int(cap_a*0.55))
                d.text((x,y),w,font=f,fill=col)
                x+=ww+d.textlength(" ",font=font(FR,54))
            y+=80*s
    # micro label fade in mid-dive
    ma=int(230*ease((frame-60)/20)) if frame<160 else int(230*(1-ease((frame-160)/12)))
    if ma>0:
        f=font(FB,25); label="DILUTION FRIDGE"; lx,ly=W*0.62,H*0.60
        d.line([W*0.56,H*0.585,lx-14*s,ly+14*s],fill=(200,215,240,int(ma*0.8)),width=max(1,int(2*s)))
        d.ellipse([W*0.56-5*s,H*0.585-5*s,W*0.56+5*s,H*0.585+5*s],fill=(255,255,255,ma))
        d.text((lx,ly),label,font=f,fill=(215,226,245,ma))
    # -455F physical reveal: count down + scale settle, from frame 135
    if frame>=116:
        p=ease((frame-116)/26); val=int(round(-455*p))
        scale=0.82+0.18*p; alpha=int(255*min(1,(frame-116)/10))
        f_big=font(FB,150*scale); f_deg=font(FB,74*scale)
        t1=str(val); t2="°F"
        w=d.textlength(t1,font=f_big)+d.textlength(t2,font=f_deg); x=(W-w)/2; yb=H*0.83
        glow=Image.new("RGBA",(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
        gd.text((x,yb),t1,font=f_big,fill=(140,190,255,int(alpha*0.65)))
        gd.text((x+d.textlength(t1,font=f_big),yb+18*s),t2,font=f_deg,fill=(140,190,255,int(alpha*0.65)))
        im=Image.alpha_composite(im,glow.filter(ImageFilter.GaussianBlur(22*s))); d=ImageDraw.Draw(im,"RGBA")
        d.text((x+3*s,yb+4*s),t1,font=f_big,fill=(0,0,0,int(alpha*0.6)))
        d.text((x,yb),t1,font=f_big,fill=(255,255,255,alpha))
        d.text((x+d.textlength(t1,font=f_big),yb+18*s),t2,font=f_deg,fill=(255,255,255,alpha))
        if frame>=146:
            sa=int(230*ease((frame-146)/14)); f_sub=font(FR,30)
            sub="colder than deep space  ·  15 millikelvin"
            d.text(((W-d.textlength(sub,font=f_sub))/2,yb+180*s),sub,font=f_sub,fill=(190,205,230,sa))
    grain=Image.effect_noise((W,H),14).convert("L")
    im=ImageChops.add(im.convert("RGB"), Image.merge("RGB",(grain,grain,grain)).point(lambda v:int(v*0.06)))
    im.save(os.path.join(dst_dir,os.path.basename(path)))
print("overlay",len(files),"frames ->",dst_dir)
