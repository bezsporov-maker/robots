'use strict';
// A small triangle rasterizer. All geometry and light sources live in world space.
// The menu and the playable level use the same camera and solid models.
const PI=Math.PI, {sin,cos,hypot,min,max,abs,sqrt,floor,ceil}=Math, clamp=(x,a,b)=>min(b,max(a,x));
const I=[1,0,0,0,1,0,0,0,1,0,0,0];
function transform(m,x,y,z){return [m[0]*x+m[3]*y+m[6]*z+m[9],m[1]*x+m[4]*y+m[7]*z+m[10],m[2]*x+m[5]*y+m[8]*z+m[11]]}
let M=I, scene,studio=false,ambient=1;
function group(x,y,z,ry,rx,rz,scale,fn){
 const o=M,c=cos(ry),s=sin(ry),u=cos(rx),v=sin(rx),a=cos(rz),b=sin(rz),T=transform(o,x,y,z);
 M=[c*a+s*v*b,u*b,-s*a+c*v*b,-c*b+s*v*a,u*a,s*b+c*v*a,s*u,-v,c*u,...T];
 for(let i=0;i<9;i+=3){
  let A=M[i]*scale,B=M[i+1]*scale,C=M[i+2]*scale;
  for(let j=0;j<3;j++)M[i+j]=o[j]*A+o[j+3]*B+o[j+6]*C;
 }
 fn();M=o
}
function mesh(fn){let before=scene;scene={faces:[],glows:[]};fn();const out=scene;scene=before;return out}
function light(x,y,z,r,col,alpha=.45,reach=.3){scene.glows.push([...transform(M,x,y,z),r,col,alpha,reach])}
function shade(col,nx,ny,nz,x,y,z,emit,ao){
 let r=(col>>16),g=(col>>8)&255,b=col&255;
 if(emit===1)return [r,g,b];
 let day=studio?1:.79;
 let diffuse=day*max(0,.35*nx+.74*ny+.56*nz), edge=max(0,abs(nx)*.95-.52*nz+.32*ny);
 let side=max(0,-nx*.93+.17*ny-.22*nz);
 let k=(.38+.23*ny+diffuse*.66)*ambient*ao;
 let R=r*k,G=g*k,B=b*k;
 if(studio){
  let rim=clamp(.15+y*.23,0,1);
  R+=(edge*(nx>0?136:35)*rim+diffuse*18)*ao;
  G+=(side*111*rim+diffuse*9)*ao;
  B+=(edge*156*rim+side*87*rim+24)*ao;
 }else{
  let u=max(0,1-abs(x+10)*.13)*(.52+.3*ny+.25*nx),p=max(0,1-abs(x-10)*.13)*(.58+.33*ny-.19*nx);
  let t=max(0,1-abs(z+10)*.135)*(.68+.3*ny);
  R+=(p*98+t*59+edge*28)*ao;G+=(u*68+p*16+side*26)*ao;B+=(u*112+p*67+t*52+26+edge*49)*ao;
 }
 return [min(255,R*(1-emit)+r*emit),min(255,G*(1-emit)+g*emit),min(255,B*(1-emit)+b*emit)]
}
function face(v,col,emit=0,ao=1){
 const [a,b,c]=v,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],fx=c[0]-a[0],fy=c[1]-a[1],fz=c[2]-a[2];
 let nx=dy*fz-dz*fy,ny=dz*fx-dx*fz,nz=dx*fy-dy*fx,l=hypot(nx,ny,nz);if(l<1e-8)return;
 nx/=l;ny/=l;nz/=l;
 let x=(a[0]+c[0])/2,y=(a[1]+c[1])/2,z=(a[2]+c[2])/2;
 const rgb=shade(col,nx,ny,nz,x,y,z,emit,ao);
 scene.faces.push({v,nx,ny,nz,x,y,z,r:rgb[0],g:rgb[1],b:rgb[2],emit})
}
// Cuboids may have chamfered edges and corners, with independent face normals.
function box(x,y,z,w,h,d,c,bevel=0,em=0,ao=1){
 let dims=[w/2,h/2,d/2],k=min(bevel,...dims.map(v=>v*.92)),u=[0,0,0];
 function vertex(i,j,l,a,b,e){
  u[i]=a;u[j]=b;u[l]=e;return transform(M,u[0]+x,u[1]+y,u[2]+z)
 }
 for(let i=0;i<3;i++){
  let j=(i+1)%3,l=(i+2)%3,A=dims[i],B=dims[j],C=dims[l];
  for(let s of [-1,1]){
   let t=s*(B-k),v=C-k;
   face([vertex(i,j,l,s*A,-t,-v),vertex(i,j,l,s*A,t,-v),vertex(i,j,l,s*A,t,v),vertex(i,j,l,s*A,-t,v)],c,em,ao)
   if(!k)continue;
   for(let q of [-1,1]){
    let z=s*q*v;
    face([vertex(i,j,l,s*A,q*(B-k),-z),vertex(i,j,l,s*(A-k),q*B,-z),vertex(i,j,l,s*(A-k),q*B,z),vertex(i,j,l,s*A,q*(B-k),z)],c,em,ao)
    if(i===0)for(let f of [-1,1]){
     let a=vertex(i,j,l,s*A,q*(B-k),f*(C-k)),b=vertex(i,j,l,s*(A-k),q*B,f*(C-k)),p=vertex(i,j,l,s*(A-k),q*(B-k),f*C);
     face(s*q*f>0?[a,b,p]:[a,p,b],c,em,ao)
    }
   }
  }
 }
}
function tube(x,y,z,r,h,c,n=10,em=0,rz=1){
 let low=[],high=[];
 for(let i=0;i<n;i++){
  let a=(i+.5)*2*PI/n,X=x+cos(a)*r,Z=z+sin(a)*r*rz;
  low.push(transform(M,X,y-h*.5,Z));high.push(transform(M,X,y+h*.5,Z))
 }
 for(let i=0;i<n;i++){let j=(i+1)%n;face([low[i],high[i],high[j],low[j]],c,em)}
 face(low,c,em);face(high.reverse(),c,em)
}
function disc(x,y,z,r,d,col,n=10,em=0,ratio=1){group(x,y,z,0,PI/2,0,1,()=>tube(0,0,0,r,d,col,n,em,ratio))}
function neon(x,y,z,w,h,d,c,r=0,a=.34){box(x,y,z,w,h,d,c,0,1);if(r)light(x,y,z,r,c,a)}
function star3(x,y,z,r,c,angle=0){
 let pts=[];for(let i=0;i<10;i++){let t=angle+PI/2+i*PI/5,R=i%2?r*.48:r;pts.push(transform(M,x+cos(t)*R,y+sin(t)*R,z))}
 let mid=transform(M,x,y,z);for(let i=0;i<10;i++)face([mid,pts[i],pts[(i+1)%10]],c,1)
}
let W,H,F,CX,CY,view,depth,pix,canvas2d,viewImage,eye,syaw,cyaw,stilt,ctilt,range,menuMode,front,flash=0,glowQueue=[],bufferCanvas;
const near=.115;
function camera(w,h,f,cx,cy,x,y,z,yaw,tilt,menu=false){
 if(w!==W||h!==H){
  W=w;H=h;bufferCanvas=document.createElement('canvas');bufferCanvas.width=w;bufferCanvas.height=h;
  canvas2d=bufferCanvas.getContext('2d',{alpha:false});viewImage=canvas2d.createImageData(w,h);
  pix=new Uint32Array(viewImage.data.buffer);depth=new Float32Array(w*h)
 }
 F=f;CX=cx;CY=cy;eye=[x,y,z];syaw=sin(yaw);cyaw=cos(yaw);stilt=sin(tilt);ctilt=cos(tilt);
 range=menu?80:30;front=menu?0xff261124:0xff2e1120;menuMode=menu;
 pix.fill(front);depth.fill(0);glowQueue=[];
}
function local(x,y,z){
 x-=eye[0];y-=eye[1];z-=eye[2];let a=x*syaw-z*cyaw;
 return [cyaw*x+syaw*z,y*ctilt+a*stilt,a*ctilt-y*stilt]
}
function projected(x,y,z){let a=local(x,y,z),k=F/a[2];return [CX+a[0]*k,CY-a[1]*k,a[2],k]}
function inView(x,y,z,r){let p=local(x,y,z);return p[2]+r>near&&p[2]<range+r&&p[0]*F<=(W-CX)*p[2]+r*(F+W-CX)&&p[0]*F>=-CX*p[2]-r*(F+CX)&&abs(p[1])*F<max(CY,H-CY)*p[2]+r*(F+H)}
// Clip against the near plane, then interpolate inverse depth at pixel centres.
function triangle(a,b,c,color){
 let ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1];
 if((ax<0&&bx<0&&cx<0)||(ax>W&&bx>W&&cx>W)||(ay<0&&by<0&&cy<0)||(ay>H&&by>H&&cy>H))return;
 if(ay>by){let t=a;a=b;b=t}
 if(b[1]>c[1]){let t=b;b=c;c=t}
 if(a[1]>b[1]){let t=a;a=b;b=t}
 ax=a[0];ay=a[1];bx=b[0];by=b[1];cx=c[0];cy=c[1];
 let low=max(0,ceil(ay-.5)),hi=min(H,ceil(cy-.5));if(hi<=low)return;
 let dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-ex*dy;
 if(abs(det)<.000001)return;
 let gx=((b[2]-a[2])*ey-(c[2]-a[2])*dy)/det,gy=((c[2]-a[2])*dx-(b[2]-a[2])*ex)/det;
 let m=ex/ey,p=dy===0?0:dx/dy,q=cy===by?0:(cx-bx)/(cy-by);
 for(let y=low;y<hi;y++){
  let yy=y+.5,d=yy-ay,x1=ax+d*m,x2=yy<by?ax+d*p:bx+(yy-by)*q;
  let left=max(0,ceil(min(x1,x2)-.5)),right=min(W,ceil(max(x1,x2)-.5));
  let z=a[2]+gy*d+gx*(left+.5-ax),i=y*W+left,end=y*W+right;
  for(;i<end;i++,z+=gx)if(z>depth[i]){depth[i]=z;pix[i]=color}
 }
}
function draw(model){
 let X=eye[0],Y=eye[1],Z=eye[2];
 for(const p of model.faces){
  const x=p.x-X,y=p.y-Y,z=p.z-Z;
  if(x*p.nx+y*p.ny+z*p.nz>0)continue;
  let fwd=x*syaw-z*cyaw,dist=fwd*ctilt-y*stilt;
  if(dist<-4||dist>range+4)continue;
  let list=[],neg=0;
  for(let j=0;j<p.v.length;j++){
    const pt=p.v[j],px=pt[0]-X,py=pt[1]-Y,pz=pt[2]-Z,u=px*syaw-pz*cyaw,v=u*ctilt-py*stilt;
    if(v<near)neg++;list.push([px*cyaw+pz*syaw,py*ctilt+u*stilt,v])
  }
  if(neg===list.length)continue;
  if(neg){
    const clipped=[];let a=list[list.length-1];
    for(let b of list){
     if((a[2]<near)!==(b[2]<near)){
      let t=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near])
     }
     if(b[2]>=near)clipped.push(b);a=b
    }
    list=clipped;
  }
  for(const a of list){a[2]=1/a[2];a[0]=CX+a[0]*F*a[2];a[1]=CY-a[1]*F*a[2]}
  let fog=menuMode?max(0,min(.86,(dist-10)*.046)):clamp((dist-4)*.029,0,.92),k=1-fog*(1-p.emit*.73);
  let boost=menuMode?0:flash*max(0,(14-dist)*.09)*(1-p.emit);
  const color=0xff000000|(min(255,p.r*k+29*(1-k)+boost*118)|0)|((min(255,p.g*k+15*(1-k)+boost*120)|0)<<8)|((min(255,p.b*k+50*(1-k)+boost*120)|0)<<16);
  for(let j=2;j<list.length;j++)triangle(list[0],list[j-1],list[j],color)
 }
 for(const g of model.glows)glowQueue.push(g)
}
function halo(ctx,x,y,r,col,a){
 if(r<.6||x+r<0||y+r<0||x-r>W||y-r>H)return;
 const rgb=[(col>>16)&255,(col>>8)&255,col&255].join(','),d=ctx.createRadialGradient(x,y,0,x,y,r);
 d.addColorStop(0,'rgba('+rgb+','+a+')');d.addColorStop(.32,'rgba('+rgb+','+(a*.47)+')');d.addColorStop(1,'rgba('+rgb+',0)');
 ctx.fillStyle=d;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function finish(ctx){
 canvas2d.putImageData(viewImage,0,0);canvas2d.globalCompositeOperation='lighter';
 for(let [x,y,z,r,c,a,t] of glowQueue){
  let [u,v,d,k]=projected(x,y,z);if(d<.25||d>range||u<0||v<0||u>=W||v>=H)continue;
  if(depth[floor(v)*W+floor(u)]>1/max(.01,d-t))continue;
  halo(canvas2d,u,v,min(W*.7,r*k),c,a*min(1,12/d))
 }
 canvas2d.globalCompositeOperation='source-over';ctx.drawImage(bufferCanvas,0,0,ctx.canvas.width,ctx.canvas.height)
}
