/* Jointed stage puppets. All parts use a common coordinate space for head and eye movement. */
(function(){
'use strict';
let cursor=0;
window.spectre=function(i){
 const uid='anim'+(++cursor), defs=[];
 const bunny=i===0,bear=i===1,bird=i===2,fox=i===3;
 const path=(d,c,w=2.3,a='')=>`<path d="${d}" fill="${c}" stroke-width="${w}" ${a}/>`;
 const oval=(x,y,w,h,c,t=2.3,a='')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke-width="${t}" ${a}/>`;
 const box=(x,y,w,h,r,c,t=2.3,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke-width="${t}" ${a}/>`;
 const group=(a,html,more='')=>`<g transform="${a}" ${more}>${html}</g>`;
 function grad(name,colors,linear=false){
   const id=uid+name,kind=linear?'linearGradient':'radialGradient';
   defs.push(`<${kind} id="${id}" ${linear?'':'cx="36%" cy="24%" r="83%"'}>${colors.split(' ').map((color,j,a)=>`<stop offset="${j/(a.length-1)}" stop-color="#${color}"/>`).join('')}</${kind}>`);
   return 'url(#'+id+')';
 }
 const body=grad('coat',['9098af 5b5e79 2d2b45 080d1a 4f5363','bf9070 886049 442c21 100b09 43271a','ebe3a1 c99748 916028 17120b 654227','dd8c6b ab4831 6a2f21 180d0b 6a291c'][i]);
 const pale=grad('soft',['a5a9bf 575973 302f46 101324','d6ad85 a27a54 49331d 231008','c38727 b07935 674622 211004','db8256 943f2d 582216 24100a'][i]);
 const dark=grad('ebony','62677b 2d2b37 12101b 070610 383446');
 const steel=grad('chrome','2c2d44 8ba0b0 e6eff3 788599 363549 6e7995',true);
 const sock=grad('joint','858a94 3a3f51 181629 080913'), ink='#04070b';
 const white=grad('eye','ffffff f5f8ff d1d7ec 878da7');
 const red=grad('red','ff8574 f32535 b00822 580916');
 const orange=grad('beak','ffd369 ff942e ee6215 9f2b0d');
 const iris=grad('iris',['ff9478 e94059 8c0c34','99fdff 4ec8fa 1862a1','ffbcff c25de1 7a2c91','fffa9f ffac14 c45500'][i]);
 const trim=bird?orange:body;
 const tooth=(x,y,w=6,h=6)=>box(x,y,w,h,1.8,'#fff6d7',1);
 const pair=fn=>fn(0)+group('translate(180 0) scale(-1 1)',fn(1));
 const seam=(x,y)=>oval(x,y,3.3,3.3,steel,1)+path('M'+(x-1.6)+' '+(y-.7)+'l3 1.4','none',1);
 const feet=pair(()=>group('rotate(4 70 210)',
    box(60,186,15,67,5,steel)+oval(68,218,12,10,sock)+
    (fox?box(56,188,23,24,7,'#6a382d')+box(59,223,18,6,2,sock)+box(59,239,18,6,2,sock)+seam(68,218):
    box(53,180,30,37,11,body)+box(52,222,31,32,9,body)+seam(60,232))+
    oval(65,254,21,11,fox?steel:trim)+[0,1,2].map(n=>oval(48+n*13,259,8.5,8,fox?steel:trim,1.6)).join('')));
 const belly=oval(90,188,36,19,sock)+box(58,175,64,23,10,fox?'#773e2d':body)+
    path('M60 121Q89 112 120 121C136 132 133 167 124 185Q90 199 56 185C47 162 44 131 60 121Z',body)+
    oval(90,159,27,29,pale,1.5)+
    (bird?path('M53 125Q90 144 127 125L121 176Q90 197 59 176Z',white,1.7)+
    [[62,151],[70,144],[119,147],[108,179],[60,160],[116,163],[67,178]].map(([x,y],j)=>box(x,y,2,5,1,['#ea2b44','#319edd','#47b546'][j%3],0,'transform="rotate(32 '+x+' '+y+')"')).join('')+
    '<g fill="#ffdb35" stroke="#7431a3" stroke-width="2.7" paint-order="stroke fill" font-size="15" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" transform="rotate(-5 90 164)"><text x="90" y="158">LET’S</text><text x="90" y="174">EAT!</text></g>':
    fox?path('M67 149L76 151L79 146L87 152L78 155L81 171L75 166L65 173L68 159Z',sock,1.3)+path('M70 154L75 165M76 154L77 161',steel,2,'stroke="#879692"'):
    oval(90,159,4,4,dark)+oval(90,175,4,4,dark));
 const arm=(side)=>{
   const hook=fox&&!side,mic=bear&&side,tray=bird&&side;
   const lower=hook?box(22,169,17,14,4,steel)+path('M26 179C26 196 6 188 13 174Q-3 185 11 197Q34 211 35 179Z',steel):
      box(17,183,27,22,10,body)+[0,1,2].map(n=>box(18+n*8,195,9,14,4.4,body,1.5)).join('')+oval(40,193,6,9,body,1.6);
   const item=mic?box(24,118,11,48,4,dark)+oval(29,110,15,16,sock)+path('M15 110h28M20 101l20 17M20 119l19-17M29 96v28','none',1.8,'stroke="#a4a4b4"')+box(18,143,23,19,7,body)+[0,1,2].map(n=>box(24,144+n*5,17,6,3,body,1)).join(''):
      tray?oval(26,153,13,9,body)+box(2,144,49,6,3,steel)+path('M9 126h34l-4 18H14Z','#99502e')+
      box(24,98,4,16,2,white,1)+path('M26 101q-7-2 0-13q7 10 0 13','#ffbf23',1)+path('M8 129C2 120 13 108 26 109Q47 107 47 127Q42 132 8 129Z','#ff6ba1')+
      [18,34].map(x=>oval(x,123,6,8,white,1.3)+oval(x,124,3,5,'#29132a',1)).join('')+tooth(21,130,5)+tooth(27,130,5):'';
   return oval(47,136,15,15,sock)+path('M44 130Q23 135 22 161L45 168L60 137Z',body)+
   oval(33,167,11,10,sock)+seam(33,167)+(item||group(hook?'rotate(-14 33 166)':'rotate(6 33 166)',box(18,163,28,30,9,body)+lower));
 };
 const bow=(c)=>path('M89 134Q55 114 66 148Q71 152 90 142Q109 152 114 148Q124 114 89 134Z',c,2)+box(83,131,14,14,5,c);
 const ear=pair(()=>bunny?group('rotate(-10 63 58)',box(52,24,17,33,7,sock)+box(48,28,25,29,10,body)+box(49,2,24,25,10,body)+box(54,6,14,17,7,pale,1)+box(54,32,13,18,6,pale,1)):
 fox?path('M43 72Q24 67 22 29Q54 19 70 51Z',body)+path('M44 64Q31 54 30 36Q52 32 63 53Z','#802128',1.8):
 bear?oval(44,55,18,18,body)+oval(44,55,11,11,pale,1.6):'');
 const top=bird?path('M85 52Q64 39 70 26Q84 29 89 38Q84 19 98 18Q105 29 99 40Q110 27 119 35Q115 48 101 54Z',body):
    bear?group('rotate(-6 90 41)',box(69,16,42,30,7,dark)+box(69,34,42,8,2,'#3a343d',1)+oval(90,17,21,5,dark)+oval(90,45,33,6,dark)):
    fox?path('M74 48L68 32L83 38L83 21L99 37L108 29L107 49Z',body):'';
 const headBase=path(fox?'M48 54Q89 32 132 54L139 80L154 81L141 92L151 102L127 109Q91 138 53 109L28 101L40 92L26 82L42 77Z':
    'M38 85C37 47 65 40 90 41C119 40 148 54 142 90Q148 121 90 124Q31 119 38 85Z',body);
 const eyes=pair(side=>{
    if(fox&&!side)return path('M41 54L74 79L131 58','none',5)+path('M48 71Q59 62 85 70Q86 99 66 98Q45 97 48 71Z',dark);
    return oval(68,81,20.5,21.5,sock,1.8)+oval(68,82,16.3,17.4,white,1.2)+
      group('translate(0 0)',oval(70,83,10.4,12,iris,1.5)+oval(70,83,7.25,8.7,'#0e0a1a',.6)+oval(67,78.6,3.6,3.6,'white',0)+oval(73,86,1.4,1.4,'#e0f6ff',0),'class="pupil"')+
      (bunny?'':path('M47 64Q57 49 79 58Q83 65 75 65Q65 60 47 67Z',dark,1));
 });
 const mouth=oval(90,112,38,19,bird?orange:body)+oval(90,109,33,15,ink,1.9)+
    [0,1,2,3,4,5].map(j=>fox?path('M'+(69+7*j)+' 110l3 9 4-9Z',j===3?'#ffa72c':'#fff3d4',.9):tooth(69+7*j,110,7,bunny&&[2,3].includes(j)?9:6)).join('')+
    (bird?path('M54 102Q87 81 126 102C130 110 112 113 90 113Q51 114 54 102Z',orange)+oval(82,99,2,1.4,ink,0)+oval(98,99,2,1.4,ink,0):
    pair(()=>oval(74,103,23,13,pale,1.5)+[0,1,2].map(j=>oval(64+j*5,103+j%2*4,1.4,1.4,'#64372a',0)).join(''))+
    path('M77 96C75 87 105 87 103 96Q90 113 77 96Z',dark,1.6)+oval(86,94,5,1.5,'#fff9ec',0,'opacity=".45"'));
 const head=group('',group('',ear,'class="ears"')+headBase+top+eyes+mouth+seam(44,78)+seam(136,78),'class="puppet-head"');
 const puppet=feet+belly+pair(arm)+head+(bear||bunny?bow(bunny?red:dark):'');
 return `<svg class="spectre" preserveAspectRatio="xMidYMin meet" aria-hidden="true" viewBox="0 0 180 270" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>${puppet}</svg>`;
};
})();
