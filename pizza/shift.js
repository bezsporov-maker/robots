'use strict';
const D=window.Diner,$=id=>document.getElementById(id);
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const labels=['Легко','Быстрее','На скорость'];
const storeKey='midnight-pizza-puppets-1';
let g=D.game(),sound=true,audio=null,last=0,toast,custom=[],resumeOnClose=false,camButtons=[],draft=[],fileBusy=false;
const actors=$('actors'),dialog=$('dialog');
try{
  sound=localStorage.getItem('slice.audio')!=='0';
  const data=JSON.parse(localStorage.getItem(storeKey)||'[]');
  if(Array.isArray(data))custom=data.slice(0,4).map(v=>typeof v==='string'&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(v)?v:null);
}catch{}
const sprite=i=>custom[i]?'<img class="personal" alt="" src="'+custom[i]+'">':window.puppet(i);
function initMusic(){
  try{if(sound){audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}}catch{}
}
document.addEventListener('pointerdown',initMusic,{passive:true});document.addEventListener('keydown',initMusic);
function chime(notes,length=.27){
 if(!audio||!sound||document.hidden)return;
 notes.forEach((f,i)=>{
   const at=audio.currentTime+i*.12,node=audio.createOscillator(),gain=audio.createGain();
   node.frequency.value=f;node.type='sine';gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.058,at+.013);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
   node.connect(gain);gain.connect(audio.destination);node.start(at);node.stop(at+length+.02);
 });
}
function voice(){
  const b=$('soundBtn');b.innerHTML=icon(sound?'sound':'silent');b.title=sound?'Выключить звук':'Включить звук';b.setAttribute('aria-label',b.title);
}
$('soundBtn').onclick=()=>{sound=!sound;voice();try{localStorage.setItem('slice.audio',sound?'1':'0')}catch{}initMusic();chime([587])};
function tell(text,ms=1600){
  clearTimeout(toast);$('response').textContent=text;$('response').hidden=!text;
  if(text)toast=setTimeout(()=>$('response').hidden=true,ms);
}
function beams(x,y){
  const beam=$('beam');beam.style.setProperty('--pos',x+'% '+y+'%');beam.classList.remove('lit');void beam.offsetWidth;beam.classList.add('lit');
}
function pick(i,b){
  if(g.phase==='won'||g.phase==='lost')return;
  if(g.phase==='ready'||!g.bots[i].room){
    tell(D.names[i]+(g.phase==='ready'?' · На сцене':' в зале. Всё спокойно.'));
    chime([[349,440,523,659][i]]);return;
  }
  if(D.recall(g,i)){
    beams(parseFloat(b.style.left),56);chime([659,880]);tell(D.names[i]+' снова в зале!',1050);draw();
  }
}
function cast(){
  const ids=g.bots.flatMap((b,i)=>b.room===g.cam?[i]:[]);
  if(g.phase==='won'){ids.splice(0,ids.length,0,1,2,3)}
  const spots=[[50],[50],[33,67],[22,50,78],[17,39,61,83]][ids.length];
  const sizes=[0,68,64,58,56];
  actors.replaceChildren();
  ids.forEach((i,j)=>{
    const b=document.createElement('button');
    b.className='actor';b.style.setProperty('--lag',-i*1.35+'s');
    b.setAttribute('aria-label',D.names[i]);b.title=D.names[i];
    b.style.left=spots[j]+'%';
    let scale=sizes[ids.length]+(i===0?5:0);
    if(!g.cam)scale=Math.min(59,scale);
    b.style.height=scale+'%';b.style.width=ids.length===4?'23%':ids.length===3?'27%':'32%';
    b.style.bottom=(ids.length===4&&[0,3].includes(j)?10:7)+'%';
    b.innerHTML=sprite(i);
    if(g.cam&&g.phase==='live')b.innerHTML+='<span class="tag">'+D.names[i]+'</span>';
    b.onclick=()=>pick(i,b);actors.append(b);
  });
}
function camera(i){
  if(g.cam===i||dialog.open||!['ready','live'].includes(g.phase))return;
  g.cam=i;tell('');chime([250],.13);
  const scene=$('scene');scene.classList.remove('switch');void scene.offsetWidth;scene.classList.add('switch');
  draw();
}
D.rooms.forEach((label,i)=>{
  const b=document.createElement('button');
  b.innerHTML=`<span class="preview"><img alt="" src="pizza/view${i}.webp"><b hidden></b></span><span class="camText">${icon('film')}${label}</span>`;
  b.className='cam';b.onclick=()=>camera(i);$('cameras').append(b);camButtons.push(b);
});
function draw(){
 const ready=g.phase==='ready',live=g.phase==='live',won=g.phase==='won',lost=g.phase==='lost';
 const visibleBots=g.bots.map((b,i)=>({...b,i})).filter(b=>b.room).sort((a,b)=>a.due+(3-a.room)*4000-b.due-(3-b.room)*4000);
 const priority=visibleBots.find(b=>b.room===3)||visibleBots[0];
 $('console').dataset.phase=g.phase;
 $('night').textContent='Ночь '+(g.level+1);
 $('counter').textContent=ready?'1 минута':'Счёт '+g.score;
 $('food').innerHTML=[0,1,2].map(n=>'<img alt="" class="'+(n>=g.slices?'eaten':'')+'" src="pizza/slice.svg">').join('');
 $('food').setAttribute('aria-label','Осталось кусочков пиццы '+g.slices);
 $('levels').hidden=$('difficulty').hidden=!ready;
 $('difficulty').textContent=labels[g.level];
 document.querySelectorAll('#levels button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===g.level)));
 $('pauseBtn').disabled=!(live||g.phase==='paused');
 $('action').disabled=false;
 const visible=g.bots.some(b=>b.room===g.cam&&b.room!==0);
 let heading,guide,action;
 if(ready){heading='Спаси пиццу!';guide='Не дай роботам съесть все три кусочка до шести утра.';action='Начать смену'}
 else if(won){heading='Уже утро!';guide='Пицца спасена! Осталось '+g.slices+' из 3. '+(g.level===2?'Самая быстрая ночь позади.':'Дальше роботы будут быстрее.');action=g.level===2?'Сыграть заново':'Ночь '+(g.level+2)}
 else if(lost){heading='Пиццу съели!';guide='Роботы сыты. Попробуем ещё раз? Если их много, включи музыку.';action='Ещё раз'}
 else{
   if(!priority){heading='Всё спокойно';guide='Жди сигнала. Нажми на камеру, когда она загорится.'}
   else if(priority.room===3&&g.cam!==3){heading='Скорее на кухню!';guide=D.names[priority.i]+' у пиццы! Жми на красную камеру.'}
   else if(visible){heading='Нажми на робота!';guide='Свет фонарика вернёт его в зал.'}
   else{heading=D.names[priority.i]+' в пути!';guide='Нажми на камеру «'+D.rooms[priority.room]+'», а потом на робота.'}
   action=icon('music')+'Позвать всех';
 }
 $('mission').textContent=heading;$('guide').textContent=guide;
 $('action').innerHTML=action;
 $('brief').classList.toggle('urgent',!!priority&&priority.room===3&&live);
 $('camCode').textContent='КАМ 0'+(g.cam+1);
 $('picture').src='pizza/view'+g.cam+'.webp';
 $('monitor').setAttribute('aria-label','Камера '+(g.cam+1)+' · '+D.rooms[g.cam]);
 camButtons.forEach((b,i)=>{
   const count=i&&live?g.bots.filter(bot=>bot.room===i).length:0;
   b.setAttribute('aria-pressed',String(i===g.cam));b.disabled=won||lost;
   b.classList.toggle('moving',!!count);b.classList.toggle('danger',!!count&&i===3);
   b.setAttribute('aria-label',D.rooms[i]+(count?', роботов '+count:''));
   const mark=b.querySelector('b');mark.hidden=!count;mark.textContent='! '+count;
 });
 cast();updateClock();
}
function updateClock(){
 const minutes=Math.floor(g.at*360/D.duration);
 $('clock').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 $('sunrise').style.width=g.at/D.duration*100+'%';
 if(g.phase==='live'){
  const secs=Math.max(0,Math.ceil((g.song-g.at)/1000));
  const b=$('action'),wait=!g.bots.some(a=>a.room);
  const label=secs?'Музыка · '+secs+' с':'Позвать всех';
  if(b.textContent!==label)b.innerHTML=icon('music')+label;
  b.disabled=secs>0||wait;
  b.title=secs?'Музыка скоро будет готова':'Вернуть всех роботов в зал музыкой';
 }
}
function interval(){
 const now=performance.now(),dt=Math.min(400,now-last);last=now;
 if(g.phase!=='live')return;
 const changes=D.step(g,dt);
 if(changes.length){
   changes.forEach(e=>{
     if(e.type==='wake')chime([330,392]);
     if(e.type==='move'&&e.to===3)chime([392,330,392]);
     if(e.type==='bite'){chime([294,247]);tell('Минус кусочек!',1250)}
     if(e.type==='won'||e.type==='lost'){
       tell('');g.cam=e.type==='won'?0:3;
       chime(e.type==='won'?[523,659,784,1047]:[349,330,294]);
     }
   });
   draw();
 }else updateClock();
}
function start(level){
 g=D.game(level);D.start(g);last=performance.now();tell('');draw();chime([392,494,587]);
}
$('action').onclick=()=>{
 if(g.phase==='ready'||g.phase==='lost')return start(g.level);
 if(g.phase==='won')return start((g.level+1)%3);
 if(D.music(g)){
    tell('Все вернулись в зал!');chime([523,659,784,880,784,659,523]);g.cam=0;draw();
 }
};
document.querySelectorAll('#levels button').forEach((b,i)=>b.onclick=()=>{g.level=i;chime([392+i*80]);draw()});
function beginDialog(){
 if(g.phase==='live'){g.phase='paused';resumeOnClose=true}
 fileBusy=false;
 if(!dialog.open)dialog.showModal();
}
function modal(mode){
 beginDialog();
 const help=mode==='help', castMode=mode==='cast';
 $('modalName').textContent=help?'Как играть':castMode?'Свои герои':'Пауза';
 if(castMode){drawOptions();return}
 const btn=(id,label,c='knob')=>`<button id="${id}" class="${c}">${label}</button>`;
 $('modalText').innerHTML=help?
 '<p>Тебе нужно продержаться минуту до открытия пиццерии. Сохрани хотя бы один кусочек!</p>'+
 [['film','Роботы уходят из зала. Нажми на жёлтую камеру, потом на робота. Фонарик отправит его обратно.'],
 ['bolt','Если загорелась красная камера, скорее на кухню! Через несколько секунд робот заберёт кусочек.'],
 ['music','Кнопка «Позвать всех» возвращает всех сразу. Музыку можно включать раз в 18 секунд.'],
 ['star','Три ночи отличаются скоростью роботов. Кнопки 1, 2, 3 и 4 переключают камеры. Пробел зовёт всех.']].map(([key,text])=>'<div class="how">'+icon(key)+'<span>'+text+'</span></div>').join('')+btn('resume','Понятно','gold'):
 '<p>Смена на паузе. Пицца под присмотром.</p>'+btn('resume','Продолжить','gold')+btn('replay','Начать эту ночь заново')+btn('choose','Выбрать ночь');
 $('resume').onclick=()=>dialog.close();
 if(!help){
  $('replay').onclick=()=>{resumeOnClose=false;dialog.close();start(g.level)};
  $('choose').onclick=()=>{resumeOnClose=false;dialog.close();g=D.game(g.level);tell('');draw()};
 }
}
function drawOptions(){
 draft=custom.slice();
 $('modalText').innerHTML='<p>Можно заменить фигурки своими картинками. Они сохраняются только в этом браузере.</p><div id="options"></div><p id="fileStatus" role="status"></p><button id="apply" class="gold">Сохранить</button><button id="defaultCast" class="knob">Вернуть исходных героев</button>';
 D.names.forEach((name,i)=>{
  const label=document.createElement('label');
  label.className='upload';
  label.innerHTML='<span class="tiny">'+sprite(i)+'</span><span>'+name+'</span><span class="chooseFile">Выбрать</span><input type="file" accept="image/png,image/webp,image/jpeg">';
  const file=label.querySelector('input');
  file.onchange=async()=>{
    const f=file.files[0];if(!f||fileBusy)return;
    const field=$('fileStatus'),apply=$('apply');fileBusy=true;apply.disabled=true;
    try{
     if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>12*1024*1024)throw Error();
     const pic=await createImageBitmap(f);
     if(!field.isConnected||!dialog.open){pic.close();return}
     const canvas=document.createElement('canvas'),k=Math.min(1,420/Math.max(pic.width,pic.height));
     canvas.width=Math.max(1,Math.round(pic.width*k));canvas.height=Math.max(1,Math.round(pic.height*k));
     canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height);pic.close();
     draft[i]=canvas.toDataURL('image/webp',.88);
     label.querySelector('.tiny').replaceChildren(Object.assign(new Image(),{src:draft[i],alt:''}));
     field.textContent='Готово. Нажми «Сохранить».';
    }catch{field.textContent='Выбери фото JPG, PNG или WebP до 12 МБ.'}
    finally{fileBusy=false;apply.disabled=false}
  };
  $('options').append(label);
 });
 $('apply').onclick=()=>{
   try{localStorage.setItem(storeKey,JSON.stringify(draft));custom=draft.slice();cast();dialog.close()}
   catch{$('fileStatus').textContent='Нет места для картинок. Выбери фото поменьше.'}
 };
 $('defaultCast').onclick=()=>{try{localStorage.removeItem(storeKey)}catch{}custom=[];cast();dialog.close()};
}
dialog.onclose=()=>{if(resumeOnClose&&g.phase==='paused'){g.phase='live';last=performance.now();draw()}resumeOnClose=false};
$('exit').onclick=()=>dialog.close();
$('help').onclick=()=>modal('help');$('castBtn').onclick=()=>modal('cast');
$('pauseBtn').onclick=()=>modal('pause');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.phase==='live')modal('pause')});
document.addEventListener('keydown',e=>{
 if(e.repeat||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(/^[1-4]$/.test(e.key))camera(+e.key-1);
 if(e.key==='Escape'&&g.phase==='live')modal('pause');
 if(e.code==='Space'&&g.phase==='live'&&!document.activeElement?.closest('header')){e.preventDefault();$('action').click()}
});
voice();draw();setInterval(interval,80);
