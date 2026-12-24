const videos=new Set([
 'media/frame','media/signal','media/summer','media/rhythm','media/bloom','media/block','studio/motion'
].map(name=>new URL(name+'-720.mp4',self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET'||r.destination!=='video'||!videos.has(r.url))return;
 const range=/^bytes=(\d+)-$/i.exec(r.headers.get('range'));
 if(!range)return;
 const start=Number(range[1]);
 if(!Number.isSafeInteger(start))return;
 const end=start+(start===0?320:768)*1024-1;
 event.respondWith(fetch(r.url,{
   headers:{Range:'bytes='+start+'-'+end},
   mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:r.signal
 }).catch(error=>{
   if(r.signal.aborted)throw error;
   return fetch(r)
 }))
});
