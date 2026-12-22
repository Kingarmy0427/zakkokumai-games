'use strict';
// One point is earned for every grain, including those in earlier saves.
const chopBonus=[0,1,3,8,20,30,45,65,90,120];
const chopCosts=[15,120,750,5000,9000,15000,22000,35000,50000];
const lacquers=['#a11a13','#22895e','#245baf','#863491','#eaa517','#1f928d','#db4977','#133764','#992936','#ee8d0b'];
const cutlery={
 spoon:{name:'スプーン',unlock:180,costs:[350,1200,3800,8500,18000],
  factor:[2,2.5,3,3.5,4,4.5],delay:[1.35,1.25,1.15,1.05,.95,.85]},
 paddle:{name:'大しゃもじ',unlock:12000,costs:[9000,18000,32000,52000,75000],
  factor:[5,6,7,8,9,10],delay:[1.5,1.4,1.32,1.24,1.17,1.1]}
};
const training={
 stamina:{name:'最大体力',values:[20,25,30,40,50,60],costs:[30,180,800,3500,12500]},
 recovery:{name:'回復速度',values:[1,1.5,2,3,4,5],costs:[45,250,1100,4200,14500]}
};
const boostTime=30000;
const menuItems={
 egg:{name:'だし巻き卵',price:45,info:'30秒間、あなたと仲間の食べる速さが1.5倍に。'},
 takuan:{name:'たくあん',price:60,info:'30秒間、みんなのひとくちの上限が2倍に。'},
 soup:{name:'みそ汁',price:25,info:'6秒かけて仲間全員の体力を満タンにするよ。'}
};
const points=()=>total()-state.kitchen.spent;
const usesSpoon=()=>state.kitchen.spoon;
const usesPaddle=()=>state.kitchen.paddle;
const biteMultiplier=()=>state.kitchen.extra>0?2:1;
const foodSpeed=()=>state.kitchen.boost>0?1.5:1;
const tired=d=>state.kitchen.rest[d.id];
const energy=d=>Math.floor(state.kitchen.energy[d.id]);
const maxEnergy=d=>training.stamina.values[state.kitchen.stamina[d.id]];
const recoveryRate=d=>training.recovery.values[state.kitchen.recovery[d.id]];
const activeTool=()=>usesPaddle()?'paddle':usesSpoon()?'spoon':'chop';
const toolRank=tool=>state.kitchen[tool==='chop'?'rank':tool+'Rank'];
function toolDelay(tool=activeTool(),rank=toolRank(tool)){
 return tool==='chop'?1:cutlery[tool].delay[rank]
}
function toolAmount(base,tool,rank=toolRank(tool)){
 return tool==='chop'?base:Math.floor(base*cutlery[tool].factor[rank])
}
function biteSize(strength,personal=true){
 const base=sizes[strength-1]+chopBonus[state.kitchen.rank];
 return (personal?toolAmount(base,activeTool()):base)*biteMultiplier()
}
function newKitchen(){
 return {spent:0,rank:0,owned:false,spoon:false,big:false,paddle:false,boost:0,extra:0,broth:0,portions:{egg:0,takuan:0,soup:0},taste:null,egg:true,takuan:true,soup:true,
  spoonRank:0,paddleRank:0,stamina:diners.map(()=>0),recovery:diners.map(()=>0),
  energy:diners.map(()=>training.stamina.values[0]),rest:diners.map(()=>false)}
}
function loadKitchen(){
 const k=state.kitchen;
 if(!k||!Number.isSafeInteger(k.spent)||k.spent<0||k.spent>total()||
    !Number.isInteger(k.rank)||chopBonus[k.rank]===undefined||
    !Number.isFinite(k.boost)||k.boost<0||k.boost>boostTime||
    !Array.isArray(k.energy)||k.energy.length!==diners.length||
    !Array.isArray(k.rest)||k.rest.length!==diners.length){
  state.kitchen=newKitchen();return
 }
 if(!Number.isFinite(k.extra)||k.extra<0||k.extra>boostTime)k.extra=0;
 restoreTableFood(k);
 if(typeof k.takuan!=='boolean')k.takuan=true;
 // Existing saves retain equipment, payments, meals and progress within a rest.
 const validRank=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
 for(const [key,t] of Object.entries(training)){
  k[key]=diners.map(d=>validRank(k[key]?.[d.id],t.costs.length))
 }
 for(const [tool,t] of Object.entries(cutlery)){
  k[tool+'Rank']=validRank(k[tool+'Rank'],t.costs.length)
 }
 k.paddle=!!(k.owned&&k.big&&k.paddle);
 k.spoon=!!(k.owned&&k.spoon&&!k.paddle);
 k.energy=k.energy.map((e,i)=>Number.isFinite(e)?clamp(e,0,maxEnergy(diners[i])):maxEnergy(diners[i]));
 k.rest=k.energy.map((e,i)=>e<1||(e<maxEnergy(diners[i])&&!!k.rest[i]))
}
function useEnergy(d){
 const k=state.kitchen;
 k.energy[d.id]=Math.max(0,energy(d)-1);
 if(!energy(d)){
  k.rest[d.id]=true;
  d.target=-1;
  notify(d.name+'はひと休み。みそ汁で全回復できるよ')
 }
}
let lastKitchenTick=0,saveClock=0;
function resetClock(){lastKitchenTick=performance.now()}
function tickKitchen(now){
 const dt=Math.max(0,now-lastKitchenTick);
 lastKitchenTick=now;
 if(document.hidden||$('modal').open||!remaining()||!dt)return;
 const k=state.kitchen;
 let changed=false,refresh=false;
 const soup=k.broth;
 if(soup){
  k.broth=Math.max(0,soup-dt);
  refresh=Math.ceil(soup/1000)!==Math.ceil(k.broth/1000);
  changed=true;
  if(!k.broth)notify('みそ汁でみんなの体力が満タン！')
 }
 if(k.boost){
  const was=Math.ceil(k.boost/1000);
  k.boost=Math.max(0,k.boost-dt);
  changed=true;
  if(was!==Math.ceil(k.boost/1000))refresh=true;
  if(!k.boost)notify('だし巻き卵の効果が終わったよ')
 }
 if(k.extra){
  const was=Math.ceil(k.extra/1000);
  k.extra=Math.max(0,k.extra-dt);
  changed=true;
  if(was!==Math.ceil(k.extra/1000))refresh=true;
  if(!k.extra){
   choose(selected);update();
   notify('たくあんの効果が終わったよ')
  }
 }
 if(k.taste||k.extra||k.boost||k.broth)tickTableFood(k,dt);
 for(const d of diners){
  const i=d.id,capacity=maxEnergy(d);
  if((!soup&&dining&&!k.rest[i])||k.energy[i]>=capacity)continue;
  const old=energy(d);
  // Distribute the missing energy over the remaining sips, even if a
  // companion spends energy eating rice while the bowl is on the table.
  const recovered=soup
   ? k.energy[i]+(capacity-k.energy[i])*Math.min(1,dt/soup)
   : Math.min(capacity,k.energy[i]+dt*recoveryRate(d)/1000);
  // Fractional frame times can leave a full point just below its integer.
  k.energy[i]=Math.abs(recovered-Math.round(recovered))<1e-8?Math.round(recovered):recovered;
  changed=true;
  if(energy(d)!==old)refresh=true;
  if(k.rest[i]&&k.energy[i]===capacity){
   k.rest[i]=false;
   if(dining)schedulePartner(d,now,850+i*85)
  }
 }
 if(refresh)refreshFriends();
 if(changed&&(now-saveClock>=1000||refresh)){saveClock=now;save()}
}
function kitchenHUD(){
 const k=state.kitchen,resting=party().filter(tired).length;
 $('balance').textContent=fmt(points());
 $('toolStatus').textContent=(k.paddle?'しゃもじ':k.spoon?'スプーン':'箸')+' Lv.'+(toolRank(activeTool())+1);
 $('tools').classList.toggle('spoon',k.spoon);
 $('tools').classList.toggle('paddle',k.paddle);
 const effects=[];
 if(k.boost)effects.push('速さ1.5倍 '+Math.ceil(k.boost/1000)+'秒');
 if(k.extra)effects.push('一口2倍 '+Math.ceil(k.extra/1000)+'秒');
 if(k.broth)effects.push('回復 '+Math.ceil(k.broth/1000)+'秒');
 $('mealStatus').textContent=effects.join('\n')||(k.egg||k.soup||k.takuan?'初回無料':'おかわり');
 $('dishes').classList.toggle('boosting',effects.length>0);
 $('bite').classList.toggle('extra',k.extra>0);
 if(resting)$('friends').querySelector('small').textContent=resting+'人 休憩中';
 if(remaining()&&dining&&resting===party().length){
  $('auto').querySelector('span').textContent='自動食事を止める';
  $('auto').title='自動食事を止める（A）'
 }
}
function wallet(){
 return '<div class="wallet"><span>使えるポイント</span><strong>'+fmt(points())+' pt</strong></div>'+
  '<small>みんなで食べた1粒につき1 pt。使っても食べた粒数は減らないよ。</small>'
}
function buyButton(id,caption,cost,reason=''){
 const lack=Math.max(0,cost-points());
 const disabled=reason||lack||!remaining();
 return '<button id="'+id+'" class="candy buy" '+(disabled?'disabled':'')+'>'+
  (reason||(!remaining()?'完食済み':caption+(cost?'　'+fmt(cost)+' pt':'')))+'</button>'+
  (!reason&&lack?'<small class="lack">あと '+fmt(lack)+' pt</small>':'')
}
function commitKitchen(message,stay=false){
 choose(selected>=0&&state.board[selected]>=0?selected:-1);
 update();save();tone(660,.13);tone(880,.18,.035,.09);
 if(stay){
  const y=$('modal').scrollTop,id=document.activeElement?.id;
  renderShop();
  $('shopMessage').textContent=message;
  const next=$(id);
  if(next&&!next.disabled)next.focus({preventScroll:true});
  $('modal').scrollTop=y;
 }else{
  $('modal').close();arrivalUntil=0;notify(message)
 }
}
let selectedDiner=0,trainingOpen=false;
function toolsMenu(dinerId){
 trainingOpen=Number.isInteger(dinerId);
 if(trainingOpen)selectedDiner=dinerId;
 if(selectedDiner>=party().length)selectedDiner=0;
 modal('食卓の強化',`
  <div class="wallet"><span>所持ポイント</span><strong id="shopBalance"></strong></div>
  <div class="switcher" role="group" aria-label="強化の種類">
   <button id="gearTab">道具の強化</button><button id="trainTab">仲間の強化</button>
  </div>
  <div id="shopMessage" role="status"></div><div id="shopBody"></div>`);
 $('gearTab').onclick=()=>{trainingOpen=false;renderShop()};
 $('trainTab').onclick=()=>{trainingOpen=true;renderShop()};
 renderShop()
}
function renderShop(){
 $('shopBalance').textContent=fmt(points())+' pt';
 $('gearTab').setAttribute('aria-pressed',!trainingOpen);
 $('trainTab').setAttribute('aria-pressed',trainingOpen);
 $('shopMessage').textContent=trainingOpen?'強化したい仲間を選んでね。':'みんなで食べた1粒が1 pt。解放した道具は何度でも持ち替えられるよ。';
 if(trainingOpen)showTraining();else showGear()
}
function pips(rank,max){
 return '<div class="pips" aria-hidden="true">'+Array.from({length:max},(_,i)=>'<i'+(i<=rank?' class="lit"':'')+'></i>').join('')+'</div>'
}
function upgradeButton(id,cost){
 if(cost===undefined)return '<span class="fullRank">最大レベル</span>';
 return buyButton(id,'強化',cost)
}
function changeLine(a,b,unit){
 return '<strong>'+fmt(a)+(b===undefined?'':' → <em>'+fmt(b)+'</em>')+unit+'</strong>'
}
function showGear(){
 const k=state.kitchen,mult= biteMultiplier(),n=size(false)/mult;
 $('shopBody').innerHTML=['chop','spoon','paddle'].map(tool=>{
  const chop=tool==='chop',t=cutlery[tool],name=chop?'お箸':t.name;
  const equipped=activeTool()===tool,owned=chop||(tool==='spoon'?k.owned:k.big);
  const rank=toolRank(tool),costs=chop?chopCosts:t.costs,next=costs[rank]!==undefined;
  const amount=toolAmount(n,tool),more=next?(chop?n+chopBonus[rank+1]-chopBonus[rank]:toolAmount(n,tool,rank+1)):undefined;
  const title=tool[0].toUpperCase()+tool.slice(1);
  const info=chop?'全員のひとくち。ほかの道具にも反映。':
   '箸の'+t.factor[rank]+'倍　待ち時間 '+toolDelay(tool)+'倍'+(next&&owned?' → '+toolDelay(tool,rank+1)+'倍':'');
  const reason=tool==='paddle'&&!k.owned?'先にスプーンを解放':'';
  return `<section class="kcard gearCard${equipped?' wearing':''}">
   <div class="gearArt">${art(tool)}${owned?pips(rank,costs.length+1):''}</div>
   <div><h3>${name}　${owned?'Lv.'+(rank+1)+' / '+(costs.length+1):'未解放'}${equipped?'<span>使用中</span>':''}</h3>
    ${changeLine(amount*mult,owned&&next?more*mult:undefined,' 粒')}<small>${info}</small>
   </div>
   <div class="order">
    ${owned?upgradeButton(chop?'upgrade':'upgrade'+title,costs[rank]):buyButton('equip'+title,'解放して使う',t.unlock,reason)}
    ${owned&&!equipped?'<button class="swap" id="equip'+title+'">持ち替える</button>':''}
    ${reason?'<small>'+fmt(t.unlock)+' pt</small>':''}
   </div></section>`
 }).join('');
 if($('upgrade'))$('upgrade').onclick=()=>{
  k.spent+=chopCosts[k.rank];k.rank++;
  commitKitchen('お箸が Lv.'+(k.rank+1)+' に！　仲間もひとくち '+fmt(size(false))+' 粒',true)
 };
 if($('equipChop'))$('equipChop').onclick=()=>{
  k.paddle=k.spoon=false;commitKitchen('お箸に持ち替えたよ',true)
 };
 for(const [tool,t] of Object.entries(cutlery)){
  const title=tool[0].toUpperCase()+tool.slice(1),key=tool+'Rank';
  const equip=$('equip'+title),upgrade=$('upgrade'+title);
  if(equip)equip.onclick=()=>{
   const flag=tool==='spoon'?'owned':'big';
   if(!k[flag]){k.spent+=t.unlock;k[flag]=true}
   k.spoon=tool==='spoon';k.paddle=tool==='paddle';
   commitKitchen(t.name+'でひとくち '+fmt(size())+' 粒！',true)
  };
  if(upgrade)upgrade.onclick=()=>{
   k.spent+=t.costs[k[key]];k[key]++;
   commitKitchen(t.name+'が Lv.'+(k[key]+1)+' に！　ひとくち '+fmt(toolAmount(n,tool)*mult)+' 粒',true)
  }
 }
}
function healthMeter(d){
 const cap=maxEnergy(d);
 const status=tired(d)?'休憩中':dining?'食事中':energy(d)<cap?'回復中':'元気';
 return `<div class="health"><span>体力 ${energy(d)} / ${cap}</span><div class="track"><i style="width:${energy(d)*100/cap}%"></i></div><b>${status}</b></div>`
}
function showTraining(){
 const k=state.kitchen,i=selectedDiner,d=diners[i];
 const seconds=Math.ceil(maxEnergy(d)/recoveryRate(d));
 $('shopBody').innerHTML=`<div class="choices trainSelect" role="group" aria-label="仲間を選ぶ">${diners.map(g=>{
  const locked=g.at>total();
  return `<button id="train${g.id}" aria-label="${g.name}" aria-pressed="${g===d}" ${locked?'disabled title="合計 '+fmt(g.at)+' 粒で参加"':''}>
   ${face(g.food)}${locked?'未参加':g.name}</button>`
 }).join('')}</div>
 <div class="trainingStatus"><strong>${d.name}</strong><small>体力ゼロから満タンまで約${seconds}秒</small>${healthMeter(d)}</div>
 ${Object.entries(training).map(([key,t])=>{
  const r=k[key][i],value=t.values[r],next=t.values[r+1],life=key==='stamina';
  return `<section class="kcard trainingCard">
   <div class="trait ${key}" aria-hidden="true">${life?'♥':'↻'}</div>
   <div><h3>${t.name}　Lv.${r+1} / ${t.values.length}</h3>
    ${changeLine(value,next,life?'':' / 秒')}${pips(r,t.values.length)}</div>
   <div class="order">${upgradeButton('up'+key,t.costs[r])}</div>
  </section>`
 }).join('')}
 <small>強化は選んだ子だけに有効だよ。体力はひとくちで1減り、休憩中に回復するよ。</small>`;
 for(const g of party())$('train'+g.id).onclick=()=>{
  selectedDiner=g.id;renderShop();$('train'+g.id).focus({preventScroll:true})
 };
 for(const [key,t] of Object.entries(training)){
  const button=$('up'+key);
  if(button)button.onclick=()=>{
   const cap=maxEnergy(d);
   k.spent+=t.costs[k[key][i]];k[key][i]++;
   // Keep the current deficit so a capacity upgrade never prolongs a rest.
   k.energy[i]+=maxEnergy(d)-cap;
   commitKitchen(d.name+'の'+t.name+'が Lv.'+(k[key][i]+1)+' に上がったよ！',true)
  }
 }
}
function dishesMenu(){
 const k=state.kitchen;
 modal('おかず',wallet()+Object.entries(menuItems).map(([id,item])=>{
  const timer=k[dishesByClock[id]];
  const reason=timer?'食事中　あと '+Math.ceil(timer/1000)+' 秒':
    id==='soup'&&party().every(d=>energy(d)===maxEnergy(d))?'全員 体力満タン':'';
  return `<section class="kcard">${art(id)}<div><h3>${item.name}${k[id]?'<span>初回無料</span>':''}</h3>
   ${item.info}<small>おかわりは1食 ${item.price} pt</small></div>
   <div class="order">${buyButton(id,k[id]?'無料で食べる':'おかわり',k[id]?0:item.price,reason)}</div></section>`
 }).join('')+'<small>おかずは食卓で自動で食べるよ。食べている間は効果が続くよ。</small>');
 for(const [id,item] of Object.entries(menuItems))$(id).onclick=()=>{
  if(!$('modal').open||$(id).disabled)return;
  if(!k[id])k.spent+=item.price;
  k[id]=false;
  putOnTable(id)
 }
}

function art(key){
 if(key==='paddle')return '<img class="dishArt paddle" src="assets/shamoji.svg" alt="">';
 const paths={
  takuan:'<ellipse cx="32" cy="39" rx="29" ry="17" fill="#f5fffd"/><ellipse cx="32" cy="39" rx="24" ry="13" stroke="#3379af" fill="#dcecf2"/><path d="M12 41 8 19l9 3 4-11 11 11 9-6-4 21Z" fill="#80ae40"/><g fill="#ffdc2a" stroke="#ba680b"><path d="M20 14q-6 31 32 18L20 14Z"/><path d="M18 17q-8 33 31 18Z"/><path d="M15 25q-9 34 31 18Z"/><path d="M25 28q-10 37 30 18Z"/></g><path d="m31 36 12 7M22 32l3 2" stroke="#fffaa0" stroke-width="3"/>',
  chop:'<path fill="#ffcd6c" d="M6 55 37 6l6 4L9 57zM14 58 53 15l5 5-41 40z"/><path fill="#c53925" d="m23 28 14-22 6 4-16 21zm12 7 18-20 5 5-19 19z"/><path stroke="#ffed90" d="m28 24 3 2m10 5 2 2"/>',
  spoon:'<path fill="#b6dae8" d="M28 31 48 6q9-7 12 5L34 36q6 13-12 21C-7 67 4 23 28 31Z"/><path stroke="white" stroke-width="4" fill="none" d="M11 48q1-11 11-12M38 27l15-17"/>',
  egg:'<ellipse cx="32" cy="42" rx="29" ry="15" fill="#def2f8"/><ellipse cx="32" cy="41" rx="22" ry="10" fill="#87bdd2"/><path fill="#71aa43" d="M24 40Q5 41 6 24l9 3-1-11 12 6 5-11 5 19Z"/><g transform="rotate(-13 32 32)"><rect x="15" y="15" width="39" height="29" rx="9" fill="#ffb72e"/><rect x="10" y="25" width="38" height="22" rx="8" fill="#ffdf51"/><path fill="none" stroke="#e78a14" stroke-width="3" d="M39 36q-15-12-20 0t15 3"/><path stroke="#fffadb" stroke-width="4" d="M18 30h10m6-10h9"/></g>',
  soup:'<path fill="#813529" d="M17 45h30v10q-15 6-30 0Z"/><path fill="#df4828" d="M4 26q2 27 28 27t28-27Z"/><ellipse cx="32" cy="26" rx="28" ry="13" fill="#67291f"/><ellipse cx="32" cy="28" rx="24" ry="9" fill="#eea54b" stroke="none"/><path fill="#fff5c6" d="m14 25 10-4 6 8-11 4zm20 3 9-5 7 6-10 5Z"/><path stroke="#66902f" stroke-width="4" d="m30 33 2-2m0-9 4-2m8 13 2-1"/><path stroke="#e59d51" stroke-width="3" fill="none" d="M22 14q-5-4 0-10m12 8q-5-4 0-10m10 12q-5-4 0-10"/>'
 };
 return '<svg class="dishArt '+key+'" aria-hidden="true" viewBox="0 0 64 64">'+paths[key]+'</svg>'
}
function initKitchen(){
 $('tools').insertAdjacentHTML('afterbegin',art('chop')+art('spoon')+art('paddle'));
 $('dishes').insertAdjacentHTML('afterbegin',art('egg'));
 $('tools').onclick=()=>toolsMenu();$('dishes').onclick=dishesMenu;
 $('modal').addEventListener('close',resetClock);
 document.addEventListener('visibilitychange',()=>{
  resetClock();if(document.hidden)save()
 });
 window.addEventListener('pagehide',save);
 resetClock()
}
function drawEnergy(d,x,y,w){
 if(!dining&&!tired(d))return;
 ink.save();ink.translate(x,y);
 const h=w*.105;
 ink.fillStyle='#65361c';ink.beginPath();ink.roundRect(-w/2,0,w,h,h/2);ink.fill();
 ink.fillStyle=tired(d)?'#93defc':energy(d)<=5?'#ff935b':'#b3eb50';
 ink.beginPath();ink.roundRect(-w*.46,h*.2,w*.92*state.kitchen.energy[d.id]/maxEnergy(d),h*.6,h*.3);ink.fill();
 if(tired(d)){
  ink.textAlign='center';ink.font='bold '+w*.27+'px sans-serif';ink.lineWidth=w*.07;
  ink.strokeStyle='#472612';ink.fillStyle='#fff';ink.strokeText('Zzz',0,-h);ink.fillText('Zzz',0,-h)
 }
 ink.restore()
}
