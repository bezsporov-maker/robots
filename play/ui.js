'use strict';
const $=id=>document.getElementById(id),icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const saveKey='pizza-3d-v1',viewCanvas=$('scene'),ctx=viewCanvas.getContext('2d',{alpha:false}),font2=n=>String(n).padStart(2,'0');
let prefs={open:0,sel:0,skin:0,style:0,won:[],audio:true},raf=0,stamp=0,quality=1,changeSize,resizing=false,stickFinger=null,turnFinger=null,dragX,dragY,returnTo=null;
try{Object.assign(prefs,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{}
const store=()=>{try{localStorage.setItem(saveKey,JSON.stringify(prefs))}catch{}};
const sound=k=>{if(prefs.audio)soundtrack.play(k)};
function audioSync(started=true){
 $('volumeBtn').innerHTML=icon(prefs.audio?'volume':'muted');
 $('volumeBtn').setAttribute('aria-label',prefs.audio?'Выключить звук':'Включить звук');
 if(started)soundtrack.set(prefs.audio,mode==='play')
}
function release(){
 held.clear();stickX=stickY=0;stickFinger=turnFinger=null;$('pad').firstElementChild.style.transform=''
}
function size(){
 let h=innerHeight,w=innerWidth,s=min(window.devicePixelRatio||1.1,sqrt(2200000/(w*h)));
 viewCanvas.width=Math.round(w*s);viewCanvas.height=Math.round(h*s);
 if(mode==='menu'){cover(ctx);return}
 if(game){renderGame();drawHud()}
}
function renderGame(){
 const ratio=viewCanvas.width/viewCanvas.height;
 let h=floor(min(800,viewCanvas.height,sqrt(543000/ratio))*quality),w=floor(h*ratio);
 frame(ctx,w,h)
}
function choose(n){
 prefs.sel=n;store();$('chosen').textContent='Ночь '+font2(n+1);$('nightName').textContent=chapters[n][0]
}
function home(){
 cancelAnimationFrame(raf);release();mode='menu';game=null;
 $('overlay').hidden=$('hud').hidden=$('pauseBtn').hidden=true;$('home').hidden=false;
 $('expandBtn').hidden=!document.documentElement.requestFullscreen;
 $('scene').style.filter='';choose(prefs.sel);audioSync(false);soundtrack.set(false,false);size()
}
function boxUI(badge,title,body,actions,onClose){
 release();returnTo=onClose;$('overlay').hidden=false;
 $('panel').innerHTML=(onClose?'<button class="close" aria-label="Закрыть">'+icon('cross')+'</button>':'')+'<small>'+badge+'</small><h2 id="modalHeading">'+title+'</h2>'+body+'<div class="options"></div>';
 if(onClose)$('panel').querySelector('.close').onclick=onClose;
 for(const [label,fn,key] of actions){
  let b=document.createElement('button');b.innerHTML=label;if(key)b.className='go';b.onclick=fn;$('panel').querySelector('.options').append(b)
 }
 $('panel').scrollTop=0
}
function hideUI(){$('overlay').hidden=true;returnTo=null}
function wardrobe(){
 boxUI('Твой герой','Аватар','<canvas id="doll" width="370" height="396"></canvas><div class="swatches"></div>',[['Сменить причёску',()=>{prefs.style=1-prefs.style;repaint()}],['Готово',hideUI,true]],hideUI)
 function repaint(){
  store();camera(370,396,546,185,194,0,1.56,4.049,0,.082,true);
  studio=true;draw(mesh(()=>avatar(0,-.037,0,-.276,.836,.1,false,prefs.skin,false,prefs.style)));studio=false;finish($('doll').getContext('2d'));
  Array.from($('panel').querySelectorAll('.swatches button')).forEach((b,i)=>{b.setAttribute('aria-pressed',i===prefs.skin);b.innerHTML=i===prefs.skin?icon('check'):''})
 }
 skins.forEach(([c],i)=>{
  let b=document.createElement('button');b.style.background='#'+c.toString(16).padStart(6,'0');
  b.setAttribute('aria-label',['Бирюзовый','Розовый','Оранжевый','Фиолетовый'][i]);
  b.onclick=()=>{prefs.skin=i;repaint()};$('panel').querySelector('.swatches').append(b)
 });repaint()
}
function nightList(){
 boxUI('Пройдено '+prefs.won.length+' из 12','Выбери ночь','<div class="nightset"></div><p id="subtitle"></p>',[['Играть',brief,true]],hideUI)
 let list=$('panel').querySelector('.nightset');
 chapters.forEach((v,i)=>{
  let btn=document.createElement('button'),done=prefs.won.includes(i);btn.disabled=i>prefs.open;
  btn.className=(i===prefs.sel?'open ':'')+(done?'done':'');btn.setAttribute('aria-label','Ночь '+(i+1)+(btn.disabled?', закрыта':', '+v[0]));
  btn.innerHTML=font2(i+1)+(done?icon('check'):btn.disabled?icon('lock'):'');
  btn.onclick=()=>{choose(i);nightList()};list.append(btn)
 });$('subtitle').textContent=chapters[prefs.sel][0]
}
function help(fromPause=false){
 const back=fromPause?pauseMenu:hideUI;
 boxUI('Управление','Как играть','<p>Ищи светящиеся предметы. Подойди поближе, чтобы их забрать. Когда соберёшь всё, беги к зелёной двери.</p><p>На карте ты белая стрелка. Красные точки показывают роботов. Нажми на стрелку с расстоянием, чтобы повернуться к цели.</p><p class="callout">Вспышка замораживает роботов рядом. Чтобы спрятаться, подойди к голубому шкафчику и нажми «Спрятаться».</p><p>На телефоне отклони джойстик до упора, чтобы бежать. Поворачивай камеру пальцем справа.</p><p>На компьютере ходи стрелками или WASD. Зажми мышку для обзора. Shift для бега, пробел для прыжка, F для вспышки, E для укрытия.</p>',[['Понятно',back,true]],back)
}
function brief(){
 let n=prefs.sel,type=types[n],seq=[3,7,10].includes(n);
 let tip=['Собери кассеты','Забери батареи','Найди ключи'][type]+(seq?' по очереди':'')+' и вернись к зелёной двери.';
 let hint=n===0?'Бонни рядом? Нажми на молнию. На компьютере ходи стрелками или WASD, на телефоне двигай джойстик слева.':n===1?'Голубые шкафчики помогут сбить погоню.':n===2?'Полосатые барьеры можно перепрыгнуть.':n>=9?'Все четверо вышли на охоту. Прячься в голубых шкафчиках.':'Следи за временем и метками на карте.';
 boxUI('Ночь '+font2(n+1)+' / 12',chapters[n][0],'<p>'+chapters[n][1]+'</p><p class="callout">'+tip+'<br>'+hint+'</p>',[[icon('play')+'Начать ночь',begin,true]],hideUI)
}
function begin(){
 choose(prefs.sel);build(prefs.sel,prefs.skin,prefs.style);quality=1;
 $('home').hidden=true;$('pauseBtn').hidden=$('hud').hidden=false;$('expandBtn').hidden=true;
 $('number').textContent='Ночь '+font2(game.n+1);$('timer').hidden=!game.clock;$('alarm').style.boxShadow='';
 $('scene').style.filter='';resume();sound('phone')
}
function resume(){
 hideUI();mode='play';release();audioSync();stamp=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)
}
function pauseMenu(){
 if(!game)return;mode='pause';cancelAnimationFrame(raf);soundtrack.set(false,false);
 boxUI('Ночь '+font2(game.n+1),'Пауза','<p>'+chapters[game.n][0]+'</p>',[['Продолжить',resume,true],['Как играть',()=>help(true)],['Заново',begin],['В меню',home]],resume)
}
function endShift(win){
 mode='result';release();soundtrack.set(prefs.audio,false);let n=game.n;
 if(!win){
  boxUI('Ночь '+font2(n+1),game.hearts?'Время вышло':'Тебя заметили','<p>Вспышка действует сразу на всех роботов вблизи. После неё есть несколько секунд, чтобы убежать.</p>',[['Ещё раз',begin,true],['В меню',home]]);return
 }
 sound('tape');if(!prefs.won.includes(n))prefs.won.push(n);prefs.open=max(prefs.open,min(11,n+1));choose(min(n+1,11));
 if(n===11){
  boxUI('Ночь 12 пройдена','Последняя кассета','<p>'+chapters[n][2]+'</p>',[['Стереть плёнку',()=>ending(0)],['Отправить запись',()=>ending(1)]]);return
 }
 boxUI('Ночь '+font2(n+1)+' пройдена','Сигнал пойман!','<p>'+chapters[n][2]+'</p>',[['Ночь '+font2(n+2),briefNext,true],['В меню',home]])
}
function briefNext(){home();brief()}
function ending(i){boxUI('Финал '+(i+1)+' из 2',endings[i][0],'<p>'+endings[i][1]+'</p>',[['В меню',home,true],['Сыграть заново',()=>{choose(0);briefNext()}]])}
function mini(){
 let g=game,p=g.p,map=$('map').getContext('2d');map.setTransform(11.13,0,0,11.13,150,150);map.clearRect(-14,-14,28,28);
 map.strokeStyle='#837091';map.lineWidth=.16;map.strokeRect(-12.5,-12.5,25,25);
 map.fillStyle='#62527b';for(let b of solids)map.fillRect(b.x-b.a,b.z-b.b,b.a*2,b.b*2)
 map.fillStyle='#78ff73';map.fillRect(-1.78,11.96,3.56,.86);
 map.fillStyle='#51e4fc';for(let [x,z] of lockers)map.fillRect(x-.721,z-.92,1.443,1.84)
 function spot(x,z,col,r){map.fillStyle=col;map.beginPath();map.arc(x,z,r,0,2*PI);map.fill()}
 for(let pt of g.loot)if(!g.seq||pt===g.goal)spot(...pt,'#ffde20',.69)
 map.strokeStyle='white';map.lineWidth=.14;map.beginPath();map.arc(...g.goal,1.07+.13*cos(g.t*5),0,2*PI);map.stroke();
 for(let b of g.bots)spot(b.x,b.z,b.stun?'#58b1ff':'#ff3455',.85)
 map.save();map.translate(p.x,p.z);map.rotate(g.yaw);
 map.beginPath();map.moveTo(0,-1.69);map.lineTo(1.15,1.19);map.lineTo(0,.71);map.lineTo(-1.15,1.19);map.closePath();map.strokeStyle='#170f28';map.lineWidth=.43;map.stroke();map.fillStyle='white';map.fill();map.restore()
}
const setText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
function drawHud(){
 let g=game,got=routes[g.n].length-g.loot.length;
 if($('lives').childElementCount!==g.hearts)$('lives').innerHTML=icon('heart').repeat(g.hearts);
 setText('objective',g.loot.length?items[g.type]+' '+got+' / '+routes[g.n].length:'К выходу!');
 let left=max(0,ceil(g.clock-g.t));
 if(g.clock)setText('timer',floor(left/60)+':'+font2(left%60));
 let dx=g.goal[0]-g.p.x,dz=g.goal[1]-g.p.z;
 $('target').querySelector('.icon').style.transform='rotate('+(Math.atan2(dx,-dz)-g.yaw)+'rad)';
 $('target').querySelector('b').textContent=ceil(hypot(dx,dz))+' м';$('target').style.color=g.loot.length?'#ffde34':'#92ff7b';
 $('flareBtn').classList.toggle('wait',g.cool>0);$('flareBtn').querySelector('span').textContent=g.cool?ceil(g.cool):'';
 $('shelterBtn').hidden=!g.spot;$('shelterBtn').querySelector('span').textContent=g.hide?'Выйти':'Спрятаться';
 $('alarm').style.boxShadow='inset 0 0 '+(g.hit?'25vmin':'14vmin')+' rgba(255,17,65,'+max(g.alert*.74,g.hit)+')';
 $('scene').style.filter=g.hide?'brightness(.55) saturate(.6)':'';
 setText('message',g.hide?'Ты в укрытии. Нажми «Выйти», когда путь свободен.':g.t<g.until?g.notice:g.alert>.4?'Погоня! '+(g.cool?'Беги к шкафчику':'Дай вспышку!'):'');
 mini()
}
function loop(ms){
 if(mode!=='play')return;
 let dt=clamp((ms-stamp)/1000,0,.13);stamp=ms;
 for(let t=dt;t>0&&mode==='play';t-=.025)update(min(t,.025));
 if(mode!=='play')return;
 let start=performance.now();renderGame();drawHud();
 lastD=lastD*.91+(performance.now()-start)*.09;
 if(lastD>36)quality=max(.56,quality-.027);else if(lastD<19)quality=min(1,quality+.009);
 raf=requestAnimationFrame(loop)
}
function turnToGoal(){
 if(mode==='play')game.yaw=Math.atan2(game.goal[0]-game.p.x,game.p.z-game.goal[1])
}
$('start').onclick=brief;$('nights').onclick=nightList;$('looks').onclick=wardrobe;$('helpBtn').onclick=()=>help();$('pauseBtn').onclick=pauseMenu;
$('volumeBtn').onclick=()=>{prefs.audio=!prefs.audio;store();audioSync();sound('ok')};
$('expandBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('expandBtn').hidden=true}};
$('flareBtn').onclick=flare;$('jumpBtn').onclick=jump;$('shelterBtn').onclick=cloak;$('target').onclick=turnToGoal;
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Escape'&&!e.repeat){
  if(mode==='play')pauseMenu();else if(!$('overlay').hidden&&returnTo)returnTo();
  return
 }
 if(mode!=='play')return;
 e.preventDefault();held.add(e.code);if(e.repeat)return;
 const action={KeyF:flare,KeyE:cloak,Space:jump,KeyC:turnToGoal,KeyP:pauseMenu}[e.code];if(action)action()
});
window.addEventListener('keyup',e=>held.delete(e.code));
function stick(e){
 const b=$('pad').getBoundingClientRect(),r=b.width*.327;
 let dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,m=max(r,hypot(dx,dy));
 stickX=dx/m;stickY=dy/m;$('pad').firstElementChild.style.transform='translate('+stickX*r+'px,'+stickY*r+'px)'
}
$('pad').onpointerdown=e=>{
 if(stickFinger!==null)return;stickFinger=e.pointerId;$('pad').setPointerCapture(e.pointerId);stick(e)
};
$('pad').onpointermove=e=>{if(e.pointerId===stickFinger)stick(e)};
$('pad').onlostpointercapture=e=>{if(e.pointerId===stickFinger){stickFinger=null;stickX=stickY=0;$('pad').firstElementChild.style.transform=''}};
viewCanvas.onpointerdown=e=>{
 if(mode!=='play'||turnFinger!==null)return;turnFinger=e.pointerId;viewCanvas.setPointerCapture(e.pointerId);dragX=e.clientX;dragY=e.clientY
};
viewCanvas.onpointermove=e=>{
 if(mode!=='play'||e.pointerId!==turnFinger)return;
 game.yaw+=(e.clientX-dragX)*.007;game.tilt=clamp(game.tilt+(e.clientY-dragY)*.003,.261,.851);
 dragX=e.clientX;dragY=e.clientY
};
viewCanvas.onlostpointercapture=()=>{turnFinger=null};viewCanvas.oncontextmenu=e=>e.preventDefault();
function away(){release();if(mode==='play')pauseMenu()}
window.addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
window.addEventListener('resize',()=>{clearTimeout(changeSize);changeSize=setTimeout(size,143)});
home()
