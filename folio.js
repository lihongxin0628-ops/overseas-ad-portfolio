const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)), lerp=(a,b,t)=>a+(b-a)*t;
function smooth(start,end,x){const t=clamp((x-start)/(end-start));return t*t*(3-2*t)}
const field=$('#field'), pen=field.getContext('2d',{alpha:false}), home=$('#hero'), cinema=$('#cinema'), below=$('#below'), stage=$('.stage'), toggle=$('#motion');
let W,H,topH,filmW,filmH,travel,endY,scale0,dpr;
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let t=0,prev=0,raf=0,progress=0,goal=0,lastLayout=-1,lastPaint=-1;
let points=[],pointer={x:-500,y:-500,tx:-500,ty:-500,v:0,energy:0,down:false},ripples=[];
const tau=2*Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs;
let seed=42;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const colors=['#196df7','#4c72ff','#5e55fb','#8262f5','#a06af1','#cb6bdb','#f173b1','#ff7c85','#ff965e','#ffb944'];
function populate(){
 seed=497;points=[];
 const small=W<680, cols=small?66:Math.round(clamp(W/15,82,143)), rows=small?12:15;
 for(let i=0;i<=cols;i++){
  const u=i/cols, x=u*1.16-.08;
  for(let j=0;j<rows;j++){
   const v=(j+.1*random())/(rows-1)-.5;
   const phase=tau*(x*1.42+.29*v);
   const tone=(.5-.5*cos(phase+.35))*.73 + .12*random() + .12*abs(v);
   const hue=clamp(Math.floor(tone*colors.length),0,9);
   points.push({u,x:x+(random()-.5)*.003,v,r:.6+random()*.65,phase:random()*tau,k:random(),color:colors[hue],free:false})
  }
 }
 for(let i=0,n=small?185:340;i<n;i++){
  const a=i*2.39996323,r=Math.sqrt((i+1)/n);
  const x=.5+cos(a)*r*.78,y=.5+sin(a)*r*.74;
  const u=clamp(x);
  const hue=clamp(Math.floor((.42-.31*cos(tau*(x*1.42+y*.22))+.2*random())*10),0,9);
  points.push({x,y,u,v:random()-.5,k:random(),r:.55+random()*.85,phase:random()*tau,color:colors[hue],free:true})
 }
}
function size(){
 W=stage.clientWidth;H=stage.clientHeight;topH=$('#top').offsetHeight;filmW=cinema.offsetWidth;filmH=filmW*9/16;
 travel=Math.max(1,($('main').offsetHeight-window.innerHeight)/2);
 endY=Math.max(topH,topH+(H-topH-filmH-$('.film-meta').offsetHeight-(W<=H?filmW*.15:0))*.49);
 dpr=Math.min(2,window.devicePixelRatio||1);
 field.width=Math.round(W*dpr);field.height=Math.round(H*dpr);pen.setTransform(dpr,0,0,dpr,0,0);pen.lineCap='round';
 scale0=W<680?.65:.50;
 populate();goal=progress=clamp(scrollY/travel,0,2);lastLayout=lastPaint=-1;
 wake()
}
function screen(p){
 const speed=smooth(.03,.96,p),mag=running?lerp(scale0,1,speed):1;
 let top=lerp(H+5,endY,p);
 if(running)top-=sin(p*Math.PI)*.024*H;
 return {mag,top}
}
let second=false;
function layout(u){
 const p=clamp(u), g=clamp(u-1);
 let {mag,top}=screen(p);
 const card=window.galleryLayout?.(g);
 if(card){
   const shrink=smooth(.04,.65,g);
   mag*=lerp(1,card.w/filmW,shrink);
   top=lerp(top,card.y,shrink);
 }
 cinema.style.opacity=1-smooth(.42,.69,g);
 cinema.style.visibility=g>.695?'hidden':'visible';
 $('#controls').style.visibility=g>.31?'hidden':'';
 const fade=smooth(.15,.54,p);
 home.style.transform='translate3d(0,calc(-50% - '+(H*p*1.012)+'px),0)';
 home.style.opacity=1-fade;
 below.style.opacity=1-smooth(0,.12,p);
 below.style.visibility=p>.15?'hidden':'visible';
 home.inert=p>.46;cinema.inert=p<.035||g>.48;
 cinema.style.transform='translate3d(-50%,'+(top-(H+topH)*.5)+'px,0) scale('+mag+')';
 $('.film-meta').style.opacity=smooth(.67,.93,p)*(1-smooth(.04,.36,g));
 const current=u>1.52?2:u>.56?1:0;
 second=current===1;
 if(!stage.inert)[$('.nav-item[data-top]'),$('#toReel'),$('#toGallery')].forEach((b,i)=>{
    if(b.classList.contains('current')===(current===i))return;
    b.classList.toggle('current',current===i);
    if(current===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 if(window.onReelScroll)window.onReelScroll(u);
 lastLayout=u;
}
function draw(p){
 const {mag,top}=screen(p);
 pen.globalAlpha=1;pen.fillStyle='#fff';pen.fillRect(0,0,W,H);
 if(p>.94)return;
 const global=1-smooth(.48,.9,p), small=W<680, portrait=H>W;
 const q=running?0.64*t:0;
 const base=Math.min(1.42,Math.max(.69,Math.min(W/1380,H/765)));
 const join=running?smooth(.035,.45,p):0, rise=running?.84*p:p;
 const ease=running?pointer.energy:0;
 const offsetX=clamp((pointer.x/W-.5)*2,-1,1)*ease;
 const offsetY=clamp((pointer.y/H-.5)*2,-1,1)*ease;
 const attRadius=Math.min(245,Math.max(118,W*.147));
 const waveSpan=filmW*mag*.93;
 const waveY=top-clamp(H*.09,36,88);
 const waveA=Math.min(48,.06*H);
 for(const s of points){
  let a=s.x,v=s.v;
  let x,y,dx,dy,alpha,lw,len;
  if(!s.free){
    const z=tau*(1.48*a+.04)+.36*sin(q*.65+.3)+.13*offsetX;
    const wobble=.54*cos(z*1.08+q*.44)+.46*sin(z*.76+q*.31);
    const twist=cos(z*1.37-.85+q*.31+1.45*v);
    const wave=sin(z+v*.93+.26*sin(q*.88+z*1.53));
    const side=abs(2*a-1);
    const height=.21+.29*abs(twist);
    const right=smooth(.48,.96,a);
    const gap=Math.max(0,1-side);
    const focus=smooth(.24,.80,side);
    const pos= .509-.17*wave+.035*wobble + v*height + .042*sin(2*z+2*v+q*.29);
    x=W*(a+.025*sin(2*z+q*.64+v*2.8)+.031*v*twist);
    y=H*pos;
    if(portrait){
      x=W*(a+.052*sin(z*1.7+q*.3+v*1.8));
      y=H*(.5-.282*sin(tau*(a-.018)+.44*sin(q*.66)+v*.98)+v*.26+.04*sin(z*2+q*.25));
    }
    const theta=-.34+1.02*cos(z+v*.92)+.22*sin(q*.6+v*2);
    dx=sin(theta);dy=cos(theta);
    const strength=(.24+.76*focus)*(.3+.7*Math.pow(cos(v*2.68),2));
    lw=base*s.r*(1.15+3.05*strength);
    len=base*s.r*(1.9+12.3*strength)*(.65+.55*abs(twist));
    alpha=(.21+.82*strength)*(.68+s.k*.39);
  }else{
    x=(s.x+.009*sin(q*.45+s.phase))*W;y=(s.y+.012*cos(q*.54+s.phase))*H;
    let angle=Math.atan2((y-H*.48),(x-W*.5))+.18*sin(q*.6+s.phase);
    dx=cos(angle);dy=sin(angle);
    lw=base*s.r*(1.15+1.9*s.k);len=base*s.r*(1.5+s.k*5);
    alpha=s.r*(.17+.53*s.k);
  }
  const rx=(x/W-.5)/(portrait?.48:.322);
  const ry=(y/H-.47)/(portrait?.201:.258);
  const space=smooth(.91,1.34,Math.sqrt(rx*rx+ry*ry));
  alpha*=space*smooth(.052,.215,y/H)*(1-smooth(.82,1.02,y/H));
  if(!s.free)alpha*=.92+.06*sin(q+s.phase);
  if(alpha<.012&&join<.01)continue;
  const depth=s.k*.45+.53;
  x+=(offsetX*34*depth);y+=offsetY*30*depth;
  if(ease>.008){
   const xx=x-pointer.x,yy=y-pointer.y;
   const d=Math.sqrt(xx*xx+yy*yy)+.001,m=clamp(1-d/attRadius);
   if(m>0){
    const f=m*m*(3-2*m)*ease, displace=(pointer.down?71:41)*f*depth;
    x+=xx/d*displace;y+=yy/d*displace+f*9*sin(d*.037-t*3.2);
    const theta=Math.atan2(dy,dx)+f*1.65;
    dx=cos(theta);dy=sin(theta);
    len*=1+f*.85;lw*=1+f*.38;alpha+=f*.32*space;
   }
  }
  for(const ripple of ripples){
    let dt=t-ripple.start;
    const vx=x-ripple.x,vy=y-ripple.y,d=Math.sqrt(vx*vx+vy*vy)+.01;
    const ring=(d-dt*540)/67;
    const shift=Math.exp(-ring*ring)*(1-dt/1.45)*23;
    y+=shift*vy/d;x+=shift*vx/d;
    alpha+=shift*.021*space;len+=shift*.42;
  }
  y-=H*rise;
  if(join>0){
    const f=join*join*(3-2*join);
    const u=s.u;
    const envelope=.22+.74*Math.pow(sin(Math.PI*u),2);
    const beat=.37+.16*sin(42*u+q)+.19*sin(29*u-q)+.24*sin(85*u-q*.82)+.1*cos(u*134+q*.36);
    const targetX=W*.5+(u-.5)*waveSpan;
    const targetY=waveY+waveA*envelope*(2.25*beat*v+.53*sin(tau*3*u+q*.51));
    x=lerp(x,targetX,f);y=lerp(y,targetY,f);
    dx=lerp(dx,0,f);dy=lerp(dy,1,f);len=lerp(len,1.15*base,f);lw=lerp(lw,2*base,f);
    alpha=lerp(alpha,s.free?0:.36*(1-1.1*abs(v)),f);
  }
  if(x< -30||x>W+30||y<0||y>H+25||alpha<.009) continue;
  pen.strokeStyle=s.color;pen.globalAlpha=clamp(alpha*global);pen.lineWidth=lw;
  const vx=dx*len*.5,vy=dy*len*.5;
  pen.beginPath();pen.moveTo(x-vx,y-vy);pen.lineTo(x+vx,y+vy);pen.stroke();
 }
 pen.globalAlpha=1;lastPaint=p
}
function frame(now){
 raf=0;
 const dt=Math.min(.05,(now-prev)/1000);prev=now;
 const open=!!document.querySelector('dialog[open]');
 const anim=running&&!open&&!document.hidden;
 if(anim)t+=dt;
 const diff=goal-progress;
 progress=(!anim||abs(diff)<.00046)?goal:progress+diff*(1-Math.exp(-dt*21));
 if(lastLayout!==progress)layout(progress);
 pointer.x+=(pointer.tx-pointer.x)*(1-Math.exp(-dt*13));pointer.y+=(pointer.ty-pointer.y)*(1-Math.exp(-dt*13));
 pointer.energy+=(pointer.v-pointer.energy)*(1-Math.exp(-dt*10));
 if(!pointer.down)pointer.v*=Math.exp(-dt*.98);
 if(ripples.length)ripples=ripples.filter(n=>t-n.start<1.45);
 if(progress<.94&&(anim||progress!==lastPaint))draw(progress);
 if(progress>=.94&&lastPaint<.94){draw(1);lastPaint=1}
 if((anim&&progress<.94)||progress!==goal)wake();
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function position(){goal=clamp(scrollY/travel,0,2);wake()}
function updateMotion(){
 toggle.setAttribute('aria-pressed',String(running));$('.motionText').textContent=running?'动效开':'动效关';
 toggle.title=running?'暂停背景动效':'开启背景动效';
 document.documentElement.classList.toggle('still',!running);
 lastLayout=lastPaint=-1;ripples.length=0;pointer.v=pointer.energy=0;
 if(window.onMotionChange)window.onMotionChange(running);wake();
}
toggle.onclick=()=>{running=!running;updateMotion()};
function travelTo(where){window.scrollTo({top:where*travel,behavior:running?'smooth':'instant'});wake()}
$$('[data-top]').forEach(b=>b.onclick=()=>travelTo(0));
below.onclick=$('#toReel').onclick=()=>travelTo(1);
function aim(e){
 if(!running||progress>.76)return;
 if(pointer.energy<.02){pointer.x=e.clientX;pointer.y=e.clientY}
 pointer.tx=e.clientX;pointer.ty=e.clientY;pointer.v=1;wake()
}
stage.addEventListener('pointermove',aim,{passive:true});
field.addEventListener('pointerdown',e=>{
 if(!running)return;
 pointer.down=true;aim(e);ripples.push({start:t,x:e.clientX,y:e.clientY});ripples=ripples.slice(-3)
});
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,()=>{pointer.down=false;pointer.v=.76});
stage.addEventListener('pointerleave',()=>{pointer.v=0;pointer.down=false});
window.addEventListener('resize',size);
window.addEventListener('scroll',position,{passive:true});
window.addEventListener('pageshow',size);document.addEventListener('visibilitychange',wake);
updateMotion();size()
;
const {works:caseList,reel}=window.portfolio;
$('#heading').textContent=window.portfolio.title;
document.title='李洪鑫 · '+window.portfolio.title;
$('#hero p').textContent=window.portfolio.subtitle;
$('#worksLabel').textContent=window.portfolio.selected;
const clips=reel.clips.map(c=>{const w=caseList.find(w=>w.id===c.id);return {work:w,name:w.title,tag:w.category,img:'media/'+w.art,at:c.at}});
const fmt=n=>String(n).padStart(2,'0');
const film=$('#film'),player=$('#player'),scrub=$('#ruler input'),surface=$('#surface');
let byHand=false,paused=false,watching=false,restart=false,nowShowing=-1,ignorePause=false,dragging=false;
let customFull=false,controlTimer;
function cueControls(){
 clearTimeout(controlTimer);
 player.classList.remove('idle');
 if(!film.paused)controlTimer=setTimeout(()=>player.classList.add('idle'),1750);
}
for(const event of ['pointermove','pointerdown','focusin','keydown'])player.addEventListener(event,cueControls);
for(const event of ['playing','pause'])film.addEventListener(event,cueControls);
const clock=s=>fmt(Math.floor(s/60))+':'+fmt(Math.floor(s%60));
scrub.max=reel.seconds;$('#reelEnd').textContent=clock(reel.seconds);
$('.edition').textContent=clips.length+' 部作品选段 · '+reel.seconds+' 秒';
film.setAttribute('aria-label',reel.seconds+' 秒作品集锦，'+clips.map(c=>c.name).join('、'));
function setIcon(element,id,label){
 element.querySelector('use').setAttribute('href','#'+id);element.title=label;element.setAttribute('aria-label',label);
}
function refresh(){
 const playing=!film.paused;
 player.classList.toggle('playing',playing);
 surface.setAttribute('aria-label',playing?'暂停集锦':'播放集锦');
 setIcon($('#play'),playing?'bars':'triangle',playing?'暂停':'播放');
 setIcon($('#audio'),film.muted?'sound-off':'sound-on',film.muted?'开启声音':'静音');
}
function renderTime(s){
 if(!isFinite(s))return;
 const index=Math.max(0,clips.reduce((ix,c,k)=>s>=c.at?k:ix,0));
 if(index!==nowShowing){
  $('#chapterName').textContent=clips[index].name;
  FolioMetrics.chapter(clips[index].work);
  $('#index').textContent=fmt(index+1)+' / '+fmt(clips.length);
  $$('#strip button').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
  nowShowing=index;
 }
 $('#time').textContent=clock(s);
 $('#ruler').style.setProperty('--progress',(s*100/reel.seconds)+'%');
 if(!dragging)scrub.value=s;
 scrub.setAttribute('aria-valuetext',clips[index].name+'，第 '+Math.floor(s)+' 秒，共 '+reel.seconds+' 秒')
}
function play(){
 if(film.error){film.load()}
 $('#error').hidden=true;
 const res=film.play();
 if(res)res.catch(err=>{if(err.name==='AbortError')return;if(err.name!=='NotAllowedError')$('#error').hidden=false;refresh()});
}
function seek(s){
 try{film.currentTime=s}catch{}
 renderTime(s)
}
function launch(s=0,withSound=true){
 const overlay=$('dialog[open]');if(overlay){restart=false;overlay.close()}
 byHand=true;paused=false;film.muted=!withSound;seek(s);play();travelTo(1);
}
function togglePlay(){
 if(film.paused){paused=false;byHand=true;play()}else{paused=true;film.pause()}
}
function sound(){film.muted=!film.muted;refresh()}
$('#play').onclick=surface.onclick=togglePlay;
$('#start').onclick=$('#bioPlay').onclick=()=>launch();
$('#audio').onclick=sound;
const syncChapter=()=>{if(!dragging)renderTime(film.currentTime)};
for(const event of ['timeupdate','seeking','seeked','loadedmetadata','pause'])film.addEventListener(event,syncChapter);
let clockFrame;
function followFilm(){
 if(film.paused||film.ended)return;
 const time=film.currentTime;
 if(time<clips[nowShowing]?.at||time>=clips[nowShowing+1]?.at)syncChapter();
 clockFrame=requestAnimationFrame(followFilm);
}
film.addEventListener('playing',()=>{cancelAnimationFrame(clockFrame);followFilm()});
film.addEventListener('ended',()=>{if(!running||!film.muted){paused=true;film.pause();refresh()}else{seek(0);play()}});
film.addEventListener('error',()=>{$('#error').hidden=false});
film.addEventListener('canplay',()=>{$('#error').hidden=true});
for(const ev of ['play','pause','playing','volumechange','ended','loadedmetadata'])film.addEventListener(ev,refresh);
scrub.oninput=()=>{dragging=true;seek(+scrub.value)};
scrub.onchange=()=>{dragging=false;renderTime(film.currentTime)};
scrub.onpointercancel=scrub.onblur=()=>{dragging=false};
clips.forEach(({name,tag,img},index)=>{
 const short=document.createElement('button');
 short.type='button';short.title=name;short.setAttribute('aria-label','跳到'+name);
 short.innerHTML='<img alt="" src="'+img+'.webp">';
 short.onclick=()=>{byHand=true;paused=false;seek(clips[index].at);play()};
 $('#strip').appendChild(short);
 const row=document.createElement('button');
 row.innerHTML='<img src="'+img+'.webp" alt=""><span><strong>'+name+'</strong><small>'+tag+' · '+clock(clips[index].at)+'</small></span><svg><use href="#triangle"/></svg>';
 row.setAttribute('aria-label','从'+name+'开始播放集锦');
 row.onclick=()=>launch(clips[index].at,second?!film.muted:true);
 $('#picks').appendChild(row);
});
window.onReelScroll=p=>{
 if(p>1.47){
   if(watching){watching=false;film.pause();film.muted=true;paused=byHand=false}
   return
 }
 if(p>.66&&!watching){
   watching=true;
   if(!byHand&&!paused&&running&&!$('dialog[open]')){film.muted=true;play()}
 }
 if(p<.35&&(watching||(byHand&&goal<.35&&p>goal))){
   watching=false;byHand=paused=false;film.pause();film.muted=true;seek(0);
 }
};
window.onMotionChange=motion=>{
 if(!watching||paused||byHand)return;
 motion?play():film.pause();
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){ignorePause=!film.paused;film.pause()}
 else if(ignorePause&&watching&&!paused&&!$('dialog[open]')){ignorePause=false;play()}
});
$$('[data-show]').forEach(b=>b.onclick=()=>{
 restart=!film.paused;film.pause();
 $('#'+b.dataset.show).showModal();
});
$$('#info,#chapters').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 d.addEventListener('close',()=>{if(restart&&watching&&!paused)play();restart=false;wake()})
});
const full=()=>!!document.fullscreenElement||customFull;
function fullscreenIcon(){setIcon($('#expand'),full()?'shrink':'enlarge',full()?'退出全屏':'全屏')}
function pseudo(){
 if(!customFull){
   document.body.appendChild(player);player.classList.add('pseudo');customFull=true;document.documentElement.style.overflow='hidden'
 }else{
   cinema.prepend(player);player.classList.remove('pseudo');customFull=false;document.documentElement.style.overflow=''
 }
 fullscreenIcon();$('#expand').focus({preventScroll:true})
}
async function expand(){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(customFull)return pseudo();
 try{
   if(player.requestFullscreen&&document.fullscreenEnabled)await player.requestFullscreen();
   else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
   else pseudo()
 }catch{pseudo()}
}
document.addEventListener('fullscreenchange',fullscreenIcon);$('#expand').onclick=expand;
document.addEventListener('keydown',e=>{
 if($('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='Escape'&&customFull){pseudo();return}
 if(progress<.6||progress>1.45||e.target===scrub)return;
 if(e.code==='Space'&&(!e.target.closest('button')||e.target.closest('button')?.closest('#hero'))){e.preventDefault();togglePlay()}
 if(e.code==='KeyM')sound();
 if(e.code==='KeyF')expand();
 if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();seek(clamp(film.currentTime+(e.code==='ArrowLeft'?-2:2),0,reel.seconds))}
});
renderTime(0);refresh();window.onReelScroll(progress)
;
(()=>{
'use strict';
const works=caseList,soundSamples=window.portfolio.waves;
const track=$('#track'), gallery=$('#gallery'), detail=$('#work'), page=$('#casePage'), pin=$('#pinned'), feature=$('#feature'), video=$('#sourceVideo'), range=$('#caseSeek');
const N=works.length, wrap=i=>(i%N+N)%N, diff=(i,c)=>wrap(i-c+N/2)-N/2;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const dur=w=>'<span class="duration"><i>'+icon('triangle')+'</i>'+clock(w.length)+'</span>';
const count=i=>fmt(i+1)+' <i>/</i> '+fmt(N);
const path=(w,ext='.webp')=>'media/'+w.art+ext;
const handset=()=>matchMedia('(max-width:800px) and (min-height:561px), (max-aspect-ratio:9/10) and (min-height:561px)').matches;
const move=(el,frames,duration=500,delay=0)=>{if(!running||!el.animate)return;return el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.76,.22,1)'})};
const appear=(el,delay=0,dy=12)=>move(el,[{opacity:0,translate:'0 '+dy+'px'},{opacity:1,translate:'0 0'}],480,delay);
let index=0,center=0,target=0,g=0,cw=0,ch=0,gap=16,step=0,pan=0,tween=0,lastTick=0,drag=null,suppressClick=false,auto=-1,loopTimer,lockUntil=0;
let detailIndex=0, wave=[],caseFrame=0;
const populateFacts=FolioMetrics.facts;
const slides=works.map((w,i)=>{
 const b=document.createElement('button');b.className='slide';b.style.setProperty('--focus',w.focal+'%');
 b.innerHTML='<img draggable="false" src="'+path(w)+'" alt=""><video muted playsinline preload="none" controlslist="nodownload" aria-hidden="true"></video>'+dur(w);
 const v=b.querySelector('video');v.muted=true;v.setAttribute('disablepictureinpicture','');
 v.onplaying=()=>{if(auto===i)v.classList.add('ready');else v.pause()};
 v.onended=()=>{v.classList.remove('ready');if(auto===i)schedule(i,5700)};
 b.onclick=e=>{if(suppressClick&&e.detail)return;if(index===i)openCase(i,b);else select(diff(i,index))};
 track.append(b);
 const dot=document.createElement('button');dot.setAttribute('aria-label','选择'+w.title);dot.onclick=()=>select(diff(i,index));
 $('.indicator').append(dot);
 return b
});
const dots=$$('.indicator button');
function schedule(i,delay){
 clearTimeout(loopTimer);
 loopTimer=setTimeout(()=>{
   if(auto!==i)return;
   const v=slides[i].querySelector('video');
   if(!v.hasAttribute('src'))v.src=path(works[i],'-loop.mp4');
   v.muted=true;v.play().catch(()=>v.classList.remove('ready'))
 },delay)
}
function preview(){
 const eligible=!stage.inert&&g>.87&&!document.hidden&&!$('dialog[open]')&&running&&Math.abs(center-target)<.065&&!drag;
 const next=eligible?index:-1;
 if(next===auto)return;
 if(auto!==-1){const v=slides[auto].querySelector('video');v.pause();v.classList.remove('ready');if(v.readyState>=1)v.currentTime=0}
 clearTimeout(loopTimer);auto=next;if(next!==-1)schedule(next,1750)
}
function captions(animate=true){
 const w=works[index];
 $('#ordinal').innerHTML=count(index);
 $('#workName').textContent=w.title;$('#workTag').textContent=w.line;
 populateFacts($('#galResults'),w,false);
 slides.forEach((b,i)=>{
   b.setAttribute('aria-label',index===i?'打开'+works[i].title+'案例':'切换至'+works[i].title);
   b.setAttribute('aria-current',i===index);dots[i].setAttribute('aria-current',i===index)
 });
 if(animate){appear($('#workTag'),15);appear($('#galResults'),55)}
}
function place(){
 if(!cw||!g)return;
 const open=smooth(.42,1,g);
 const pos=center+pan;
 slides.forEach((b,i)=>{
   const offset=diff(i,pos),d=Math.abs(offset),side=Math.min(1,d),scale=1-.128*side;
   const visible=d<1.52;
   b.style.visibility=visible?'visible':'hidden';b.tabIndex=visible?0:-1;
   if(!visible)return;
   const x=offset*step+Math.sign(offset)*side*(1-open)*W*.24;
   b.style.transform='translate3d('+x+'px,0,0) scale('+(scale*(1-(1-open)*.042))+')';
   b.style.opacity=(1-smooth(1.04,1.52,d))*lerp(smooth(.41,.69,g),open,side);
   b.style.zIndex=d<.5?2:1;
   const img=b.firstElementChild;
   const sliver=(W-cw-2*gap)/2/.872;
   const inset=Math.min(cw*.76,Math.max(0,cw-sliver*1.23))*smooth(.01,1,side);
   img.style.width=(cw-inset)+'px';img.style.left=(offset>0?0:inset)+'px';
   const iw=cw-inset,subject=works[i].focal/100;
   const rendered=Math.max(iw,ch*16/9);
   const middle=offset>0?sliver*.5:iw-sliver*.5;
   const toEdge=clamp((rendered*subject-middle)/Math.max(rendered-iw,1));
   img.style.objectPosition=lerp(subject,toEdge,smooth(.3,1,d))*100+'% 22%';
   const video=b.querySelector('video');video.style.visibility=d<.13?'visible':'hidden'
 })
}
function slideFrame(timestamp){
 const dt=Math.min(60,timestamp-lastTick||16);lastTick=timestamp;tween=0;
 if(!running||Math.abs(center-target)<.0015)center=target;
 else center=lerp(center,target,1-Math.exp(-dt*.0106));
 place();preview();
 if(center!==target)tween=requestAnimationFrame(slideFrame)
}
function select(n,jump=false){
 if(drag)return;
 target+=n;index=wrap(target);
 if(jump||!running)center=target;
 cancelAnimationFrame(tween);tween=0;pan=0;lastTick=performance.now();
 captions(!jump);preview();place();
 if(center!==target)tween=requestAnimationFrame(slideFrame)
}
function measure(){
 cw=$('#measure').offsetWidth;ch=$('#measure').offsetHeight;gap=clamp(W*.011,12,26);
 if(handset())gap=W*.02;
 step=.936*cw+gap
}
window.galleryLayout=f=>{
 const prevG=g;g=f;
 if(g===0&&prevG===0)return;
 gallery.style.visibility=g>.38?'visible':'hidden';
 gallery.inert=g<.65;
 if(!g){preview();return}
 if(!cw||prevG===0)measure();
 const parts=smooth(.54,.96,g);
 for(const [el,s] of [[$('.galHead'),-1],[$('#galInfo'),1],[$('.indicator'),1]]){
  el.style.opacity=parts;el.style.transform='translateY('+(1-parts)*s*32+'px)'
 }
 if(g>.98&&prevG<=.98)lockUntil=performance.now()+390;
 place();preview();
 return {w:cw,y:track.getBoundingClientRect().top}
};
$('#browse').onclick=$('#toGallery').onclick=()=>travelTo(2);
$('#next').onclick=()=>select(1);$('#prev').onclick=()=>select(-1);
for(const button of [$('#prev'),$('#next')]){
 let tap=null;
 button.addEventListener('touchstart',e=>{
   const t=e.touches[0];
   tap=e.touches.length===1?{id:t.identifier,x:t.clientX,y:t.clientY,at:e.timeStamp}:null;
 },{passive:true});
 button.addEventListener('touchmove',e=>{
   const t=e.touches[0];
   if(tap&&(e.touches.length!==1||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>10))tap=null;
 },{passive:true});
 button.addEventListener('touchcancel',()=>{tap=null},{passive:true});
 button.addEventListener('touchend',e=>{
   const start=tap,t=e.changedTouches[0];tap=null;
   if(!start||!e.cancelable||e.touches.length||t.identifier!==start.id||e.timeStamp-start.at>500)return;
   if(Math.hypot(t.clientX-start.x,t.clientY-start.y)>10||!button.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
   e.preventDefault();button.click();
 },{passive:false});
}
$('#readCase').onclick=()=>openCase(index,slides[index]);
const canBrowse=()=>!stage.inert&&!$('dialog[open]')&&g>.72;
track.addEventListener('pointerdown',e=>{
 if(!canBrowse()||e.button!==0||!e.isPrimary)return;
 suppressClick=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,start:performance.now(),active:false};preview()
});
window.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.active){
   if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=null;preview();return}
   if(Math.abs(dx)<7)return;
   drag.active=suppressClick=true;track.classList.add('grabbed');
   cancelAnimationFrame(tween);tween=0;
   try{track.setPointerCapture(drag.id)}catch{}
 }
 pan=clamp(-dx/step,-1,1);place()
},{passive:true});
function stopPan(e){
 if(!drag||drag.id!==e.pointerId)return;
 const dx=drag.x-e.clientX;
 const change=e.type==='pointerup'&&(Math.abs(dx)>Math.min(84,.17*cw)||(performance.now()-drag.start<315&&Math.abs(dx)>26));
 const active=drag.active;drag=null;track.classList.remove('grabbed');
 if(active){center+=pan;pan=0;select(change?Math.sign(dx):0)}
 else preview();
 setTimeout(()=>suppressClick=false,120)
}
window.addEventListener('pointerup',stopPan);
window.addEventListener('pointercancel',stopPan);
let finishTransition;
window.addEventListener('scroll',()=>{
 clearTimeout(finishTransition);
 if(!running||$('dialog[open]'))return;
 const pos=scrollY/travel;
 if(pos>1.35&&pos<1.94){
  finishTransition=setTimeout(()=>{
    if(!$('dialog[open]')&&!drag&&Math.abs(scrollY/travel-pos)<.01)travelTo(pos>1.51?2:1)
  },360)
 }
},{passive:true});
let accumulation=0,lastWheel=0;
window.addEventListener('wheel',e=>{
 if(!canBrowse()||drag||e.ctrlKey||e.metaKey||g<.98)return;
 const sideways=Math.abs(e.deltaX)>Math.abs(e.deltaY),d=(sideways?e.deltaX:e.deltaY)*(e.deltaMode?24:1);
 if(!d)return;
 if(!sideways&&d>0&&scrollY+innerHeight<document.documentElement.scrollHeight-1)return;
 if(!sideways&&d<0&&(!track.contains(e.target)||index===0))return;
 if(e.cancelable)e.preventDefault();
 const now=performance.now();
 if(now<lockUntil){lastWheel=now;return}
 if(now-lastWheel>150||Math.sign(accumulation)!==Math.sign(d))accumulation=0;
 lastWheel=now;accumulation+=d;
 if(Math.abs(accumulation)>34){select(Math.sign(accumulation));accumulation=0;lockUntil=now+470}
},{passive:false});
if('scrollRestoration' in history)history.scrollRestoration='manual';
function back(){
 if(history.state?.view==='case')history.back();
 else if(detail.open)closeCase();
}
$('#caseClose').onclick=$('#endBack').onclick=back;
detail.oncancel=e=>{e.preventDefault();back()};
function openCase(i,origin,skipAnimation=false,push=true){
 const rect=origin?.getBoundingClientRect();
 if(index!==i||Math.abs(target-center)>.01)select(diff(i,index),true);
 if(!detail.open)detail.showModal();
 preview();film.pause();
 showWork(i,!!rect&&!skipAnimation);
 if(push)history.pushState({view:'case',i},'','#'+works[i].id);
 if(rect&&!skipAnimation){
  const here=feature.getBoundingClientRect();
  move(feature,[{transform:'translate('+(rect.x-here.x)+'px,'+(rect.y-here.y)+'px) scale('+(rect.width/here.width)+','+(rect.height/here.height)+')',borderRadius:'30px'},{transform:'translate(0,0) scale(1,1)',borderRadius:'0px'}],560);
  move($('#keyArt'),[{width:'100%'},{width:$('#keyArt').style.width}],550);
  appear($('#shade'),145,0)
 }
}
function closeCase(){
 clearTimeout(settleTimer);hidePlayer();detail.close();
 window.scrollTo({top:travel*2,left:0,behavior:'instant'});
 if(g>.7){slides[index].focus({preventScroll:true});lockUntil=performance.now()+240}
 preview()
}
function switchCase(direction){
 const next=wrap(detailIndex+direction);select(diff(next,index),true);showWork(next,false);
 move(feature,[{opacity:.35,translate:direction*22+'px 0'},{opacity:1,translate:'0 0'}],370);
 history.replaceState({view:'case',i:next},'','#'+works[next].id)
}
$('#caseNext').onclick=$('#endNext').onclick=()=>switchCase(1);$('#casePrev').onclick=()=>switchCase(-1);
window.addEventListener('popstate',e=>{
 $('#metricsDialog').close();
 const state=e.state;
 if(state?.view==='case'&&works[state.i])openCase(state.i,null,true,false);
 else if(detail.open)closeCase();
});
function showWork(i,entering){
 video.pause();video.hidden=true;$('#hideVideo').hidden=true;$('#badFilm').hidden=true;
 for(const el of [feature,$('#keyArt'),$('#shade'),$('#caseText'),$('#caseProps')])el.getAnimations().forEach(a=>a.cancel());
 clearTimeout(settleTimer);lastScrollQ=0;page.scrollTo({top:0,behavior:'instant'});page.focus({preventScroll:true});
 detailIndex=i;const w=works[i];
 $('#caseCount').innerHTML=count(i);$('#caseTitle').textContent=w.title;$('#caseLine').textContent=w.line;
 $('#category').innerHTML='<span>'+fmt(i+1)+' &nbsp;/&nbsp; '+fmt(N)+'</span>'+w.category;
 $('#watch span').textContent=clock(w.length);
 $('#ambient').style.backgroundImage='url('+path(w)+')';$('#ambient').style.backgroundColor=w.hue;
 $('#keyArt img').src=path(w);
 $('#caseClose span').textContent=$('#endBack span').textContent='返回画廊';
 $('#endNext').innerHTML='下一部 · '+works[wrap(i+1)].title+icon('chev');
 populateFacts($('#caseResults'),w,true);
 video.poster=path(w);video.src=path(w,'.mp4');video.setAttribute('aria-label',w.title+'完整广告');video.load();range.max=w.length;range.value=0;
 $('#levels').innerHTML=soundSamples[w.id].map((a,k)=>'<i style="height:'+Math.max(7,a)+'%;--tone:hsl('+(225+Math.min(145,k*3.55))+'deg 90% 65%)"></i>').join('');
 wave=$$('#levels i');progressAudio(0);
 $('#markers').replaceChildren();
 w.shots.forEach(([sec,name,copy],k)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<span class="stillBox"><img src="'+path(w,'-'+k+'.webp')+'" alt=""><time>'+clock(sec)+'</time></span><strong>'+name+'</strong><small>'+copy+'</small>';
  btn.setAttribute('aria-label',name+'，从第 '+Math.floor(sec)+' 秒播放');btn.onclick=()=>jumpTo(k);$('#markers').append(btn)
 });
 $('#review').innerHTML='<b>'+w.review+'</b><div><p>'+w.copy+'</p>'+'</div>';
 $('#showMetrics').onclick=()=>{video.pause();FolioMetrics.open(w)};
 renderCase();appear($('#caseText'),entering?220:70,18);appear($('#caseProps'),entering?280:120,12)
}
function wideTitle(){return works[detailIndex].title.length>4}
function renderCase(){
 caseFrame=0;if(!detail.open)return;
 const height=pin.clientHeight,width=pin.clientWidth,phone=handset(),v=page.scrollTop/height;
 const q=running?smooth(.035,.93,v):+(v>.5);
 const visible=video.hidden,originalTop=phone?.8:.78,wide=width/height>2.45;
 let endWidth=phone?.90:.562;
 let endH=Math.min(width*endWidth*9/16,height*(phone?.41:.672));
 let endY=phone?.027*height:(height*.78-endH)/2;
 if(!phone&&wide)endWidth=endH*16/9/width;
 const left=phone?.05:1-.047-endWidth;
 const f=feature.style;
 f.width=lerp(1,endWidth,q)*100+'%';f.left=left*q*100+'%';
 f.top=endY*q+'px';f.height=lerp(height*originalTop,endH,q)+'px';f.borderRadius=q*clamp(width*.015,14,30)+'px';
 const img=$('#keyArt'),text=$('#caseText'),listen=$('#listen'),intro=$('#firstActs'),props=$('#caseProps');
 const read=smooth(.53,.90,q);
 const artWidth=72;
 img.style.width=lerp(phone?100:artWidth,100,q)+'%';img.style.setProperty('--join',(phone?0:23)*(1-q)+'%');
 img.firstElementChild.style.objectPosition=phone?(works[detailIndex].focal+'% 28%'):'50% '+lerp(24,50,q)+'%';
 $('#shade').style.background=phone?'linear-gradient(0deg,rgba(9,6,17,.89),rgba(9,4,16,.58) 34%,transparent 76%)':'';
 $('#shade').style.opacity=(1-smooth(.02,.85,q))*(visible?1:0);
 $('#playArt span').style.opacity=read*.94;
 $('#playArt').inert=!visible;
 const propY=lerp(originalTop,phone?.835:.78,q);
 props.style.top=propY*100+'%';props.style.height=(1-propY)*100+'%';
 props.style.setProperty('--line-alpha',read);
 const textY=phone?lerp(.59*height,(endH+endY+.835*height)*.5-17,q):lerp(.39*height,.348*height,q);
 text.style.top=textY+'px';text.style.left=lerp(phone?6:7,phone?5:4.55,q)+'%';text.style.width=phone?'89.5%':lerp(42,31.8,q)+'%';
 const ink=1-smooth(.34,.64,q),amt=Math.round(18+ink*237);
 text.style.color='rgb('+amt+','+amt+','+(amt+2)+')';
 text.style.opacity=visible?1-smooth(.06,.34,q)+smooth(.64,.91,q):read;
 text.inert=!visible&&read<.7;
 $('#category').style.setProperty('--line',read*2.6+'em');$('#category').style.setProperty('--rule',read);
 $('#caseTitle').style.fontWeight=500+read*115;
 $('#caseLine').style.color='rgba('+amt+','+amt+','+amt+','+(1-.26*read)+')';
 if(wideTitle()){
  $('#caseTitle').style.fontSize=phone?'min(10.2vw,7svh)':'min(5.65vw,10svh)';
  $('#caseLine').style.fontSize=phone?'min(4vw,2.8svh)':'min(1.55vw,3svh)';
 }else{$('#caseTitle').style.fontSize='';$('#caseLine').style.fontSize=''}
 intro.style.opacity=1-smooth(0,.28,q);intro.inert=q>.18||!visible;
 listen.style.opacity=read;listen.inert=read<.58;
}
function queueCase(){if(detail.open&&!caseFrame)caseFrame=requestAnimationFrame(renderCase)}
let settleTimer,lastScrollQ=0;
page.addEventListener('scroll',()=>{
 queueCase();clearTimeout(settleTimer);
 if(!running||!detail.open)return;
 const u=page.scrollTop/pin.clientHeight;
 const direction=u-lastScrollQ;lastScrollQ=u;
 if(u>.08&&u<.94)settleTimer=setTimeout(()=>{
   if(!detail.open||Math.abs(u-page.scrollTop/pin.clientHeight)>.015)return;
   movePage(direction>0?1:0)
 },285);
},{passive:true});
function movePage(depth,instant=false){page.scrollTo({top:pin.clientHeight*depth,behavior:instant||!running?'instant':'smooth'})}
$('#toStory').onclick=()=>movePage(1);
$('#readMore').onclick=()=>movePage(1.94);
function progressAudio(t){
 if(!detail.open)return;
 const seconds=works[detailIndex].length;
 const where=clamp(t/seconds);
 range.value=t;range.setAttribute('aria-valuetext',clock(t)+'，全长'+clock(seconds));
 $('#duration').textContent=t>0?clock(t):clock(seconds);
 setIcon($('#listenPlay'),video.paused?'triangle':'bars',video.paused?'播放全片':'暂停全片');
 wave.forEach((b,i)=>b.classList.toggle('lit',i<wave.length*(where||.27)))
}
function startVideo(at){
 $('#badFilm').hidden=true;if(video.error)video.load();
 video.hidden=false;$('#hideVideo').hidden=false;
 if(Number.isFinite(at))video.currentTime=at;
 else if(video.ended)video.currentTime=0;
 renderCase();
 video.play().catch(err=>{if(err.name==='NotSupportedError')$('#badFilm').hidden=false})
}
function hidePlayer(){
 video.pause();video.hidden=true;$('#hideVideo').hidden=true;$('#badFilm').hidden=true;renderCase()
}
function jumpTo(n){movePage(1,true);startVideo(works[detailIndex].shots[n][0])}
$('#hideVideo').onclick=hidePlayer;
$('#watch').onclick=$('#playArt').onclick=()=>startVideo(0);
$('#listenPlay').onclick=()=>video.paused?startVideo():video.pause();
range.oninput=()=>{
 const sec=Number(range.value);
 if(video.hidden)startVideo(sec);else video.currentTime=sec;
 progressAudio(sec)
};
for(const ev of ['play','pause','timeupdate','ended','loadedmetadata','seeked'])video.addEventListener(ev,()=>progressAudio(video.currentTime));
video.addEventListener('error',()=>{if(!video.hidden)$('#badFilm').hidden=false});
window.addEventListener('keydown',e=>{
 if($('#metricsDialog').open||e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.target.matches('input,video'))return;
 if(detail.open){
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();switchCase(e.key==='ArrowRight'?1:-1)}
   if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();$('#listenPlay').click()}
 }else if(canBrowse()){
   if(['ArrowLeft','ArrowRight'].includes(e.key)){select(e.key==='ArrowLeft'?-1:1);e.preventDefault()}
   else if(e.key==='Enter'&&!e.target.closest('button')){openCase(index,slides[index]);e.preventDefault()}
 }
});
window.addEventListener('resize',()=>{measure();place();queueCase()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();preview()});
new MutationObserver(preview).observe(stage,{attributes:true,attributeFilter:['inert']});
new MutationObserver(preview).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
const existingMotion=window.onMotionChange;
window.onMotionChange=motion=>{existingMotion(motion);preview();queueCase()};
captions(false);measure();size();
const route=location.hash.slice(1);
if(works.some(w=>w.id===route)){
 const ix=works.findIndex(w=>w.id===route);
 const restore=history.state?.view==='case' && history.state.i===ix;
 if(!restore)history.replaceState(null,'',location.pathname+location.search);
 window.scrollTo({top:travel*2,behavior:'instant'});
 openCase(ix,null,true,!restore);
}
})();
