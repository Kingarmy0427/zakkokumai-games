// Scenery shares the table's coordinate system and camera. Only walls between
// the eye and the table are cut away as the player orbits the room.
function makeWashitsu(T,scene,cam){
 const v=(...p)=>new T.Vector3(...p),pi=Math.PI,random=rng(18953);
 const root=new T.Group();scene.add(root);
 const wallGroups=[],batch=new Map(),seasonal=[];
 const boxGeo=new T.BoxGeometry(),roundGeo=new T.SphereGeometry(1,16,10);
 const rockGeo=new T.DodecahedronGeometry(1,0),coneGeo=new T.ConeGeometry(1,1,10),postGeo=new T.CylinderGeometry(1,1,1,12);
 const natural=new T.MeshLambertMaterial({color:0xffffff});
 const glow=new T.MeshBasicMaterial({color:0xffffff});
 function group(a=0){
  const g=new T.Group();root.add(g);g.rotation.y=a;return g
 }
 function item(g,geometry,color,x,y,z,w,h,d,ax=0,ay=0,az=0,mat=natural){
  let bucket=batch.get(g);
  if(!bucket){bucket=new Map();batch.set(g,bucket)}
  const key=geometry.uuid+mat.uuid;
  if(!bucket.has(key))bucket.set(key,{geometry,mat,parts:[]});
  const matrix=new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az)),v(w,h,d));
  bucket.get(key).parts.push({matrix,color:new T.Color(color)})
 }
 const box=(g,...args)=>item(g,boxGeo,...args),ball=(g,...args)=>item(g,roundGeo,...args);
 const bark='#603023',oak='#995832',trim='#bd7541',black='#412228';
 function pigment(colors){
  const mat=new T.MeshLambertMaterial({color:colors[0]});seasonal.push({mat,colors});return mat
 }
 const grain=pigment(['#d4a43b','#eee9e6','#7da84f','#85b935']);
 const tips=pigment(['#ffe885','#f9f9ff','#d5de83','#a4dc46']);
 const leaves=pigment(['#ba5225','#819784','#ff9997','#428351']);
 // Woven straw floor with contrasting fabric borders.
 const floorY=-1.36;
 box(root,bark,0,floorY-.14,0,15.6,.25,15.6);
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  const x=(i-2.5)*2.48,z=(j-1)*4.96;
  box(root,(i+j)%2?'#c3a469':'#ceaf72',x,floorY, z,2.46,.045,4.94);
  box(root,'#445044',x-1.19,floorY+.025,z,.115,.025,4.94);
  for(let k=0;k<43;k++)box(root,'#ba975f',x,floorY+.024,z-2.4+k*.114,2.23,.005,.012)
 }
 // Ceiling slats fill the top of the view on narrow screens.
 const ceiling=group();
 box(ceiling,'#915138',0,6.45,0,15.25,.2,15.25);
 for(let i=-7;i<=7;i++){
  box(ceiling,bark,i,6.25,0,.12,.15,15);
  box(ceiling,bark,0,6.25,i,15,.15,.12)
 }
 // Feet of the round table.
 for(const x of [-2.67,2.67])for(const z of [-2.67,2.67]){
  item(root,postGeo,bark,x,-.75,z,.21,1.19,.21);
  item(root,postGeo,oak,x,-1.22,z,.24,.12,.24)
 }
 function lantern(g,x,z,y){
  item(g,postGeo,'#ffcd81',x,y,z,.39,1.1,.39,0,0,0,glow);
  for(let i=-4;i<=4;i++)item(g,postGeo,Math.abs(i)===4?bark:'#db975f',x,y+i*.132,z,.406,Math.abs(i)===4? .09:.013,.406);
  for(let i=0;i<6;i++)item(g,postGeo,oak,x+.391*Math.sin(i*pi/3),y,z+.391*Math.cos(i*pi/3),.019,1.1,.019);
  item(g,postGeo,bark,x,4.45+y/2,z,.024,8.9-y,.024)
 }
 function pine(g,x,y,z,s){
  item(g,postGeo,'#294954',x,y+.22*s,z,.49*s,.38*s,.49*s);
  item(g,postGeo,'#bdd7b7',x,y+.36*s,z,.5*s,.045*s,.5*s);
  item(g,postGeo,bark,x-.06*s,y+.92*s,z,.105*s,1.08*s,.105*s,0,0,.21);
  for(const [a,b,width] of [[-.48,1.05,.57],[.32,1.33,.5],[-.16,1.74,.52]]){
   item(g,postGeo,bark,x+s*a*.5,y+(b-.14)*s,z,.057*s,width*s,.057*s,0,0,a>0?-1:1);
   for(let k=0;k<5;k++)item(g,rockGeo,['#396441','#557b39','#7d9839'][k%3],x+(a+random()*.37-.16)*s,y+(b+random()*.18)*s,z+(random()-.5)*s*.42,width*s*.8,s*.233,s*.35);
  }
 }
 function shoji(g,x,w){
  box(g,'#ffdda5',x,2.52,-7.36,w,7.64,.14);
  for(let k=0;k<=5;k++)box(g,k%5===0?bark:oak,x+w*(k/5-.5),2.52,-7.23,k%5===0? .137:.054,7.64,.09);
  for(let h=-1.17;h<6.3;h+=.68)box(g,oak,x,h,-7.23,w,.054,.115);
  box(g,oak,x,-.88,-7.19,w,.84,.17);
  box(g,trim,x,-.46,-7.13,w,.043,.076)
 }
 for(let j=0;j<4;j++){
  const g=group(j*pi/2);wallGroups.push(g);
  for(const x of [-7.33,7.33])box(g,bark,x,2.8,-7.33,.33,8.46,.33);
  for(const y of [-1.23,5.25,6.16])box(g,bark,0,y,-7.32,14.8,.27,.37);
  if(j===0||j===1){
   const half=j===0?5.98:4.7;
   for(const sign of [-1,1]){
    const width=7.3-half;
    shoji(g,sign*(half+width/2),width);
    box(g,bark,sign*half,2.2,-7.15,.18,7.05,.25);
    box(g,trim,sign*(half-.08),2.2,-7.05,.036,7,.07);
   }
   // Timber veranda and a low balustrade.
   for(let k=0;k<11;k++)box(g,k%2?oak:trim,0,-1.32,-7.57-k*.19,14.9,.1,.182);
   for(let i=-7;i<=7;i++)box(g,bark,i,-.72,-9.15,.088,1.27,.089);
   for(const y of [-.15,-.96])box(g,oak,0,y,-9.15,14.7,.118,.17);
   box(g,oak,0,5.73,-7.31,14.8,.95,.15);
   if(j===0){
    lantern(g,5.08,-6.77,3.35);
    pine(g,-5.21,floorY+.05,-6.24,1.19)
   }else{
    lantern(g,-3.94,-6.74,3.3)
   }
  }else if(j===3){
   for(let n=-1.5;n<=1.5;n++)shoji(g,n*3.65,3.65);
   for(const x of [-.29,.29,-3.95,3.95])box(g,black,x,.69,-7.1,.12,.46,.08);
   for(const x of [-5.84,5.84])lantern(g,x,-6.28,2.9);
   // Open wooden shelves with tea bowls.
   for(let k=0;k<3;k++)box(g,bark,0,-1+k*1.05,-6.54,6.4,.13,1.11);
   for(const x of [-3.11,3.11])box(g,oak,x,-.03,-6.54,.15,2.56,1.16);
   for(const x of [-2.3,-1.55,.65,1.38,2.1]){
    item(g,postGeo,'#285279',x,.32,-6.57,.285,.39,.285);
    item(g,postGeo,'#ffedbd',x,.44,-6.57,.29,.069,.29)
   }
   pine(g,1.5,1.18,-6.52,.82);
   ball(g,'#49787e',-1.54,1.55,-6.57,.41,.442,.41);
   item(g,postGeo,'#244e53',-1.54,1.94,-6.57,.151,.48,.151)
  }else{
   // Alcove with a hanging scroll, vermilion sun and mountain relief.
   box(g,'#d6af77',0,2.52,-7.43,14.66,7.92,.21);
   for(const sign of [-1,1]){
    shoji(g,sign*5.66,3.33);lantern(g,sign*3.44,-6.62,3.2)
   }
   box(g,oak,0,-1.09,-6.36,8,.5,1.99);
   box(g,'#36595a',0,2.35,-7.16,2.87,5.24,.07);
   box(g,'#f9e5bb',0,2.35,-7.106,2.46,4.36,.04);
   ball(g,'#cd3a21',.32,3.18,-7.047,.536,.536,.036);
   for(const [x,y,r,h,col] of [[-.34,1.76,.82,1.59,'#808579'],[.48,1.51,.73,1.28,'#476564'],[-.43,1.13,.78,1.05,'#264b50']])
    item(g,coneGeo,col,x,y,-7.006,r,h,.062);
   for(const y of [-.27,4.98])item(g,postGeo,black,0,y,-7.075,.07,3.27,.07,0,0,pi/2);
   pine(g,-2.42,-.81,-6.12,1.13);
   ball(g,'#2b6870',2.45,-.15,-6.21,.54,.72,.54);
   item(g,postGeo,'#3a7379',2.45,.608,-6.21,.22,.62,.22)
  }
 }
 // Terraced fields, farmhouses and groves outside both open sides.
 box(root,'#729449',0,-4.12,0,49,.14,49);
 for(let side=0;side<2;side++){
  const g=group(side*pi/2);
  for(let j=0;j<6;j++){
   const y=-3.46-j*.1,z=-10.92-j*2.23;
   box(g,'#fff',0,y,z,39,.29,2.11,0,0,0,grain);
   box(g,'#728447',0,y+.14,z-1.03,39,.21,.21);
   for(let n=0;n<46;n++){
    const x=random()*38-19;
    box(g,'#fff',x,y+.16,z+random()*1.7-.86,random()*.87+.17,.07,.078,0,0,0,tips)
   }
   for(const x of [-12,-6,1,9])box(g,'#a27a47',x+j*.27,y+.15,z,.26,.11,2.19,0,-.134)
  }
  for(const x of [-10,-5.8,5.4,10.3]){
   const y=-2.78,z=-16-random()*2;
   box(g,'#fff0cb',x,y,z,2.95,2.31,1.93);
   for(let k=-1;k<=1;k++){
    box(g,bark,x+.84*k,y,z+1,.71,1.35,.06);
    box(g,'#ffcb78',x+.84*k,y+.25,z+1.04,.55,.63,.035,0,0,0,glow)
   }
   for(const d of [-1,1]){
    box(g,'#4e525f',x,y+1.43,z+d*.71,3.47,.19,1.69,d*.478);
    box(g,'#393f4b',x,y+1.02,z+d*1.47,3.56,.159,.137)
   }
   box(g,'#3a4350',x,y+1.89,z,3.6,.18,.2)
  }
  for(let i=0;i<55;i++){
   const x=random()*38-19,z=-13-random()*10;
   const s=.55+random()*.92;
   if(Math.abs(x)<2.6||Math.abs(Math.abs(x)-5.6)<1.8)continue;
   item(g,postGeo,bark,x,-3+s*.45,z,.105,s*2.04,.105);
   for(let k=0;k<4;k++){
    item(g,rockGeo,i%3===0?'#527445':'#fff',x+random()*.72-.36,-3.15+s*1.78+random()*.53,z+random()*.49,.72*s,.73*s,.74*s,0,random(),0,i%3===0?natural:leaves)
   }
  }
 }
 // Layered ridges with distinct silhouette and relief at each distance.
 const ridges=[];
 for(let j=0;j<3;j++){
  const vertices=[],indices=[],rad=23+j*5;
  for(let i=0;i<=112;i++){
   const a=i*2*pi/112,b=rad+1.25*Math.sin(8*a+j*1.7);
   const peak=-2.78+.49*Math.cos(a*13+j*3)+.8*Math.sin(a*6+j*2.3)+.18*Math.cos(a*37-j);
   for(const [r,y] of [[b,peak],[b-1.1,-3.63],[b-2.1,-6.4]])vertices.push(r*Math.sin(a),y,r*Math.cos(a));
   const k=i*3;
   if(i<112)for(let t=k;t<k+2;t++)indices.push(t,t+1,t+3,t+1,t+4,t+3)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false});
  ridges.push(material);root.add(new T.Mesh(geo,material))
 }
 // Batch the static parts per wall. Room geometry does not cast shadows onto the food.
 for(const [g,sets] of batch)for(const {geometry,mat,parts} of sets.values()){
  const inst=new T.InstancedMesh(geometry,mat,parts.length);
  parts.forEach(({matrix,color},i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,color)});
  g.add(inst)
 }
 const sky=new T.Mesh(new T.SphereGeometry(105,40,28),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{night:{value:0},day:{value:0}},
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;
  uniform float night,day;
  void main(){
   vec3 d=normalize(dir);
   float y=smoothstep(-.20,-.055,d.y);
   vec3 dusk=mix(vec3(1.,.37,.15),vec3(.23,.57,.92),y);
   dusk=mix(dusk,vec3(1.,.72,.33),.78*exp(-((d.y+.147)*18.)*((d.y+.147)*18.)));
   vec3 c=mix(dusk,mix(vec3(.76,.91,1.),vec3(.11,.51,1.),y),day);
   c=mix(c,mix(vec3(.18,.085,.23),vec3(.01,.016,.1),y),night);
   float dist=distance(d,normalize(vec3(.112,-.165,-1.)));
   c+=vec3(1.,.71,.31)*exp(-dist*17.)*(1.-night);
   c=mix(c,vec3(1.,.94,.65),1.-smoothstep(.032,.034,dist));
   vec2 cell=vec2(atan(d.x,d.z),d.y)*91.;
   float star=step(.964,fract(sin(dot(floor(cell),vec2(17.17,49.87)))*3231.91));
   c+=night*star*(1.-smoothstep(.01,.091,length(fract(cell)-.5)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.frustumCulled=false;scene.add(sky);
 scene.fog=new T.Fog(0xffd7b2,15.5,52);
 let lastSeason=-1;
 return function update(now,night){
  const season=Math.min(3,Math.floor(total()/250000));
  if(season!==lastSeason){
   for(const {mat,colors} of seasonal)mat.color.set(colors[season]);
   lastSeason=season
  }
  const day=clamp(-Math.sin(now/1440000*TAU)*1.4);
  sky.position.copy(cam.position);
  sky.material.uniforms.night.value=night;sky.material.uniforms.day.value=day;
  ceiling.visible=cam.position.y<6.1;
  ridges.forEach((m,i)=>m.color.set([0x7f7779,0xa78886,0xcd9887][i]).lerp(new T.Color([0x688684,0x85a0ac,0x9abbc9][i]),day).lerp(new T.Color([0x24243a,0x303457,0x46446a][i]),night));
  scene.fog.color.set(0xffc098).lerp(new T.Color(0xffebcf),day).lerp(new T.Color(0x302b50),night);
  natural.color.set(0xffffff).lerp(new T.Color(0x7970a8),night);
  for(const g of wallGroups){
   const a=g.rotation.y;
   g.visible=cam.position.x*Math.sin(a)+cam.position.z*Math.cos(a)>-5.7
  }
 }
}
