(() => {
 'use strict';
 const projects = [
   {
     id:'image', label:'批量生图', name:'批量生图工作台',
     alt:'创意自动化工作室全貌，左侧人物三视图和右侧场景母版分别审核',
     summary:'先确认人物和场景，再成组生成广告镜头。',
     heading:'一组参考图，两个广告镜头。',
     intro:'我把人物和场景分开审核，确认后再用同一组参考图生成开场和回场。',
     selector:'选择场景', views:[
       {
         name:'咖啡店', files:['set-a-1.webp','set-a-2.webp','set-a-3.webp','set-a-4.webp'],
         shots:['开场 · 读不出旅行照片','回场 · 找回照片'],
         note:'人物和场景取自历史素材，两个镜头为展示重制。'
       },
       {
         name:'电脑桌', files:['set-b-1.webp','set-b-2.webp','set-b-3.webp','set-b-4.webp'],
         shots:['开场 · 系统盘快满了','回场 · 空间充足'],
         note:'场景取自历史素材，人物和两个镜头为展示重制。'
       }
     ]
   },
   {
     id:'voice', label:'产品演示', name:'变声器广告演示前端',
     alt:'为录制变声器广告搭建的网页前端，展示首排音色和右侧调节面板',
     summary:'为录制广告，我重新搭了一版变声器界面。',
     heading:'为了拍这段广告，我搭了一个网页。',
     intro:'我独立搭建演示网页，重新排列出镜音色，把点击、切换和调参排进时间轴。操作能跟上旁白，也减少了反复录制。',
     selector:'切换变声器界面', views:[
       {
         name:'我搭的广告前端', file:'demo-panel.webp', movie:'motion.mp4',
         alt:'我搭的广告前端，移除横幅，首排为出镜音色，右侧保留调节面板',
         note:'我去掉了活动横幅，把要演示的音色提到首排，保留右侧调节面板。'
       },
       {
         name:'原版客户端', file:'client-panel.webp',
         alt:'EaseUS VoiceWave 原版客户端，顶部有活动横幅，下面为音色分类和调节面板',
         note:'原版客户端保留了活动横幅、音色分类和完整的调节面板。'
       }
     ]
   },
   {
     id:'cost', label:'报表整理', name:'广告报表整理工具',
     alt:'广告报表整理工具，Google、Google-HK、Bing 和 Yahoo 四个来源的示例数据',
     summary:'把多平台报表整理成公司日报需要的格式。',
     heading:'多份报表，一次粘贴。',
     intro:'我把下载好的报表一起导入，核对账户、日期和币种，再把五列成本明细粘贴到公司日报。',
     selector:'查看报表步骤', views:[
       {
         name:'导入与整理', file:'step-1.webp', phone:'step-1-narrow.webp',
         alt:'界面复原 · 示例数据。导入 Google、Google-HK、Bing 和 Yahoo 的四份文件，核对账户、日期与币种，按平台、天、广告系列、费用、转化价值列出八条明细',
         note:'工具把不同格式的成本明细整理为五列，复制时不带表头。'
       },
       {
         name:'粘贴到公司日报', file:'step-2.webp', phone:'step-2-narrow.webp',
         alt:'界面复原 · 示例数据。成本原始表中绿色选区 A2 到 E9 为八行五列，表头、F 列产品和 G 列语言在选区外',
         note:'我从「成本原始表」的 A 列开始粘贴，保留右侧的产品和语言两列。'
       }
     ]
   }
 ];
 const root = $('#tools'), intro = $('.tools-home'), detail = $('.tools-detail');
 const arc = $('.tools-arc'), tabs = $('.tools-tabs'), media = $('#projectMedia');
 const zoom = $('#toolZoom');
 const about = $('#about'), aboutLink = $('#top [data-show="info"]');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const motion = () => running && !reduced.matches;
 const wrap = n => (n + projects.length) % projects.length;
 const el = (tag,cls='',text='') => {
   const node=document.createElement(tag);
   if(cls) node.className=cls;
   if(text) node.textContent=text;
   return node;
 };
 function button(cls,text,action) {
   const b=el('button',cls,text);
   b.type='button';
   b.onclick=action;
   return b;
 }
 const focus = node => node?.focus({preventScroll:true});
 const go = (y,animate=false) => window.scrollTo({top:y,behavior:animate && motion()?'smooth':'instant'});
 const topOf = node => node.getBoundingClientRect().top + scrollY;
 const base = location.pathname + location.search;
 const anchor = id => '#tools' + (id?'/'+id:'');
 let index=0, option=0, player=null, origin=null, scrollOffset=0;
 let zoomTrigger, closing=false, afterBack=null, lastWidth=innerWidth, lastTop=0;
 const nav=button('nav-item','创意工具',() => leave(() => go(topOf(root),true)));
 nav.id='toTools';
 aboutLink.before(nav);
 const pages=$$('#top .nav-item');
 const pageNo=el('span','tools-page');
 pageNo.setAttribute('aria-hidden','true');
 $('#top nav').append(pageNo);
 const bio=el('div');
 for(const n of $$('#info .sheet > :is(img,h2,p,#bioPlay)')){
   const item=n.cloneNode(true);
   item.removeAttribute('id');
   if(item.tagName==='BUTTON') item.onclick=()=>leave(()=>travelTo(1));
   bio.append(item);
 }
 about.append(bio);
 function setPage(current){
   pages.forEach((node,i)=>{
     if(node.classList.contains('current')===(current===i)) return;
     node.classList.toggle('current',current===i);
     if(current===i) node.setAttribute('aria-current','page');
     else node.removeAttribute('aria-current');
   });
   const label=fmt(current+1)+' / 04';
   if(pageNo.textContent!==label)pageNo.textContent=label;
 }
 function positionChanged(){
   if(innerWidth!==lastWidth){
     if(stage.inert && !detail.hidden)go(topOf(root)-Math.max(-detail.clientHeight*.55,Math.min(0,lastTop)));
     else if(stage.inert && !aboutLink.classList.contains('current'))go(topOf(root));
     lastWidth=innerWidth;
   }
   const y=root.getBoundingClientRect().top, end=about.getBoundingClientRect().top;
   lastTop=y;
   const away=y<innerHeight*.5;
   if(stage.inert!==away) stage.inert=away;
   if(detail.hidden&&!$('dialog[open]')&&!closing&&!history.state?.view&&!history.state?.panel){
     if(Math.abs(y)<2&&location.hash!=='#tools')history.replaceState({panel:'overview',index},'',anchor());
     if(end<=innerHeight*.5&&location.hash!=='#about')history.replaceState({at:3},'','#about');
     if(!away&&location.hash==='#about')history.replaceState(null,'',base);
   }
   if(detail.hidden&&!closing&&!history.state?.view&&!history.state?.panel&&Math.abs(scrollY-travel)<2&&history.state?.at!==1){
     history.replaceState({at:1},'',base);
   }
   const current=end<innerHeight*.5 || $('#info').open?3:away?2:progress>.5?1:0;
   setPage(current);
   $('#top').classList.toggle('over-tools',away);
   if(!away || current===3)stillOnLeave();
   if(!closing && !detail.hidden && !zoom.open && (y>=innerHeight-1 || end<=1)){
     const fromBelow=end<=1, offset=fromBelow?end:y;
     leave(()=>go(topOf(fromBelow?about:root)-offset),false);
   } else if(detail.hidden && history.state?.panel==='overview' && (y>=innerHeight || end<=1)){
     history.replaceState(null,'',base);
   }
 }
 new MutationObserver(()=>{
   const i=pages.findIndex(n=>n.classList.contains('current'));
   if(i>=0) pageNo.textContent=fmt(i+1)+' / 04';
 }).observe($('#top nav'),{subtree:true,attributes:true,attributeFilter:['class']});
 window.addEventListener('scroll',positionChanged,{passive:true});
 window.addEventListener('resize',positionChanged);
 window.addEventListener('pageshow',positionChanged);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stillOnLeave()});
 window.addEventListener('pagehide',stillOnLeave);
 for(const b of $$('#top [data-top],#toGallery,#top [data-show="info"]')){
   const original=b.onclick;
   b.onclick=()=> {
     const inline=b===aboutLink && stage.inert;
     leave(inline?()=>go(topOf(about),true):original);
   };
 }
 $('#info').addEventListener('close',positionChanged);
 aboutLink.addEventListener('click',()=>{if($('#info').open)setPage(3)});
 function leave(action,reset=true){
   if(closing) return;
   const done=()=>{
     if(history.state?.panel) history.replaceState(null,'',base);
     if(reset) go(topOf(root));
     action();
   };
   if(!detail.hidden){
     afterBack=done;
     back();
   }else{
     if(history.state?.panel) history.replaceState(null,'',base);
     action();
   }
 }
 const options=projects.map((p,i)=>{
   const tab=button('',p.label,()=>select(i));
   tabs.append(tab);
   const card=button('tools-card','',event=>{
     if(event.detail && skipClick) return;
     if(i===index) openProject(card);
     else select(i);
   });
   const load=()=>{if(!card.querySelector('picture'))card.append(picture(['panel-a.webp','panel-b.webp','panel-c.webp'][i],p.alt,p.id==='cost'?'panel-c-narrow.webp':null))};
   const io=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){io.disconnect();load()}},{rootMargin:'160px 0px'});
   io.observe(root);
   card.dataset.project=p.id;
   arc.append(card);
   return {tab,card};
 });
 function select(next,instant=false){
   index=wrap(next);
   const p=projects[index];
   for(const [i,{tab,card}] of options.entries()){
     const side=['center','right','left'][wrap(i-index)];
     const old=card.dataset.side;
     if(old!==side){
       card.getAnimations().filter(a=>!a.transitionProperty).forEach(a=>a.cancel());
       card.dataset.side=side;
       if(old && old!=='center' && side!=='center' && !instant && motion()){
         card.animate([{opacity:.7,zIndex:0,transform:'translateX('+(old==='right'?95:-95)+'%) scale(.72)'},
           {opacity:0,offset:.18},{opacity:0,offset:.65},{opacity:1,zIndex:0}],
           {duration:410,easing:'ease-in-out'});
       }
     }
     tab.setAttribute('aria-pressed',String(i===index));
     card.setAttribute('aria-label',(i===index?'查看项目详情，':'切换至')+projects[i].name);
   }
   $('.tools-caption h3').textContent=p.name;
   $('.tools-caption p').textContent=p.summary;
   if(detail.hidden && history.state?.panel==='overview') history.replaceState({panel:'overview',index},'',anchor());
 }
 $('#projectOpen').onclick=()=>openProject($('#projectOpen'));
 let swipe=null,skipClick=false;
 arc.addEventListener('pointerdown',e=>{
   if(!e.isPrimary || e.button!==0) return;
   swipe={x:e.clientX,y:e.clientY,id:e.pointerId};skipClick=false;
 });
 arc.addEventListener('pointermove',e=>{
   if(swipe?.id!==e.pointerId)return;
   if(Math.abs(e.clientX-swipe.x)>12 && !arc.hasPointerCapture(swipe.id)){
     arc.setPointerCapture(swipe.id);skipClick=true;
   }
 });
 arc.addEventListener('pointercancel',()=>swipe=null);
 arc.addEventListener('pointerup',e=>{
   if(swipe?.id!==e.pointerId)return;
   const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
   if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)*1.35){
     skipClick=true;
     select(index-Math.sign(dx));
   }
 });
 function arrows(group,move){
   group.addEventListener('keydown',e=>{
     if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();e.stopPropagation();move(e.key==='ArrowRight'?1:-1);
   });
 }
 arrows(intro,dir=>{
   const inArc=arc.contains(document.activeElement);
   select(index+dir);
   focus(inArc?options[index].card:options[index].tab);
 });
 function changeMotion(){if(!motion()) options.forEach(({card})=>card.getAnimations().forEach(a=>a.cancel()))}
 reduced.addEventListener('change',changeMotion);
 toggle.addEventListener('click',changeMotion);
 function segmented(p){
   const group=el('div','tools-choice');
   group.setAttribute('role','group');
   group.setAttribute('aria-label',p.selector);
   p.views.forEach(({name},i)=>{
     const b=button('',name,()=>{
       if(option===i)return;
       option=i;
       renderMedia();
       focus($('.tools-choice button[aria-pressed="true"]'));
       save();
     });
     b.setAttribute('aria-pressed',String(option===i));
     group.append(b);
   });
   arrows(group,d=>group.children[(option+d+p.views.length)%p.views.length].click());
   return group;
 }
 function picture(file,alt,phone){
   const pic=el('picture');
   if(phone){
     const source=el('source');
     source.media='(max-width: 610px)';
     source.srcset='studio/'+phone;
     pic.append(source);
   }
   const img=el('img');
   pic.append(img);
   img.alt=alt;
   img.draggable=false;
   if(file.startsWith('set-')){
     img.dataset.full='studio/'+file;
     img.src='studio/'+file.replace('.webp','-small.webp')
   }else img.src='studio/'+file;
   return pic;
 }
 function artwork(file,alt,phone){
   const b=button('tools-art','',()=>magnify(b));
   b.setAttribute('aria-label','放大查看，'+alt);
   b.append(picture(file,alt,phone));
   return b;
 }
 function studio(view){
   const panel=el('div','tools-studio');
   const head=el('div','studio-head');
   head.append(el('strong','','创意自动化工作室'),el('span','','界面复原 · 流程示例'));
   const board=el('div','studio-board');
   const captions=['人物三视图','场景母版',...view.shots];
   function row(start,label,hint){
     const title=el('div','studio-step',label);
     title.prepend(el('b','',start?'02':'01'));
     title.append(el('span','',hint));
     const pair=el('div',start?'studio-pair':'studio-pair studio-refs');
     for(let i=start;i<start+2;i++){
       const alt=view.name+' · '+captions[i]+(start?'':'，已确认');
       const tile=artwork(view.files[i],alt);
       const caption=el('span','',captions[i]);
       if(!start)caption.append(el('em','','已确认'));
       tile.append(caption);
       pair.append(tile);
     }
     board.append(title,pair);
   }
   row(0,'确认参考图','人物和场景分别审核');
   row(2,'生成广告镜头','沿用同一组参考图');
   panel.append(head,board);
   return panel;
 }
 function stopMovie(){
   if(!player)return;
   const video=player;
   player=null;
   video.onerror=null;
   video.pause();
   video.muted=true;
   video.removeAttribute('src');
   video.load();
 }
 function stillOnLeave(){
   if(player)renderMedia();
 }
 function still(message=''){
   renderMedia();
   focus($('.tools-watch'));
   if(message)$('.tools-message').textContent=message;
 }
 function watch(view){
   const actions=el('div','tools-playback');
   const status=el('p','tools-message');
   status.setAttribute('role','status');
   const play=button('tools-watch','播放前端演示 · 11.4 秒',()=>{
     const video=el('video','tools-movie');
     player=video;
     video.setAttribute('aria-label','变声器广告前端演示');
     video.controls=true;video.setAttribute('controlslist','nodownload noremoteplayback');
     video.muted=true;
     video.playsInline=true;
     video.preload='none';
     video.poster='studio/'+view.file;
     const fail=()=>{
       if(player===video){still('演示加载失败，请重试。');$('.tools-watch').textContent='重新加载演示'}
     };
     video.onerror=fail;
     const start=()=>video.play().catch(err=>{if(err.name!=='AbortError')fail()});
     const replay=button('tools-watch','重播',()=>{
       video.currentTime=0;
       start();
     });
     const backToImage=button('tools-return','返回静帧',()=>still());
     const loading=el('span','waiting','正在加载');loading.setAttribute('role','status');
     $('.tools-frame').replaceChildren(video,loading);
     replay.disabled=true;
     video.onplaying=()=>{loading.hidden=true;replay.disabled=false};
     video.onwaiting=()=>loading.hidden=false;
     actions.replaceChildren(replay,backToImage);
     focus(video);
     video.src='studio/'+(smallNetwork()?'motion-720.mp4':view.movie);
     start();
   });
   actions.append(play);
   media.append(actions,status);
 }
 function dispose(){
   stopMovie();
   media.replaceChildren();
 }
 function renderMedia(){
   stopMovie();
   const p=projects[index], view=p.views[option];
   const controls=segmented(p);
   const note=el('p','tools-source',view.note);
   note.setAttribute('role','status');
   media.className='tools-'+p.id;
   if(p.id==='image'){
     media.replaceChildren(studio(view),controls,note);
   }else{
     const frame=el('div','tools-frame');
     frame.dataset.view=option;
     frame.append(artwork(view.file,view.alt,view.phone));
     media.replaceChildren(controls,frame,note);
     if(view.movie)watch(view);
   }
 }
 function renderDetail(){
   const p=projects[index];
   intro.hidden=true;
   detail.hidden=false;
   $('#projectName').textContent=p.name;
   $('#projectHeading').textContent=p.heading;
   $('.tools-intro').textContent=p.intro;
   renderMedia();
   go(topOf(root));
   focus($('#projectHeading'));
   positionChanged();
 }
 function state(panel='project'){return {panel,index,option,scrollOffset}}
 function save(){history.replaceState(state(),'',anchor(projects[index].id))}
 function openProject(trigger){
   origin=trigger;
   scrollOffset=clamp(scrollY-topOf(root),-innerHeight*.4,intro.offsetHeight*.5);
   option=0;
   history.replaceState({panel:'overview',index},'',anchor());
   history.pushState(state(),'',anchor(projects[index].id));
   renderDetail();
 }
 function showOverview(){
   dispose();detail.hidden=true;intro.hidden=false;
   select(index,true);go(topOf(root)+scrollOffset);
   focus(origin=== $('#projectOpen')?origin:options[index].card);
   positionChanged();
 }
 function back(){
   if(closing)return;
   closing=true;stopMovie();history.back();
 }
 $('#projectBack').onclick=back;
 $('#projectNext').onclick=()=>{
   select(index+1,true);option=0;save();renderDetail();
 };
 const zoomScroll=$('.zoom-scroll');
 const zoomSize=$('.zoom-size');
 function sizeZoom(large){
   zoomScroll.classList.toggle('large',large);
   zoomSize.textContent=large?'适应窗口':'原始大小';
   zoomScroll.scrollLeft=(zoomScroll.scrollWidth-zoomScroll.clientWidth)/2;
   zoomScroll.scrollTop=0;
 }
 function magnify(b,trigger=b,push=true){
   zoomTrigger=trigger;
   const pic=b.querySelector('picture').cloneNode(true);
   const img=pic.querySelector('img');if(img.dataset.full)img.src=img.dataset.full;zoomScroll.replaceChildren(pic);
   zoomScroll.scrollTo(0,0);
   const p=projects[index], view=p.views[option];
   $('.zoom-controls span').textContent=p.id==='image'?pic.querySelector('img').alt:p.name+' · '+view.name;
   zoom.showModal();sizeZoom(false);
   focus($('.zoom-close'));
   if(push)history.pushState({...state('zoom'),picture:$$('#projectMedia .tools-art').indexOf(b)},'',anchor(projects[index].id)+'/zoom');
 }
 zoomScroll.onclick=()=>sizeZoom(!zoomScroll.classList.contains('large'));
 zoomSize.onclick=zoomScroll.onclick;
 $('.zoom-close').onclick=back;
 zoom.oncancel=e=>{e.preventDefault();back()};
 zoom.addEventListener('click',e=>{if(e.target===zoom)back()});
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape' && !detail.hidden && !$('dialog[open]') && !e.defaultPrevented){
     e.preventDefault();
     if(player)still();else back();
   }
 });
 window.addEventListener('popstate',e=>{
   closing=false;
   const s=e.state;
   if(zoom.open){
     zoom.close();zoomScroll.replaceChildren();focus(zoomTrigger);
     if(s?.panel==='project')return;
   }
   if(s?.panel==='project'||s?.panel==='zoom'){
     if(detail.hidden || index!==s.index || option!==s.option){
       index=s.index;option=s.option;scrollOffset=s.scrollOffset;renderDetail();
     }
     if(s.panel==='zoom'){
       const b=$$('#projectMedia .tools-art')[s.picture];if(b)magnify(b,b,false);
     }
   }else if(!detail.hidden){
     showOverview();const done=afterBack;afterBack=null;done?.();
   }else if(s?.panel==='overview'){
     select(s.index,true);go(topOf(root));
   }
 });
 const route=location.hash.split('/');
 const target=projects.findIndex(p=>p.id===route[1]);
 select(target>=0?target:0,true);
 if(route[0]==='#about')go(topOf(about));
 if(route[0]==='#tools'){
   go(topOf(root));
   if(target>=0){
     const restored=history.state;
     if(restored?.index===target && ['project','zoom'].includes(restored.panel)){
       option=restored.option===1?1:0;
       scrollOffset=restored.scrollOffset||0;
       renderDetail();
       if(restored.panel==='zoom'){
         const card=$$('#projectMedia .tools-art')[restored.picture];
         if(card)magnify(card,card,false);
       }
     }else openProject(options[index].card);
   }
 }
 positionChanged();
})();
