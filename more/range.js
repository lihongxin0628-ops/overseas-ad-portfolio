const videos=new Set(["p001.mp4","p001-m.mp4","p002.mp4","p002-m.mp4","p003.mp4","p003-m.mp4","p004.mp4","p004-m.mp4","p005.mp4","p005-m.mp4","p006.mp4","p006-m.mp4","p007.mp4","p007-m.mp4","p008.mp4","p008-m.mp4","p009.mp4","p009-m.mp4","p010.mp4","p010-m.mp4","p011.mp4","p011-m.mp4","p012.mp4","p012-m.mp4","p013.mp4","p013-m.mp4","p014.mp4","p014-m.mp4","p015.mp4","p015-m.mp4","p016.mp4","p016-m.mp4","p017.mp4","p017-m.mp4","p018.mp4","p018-m.mp4","p019.mp4","p019-m.mp4","p020.mp4","p020-m.mp4","p021.mp4","p021-m.mp4","p022.mp4","p022-m.mp4","p023.mp4","p023-m.mp4","p024.mp4","p024-m.mp4"].map(name=>new URL(name,self.registration.scope).href));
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
