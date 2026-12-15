'use strict';
const $=id=>document.getElementById(id);
const G=window.Theater, {names,rooms}=G;
const symbol=(id,cls='')=>`<svg aria-hidden="true" class="${cls}"><use href="#${id}"/></svg>`;
const bot=i=>`<img class="b${i}" alt="" src="art/bot${i}.webp" draggable="false">`;
const hue=['#4ce6db','#ffbc47','#b499ff','#ff8baa'],dark=['#117986','#ac5c17','#5940a3','#aa2e61'];
const marks=['moon','star','bolt','heart'],phrases=['Месяц','Звезда','Молния','Сердце'];
const tones=[392,494,587,784];
const saveName='moon-theater-v2';
let s=null,audio=null,sound=true,picks=0,locked=false,playing=false,highlight=false,token=0,toastTimer,alarm,flashTimer;
try{
  const loaded=JSON.parse(localStorage.getItem(saveName));
  if(G.valid(loaded))s=loaded;
  sound=localStorage.getItem('moon-theater-volume')!=='off';
}catch{}
if(!s)s=G.start();
if(s.mode==='music')s.notes=0;
function save(){try{localStorage.setItem(saveName,JSON.stringify(s));localStorage.setItem('moon-theater-volume',sound?'on':'off')}catch{}}
function nameButton(el,name){el.setAttribute('aria-label',name);el.title=name}
function volumeBtn(){
  $('volume').innerHTML=symbol(sound?'sound':'silent');
  nameButton($('volume'),sound?'Выключить звук':'Включить звук');
}
function readyAudio(){
  if(!sound)return;
  try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
document.addEventListener('pointerdown',readyAudio,{passive:true});
document.addEventListener('keydown',readyAudio);
function tone(f,d=.24,volume=.075){
  if(!audio||!sound||document.hidden||$('dialog').open)return;
  const now=audio.currentTime;
  const gain=audio.createGain(),o=audio.createOscillator(),ch=audio.createOscillator();
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.017);
  gain.gain.exponentialRampToValueAtTime(.0001,now+d);
  o.frequency.value=f;ch.frequency.value=f*2;
  const shimmer=audio.createGain();shimmer.gain.value=.18;ch.connect(shimmer);shimmer.connect(gain);o.connect(gain);
  gain.connect(audio.destination);o.start();ch.start();o.stop(now+d+.02);ch.stop(now+d+.02);
}
function tune(arr,speed=120){
  const key=token;
  arr.forEach((v,j)=>setTimeout(()=>{if(key===token)tone(v,.45)},speed*j));
}
$('volume').onclick=()=>{sound=!sound;readyAudio();volumeBtn();save();if(sound)tone(587)};
for(let i=0;i<122;i++){
 const dot=document.createElement('i'),big=i%11===0;
 dot.className=big?'spark':'skyDot';
 dot.style.cssText=`top:${Math.random()*100}%;left:${Math.random()*100}%;--hue:${['#e3dbff','#c6bdff','#83a9ff'][i%3]};--size:${1+Math.random()*2}px;--o:${.2+Math.random()*.55};`;
 if(big){dot.style.width=6+Math.random()*11+'px';dot.style.background='#ada4ff';dot.style.opacity=.2+Math.random()*.42}
 $('sky').append(dot);
}
const current=()=>s.order[s.step],roomOf=()=>s.where[current()];
const area=$('actors'),scene=$('scene'),panel=$('panel');
const buttons=rooms.map((room,i)=>{
 const b=document.createElement('button');b.className='cam';
 b.innerHTML=`<span class="preview"><img alt="" src="art/room${i}.webp"></span><span class="camText">${symbol('film')}${room}</span>`;
 nameButton(b,room+' · Камера '+(i+1));b.onclick=()=>switchView(i);$('cameras').append(b);return b;
});
function flash(x=50,y=55){
  $('torch').style.setProperty('--x',x+'%');
  $('torch').style.setProperty('--y',y+'%');
}
function aim(e){
  if(s.night!==2||s.mode!=='search'||locked)return;
  const b=scene.getBoundingClientRect();
  flash((e.clientX-b.left)/b.width*100,(e.clientY-b.top)/b.height*100);
}
scene.addEventListener('pointerdown',aim);
scene.addEventListener('pointermove',aim);
function notify(message='',ms=1800){
  clearTimeout(toastTimer);
  $('response').hidden=!message;
  $('response').textContent=message;
  if(message)toastTimer=setTimeout(()=>{$('response').hidden=true},ms);
}
function cheer(i){
  const el=$('bot-'+i);
  if(!el)return;
  el.classList.remove('cheer');void el.offsetWidth;el.classList.add('cheer');
}
function burst(x=50,y=58){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(let i=0;i<42;i++){
    const bit=document.createElement('b');
    const a=2*Math.PI*i/42,r=12+Math.random()*26;
    bit.style.cssText=`left:${x}%;top:${y}%;--dx:${Math.cos(a)*r}cqw;--dy:${Math.sin(a)*r+9}cqw;background:${hue[i%4]};animation-delay:${Math.random()*.13}s`;
    $('confetti').append(bit);setTimeout(()=>bit.remove(),1800);
  }
}
function drawActors(){
  const done=s.step===4;
  area.replaceChildren();area.classList.toggle('finale',done);
  const indices=done?[0,1,2,3]:[0,1,2,3].filter(i=>s.where[i]===s.cam);
  for(const i of indices){
    const b=document.createElement('button');
    b.className='actor';b.id='bot-'+i;
    b.setAttribute('aria-label',done?'Нота · '+names[i]:names[i]);
    b.style.left=(done?[17,39,61,83][i]:[21,50,79][s.spots[i]])+'%';
    if(!done&&s.spots[i]===1){b.style.width='30%';b.style.height='57%';b.style.bottom='9%'}
    b.style.setProperty('--delay',-i*.35+'s');
    b.innerHTML=bot(i);
    b.disabled=s.mode==='music';b.onclick=()=>select(i);
    b.onfocus=()=>{if(b.matches(':focus-visible'))flash(parseFloat(b.style.left),59)};
    area.append(b);
  }
}
function drawCam(){
  $('live').dataset.night='Ночь '+(s.night+1);
  $('clock').textContent=G.time[s.step];$('camCode').textContent='КАМ 0'+(s.cam+1);
  $('monitor').setAttribute('aria-label','Камера '+(s.cam+1)+' · '+rooms[s.cam]);
  $('picture').src='art/room'+s.cam+'.webp';
  scene.classList.toggle('tracking',s.night===2&&s.mode==='search');
  flash();drawActors();
  buttons.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(s.cam===i));
    b.classList.remove('here');b.disabled=s.mode!=='search'||locked;
  });
}
function setHint(icon,label){
  $('hint').innerHTML=symbol(icon)+'<span>'+label+'</span>';nameButton($('hint'),label);
}
function drawQuest(){
  const done=s.step===4,who=current();
  $('quest').classList.toggle('done',done);
  $('nightName').textContent='Ночь '+(s.night+1);
  $('stars').innerHTML=[0,1,2].map(n=>symbol('star',n<=s.night?'sparkle':'')).join('');
  $('progress').setAttribute('aria-label','Найдено '+s.step+' из 4');
  $('score').innerHTML='Найдено <strong>'+s.step+' из 4</strong>';
  $('collection').innerHTML=s.order.map((i,n)=>`<div class="photo ${n<s.step?'ready':n===s.step?'next':''}">${bot(i)}${n<s.step?symbol('tick'):''}</div>`).join('');
  $('portrait').innerHTML=done?symbol('star'):bot(who);
  $('hint').disabled=false;
  if(done){
    $('goal').textContent=s.night===2?'Все в сборе!':'Браво!';
    $('tip').textContent=s.night===2?'Нажимай на артистов и играй свою мелодию.':'Все на сцене. Нажми на артиста, чтобы услышать его ноту.';
    if(s.mode==='concert')setHint('again','Сыграть заново');
    else if(s.night===2)setHint('music','Концерт');
    else setHint('moon','Ночь '+(s.night+2));
  }else if(s.mode==='music'){
    $('goal').textContent='Слушай и смотри';
    $('tip').textContent='Повтори по порядку, какие кнопки загорелись.';
    setHint('bulb','Подсказка');
  }else{
    $('goal').innerHTML='Найди <b>'+names[who]+'</b>';
    $('tip').textContent=s.night===2?'Води фонариком по экрану и ищи робота.':s.step===0&&s.night===0?'Нажми на такого же робота на экране.':'Переключай камеры и нажми на робота.';
    setHint('bulb','Подсказка');
  }
}
function draw(){
  picks=0;highlight=false;notify();drawCam();drawQuest();
  $('screen').classList.toggle('showtime',s.step===4);
  panel.hidden=true;panel.replaceChildren();panel.className='';
  if(s.mode==='music')drawSong();
  if(s.step===4){
    panel.hidden=false;panel.className='reward';
    panel.innerHTML='<h2>'+(s.night===2?'Звёздный концерт!':'Ночь '+(s.night+1)+' пройдена!')+'</h2>';
  }
}
function switchView(i){
  if(s.mode!=='search'||locked||i===s.cam)return;
  if(!G.camera(s,i))return;
  save();notify();drawCam();tone(292,.11,.045);
  scene.classList.remove('switch');void scene.offsetWidth;scene.classList.add('switch');
  if(highlight){point();return}
  if(s.cam!==roomOf()){
    picks++;
    if(picks>=3){point();return}
    if(!area.children.length)notify('Здесь тихо. Проверь другую камеру.');
  }
}
function point(){
  if(s.mode!=='search'||locked)return;
  highlight=true;
  const dest=roomOf(),b=$('bot-'+current());
  buttons.forEach((c,j)=>c.classList.toggle('here',j===dest&&dest!==s.cam));
  if(b){
    b.classList.add('highlight');flash(parseFloat(b.style.left),59);
    $('tip').textContent='Вот и '+names[current()]+'! Нажми на робота в рамке.';
  }else $('tip').textContent='Открой камеру «'+rooms[dest]+'». На ней звёздочка!';
}
function select(i){
  if(locked||$('dialog').open)return;
  if(s.step===4){
    if(s.mode==='concert'&&playing)return;
    const b=$('bot-'+i);
    b.classList.add('highlight');setTimeout(()=>b.classList.remove('highlight'),350);
    tone(tones[i],.58);burst(parseFloat(b.style.left),55);return;
  }
  const b=$('bot-'+i);
  const outcome=G.tag(s,i);
  if(outcome==='ignore')return;
  if(outcome==='other'){
    notify('Это '+names[i]+'. А где '+names[current()]+'?');
    b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');tone(330,.19,.04);
    if(++picks>=2)point();
    return;
  }
  save();
  if(outcome==='music'){cheer(i);tone(659);draw();return}
  celebrate(i);
}
function celebrate(i){
  locked=true;playing=false;token++;
  save();notify(names[i]+' на сцене!',1150);cheer(i);
  const b=$('bot-'+i);
  burst(b?parseFloat(b.style.left):50,55);
  if(s.mode==='complete')tune([392,494,587,784,988,1175],130);
  else tune([523,659,784]);
  $('hint').disabled=true;buttons.forEach(b=>b.disabled=true);
  if(!panel.hidden){panel.hidden=true;drawActors()}
  $('score').innerHTML='Найдено <strong>'+s.step+' из 4</strong>';
  clearTimeout(alarm);
  alarm=setTimeout(()=>{locked=false;draw();if(s.step===4)burst(50,45)},1050);
}
function glowing(k){
  const b=$('note-'+k);if(!b)return;
  b.classList.add('hit');tone(tones[k],.52);
  clearTimeout(b.off);b.off=setTimeout(()=>b.classList.remove('hit'),405);
}
function beatLabel(word){
  $('songTitle').textContent=word;
  $('songSteps').innerHTML=s.song.map((k,j)=>`<span style="color:${hue[k]}">${j<s.notes?symbol(marks[k]):''}</span>`).join('');
}
function enableMusic(enabled){
  playing=!enabled;
  for(const b of panel.querySelectorAll('button'))b.disabled=!enabled;
  $('hint').disabled=!enabled;
}
function replay(slow=false){
  if(s.mode!=='music'||$('dialog').open||document.hidden)return;
  const index=++token;
  s.notes=0;beatLabel('Запомни мелодию');enableMusic(false);
  $('tip').textContent='Смотри, какие кнопки загораются.';
  let delay=slow?1050:720;
  s.song.forEach((k,i)=>setTimeout(()=>{if(index===token)glowing(k)},560+i*delay));
  setTimeout(()=>{
    if(index!==token)return;
    enableMusic(true);beatLabel('Теперь твоя очередь');
    $('tip').textContent='Нажми на кнопки в том же порядке.';
  },550+s.song.length*delay);
}
function touchNote(k){
  if(playing||locked||s.mode!=='music')return;
  const i=current();glowing(k);
  const result=G.press(s,k);
  if(result==='retry'){
    beatLabel('Попробуем ещё раз');enableMusic(false);
    const index=++token;setTimeout(()=>{if(index===token)replay(true)},900);
  }else if(result==='correct'){beatLabel('Верно! Что дальше?')}
  else celebrate(i);
}
function drawSong(){
  panel.hidden=false;
  panel.innerHTML=`<h2 id="songTitle" role="status">Запомни мелодию</h2><div class="counter" id="songSteps"></div>
  <div class="chords">${marks.map((m,i)=>`<button id="note-${i}" class="chord" style="--c:${hue[i]};--shadow:${dark[i]}" aria-label="${phrases[i]}" disabled>${symbol(m)}</button>`).join('')}</div>
  <button id="repeat" class="knob">${symbol('again')} Ещё раз</button>`;
  marks.forEach((m,k)=>$('note-'+k).onclick=()=>touchNote(k));
  $('repeat').onclick=()=>replay(true);
  replay();
}
function concert(){
  if(locked||playing)return;
  s.mode='concert';playing=true;
  const index=++token,notes=[0,0,2,2,3,3,2,null,1,1,0,1,2,1,0];
  save();draw();
  $('hint').disabled=true;$('tip').textContent='Слушай концерт! Потом сыграй свою мелодию.';
  notes.forEach((i,j)=>setTimeout(()=>{
    if(index!==token||i===null)return;
    const b=$('bot-'+i);tone(tones[i],.56);b.classList.add('highlight');
    if(j%2===0)burst(parseFloat(b.style.left),61);
    setTimeout(()=>b.classList.remove('highlight'),275);
  },j*360));
  setTimeout(()=>{if(index===token){playing=false;drawQuest()}},notes.length*360+300);
}
function newNight(n){
  token++;locked=false;playing=false;clearTimeout(alarm);clearTimeout(flashTimer);
  s=G.start(n);$('confetti').replaceChildren();save();draw();tune([392,523]);
}
$('hint').onclick=()=>{
  if(locked||playing)return;
  if(s.mode==='music'){
    const k=s.song[s.notes];glowing(k);beatLabel('Нажми «'+phrases[k]+'»');
  }else if(s.mode==='concert')openPanel('restart');
  else if(s.step===4){if(s.night===2)concert();else newNight(s.night+1)}
  else{point();tone(784)}
};
function pauseSounds(){
  token++;playing=false;
  if(s.mode==='music')s.notes=0;
}
const dialog=$('dialog');
function openPanel(mode){
  pauseSounds();
  const cast='<div class="modalCast">'+[0,1,2,3].map(bot).join('')+'</div>';
  $('modalName').textContent=({pause:'Пауза',help:'Как играть',restart:'Начать сначала?'})[mode];
  const btn=(id,label,style='knob')=>`<button id="${id}" class="${style}">${label}</button>`;
  if(mode==='help'){
    $('modalText').innerHTML=cast+'<p>Аниматроники играют в прятки. Собери всех четверых к утреннему концерту!</p>'+
      [['film','Ночь 1. Переключай камеры. Найди робота с картинки и нажми на него. Остальные спрячутся снова.'],
       ['music','Ночь 2. Найди робота и повтори его мелодию. Запоминай цвет или значок каждой кнопки.'],
       ['moon','Ночь 3. Води пальцем или мышкой по экрану, чтобы светить фонариком.'],
       ['bulb','Нужна помощь? Нажми на лампочку. Время идёт только за найденных роботов. Спешить не нужно.']].map(([icon,txt])=>'<div class="how">'+symbol(icon)+'<span>'+txt+'</span></div>').join('')+
       btn('resume','Понятно','gold');
  }else if(mode==='restart'){
    $('modalText').innerHTML='<p>Вернуться к первой ночи? Пройденные ночи придётся сыграть заново.</p>'+btn('reset','Да, начать сначала','gold')+btn('resume','Вернуться');
  }else{
    $('modalText').innerHTML=cast+'<p>Ночь '+(s.night+1)+' из 3. Найдено роботов · '+s.step+' из 4.</p>'+btn('resume','Продолжить','gold')+btn('retry','Сыграть эту ночь заново')+btn('first','Начать с первой ночи');
  }
  $('resume').onclick=()=>dialog.close();
  if($('retry'))$('retry').onclick=()=>{newNight(s.night);dialog.close()};
  if($('reset'))$('reset').onclick=()=>{newNight(0);dialog.close()};
  if($('first'))$('first').onclick=()=>openPanel('restart');
  if(!dialog.open)dialog.showModal();
}
$('pauseBtn').onclick=()=>openPanel('pause');
$('helpBtn').onclick=()=>openPanel('help');
$('exit').onclick=()=>dialog.close();
dialog.onclose=()=>{if(s.mode==='music')replay();else if(s.mode==='concert')drawQuest()};
dialog.onclick=e=>{if(e.target===dialog&&e.clientX!==0){
  const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
}};
document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  const i=Number(e.key)-1;
  if(i>=0&&i<4){if(s.mode==='music')touchNote(i);else if(s.step===4)select(i);else switchView(i)}
  if(e.key==='Escape')openPanel('pause');
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pauseSounds();return}
  if(dialog.open)return;
  if(s.mode==='music')replay();else if(s.mode==='concert')drawQuest();
});
volumeBtn();draw();save();
