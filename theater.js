(function(root){
  'use strict';
  const rooms=['Сцена','Игровая','Мастерская','Кафе'];
  const names=['Луми','Руди','Фили','Биби'];
  const orders=[1,0,2,3],time=['00:00','01:30','03:00','04:30','06:00'];
  function shuffle(arr,rng){
    const copy=arr.slice();
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function hide(s,rng){
    const target=s.order[s.step], rooms=shuffle([0,1,2,3].filter(id=>id!==s.cam),rng);
    s.where=Array(4).fill(-1);
    s.spots=Array(4).fill(1);
    s.where[target]=rooms[0];
    const others=shuffle(s.order.slice(s.step+1),rng);
    for(let i=0;i<others.length;i++)s.where[others[i]]=i===0?s.cam:rooms[i];
    for(const i of s.order.slice(s.step))s.spots[i]=Math.floor(rng()*3);
    if(s.night===0&&s.step===0){
      s.where=[0,0,0,1+Math.floor(rng()*3)];
      s.spots=[0,1,2,1];
    }
    if(s.night===1){
      s.song=Array.from({length:2+Math.floor(s.step/2)},()=>Math.floor(4*rng()));
      if(s.song.every(n=>n===s.song[0]))s.song[1]=(s.song[0]+1)%4;
    }else s.song=[];
  }
  function start(night=0,rng=Math.random){
    const s={v:2,night,cam:0,step:0,order:night===0?[1,...shuffle([0,2,3],rng)]:shuffle(orders,rng),mode:'search',notes:0};
    hide(s,rng);return s;
  }
  function valid(s){
    const ok=i=>Number.isInteger(i)&&i>=0&&i<4;
    if(!s||s.v!==2||![0,1,2].includes(s.night)||!ok(s.cam)||![0,1,2,3,4].includes(s.step)
       ||!['search','music','complete','concert'].includes(s.mode)||!Array.isArray(s.song)||!s.song.every(ok))return false;
    if(![s.where,s.spots,s.order].every(a=>Array.isArray(a)&&a.length===4)||!s.order.every(ok)
       ||new Set(s.order).size!==4||!s.where.every(i=>i===-1||ok(i))||!s.spots.every(i=>ok(i)&&i<3))return false;
    if(s.step===4)return s.mode==='complete'||s.mode==='concert';
    if(s.mode==='music'&&(s.night!==1||!s.song.length||s.song.length>3))return false;
    return ['search','music'].includes(s.mode)&&s.order.slice(s.step).every(i=>ok(s.where[i]));
  }
  function camera(s,i){
    if(s.mode!=='search'||![0,1,2,3].includes(i))return false;
    s.cam=i;return true;
  }
  function found(s,rng){
    s.step++;
    s.notes=0;
    if(s.step===4){s.mode='complete';s.cam=0;return 'complete'}
    s.mode='search';hide(s,rng);return 'found';
  }
  function tag(s,i,rng=Math.random){
    if(s.mode!=='search'||s.where[i]!==s.cam)return 'ignore';
    if(s.order[s.step]!==i)return 'other';
    if(s.night===1){s.mode='music';s.notes=0;return 'music'}
    return found(s,rng);
  }
  function press(s,k,rng=Math.random){
    if(s.mode!=='music')return 'ignore';
    if(k!==s.song[s.notes]){s.notes=0;return 'retry'}
    if(++s.notes===s.song.length)return found(s,rng);
    return 'correct';
  }
  const game={rooms,names,time,valid,start,tag,press,camera};
  if(typeof module!=='undefined'&&module.exports)module.exports=game;
  else root.Theater=game;
})(globalThis);
