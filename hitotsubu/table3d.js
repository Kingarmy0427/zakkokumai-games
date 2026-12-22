'use strict';
// Three.js r160, bundled locally so file:// and offline play both work.
function startViews(){
 function mode(enable){
  if(enable&&!table){
   try{table=createTable3D($('stage'))}
   catch(e){console.warn(e);enable=false;notify('3Dを表示できないため、2.5Dで始めます')}
  }
  endView();spatial=enable;hover=null;keyboard=false;
  $('game').classList.toggle('spatial',spatial);
  $('mode').textContent=spatial?'2.5Dへ':'3Dへ';
  flights.length=0;for(const d of diners)d.meal=null;
  layout();choose(-1);
  if(spatial)table.frame(performance.now())
 }
 $('mode').onclick=()=>{mode(!spatial);try{localStorage.setItem('hitotsubu-view',spatial?'3D':'2.5D')}catch{}};
 function endView(){
  const id=drag?.id;
  drag=null;
  if(id!==undefined&&rice.hasPointerCapture(id))rice.releasePointerCapture(id);
  rice.style.cursor='default';
  $('game').classList.remove('looking')
  $('viewtip').textContent='右ドラッグで視点移動'
 }
 rice.addEventListener('contextmenu',ev=>ev.preventDefault());
 rice.addEventListener('pointerdown',ev=>{
  if(!spatial||drag||ev.pointerType!=='mouse'||ev.button!==2||ev.buttons!==2)return;
  ev.preventDefault();
  drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId};
  choose(-1);hover=null;rice.style.cursor='grabbing';
  $('game').classList.add('looking');
  $('viewtip').textContent='ホイールでズーム　Rで正面';
  rice.setPointerCapture(ev.pointerId)
 });
 rice.addEventListener('pointermove',ev=>{
  if(!spatial||!drag||ev.pointerId!==drag.id)return;
  if(ev.buttons!==2){endView();return}
  const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
  table.rotate(dx,dy);drag.x=ev.clientX;drag.y=ev.clientY
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  rice.addEventListener(event,ev=>{if(drag?.id===ev.pointerId)endView()});
 window.addEventListener('blur',endView);
 document.addEventListener('visibilitychange',endView);
 window.addEventListener('keydown',ev=>{
  if(spatial&&drag&&ev.code==='KeyR'&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ev.preventDefault();table.reset()}
 });
 rice.addEventListener('wheel',ev=>{
  if(!spatial||!drag||ev.ctrlKey||ev.metaKey)return;
  ev.preventDefault();table.zoom(-Math.sign(ev.deltaY))
 },{passive:false});
 $('stage').addEventListener('webglcontextlost',ev=>{ev.preventDefault();if(spatial)mode(false)});
 let prefer=true;
 try{prefer=localStorage.getItem('hitotsubu-view')!=='2.5D'}catch{}
 mode(prefer)
}

function createTable3D(canvas){
 const T=THREE,V=(...args)=>new T.Vector3(...args),pi=Math.PI;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,120);
 const room=makeWashitsu(T,scene,cam);
 const sun=new T.DirectionalLight(0xffe7c3,2.2),sky=new T.HemisphereLight(0xfff6ed,0xffc2a5,1.68);
 sun.position.set(-4,8,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.1,far:20});
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00032;
 const rim=new T.DirectionalLight(0xffddb2,1.18);rim.position.set(4,3,-4);
 scene.add(sun,sky,rim);
 const u=rng(735),up=V(0,1,0),materials=new Map();
 function paint(color,shine=16){
  const key=color+'-'+shine;
  if(!materials.has(key))materials.set(key,new T.MeshPhongMaterial({color,shininess:shine,specular:0x24201b}));
  return materials.get(key)
 }
 function group(parent=scene){const g=new T.Group();parent.add(g);return g}
 function shape(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat.isMaterial?mat:paint(mat));m.position.set(x,y,z);parent.add(m);
  m.castShadow=m.receiveShadow=true;return m
 }
 const sphere=new T.SphereGeometry(1,24,16),tube=new T.CylinderGeometry(1,1,1,16);
 function oval(g,c,x,y,z,a,b=a,d=a){
  const m=shape(g,sphere,c,x,y,z);m.scale.set(a,b,d);return m
 }
 function ring(g,c,x,y,z,r,w){
  const m=shape(g,new T.TorusGeometry(r,w,10,88),c,x,y,z);m.rotation.x=pi/2;return m
 }
 function bar(m,a,b,r){
  m.position.lerpVectors(a,b,.5);m.scale.set(r,Math.max(.001,a.distanceTo(b)),r);
  m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());return m
 }
 function line(g,c,a,b,r){return bar(shape(g,tube,c),V(...a),V(...b),r)}
 function ceramic(g,profile,material){
  const m=shape(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),112),material);
  m.material.side=T.DoubleSide;return m
 }
 function texture(w,h,draw){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;draw(surface.getContext('2d'),w,h);
  const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 function printed(map,shine=10){
  return new T.MeshPhongMaterial({map,shininess:shine,specular:0x221b18})
 }
 const shadowMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,9,64,64,64);
  g.addColorStop(0,'#35130eca');g.addColorStop(.48,'#491a156d');g.addColorStop(1,'#54151400');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 function shadow(g,x,y,z,a,b){
  const m=shape(g,new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),x,y,z);
  m.rotation.x=-pi/2;m.castShadow=m.receiveShadow=false;return m
 }
 // Round cedar table, woven mat and indigo porcelain.
 const cedar=texture(1536,1536,(c,w,h)=>{
  c.fillStyle='#be6836';c.fillRect(0,0,w,h);
  for(let j=0;j<10;j++){
   const y=Math.round(j*h/10);
   c.fillStyle=['#c47b48','#c07a49','#ce8551','#bb683d'][j%4];c.fillRect(0,y,w,h/10+1);
   for(let i=0;i<145;i++){
    const a=u()*w-225,b=y+u()*h/10;
    c.strokeStyle=u()<.6?'rgba(97,37,19,.12)':'rgba(255,218,145,.17)';
    c.lineWidth=.3+u()*2.3;c.beginPath();c.moveTo(a,b);
    c.bezierCurveTo(a+150,b+u()*12-6,a+275,b+u()*8-4,a+u()*510,b);c.stroke()
   }
   c.fillStyle='#773820';c.fillRect(0,y,w,3);c.fillStyle='#efad70';c.fillRect(0,y+3,w,2)
  }
 });
 cedar.center.set(.5,.5);cedar.rotation=pi/2;
 const desk=shape(scene,new T.CylinderGeometry(4.96,4.86,.24,128),printed(cedar),0,-.13,0);
 desk.castShadow=false;
 ring(scene,'#8e4529',0,-.065,0,4.94,.052);
 ring(scene,'#efb068',0,-.027,0,4.93,.021);
 const weave=texture(1024,704,(c,w,h)=>{
  c.fillStyle='#eac894';c.fillRect(0,0,w,h);
  for(let i=0;i<h;i+=5){c.fillStyle='#b782536b';c.fillRect(0,i,w,2)}
  for(let i=0;i<w;i+=6){c.fillStyle='#fff2bc59';c.fillRect(i,0,2,h)}
  for(const pos of [18,28,36,62,w-20,w-31,w-39,w-64]){c.fillStyle='#944733';c.fillRect(pos,0,4,h)}
  for(let i=0;i<h;i+=16){c.fillStyle='#b45339';c.fillRect(47,i,6,9);c.fillRect(w-51,i,6,9)}
 });
 const mat=shape(scene,new T.PlaneGeometry(6.35,4.35),printed(weave),0,.008,0);
 mat.rotation.x=-pi/2;mat.castShadow=false;
 shadow(scene,0,.019,.01,4.9,4.3);
 const waves=texture(2048,512,(c,w,h)=>{
  c.fillStyle='#fff4dc';c.fillRect(0,0,w,h);
  const blue='#18498c';
  for(const [y,dy] of [[22,16],[53,5],[84,264],[372,9],[400,20],[470,25]]){c.fillStyle=blue;c.fillRect(0,y,w,dy)}
  c.save();c.beginPath();c.rect(0,84,w,264);c.clip();
  for(let j=0;j<6;j++)for(let i=-1;i<14;i++){
   const x=i*160+(j%2)*80,y=140+j*55;
   for(let a=0;a<5;a++){
    c.beginPath();c.arc(x,y,80-a*16,pi,TAU);c.lineWidth=4;c.fillStyle=blue;c.strokeStyle='#fffcdf';c.fill();c.stroke()
   }
  }
  c.restore()
 });
 const porcelain=paint(0xfff7e6,82),cobalt=paint(0x174b90,74);
 ceramic(scene,[[.7,.19],[1,.26],[1.23,.35],[1.46,.48],[1.67,.65],[1.84,.85],[1.98,1.08],[2.055,1.31],[2.08,1.52]],printed(waves,70));
 ceramic(scene,[[2.08,1.52],[2.055,1.56],[2.01,1.56],[1.985,1.52],[1.945,1.26],[1.84,.98],[1.63,.72],[1.39,.55],[.98,.4],[0,.33]],porcelain);
 ring(scene,cobalt,0,1.555,0,2.034,.021);ring(scene,cobalt,0,1.425,0,1.979,.014);
 ceramic(scene,[[0,.05],[.79,.05],[.83,.09],[.85,.24],[.67,.28],[0,.29]],cobalt);
 ring(scene,porcelain,0,.11,0,.83,.023);
 // A cup of green tea and a small dish of pickles.
 const tea=group(),jade=paint('#477973',64);
 tea.position.set(3.89,0,-1.96);
 ceramic(tea,[[0,.02],[.37,.02],[.43,.08],[.5,.84],[.49,.88],[.44,.88],[.4,.2],[0,.16]],jade);
 ring(tea,'#e1c993',0,.87,0,.477,.029);ring(tea,'#9cb98c',0,.25,0,.446,.024);
 oval(tea,paint('#8b9b2a',82),0,.773,0,.45,.014,.45);shadow(tea,0,.015,0,1.35,1.2);
 const plate=group();plate.position.set(-2.94,.015,-1.46);
 ceramic(plate,[[0,.02],[.4,.025],[.73,.13],[.75,.18],[.7,.19],[.46,.11],[0,.09]],porcelain);
 ring(plate,cobalt,0,.18,0,.72,.017);
 for(let i=0;i<7;i++){
  const a=i*2.4;
  const m=oval(plate,i%2?'#f9bf3e':'#adcd47',Math.sin(a)*.29,.16+i*.025,Math.cos(a)*.29,.21,.06,.29);
  m.rotation.set(.13,a,.23)
 }
 shadow(plate,0,.008,0,1.7,1.48);
 // The 247 persistent slots map to the upper surface. Underlying rice
 // is instanced too, so hundreds of grains only need two draw calls.
 const seed=new T.SphereGeometry(1,14,10);
 const grains=new T.InstancedMesh(seed,paint('#ffffff',40),spots.length);
 const bedding=new T.InstancedMesh(seed,paint('#ffffff',15),spots.length*2);
 for(const m of [grains,bedding]){
  m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
 }
 const palettes=[0xfff4dd,0xe6ac6e,0x502639,0xe99523,0xf5c147,0xffcc08].map(c=>new T.Color(c));
 const axes=[[.156,.083,.087],[.143,.092,.103],[.16,.083,.084],[.144,.129,.138],[.092,.086,.092],[.154,.096,.1]];
 const saved=spots.map(p=>{
  const x=(p.home-102)/92,z=(p.start-56)/(p.start<56?48:44);
  return {x:1.862*x,z:1.862*z,cap:Math.max(0,1-x*x-z*z),twist:u()*pi,pitch:u()-.5,tint:.83+u()*.22,pos:V()}
 });
 const basis=new T.Object3D(),color=new T.Color();
 const gold=[];
 function updateGrains(now){
  const ratio=total()/goal,left=remaining();
  const fill=1-.52*ratio-.48*clamp((ratio-.96)/.04),end=clamp((2000-left)/2000);
  const inner=1-.32*end,marked=new Set(aim);
  gold.length=0;
  for(const p of spots){
   const i=p.id,slot=saved[i],k=state.board[i];
   const f=calm?1:ease(clamp((now-(p.fallStart??-500))/300));
   const dent=(p.before||0)*(1-f)+state.dents[i]*f;
   let x=slot.x*inner,z=slot.z*inner;
   let y=1.555+.804*slot.cap*fill+slot.pitch*.068-dent*.013*fill-end*(.94+.18*slot.cap);
   let shrink=1,angle=slot.twist;
   const roll=drifts.get(i);
   if(roll){
    const a=clamp((now-roll.time)/roll.duration);
    if(a>=1)drifts.delete(i);
    else if(roll.reveal){y-=.138*(1-a);shrink=.65+.35*a}
    else{
     const old=saved[roll.source],t=ease(a);
     x=old.x*inner*(1-t)+x*t;z=old.z*inner*(1-t)+z*t;
     y+=(old.cap-slot.cap)*.708*fill*(1-t)+.089*Math.sin(pi*t);
     angle+=(1-t)*pi
    }
   }
   if(k===3||k===5)y+=.036;
   slot.pos.set(x,y,z);
   if(k===5)gold.push(i);
   basis.position.copy(slot.pos);
   basis.rotation.set(slot.pitch*.74,angle,Math.sin(angle*7)*.36);
   if(k<0)basis.scale.setScalar(0);
   else basis.scale.fromArray(axes[k]).multiplyScalar(shrink);
   basis.updateMatrix();grains.setMatrixAt(i,basis.matrix);
   color.copy(palettes[Math.max(0,k)]).multiplyScalar(slot.tint*(1-dent*.021*fill));
   if(marked.has(i)&&marked.size<115)color.lerp(new T.Color(0xffaf24),i===selected? .29:.17);
   grains.setColorAt(i,color);
   if(left>spots.length){
    for(let j=0;j<2;j++){
     basis.position.set(x+(j? .065:-.065),y-.126-j*.068,z+(j?-.08:.085));
     basis.rotation.set(.35,angle+j*1.28,.22);basis.scale.set(.17,.108,.115);
     basis.updateMatrix();bedding.setMatrixAt(i*2+j,basis.matrix);
     bedding.setColorAt(i*2+j,color.setHex(i%8===3?0xe5b372:0xe9d1b1).multiplyScalar(slot.tint))
    }
   }
  }
  bedding.visible=left>spots.length;
  for(const m of [grains,bedding]){
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  grains.boundingSphere=new T.Sphere(V(0,1.5,0),2.45)
 }
 // The same pair of utensils can be posed between a hand and a grain.
 function utensils3(color){
  const base=group(),rods=[],handles=[];
  for(const sign of [-1,1]){
   const rod=group(base);rods.push(rod);
   shape(rod,new T.CylinderGeometry(.043,.017,1,12),paint('#d99b58',26),0,.5,0);
   handles.push(shape(rod,new T.CylinderGeometry(.048,.036,.48,12),paint(color,55),0,.76,0));
   for(const y of [.57,.605,.946])shape(rod,new T.CylinderGeometry(.049,.049,.018,12),paint('#f7bd49',46),0,y,0);
  }
  const food=Array.from({length:8},()=>shape(base,seed,paint(0xffffff)));
  function pose(tip,handle,gap,payload){
   base.visible=true;
   const dir=handle.clone().sub(tip),side=dir.clone().cross(up).normalize();
   for(const [i,rod] of rods.entries()){
    const sign=i?1:-1;
    const start=tip.clone().addScaledVector(side,gap*sign);
    const end=handle.clone().addScaledVector(side,.078*sign);
    rod.position.copy(start);rod.quaternion.setFromUnitVectors(up,end.clone().sub(start).normalize());
    rod.scale.y=start.distanceTo(end)
   }
   for(const [i,f] of food.entries()){
    const grain=payload?.[i];f.visible=!!grain;
    if(!grain)continue;
    f.material=paint(palettes[grain.k].getHex(),40);f.scale.fromArray(axes[grain.k]);
    f.rotation.y=grain.t*.4;
    f.position.copy(tip).add(V((i%3-1)*.128,.075*Math.floor(i/2),Math.sin(i)*.12).multiplyScalar(i?1:0))
   }
  }
  return {base,pose,handles}
 }
 // Local +X runs from the scoop to the grip. The curved lip holds the
 // carried grain meshes while the whole utensil follows the player's bite.
 function makeScoop(paddle){
  const base=group(),metal=paint('#c4d8e6',92),wood=paint('#efb578',34);
  const material=paddle?wood:metal;
  const bowl=ceramic(base,[[0,.012],[.34,.016],[.61,.036],[.85,.072],[.98,.126],[1,.13],[1,.105],[.86,.042],[.6,.005],[.28,-.018],[0,-.022]],material);
  bowl.scale.set(paddle? .57:.42,paddle? .63:1,paddle? .43:.275);
  const handle=new T.Shape();
  handle.moveTo(.45,-.1);
  handle.bezierCurveTo(1,-.022,1.98,-.12,2.46,-.15);
  handle.bezierCurveTo(2.66,-.15,2.66,.15,2.46,.15);
  handle.bezierCurveTo(1.98,.12,1,.022,.45,.1);
  handle.bezierCurveTo(.26,.12,.26,-.12,.45,-.1);
  handle.closePath();
  const grip=shape(base,new T.ExtrudeGeometry(handle,{depth:.04,bevelSize:.018,bevelThickness:.02,bevelSegments:3}),material,.04,.125,0);
  // Blend the neck into the curved bowl without a step across the eating surface.
  const vertices=grip.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),s=ease(clamp((.87-x)/.6));
   vertices.setZ(i,vertices.getZ(i)+s*(paddle? .067:.058))
  }
  grip.geometry.computeVertexNormals();
  grip.rotation.x=pi/2;grip.scale.z=paddle?1.32:1;grip.scale.y=paddle?1:.66;
  if(paddle){
   const face=paint('#502509');
   for(const x of [1.95,2.29])oval(base,face,x,.148,0,.038,.021,.047);
   stroke(base,face,[[2.05,.15,.028],[2.12,.15,.067],[2.19,.15,.028]],.014);
   for(const x of [1.84,2.4])oval(base,'#fa8d67',x,.147,.044,.055,.018,.038)
  }else{
   oval(base,'#508eae',2.32,.141,0,.151,.018,.052);
  }
  const carried=Array.from({length:paddle?26:12},()=>shape(base,seed,porcelain));
  const axis=V(1,0,0);
  base.scale.x=.929;
  function pose(tip,end,payload){
   base.position.copy(tip);
   base.quaternion.setFromUnitVectors(axis,end.clone().sub(tip).normalize());
   for(let j=0;j<carried.length;j++){
    const m=carried[j],p=payload?.[j];
    m.visible=!!p;
    if(!p)continue;
    m.material=paint(palettes[p.k].getHex(),40);m.scale.fromArray(axes[p.k]);
    const a=2.4*j,r=Math.sqrt(j%12)*.105*(paddle?1:.73);
    m.rotation.y=a;
    m.position.set(r*1.25*Math.cos(a),.123+.12*Math.floor(j/12),r*.84*Math.sin(a))
   }
  }
  return {base,pose}
 }
 const spoon=makeScoop(false),paddle=makeScoop(true);
 const player=utensils3('#a11a13');
 oval(scene,porcelain,1.14,.09,2.25,.18,.083,.36);
 const focus=ring(scene,new T.MeshBasicMaterial({color:0xffb122}),0,0,0,.192,.017);focus.castShadow=false;
 // Statues follow the six portraits in the grain book. Coordinates of the
 // markings are longitude (radians) and height relative to the grain centre.
 const seats=[[3.13,-.85],[-3.13,-.85],[-1.82,-2.64],[1.82,-2.64],[-2.09,2.12],[2.09,2.12]];
 const positions=seats.map(([x,z])=>V(x,0,z));
 const looks=[
  // radius, height and depth are half extents. A low exponent gives fuller sides.
  {rx:.65,ry:.65,rz:.61,round:.50,taper:0,top:'#fffdf6',bottom:'#ffdb94',ink:'#6c3619',blush:'#ff9459'},
  {rx:.67,ry:.67,rz:.63,round:.50,taper:0,top:'#ffdc65',bottom:'#ed9222',ink:'#54260d'},
  {rx:.61,ry:.735,rz:.58,round:.47,taper:.125,top:'#fffcf7',bottom:'#ecd2ae',ink:'#623410'},
  {rx:.63,ry:.735,rz:.61,round:.465,taper:.12,top:'#816578',bottom:'#513648',ink:'#391625',blush:'#d496a3'},
  {rx:.742,ry:.59,rz:.61,round:.398,taper:.10,top:'#ffe864',bottom:'#ffb931',ink:'#753925',blush:'#ffeda0'},
  {rx:.595,ry:.712,rz:.57,round:.475,taper:-.095,top:'#fff27a',bottom:'#ffb927',ink:'#773b19',blush:'#fb8635'}
 ];
 const widthAt=(look,y)=>Math.pow(Math.max(0,1-y*y),look.round)*(1-look.taper*y);
 const outline=new T.MeshBasicMaterial({color:'#864c2b',side:T.BackSide});
 function grainBody(g,id,look){
  const geo=new T.SphereGeometry(1,64,40,-pi/2);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
   const y=position.getY(i),angle=TAU*(uv.getX(i)-.5),w=widthAt(look,y);
   position.setXYZ(i,look.rx*w*Math.sin(angle),look.ry*y,look.rz*w*Math.cos(angle));
   uv.setY(i,(1+y)/2)
  }
  geo.computeVertexNormals();
  const coat=texture(1024,512,c=>{
   c.translate(512,256);c.scale(1024/TAU,-256);
   const grad=c.createLinearGradient(0,1,0,-1);
   grad.addColorStop(0,look.top);grad.addColorStop(1,look.bottom);
   c.fillStyle=grad;c.fillRect(-pi,-1,TAU,2);
   function dot(x,y,a,b,color,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fillStyle=color;c.fill()
   }
   if(id===0)dot(.005,.655,.276,.24,'#e6c448',-.57);
   if(id===1){
    dot(.60,.977,.79,.41,'#95561e',-.09);
    for(const a of [-1,1]){
     dot(a*.65,.01,.113,.087,'#d67919');
     dot(a*.905,.038,.085,.074,'#da7916');
     dot(a*.805,-.16,.11,.077,'#dc7a1b');
     dot(a*.544,-.123,.068,.06,'#cb6816')
    }
   }
   if(id===2)dot(0,0,.32,.91,'#dcaf78');
   if(id===3){
    dot(-1.02,.39,.93,.509,'#523441',-.02);
    dot(.87,-.67,.91,.48,'#422635',.21);
    dot(-.108,.72,.135,.39,'#816578',.54)
   }
   if(id===5)dot(0,-.602,.61,.466,'#fff2ae');
   // Broad enamel glint and pin light shared by the illustrations.
   dot(-.742,.605,.25,.123,id===3?'#fbe2eb80':'#ffffffc4',.42);
   dot(-.99,.439,.061,.043,'#ffffff99')
  });
  const mat=printed(coat,46);
  mat.specular.setHex(0x191414);
  // A fine cocoa rim preserves the silhouette of the illustrated icon.
  const rim=shape(g,geo,outline);
  rim.scale.setScalar(1.033);
  rim.castShadow=rim.receiveShadow=false;
  const mesh=shape(g,geo,mat);
  mesh.receiveShadow=false;
 }
 // Tubular strokes give glasses, eyebrows and mouths real depth from the side.
 function stroke(parent,mat,points,r,closed=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),closed);
  const m=shape(parent,new T.TubeGeometry(curve,closed?40:20,r,8,closed),mat);
  m.castShadow=m.receiveShadow=false;
  return m
 }
 function makeFriend(d){
  const id=d.id,look=looks[id],{rx,ry,rz}=look;
  const base=group(),body=group(base),head=group(body),fur=paint(look.bottom,28);
  const ink=paint(look.ink,36),side=positions[id].x<0?1:-1;
  base.position.copy(positions[id]);
  const lift=(id===2||id===3)? .915:0;
  if(lift){
   shape(base,new T.CylinderGeometry(.57,.51,lift,32),paint('#894627'),0,lift/2,0);
   oval(base,d.scarf,0,lift,0,.645,.105,.645);
   ring(base,d.trim,0,lift,0,.625,.021)
  }
  shadow(base,0,.025,0,1.9,1.48);
  body.scale.setScalar(id===0?1.06:id===4? .89:.965);
  head.position.y=ry+.16;
  grainBody(head,id,look);
  const surface=(x,y)=>rz*Math.sqrt(Math.max(0,widthAt(look,y/ry)**2-(x/rx)**2));
  const eyes=[],happy=[],cheeks=[];
  const eyeX=rx*(id===2? .35:id===5? .284:.302);
  const eyeY=ry*(id===5? .27:id===2? .155:.191);
  const eyeR=id===3? .094:id===1? .079:id===5? .059:.068;
  for(const a of [-1,1]){
   const foot=oval(body,'#de822d',a*rx*.395,.107,.17,.165,.111,.216);
   foot.rotation.y=a*.22;
   const x=a*eyeX,y=eyeY,z=surface(x,y)+.008;
   const eye=group(head);eye.position.set(x,y,z);eye.rotation.y=a*.24;
   if(id===2){
    stroke(eye,ink,[[-a*.069,.04,0],[0,.015,.009],[a*.053,-.045,0]],.022)
   }else{
    oval(eye,ink,0,0,0,eyeR,eyeR,.041);
    if(id===3)oval(eye,'#ffe4df',0,0,.026,.061,.061,.026);
    else oval(eye,'#fff3d4',-.016,.025,.037,.012)
   }
   eyes.push(eye);
   const arc=group(head);arc.position.copy(eye.position);
   stroke(arc,ink,[[-.064,-.02,.028],[0,.026,.033],[.064,-.02,.028]],.017);
   happy.push(arc);
   if(look.blush){
    const big=id===0||id===4;
    const cx=a*rx*(big? .605:.66),cy=ry*(id===5? .019:big?-.157:-.064);
    const cheek=group(head);cheek.position.set(cx,cy,surface(cx,cy));
    cheek.rotation.order='YXZ';cheek.rotation.y=a*.68;cheek.rotation.x=-cy/ry;
    const r=big? .178:.124;
    const blush=oval(cheek,look.blush,0,0,-.016,r*1.1,r,.052);
    blush.castShadow=false;
    oval(cheek,'#fff3db',-r*.17,r*.51,.029,.033,.017,.008).rotation.z=.42;
    cheeks.push(cheek)
   }
   if(id===2||id===5){
    const glasses=id===2,metal=paint(glasses?'#b16213':'#cf6025',66);
    const r=glasses? .174:.153;
    const frame=[];
    for(let j=0;j<24;j++){
     const t=j*TAU/24,dx=r*Math.cos(t),dy=r*Math.sin(t);
     const xx=x+dx,yy=y+dy*(glasses? .87:1);
     frame.push([xx,yy,rz+.066-a*dx*.21])
    }
    if(glasses)stroke(head,metal,frame,.018,true);
    else stroke(head,metal,[...frame.slice(11),frame[0]],.017);
    stroke(head,metal,[[x-a*r,y,rz+.066+r*.21],[a*.019,y+.029,rz+.098],[0,y+.028,rz+.098]],.018);
    if(glasses)stroke(head,metal,[[x+a*r,y,rz+.031],[a*.508,y+.02,.435],[a*.59,y,.10]],.014)
   }
  }
  if(id===3)stroke(head,'#ffedeb',[[.114,.365],[.141,.337],[.189,.322]].map(([x,y])=>[x,y,surface(x,y)+.01]),.016);
  const smile=group(head),mouth=group(head),my=ry*(id===5? .016:id===2?-.026:-.038);
  mouth.position.set(0,my,surface(0,my)+.013);
  smile.position.copy(mouth.position);
  if(id===0){
   stroke(smile,ink,[[-.102,.017,-.004],[-.076,-.032,0],[0,-.044,.004],[.076,-.032,0],[.102,.017,-.004]],.017);
   for(const a of [-1,1])stroke(smile,ink,[[a*.098,.059,0],[a*.103,-.025,0],[a*.137,-.073,-.008]],.015)
  }else{
   const r=id===1? .169:id===3? .135:.102;
   for(const a of [-1,1])stroke(smile,id===3?'#fff0ee':ink,[[0,.027,.006],[a*r*.4,-.009,.004],[a*r*.83,-.01,-.006],[a*r,id===1?-.013:.017,-.008]],.017);
   if(id===1||id===2){
    const w=id===1? .112:.058;
    oval(smile,ink,0,-.035,-.005,w,.069,.024);
    oval(smile,'#fffdf4',0,-.035,.012,w-.025,.041,.012)
   }
  }
  oval(mouth,ink,0,0,0,.082,.088,.038);oval(mouth,'#ef796c',0,-.044,.026,.057,.034,.016);
  const palm=oval(body,fur,-side*(rx-.033),ry-.064,.19,.126,.163,.145);
  palm.rotation.z=side*.28;
  const hand=oval(scene,fur,0,0,0,.136,.137,.135),arm=shape(scene,tube,fur),chop=utensils3(d.scarf);
  return {base,body,head,hand,palm,arm,eyes,happy,cheeks,mouth,smile,side,lift,chop,rx,ry}
 }
 const models=diners.map(makeFriend);
 // Shared side plate and soup bowl occupy the space in front of Kome-maru.
 const saucer=group(),miso=group();
 saucer.position.set(2.89,.026,.54);
 saucer.scale.set(1,.94,.88);
 shadow(saucer,0,.01,0,1.93,1.73);
 ceramic(saucer,[[0,.014],[.48,.014],[.69,.067],[.858,.17],[.85,.206],[.8,.20],[.59,.103],[0,.083]],porcelain);
 ring(saucer,cobalt,0,.20,0,.827,.012);
 ring(saucer,cobalt,0,.12,0,.63,.006);
 for(let j=0;j<18;j++){
  const angle=TAU*j/18;
  oval(saucer,cobalt,.752*Math.cos(angle),.177,.752*Math.sin(angle),.022,.013,.022)
 }
 for(const a of [-1,0,1]){
  const leaf=oval(saucer,a?'#599134':'#85b937',a*.207,.18,-.245,.213,.024,.34);
  leaf.rotation.order='YXZ';leaf.rotation.y=-a*.7;leaf.rotation.x=.26;
 }
 function slab(parent,path,depth,color,bevel){
  const geo=new T.ExtrudeGeometry(path,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:18});
  geo.translate(0,0,-depth/2);
  return shape(parent,geo,paint(color,34))
 }
 function sliceOfEgg(){
  const piece=group(saucer),roll=new T.Shape();
  roll.moveTo(-.17,-.127);roll.lineTo(.17,-.127);
  roll.bezierCurveTo(.31,-.127,.29,.126,.18,.126);
  roll.lineTo(-.18,.126);roll.bezierCurveTo(-.29,.126,-.31,-.127,-.17,-.127);
  slab(piece,roll,.32,'#e79216',.044);
  const center=slab(piece,roll,.414,'#ffe477',.005);center.scale.set(.97,.96,1);
  const spiral=[];
  for(let j=0;j<54;j++){
   const a=.255*j,r=1-j/59;
   spiral.push([.208*r*Math.cos(a),.105*r*Math.sin(a),.21])
  }
  stroke(piece,'#f8aa1b',spiral,.011);
  for(let j=0;j<5;j++)oval(piece,'#ffc747',.09*(j-2),.17,.067*Math.sin(j*2),.031,.004,.057);
  return piece
 }
 function sliceOfPickle(){
  const piece=group(saucer),slice=new T.Shape();
  slice.moveTo(-.288,0);slice.bezierCurveTo(-.27,-.42,.27,-.42,.288,0);slice.closePath();
  const radish=slab(piece,slice,.102,'#ffce06',.018);
  radish.position.z=-.14;radish.rotation.x=-pi/2;
  const edge=[];
  for(let j=0;j<=28;j++)edge.push([.287*Math.cos(j*pi/28),.047,.312*Math.sin(j*pi/28)-.14]);
  stroke(piece,'#eb9512',edge,.011);
  for(let a=-2;a<=2;a++){
   const x=a*.075;
   stroke(piece,'#fff378',[[x*.4,.07,-.12],[x*.8,.07,-.034],[x*1.24,.07,.096-Math.abs(x)*.36]],.006)
  }
  for(const a of [-1,1])oval(piece,'#fff3ad',a*.095,.076,.027*a,.011,.009,.025).rotation.y=.59*a;
  return piece
 }
 const dishes={egg:Array.from({length:6},sliceOfEgg),takuan:Array.from({length:6},sliceOfPickle)};
 const lacquer=paint('#932819',62),inside=paint('#441c19',50);
 ceramic(miso,[[0,.014],[.223,.014],[.22,.088],[.3,.135],[.393,.246],[.46,.411],[.47,.5]],lacquer);
 ceramic(miso,[[.47,.5],[.433,.497],[.42,.374],[.335,.221],[.21,.121],[0,.096]],inside);
 ring(miso,'#ecad45',0,.492,0,.462,.012);
 ring(miso,'#3b1714',0,.034,0,.223,.016);
 const broth=group(miso);
 miso.scale.setScalar(.85);
 oval(broth,'#d99541',0,0,0,.418,.019,.418);
 for(let i=0;i<3;i++){
  const a=TAU*i/3;
  shape(broth,new T.BoxGeometry(.134,.066,.13),'#fff1cf',Math.cos(a)*.217,.01,Math.sin(a)*.217).rotation.y=a+.24
 }
 for(let i=0;i<9;i++){
  const a=i*2.4,r=.09+i*.027;
  ring(broth,i%2?'#477e2b':'#8bb23b',r*Math.cos(a),.022,r*Math.sin(a),.033,.012)
 }
 const bowlSeat=V(4.03,.014,-.28);
 const soupShade=shadow(scene,bowlSeat.x,.022,bowlSeat.z,1.1,1);
 function serveSides(f,bite,mouth,hand){
  const k=state.kitchen;
  saucer.visible=remaining()>0&&!!(k.boost||k.extra);
  // Leave room for Kin-maru when the last seat fills up.
  saucer.position.x=models[5].base.visible?3.36:2.89;
  miso.visible=soupShade.visible=remaining()>0&&k.broth>0;
  f.palm.position.set(.617,.586,.19);
  const both=k.boost&&k.extra;
  if(saucer.visible)for(const [id,pieces] of Object.entries(dishes)){
   const egg=id==='egg',n=k.portions[id];
   const eating=bite?.id===id;
   for(let j=0;j<pieces.length;j++){
    const piece=pieces[j];
    piece.visible=j<n&&k[dishesByClock[id]]>0;
    if(!piece.visible)continue;
    const z=both?(egg?-.175:.19):(j<3?-.18:.19);
    const layer=both&&j>=3?1:0;
    const size=egg? .69:.67;
    piece.position.set((j%3-1)*.397,(egg? .237:.205)+layer*(egg? .237:.115),z);
    piece.rotation.set(egg?0:.20,(1-j%3)*.16,0);
    piece.scale.setScalar(size);
    if(eating&&j===n-1&&!bite.chewing){
     const tip=saucer.localToWorld(piece.position.clone());
     tip.lerp(mouth,bite.lift);
     tip.y+=calm?0:Math.sin(pi*bite.lift)*.51;
     piece.position.copy(saucer.worldToLocal(tip.clone()));
     piece.rotation.x+=bite.lift*(egg? .1:.74);
     piece.scale.setScalar(size*bite.scale);
     if(!calm){
      const rest=f.body.localToWorld(V(-.88,1.01,.5));
      tip.lerp(rest,1-bite.reach);
      hand.lerp(tip,.34);hand.x-=.1;hand.y+=.125;
      const grip=hand.clone().lerp(tip,-.55);
      f.chop.pose(tip,grip,.18-.084*bite.grip,null)
     }
    }
   }
  }
  if(!miso.visible)return;
  const sip=bite?.soup&&!calm?bite:null;
  const a=sip?sip.lift*(1-sip.back):0,tilt=sip?sip.tilt:0;
  miso.rotation.set(-tilt*.49,f.body.rotation.y,0,'YXZ');
  const offset=V(0,.5,-.445).multiplyScalar(.85).applyQuaternion(miso.quaternion);
  miso.position.copy(bowlSeat).lerp(mouth.clone().sub(offset),a);
  miso.position.y+=Math.sin(pi*a)*.28;
  soupShade.material.opacity=1-a;
  if(sip){
   hand.lerp(miso.localToWorld(V(-.42,.24,0)),a);
   f.palm.position.lerp(f.body.worldToLocal(miso.localToWorld(V(.43,.25,0))),a)
  }
  const fill=k.broth/sipTime;
  broth.position.y=.15+.255*fill-.042*tilt;
  broth.scale.setScalar(.57+.43*fill);
  broth.rotation.x=tilt*.42
 }
 function showFriends(now){
  const sideBite=remaining()?tastingPose():null;
  const count=party().length;
  tea.visible=plate.visible=count<2;
  for(const [id,f] of models.entries()){
   const d=diners[id],visible=id<count;
   f.base.visible=f.arm.visible=f.hand.visible=visible;f.chop.base.visible=false;
   if(!visible)continue;
   const bite=id===0?sideBite:null;
   const meal=d.meal;
   let age=meal?now-meal.time:Infinity;
   if(bite)age=bite.chewing?bite.age-600:bite.open?200:Infinity;
   const chewing=age>390&&age<930,bounce=calm?0:Math.sin(now*.003+id*1.2)*.017;
   const jump=calm?0:Math.sin(pi*clamp((now-d.arrival)/620))*.51;
   f.body.position.y=f.lift+.025+bounce+jump;
   f.body.rotation.y=yaw+f.side*.18;
   f.head.rotation.x=-.27-(pitch-.435)*.78+(bite&&!calm? .29*(1-bite.lift)-.25*bite.tilt:0);
   f.body.rotation.z=chewing&&!calm?Math.sin(age*.032)*.054:0;
   f.mouth.scale.y=age<390?1.22:chewing? .49:.225;
   f.mouth.visible=age<930;f.smile.visible=!f.mouth.visible;
   for(let j=0;j<2;j++){
    const wink=(!bite&&tired(d))||chewing||(!calm&&(now+id*978)%4052<109);
    f.happy[j].visible=wink;f.eyes[j].visible=!wink;
   }
   for(const cheek of f.cheeks)cheek.scale.setScalar(chewing?1.12:1);
   const local=(a,b,c)=>f.body.localToWorld(V(a,b,c));
   const shoulder=local(f.side*f.rx*.72,f.ry-.015,.16),mouth=f.mouth.localToWorld(V(0,0,.052));
   const hand=local(f.side*f.rx,f.ry,.30);
   const carry=meal&&age<390&&meal.payload[0].world;
   if(id===0)serveSides(f,bite,mouth,hand);
   if(!bite&&((dining&&!tired(d))||carry)){
    let tip=local(f.side*1.06,1.14,.591);
    if(carry){
     const a=ease(clamp(age/390));tip.copy(carry).lerp(mouth,a);tip.y+=Math.sin(pi*a)*.53
    }else if(d.target>=0){
     const a=ease(clamp(1-(d.due-now)/420));
     tip.lerp(saved[d.target].pos,a);tip.y+=Math.sin(pi*a)*.42
    }
    hand.lerp(tip,.28);
    const grip=hand.clone().lerp(tip,-.31);
    f.chop.pose(tip,grip,carry? .068:.117,carry?meal.payload.slice(0,3):null)
   }
   f.hand.position.copy(hand);bar(f.arm,shoulder,hand,.106)
  }
 }
 let w=1,h=1,yaw=0,pitch=.435,power=1,unit=1;
 const vector=V(),ray=new T.Raycaster();
 function reframe(){
  const height=Math.max(compact?8.6:7.12,(compact?8.6:11.32)*h/w)/power;
  const distance=11.35;
  cam.fov=2*Math.atan(height/(2*distance))*180/pi;
  cam.setViewOffset(w,h,compact?0:-.078*w,compact?.024*h:-.027*h,w,h);
  cam.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,1.12+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);
  cam.lookAt(0,1.12,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  unit=h/height
 }
 function resize(width,height){
  w=width;h=height;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2460000/(w*h))));
  renderer.setSize(w,h,false);reframe()
 }
 function rotate(x,y){yaw-=x*.008;pitch=clamp(pitch+y*.006,.245,1.43);reframe()}
 function zoom(d){power=clamp(power*1.145**d,.8,2.27);reframe()}
 function reset(){yaw=0;pitch=.435;power=1;reframe()}
 function pick(a,b,touch){
  ray.setFromCamera({x:2*a-1,y:1-2*b},cam);
  const hits=ray.intersectObject(grains,false);
  const hit=hits.find(q=>state.board[q.instanceId]>=0);
  if(hit)return hit.instanceId;
  let best=-1,min=(touch?17:Math.max(6,unit*.091))**2;
  for(const p of spots){
   if(state.board[p.id]<0)continue;
   vector.copy(saved[p.id].pos).project(cam);
   const d=((vector.x*.5+.5-a)*w)**2+((.5-vector.y*.5-b)*h)**2;
   if(d<min){min=d;best=p.id}
  }
  return best
 }
 function pixel(v){
  vector.copy(v).project(cam);return [(vector.x+1)*w/2,(1-vector.y)*h/2]
 }
 function showPlayer(now){
  const m=flights.at(-1),a=m?clamp((now-m.time)/352):1;
  const scoopTool=usesPaddle()?paddle:usesSpoon()?spoon:null;
  player.base.visible=!scoopTool;spoon.base.visible=scoopTool===spoon;paddle.base.visible=scoopTool===paddle;
  for(const rod of player.handles)rod.material=paint(lacquers[state.kitchen.rank],55);
  focus.visible=selected>=0&&a>=1;
  if(focus.visible)focus.position.copy(saved[selected].pos).y+=.12;
  if(a<1||selected>=0){
   const tip=a<1?m.payload[0].world.clone():saved[selected].pos.clone();
   const lift=calm?0:clamp((a-.13)/.87);
   if(a<1)tip.add(V(1.66*lift**2,1.42*lift,3.73*lift*lift).applyAxisAngle(up,yaw));
   tip.y+=.036;
   const handle=tip.clone().add(V(2.55,1.73,-.22).applyAxisAngle(up,yaw));
   if(scoopTool)scoopTool.pose(tip,handle,a<1?m.payload:null);
   else player.pose(tip,handle,a<1? .076:.159,a<1?m.payload:null)
  }else if(scoopTool)scoopTool.pose(V(-.98,.057,2.23),V(1.42,.14,2.23),null);
  else player.pose(V(-1.43,.092,2.31),V(1.45,.185,2.23),.125,null);
 }
 function overlay(now){
  ink.clearRect(0,0,w,h);
  for(const p of spots){
   const [x,y]=pixel(saved[p.id].pos);p.x=x/w*204;p.y=y/h*156
  }
  if(!calm&&remaining()>spots.length){
   ink.save();ink.lineCap='round';
   for(let j=0;j<5;j++){
    const [x,y]=pixel(V((j-2)*.44,2.18,-.34));
    const t=(now/2560+j*.28)%1;
    ink.beginPath();ink.strokeStyle='rgba(255,250,220,'+(.36*Math.sin(t*pi))+')';ink.lineWidth=unit*.042;
    for(let i=0;i<23;i++){
     const f=t*.98+i*.016;
     ink.lineTo(x+unit*.061*Math.sin(f*8+now/796+j),y-unit*f)
    }
    ink.stroke()
   }
   ink.restore()
  }
  ink.save();
  if(miso.visible&&!calm){
   const [x,y]=pixel(miso.localToWorld(V(0,.54,0)));
   ink.save();ink.translate(x,y);ink.scale(unit/100,unit/100);steam(0,0,now,47);ink.restore()
  }
  for(const i of gold){
   const [x,y]=pixel(saved[i].pos),a=unit*(calm? .12:.102+.046*Math.sin(now*.008+i));
   ink.fillStyle='#fffbbc';ink.shadowColor='#ff9900';ink.shadowBlur=8;
   ink.beginPath();
   for(let j=0;j<8;j++){
    const r=j%2?a*.28:a;
    ink.lineTo(x+r*Math.cos(pi/4*j),y+r*Math.sin(pi/4*j))
   }
   ink.closePath();ink.fill()
  }
  ink.restore();
  function label(pos,txt,t){
   const [x,y]=pixel(pos);
   ink.save();ink.globalAlpha=clamp(2.6-t*2.6);ink.textAlign='center';ink.lineJoin='round';
   ink.font='bold '+clamp(unit*.18,13,27)+'px "BIZ UDGothic", sans-serif';
   ink.strokeStyle='#592d1f';ink.lineWidth=5;ink.fillStyle='#fff6c8';
   ink.strokeText(txt,x,y-18-28*t);ink.fillText(txt,x,y-18-28*t);ink.restore()
  }
  for(const m of flights){
   const p=m.payload[0];
   label(p.world,m.n===1?types[p.k].name+'  1粒':'ひとくち '+m.n+'粒',(now-m.time)/598)
  }
  for(const d of party())if(dining||tired(d)){
   const [x,y]=pixel(models[d.id].body.localToWorld(V(0,1.78,0)));
   drawEnergy(d,x,y,clamp(unit*.54,29,72))
  }
  for(const d of diners)if(d.meal){
   const t=(now-d.meal.time-385)/640;
   if(t>0&&t<1)label(models[d.id].body.localToWorld(V(0,1.66,0)),'＋'+d.meal.n+'粒',t)
  }
 }
 function frame(now){
  while(flights.length&&now-flights[0].time>598)flights.shift();
  const night=clamp(Math.sin(now/1440000*TAU)*1.65);
  sun.intensity=2.2-night*.83;sky.intensity=1.68-night*.39;
  room(now,night);showFriends(now);showPlayer(now);
  renderer.render(scene,cam);overlay(now)
 }
 return {resize,rotate,zoom,reset,updateGrains,frame,pick,pixel,position:i=>saved[i].pos.clone(),
  distance:(a,b)=>saved[a].pos.distanceToSquared(saved[b].pos),
  toSeat:(a,i)=>saved[a].pos.distanceToSquared(positions[i])}
}
