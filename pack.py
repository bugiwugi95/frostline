from pathlib import Path
import base64
d=Path('docs')
html=(d/'index.html').read_text()
for f in d.glob('*.js'):
 html=html.replace(f'<script src="{f.name}"></script>',f'<script>{f.read_text()}</script>')
def data(f,mime):return 'data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()
import json
files={p.stem:data(p,'image/webp') for p in d.glob('*.webp')}
files.update({p.stem:data(p,'audio/mpeg') for p in d.glob('fm*.mp3')})
files.update(houses=data(d/'village.gz','application/gzip'),probe=data(d/'snowy.hdr','application/octet-stream'),bmw=data(d/'318.gz','application/gzip'),alpine=data(d/'alpine.jpg','image/jpeg'),horizon=data(d/'horizon.mp3','audio/mpeg'),redline=data(d/'redline.mp3','audio/mpeg'))
html=html.replace('</main>','</main><script>window.packed='+json.dumps(files)+'</script>')
html=html.replace('src="afterglow.mp3"','src="'+data(d/'afterglow.mp3','audio/mpeg')+'"')
html=html.replace('url(winter.jpg)','url('+data(d/'winter.jpg','image/jpeg')+')')
Path('Frostline.html').write_text(html)

import hashlib
items=sorted(p for p in d.iterdir() if p.name not in ['sw.js','grip.json','.nojekyll'])
worker=Path('worker.js').read_text()
version=hashlib.sha256(worker.encode()+b''.join(p.read_bytes() for p in items)).hexdigest()[:16]
(d/'sw.js').write_text("const version='frostline-"+version+"',files="+json.dumps(['./']+[p.name for p in items])+"\n"+worker)
