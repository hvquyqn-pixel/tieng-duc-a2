/* Trang và dữ liệu: ưu tiên mạng, mất mạng thì dùng bản đã lưu. Âm thanh: ưu tiên bản đã lưu. */
const APP='app-5',AUD='audio-1',SHELL=['./','app.css','fonts.css','app.js','cards.json','data/exams.json','data/extra.json','data/lessons.json','data/more.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==APP&&x!==AUD).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* Safari xin âm thanh theo từng khúc (Range), nên phải tự cắt */
async function part(req,res){const r=req.headers.get('range');if(!r||res.status!==200)return res;
 const b=await res.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(r)||[],s=m[1]?+m[1]:Math.max(0,b.byteLength-(+m[2]||0)),e=m[1]&&m[2]?Math.min(+m[2],b.byteLength-1):b.byteLength-1;
 return new Response(b.slice(s,e+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${e}/${b.byteLength}`,'Content-Length':e-s+1,'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.endsWith('.mp3')){e.respondWith((async()=>{const c=await caches.open(AUD);let r=await c.match(u.href);if(!r){r=await fetch(u.href);if(r.ok)await c.put(u.href,r.clone())}return part(e.request,r)})());return}
 e.respondWith((async()=>{const c=await caches.open(APP);try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}catch(x){return(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('./'))||Response.error()}})())});
