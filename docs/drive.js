let keys={},dist=190,speed=22,offset=1.85,steer=0,slip=0,yaw=0,rpm=2700,gear=4,auto=true,target=22,paused=false,ac,master,eng,noise,wind,scrub,air,tones=[],playing=true,idx=0,list=[['Afterglow',song.src],['Cold Horizon',window.packed?.horizon||'horizon.mp3'],['Redline',window.packed?.redline||'redline.mp3']]
function sound(){
ac=new AudioContext()
voiceGain=ac.createGain();musicGain=ac.createGain()
voiceGain.connect(ac.destination);musicGain.connect(ac.destination)
ac.createMediaElementSource(song).connect(musicGain)
mixRadio()
master=ac.createGain();master.connect(ac.destination)
eng=ac.createGain();eng.connect(master)
for(let r of [.5,1,1.5,3,6,9,12,15,18,21,24]){
let o=ac.createOscillator(),g=ac.createGain()
o.connect(g);g.connect(eng);g.gain.value=(r===3?.62:r<3?.12:1.9/r)
o.start();tones.push([o,r])
}
let a=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),v=a.getChannelData(0)
for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
noise=ac.createBufferSource();noise.buffer=a;noise.loop=true;noise.start()
function hiss(hz){let f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=hz;noise.connect(f);f.connect(g);g.connect(master);return g}
wind=hiss(380);scrub=hiss(1800);air=hiss(98)
}
function updateAudio(gas){
if(!ac)return
let t=ac.currentTime
for(let [o,r] of tones)o.frequency.setTargetAtTime(r*rpm/60*(1+.004*sin(t*35)),t,.035)
master.gain.setTargetAtTime(paused?0:+motor.value*.01,t,.04)
eng.gain.setTargetAtTime(.106+rpm*.000017+gas*.095,t,.06)
wind.gain.setTargetAtTime(speed*.012,t,.08);air.gain.setTargetAtTime(speed*.019,t,.1);scrub.gain.setTargetAtTime(abs(slip)*.82+loose*speed*.005,t,.07)
}
const dates=["05.02", "01.01", "08.02", "22.02", "15.03", "23.03", "10.04", "12.04", "30.05", "07.06", "11.06", "08.07", "12.08", "20.09", "04.10", "03.11"],live=document.getElementById('live')
let enabled=true,indexFM=0,airing=false,due=0,bulletin,serial=0,pending=false,voiceGain,musicGain
const voiceLevel=document.getElementById('voiceLevel')
function mixRadio(){
 if(!musicGain)return
 const now=ac.currentTime
 musicGain.gain.setTargetAtTime(paused?0:vol.value*.01*(airing?.055:1),now,airing?.035:.28)
 voiceGain.gain.setTargetAtTime(voiceLevel.value*.014,now,.02)
}
function endNews(){
 serial++;pending=false
 if(bulletin){bulletin.onended=null;bulletin.stop();bulletin.disconnect();bulletin=null}
 live.hidden=true;airing=false;due=time+58;mixRadio();dirty=true
}
async function runNews(){
 if(!ac||!enabled||paused||pending)return
 const request=++serial,id=indexFM%dates.length
 pending=true
 try{
  const res=await fetch(window.packed?.['fm'+id]||'fm'+id+'.mp3')
  if(!res.ok)throw Error('FM '+res.status)
  const data=await ac.decodeAudioData(await res.arrayBuffer())
  if(request!==serial)return
  pending=false
  if(paused)return
  const src=ac.createBufferSource()
  src.buffer=data;src.connect(voiceGain);bulletin=src
  src.onended=()=>{if(request===serial)endNews()}
  live.textContent='●  ХРОНИКА   /   '+dates[id]+'.26   ×'
  airing=true;live.hidden=false;mixRadio()
  src.start(ac.currentTime+.14);indexFM++
 }catch(err){
  if(request!==serial)return
  console.warn(err);endNews();indexFM++
  live.textContent='Нет сигнала FM  ×';live.hidden=false;due=time+10
 }
}
function radioState(on){
 enabled=on
 radioToggle.textContent='Хроника 2026 · '+(on?'Вкл':'Выкл')
 endNews()
 if(on){due=time;runNews()}
}
radioToggle.onclick=()=>radioState(!enabled)
live.onclick=()=>radioState(false)
reportNext.onclick=()=>radioState(true)
vol.oninput=voiceLevel.oninput=mixRadio
function syncSong(){
 if(ac){
  if(paused)ac.suspend()
  else{ac.resume();if(enabled&&!airing&&time>=due)runNews()}
  mixRadio()
 }
 if(playing&&!paused)song.play().catch(()=>{play.textContent='Играть'})
 else song.pause()
 play.textContent=playing?'Пауза':'Играть'
 next.disabled=list.length<2
}
function start(e){
const eventTargetIsHint=e?.target===hint
if(!ac){sound();updateAudio(0);syncSong();if(eventTargetIsHint&&mobile.matches)landscape();hint.hidden=true}
if(!paused&&ac.state!=="running")ac.resume()
}
window.addEventListener('pointerdown',start)
music.onclick=()=>{player.hidden=!player.hidden;music.classList.toggle('on',!player.hidden);menu.hidden=true}
play.onclick=()=>{playing=!playing;syncSong()}
function select(i){idx=i;track.textContent=list[i][0];song.src=list[i][1];playing=true;syncSong()}
next.onclick=song.onended=()=>select((idx+1)%list.length)
files.onchange=()=>{let n=list.length;for(let f of files.files)list.push([f.name.replace(/\.[^.]+$/,''),URL.createObjectURL(f)]);if(list.length>n)select(n)}
const game=document.getElementById('game'),stick=document.getElementById('stick'),knob=document.getElementById('knob')
const mobile=matchMedia('(any-pointer:coarse),(max-width:900px)')
async function landscape(){
 try {
  if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
  if(mobile.matches&&screen.orientation?.lock)await screen.orientation.lock('landscape')
 }catch{} // CSS rotation works without fullscreen or orientation permissions.
}
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():landscape()
if(!document.documentElement.requestFullscreen)full.hidden=true
let pauseIcon=pause.innerHTML
function toggle(){paused=!paused;menu.hidden=!paused;player.hidden=true;music.classList.remove('on');resetInput();pause.innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M7 4L20 12 7 20Z"/></svg>':pauseIcon;syncSong();updateAudio(0);cruise.textContent='Круиз-контроль · '+(auto?'Вкл':'Выкл')}
pause.onclick=resume.onclick=toggle
function cruiseSwitch(){auto=!auto;target=max(14,speed);cruise.textContent='Круиз-контроль · '+(auto?'Вкл':'Выкл')}
cruise.onclick=cruiseSwitch
view.onclick=()=>{player.hidden=true;music.classList.remove('on');menu.hidden=!paused}
onkeydown=e=>{if(e.target.tagName=='INPUT')return;start();if(e.code=='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat){if(e.code=='KeyP'||e.code=='Escape')toggle();if(e.code=='KeyC')cruiseSwitch()}keys[e.code]=true}
onkeyup=e=>keys[e.code]=false
let axis=0, finger=null, sideways=false, centerPoint=0, travel=1
function releaseStick(){
 finger=null;axis=0
 stick.classList.remove('active')
 knob.style.transform=''
 stick.setAttribute('aria-valuenow','0')
}
function resetInput(){
 keys={};releaseStick()
 for(let el of document.querySelectorAll('[data-k]')){el.finger=null;el.classList.remove('on')}
}
onblur=resetInput
document.onvisibilitychange=()=>{if(document.hidden&&!paused&&ac)toggle()}
function drag(e){
 if(finger!==e.pointerId)return
 const x=sideways?e.clientY:e.clientX
 const raw=max(-1,min(1,(x-centerPoint)/travel))
 const amount=max(0,(abs(raw)-.045)/.955)
 axis=Math.sign(raw)*amount**1.35
 knob.style.transform='translateX('+raw*travel+'px)'
 stick.setAttribute('aria-valuenow',Math.round(100*axis))
}
stick.onpointerdown=e=>{
 if(finger!==null||paused)return
 finger=e.pointerId
 stick.setPointerCapture(finger)
 let r=stick.getBoundingClientRect()
 centerPoint=sideways?r.top+r.height/2:r.left+r.width/2
 travel=r.width*.28
 stick.classList.add('active')
 drag(e)
}
stick.onpointermove=drag
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(finger===e.pointerId)releaseStick()}
for(let el of document.querySelectorAll('[data-k]')){
 el.onpointerdown=e=>{
  if(paused||el.finger!=null)return
  el.finger=e.pointerId;el.setPointerCapture(e.pointerId);keys[el.dataset.k]=true;el.classList.add('on')
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
  if(el.finger!==e.pointerId)return
  el.finger=null;keys[el.dataset.k]=false;el.classList.remove('on')
 }
}
let dirty=true
function resize(){
if(!innerWidth||!innerHeight)return
dirty=true
resetInput()
sideways=mobile.matches&&innerHeight>innerWidth
game.classList.toggle('sideways',sideways)
let w=sideways?innerHeight:innerWidth,h=sideways?innerWidth:innerHeight
game.style.width=w+'px';game.style.height=h+'px'
let scale=min(devicePixelRatio,1680/w,1080/h)
view.width=w*scale;view.height=h*scale
H=900;W=view.width/view.height*H;F=min(925,W*.76);Y=340
c.setTransform(view.height/H,0,0,view.height/H,0,0)
}
onresize=resize;resize()
let lateral=0,rotationRate=0,snowRoad=false,loose=0
const guide=document.getElementById('guide')
function ramp(a,b,x){const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function apron(s){
 const m=s%1500
 return 17*ramp(228,279,m)*(1-ramp(493,565,m))
}
function lane(s){
 const m=s%1500
 return (14+1.6*sin(s*.041))*ramp(239,319,m)*(1-ramp(478,565,m))
}
function driveStep(dt,dir,gas,brake,hand){
 const m=dist%1500,path=lane(dist)
 if(m<231||m>=551)snowRoad=false
 else if(offset>5.1&&m<510)snowRoad=true
 else if(offset<3.65&&m<510)snowRoad=false
 loose=ramp(3.9,5.4,offset)*ramp(229,250,m)*(1-ramp(535,565,m))
 const curve=(slope(dist+7)-slope(dist))/7
 const assist=auto?min(target,Math.sqrt(9.8/(abs(curve)+.0001))+3):0
 const throttle=auto?(assist-speed)*1.3:gas*7.6-.31-speed*speed*.0016
 const dragging=hand&&speed>3
 speed=max(0,min(61,speed+dt*(throttle-brake*11-(dragging?3.6:0)-loose*.85-abs(slip)*1.3)))
 const pace=min(1,speed/12)
 steer+=(dir-steer)*(1-exp(-dt*(finger!==null?13:9)))
 const load=min(1.3,abs(curve)*speed*speed/9)
 const kick=(dragging?1.32:.095+.39*loose+load*.19+gas*loose*.28)
 const desired=pace*(steer*kick+Math.sign(curve)*load*.09)
 const grip=dragging?4.8:loose>.5?2.45:5.7
 rotationRate+=dt*((desired-slip)*grip*grip-rotationRate*grip*1.52)
 slip=min(1.15,max(-1.15,slip+rotationRate*dt))
 const forward=speed*Math.cos(slip*.45)
 const travel=forward*dt
 const nextPath=lane(dist+travel)
 const center=snowRoad?path:offset<0?-1.85:1.85
 const steerSpeed=min(7.7,speed*.32)
 let targetSide=steerSpeed*(steer+slip*.52)-curve*speed*speed*.074
 if(!dir&&!dragging)targetSide+=min(4,max(-4,(center-offset)*1.6))*pace
 lateral+=(targetSide-lateral)*(1-exp(-dt*(dragging?3.3:8.7-loose*5.8)))
 offset+=lateral*dt+(snowRoad?nextPath-path:0)
 dist+=travel
 const right=4.5+apron(dist)
 if(offset>right||offset< -4.5){
  speed*=exp(-dt*.26);offset=max(-4.5,min(right,offset))
  lateral*=-.12
 }
 const turn=Math.atan((bend(dist+15)-bend(dist))/15-slope(dist))
 const heading=snowRoad?Math.atan((lane(dist+10)-lane(dist))/10):0
 yaw+=(turn+heading+steer*.065+slip*.42+lateral*.014-yaw)*(1-exp(-dt*9))
}
function navigation(){
 const m=dist%1500
 const message=snowRoad?(m>480?'Выезд на трассу влево':'Укатанный снег  ·  Посёлок'):m>=165&&m<235?'Съезд направо через '+Math.ceil((235-m)/5)*5+' м':m>=235&&m<365?'Посёлок · Держи вправо':m>=551&&m<642?'Серпантин  ·  Сбавь скорость':''
 if(guide.textContent!==message){guide.textContent=message;guide.hidden=!message}
}
let lastT=performance.now(),time=0
function frame(t){
let dt=max(0,min(.08,(t-lastT)*.001));lastT=t
if(window.loadingScene){requestAnimationFrame(frame);return}
if(!W||!H){resize();requestAnimationFrame(frame);return}
if(!paused){
if(!window.nightFrame)box(0,0,W,H,"#050914")
time+=dt
if(ac&&enabled&&!airing&&!pending&&time>=due)runNews()
let gas=+(keys.KeyW||keys.ArrowUp||0),brake=+(keys.KeyS||keys.ArrowDown||0),hand=keys.Space,dir=axis||+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)
if(gas||brake)auto=false
for(let left=dt;left>0;left-=1/90)driveStep(min(left,1/90),dir,gas,brake,hand)
navigation()
gear=1+[11,19,29,41,53].filter(n=>speed>n).length
rpm+=(max(820,speed*[0,485,268,156,125,103,87][gear-0]+gas*450+abs(slip)*920)-rpm)*min(1,dt*7)
updateAudio(gas)
}
if(!paused||dirty){
if(window.nightFrame){
try{nightFrame()}catch(error){
 console.error(error);window.nightFrame=null;view.hidden=false
 document.getElementById('night')?.remove()
}
}
if(!window.nightFrame){
c.save();c.translate(W*.5,H*.5);c.rotate(-.021*steer-.028*slip);c.translate(-W*.5,-H*.5+sin(time*6)*speed*.035)
world(time)
let shade=grad(0,H*.72,'#02040bf2','#03071500','#03071500','#03071500','#060913aa');box(-100,-30,W+200,H*.8,shade)
c.restore()
cockpit()
}
if(dirty){document.body.classList.add('ready');dirty=false}
}
requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
