'use strict';
const BASE=new URL('./',self.location.href).pathname,HOME=BASE+'v/';let rec=null,hot=new Map();
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='changed'){rec=null;hot.clear()}});
const load=()=>new Promise((ok,no)=>{const o=indexedDB.open('gate:'+BASE,1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>no(o.error);o.onsuccess=()=>{const d=o.result,r=d.transaction('k').objectStore('k').get('rec');r.onsuccess=()=>{d.close();ok(r.result||null)};r.onerror=()=>{d.close();no(r.error)}}});
async function plain(name){if(hot.has(name)){const v=hot.get(name);hot.delete(name);hot.set(name,v);return v}
 const p=(async()=>{const r=await fetch(BASE+'d/'+name+'.bin');if(!r.ok)throw new Error('missing');const x=new Uint8Array(await r.arrayBuffer());
  return crypto.subtle.decrypt({name:'AES-GCM',iv:x.subarray(0,12),additionalData:new TextEncoder().encode(name)},rec.cek,x.subarray(12))})();
 hot.set(name,p);if(hot.size>6)hot.delete(hot.keys().next().value);try{return await p}catch(e){hot.delete(name);throw e}}
async function serve(req,url){const nav=req.mode==='navigate',back=()=>nav?Response.redirect(new URL(BASE,self.location.origin).href,302):new Response('',{status:403});
 try{if(!rec)rec=await load()}catch(e){return back()}
 if(!rec||rec.exp<Date.now()){rec=null;return back()}
 const f=rec.files[decodeURIComponent(url.pathname.slice(HOME.length))||'index.html'];if(!f)return new Response('Not found',{status:404});
 let buf;try{buf=await plain(f[0])}catch(e){return e.message==='missing'&&nav?back():new Response('',{status:502})}
 const n=buf.byteLength,h={'Content-Type':f[1],'Cache-Control':'no-store','Accept-Ranges':'bytes'},m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
 if(m&&(m[1]||m[2])){let a,z;if(m[1]){a=+m[1];z=m[2]?Math.min(+m[2],n-1):n-1}else{a=Math.max(0,n-+m[2]);z=n-1}
  if(a>z||a>=n)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(buf.slice(a,z+1),{status:206,headers:{...h,'Content-Range':`bytes ${a}-${z}/${n}`,'Content-Length':String(z-a+1)}})}
 return new Response(buf.slice(0),{headers:{...h,'Content-Length':String(n)}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin===self.location.origin&&u.pathname.startsWith(HOME)&&e.request.method==='GET')e.respondWith(serve(e.request,u))});
