"""Original title pixel backgrounds. Run at project root with Pillow, numpy and Noto CJK."""
from PIL import Image as I,ImageDraw as D,ImageFont,ImageFilter
import numpy as np, random, math
r=random.randint
choose=random.choice
random.seed(205)
np.random.seed(19)
W,H=640,360
Y,X=np.mgrid[:H,:W]
def noise(w,h):
    return np.array(I.fromarray(np.random.rand(h,w).astype('float32')).resize((W,H),3))-.5
def rgb(a):
    return I.fromarray(np.clip(a,0,255).astype('uint8'))
def setup(i):
    global im,d
    im=i;d=D.Draw(i)
def col(c):return '#'+c if isinstance(c,str) else c
def rect(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),fill=col(c))
def poly(c,*xy):d.polygon(xy,fill=col(c))
def line(c,*xy,w=1):d.line(xy,fill=col(c),width=w)
def glow(x,y,sx,sy,c):
    u=np.exp(-(((X-x)/sx)**2+((Y-y)/sy)**2))
    setup(rgb(np.array(im)+u[:,:,None]*c))
def text(x,y,msg,size,c):
    f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',size)
    d.text((x,y),msg,font=f,anchor='lt',fill=col(c),stroke_width=int(size>20),stroke_fill=col(c))
def tree(x,y,h,c):
    line(c,x,y,x,y-h)
    for n in range(1,h):
        a=int(n*.25)
        for sign in (-1,1):
            line(c,x,y-h+n,x+sign*r(a//3,a+1),y-h+n+r(0,4))
def wires(x,y,b,end,l,c,num):
    for k in range(num):
        pts=[]
        for j in range(81):
            t=j/80
            pts.extend((x+t*(b-x),y*(1-t)+end*t+4*t*(1-t)*(l+k*1.7)+k*2))
        line(c,*pts)
def pole(x,y,b,w,c):
    line(c,x,y,x-3,b,w=w)
    for v,sz in [(4,4),(10,4),(27,2),(32,3),(44,2)]:
        rect(x-w*sz,y+v,w*sz*2,2,c)
        for a in [-1,1]:
            rect(x+a*(w*sz-2),y+v-3,2,4,c)
    for a in [1,-1]:
        rect(x+a*w*2-w,y+13,w*2,13,c)
        line(c,x+a*w*2,y+14,x,y+9)
        line(c,x+a*w*2,y+26,x,y+39)
    for i in range(10):
        rect(x-w,y+r(20,b-y),w*2,1,c)
def lamp(x,y,h,side=1):
    c='0c1e2a'
    line(c,x,y+h,x,y+6,x+side*7,y,x+side*21,y,w=2)
    rect(x-2,y+h-25,5,25,c)
    x+=side*20
    rect(x-7,y,15,2,'63808b')
    rect(x-6,y+1,13,2,'ebffff')
    glow(x,y,32,27,[36,66,69])
    glow(x,y+6,9,12,[68,87,84])
    glow(x,y+47,20,49,[13,28,31])
mist=sum(noise(3*2**i,6*2**i)*(.58**i) for i in range(7))
brightness=np.clip((Y/222)**1.7 + mist*.46,0,1.24)
setup(rgb([6,16,27]+brightness[:,:,None]*[73,123,139]))
for level,c in enumerate(['385b6b','253f50','162d3c']):
    for x in range(0,W,2):
        h=int(60-15*level+38*math.cos(x/71)+15*math.sin(x/16+level))
        tree(x,232,max(5,h+r(-13,20)),c)
    glow(181,222,313,69,[21,38,37])
for i in range(40):
    x=r(0,456);h=r(7,33)
    rect(x,230-h,r(10,35),h,'304c5a')
    if i%3:rect(x+5,234-h,3,2,choose(['709594','a99970']))
for x,y,w in [(195,173,2),(225,191,1),(270,201,1),(383,173,2)]:
    pole(x,y,232,w,'253844')
    wires(x,y+5,x+68,y+31,7,'253844',3)
for i in range(10):tree(r(0,80),240,r(78,156),'0a1a26')
glow(235,222,317,72,[43,61,62])
glow(118,193,110,92,[31,54,54])
im.save('assets/dusk.png')
# Perspective facade, from eaves to loading shutters
for x in range(410,640):
    y=159-(x-410)*.39
    rect(x,y,1,234-y,'192f3b' if x%4 else '223947')
    rect(x,y+3,1,3,'36505b')
    rect(x,180-(x-410)*.205,1,12+(x-410)*.05,'621e2c')
    rect(x,180-(x-410)*.205,1,3,'b93439')
    rect(x,187-(x-410)*.19,1,2,'d37361')
poly('0e1b27',410,159,365,184,365,230,410,234)
line('62818b',365,184,410,158,640,68,w=2)
for n in range(8):line('1f303b',370+n*5,185-n*2.8,370+n*5,202)
# red neon sun & store name pre-warped
base=im
setup(I.new('RGB',(242,53)))
rect(0,0,242,53,'111b25')
for i in range(2,53,3):rect(0,i,242,1,'192430')
for i in range(3,240,18):rect(i,2,1,50,'0b1923')
d.ellipse((12,9,49,46),fill='#ff3434')
for i in range(5):
    rect(10,28+i*4,42,i//2+1,'131e27')
text(58,5,'ホームセンター',12,'e4e1c9')
text(54,17,'ア サ ヒ',33,'ff3835')
for i in range(5):rect(186,11+i*7,55,3,'922c36')
sign=im;setup(base)
for x in range(218):
    top=163-int((x+12)*.39)
    bottom=178-int((x+12)*.205)
    im.paste(sign.crop((x,0,x+1,53)).resize((1,bottom-top)),(422+x,top))
# windows
for x in range(409,645,18):
    y=int(202-(x-409)*.125)
    c=choose(['4c6e70','9aa082','779897','354957','132533','526869'])
    rect(x,y,17,236-y,c)
    rect(x,y,17,5,'162933')
    rect(x+2,y+4,11,1,'e0dbae' if c!='132533' else '39535d')
    for i in range(13):
        a=r(1,13)
        rect(x+a,r(y+8,224),r(1,4),r(1,7),choose(['20313a','354042','132531','a19c77','6f3f38']))
    rect(x,226,18,10,'1b2f38')
    line('101e29',x,214,x+17,214)
    rect(x+1,y,1,234-y,'0d1925')
    line('61727a',x,232,x+17,232)
poly('0a1724',355,199,404,182,640,139,640,175,408,204,355,209)
line('334657',356,199,404,182,639,138,w=2)
for i,x in enumerate([405,443,496,562,635]):
    y=195-(x-405)*.155
    rect(x,y,4+i,237-y,'101e2b')
    rect(x,y,1,237-y,'5d6a6a')
    line('ffe5ad',x+7,y-1,x+21+i*3,y-3,w=2)
    glow(x+17,y,25,19,[67,59,32] if i!=2 else [73,110,110])
for i in range(8):
    x=368+4*i
    rect(x,209,r(4,6),20,'202f39')
    rect(x,210,3,11,'415054')
glow(552,126,82,22,[77,5,0])
glow(451,163,22,17,[70,6,1])
for x in range(382,638,27):
    y=235+(x-400)*.032
    if x%3==0:
        poly('a33c32',x-4,y,x,y-15,x+4,y)
        rect(x-2,y-7,5,2,'aaa991')
    else:rect(x,y-10,2,10,'baa166')
    rect(x-6,y,12,2,'0c1d29')
glow(365,223,117,39,[62,86,82])
lamp(169,143,97)
lamp(397,167,67,-1)
# wet asphalt, long ragged reflections in rain puddles
B=np.array(im)
for y in range(231,H):
    for x in range(W):
        if y<233+max(0,x-401)*.053:continue
        k=y-230
        dx=int((x-258)/(1.06+k*.0009)+258)+r(-7,7)
        i=int(np.clip(230-k*.84+r(-10,10),0,230))
        t=max(.1,(1.1-k*.008)*(.7+mist[y,x]*1.3))*r(4,11)*.1
        c=np.array([6,15,27])+B[i,dx]*t
        for z,w in [(190,11),(381,10),(540,17),(600,14)]:
            a=math.exp(-((x-z)/(w+r(1,14)))**2)
            c+=np.array([119,179,188] if z<400 else [231,29,18])*a*(.6+mist[y,x])*r(1,10)*.12
        B[y,x]=np.clip(c,0,255)
setup(rgb(B))
for i in range(2000):
    x,y=r(0,639),r(238,359)
    c=im.getpixel((x,y))
    rect(x,y,r(1,13),1,tuple(int(v*r(5,14)/10) for v in c))
for x in [-900,-410,80,660,980,1350]:
    v=320+(x-320)*.22
    poly('3c545c',v,252,v+4,252,x+15,360,x,360)
for i in range(260):
    x=r(0,639);y=r(250,360)
    rect(x,y,r(1,5),1,choose(['304351','0a1b25','071823']))
im.save('assets/lot.png')
# foreground
setup(I.new('RGBA',(W,H)))
black='050c16'
for i in range(12):tree(r(0,47),249,r(98,233),black)
pole(83,12,269,7,black)
wires(84,22,194,179,24,'091624',3)
wires(61,39,195,183,30,'0c1925',2)
wires(84,50,155,0,-9,'081623',2)
wires(72,42,-28,-2,12,black,6)
line(black,86,125,142,247,w=2)
for i in range(10):rect(76,r(68,210),9,1,'1b2b38')
rect(45,144,5,107,black)
rect(13,115,70,31,black)
rect(15,117,66,26,'254458')
text(20,120,'P  →',21,'9cbbc1')
# parked 90s wagon
poly(black,0,275,117,278,209,285,164,295,0,318)
for x,y,s in [(26,283,17),(128,279,14),(180,270,11)]:
    d.ellipse((x-s,y-s,x+s,y+s),fill=col(black))
    d.ellipse((x-s//2,y-s*.8,x+s//2,y+s*.8),fill='#263842')
    d.ellipse((x-s//3,y-s*.61,x+s//3,y+s*.61),fill='#0a1923')
poly('394f5e',-5,250,11,213,22,210,109,214,123,220,155,243,186,249,194,256,194,272,189,274,186,260,176,260,169,276,145,281,140,269,135,264,124,264,118,271,113,285,0,296)
poly('132839',-4,250,13,214,91,219,106,251)
poly('081621',-4,249,16,217,86,221,100,247)
poly('304451',30,217,85,220,90,230,48,222)
poly('081621',99,220,116,221,153,245,112,249)
line('66818b',1,248,103,247,109,251,158,245,192,253,w=2)
line('132531',23,245,76,234,w=2)
line('809798',13,214,25,211,109,215,122,219,154,243,186,249)
line('506778',113,219,128,249,w=3)
line('0d1b28',152,250,153,274,163,273,164,249)
rect(155,239,11,6,'0c1f2d')
poly('192732',-2,252,106,254,114,285,0,294)
line('0a1520',1,257,106,258,192,252,w=2)
line('090f19',0,284,112,279,w=5)
rect(0,261,107,13,black)
rect(33,265,37,11,'68776f')
text(40,266,'12-86',8,'192f3e')
for x in [-11,78]:
    rect(x,262,27,8,'771a2a')
    rect(x,264,25,4,'da2528')
    rect(x+3,265,18,2,'ff6e4b')
    rect(x,271,26,2,'61282c')
    for i in range(6):rect(x+i*4,262,1,9,'a8151c')
line('53646b',-1,282,110,278)
# street edge weeds, cracked curb
for i in range(260):
    x=r(542,655);y=365-(x-546)*.7+r(-6,6)
    line(black,x,y,x+r(-16,15),y-r(5,33))
poly(black,530,360,640,277,640,360)
pole(623,3,319,6,black)
wires(622,16,475,-13,27,black,4)
wires(627,37,480,0,30,black,1)
im.save('assets/front.png')
# Tileable cloud channel
a=np.clip((mist+.18)*215,0,255)
a[:,0:120]=a[:,0:120]*np.arange(120)/120+a[:,-120:]*(1-np.arange(120)/120)
I.fromarray(a[:,120:].astype('uint8')).save('assets/mist.png')
# Mincho block print, chipped away along the grain
f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',163)
setup(I.new('L',(388,194)))
for j,k in enumerate('白霧'):d.text((j*195-4,13),k,font=f,anchor='lt',fill=255)
m=np.asarray(im)
yy,xx=np.mgrid[:194,:388]
m=m[yy,np.clip(xx+np.random.choice([0,0,0,0,1,-1],m.shape),0,387)]
a=np.clip(m.astype(float)+np.minimum(0,(noise(340,290)[:194,:388]-.19)*140)-np.random.binomial(1,.028,m.shape)*180,0,255)
logo=I.new('RGBA',im.size,(234,244,234))
logo.putalpha(I.fromarray(a.astype('uint8')))
logo.crop(logo.getbbox()).save('assets/logo.png')
for sz in (192,512):
    app=I.new('RGB',(sz,sz),'#0b1c27')
    p=logo.crop((177,0,371,194)).resize((sz*3//4,sz*3//4))
    app.paste(p,(sz//8,sz//8),p)
    D.Draw(app).rectangle((sz*.37,sz*.9,sz*.63,sz*.92),fill='#c43535')
    app.save(f'assets/icon{sz}.png')
