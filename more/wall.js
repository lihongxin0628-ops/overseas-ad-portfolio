(()=>{
 'use strict';
 const $=s=>document.querySelector(s),items=window.wallItems,nav=$('nav'),grid=$('#grid');
 const dialog=$('dialog'),video=$('video'),retry=$('#retry'),loading=$('small');
 const cats=['全部','磁盘管理','数据恢复','变声器','音频处理','屏幕录制','其他'].filter((c,i)=>!i||items.some(x=>x.category===c));
 const duration=d=>Math.floor(Math.round(d)/60)+':'+String(Math.round(d)%60).padStart(2,'0');
 let visible=[],index=0,active,offset=0,gesture=null,serial=0;
 const io=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     const img=entry.target;io.unobserve(img);img.src=img.dataset.url
   }
 },{rootMargin:'85px 0px'});
 function filter(cat){
   io.disconnect();
   for(const b of nav.children)b.setAttribute('aria-pressed',b.textContent===cat);
   visible=items.filter(x=>cat==='全部'||x.category===cat);
   grid.replaceChildren(...visible.map((v,i)=>{
     const b=document.createElement('button'),img=new Image(),time=document.createElement('time');
     b.className='tile';img.dataset.url=v.image;img.decoding='async';img.alt='';
     time.textContent=duration(v.duration);
     b.setAttribute('aria-label','播放第 '+(i+1)+' 条，'+v.category+'，'+time.textContent);
     b.append(img,time);io.observe(img);b.onclick=()=>open(i,b);return b
   }))
 }
 if(!items.length)return
 for(const cat of cats){
   const b=document.createElement('button');b.textContent=cat;b.onclick=()=>filter(cat);nav.append(b)
 }
 filter(cats[0]);
 // Use a separate scope so this policy cannot change the main site's player.
 if('serviceWorker' in navigator&&/(?:Chrome|Chromium)\//.test(navigator.userAgent)){
   navigator.serviceWorker.register('./range.js',{scope:'./'}).catch(()=>{});
 }
 function stop(){serial++;video.pause();video.removeAttribute('src');video.load();loading.hidden=retry.hidden=true}
 function play(i){
   stop();
   const current=serial;
   index=(i+visible.length)%visible.length;
   const v=visible[index];
   $('.bar span').textContent=(index+1)+' / '+visible.length;
   for(const el of [$('#prev'),$('#next')])el.hidden=visible.length===1;
   video.poster=v.image;
   loading.hidden=false;
   video.src=matchMedia('(pointer:coarse),(max-width:800px)').matches||navigator.connection?.saveData||/2g|3g/.test(navigator.connection?.effectiveType)?v.mobile:v.desktop;
   video.play().catch(err=>{if(current===serial&&err.name!=='AbortError')failed()})
 }
 function failed(){if(dialog.open){loading.hidden=true;retry.hidden=false}}
 video.onerror=failed;video.onplaying=()=>loading.hidden=true;
 video.onwaiting=()=>{if(retry.hidden)loading.hidden=false};
 retry.onclick=()=>play(index);
 function open(i,b){
   active=b;offset=scrollY;
   dialog.showModal();history.pushState({playing:true},'',location.pathname+location.search+'#watch');play(i)
 }
 function close(){
   if(!dialog.open)return;
   stop();dialog.close();active?.focus({preventScroll:true});scrollTo(0,offset)
 }
 const back=()=>{if(history.state?.playing)history.back();else close()};
 window.addEventListener('popstate',close);
 window.addEventListener('pagehide',close);
 if(location.hash==='#watch')history.replaceState(null,'',location.pathname+location.search);
 dialog.oncancel=e=>{e.preventDefault();back()};
 dialog.onclick=e=>{if(e.target===dialog)back()};
 $('#close').onclick=back;
 $('#prev').onclick=()=>play(index-1);$('#next').onclick=()=>play(index+1);
 document.addEventListener('keydown',e=>{
   if(!dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)&&visible.length>1){
     e.preventDefault();play(index+(e.key==='ArrowRight'?1:-1))
   }
 });
 dialog.addEventListener('touchstart',e=>{
   gesture=e.touches.length===1&&e.touches[0].clientY<video.getBoundingClientRect().bottom-60?e.touches[0]:null
 },{passive:true});
 dialog.addEventListener('touchend',e=>{
   if(!gesture||visible.length===1)return;
   const end=e.changedTouches[0],dx=end.clientX-gesture.clientX,dy=end.clientY-gesture.clientY;
   gesture=null;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)play(index+(dx<0?1:-1))
 },{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()})
})();
