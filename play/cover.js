'use strict';
const sky=0x44faff,rose=0xff286b,gold=0xffb52c,purple=0xb361ff;
function flags(x,y,z,length){
 const n=ceil(length/.49),d=length/n;
 for(let i=0;i<n;i++){
  const u=x+d*i,top=y-.58*sin(i/n*PI),next=y-.58*sin((i+1)/n*PI);
  const a=transform(M,u,top,z),b=transform(M,u+d*.47,(top+next)*.5-.494,z+.029),c=transform(M,u+d,next,z);
  face([a,b,c],[0xff347d,0x24cedd,0xffb62c,0x8054f5][i%4],.63);
  group(u+d*.5,(top+next)/2,z,0,0,Math.atan2(next-top,d),1,()=>box(0,0,0,d+.014,.021,.022,0xe7d5ff,0,.7))
 }
}
function shadow(x,z,r,d){
 tube(x,.008,z,r,.008,0x161023,12,1,d/r);tube(x,.015,z,r*.72,.006,0x09091a,10,1,d/r)
}
function posterScene(){
 studio=true;
 const set=mesh(()=>{
  ambient=.41;
  box(0,3,-4.76,48,14,.2,0x1e0a40);
  for(let i=-21;i<=21;i++){
   let x=i*.51;
   tube(x,3,-4.48,.407,12,i%2?0x662070:0x941048,7,0,.86)
  }
  for(let i=-2;i<=2;i++){
   let x=i*6;
   for(let j=0;j<2;j++)for(let q=0;q<12;q++)box(x+q*.5,1.05+j*.5,-3.96,.5,.5,.079,(q+j)%2?0x928ab0:0x1e0b35);
   neon(x+2.75,.728,-3.94,6,.067,.05,rose);
   neon(x+2.75,1.872,-3.94,6,.067,.05,purple)
  }
  for(let i=-3;i<=3;i++)flags(i*6,5.91,-2.38,6.01)
  for(let i=-8;i<=8;i++){
   let x=i*1.03,y=4.57+sin(i*4.77)*.51;
   star3(x,y,-3.36,.157+abs(cos(i))*.133,i%2?gold:0xff87a1,i*5.36);light(x,y,-3.34,.66,i%2?gold:rose,.27)
  }
  for(let i=-3;i<=3;i++){
   let x=2.29*i+.928,side=i%2?rose:sky;
   group(x,5.75,-1.47,0,0,.093*i,1,()=>{
    box(0,.35,0,.156,.54,.193,charcoal);
    tube(0,0,0,.363,.481,charcoal,10);
    tube(0,-.238,0,.32,.073,side,10,1);
    light(0,-.255,.16,1.56,side,.72,.7)
   })
  }
  for(let s of [-1,1]){
   let x=s*5.21;
   for(let j=0;j<2;j++){
    box(x,.99+1.86*j,-1,1.27,1.85,1.43,0x241038,.056);
    for(let i=0;i<2;i++){
     let y=.562+i*.821+j*1.853;
     disc(x,y,-.254,.4,.131,charcoal,12);
     disc(x,y,-.18,.337,.061,j%2?sky:rose,12,1);
     disc(x,y,-.127,.287,.064,0x261437,12);
     disc(x,y,-.076,.144,.082,0x4f2c5e,10)
    }
   }
   for(let i=0;i<4;i++){
    let u=s*(6.38+.313*i);
    neon(u,2.77,-1,.064,5.92,.17,i%2?rose:purple);light(u,3.7,-.85,1.003,rose,.36)
   }
  }
  for(let i=-15;i<=15;i++)for(let j=-5;j<10;j++){
   let l=1/(1+abs(j-1)*.52),bright=(i+j)%2===0;
   let a=max(0,1-abs(i-2)*.314),b=max(0,1-abs(i+2)*.314);
   let col=((15+(bright?45:5)+l*a*79)<<16)+((9+(bright?33:2)+l*b*64)<<8)+floor(39+(bright?51:3)+l*(a+b)*58);
   box(i,-.06,j,.985,.118,.985,col,0,1)
  }
  for(let i=-8;i<=8;i++){disc(.66*i,.253,-2.52,.092,.084,gold,10,1);light(.66*i,.253,-2.47,.7,gold,.52)}
  box(1.727,.306,-1.113,2.24,.634,1.832,0x522173,.055);
  neon(1.727,.51,-.186,2.17,.063,.029,rose);
  for(let i=0;i<130;i++){
    let x=sin(i*312.31)*6.72,z=2.5+3*sin(i*35.39);
    group(x,.021,z,i,0,0,1,()=>neon(0,0,0,.049,.004,.112,[0xf33155,0x4fe8ed,0xffb03a,0x783ed1][i%4]))
  }
  ambient=1;
  for(let [i,x,y,z,yaw,scale,tilt] of [[1,-2.42,0,.27,.25,1.03,.12],[2,1.727,.648,-1.03,-.21,1.09,-.137],[3,3.111,0,.442,-.42,1.03,-.15],[0,-.212,0,1.95,-.128,1.1,-.078]]){
   if(!y)shadow(x,z,1.156,.672);mascot(i,x,y,z,yaw,i,.045,0,false,scale,tilt)
  }
 });studio=false;return set
}
function cover(ctx){
 let w=ctx.canvas.width,h=ctx.canvas.height,thin=w/h<.96;
 let cx=thin?w*.483:w*.676,cy=thin?h*.258:h*.497;
 let f=thin?min(w*.931,h*.669):min(w*.56,h*1.112);
 camera(w,h,f,cx,cy,.016,2.021,8.52,0,0,true);
 draw(posterScene());finish(ctx);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=-3;i<=3;i++){
  let [x,y,,k]=projected(2.29*i+.928,5.52,-1.47),sz=k*4.7;
  ctx.save();ctx.translate(x,y);ctx.rotate(.09*i);
  let fill=ctx.createLinearGradient(0,0,0,sz),c=i%2?'245,28,133':'38,144,255';
  fill.addColorStop(0,'rgba('+c+',.32)');fill.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=fill;
  ctx.beginPath();ctx.moveTo(-.25*k,0);ctx.lineTo(.25*k,0);ctx.lineTo(k*1.5,sz);ctx.lineTo(-k*1.5,sz);ctx.fill();ctx.restore()
 }
 for(let i=0;i<118;i++){
  let x=(sin(334*i)+1)*.5*w,y=(sin(15.7*i+27)+1)*.5*h;
  let col=[rose,sky,gold,purple][i%4];
  if(i<19)halo(ctx,x,y,.029*w,col,.08);
  else if(i%3===0){ctx.save();ctx.translate(x,y);ctx.rotate(i);ctx.fillStyle=['#ffcc2e','#32eefe','#ff2277'][i%7%3];ctx.fillRect(-1,-1,.005*f,.012*f);ctx.restore()}
  else halo(ctx,x,y,.004*f,col,.71)
 }
 ctx.restore();
}
