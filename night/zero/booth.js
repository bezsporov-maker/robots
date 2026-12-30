(()=>{
'use strict';
const $=id=>document.getElementById(id),N=window.Night,S=window.soundtrack,T=window.chapters;
const fmt=n=>String(n).padStart(2,'0'),ic=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>';
const dlg=$('dialog'),root=$('game'),key='static.nights.dark.v1',tools=[],cams=[],pad=[];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let prefs={done:0,sound:true,scares:false,motion:!reduced,ends:[]},saved=true;
try{
 const raw=JSON.parse(localStorage.getItem(key)||'{}');
 if(Number.isInteger(raw.done))prefs.done=Math.max(0,Math.min(12,raw.done));
 for(const k of ['sound','scares','motion'])if(typeof raw[k]==='boolean')prefs[k]=raw[k];
 if(Array.isArray(raw.ends))prefs.ends=raw.ends.filter(e=>e===0||e===1);
}catch{saved=false}
let intercept=-1;
let selected=Math.min(prefs.done+1,12),g=null,paused=false,modalMode='',last=0,lastPose='',lastStrike='',lastCode='',lastHint='';
function save(){try{localStorage.setItem(key,JSON.stringify(prefs));saved=true}catch{saved=false}}
function text(id,v){if($(id).textContent!==v)$(id).textContent=v}
function gauge(id,f){$(id).querySelector('i').style.transform='scaleX('+Math.min(1,Math.max(0,f))+')'}

function audioIcons(){
 $('sudden').setAttribute('aria-checked',String(prefs.scares));
 text('suddenState',prefs.scares?'вкл.':'выкл.');
 document.body.classList.toggle('still',!prefs.motion);
 for(const b of document.querySelectorAll('.sound')){
   b.innerHTML=ic(prefs.sound?'audio':'silent');
   b.title=prefs.sound?'Выключить звук':'Включить звук';b.setAttribute('aria-label',b.title);
   b.onclick=()=>{prefs.sound=!prefs.sound;save();audioIcons();S.set(prefs.sound,!!g&&!paused);S.play('press')}
 }
}
function drawWave(){
 let p='M0 47H298',seed=374;
 for(let i=1;i<76;i++){
  seed=seed*16807%2147483647;
  const h=(.13+seed/2547483647)*(4+17*Math.exp(-((i-12)**2)/20)+52*Math.exp(-((i-24)**2)/34)+25*Math.exp(-((i-38)**2)/110)+16*Math.exp(-((i-57)**2)/33));
  p+='M'+(4*i)+' '+(47-h)+'v'+2*h;
 }
 $('pulse').innerHTML='<path d="'+p+'"/>';
}
function menu(n=selected){
 dismiss();g=null;paused=false;selected=n;root.hidden=true;$('menu').hidden=false;
 S.set(false,false);
 text('found',prefs.done+'/12');text('nightNo','Ночь '+fmt(n));text('chapterTitle',T[n-1][0]);text('prologue',T[n-1][1]);
 const tl=$('timeline');tl.replaceChildren();
 T.forEach((v,i)=>{
   const b=document.createElement('button'),k=i+1;
   b.disabled=k>prefs.done+1;b.innerHTML=fmt(k)+(b.disabled?ic('lock'):k<=prefs.done?ic('check'):'');
   b.setAttribute('aria-current',String(k===n));
   b.setAttribute('aria-label','Ночь '+fmt(k)+(b.disabled?', закрыта':', '+v[0]));
   b.title=b.disabled?'Сначала пройди ночь '+fmt(k-1):v[0];
   b.onclick=()=>{menu(k);$('timeline').children[k-1].focus({preventScroll:true})};
   tl.append(b);
 });
 window.scrollTo(0,0);
}
function start(n){
 if(n<1||n>Math.min(12,prefs.done+1))return;
 dismiss();selected=n;intercept=-1;g=N.start(n);paused=false;lastPose=lastStrike=lastCode=lastHint='';
 $('menu').hidden=true;root.hidden=false;
 text('nightLabel','Ночь '+fmt(n));text('missionName',T[n-1][0]);
 $('room').src='pizza/view0.webp';$('view').classList.remove('switch');
 $('fuses').innerHTML='<i></i>'.repeat(g.lives);
 $('actor').innerHTML='';
 S.set(prefs.sound,true);S.play('ring');last=performance.now();
 window.scrollTo(0,0);draw();
}
function dismiss(){modalMode='';if(dlg.open)dlg.close()}
function openPanel(mode,cap,title,html,close=true){
 if(g){paused=true;S.set(false,false)}
 modalMode=mode;text('caption',cap);text('modalHeading',title);
 $('closeModal').hidden=!close;$('content').innerHTML=html;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
const button=(id,label,p=false)=>'<button id="'+id+'" class="'+(p?'primary':'secondary')+'">'+label+'</button>';
function resume(){
 if(modalMode==='record')return archive();
 if(modalMode==='options'&&g)return pause();
 if(modalMode==='ending'||modalMode==='win'||modalMode==='lost'||modalMode==='choice')return menu(Math.min(12,prefs.done+1));
 dismiss();
 if(g){last=performance.now();paused=false;S.set(prefs.sound,true)}
}
dlg.oncancel=e=>{e.preventDefault();if(!$('closeModal').hidden)resume()};
$('closeModal').onclick=resume;
function help(){
 const row=(icon,title,desc)=>'<div class="inline">'+ic(icon)+'<span><strong>'+title+'</strong> '+desc+'</span></div>';
 openPanel('help','Пост охраны','Как играть',
 '<p>Продержись до 06:00. Нажми на камеру с красной точкой и выбери действие до конца отсчёта. Каждый пропущенный робот отнимает одну линию связи.</p>'+
 row('sun','Бонни','боится вспышки. Фокси сначала перебежит на другую камеру. Найди его снова и дай вспышку.')+
 row('bait','Фредди','уходит на звук приманки.')+
 row('silent','Чика','отступит, если включить тишину и не менять камеру 1,65 секунды.')+
 row('bolt','Зарядка','вернёт до 54% энергии. Пока она идёт, защита недоступна. С 02:00 до 03:00 ищи кассету на камере. Она даёт ещё 35%.')+
 row('eye','Ноль','перехватывает сигнал с четвёртой ночи. Запомни код. После исчезновения цифр введи его по стрелке. В этот момент роботы стоят.')+
 '<p>На поздних уровнях ищи помехи вместо красной точки. Ошибка в выборе защиты расходует заряд и приближает робота.</p><p>Клавиши 1–4 выбирают камеры и цифры кода. A, S, D включают защиту, R заряжает. Esc ставит игру на паузу.</p>'+button('doneHelp',g?'Продолжить':'Понятно',true));
 $('doneHelp').onclick=resume
}
function options(){
 const toggle=(id,label)=>'<label class="opts">'+label+'<input type="checkbox" id="'+id+'" '+(prefs[id]?'checked':'')+'></label>';
 openPanel('options','12+   /   Параметры','Настройки','<p>Если включить скримеры, при потере связи аниматроник резко появится крупным планом со звуком. Громкость лучше сначала убавить.</p>'+
 toggle('sound','Звук')+toggle('scares','Скримеры')+toggle('motion','Анимация и помехи')+
 '<p>'+(saved?'Прогресс сохраняется в этом браузере.':'Браузер блокирует сохранение. Прогресс доступен только на этой странице.')+'</p>'+button('apply','Готово',true));
 for(const k of ['sound','scares','motion'])$(k).onchange=e=>{prefs[k]=e.target.checked;save();audioIcons()};
 $('apply').onclick=resume
}
function archive(){
 const data=T.slice(0,prefs.done).map((chapter,i)=>'<button data-tape="'+i+'">'+ic('archive')+fmt(i+1)+' · '+chapter[0]+'</button>').join('');
 openPanel('archive','Кассеты   /   '+fmt(prefs.done)+' из 12','Архив',prefs.done?
   '<div id="archiveList">'+data+prefs.ends.map(i=>'<button data-end="'+i+'">'+ic('eye')+'Финал · '+window.endings[i][0]+'</button>').join('')+'</div>':
   '<p>Здесь появятся записи с поста охраны. Доживи до 06:00, чтобы открыть первую кассету.</p>');
 for(const b of $('content').querySelectorAll('[data-tape],[data-end]'))b.onclick=()=>{
   const end=b.dataset.end!==undefined,i=Number(end?b.dataset.end:b.dataset.tape);
   const v=end?window.endings[i]:T[i];openPanel('record',end?'Финальная запись':'Кассета '+fmt(i+1),v[0],'<p>'+v[end?1:2]+'</p>'+button('toFolder','В архив',true));
   $('toFolder').onclick=archive;
 }
}
function pause(){
 if(!g||['lost','won'].includes(g.phase))return;
 openPanel('pause','Ночь '+fmt(g.level)+'   /   '+$('clock').textContent,'Пауза',
   '<p>'+T[g.level-1][3]+'</p>'+button('continue','Продолжить',true)+button('reset','Начать ночь заново')+button('opt','Настройки')+button('exit','В меню'));
 $('continue').onclick=resume;$('reset').onclick=()=>start(selected);$('opt').onclick=options;$('exit').onclick=()=>menu()
}
function finish(){
 const n=g.level,won=g.phase==='won';
 const stat='<p>Отражено атак · '+g.hits+(g.puzzles?' &nbsp; Кодов · '+g.solved+'/'+g.puzzles:'')+'</p>';
 if(!won){
  openPanel('lost','Ночь '+fmt(n)+'   /   '+$('clock').textContent,'Связь потеряна','<p>'+g.danger.why+'</p>'+stat+button('retry','Попробовать снова',true)+button('leave','В меню'),false);
  $('retry').onclick=()=>start(n);$('leave').onclick=()=>menu();return;
 }
 prefs.done=Math.max(prefs.done,n);save();
 const record='<p>'+T[n-1][2]+'</p>'+stat+(!saved?'<p>Прогресс не сохранится при закрытии страницы.</p>':'');
 if(n===12){
    openPanel('choice','Последняя кассета  /  06:00','Что останется?',record+button('wipe','Стереть плёнку',true)+button('send','Передать запись'),false);
    $('wipe').onclick=()=>ending(0);$('send').onclick=()=>ending(1);return;
 }
 openPanel('win','06:00   /   Кассета '+fmt(n),'Ночь пройдена',record+
 '<p><strong>Дальше · '+T[n][0]+'</strong><br>'+T[n][1]+'</p><p>'+T[n][3]+'</p>'+
 button('advance','Начать ночь '+fmt(n+1),true)+button('leave','В меню'),false);
 $('advance').onclick=()=>start(n+1);$('leave').onclick=()=>menu(n+1)
}
function ending(i){
 if(!prefs.ends.includes(i))prefs.ends.push(i);save();
 const e=window.endings[i];
 openPanel('ending','Финал   /   Открыто '+prefs.ends.length+' из 2',e[0],'<p>'+e[1]+'</p>'+button('home','В меню',true)+button('again','Переиграть ночь 12'),false);
 $('home').onclick=()=>menu(12);$('again').onclick=()=>start(12)
}
function bind(){
 N.rooms.forEach((r,i)=>{
  const b=document.createElement('button');b.className='cam';
  b.innerHTML='<img alt="" src="pizza/view'+i+'.webp"><b>'+fmt(i+1)+'</b>'+r+'<em hidden></em>'+ic('archive');
  b.onclick=()=>switchCam(i);$('feeds').append(b);cams.push(b);
  const k=document.createElement('button');k.textContent=i+1;k.onclick=()=>digit(i+1);$('pad').append(k);pad.push(k);
 });
 [...N.powers,'Зарядка'].forEach((a,i)=>{
   const b=document.createElement('button');b.innerHTML=ic(['sun','bait','silent','bolt'][i])+a+'<span>'+(i<3?'−'+N.costs[i]:' +54')+'%</span>';
   b.title=a+' ('+['A','S','D','R'][i]+')';b.setAttribute('aria-label',a);
   b.onclick=()=>use(i);$('tools').append(b);tools.push(b)
 });
 $('library').onclick=archive;$('instructions').onclick=$('guide').onclick=help;
 $('sudden').onclick=()=>{prefs.scares=!prefs.scares;save();audioIcons()};
 $('settings').onclick=options;$('start').onclick=()=>start(selected);$('break').onclick=pause;
 $('collect').onclick=()=>{if(g&&!paused){N.getTape(g);draw()}};
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||dlg.open||!g||paused)return;
   if(e.key==='Escape'){e.preventDefault();pause();return}
   const n=Number(e.key);if(n>=1&&n<=4){g.phase==='jam'?digit(n):switchCam(n-1);return}
   const i=['KeyA','KeyS','KeyD','KeyR'].indexOf(e.code);if(i!==-1)use(i)
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&g&&!paused)pause();
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&g&&!paused)pause()})
}
function switchCam(i){
 if(!g||paused||g.phase!=='play'||g.feed===i)return;
 N.select(g,i);$('room').src='pizza/view'+i+'.webp';
 const el=$('view');el.classList.remove('switch');void el.offsetWidth;el.classList.add('switch');
 draw();
}
function digit(n){if(g&&!paused){N.key(g,n);draw()}}
function use(i){if(g&&!paused){N.use(g,i);draw()}}
function speak(title,tip,alert=false){
 const key=title+tip+alert;if(lastHint===key)return;
 lastHint=key;text('subject',title);text('hint',tip);$('subject').classList.toggle('alert',alert)
}
function explain(e,tape){
 if(g.phase==='scare')return speak('Обрыв сигнала',g.danger.why,true);
 if(g.phase==='jam')return speak('Ноль в эфире',g.puzzle.look>0?'Запомни цифры и направление стрелки. После сигнала введи код.':'Нажми цифры под кодом. Время в зале остановлено.',true);
 if(g.charge>0)return speak('Зарядка · '+g.charge.toFixed(1)+' с','Защита недоступна. Следи за камерами.');
 if(g.quiet>0)return speak('Тишина · '+g.quiet.toFixed(1)+' с','Останься на этой камере.');
 if(g.until>g.time)return speak(g.notice,e?'Следи за отсчётом на камере.':g.awake.length?'Проверь остальные камеры.':'Следи за камерами.');
 if(e){
    const s=e.leap?'Фокси сейчас сменит камеру. Следи за красной точкой.':g.energy<N.costs[N.match[e.id]]?'Не хватает энергии. Срочно включи зарядку!':g.level<5?
      ['Включи вспышку, пока он не подошёл!','Включи звуковую приманку.','Включи тишину и не меняй камеру.','Теперь вспышка!'][e.id]:'Выбери защиту до конца отсчёта.';
    return speak(N.names[e.id]+' рядом',s,true)
 }
 if(g.awake.length){
   const t=g.awake.slice().sort((a,b)=>a.end-b.end)[0];
   if(t.masked)return speak('Датчик не отвечает','Найди камеру с помехами.',true);
   return speak('Движение · '+fmt(t.cam+1),'Открой камеру «'+N.rooms[t.cam]+'».'+(g.awake.length>1?' В здании ещё кто-то есть.':''),true)
 }
 if(tape)return speak('Сигнал кассеты','Забери запись на камере '+fmt(g.tapeCam+1)+' до 03:00. Она восстановит часть заряда.');
 if(g.energy<32)return speak('Мало энергии','Сейчас тихо. Включи зарядку.');
 if(g.time<13)return speak('До рассвета',T[selected-1][3]);
 return speak('Эфир чист',g.time>g.duration*.86?'Почти утро. Держи линию до 06:00.':'Следи за камерами до 06:00. Если загорится красная точка, проверь эту комнату.')
}
function renderJam(){
 let p=g.puzzle;if(!p)return;
 const look=p.look>0;
 const newCode=[g.radio,look,p.pos,p.inverse].join('-');
 if(newCode!==lastCode){
   lastCode=newCode;
   text('cipherTitle',look?'Запомни код':'Введи код');
   text('order',p.inverse?'← Справа налево':'Слева направо →');
   text('digits',look?p.code.join(''):p.answer.slice(0,p.pos).join('')+'·'.repeat(p.code.length-p.pos));
   for(const b of pad)b.disabled=look;
 }
 gauge('jam',look?p.look/(g.level===4?4.8:g.level>=10?2.95:3.55):p.left/(g.level>=10?6.6:8.6))
}
function renderStrike(){
 const id=g.danger.id,key=g.misses+'-'+prefs.scares;
 if(lastStrike===key)return;
 lastStrike=key;
 const s=$('strike');s.className=prefs.scares?'near':'discreet';
 s.style.backgroundImage=prefs.scares&&id===4?'url(zero/owl.webp)':'none';
 s.innerHTML=(prefs.scares&&id!==4?window.spectre(id):'')+'<b>Линия потеряна</b>';
}
function draw(){
 const focus=N.here(g),jam=g.phase==='jam',strike=g.phase==='scare',live=g.phase==='play';
 const tape=!g.memory&&g.tapeCam!==undefined&&g.time<g.duration/2;
 const phone=[g.duration*.204,g.duration*.762].findIndex(x=>g.time>=x&&g.time<x+4.4);
 $('call').hidden=!live||phone<0;
 if(live&&phone>=0&&intercept!==phone){
   intercept=phone;text('words','«'+window.intercepts[g.level-1][phone]+'»');S.play('phone');
 }
 const m=Math.floor(g.time*360/g.duration);
 text('clock',fmt(Math.floor(m/60))+':'+fmt(m%60));
 gauge('timebar',g.time/g.duration);gauge('battery',g.energy/100);
 $('battery').style.setProperty('--tint',g.energy<23?'#ff5443':'#8bd2be');
 text('power',g.energy+'%');
 Array.from($('fuses').children).forEach((el,i)=>el.classList.toggle('spent',i>=g.lives));
 $('fuses').setAttribute('aria-label','Осталось линий '+g.lives);
 $('collect').hidden=!(live&&tape&&g.feed===g.tapeCam);
 $('jam').hidden=!jam;$('strike').hidden=!strike;
 if(jam)renderJam();if(strike)renderStrike();
 text('camName','КАМ '+fmt(g.feed+1)+' / '+N.rooms[g.feed].toUpperCase());
 const pose=focus?String(focus.serial):'-';
 if(pose!==lastPose){
   lastPose=pose;$('actor').innerHTML=focus?window.spectre(focus.id):'';
   $('warning').hidden=!focus;
 }
 if(focus){
   const f=Math.max(0,(focus.end-g.time)/focus.span),progress=1-f;
   const box=$('actor').style;
   box.setProperty('--x',(50+focus.side*(17-13*progress))+'%');
   box.setProperty('--y',(12-progress*35)+'%');
   box.setProperty('--h',(91+progress*144)+'%');
   box.setProperty('--angle',(focus.side*(2+progress*5))+'deg');
   if(!prefs.motion){box.setProperty('--y','5%');box.setProperty('--h','132%');box.setProperty('--x','50%');box.setProperty('--angle','0deg')}
   text('foe',N.names[focus.id]);text('left',Math.max(0,focus.end-g.time).toFixed(1)+' с');gauge('warning',f)
 }
 $('surge').className=g.quiet?'quiet':!prefs.motion?'':g.flash?'light':g.wave?'wave':'';
 cams.forEach((b,i)=>{
   const e=g.awake.find(t=>t.cam===i),signal=e&&!e.masked,hasTape=tape&&g.tapeCam===i;
   b.setAttribute('aria-pressed',String(i===g.feed));
   b.setAttribute('aria-label',N.rooms[i]+(signal?', движение':e?', помехи':'')+(hasTape?', кассета':''));
   b.classList.toggle('alarm',!!signal);b.classList.toggle('hiddenSignal',!!e?.masked);
   b.querySelector('em').hidden=!signal;
   b.querySelector('svg').style.display=hasTape?'block':'none';
   b.disabled=!live;
 });
 tools.forEach((b,i)=>{
   b.disabled=!live||g.charge>0||g.quiet>0||g.lock>0||(i===3&&g.energy>95);
   b.classList.toggle('chosen',!!(live&&focus&&!focus.leap&&g.level<4&&i===N.match[focus.id]))
 });
 explain(focus,tape);
 for(const ev of g.events.splice(0)){
    if(ev==='attack'&&!prefs.scares)S.play('clear');else S.play(ev)
 }
 if(g.phase==='lost'||g.phase==='won')finish();
}
function loop(t){
 if(!g||paused)return;
 let dt=Math.min(1.05,(t-last)/1000);last=t;
 while(dt>0){N.tick(g,Math.min(dt,.05));dt-=.05}
 draw();
}
bind();audioIcons();drawWave();menu();setInterval(()=>loop(performance.now()), 60);
})();
