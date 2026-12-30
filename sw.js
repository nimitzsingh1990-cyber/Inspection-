// Keeps a copy of the app on the device so it opens without internet.
const CACHE="ano-cto-7497297c0f",BIN="app-a848bdc227.bin";
const FILES=["./","app-a848bdc227.bin","manifest.webmanifest","logo-2.png","icon-192.png","icon-512.png","icon-mask.png","apple-touch-icon.png","opening-4s.mp3"];
// Files are kept one by one, so an opening that was cut short carries on next time instead of starting again. The page
// itself is saved last and only if it belongs to this locked app: a saved "./" therefore means the copy is complete.
const save=async()=>{
 const c=await caches.open(CACHE);
 await Promise.all(FILES.slice(1).map(async f=>{
  if(await c.match(f))return;
  const r=(f===BIN&&await caches.match(f))||await fetch(f===BIN?f:new Request(f,{cache:"reload"}));
  if(!r.ok)throw new Error(f);await c.put(f,r);
 }));
 const r=await fetch(new Request("./",{cache:"reload"})),t=await r.text();
 if(!r.ok||!t.includes(BIN))throw new Error("page and app do not match yet");
 await c.put("./",new Response(t,{headers:{"content-type":"text/html; charset=utf-8"}}));
};
// The last complete copy stays until the next update, because a page that is already open may still need it.
const tidy=async()=>{
 const old=[];for(const n of await caches.keys())if(n.startsWith("ano-cto-")&&n!==CACHE)(await (await caches.open(n)).match("./"))?old.push(n):await caches.delete(n);
 for(const n of old.slice(0,-1))await caches.delete(n);
};
let began=0;
// Pages from before version 3 cannot switch by themselves. If one was opened only seconds ago, open it again with the new version.
const nudge=async()=>{
 if(!began||Date.now()-began>8000)return;
 for(const w of await self.clients.matchAll({type:"window"})){
  const knows=await new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=()=>ok(true);w.postMessage("version",[c.port2]);setTimeout(()=>ok(false),1000)});
  if(knows)continue;
  await new Promise(r=>setTimeout(r,Math.max(0,4500-(Date.now()-began))));await w.navigate(w.url).catch(()=>{});
 }
};
self.addEventListener("install",e=>{began=Date.now();e.waitUntil(save().then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>e.waitUntil(tidy().then(()=>self.clients.claim()).then(()=>{nudge().catch(()=>{})})));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==location.origin)return;
 // Always open the saved copy: page and locked app then always match. A new version is picked up in the background.
 const key=e.request.mode==="navigate"?"./":e.request;
 e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||caches.match(key)).then(r=>r||fetch(e.request)));
});
