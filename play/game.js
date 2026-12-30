'use strict';
// Each shift has a different route, set of roaming robots and objective.
// Night zero is deliberately untimed and always starts in the centre aisle.
const routes=[
 [0,1,2], [0,7,6,9],[8,5,10,1],[0,16,2,7,5],
 [15,1,6,10,4],[14,7,3,1,10],[4,6,7,11,5,2],
 [0,2,5,3,1,4],[7,11,1,4,6,10],[0,1,3,7,5,2,8],
 [15,6,7,9,5,10,4],[0,1,6,11,2,4,5,3]
];
const patrol=[[3,1,5,0,4,2],[6,1,5,4,7,2,3],[2,4,7,11,6,5],[1,8,7,3,6,4,5]];
const casts=[[1],[2,1],[3,0],[0,1],[1,2],[3,2],[0,2,1],[3,1,0],[1,3,2],[0,1,2,3],[2,3,0,1],[0,1,2,3]];
const items=['Кассеты','Батареи','Ключи'], types=[0,1,2,0,2,1,0,0,1,2,0,0],exitSpot=[0,11.685];
const dir=[[1,0],[-1,0],[0,1],[0,-1]],held=new Set();
let game,mode='menu',stickX=0,stickY=0,lastD=0;
function blocked(x,z,r=.41,y=0){
 if(abs(x)>edge-r||abs(z)>edge-r)return true;
 for(let b of solids)if(y<b.h&&abs(x-b.x)<b.a+r&&abs(z-b.z)<b.b+r)return true;
 return false
}
function lineFree(x,z,tx,tz,r=.4){
 const dx=tx-x,dz=tz-z;
 let l=ceil(hypot(dx,dz)*4.1);
 for(let i=1;i<l;i++)if(blocked(x+dx*i/l,z+dz*i/l,r))return false;
 return true
}
function moveUnit(o,dx,dz,r=.41){
 if(!blocked(o.x+dx,o.z,r,o.y||0))o.x+=dx;
 if(!blocked(o.x,o.z+dz,r,o.y||0))o.z+=dz
}
function dist(o,[x,z]){return hypot(o.x-x,o.z-z)}
function nearestCell(x,z){
 let k=-1,best=Infinity;
 for(let i=0;i<625;i++)if(zones[i]){
  let d=(i%25-12-x)**2+(floor(i/25)-12-z)**2;
  if(d<best){best=d;k=i}
 }
 return k
}
function steer(o,target){
 if(lineFree(o.x,o.z,...target,.46)&&!blocked(...target,.46))return target;
 let s=nearestCell(o.x,o.z),t=nearestCell(...target);
 const prev=new Int16Array(625).fill(-1),Q=[s];prev[s]=s;
 for(let j=0;j<Q.length&&prev[t]<0;j++){
  const k=Q[j];
  for(let off of [-1,1,-25,25]){
   const next=k+off;
   if(zones[next]&&prev[next]===-1&&abs(next%25-k%25)<2){prev[next]=k;Q.push(next)}
  }
 }
 if(prev[t]===-1)return target;
 while(t!==s){
  let pt=[t%25-12,floor(t/25)-12];
  if(lineFree(o.x,o.z,...pt,.449))return pt;
  t=prev[t]
 }
 return [s%25-12,floor(s/25)-12]
}
function build(n,skin,style){
 prepWorld(n);zones=Array.from({length:625},(_,i)=>!blocked(i%25-12,floor(i/25)-12,.46));
 let player={x:spawn[0],z:spawn[1],y:0,vy:0,angle:PI,phase:0,run:0,air:false};
 let bots=casts[n].map((id,i)=>{
  let [x,z]=[[-1,-8.92],[-8.26,-6.22],[8.276,-8.851],[.917,1.237]][i];
  return {x,z,id,yaw:0,phase:1+i,mark:0,wait:2+.4*i,alert:0,stun:0,plan:0,walk:0}
 });
 game={p:player,n,skin,style,bots,type:types[n],loot:routes[n].map(i=>points[i]),t:0,clock:n<3?0:Math.max(87,138-n*4),hearts:3,cool:0,shield:3,yaw:0,tilt:.455,
  hide:false,spot:null,alert:0,hit:0,burst:0,notice:'',until:0,beep:0,seq:n===3||n===7||n===10,goal:null};
 game.goal=targetNow();held.clear();stickX=stickY=flash=0
}
function targetNow(){
 let g=game;if(!g.loot.length)return exitSpot;
 if(g.seq)return g.loot[0];
 return g.loot.reduce((a,b)=>dist(g.p,a)<dist(g.p,b)?a:b)
}
function noteText(msg,d=2.4){game.notice=msg;game.until=game.t+d}
function jump(){
 if(mode!=='play'||game.hide||game.p.air)return;
 game.p.vy=6.9;game.p.air=true;
 sound('press')
}
function cloak(){
 if(mode!=='play')return;
 let g=game;
 if(g.hide){
  g.hide=false;g.shield=1.89;g.until=0;sound('press')
 }else if(g.spot){
  g.hide=true;g.bots.forEach(b=>{b.alert=0;b.mark++;b.plan=0});sound('swap')
 }else noteText('Подойди к голубому шкафчику')
}
function flare(){
 if(mode!=='play')return;
 let g=game;
 if(g.hide){cloak();return}
 if(g.cool>0)return;
 g.cool=5.15+g.n*.14;g.burst=.46;let count=0;
 for(let b of g.bots)if(dist(b,[g.p.x,g.p.z])<6.4){
  b.stun=3.63-g.n*.077;b.alert=0;b.mark++;b.plan=0;count++
 }
 noteText(count?'Роботы замерли! Беги!':'Вспышка действует в радиусе 6 м',1.72);sound('light')
}
function chase(g,b,dt){
 let n=g.n,p=g.p,d=hypot(b.x-p.x,b.z-p.z),id=b.id;
 b.stun=max(0,b.stun-dt);b.wait=max(0,b.wait-dt);b.alert=max(0,b.alert-dt);
 if(b.stun>0||b.wait>0){b.walk=0;return}
 const range=5.2+n*.23+(id===1?.71:0);
 if(!g.hide&&g.shield<=0&&d<range&&(d<2.1||lineFree(b.x,b.z,p.x,p.z,.12))){
  if(!b.alert)b.plan=0;
  b.alert=2.3+n*.13
 }
 if(g.hide||g.shield>0)b.alert=0;
 let route=patrol[id],dst=b.alert?[p.x,p.z]:points[route[b.mark%route.length]];
 if(!b.alert&&dist(b,dst)<.73){
  b.mark++;b.plan=0;
  dst=points[route[b.mark%route.length]]
 }
 b.plan-=dt;
 if(b.plan<=0||!b.aim||dist(b,b.aim)<.15){
  b.aim=steer(b,dst);b.plan=b.alert?.217:.811
 }
 let dx=b.aim[0]-b.x,dz=b.aim[1]-b.z,m=hypot(dx,dz);
 let speed=b.alert?2.36+n*.137+(id===3?.64:0)+(id===0?.1:0):1.23+n*.083;
 if(m>.01){
  b.yaw=Math.atan2(dx,dz);let k=min(1,speed*dt/m);
  moveUnit(b,dx*k,dz*k,.438);b.phase+=dt*speed*2.35;b.walk=1
 }
 if(g.hide||g.shield>0)return;
 if(d<1.064){
  g.hearts--;g.hit=.65;g.shield=3.44;b.stun=3.121;b.alert=0;b.mark++;b.plan=0;
  sound('error');noteText(names[id]+' рядом! Беги или спрячься');
  if(!g.hearts)endShift(false)
 }else if(b.alert){g.alert=max(g.alert,clamp(1-d/10,.19,.95));if(g.t>g.beep){sound('steps');g.beep=g.t+1.31}}
}
function update(dt){
 let g=game,p=g.p;g.t+=dt;
 if(g.clock&&g.t>=g.clock){endShift(false);return}
 for(let key of ['hit','burst','shield','cool'])g[key]=max(0,g[key]-dt);
 flash=g.burst*2;
 let key=(a,b)=>+(held.has(a)||held.has(b));
 g.yaw+=(key('KeyR','KeyX')-key('KeyQ','KeyZ'))*dt*2.1;
 let x=stickX+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),
 z=stickY+key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
 let v=hypot(x,z),dx=x*cos(g.yaw)-z*sin(g.yaw),dz=x*sin(g.yaw)+z*cos(g.yaw);
 p.run=0;
 if(v>.099&&!g.hide){
  let speed=(held.has('ShiftLeft')||held.has('ShiftRight')||hypot(stickX,stickY)>.965&&typeof stickFinger!=='undefined'&&stickFinger!==null?6.784:5.09),k=dt*speed/max(1,v);
  let a=Math.atan2(dx,dz)-p.angle;p.angle+=Math.atan2(sin(a),cos(a))*min(1,dt*22);
  p.run=min(1,v);p.phase+=dt*speed*2.18;
  moveUnit(p,dx*k,dz*k)
 }
 if(p.air){
  p.vy-=18.32*dt;p.y+=p.vy*dt;
  for(let o of solids)if(o.h<=.86&&p.y<o.h&&abs(o.x-p.x)<o.a+.41&&abs(o.z-p.z)<o.b+.41){p.y=o.h;p.vy=0}
  if(p.y<=0){p.vy=p.y=0;p.air=false}
 }
 g.spot=lockers.find(s=>dist(p,s)<2.57);
 if(!g.hide){
  let k=g.loot.findIndex(pt=>dist(p,pt)<1.164);
  if(k>=0&&(!g.seq||!k)){
   g.loot.splice(k,1);sound('ok');
   let count=routes[g.n].length-g.loot.length;
   if(!g.loot.length){noteText('К зелёной двери! Следуй за стрелкой',3);sound('charge')}
   else noteText(intercepts[g.n][(count-1)%2],3.4)
  }
  g.goal=targetNow();
  if(!g.loot.length&&dist(p,exitSpot)<1.55){endShift(true);return}
 }
 g.alert=0;
 for(let b of g.bots){chase(g,b,dt);if(mode!=='play')return}
}
function frame(ctx,w,h){
 const g=game,p=g.p;
 let back=4.53,dy=g.tilt-.455;
 let x=p.x-back*sin(g.yaw),z=p.z+back*cos(g.yaw),y=4.88+dy*6+p.y*.47;
 camera(w,h,h*(w/h<.82?.69:.792),w*.5,h*(w/h<.84?.45:.485),x,y,z,g.yaw,g.tilt);
 drawRoom();
 draw(mesh(()=>{
  for(let i=0;i<(g.seq?min(1,g.loot.length):g.loot.length);i++){
   const [x,z]=g.loot[i];if(inView(x,1,z,1.63))prize(g.type,x,z,g.t)
  }
  if(!g.loot.length){
   for(let i=0;i<4;i++){let d=11.11-(i+g.t*1.54)%4;
    for(let s of [-1,1])group(s*.21,.018,d,s*.631,0,0,1,()=>neon(0,0,0,.565,.024,.088,0x86ff68))
   }
  }
  for(const b of g.bots)if(inView(b.x,1.9,b.z,2.52)){
   shadow(b.x,b.z,1.059,.599);
   mascot(b.id,b.x,0,b.z,b.yaw,b.phase,b.walk,b.alert?1:0,b.stun>0,.875)
  }
  if(!g.hide)shadow(p.x,p.z,.663,.455)
 }));
 if(!g.hide){
  // Distant props cannot cover the avatar when a wall is behind the camera.
  depth.fill(0);
  draw(mesh(()=>avatar(p.x,p.y,p.z,p.angle,p.phase,p.run,p.air,g.skin,g.burst>0,g.style)))
 }
 finish(ctx)
}
