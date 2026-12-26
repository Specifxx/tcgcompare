#!/bin/bash
# One-off: opens pages as a link preview does, reads the picture each names, and asks for that picture past the CDN's stored copy. GET only.
mkdir -p peak-ask/out
cat > /tmp/ask10.py <<'P'
import concurrent.futures as f, html, os, random, re, subprocess, time, urllib.request, urllib.error
UA='Mozilla/5.0 (compatible; CompareEmpireQA)'
def get(u, t=60):
    q=urllib.request.Request(u, headers={'User-Agent':UA,'Accept':'*/*'})
    try:
        with urllib.request.urlopen(q, timeout=t) as r: return r.status, dict((k.lower(),v) for k,v in r.headers.items()), r.read()
    except urllib.error.HTTPError as e: return e.code, dict((k.lower(),v) for k,v in e.headers.items()), e.read()
    except Exception as e: return 0, {}, str(e).encode()
def meta(h, n):
    m=re.search(r'<meta[^>]+(?:property|name)="%s"[^>]+content="([^"]+)"'%re.escape(n), h) or re.search(r'<meta[^>]+content="([^"]+)"[^>]+(?:property|name)="%s"'%re.escape(n), h)
    return html.unescape(m.group(1)) if m else ''
def text(n,u):
    s,h,b=get(u); t=b.decode('utf8','replace'); open(f'peak-ask/out/{n}.html','wb').write(b)
    return f'{n} page {s} {len(b)} bytes age {h.get("age")} {h.get("x-vercel-cache")}'
def one(line):
    n,u=line.split()
    if n.startswith('TEXT-'): return text(n,u)
    s,_,b=get(u); h=b.decode('utf8','replace')
    og=meta(h,'og:image'); tw=meta(h,'twitter:image')
    if not og: return f'{n} PAGE {s} NO-PICTURE {u}'
    out=[]
    for kind,p in (('og',og),)+((('tw',tw),) if tw and tw.split('?')[0]!=og.split('?')[0] else ()):
        t=time.time(); q=p+('&' if '?' in p else '?')+f'look={int(time.time())}{random.randint(0,99999)}'
        ps,ph,pb=get(q)
        k='JPEG' if pb[:2]==b'\xff\xd8' else 'PNG' if pb[1:4]==b'PNG' else 'WEBP' if pb[8:12]==b'WEBP' else 'OTHER'
        fn=f'/tmp/{n}-{kind}.bin'; open(fn,'wb').write(pb)
        if ps==200 and k!='OTHER': subprocess.run(['convert',fn,'-resize','600x','-quality','80',f'peak-ask/out/{n}{"" if kind=="og" else "-tw"}.jpg'],capture_output=True)
        out.append(f'{n} {kind} page {s} picture {ps} {k} {len(pb)} {time.time()-t:.1f}s {ph.get("x-vercel-cache","")} {p}')
    return '\n'.join(out)
L=[x.strip() for x in open('peak-ask/list.txt') if x.strip()]
with f.ThreadPoolExecutor(5) as e: R=list(e.map(one,L))
open('peak-ask/out/summary.txt','w').write('\n'.join(R)+'\n'); print('\n'.join(R))
P
python3 /tmp/ask10.py
