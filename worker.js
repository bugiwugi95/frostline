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
