'use strict';
// Every dish uses its own remaining effect time. The companion takes turns
// when two plates are due together, without touching the rice scheduler.
const dishesByClock={egg:'boost',takuan:'extra',soup:'broth'};
const sipTime=6000;
function restoreTableFood(k){
 if(!Number.isFinite(k.broth)||k.broth<0||k.broth>sipTime)k.broth=0;
 if(!k.portions||typeof k.portions!=='object'){k.portions={};k.taste=null}
 const a=k.taste;
 if(!a||!Object.hasOwn(dishesByClock,a.id)||!Number.isFinite(a.age)||a.age<0||a.age>1500)k.taste=null;
 for(const [id,key] of Object.entries(dishesByClock)){
  const max=id==='soup'?2:6,n=k.portions[id];
  if(!k[key]){k.portions[id]=0;if(k.taste?.id===id)k.taste=null}
  else if(!Number.isInteger(n)||n<0||n>max){
   k.portions[id]=Math.ceil(k[key]/(id==='soup'?3000:5000))
  }
 }
}
function putOnTable(id){
 const k=state.kitchen,soup=id==='soup';
 k[dishesByClock[id]]=soup?sipTime:boostTime;
 k.portions[id]=soup?2:6;
 update();save();$('modal').close();
 tone(610,.12,.024);tone(820,.11,.02,.08);
 arrivalUntil=0;notify(menuItems[id].name+'を食卓に並べたよ！')
}
function tickTableFood(k,dt){
 const a=k.taste;
 if(a){
  const old=a.age;
  a.age+=dt;
  if(old<1000&&a.age>=1000){
   k.portions[a.id]=Math.max(0,k.portions[a.id]-1);
   if(a.id==='takuan')for(let j=0;j<3;j++)tone(1100-j*240,.045,.016,j*.066,.35);
   else tone(a.id==='soup'?415:316,.12,.018,0,.45)
  }
  if(a.age>=1500||!k[dishesByClock[a.id]])k.taste=null
 }
 if(k.taste)return;
 let first=null,soonest=Infinity;
 for(const [id,key] of Object.entries(dishesByClock)){
  if(!k[key]){k.portions[id]=0;continue}
  const soup=id==='soup',interval=soup?3000:5000;
  // Reconcile long frame gaps and old saves without replaying missed bites.
  const n=k.portions[id]=Math.min(k.portions[id],Math.ceil(k[key]/interval));
  const elapsed=(soup?sipTime:boostTime)-k[key];
  const due=soup?(n===2?0:4400):(n===1?28700:(6-n)*5300);
  const overlap=n===1&&!soup&&Object.values(dishesByClock).some(other=>
   other!==key&&k[other]>0&&Math.abs(k[key]-k[other])<1600);
  if(n>0&&elapsed>=due-(overlap?1500:0)&&k[key]<soonest){first=id;soonest=k[key]}
 }
 if(first)k.taste={id:first,age:0}
}
function tastingPose(){
 const a=state.kitchen.taste;
 if(!a||!remaining())return null;
 const {id,age}=a,soup=id==='soup';
 const step=(x,y)=>ease(clamp((age-x)/(y-x)));
 const lift=step(260,960),back=step(1060,1490);
 return {id,soup,age,reach:step(0,250)*(1-back),lift,back,
  grip:step(140,295)*(1-step(982,1120)),tilt:step(618,955)*(1-step(1050,1310)),
  open:age>655&&age<1000,chewing:age>=1000,scale:1-step(885,1000)}
}
function flatSides(x,y,s,pose){
 const k=state.kitchen;
 if(!remaining()||!(k.boost||k.extra||k.broth))return;
 const {e,r,l}=painter(ink),dark='#52291d';
 const px=compact?Math.min(211,x-5):x-11,py=y+32*s;
 const food=(id,fx,fy,w)=>{
  if(id==='egg'){
   r(fx-6*w,fy-4*w,12*w,8*w,'#b96112');r(fx-5*w,fy-4*w,10*w,6*w,'#ffe164');
   r(fx-3*w,fy-w,6*w,2*w,'#e7901c')
  }else{
   e(fx,fy,6*w,3*w,'#c6720b');e(fx,fy-w,6*w,3*w,'#ffdd23');r(fx-3*w,fy-2*w,4*w,w,'#fff5bd')
  }
 };
 const mouthX=x-2*s,mouthY=y+3*s;
 if(k.boost||k.extra){
  e(px,py+2,23,9,dark);e(px,py,23,9,'#fffdf2');e(px,py,20,7,'#376dac');e(px,py,19,6,'#fff1cb');
  for(const id of ['egg','takuan']){
   if(!k[dishesByClock[id]])continue;
   const n=k.portions[id],part=pose?.id===id?pose:null;
   for(let j=0;j<n;j++){
    const x0=px+(j%3-1)*11,y0=py+(k.boost&&k.extra?(id==='egg'?-3:3):0)-Math.floor(j/3)*4;
    if(part&&j===n-1&&!calm){
     const t=part.lift,fx=x0+(mouthX-x0)*t,fy=y0+(mouthY-y0)*t-10*Math.sin(t*Math.PI);
     if(part.scale>.12)food(id,fx,fy,part.scale);
     for(const sign of [-1,1])l(x-19*s,y+6*s,fx,fy+sign*3,'#bd4e1d',2);
    }else food(id,x0,y0,1)
   }
  }
 }
 if(k.broth){
  const sip=pose?.soup&&!calm?pose.lift*(1-pose.back):0;
  const sx=px-34,sy=py+4,bx=sx+(mouthX-sx)*sip,by=sy+(mouthY-sy)*sip-8*Math.sin(Math.PI*sip);
  e(bx,by+4,10,7,'#88201a');e(bx,by,11,5,dark);
  if(k.broth>530){e(bx,by,9,3,'#f7ac52');r(bx-3,by-2,4,3,'#fff4cc');r(bx+3,by,2,2,'#25732f')}
 }
}
