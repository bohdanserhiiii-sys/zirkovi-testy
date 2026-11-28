from PIL import Image
G=["................",
   ".......YY.......",
   "......YYYY......",
   "......YYYY......",
   ".....YYYYYY.....",
   "YYYYYYYYYYYYYYYY",
   ".YYYYYYYYYYYYYY.",
   "..YYYKYYYYKYYY..",
   "...YYKYYYYKYY...",
   "...YYYYYYYYYY...",
   "...YYYKKKKYYY...",
   "..YYYYYYYYYYYY..",
   "..YYYYY..YYYYY..",
   ".YYYYY....YYYYY.",
   ".YYY........YYY.",
   "................"]
C={'Y':(255,190,40),'K':(60,40,20)}
def make(sz):
    base=Image.new('RGBA',(20,20),(47,123,234,255))
    # blocky sky tiles
    for x in range(20):
        for y in range(16,20): base.putpixel((x,y),(31,166,112,255) if y==16 else (120,80,40,255))
    for y,row in enumerate(G):
        for x,c in enumerate(row):
            if c in C: base.putpixel((x+2,y+1),C[c]+(255,))
    return base.resize((sz,sz),Image.NEAREST)
import os
for d,s in dict(mdpi=48,hdpi=72,xhdpi=96,xxhdpi=144,xxxhdpi=192).items():
    os.makedirs(f'src/res/mipmap-{d}',exist_ok=True); make(s).save(f'src/res/mipmap-{d}/ic_launcher.png')
make(512).save('icon512.png')
