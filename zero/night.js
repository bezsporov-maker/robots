/* Simulation uses seconds of unpaused time. Interception freezes the rest of the shift. */
(function(host){
'use strict';
const names=['Бонни','Фредди','Чика','Фокси'], rooms=['Сцена','Автоматы','Коридор','Кухня'];
const powers=['Вспышка','Приманка','Тишина'], match=[0,1,2,0], costs=[9,12,8];
/* duration, interval, response time, simultaneous, puzzle count, sequence length */
const config=[
 [66,8.2,12,1,0,0],[72,7.7,11,1,0,0],[78,7.1,10.5,1,0,0],
 [80,6.9,10,1,1,3],[84,6.5,10,2,1,3],[88,6.1,9.5,2,1,4],
 [90,5.8,9,2,2,4],[94,5.4,8.6,2,2,4],[97,5,8.25,2,2,4],
 [100,4.8,8,2,2,5],[104,4.4,7.75,2,3,5],[108,4,7.5,3,3,5]
];
const pick=(arr,rng)=>arr[Math.floor(rng()*arr.length)];
function start(level,rng=Math.random){
 const [duration,gap,window,limit,puzzles,length]=config[level-1];
 const firstKind=level===1?0:Math.min(level,3);
 return {level,duration,gap,window,limit,puzzles,length,rng,phase:'play',time:0,feed:0,energy:100,
   lives:level>=10?2:3,hits:0,solved:0,misses:0,count:0,awake:[],deck:level<=3?[firstKind]:[],next:2.6,
   burst:level>=10?duration*.18:Infinity, radio:0,puzzle:null,charge:0,lock:0,quiet:0,
   danger:null,recover:0,memory:false,signalAt:duration/3,flash:0,wave:0,notice:'',until:0,
   events:[]};
}
function tip(g,txt,sec=1.6){g.notice=txt;g.until=g.time+sec}
function log(g,id){g.events.push(id)}
function here(g){return g.awake.find(e=>e.cam===g.feed)}
function spares(g){return [0,1,2,3].filter(i=>!g.awake.some(e=>e.cam===i))}
function wake(g,burst=false){
 if(g.awake.length>=g.limit)return;
 let eligible=[0,1,2,3].slice(0,Math.min(4,g.level+1)).filter(i=>!g.awake.some(e=>e.id===i));
 let pool=g.deck.filter(i=>eligible.includes(i));
 if(!pool.length){g.deck=eligible;pool=eligible}
 const id=pick(pool,g.rng);g.deck=g.deck.filter(i=>i!==id);
 const options=spares(g).filter(i=>i!==g.feed);
 const cam=pick(options.length?options:spares(g),g.rng);
 const span=g.window+1+(id===2?1.5:0)+(id===3?1:0)+(burst?1:0);
 g.count++;
 g.awake.push({id,cam,span,end:g.time+span,leap:id===3?Infinity:0,side:g.rng()<.5?-1:1,serial:g.count,
   masked:g.level>=9&&g.count%3===0,seen:false});
 log(g,'steps');
}
function release(g){
 g.charge=0;g.quiet=0;g.lock=0;g.flash=0;g.wave=0;
}
function fail(g,id,why){
 g.lives--;g.misses++;g.danger={id,why};g.puzzle=null;
 g.recover=1.5;g.phase='scare';release(g);
 g.awake=g.awake.filter(e=>e.id!==id);
 for(const e of g.awake)e.end=Math.max(e.end,g.time+4);
 g.next=Math.max(g.next,g.time+2.6);g.energy=Math.min(100,g.energy+16);g.until=0;
 log(g,'drop');
}
function stop(g,e){
 g.awake=g.awake.filter(t=>t!==e);g.hits++;g.quiet=0;
 tip(g,names[e.id]+' снова на сцене.',1.2);log(g,'clear');
}
function select(g,i){
 if(g.phase!=='play'||i<0||i>3||i===g.feed)return;
 if(g.quiet>0){g.quiet=0;tip(g,'Тишина прервана. Попробуй ещё раз.')}
 else g.until=0;
 g.feed=i;log(g,'swap');
 const e=here(g);
 if(e){
    e.seen=true;e.masked=false;
    if(e.leap===Infinity)e.leap=g.time+.72;
 }
}
function use(g,i){
 if(g.phase!=='play'||g.lock>0||g.quiet>0||g.charge>0)return;
 const e=here(g);
 if(i===3){
   if(g.energy>95){tip(g,'Заряд почти полный.');return}
   g.charge=g.level>=6?3.2:2.6;g.until=0;log(g,'charge');return;
 }
 if(i<0||i>2)return;
 if(!e){tip(g,'Здесь пусто. Проверь другие камеры.');return}
 if(e.leap){tip(g,'Фокси уходит. Следи за камерами.');return}
 if(g.energy<costs[i]){tip(g,'Мало энергии. Включи зарядку!');return}
 g.energy-=costs[i];
 if(match[e.id]!==i){
   e.end-=g.level>5?2.4:1.75;g.lock=.82;
   tip(g,'Не сработало! '+names[e.id]+' всё ещё в кадре.',1.2);log(g,'error');return;
 }
 g.until=0;
 if(i===2){g.quiet=1.65;log(g,'mute');return}
 if(i===0)g.flash=.29;else g.wave=.7;
 log(g,i===0?'light':'bait');stop(g,e);
}
function getTape(g){
 if(g.phase!=='play'||g.memory||g.time<g.signalAt||g.time>=g.signalAt+g.duration/6||g.feed!==g.tapeCam)return;
 g.memory=true;g.energy=Math.min(100,g.energy+35);log(g,'tape');tip(g,'Кассета получена. Заряд пополнен.',1.4);
}
function jam(g){
 const code=Array.from({length:g.length},()=>Math.floor(g.rng()*4)+1);
 const inverse=g.level>=8&&(g.radio%2===0||g.level===12);
 g.radio++;g.phase='jam';
 const showFor=g.level===4?5.3:g.level>=10?3.5:4.05,inputFor=g.level>=10?7.6:9.6;
 g.puzzle={code,inverse,answer:inverse?code.slice().reverse():code,pos:0,showFor,inputFor,look:showFor,left:inputFor};
 log(g,'radio');
}
function key(g,n){
 const p=g.puzzle;if(g.phase!=='jam'||p.look>0||n<1||n>4)return;
 if(n!==p.answer[p.pos]){fail(g,4,'Ошибка в коде. '+(p.inverse?'Нужно было ввести цифры справа налево.':'Повтори цифры в том же порядке.'));return}
 p.pos++;log(g,'key'+n);
 if(p.pos===p.answer.length){g.solved++;g.puzzle=null;g.phase='play';g.energy=Math.min(100,g.energy+12);tip(g,'Канал чист. Питание усилено.');log(g,'clear')}
}
function tick(g,dt){
 if(dt<=0)return;
 if(g.phase==='scare'){
   g.recover-=dt;
   if(g.recover<=0){g.phase=g.lives?'play':'lost';tip(g,g.danger.why,2.4)}
   return;
 }
 if(g.phase==='jam'){
   const p=g.puzzle;
   if(p.look>0){p.look-=dt;if(p.look<=0)log(g,'swap')}
   else if((p.left-=dt)<=0)fail(g,4,'Время вышло. Ноль перехватил линию.');
   return;
 }
 if(g.phase!=='play')return;
 g.time=Math.min(g.duration,g.time+dt);
 g.lock=Math.max(0,g.lock-dt);g.flash=Math.max(0,g.flash-dt);g.wave=Math.max(0,g.wave-dt);
 if(g.time>=g.duration){g.phase='won';log(g,'morning');return}
 if(g.time>=g.signalAt&&g.tapeCam===undefined){g.tapeCam=pick(spares(g),g.rng);log(g,'tape')}
 if(g.charge>0&&(g.charge-=dt)<=0){
    g.charge=0;g.energy=Math.min(100,g.energy+54);tip(g,'Питание восстановлено.',1.1);log(g,'ok')
 }
 if(g.quiet>0&&(g.quiet-=dt)<=0){g.quiet=0;const t=here(g);if(t&&t.id===2)stop(g,t)}
 if(g.radio<g.puzzles&&g.time>=g.duration*(g.radio+1)/(g.puzzles+1)){jam(g);return}
 for(const e of g.awake){
   if(e.end<=g.time){
     fail(g,e.id,['Бонни отступает от вспышки.','Фредди идёт на звук приманки.','Включи тишину и оставайся с Чикой.','После рывка Фокси включи вспышку.'][e.id]);return;
   }
   if(e.leap&&e.leap<=g.time){
      e.cam=pick(spares(g),g.rng);e.leap=0;e.end=Math.max(e.end,g.time+3);
      tip(g,'Фокси сменил камеру!');log(g,'run');
   }
 }
 if(g.burst<=g.time){
    while(g.awake.length<Math.min(g.limit,2))wake(g,true);
    g.burst+=g.duration*.31;g.next=g.time+g.gap;
 }else if(g.next<=g.time){
    if(g.awake.length<g.limit){
      wake(g);g.next=g.time+g.gap*(.88+.24*g.rng());
    }else g.next=g.time+.65;
 }
}
const api={start,tick,select,use,getTape,key,here,names,rooms,powers,match,costs,config};
if(typeof module!=='undefined')module.exports=api;else host.Night=api;
})(globalThis);
