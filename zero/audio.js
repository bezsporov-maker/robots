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
      [98,146.83,195.99,293.66].forEach((freq,i)=>{
        const hum=ac.createOscillator(),v=ac.createGain();
        hum.frequency.value=freq;v.gain.value=[.024,.016,.009,.004][i];hum.connect(v);v.connect(buzz);hum.start();
      });
      const n=ac.sampleRate*3;
      wind=ac.createBuffer(1,n,ac.sampleRate);const s=wind.getChannelData(0);
      for(let j=0;j<n;j++)s[j]=Math.random()*2-1;
      const sh=ac.createBufferSource(),w=ac.createGain();sh.buffer=wind;sh.loop=true;
      filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=300;
      w.gain.value=.07;sh.connect(filter);filter.connect(w);w.connect(buzz);sh.start();
    }
    if(!ac)return;
    if(enabled&&ac.state==='suspended')ac.resume().catch(()=>{});
    master.gain.setTargetAtTime(enabled?.48:0,ac.currentTime,.025);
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
   const hit=(t=0)=>{note(150,86,.15,.46,t);note(700,130,.08,.23,t,'noise')};
   if(id==='phone'){note(525,485,.061,.36);note(525,485,.061,.36,.25);note(1350,420,.15,1.7,.45,'noise')}
   if(id==='steps'||id==='run'){hit();hit(id==='run'?.16:.43);note(589,440,.027,.41,.1,'triangle')}
   if(id==='swap'||id==='press')note(1700,400,.13,.14,0,'noise');
   if(id==='radio'||id==='ring'){[392,493.88,587.33].forEach((n,j)=>note(n,n,.09,.75,.18*j))}
   if(id==='drop'){note(392,392,.104,.52);note(293.66,293.66,.08,.67,.2)}
   if(id==='light'||id==='error'){note(312,205,.092,.29,0,'triangle');note(1600,320,.126,.31,0,'noise')}
   if(id==='bait'||id==='morning')[392,494,587,784].forEach((n,j)=>note(n,n+.5,.078,.75,.2*j));
   if(id==='charge'){note(196,392,.047,2.4,0,'triangle');note(400,2700,.11,1.2,0,'noise')}
   if(id==='ok'||id==='clear'||id==='mute'||id==='tape')note(360,277,.08,.28,.1);
   if(id.startsWith('key')){const f=294*2**((+id.at(-1)-1)/5);note(f,f,.115,.27)}
 }
 return {set,play};
})();
