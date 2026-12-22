'use strict';
const grains=[
 {name:'白米',who:'こめまる',fact:'白米は、玄米からぬかや胚芽を取り除いたお米。ごはんの炭水化物は体を動かすエネルギー源だよ。',clue:['玄米を精米してできる白いお米','こめまるの好物。白いごはんの主役','稲からとれた玄米を精米した白い粒']},
 {name:'大豆',who:'まめすけ',fact:'大豆は豆の仲間。たんぱく質を含み、豆腐や納豆、みそにもなるよ。',clue:['豆腐や納豆の材料になる豆','みそにもなる、まめすけの好物','若いうちに収穫すると枝豆になる豆','豆乳やきな粉の材料になる豆']},
 {name:'もち麦',who:'むぎぽん',fact:'もち麦は、もち性の大麦。食物繊維を含み、もちもちした食感が楽しめるよ。',clue:['もちもちした食感の大麦','むぎぽんの好物。食物繊維を含む麦','お米に混ぜる、もち性の大麦']},
 {name:'黒米',who:'くろもち',fact:'黒米は、ぬかの部分に紫色の色素があるお米。一緒に炊いた白いごはんにも色がつくよ。',clue:['白米と炊くと紫色がつくお米','ぬかに紫色の色素があるお米','くろもちの好物。黒っぽく見えるお米']},
 {name:'あわ',who:'あわぴよ',fact:'あわは、小さな粒の雑穀。黄色いものがあり、鉄も含んでいるよ。漢字では「粟」と書くよ。',clue:['漢字で「粟」と書く雑穀','あわぴよの好物。鉄を含む小さな粒','小さな黄色い粒が穂にたくさんつく「粟」']},
];

const $=id=>document.getElementById(id),main=$('main'),dlg=$('dialog');
const levels=['やさしい','ふつう','むずかしい','ふたり'];
const seasons=['春','夏','秋'];
let map=0,mode=1,match=null,sound=true,context,scheduled=null;
const saveKey='tsubu-field-v2';
const label=(s,p)=>p?(s.mode===3?'2P':'CPU'):'1P';
const robot=s=>side(s)===1&&s.mode!==3;
const card=(g,title,text)=>`<article>${face(g)}<div><h3>${title}</h3>${text}</div></article>`;
function save(s){
 try{if(s)localStorage.setItem(saveKey,JSON.stringify(s));else localStorage.removeItem(saveKey);return true}catch{return false}
}
function saved(){
 try{
 const s=JSON.parse(localStorage.getItem(saveKey));
 if(s&&fields[s.map]&&s.board.length===fields[s.map].size**2&&!finished(s)&&s.move===s.history.length)return s
 }catch{}
 return null
}
function beep(n=550,time=.09,delay=0){
 if(!sound||!window.AudioContext)return;
 try{
 context??=new AudioContext();if(context.state==='suspended')context.resume();
 const os=context.createOscillator(),gain=context.createGain(),t=context.currentTime+delay;
 os.frequency.value=n;os.type='sine';gain.gain.setValueAtTime(.064,t);gain.gain.exponentialRampToValueAtTime(.001,t+time);
 os.connect(gain).connect(context.destination);os.start(t);os.stop(t+time)
 }catch{}
}
function later(ms,fn){
 clearTimeout(scheduled);
 function check(){if(dlg.open||document.hidden)scheduled=setTimeout(check,180);else fn()}
 scheduled=setTimeout(check,ms)
}
function hide(){dlg.close()}
function show(html,close=hide,wide=false){
 dlg.className=wide?'wide':'';
 dlg.innerHTML=`<button class="close circle" aria-label="閉じる" id="close">${icon('close')}</button>${html}`;
 $('close').onclick=close;dlg.oncancel=e=>{e.preventDefault();close()};
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function nav(){
 $('nav').innerHTML=`<button id="guide" aria-label="遊び方"><b>？</b><span>遊び方</span></button><button id="book" aria-label="雑穀図鑑">${icon('book')}<span>雑穀図鑑</span></button><button class="circle" id="audio" aria-label="音の切り替え" aria-pressed="${sound}">${icon(sound?'sound':'mute')}</button>`+(match?`<button class="circle" id="leave" aria-label="対戦メニュー">${icon('pause')}</button>`:'');
 $('book').onclick=book;$('guide').onclick=guide;$('audio').onclick=()=>{sound=!sound;nav();beep()};
 if(match)$('leave').onclick=pause
}
function book(){
 show(`<h2>雑穀図鑑</h2><div class="facts">${grains.slice(0,5).map((g,i)=>card(i,g.name+'　<small>'+g.who+'</small>',g.fact+'<br><b>'+crops[i]+'の特技　'+skills[i]+'</b>')).join('')}</div><p class="fine">特技と天気の効果はゲームの中だけのルールだよ。</p>`,hide,true)
}
function guide(){
 show(`<h2>遊び方</h2>
 <div class="example">${[0,1,1,0].map((p,i)=>`<span class="p${p}">${i===3?'＋':face(p)}</span>`).join('')}${icon('right')}${[0,1,1,0].map(p=>`<span class="p0">${face(p)}</span>`).join('')}</div>
 <ol><li><b>作物と場所を選ぶ</b><br>自分の田んぼの上下左右にある「＋」を選んで、点数を見てから「植える」。あわは斜めにも届くよ。囲まれたら空き地を自由に選べるよ。</li>
 <li><b>相手をはさんで自分の陣地に</b><br>縦・横・斜めにすき間なくはさむと、間にある田んぼが全部自分の色になるよ。池は越えられないよ。</li>
 <li><b>かかしは1人1回</b><br>「かかし」を選んで植えると、そのマスは最後まで守られるよ。相手はそこをまたいではさめないよ。</li>
 <li><b>秋の終わりに収穫</b><br>1マス1点、星のマスは3点。5種類を持っている間は彩り賞で＋3点。特技、天気、夏と秋のクイズの点は奪われないよ。</li></ol>
 <button id="ok" class="primary">わかった！</button>`,hide,true);
 $('ok').onclick=hide
}
function pause(){
 if(!match||dlg.open)return;
 const canSave=finished(match)||save(match);
 show(`<h2>ひと休み</h2><p>${finished(match)?'収穫が終わったよ。':canSave?'タイトルに戻っても、この端末で続きを遊べるよ。':'このブラウザでは保存できません。タイトルに戻ると対戦が終了します。'}</p>
 <div class="row"><button class="secondary" id="exit">タイトルへ</button><button id="back" class="primary">もどる</button></div>`);
 $('back').onclick=hide;$('exit').onclick=home
}
function mini(f){
 const cells=range(f.size**2).map(i=>{
 const x=i%f.size*10,y=Math.floor(i/f.size)*10;
 const fill=i===0?'#ff6955':i===f.size**2-1?'#3597dd':f.water.includes(i)?'#77d6ee':f.stars.includes(i)?'#ffb52b':'#9cc959';
 return `<rect x="${x}" y="${y}" width="9" height="9" rx="1.5" fill="${fill}"/>`
 });
 return svg(f.size*10,f.size*10,cells.join(''))
}
function home(){
 clearTimeout(scheduled);match=null;hide();nav();document.body.className='menu';
 const resume=saved();
 main.innerHTML=`<div class="hero">
 <div class="lead"><b class="ribbon">${icon('sprout')} 田んぼの知恵くらべ</b>
 <h1><span>雑穀米</span>陣取り合戦</h1><p>植えて、はさんで、めざせ大豊作！</p></div>
 <div class="farm">${farmArt()}</div></div>
 <div class="setup panel">
 <h3>田んぼを選ぼう</h3>
 <div class="maps">${fields.map((f,i)=>`<button data-map="${i}">${mini(f)}<span><b>${f.name}</b><small>${f.size}×${f.size}　各${total(f)}手</small></span></button>`).join('')}</div>
 <p id="desc"></p>
 <div class="opponent"><div><h3>対戦相手</h3><div class="modes">${levels.map((l,i)=>`<button data-mode="${i}"><small>${i===3?'1台で':'CPU'}</small>${l}</button>`).join('')}</div></div>
 <div class="start">${resume?`<button id="resume" class="secondary">続きから <small>${fields[resume.map].name}・${round(resume)+1}回目</small></button>`:''}
 <button id="go" class="primary">${resume?'新しく始める':'対戦スタート'} ${icon('right')}</button></div></div></div>`;
 function pick(){
 main.querySelectorAll('[data-map]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.map===map));
 main.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===mode));
 $('desc').textContent=fields[map].desc
 }
 main.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>{map=+b.dataset.map;pick();beep()});
 main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;pick();beep()});
 pick();
 if(resume)$('resume').onclick=()=>start(resume);
 $('go').onclick=()=>{
 if(!resume){start(newGame(map,mode));return}
 show('<h2>新しく始める？</h2><p>途中の対戦は上書きされるよ。</p><div class="row"><button class="secondary" id="back">もどる</button><button class="primary" id="yes">始める</button></div>');
 $('back').onclick=hide;$('yes').onclick=()=>start(newGame(map,mode))
 };
 scrollTo(0,0)
}
function start(s){
 clearTimeout(scheduled);hide();match=s;map=s.map;mode=s.mode;nav();scrollTo(0,0);beep(740);beginTurn()
}
window.addEventListener('keydown',e=>{
 if(!match||dlg.open)return;
 if(e.key==='Escape'){e.preventDefault();pause()}
});
$('logo').innerHTML=face(0)+'<strong>つぶつぶ<span>合戦</span></strong>';
$('logo').onclick=()=>match?pause():home();$('world').innerHTML=scene();home()
