'use strict';
const fields=[
 {name:'はじまりの里',size:5,water:[],stars:[4,12,20],stock:[2,2,2,2,2],desc:'真ん中の星をめぐる短期戦'},
 {name:'ふたご池',size:6,water:[8,9,26,27],stars:[4,14,21,31],stock:[3,3,3,2,3],desc:'池を回り込み、両側からはさもう'},
 {name:'黄金の棚田',size:7,water:[9,12,22,26,36,39],stars:[6,16,24,32,42],stock:[4,4,4,4,4],desc:'離れた星をねらう大きな田んぼ'}
];
const crops=['稲','大豆','もち麦','黒米','あわ'];
const skills=['どこに植えても ＋1点','相手の上下左右に植えると ＋2点','上下左右に味方が2枚以上で ＋2点','相手をはさむと ＋3点','ななめのマスにも植えられる'];
const farming=['稲の種は「種もみ」。田んぼに植えるのは育てた苗だよ。','枝豆は、まだ若いうちに収穫した大豆だよ。','もち麦は、もちもちした食感の大麦だよ。','黒米と炊くと、白いごはんにも紫色がつくよ。','あわは穂に小さな実をたくさんつけるよ。'];
const range=n=>Array.from({length:n},(_,i)=>i);
const rand=n=>Math.floor(Math.random()*n);
function shuffle(list){
 const a=list.slice();
 for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const total=f=>f.stock.reduce((a,b)=>a+b,0);
const directions=[[0,-1],[1,0],[0,1],[-1,0],[1,1],[-1,-1],[-1,1],[1,-1]];
// A ray ends at the border or the water. Precompute the same geometry for humans and CPU.
for(const f of fields){
 const n=f.size;
 f.rays=range(n*n).map(i=>directions.map(([dx,dy])=>{
 const line=[];
 for(let x=i%n+dx,y=Math.floor(i/n)+dy;x>=0&&y>=0&&x<n&&y<n;x+=dx,y+=dy){
 const j=x+n*y;if(f.water.includes(j))break;line.push(j)
 }
 return line
 }));
 f.values=range(n*n).map(i=>f.stars.includes(i)?3:1)
}
function newGame(map,mode,first=0){
 const f=fields[map],board=Array(f.size**2).fill(null);
 board[0]={p:0,g:0};board[board.length-1]={p:1,g:0};
 return {map,mode,first,board,move:0,stock:[...range(2).map(()=>f.stock.slice())],guard:[true,true],
  skill:[0,0],sky:[0,0],quiz:[0,0],taken:[0,0],weather:shuffle(f.stock.flatMap((n,g)=>Array(n).fill(g))),
  questions:shuffle(range(5)).slice(0,4).map(g=>({g,k:rand(grains[g].clue.length),choices:shuffle([g,...shuffle(range(5).filter(x=>x!==g)).slice(0,2)])})),history:[]}
}
const side=s=>(s.first+s.move)%2;
const round=s=>Math.floor(s.move/2);
const finished=s=>s.move>=2*total(fields[s.map]);
function season(s){
 const r=round(s),n=total(fields[s.map]);
 return r<Math.round(.3*n)?0:r<Math.round(.7*n)?1:2
}
function question(s){
 const n=total(fields[s.map]),i=[Math.round(.3*n),Math.round(.7*n)].indexOf(round(s));
 return i<0?null:s.questions[2*i+s.move%2]
}
function score(s,p){
 let area=0,stars=0;const set=new Set();
 s.board.forEach((cell,i)=>{if(cell?.p===p){area++;set.add(cell.g);if(fields[s.map].values[i]===3)stars++}});
 const mix=set.size===5?3:0;
 return {area,stars,mix,variety:set.size,points:area+stars*2+mix+s.skill[p]+s.sky[p]+s.quiz[p]}
}
function moves(s){
 if(finished(s))return [];
 const p=side(s),f=fields[s.map],b=s.board,result=[];
 const spaces=[];
 for(let i=0;i<b.length;i++){
 if(b[i]||f.water.includes(i))continue;
 let ally=0,foe=0,diag=0;
 const flip=[];
 f.rays[i].forEach((line,d)=>{
 const near=b[line[0]];
 if(!near)return;
 if(d<4){if(near.p===p)ally++;else foe++}
 else if(near.p===p)diag++;
 let count=0;
 for(const j of line){
 const cell=b[j];if(!cell)break;
 if(cell.p===p){if(count)flip.push(...line.slice(0,count));break}
 if(cell.guard)break;
 count++
 }
 });
 spaces.push({i,ally,foe,diag,flip})
 }
 const free=!spaces.some(m=>m.ally);
 for(const {i,ally,foe,diag,flip} of spaces){
 const skill=[1,foe?2:0,ally>=2?2:0,flip.length?3:0,0];
 for(let g=0;g<5;g++){
 if(!s.stock[p][g]||(!free&&!ally&&!(g===4&&diag)))continue;
 result.push({i,g,p,flip,free,guard:false,skill:skill[g],sky:Number(s.weather[round(s)]===g)})
 }}
 return result
}
// Only the board and the current player's inventory change during a hypothetical move.
function advance(s,m){
 const {p,i,g,flip,guard}=m;
 const next={...s,move:s.move+1,board:s.board.slice(),stock:s.stock.slice()};
 next.stock[p]=s.stock[p].slice();next.stock[p][g]--;
 for(const key of ['skill','sky','guard','taken'])next[key]=s[key].slice();
 next.board[i]={p,g,guard};
 for(const j of flip)next.board[j]={...s.board[j],p};
 if(guard)next.guard[p]=false;
 next.skill[p]+=m.skill;next.sky[p]+=m.sky;next.taken[p]+=flip.length;
 return next
}
function gain(s,m){
 const next=advance(s,m);
 const plus=score(next,m.p).points-score(s,m.p).points;
 const loss=score(s,1-m.p).points-score(next,1-m.p).points;
 return {plus,loss}
}
function cpuMove(s){
 const opts=moves(s);
 if(s.mode===0){
 const pick=opts[rand(opts.length)];
 return {...pick,guard:s.guard[1]&&(rand(9)===0||fields[s.map].stars.includes(pick.i)||s.move>=s.weather.length*2-2)}
 }
 const strong=s.mode===2;
 function evaluate(t){
 const p=side(t),f=fields[t.map];
 const own=t.board.reduce((bits,b)=>b?.p===p?bits|(1<<b.g):bits,0);
 const byPlace=new Map();
 for(const m of moves(t)){
 const value=m.skill+m.sky+f.values[m.i]+m.flip.reduce((sum,i)=>sum+f.values[i]*2,0)+((own&(1<<m.g))?0:1);
 if((byPlace.get(m.i)?.value??-1)<value)byPlace.set(m.i,{m,value})
 }
 return [...byPlace.values()].sort((a,b)=>b.value-a.value).slice(0,strong?9:5).map(e=>e.m)
 }
 const diff=t=>score(t,1).points-score(t,0).points;
 const finalRound=round(s)===s.weather.length-1;
 const candidates=evaluate(s).flatMap(m=>s.guard[1]?[m,{...m,guard:true}]:[m]);
 let best=-Infinity,chosen;
 for(const m of candidates){
 const t=advance(s,m);
 let worst=Infinity;
 for(const reply of evaluate(t)){
 const u=advance(t,reply);let value=diff(u);
 if(strong&&!finished(u)){
 const future=evaluate(u).slice(0,5).map(o=>diff(advance(u,o)));
 value+=.66*(Math.max(...future)-diff(u))
 }
 worst=Math.min(worst,value)
 }
 const weight=finished(t)?0:strong?.87:.48;
 const shield=m.guard?(finalRound?1:fields[s.map].values[m.i]===3?.5:-1.3):0;
 const value=diff(t)*(1-weight)+(isFinite(worst)?weight*worst:0)+shield+Math.random()*(strong?.1:1.35);
 if(value>best){best=value;chosen=m}
 }
 return chosen
}
