const ids=['02','01','05','06','12','07'];
function portrait(g){return 'assets/character_'+ids[g]+'.png'}
function face(g,c=''){return `<img class="face ${c}" draggable="false" src="${portrait(g)}" alt="${grains[g].name}">`}
function svg(w,h,body,attrs=''){return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" ${attrs}>${body}</svg>`}
function icon(name){
 const shapes={
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8 M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3Z M16 9l6 6m0-6-6 6"/>',
 home:'<path d="M2 11 12 3 22 11M5 9v12h5v-7h4v7h5V9"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 star:'<path fill="#ffcd33" stroke="#b77119" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
 sun:'<circle cx="12" cy="12" r="5" fill="#ffcd30"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 rain:'<path fill="#c2edff" d="M6 15a4 4 0 0 1-1-8 7 7 0 0 1 13 0 4 4 0 0 1 0 8Z"/><path d="m8 18-1 3m6-3-1 3m6-3-1 3"/>',
 sprout:'<path fill="#a1d044" d="M12 20v-7Q3 14 2 5q9-1 10 8Q12 3 22 3q0 10-10 10"/>',
 rotate:'<path d="M20 11a8 8 0 1 0-2 7M15 11h6V5"/>',drop:'<path d="m5 6 7 6 7-6M5 13l7 6 7-6"/>'
 };
 return svg(24,24,shapes[name],'class="icon" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"')
}
function scene(){
 let hills='',trees='',lines='';
 for(let i=0;i<34;i++){
 const x=i*47,y=535+23*Math.sin(i/2),h=37+(i*17%40);
 trees+=`<g transform="translate(${x} ${y})"><path stroke="#7e9c54" stroke-width="8" d="M0 0v-35"/><ellipse cy="-${h*.68}" rx="26" ry="${h*.68}" fill="${['#80bc72','#68b776','#9ace65'][i%3]}"/></g>`;
 lines+=`<path d="M750 480L${(i-16)*330+750} 930" stroke="#fff992" stroke-width="14" opacity=".57"/>`
 }
 for(let i=0;i<3;i++)hills+=`<path fill="${['#9edbce','#7bc8aa','#add96d'][i]}" d="M-10 ${340+i*65}q150 -180 360 0t370 0t390 0t450 0v500H-10Z"/>`
 return svg(1500,900,`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#83d8f9"/><stop offset=".6" stop-color="#fffdce"/></linearGradient><linearGradient id="field" x2=".2" y2="1"><stop stop-color="#c7e660"/><stop offset="1" stop-color="#83c342"/></linearGradient></defs><rect width="1500" height="900" fill="url(#sky)"/>
 <g fill="#fff" opacity=".84"><path d="M-20 145q47-82 99-29 66-145 162-8 60-23 92 36Z M1070 192q25-69 93-49 88-122 169-13 69-48 122 23 63-8 88 40Z M600 95q24-50 72-36 48-90 126 0 61-12 95 36Z"/></g>
 ${hills}${trees}<path fill="url(#field)" d="M0 510Q570 554 1500 505V900H0Z"/>${lines}
 <path d="M0 613Q630 660 1500 570M0 788Q600 703 1500 742" fill="none" stroke="#fff2a1" stroke-width="24"/>
 <path fill="#70ae43" d="M0 760q100-70 165 50 112-41 175 100H0ZM1500 720q-100-20-128 90-128-48-225 100h353Z"/>`,'preserveAspectRatio="xMidYMid slice"')
}
const mascot=(g,x,y,s,rot=0)=>`<image href="${portrait(g)}" x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" transform="rotate(${rot} ${x} ${y})"/>`;
function farmArt(){
 let tiles='',figs='';
 const map=[0,2,0,0,1,1,2,0,1,1,2,2,0,1,0,2];
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 const x=295+(i-j)*62,y=66+(i+j)*31,g=map[i+4*j];
 tiles+=`<g transform="translate(${x} ${y})"><path d="M-62 0v14l62 32 62-32V0Z" fill="#ae6329" stroke="#83441f" stroke-width="3"/><path d="M-62 0 0-31 62 0 0 31Z" fill="${['#aedb55','#ff9984','#7ee0ed'][g]}" stroke="#ffefab" stroke-width="4"/>${!g?'<path d="M0 8Q-23 3-21-10-7-8 0 5Q4-11 19-13 18 1 0 8" fill="#509738"/>':''}</g>`;
 }
 function flag(x,y,c){return `<g transform="translate(${x} ${y})" stroke="#764527" stroke-width="5" stroke-linejoin="round"><path d="M0 0V-99" stroke-linecap="round"/><path fill="${c}" d="M0-93 67-71 0-51Z"/><circle cy="-99" r="6" fill="#ffdb58"/></g>`}
 for(let [x,y] of [[55,150],[505,233],[145,277],[420,50]])figs+=`<path fill="#fff480" stroke="#e79029" stroke-width="2" d="M${x} ${y}l6-14 6 14 13 6-13 5-6 14-6-14-13-5Z"/>`;
 return svg(590,320,tiles+flag(115,158,'#ff6051')+flag(439,145,'#36aafa')+mascot(3,333,81,91,10)+mascot(2,424,143,116,13)+mascot(1,178,141,130,-13)+mascot(0,285,198,143,8)+figs)
}

function scarecrow(){
 return svg(64,70,`<g stroke="#744223" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M32 41v26M4 46h56" stroke-width="6"/><path d="M23 38 9 41l3 13 9-3-3 10h28l-4-10 9 3 3-13-13-3Z" fill="#f26532"/><circle cx="32" cy="26" r="17" fill="#ffefbb"/><path d="M3 20 31 3l30 17Z" fill="#ffcc46"/><path d="M24 27v1m16-1v1m-13 6q5 4 10 0" fill="none"/></g>`)
}
function pond(){
 return svg(90,90,'<g fill="none" stroke="#b8f6ff" stroke-width="4" stroke-linecap="round"><path d="M5 34q7 5 15 0t15 0m9 16q8 5 15 0t15 0M15 73q9 4 16 0t14 0"/></g><path d="M53 30a14 11 0 1 1 6-5l-12-4Z" fill="#5eaf58" stroke="#408c53" stroke-width="2"/>')
}
