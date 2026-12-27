import sys, glob, os
from PIL import Image, ImageDraw
pat, out = sys.argv[1], sys.argv[2]; scale = float(sys.argv[3]) if len(sys.argv) > 3 else .5
fs = sorted(glob.glob(pat)); ims = [Image.open(f) for f in fs]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
w = max(i.width for i in ims); h = max(i.height for i in ims); W, H = int(w*scale), int(h*scale)+16
sh = Image.new('RGB', (cols*(W+8), ((len(ims)+cols-1)//cols)*(H+8)), '#888')
d = ImageDraw.Draw(sh)
for n, (f, i) in enumerate(zip(fs, ims)):
    x, y = (n % cols)*(W+8), (n//cols)*(H+8)
    sh.paste(i.resize((int(i.width*scale), int(i.height*scale))), (x, y+16)); d.text((x+2, y+2), os.path.basename(f)[:-4], fill='white')
sh.save(out); print(out, sh.size)
