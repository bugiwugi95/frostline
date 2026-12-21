const version='frostline-2e440155dc2f30ec',files=["./", "192.png", "318.gz", "512.png", "afterglow.mp3", "alpine.jpg", "app.webmanifest", "dash.js", "drive.js", "fm0.mp3", "fm1.mp3", "fm10.mp3", "fm11.mp3", "fm12.mp3", "fm13.mp3", "fm14.mp3", "fm15.mp3", "fm2.mp3", "fm3.mp3", "fm4.mp3", "fm5.mp3", "fm6.mp3", "fm7.mp3", "fm8.mp3", "fm9.mp3", "horizon.mp3", "ice.webp", "index.html", "leather.webp", "night.js", "normal.webp", "redline.mp3", "road.webp", "snow.webp", "snowy.hdr", "taiga.webp", "trim1.webp", "trim13.webp", "trim18.webp", "trim19.webp", "trim20.webp", "trim21.webp", "trim22.webp", "trim5.webp", "trim8.webp", "village.gz", "village.webp", "winter.jpg", "world.js"]
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('frostline-')&&key!==version)await caches.delete(key)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(req,{ignoreSearch:true})
  if(!hit)return fetch(req)
  const range=req.headers.get('Range')
  if(!range)return hit
  const part=/^bytes=(\d+)-(\d*)$/.exec(range)
  if(!part)return fetch(req)
  const blob=await hit.blob(),start=Number(part[1]),end=Math.min(blob.size-1,Number(part[2]||blob.size-1))
  if(start>end)return new Response(null,{status:416})
  return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Content-Length':String(end-start+1),'Content-Type':blob.type,'Accept-Ranges':'bytes'}})
 })())
})
