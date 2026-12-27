"""Build private daily ads from the released catalogue. Run from the source root.
Requires Node, Python with reportlab, Pillow and PyMuPDF, and ffmpeg/ffprobe.
Usage: python tools/campaigns.py /absolute/path/to/private/queue
No social access, advertising purchases or customer data. Recheck before publishing.
"""
from pathlib import Path
from datetime import datetime, timedelta, timezone
from urllib.request import Request, urlopen
from xml.etree import ElementTree
from reportlab.pdfbase import pdfmetrics as metrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from reportlab.lib.colors import HexColor
from reportlab import rl_config
rl_config.useA85=0
import fitz, csv, html, io, json, random, hashlib, subprocess, sys, time, os
from concurrent.futures import ThreadPoolExecutor
os.umask(0o077)
base="https://royalranchluxury.shop/"
day=datetime.now(timezone(timedelta(hours=5,minutes=30))).date()
root=Path(sys.argv[1]).resolve()
if Path.cwd() in root.parents or root==Path.cwd():raise SystemExit('Choose private storage outside the repository.')
out=root/str(day)
out.mkdir(parents=True,exist_ok=True)
def log(msg):
 with (out/'run.log').open('a') as f:print(datetime.now(timezone.utc).isoformat(),msg,file=f)
def read(path):
 for n in range(3):
  try:
   with urlopen(Request(base+path,headers={'User-Agent':'RoyalRanch-CreativeQA/1.0','Cache-Control':'no-cache'}),timeout=24) as f:
    if f.url!=base+path or f.status!=200:raise ValueError("Unexpected redirect")
    return f.read()
  except Exception:
   log("Read failed on attempt "+str(n+1)+" for "+path)
   if n==2:raise
   time.sleep(2**n)
def getfeed():
 items=ElementTree.fromstring(read("catalogue.xml")).findall('./channel/item')
 return {r['id']:r for r in ({e.tag.split('}')[-1]:e.text for e in i} for i in items)}
script="""const c=require('./js/products.js');console.log(JSON.stringify(c.products.filter(p=>p.verified&&p.photos?.length>=3).map(p=>({id:p.id,name:p.name,price:p.price,mrp:p.originalPrice,off:p.discountPercent,colour:p.colours[0],description:p.description,photos:p.photos,url:c.productInfo(p).url,sizes:c.inventoryFor(p)}))))"""
styles=json.loads(subprocess.check_output(['node','-e',script]))
def eligible(p,feed,inventory):
 if not (5<=p['off']<=30 and p["url"].startswith(base)):return False
 for item in p['sizes']:
  sku=item['sku'];v=feed.get(sku,{})
  if (v.get('availability')=='in_stock' and inventory.get(sku,0)>0
     and v['link'].split('?')[0]==p['url'] and float(v['price'].split()[0])==p['mrp'] and float(v['sale_price'].split()[0])==p['price']):return True
 return False
feed=getfeed()
stock=json.loads(read('api/commerce/availability'))['inventory']
styles=[p for p in styles if eligible(p,feed,stock)]
if len(styles)<25:raise SystemExit("Review available photographs before rendering.")
seed=day.toordinal()
styles.sort(key=lambda p:p['id'])
random.Random(seed).shuffle(styles)
if (out/'queue.json').exists():
 old=json.loads((out/'queue.json').read_text())
 if len(old)==50 and all(hashlib.sha256((out/r['file']).read_bytes()).hexdigest()==r['sha256'] for r in old):
  log("Already rendered. Reuse existing queue, revalidate before distribution.")
  print('Daily batch already complete');sys.exit(0)
 raise SystemExit("Preserve this batch and inspect its checksum failure.")
# Native, unfiltered photographs are placed in a print layout with brand typography.
for font in ['garamond','jost','cinzel-bold']:
 metrics.registerFont(TTFont(font,'fonts/'+font+'.ttf'))
logo=fitz.open(stream=Path('images/royal-ranch-logo.svg').read_bytes().replace(b'url(#gold)',b'#dfc69f'),filetype='svg')
mark=ImageReader(io.BytesIO(logo[0].get_pixmap(matrix=fitz.Matrix(1,1),alpha=True).tobytes()))
colours=[('#171715','#f8f6ed','#ddc38d'),('#122238','#fcfcf9','#e5ca92'),('#491a28','#fffaf2','#eacda1'),('#153831','#fffff3','#decb99')]
def rupee(n):
 t=str(n);s=t[-3:];t=t[:-3]
 while t:s=t[-2:]+','+s;t=t[:-2]
 return '₹'+s
def layout(p,angle,style,path,video=False):
 band=style%3==2 and not video
 w,h=(1080,1920) if video else (1600,900) if band else (1080,1350)
 dark,light,gold=colours[style%len(colours)]
 stream=io.BytesIO()
 c=Canvas(stream,pagesize=(w,h),invariant=1)
 def box(x,y,xw,yh,color):
  c.setFillColor(HexColor(color));c.rect(x,h-y-yh,xw,yh,fill=1,stroke=0)
 def text(t,x,y,size,font='jost',color=light,limit=960):
  size=min(size,limit*size/metrics.stringWidth(t,font,size))
  c.setFillColor(HexColor(color));c.setFont(font,size);c.drawCentredString(x,h-y,t)
 def image(photo,x,y,ww,hh):
  c.drawImage(photo,x,h-y-hh,width=ww,height=hh,mask='auto',preserveAspectRatio=True,anchor='c')
 box(0,0,w,h,dark)
 title=p["name"].replace(" Sneakers","")
 img=p["photos"][angle%len(p['photos'])]
 label=p["colour"].upper()+"     /     "+str(p["off"])+"% OFF MRP"
 if band:
  x=432 if style%2 else 1168
  image(img,874 if x<800 else 52,42,674,816)
  image(mark,x-139,96,278,147)
  text('T H E   S N E A K E R   E D I T',x,340,25,color=gold)
  text(title,x,446,83,'garamond',limit=716)
  text(label,x,516,29)
  text(rupee(p["price"]),x,609,70,'garamond',gold)
  box(x-168,662,336,75,light)
  text('SHOP THIS STYLE',x,711,26,'jost',dark)
  text('royalranchluxury.shop',x,803,32)
 else:
  top=330 if video else 193
  image(mark,w/2-127,165 if video else 32,254,135)
  if style%2:
   box(0,top,1080,798,'#f8f6f1')
   image(img,76,top+12,928,774)
  else:
   image(img,60,top,960,798)
  y=top+806
  text(label,540,y+51,30,'jost',gold)
  text(title,540,y+141,82,'garamond',limit=903)
  text(rupee(p['price']),540,y+218,67,'garamond',gold)
  box(114,y+255,852,1,gold)
  text('Shop now    /    royalranchluxury.shop',540,y+311,35)
 c.linkURL(p['url'],(0,0,w,h));c.showPage();c.save()
 doc=fitz.open(stream=stream.getvalue(),filetype='pdf')
 doc[0].get_pixmap().save(path,jpg_quality=93)
channels=['Instagram','Pinterest','Facebook','Threads','X','LinkedIn company']
starts=['Discover','Take a closer look at','Meet','Explore','See the details of','Choose your UK size in','Step into']
queue=[];used=set()
def job(i):
 p=styles[i%len(styles)]
 angle=(seed//2+i//len(styles))%len(p['photos'])
 style=seed+(i%len(styles))*5+7*(i//len(styles))
 video=i>=44
 media='video' if video else 'banner' if style%3==2 else 'photo'
 name=f"{i+1:02d}-RR-{p['id']}"+('.mp4' if video else '.jpg')
 path=out/name
 if not video:layout(p,angle,style,path)
 if video:
  clips=[]
  for j in range(3):
   frame=out/(name+str(j)+'.jpg')
   layout(p,angle+j,style,frame,True);clips.append(frame)
  subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','1/3','-i',str(out/(name+'%d.jpg')),'-vf','fps=24,format=yuv420p,fade=t=in:d=0.24,fade=t=out:st=8.68:d=0.30','-c:v','libx264','-threads','2','-crf','17','-preset','veryfast','-movflags','+faststart','-an',str(path)],check=True)
  for f in clips:f.unlink()
  meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',path]))['streams'][0]
  assert meta['width']==1080 and meta['height']==1920 and 8.9<=float(meta['duration'])<=9.1
 channel=['YouTube Shorts','Instagram','Facebook'][i%3] if video else channels[(seed+i)%len(channels)]
 tag='#RoyalRanch #SneakersIndia'
 caption=starts[(seed+i%len(styles)+3*(i//len(styles)))%len(starts)]+' the '+p['name']+' in '+p['colour'].lower()+'. '+rupee(p['price'])+' ('+str(p['off'])+'% off MRP). Check your size at '+p['url']+' '+tag
 if video:caption="Three angles in nine seconds. "+caption
 elif i>=len(styles):caption="A second look at the details. "+caption
 return dict(file=name,style=p['id'],name=p['name'],channel=channel,kind=media,price=p['price'],discount=p['off'],status='held',url=p['url'],caption=caption,keywords='Royal Ranch, '+p['name']+', '+p['colour']+', sneakers India',description=p['description'],sha256=hashlib.sha256(path.read_bytes()).hexdigest())
log("Started. No posting permissions in renderer.")
needed=set()
for i in range(50):
 p=styles[i%len(styles)]
 for j in range(3 if i>=44 else 1):needed.add(p['photos'][(seed//2+i//len(styles)+j)%len(p['photos'])])
def verify(file):
 if Path(file).read_bytes()!=read(file):raise ValueError('Live photo differs from source '+file)
with ThreadPoolExecutor(4) as pool:list(pool.map(verify,sorted(needed)))
for i in range(50):

 r=job(i)
 if r['sha256'] in used:raise ValueError("Duplicate design")
 used.add(r['sha256']);queue.append(r)
 if (i+1)%10==0:print(len(queue),'assets',flush=True)
now=getfeed()
current=json.loads(read('api/commerce/availability'))['inventory']
for r in queue:
 if not eligible(next(p for p in styles if p['id']==r['style']),now,current):r['status']='blocked'
with (out/'queue.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=queue[0].keys());w.writeheader();w.writerows(queue)
cards=[]
for r in queue:
 media='<video preload="metadata" controls src="'+r['file']+'"></video>' if r['kind']=='video' else '<img loading="lazy" alt="'+html.escape(r['name'])+'" src="'+r['file']+'">'
 cards.append('<article>'+media+'<h2>'+html.escape(r['name'])+'</h2><small>'+r['channel']+' • '+r['status']+'</small><p>'+html.escape(r['caption'])+'</p><a href="'+r['url']+'">Check live listing</a></article>')
(out/'index.html').write_text('<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Royal Ranch • Campaign library</title><style>body{margin:4%;font:16px/1.5 system-ui;background:#f8f5ef}main{display:grid;gap:28px;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr))}article{min-width:0;overflow-wrap:anywhere}h1,h2{font-family:Georgia;font-weight:400}video,img{display:block;width:100%;height:420px;object-fit:contain;background:#191916}a{color:#6f470f}</style><h1>Royal Ranch / '+str(day)+'</h1><p>50 private drafts. Check prices, sizes and posting allowance before sharing. Nothing here is scheduled.</p><main>'+''.join(cards)+'</main></html>')
(out/'queue.json').write_text(json.dumps(queue,ensure_ascii=False,indent=1))
log("50 private creatives saved. Publishing remains a separate check.")
