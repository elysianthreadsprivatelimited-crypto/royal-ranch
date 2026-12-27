"""Validate one daily batch and prepare the publishing desk. Never posts or spends.
Run after campaigns.py from repository root. Pass the same absolute private queue path,
and a private JSON file with verified Upload-Post history and free allowance figures.
"""
from datetime import datetime,timedelta,timezone
import hashlib,json,sys,csv,io,os,zipfile
from pathlib import Path
from urllib.request import urlopen,Request
from xml.etree import ElementTree as ET
os.umask(0o077)
root=Path(sys.argv[1]).resolve()
if root==Path.cwd() or Path.cwd() in root.parents:raise ValueError("Keep the queue private.")
when=datetime.now(timezone(timedelta(hours=5,minutes=30)))
day=str(when.date());batch=root/day
metrics=json.loads(Path(sys.argv[2]).read_text())
if metrics['day']!=day:raise ValueError("Refresh the publisher data.")
out=batch/'Daily-summary.json'
rows=json.loads((batch/'queue.json').read_text())
assert len(rows)==len({r['sha256'] for r in rows})==len({r['caption'] for r in rows})==50
metrics.update(videos=sum(r["kind"]=="video" for r in rows),photos=sum(r["kind"]!="video" for r in rows))
for k in ('scheduled','remaining','photoPosts','videoPosts','failed','impressions'):
 if not (k=='impressions' and metrics[k] is None):assert type(metrics[k]) is int and metrics[k]>=0
out.write_text(json.dumps({k:metrics[k] for k in ('day','photos','videos','photoPosts','videoPosts','scheduled','remaining','failed','impressions')},indent=2))
base='https://royalranchluxury.shop/'
def load(route):
 with urlopen(Request(base+route,headers={'Cache-Control':'no-cache'}),timeout=25) as r:
  if r.url!=base+route or r.status!=200:raise ValueError('Verify the live store.')
  return r.read()
stock=json.loads(load('api/commerce/availability'))['inventory']
feed=ET.fromstring(load('catalogue.xml'))
live=set()
for item in feed.findall('./channel/item'):
 f={e.tag.split('}')[-1]:e.text for e in item}
 if f['availability']=='in_stock' and stock.get(f['id'],0)>0:
  live.add((f['link'].split('?')[0],float(f['sale_price'].split()[0])))
history=set(metrics.get('used',[]))
permitted=metrics.get('official',[])
allow=max(0,min(2,metrics['remaining']-metrics['scheduled'])) if metrics.get('confirmedFree') is True else 0
candidates=[];seen=set();codes=set()
for r in rows:
 file=batch/r['file']
 if file.parent!=batch or hashlib.sha256(file.read_bytes()).hexdigest()!=r['sha256']:raise ValueError('Inspect the file digest.')
 status="Hold for review"
 if (r['url'],r['price']) not in live or r['status']=='blocked':status="Blocked by current price or stock"
 elif r['sha256'] in history or r['url'] in history or r['caption'] in history:status="Hold duplicate"
 elif not allow:status="Hold for free allowance"
 elif len(candidates)<allow and r['channel'] in permitted and r['channel'] not in seen and r['style'] not in codes:
  status="Candidate only";seen.add(r["channel"]);codes.add(r['style']);candidates.append(r["file"])
 r['decision']=status
with (batch/'review.csv').open('w',newline='',encoding='utf-8-sig') as f:
 writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
with (batch/'run.log').open('a') as f:print(when.isoformat(),'Current stock checked. Candidates require a fresh platform check.',len(candidates),file=f)
with zipfile.ZipFile(root/(day+'.zip'),'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(batch.iterdir()):
  if p.name in {'Daily-summary.json','index.html','run.log','queue.csv','review.csv','queue.json'} or p.name in {r['file'] for r in rows}:z.write(p,p.name)
print('Reviewed',len(rows),'currently eligible',sum((r['url'],r['price']) in live for r in rows),'shortlist',candidates)
