(function(root){
  'use strict';
  const rooms=['Пиццерия','Игровая','Коридор','Кухня'];
  const names=['Бонни','Фредди','Чика','Фокси'];
  const duration=60000, cooldown=18000;
  const settings=[
    {gap:7800,pace:4900},
    {gap:5800,pace:3860},
    {gap:4250,pace:3220}
  ];
  function game(level=0){
    return {level,phase:'ready',at:0,cam:0,slices:3,score:0,next:1000,seq:[],song:0,
      bots:names.map(()=>({path:[],due:Infinity,room:0}))};
  }
  function start(g){
    if(g.phase==='ready')g.phase='live';
  }
  function recall(g,i){
    if(g.phase!=='live'||!g.bots[i]||!g.bots[i].room||g.bots[i].room!==g.cam)return false;
    g.bots[i]={path:[],room:0,due:Infinity};
    g.score++;return true;
  }
  function music(g){
    if(g.phase!=='live'||g.song>g.at)return 0;
    let n=0;
    g.bots.forEach((b,i)=>{
      if(b.room){g.bots[i]={path:[],room:0,due:Infinity};n++}
    });
    if(n){g.song=g.at+cooldown;g.score+=n}
    return n;
  }
  function step(g,ms,random=Math.random){
    if(g.phase!=='live'||ms<=0)return [];
    const cfg=settings[g.level], stop=Math.min(g.at+ms,duration), events=[];
    while(g.at<stop){
      g.at=Math.min(stop,g.next,...g.bots.map(b=>b.due));
      if(g.at>=duration){
        g.phase='won';events.push({type:'won'});return events;
      }
      for(const [i,b] of g.bots.entries()){
        if(b.due>g.at)continue;
        if(!b.path.length){
          g.bots[i]={path:[],room:0,due:Infinity};
          g.slices--;events.push({type:'bite',i});
          if(!g.slices){g.phase='lost';events.push({type:'lost'});return events}
        }else{
          b.room=b.path.shift();
          b.due=g.at+cfg.pace+(b.room===3?950:0);
          events.push({type:'move',i,to:b.room});
        }
      }
      if(g.next<=g.at){
        if(!g.seq.some(i=>g.bots[i].room===0))g.seq=[0,1,2,3];
        const available=g.seq.filter(i=>!g.bots[i].room);
        if(available.length){
          const i=available[Math.floor(random()*available.length)];
          g.seq=g.seq.filter(n=>n!==i);
          const first=random()<.5?1:2;
          g.bots[i]={room:first,path:[3-first,3],due:g.at+cfg.pace};
          events.push({type:'wake',i,to:first});
        }
        g.next+=cfg.gap;
      }
    }
    return events;
  }
  const api={game,start,step,recall,music,rooms,names,duration,cooldown,settings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Diner=api;
})(globalThis);
