'use strict';
let options=[],seed=0,guard=false,selected=null,phase='turn',reviewIndex=0;
const player=p=>label(match,p);
const pos=(f,i)=>'ABCDEFG'[i%f.size]+(1+Math.floor(i/f.size));
function beginTurn(){
 const s=match;
 if(finished(s)){save(null);results();return}
 save(s);selected=null;guard=false;options=moves(s);
 const w=s.weather[round(s)];
 seed=s.stock[side(s)][w]?w:s.stock[side(s)].findIndex(x=>x);
 phase=robot(s)?'thinking':'turn';
 const q=question(s);
 if(q&&q.answer===undefined){phase='quiz';paint();quiz(q);return}
 paint();
 if(robot(s))later(800,()=>{
 const move=cpuMove(s);
 seed=move.g;guard=move.guard;selected=move;paint();later(650,()=>plant(move))
 })
}
function quiz(q){
 const s=match,p=side(s);
 const auto=robot(s);
 const box=document.createElement('div');box.className='mask';
 box.innerHTML=`<section class="panel quiz p${p}" role="dialog" aria-label="収穫クイズ">
 <div class="badge">${seasons[season(s)]}のクイズ　${player(p)}　正解で＋2点</div>
 <h3>${grains[q.g].clue[q.k]}はどれ？</h3><div class="row">
 ${q.choices.map(g=>`<button data-answer="${g}" ${auto?'disabled':''}>${face(g)}${grains[g].name}</button>`).join('')}</div>
 <div id="feedback">${auto?'CPU が考え中…':'答えをひとつ選んでね'}</div></section>`;
 main.append(box);
 function answer(g){
 if(q.answer!==undefined)return;
 q.answer=g;
 const ok=g===q.g;
 if(ok)s.quiz[p]+=2;
 save(s);beep(ok?920:220,.21);
 box.querySelectorAll('button').forEach(b=>{b.disabled=true;b.classList.toggle('correct',+b.dataset.answer===q.g)});
 $('feedback').innerHTML=`<b>${ok?'正解！ ＋2点':'正解は'+grains[q.g].name+'！'}</b><p>${grains[q.g].fact}</p>${auto?'':'<button id="next" class="primary">田んぼへ</button>'}`;
 if(auto)later(2100,beginTurn);else{$('next').onclick=beginTurn;$('next').focus({preventScroll:true})}
 }
 box.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answer(+b.dataset.answer));
 if(auto)later(850,()=>answer(rand(10)<[5,7,9][s.mode]?q.g:q.choices.find(g=>g!==q.g)))
}
function weather(s,r){
 if(r>=s.weather.length)return '<span>次は収穫！</span>';
 const w=s.weather[r],rain=w===0||w===2;
 return `<span>${icon(rain?'rain':'sun')} ${rain?'雨':'晴'}　${face(w)}${crops[w]} ＋1</span>`
}
function scores(s,active){
 return `<div class="scorebar">${[0,1].map(p=>{
 const a=score(s,p);
 return `<button class="p${p} ${p===active?'active':''}" data-detail="${p}">${face(p)}<div><b>${player(p)}</b><small>${a.mix?'彩り賞 ＋3':a.variety+' / 5種'}</small></div><strong>${a.points}<small>点</small></strong></button>`
 }).join('')}</div>`
}
function details(s){
 const rows=[0,1].map(p=>{
 const a=score(s,p);
 return [a.area,a.stars*2,a.mix,s.skill[p],s.sky[p],s.quiz[p],a.points]
 });
 return `<table><thead><tr><th>収穫点</th><th>${player(0)}</th><th>${player(1)}</th></tr></thead><tbody>${['田んぼ','星の追加点','彩り賞','作物の特技','天気','クイズ','合計'].map((name,i)=>`<tr><th>${name}</th><td>${rows[0][i]}</td><td>${rows[1][i]}</td></tr>`).join('')}</tbody></table>`
}
function plots(s,active,last){
 const f=fields[s.map],p=side(s);
 const visible=phase==='turn'||phase==='thinking'&&selected;
 return `<div id="plots" style="--n:${f.size}" class="p${active}">${s.board.map((b,i)=>{
 if(f.water.includes(i))return `<div class="plot pond" aria-label="池">${pond()}</div>`;
 const m=visible?options.find(a=>a.g===seed&&a.i===i):null;
 const here=selected?.i===i,hit=selected?.flip.includes(i),flipped=phase==='harvest'&&last?.flip.includes(i);
 const name=b?player(b.p)+' '+crops[b.g]+(b.guard?' かかし':''):m?'植える':'空き地';
 return `<button data-i="${i}" aria-label="${pos(f,i)} ${name}${f.stars.includes(i)?' 星':''}"
 class="plot ${b?'owned p'+b.p:m?'open':''} ${here?'selected':''} ${hit?'target':''} ${last?.i===i?'recent':''} ${flipped?'flipped':''}"
 style="--delay:${flipped?last.flip.indexOf(i)*.08:0}s" ${m&&phase==='turn'?'':'disabled'}>
 ${f.stars.includes(i)?icon('star'):''}${b?face(b.g):here?face(seed):m?'<b>＋</b>':''}
 ${b?.guard||here&&guard?`<i class="guard">${scarecrow()}</i>`:''}
 ${m?.flip.length&&!here?`<small>${m.flip.length}枚</small>`:''}
 ${flipped?'<em>GET!</em>':''}</button>`
 }).join('')}</div>`
}
function logline(m){
 if(!m)return '星のマスは3点。先に取る？';
 return `${player(m.p)}　${crops[m.g]}を ${pos(fields[match.map],m.i)} に植えた${m.guard?'（かかし）':''}${m.flip.length?'　'+m.flip.length+'枚ゲット！':''}`
}
function controls(s,p,last){
 const stock=s.stock[p],can=phase==='turn',m=selected;
 const title=phase==='harvest'?last.flip.length?last.flip.length+'枚ゲット！':'植えたよ！':phase==='thinking'?m?'CPU が選んだ場所':'CPU が考え中…':player(p)+' の番';
 let hint=options[0]?.free?'囲まれたよ。どこにでも植えられる！':'作物を選んで「＋」を押そう';
 if(m){
 const {plus,loss}=gain(s,m);
 hint=`自分 ＋${plus}点${loss?'　相手 −'+loss+'点　'+m.flip.length+'枚ゲット':m.sky||m.skill?'　（ボーナス ＋'+(m.sky+m.skill)+'点込み）':fields[s.map].stars.includes(m.i)?'　星の田んぼ！':''}`
 }else if(!can)hint=logline(last);
 return `<div class="turn p${p}"><b>${title}</b><span>残り ${stock.reduce((a,b)=>a+b,0)} 手</span></div>
 <div class="forecast"><div>今回 ${weather(s,round(s))}</div><div>次回 ${weather(s,round(s)+1)}</div></div>
 <div class="seeds">${range(5).map(g=>`<button data-seed="${g}" aria-pressed="${g===seed}" class="${stock[g]?'':'used'}" ${!stock[g]||!can?'disabled':''}>${face(g)}<span>${crops[g]}</span><small>×${stock[g]}</small></button>`).join('')}</div>
 <div class="skill">${icon('sprout')} ${skills[seed]}</div>
 <div class="fieldFact">${farming[seed]}</div>
 <button id="guard" aria-pressed="${guard}" ${can&&s.guard[p]?'':'disabled'}>${scarecrow()}<b>かかし</b><span>${!s.guard[p]?'使用済み':guard?'このマスを守る！':'1回だけずっと守れる'}</span><i>${guard?'✓':'＋'}</i></button>
 <div id="hint" aria-live="polite">${hint}</div>
 <button id="plant" class="primary" ${can&&m?'':'disabled'}>${can?(m?pos(fields[s.map],m.i)+' に '+crops[seed]+'を植える':'場所を選んでね'):title}</button>`
}
function paint(){
 const s=match,f=fields[s.map],reviewing=phase==='review',last=s.history.at(-1);
 const v=reviewing?s.history[reviewIndex].snapshot:s;
 const entry=reviewing?s.history[reviewIndex]:last;
 const p=phase==='harvest'?last.p:side(v);
 const r=Math.min(total(f)-1,round(v));
 document.body.className='play season'+season(v);
 main.innerHTML=`<div class="matchTitle"><strong>${f.name}</strong><span>${mode===3?'ふたり対戦':'CPU・'+levels[mode]}</span><b>${seasons[season(v)]}　${r+1} / ${total(f)} 回目</b></div>
 <div class="fieldWrap panel">
 <div class="leftField">${scores(v,reviewing?-1:p)}${plots(v,p,entry)}
 <div class="log">${logline(entry)}</div></div>
 <div class="fieldInfo p${p}">${reviewing?reviewControls(v):controls(s,p,last)}</div></div>`;
 main.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>show(`<h2>得点の内訳</h2>${details(v)}<p>星は1枚につき追加で2点。5種類の作物がそろうと彩り賞で3点だよ。</p>`));
 if(reviewing){
 $('prev').onclick=()=>{reviewIndex--;paint()};$('next').onclick=()=>{reviewIndex++;paint()};$('results').onclick=results;
 $('slider').onchange=e=>{reviewIndex=+e.target.value;paint();$('slider').focus({preventScroll:true})};return
 }
 if(phase!=='turn')return;
 main.querySelectorAll('[data-seed]:enabled').forEach(b=>b.onclick=()=>{
 seed=+b.dataset.seed;selected=options.find(m=>m.g===seed&&m.i===selected?.i)||null;
 beep();paint()
 });
 $('guard').onclick=()=>{guard=!guard;beep(guard?800:400);paint()};
 main.querySelectorAll('.open:enabled').forEach(b=>b.onclick=()=>{
 const i=+b.dataset.i;
 selected=selected?.i===i?null:options.find(m=>m.g===seed&&m.i===i);
 beep(605);paint()
 });
 $('plant').onclick=()=>{if(selected&&phase==='turn')plant({...selected,guard})}
}
function plant(m){
 const s=match;
 const next=advance(s,m);
 // Keep compact board snapshots for the end-of-game replay, without nesting the history.
 const {history,questions,...snapshot}=next;
 history.push({...m,snapshot:{...snapshot,move:s.move,quiz:s.quiz.slice()}});
 match=next;selected=null;guard=false;phase='harvest';options=[];
 if(finished(next))save(null);else save(next);
 paint();beep(440,.14);
 m.flip.forEach((_,i)=>beep(585+i*75,.13,.11+i*.08));
 later(550+(m.flip.length?420+m.flip.length*80:0),beginTurn)
}
function reviewControls(s){
 return `<h2>対戦をふり返る</h2>${details(s)}
 <input id="slider" type="range" min="0" max="${match.history.length-1}" value="${reviewIndex}" aria-label="手数">
 <div class="row"><button id="prev" class="secondary" ${reviewIndex?'':'disabled'}>前の手</button>${reviewIndex+1} / ${match.history.length}<button id="next" class="secondary" ${reviewIndex===match.history.length-1?'disabled':''}>次の手</button></div>
 <button class="primary" id="results">結果へ</button>`
}
function results(){
 const s=match,a=score(s,0).points,b=score(s,1).points;
 if(phase!=='review')[525,660,785,1047].forEach((n,i)=>beep(n,.25,i*.12));
 phase='review';selected=null;reviewIndex=s.history.length-1;paint();
 const best=s.history.reduce((a,b)=>a.flip.length>=b.flip.length?a:b);
 function review(){hide();paint()}
 show(`<div class="badge">${fields[s.map].name} の収穫祭</div>
 <h2>${a===b?'引き分け！':player(+(b>a))+' の勝ち！'}</h2>${details(s)}
 <p>${best.flip.length?'一度に最多　'+player(best.p)+' が'+crops[best.g]+'で'+best.flip.length+'枚ゲット！':'星のマスは1枚で3点。次は星をはさんでみよう！'}</p>
 <button class="secondary" id="review">対戦をふり返る</button>
 <div class="row"><button id="exit" class="secondary">タイトルへ</button><button id="again" class="primary">先後を交代して再戦</button></div>`,review);
 $('review').onclick=review;$('exit').onclick=home;$('again').onclick=()=>start(newGame(s.map,s.mode,1-s.first))
}
