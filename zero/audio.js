/* Local Web Audio instruments, no samples or microphone access. */
window.soundtrack=(()=>{
 let ac,master,buzz,filter,wind,enabled=false,active=false;
 function set(on,play){
   enabled=on;active=play;
   try{
    if(enabled&&!ac){
      ac=new (window.AudioContext||window.webkitAudioContext)();
      master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
      buzz=ac.createGain();buzz.gain.value=0;buzz.connect(master);
      [46,46.6,92.4,139.2].forEach((freq,i)=>{
        const hum=ac.createOscillator(),v=ac.createGain();
        hum.frequency.value=freq;v.gain.value=[.075,.054,.014,.006][i];hum.connect(v);v.connect(buzz);hum.start();
      });
      const n=ac.sampleRate*3;
      wind=ac.createBuffer(1,n,ac.sampleRate);const s=wind.getChannelData(0);
      for(let j=0;j<n;j++)s[j]=Math.random()*2-1;
      const sh=ac.createBufferSource(),w=ac.createGain();sh.buffer=wind;sh.loop=true;
      filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=300;
      w.gain.value=.14;sh.connect(filter);filter.connect(w);w.connect(buzz);sh.start();
    }
    if(!ac)return;
    if(enabled&&ac.state==='suspended')ac.resume().catch(()=>{});
    master.gain.setTargetAtTime(enabled?.65:0,ac.currentTime,.025);
    buzz.gain.setTargetAtTime(active?1:0,ac.currentTime,.12);
   }catch{enabled=false}
 }
 function note(start,end,amp,length,delay=0,mode='sine'){
   if(!enabled||!ac||!master)return;
   try{
    let t=ac.currentTime+delay,v=ac.createGain(),node;
    if(mode==='noise'){
     node=ac.createBufferSource();node.buffer=wind;let f=ac.createBiquadFilter();
     f.type='lowpass';f.frequency.setValueAtTime(start,t);f.frequency.exponentialRampToValueAtTime(end,t+length);
     node.connect(f);f.connect(v);
    }else{
     node=ac.createOscillator();node.type=mode;node.frequency.setValueAtTime(start,t);node.frequency.exponentialRampToValueAtTime(end,t+length);node.connect(v)
    }
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+.018);
    v.gain.exponentialRampToValueAtTime(.0001,t+length);v.connect(master);node.start(t);node.stop(t+length+.03);
   }catch{}
 }
 function play(id){
   if(!enabled||document.hidden)return;
   const hit=(t=0)=>{note(96,35,.28,.62,t);note(900,90,.18,.23,t,'noise')};
   if(id==='phone'){note(525,485,.061,.36);note(525,485,.061,.36,.25);note(1350,420,.15,1.7,.45,'noise')}
   if(id==='steps'||id==='run'){hit();hit(id==='run'?.16:.43);note(721,425,.055,.72,.1,'triangle')}
   if(id==='swap'||id==='press')note(3400,400,.23,.17,0,'noise');
   if(id==='radio'||id==='ring'){[0,.13,.26,.75,.88,1.01].forEach(d=>{note(676,671,.056,.21,d);note(885,872,.036,.2,d)})}
   if(id==='attack'){note(525,36,.12,.87,0,'sawtooth');note(2400,190,.43,1.2,0,'noise');hit(.08)}
   if(id==='light'||id==='error'){note(250,55,.16,.3,0,'triangle');note(3500,100,.32,.36,0,'noise')}
   if(id==='bait'||id==='morning')[392,311,466,392].forEach((n,j)=>note(n,n+.5,.078,.75,.2*j));
   if(id==='charge'){note(96,530,.065,2.4,0,'triangle');note(400,2700,.11,1.2,0,'noise')}
   if(id==='ok'||id==='clear'||id==='mute'||id==='tape')note(360,277,.08,.28,.1);
   if(id.startsWith('key')){const f=294*2**((+id.at(-1)-1)/5);note(f,f,.115,.27)}
 }
 return {set,play};
})();
