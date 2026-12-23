window.FolioMetrics=(()=>{
 'use strict';
 const $=s=>document.querySelector(s), dialog=$('#metricsDialog');
 const has=x=>x!==null&&x!==undefined&&x!=='';
 const number=(x,min=0)=>{
  if(!has(x))return '未提供';
  const [a,b='']=String(x).split('.');
  return a.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(b||min?'.'+b.padEnd(min,'0'):'');
 };
 const pct=x=>has(x)?number(x,2)+'%':'未提供';
 const money=x=>number(x,2);
 const dates=s=>s.replace(/(\d{4})年(\d{1,2})月(\d{1,2})日/g,(_,y,m,d)=>[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')).replace(' - ',' 至 ');
 function el(parent,tag,value,cls){
   const n=document.createElement(tag);
   if(has(value))n.textContent=value;
   if(cls)n.className=cls;
   parent.append(n);return n;
 }
 function chapter(w){
  const holder=$('#chapterMetric'),{channel:q,ads:a}=w.performance;
  holder.replaceChildren();
  const revenue=(w.id==='stage'||w.id==='music')&&has(a?.roas);
  const impressions=w.id==='questions'&&has(a?.impressions);
  const n=impressions?a.impressions:q.views;
  el(holder,'b',revenue?pct(a.roas):Number(n)>=10000?(Number(n)/10000).toFixed(1)+' 万次':number(n)+' 次');
  el(holder,'span',revenue?'广告支出回报率':impressions?'广告展示':'视频播放');
  holder.title=dates(revenue||impressions?a.period:q.period);
 }
 function facts(holder,w,isCase){
  const {channel:q,ads:a}=w.performance;
  holder.className='facts';holder.replaceChildren();
  const pairs=[[number(q.views),'视频播放量'],[pct(q.avgPct),'平均观看比例']];
  if(has(a?.roas))pairs.push([pct(a.roas),'广告支出回报率',true]);
  else if(has(a?.impressions))pairs.push([number(a.impressions),'广告展示次数',true]);
  else pairs.push(['暂无匹配','广告投放',false]);
  for(const [value,caption,ad] of pairs){
   const box=el(holder,'div');
   box.title=dates(ad?a.period:q.period);
   el(box,'b',value,value==='暂无匹配'?'unmatched':'');el(box,'small',caption);
  }
 }
 function grid(parent,rows){
  const dl=el(parent,'dl');
  for(const [label,value] of rows){
   const item=el(dl,'div');el(item,'dt',label);el(item,'dd',value);
  }
 }
 function open(w){
  const {channel:q,ads:a}=w.performance;
  $('#metricsTitle').textContent=w.title+' · 数据';
  const body=$('#metricBody');body.replaceChildren();
  const channel=el(body,'section');
  el(channel,'h3','视频平台表现');
  el(channel,'p','历史累计 · '+q.period+'　逐日统计至 '+q.actual_end);
  grid(channel,[['播放量',number(q.views)],['平均观看时间',q.avgTime],['平均观看比例',pct(q.avgPct)],['订阅人数',number(q.subs)],['缩略图展示',number(q.thumbImpressions)],['缩略图点击率',pct(q.thumbCtr)],['视频时长',q.duration+' 秒']]);
  el(channel,'p','平台未拆分付费与自然播放。平均观看比例可超过 100%，与完播率口径不同。');
  el(channel,'p','播放量与平均观看时间按平台原值列示。两者乘积与平台累计时长存在差异，暂不列出总观看时长。','scope');
  if(!a){
   const part=el(body,'section');el(part,'h3','广告投放表现');el(part,'p','暂无对应的广告投放数据。');
  }else{
   const part=el(body,'section');
   el(part,'h3','广告投放表现 · '+a.currency);
   el(part,'p',dates(a.period));
   const fields=[['impressions','展示次数',number],['clicks','点击次数',number],['ctr','点击率',pct],['cost','费用',money],['conversions','综合转化次数',money],['cpa','每次转化费用',money],['value','转化价值',money],['roas','广告支出回报率',pct]];
   grid(part,fields.filter(([key])=>key in a).map(([key,label,fmt])=>[label,fmt(a[key])]));
   if(has(a.conversions))el(part,'p','综合转化次数可含小数，不能当作实付订单。');
   if(has(a.roas))el(part,'p','转化价值不代表实收金额。广告支出回报率按同一统计范围内的转化价值除以费用计算。');
  }
  dialog.showModal();dialog.scrollTop=0;
 }
 $('#closeMetrics').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 return {chapter,facts,open};
})();
