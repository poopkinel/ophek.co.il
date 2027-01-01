(function(){'use strict';
if(self!==top){try{top.location.replace(new URL('./',location.href).href);return}catch(e){}}
var $=function(i){return document.getElementById(i)},form=$('form'),pw=$('pw'),go=$('go'),msg=$('msg'),S=crypto.subtle,TTL=7*864e5;
function say(t,bad){msg.textContent=t||'';msg.className=bad?'bad':''}
function b(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function cat(a,c){var r=new Uint8Array(a.length+c.length);r.set(a);r.set(c,a.length);return r}
function db(mode,fn){return new Promise(function(ok,no){var o=indexedDB.open('gate:'+new URL('./',location.href).pathname,1);o.onupgradeneeded=function(){o.result.createObjectStore('k')};o.onerror=function(){no(o.error)};o.onsuccess=function(){var d=o.result,t=d.transaction('k',mode),r=fn(t.objectStore('k'));t.oncomplete=function(){d.close();ok(r&&r.result)};t.onerror=t.onabort=function(){d.close();no(t.error)}}})}
function norm(s){return s.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
async function unlock(V,p){var k=await S.importKey('raw',new TextEncoder().encode(norm(p)),'PBKDF2',false,['deriveKey']);
 var w=await S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b(V.salt),iterations:V.iter},k,{name:'AES-GCM',length:256},false,['decrypt']);
 var raw=await S.decrypt({name:'AES-GCM',iv:b(V.iv),additionalData:b(V.pub)},w,b(V.key));
 return S.importKey('pkcs8',raw,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits'])}
async function open(V,priv){var e=await S.importKey('raw',b(V.eph),{name:'ECDH',namedCurve:'P-256'},false,[]);
 var z=await S.importKey('raw',await S.deriveBits({name:'ECDH',public:e},priv,256),'HKDF',false,['deriveKey']);
 var w=await S.deriveKey({name:'HKDF',hash:'SHA-256',salt:cat(b(V.eph),b(V.pub)),info:new TextEncoder().encode('gate-1')},z,{name:'AES-GCM',length:256},false,['decrypt']);
 var cek=await S.importKey('raw',await S.decrypt({name:'AES-GCM',iv:b(V.wiv)},w,b(V.wrap)),'AES-GCM',false,['decrypt']);
 var r=await fetch('d/'+V.list+'.bin');if(!r.ok)throw new Error('net');var x=new Uint8Array(await r.arrayBuffer());
 var m=await S.decrypt({name:'AES-GCM',iv:x.subarray(0,12),additionalData:new TextEncoder().encode(V.list)},cek,x.subarray(12));
 return{id:V.list,priv:priv,cek:cek,files:JSON.parse(new TextDecoder().decode(m)),exp:Date.now()+TTL}}
async function enter(rec){await db('readwrite',function(s){return s.put(rec,'rec')});
 await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});var R=await navigator.serviceWorker.ready,w=R.active;
 if(w.state!=='activated')await new Promise(function(ok){w.addEventListener('statechange',function(){if(w.state==='activated')ok()})});
 w.postMessage('changed');location.replace('v/index.html'+location.hash)}
var V;
async function start(){
 if(!window.isSecureContext||!S||!('serviceWorker' in navigator)||!window.indexedDB){$('lead').textContent='This browser can’t open the page. Open the link in Chrome, Safari, Edge or Firefox itself, not inside another app and not in a private window.';return}
 if(/[?&]lock\b/.test(location.search)){try{await db('readwrite',function(s){return s.delete('rec')})}catch(e){}try{navigator.serviceWorker.controller&&navigator.serviceWorker.controller.postMessage('changed')}catch(e){}history.replaceState(null,'','./');say('Locked on this device.')}
 try{V=await(await fetch('vault.json',{cache:'no-store'})).json()}catch(e){$('lead').textContent='The page didn’t load. Check your connection and reload.';return}
 var rec;try{rec=await db('readonly',function(s){return s.get('rec')})}catch(e){}
 if(rec&&rec.exp>Date.now()){try{say('Opening…');return await enter(rec.id===V.list?rec:await open(V,rec.priv))}catch(e){say('')}}
 form.hidden=false;pw.focus()}
$('eye').onclick=function(){var s=pw.type==='password';pw.type=s?'text':'password';this.textContent=s?'Hide':'Show';this.setAttribute('aria-pressed',String(s))};
form.onsubmit=async function(e){e.preventDefault();if(!pw.value.trim())return;go.disabled=true;say('Opening…');var priv;
 try{priv=await unlock(V,pw.value)}catch(x){go.disabled=false;say('That password didn’t work. Check it and try again.',true);pw.select();return}
 try{await enter(await open(V,priv));pw.value=''}catch(x){go.disabled=false;say(x&&x.message==='net'||x instanceof TypeError?'The page didn’t load. Check your connection and try again.':'This browser couldn’t open the page. Try Chrome, Safari or Edge, outside a private window.',true)}};
start()})();
