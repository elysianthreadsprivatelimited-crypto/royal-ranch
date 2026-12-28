"""Private CSV intake. Run outside the web directory. Requires Python 3 and Pillow."""
import argparse
import csv
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FIELDS = "code,sku,name,category,colour,size,units,mrp,discount,description,highlights,specifications,front,alternate,rights,checked".split(",")
CODE = re.compile(r"[A-Z0-9][A-Z0-9_-]{1,55}")
PHOTO = re.compile(r"[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*\.(webp|png|jpe?g)", re.I)

def review_photo(directory, name):
    if not PHOTO.fullmatch(name):
        raise ValueError("Use relative photo names without spaces")
    path = (directory / name).resolve()
    if directory not in path.parents or not path.is_file() or path.stat().st_size > 20000000:
        raise ValueError("Missing or oversized photo")
    with Image.open(path, formats=("PNG","JPEG","WEBP")) as im:
        if min(im.size) < 1000 or max(im.size) < 1400 or im.width * im.height > 32000000:
            raise ValueError("Photo must be at least 1000 by 1400 and under 32 megapixels")
        if getattr(im,"n_frames",1)!=1:
            raise ValueError("Supply a still image")
        im.load()
    return sha256(path.read_bytes()).hexdigest()

def stage(source, photos, db, check_files):
    db.executescript("""
      CREATE TABLE designs(code TEXT PRIMARY KEY, details TEXT NOT NULL);
      CREATE TABLE inventory(sku TEXT PRIMARY KEY, code TEXT REFERENCES designs, size TEXT,
        units INTEGER, UNIQUE(code,size COLLATE NOCASE));
      CREATE TABLE galleries(path TEXT PRIMARY KEY, code TEXT, checksum TEXT UNIQUE);
      CREATE TABLE issues(record INTEGER, problem TEXT);
      CREATE TABLE batch(state TEXT, records INTEGER, styles INTEGER, held INTEGER, large INTEGER, problems INTEGER);
    """)
    existing = {"RR-"+k for k in json.loads((ROOT/"catalogue/approved-mrps.json").read_text())}
    db.execute("BEGIN")
    n = held = large = errors = 0
    with source.open(encoding="utf-8-sig",newline="") as f:
        rows = csv.DictReader(f,strict=True)
        if rows.fieldnames != FIELDS:
            raise ValueError("Use the original Supplier-Template.csv column names and order")
        for n,row in enumerate(rows,1):
            db.execute("SAVEPOINT line")
            try:
                if None in row or any(v is None or not v.strip() for v in row.values()):
                    raise ValueError("Missing or extra value")
                r = {k:v.strip() for k,v in row.items()}
                if any(v[0] in "=+@-" or "\x00" in v for v in r.values()):
                    raise ValueError("Unsafe cell value")
                code = r["code"]
                sku,size = r.pop("sku"), r.pop("size")
                if not CODE.fullmatch(code) or not CODE.fullmatch(sku) or code in existing or re.fullmatch(r"RR-\d+-\d+-\d+",sku):
                    raise ValueError("Existing or invalid code. Use a distinct supplier prefix")
                if r["category"] not in ("Women","Men","Kids","Accessories","Footwear"):
                    raise ValueError("Invalid department")
                if any(not re.fullmatch(r"[0-9]{1,14}",r[k]) for k in ("units","mrp","discount")):
                    raise ValueError("Enter quantities, prices and discounts as whole numbers")
                units = int(r.pop("units"))
                amount,discount = int(r["mrp"]),int(r["discount"])
                if not 49999 <= amount <= 90071992547409 or not 5 <= discount <= 30:
                    raise ValueError("Verify printed price and discount")
                if r["rights"] not in ("own","brand","supplier") or r["checked"]!="yes":
                    raise ValueError("Approval or photo rights missing")
                if r["front"]==r["alternate"]:
                    raise ValueError("Two different photo angles required")
                signature = json.dumps(r,sort_keys=True,ensure_ascii=False)
                previous = db.execute("SELECT details FROM designs WHERE code=?",(code,)).fetchone()
                if previous and previous[0]!=signature:
                    raise ValueError("Inconsistent style or colour. Use a separate code per colour")
                if not previous:
                    db.execute("INSERT INTO designs VALUES (?,?)",(code,signature))
                    for name in (r["front"],r["alternate"]):
                        if not PHOTO.fullmatch(name):
                            raise ValueError("Invalid photo filename")
                        digest = review_photo(photos,name) if check_files else None
                        db.execute("INSERT INTO galleries VALUES (?,?,?)",(name,code,digest))
                db.execute("INSERT INTO inventory VALUES (?,?,?,?)",(sku,code,size,units))
                held += units==0
                large += amount>94499999
            except (sqlite3.IntegrityError, ValueError, OSError, Image.DecompressionBombError, SyntaxError) as error:
                db.execute("ROLLBACK TO line")
                reason = str(error) if type(error) is ValueError else "Duplicate SKU, variant or image, or unreadable file"
                db.execute("INSERT INTO issues VALUES (?,?)",(n+1,reason))
                errors += 1
            db.execute("RELEASE line")
            if n%5000==0:
                db.commit()
                db.execute("BEGIN")
    if not n:
        raise ValueError("There are no product rows")
    styles = db.execute("SELECT count(*) FROM designs").fetchone()[0]
    state = "blocked" if errors else ("awaiting-human-review" if check_files else "data-only")
    result = (state,n,styles,held,large,errors)
    db.execute("INSERT INTO batch VALUES (?,?,?,?,?,?)",result)
    db.commit()
    return result

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("csv",type=Path)
    cli.add_argument("directory",type=Path,help="New private output folder")
    cli.add_argument("--photos",type=Path,help="Folder with the original photos. Omit for a data-only check.")
    args=cli.parse_args()
    dest=args.directory.resolve()
    if ROOT==dest or ROOT in dest.parents:
        cli.error("Choose a private output folder outside the store")
    dest.mkdir(mode=0o700,parents=True,exist_ok=False)
    db=sqlite3.connect(dest/"catalogue.sqlite")
    try:
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("BEGIN")
        result=stage(args.csv,args.photos and args.photos.resolve(),db,bool(args.photos))
        with (dest/"issues.csv").open("w",encoding="utf-8-sig",newline="") as output:
            writer=csv.writer(output)
            writer.writerow(["CSV record","Issue"])
            writer.writerows(db.execute("SELECT record,problem FROM issues ORDER BY record"))
        summary=dict(zip(["state","records","styles","zero_stock","over_target","errors"],result))
        (dest/"summary.json").write_text(json.dumps(summary,indent=2)+"\n")
        print(json.dumps(summary))
        return int(result[-1]>0)
    finally:
        db.close()

if __name__=="__main__":
    os.umask(0o077)
    sys.exit(main())
