const [view,music,pause,full,player,track,play,next,vol,motor,files,menu,cruise,resume,hint,song]='view music pause full player track play next vol motor files menu cruise resume hint song'.split(' ').map(id=>document.getElementById(id))
let c=view.getContext('2d'),W,H,F,Y,seed=765,pi=Math.PI,{sin,cos,abs,min,max,floor,exp,pow}=Math
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
function surface(w,h,draw){let a=document.createElement('canvas'),old=c;a.width=w;a.height=h;c=a.getContext('2d');draw(w,h);c.getImageData(0,0,1,1);c=old;return a}
function grad(y,z,...colors){let g=c.createLinearGradient(0,y,0,z);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function path(col,w,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}}
function glow(x,y,r,...cols){let g=c.createRadialGradient(x,y,0,x,y,r);cols.forEach((s,i)=>g.addColorStop(i/cols.length,s));dot(x,y,r,g)}
function bend(s){
 const m=s%1500
 const gate=ramp(560,680,m)*(1-ramp(1220,1400,m))
 return 21*sin(s*.008)+8*sin(s*.015)+72*sin(s*.003)+gate*(14*sin(s*.036)+4*sin(s*.053))
}
function slope(s){return (bend(s+.25)-bend(s-.25))*2}
let sky,trees,forest,asphalt,road,flakes,lamp
function loadFallbackworld(){
sky=surface(2800,640,(w,h)=>{
box(0,0,w,h,grad(0,h,'#03081b','#091636','#1f4075','#6797cb'))
for(let i=0;i<2000;i++)dot(rnd()*w,rnd()*520,rnd()**4*1.35+.25,'#efffff88')
glow(1480,415,280,'#ecffffda','#8dc7ff47','#719eff00')
glow(1480,415,73,'white','#c4e7ff60','#bbddff00')
dot(1480,415,26,'#effbff')
for(let i=0;i<230;i++){let a=rnd()*6.28,r=rnd()*23;dot(1480+sin(a)*r,415+cos(a)*r,rnd()*3,'#77afce19')}
c.save();c.scale(4,1)
for(let i=0;i<650;i++){let x=rnd()*700,y=390+sin(x*.06)*50+rnd()*170;glow(x,y,rnd()*50,'#87add318','#59739e00')}
c.restore()
for(let j=0;j<3;j++)for(let x=0;x<w;x++){
let y=527+j*36+sin(x*.014+j*4)*36+sin(x*.042)*10+cos(x*.105)*4+rnd()*6
box(x,y,1,640-y,['#45608a','#304e79','#203c61'][j]);if(j==2)path('#203c61',0,x-3,y+3,x,y-rnd()*17,x+3,y+3)
}
})
trees=Array.from({length:10},()=>surface(380,840,()=>{
box(183,76,15,764,'#101929')
for(let i=0;i<175;i++){
let y=735-i*4.1,x=190+(rnd()-.5)*12,d=(i%2?1:-1),l=d*(15+y*.224)*(.28+rnd()*.72),b=abs(l)*(.25+rnd()*.4)
for(let k=0;k<34;k++){
let t=k/34,X=x+l*t,B=y+b*(sin(t*1.92)-.52),r=(1-t)*abs(l)*.21+6
path('#071629',0,X-d*r,B-6,X+d*r*.8,B+r*rnd(),X+d*r*1.3,B+r*1.4,X,B+r*.6)
}
let shade=14+rnd()*40+(d<0?16:0)
for(let k=0;k<44;k++){
let t=k/44,X=x+l*t,B=y+b*(sin(t*1.92)-.52),r=((1-t)*abs(l)*.12+3)*(.5+rnd()),u=shade*(.6+t*.6)
dot(X,B,r,'rgb('+u*.57+','+u*.82+','+u*1.24+')')
dot(X,B-r*.6,r*.67,'#b4d7ff32')
for(let h=0;h<4;h++)dot(X+r*(rnd()-.5)*2,B+r*rnd()*2,rnd()*2,'#90b3dd2a')
}
}
}))
forest=[trees]
for(let j=1;j<=4;j++)forest.push(forest[j-1].map(a=>surface(a.width>>1,a.height>>1,(w,h)=>c.drawImage(a,0,0,w,h))))
asphalt=surface(1800,325,()=>{})
road=surface(1024,1024,(w,h)=>{
let a=c.createImageData(w,h)
for(let x=0;x<w;x++){
let t=(x-512)/64,m=abs(t),track=abs(abs(m-2.1)-.84),s=rnd()*12
for(let y=0;y<h;y++){
let v=m+.04*sin(y*.021+t)+.05*sin(y*.055)+rnd()*.12
let n=18+s+20*rnd()+rnd()**12*58+45*min(1,track*1.8)**2*rnd()+max(0,min(1,(v-3.78)*2))*100
if(abs(m-4)<.069||m<.066&&y<420)n+=90*rnd()+56
let i=4*(y*w+x);a.data.set([n*.81,n*.93,n*1.09,255],i)
}}
c.putImageData(a,0,0)
})
flakes=Array.from({length:3300},()=>[rnd()*44-22,rnd()*13,rnd()*44,rnd()])
lamp=surface(400,400,()=>{glow(200,200,200,'#fff6b8','#ffa04455','#ff8a281d','#ff8a2800');glow(200,200,69,'white','#ffbf6a77','#ff962200')})
}
function world(time){
if(!sky)loadFallbackworld()
let origin=bend(dist),heading=slope(dist)+yaw,mid=W*.5
let center=z=>mid+F*((bend(dist+z)-origin-offset)/z-heading)
let zoom=max(1,(W+F*1.7)/2740);c.drawImage(sky,mid-1390*zoom-heading*F,Y-624*zoom,2800*zoom,640*zoom)
box(0,Y,W,H,'#37557a')
if(asphalt.width<W+100)asphalt.width=Math.ceil(W+100)
let main=c
c=asphalt.getContext('2d')
c.setTransform(1,0,0,1,floor((asphalt.width-W)/2),-Y)
box(-floor((asphalt.width-W)/2),Y,asphalt.width,325,'#37557a')
let last=Y+1
for(let y=last;y<H*.73;y+=1){
let z=F*1.26/(y-Y),k=F/z,x=center(z)
box(0,y,W,1,'#577194')
c.drawImage(road,0,floor(((dist+z)*64)%1024),1024,min(8,max(1,floor(z*z*51/F)),1024-floor(((dist+z)*64)%1024)),x-8*k,y,k*16,1)
const open=apron(dist+z)
if(open>0){
 box(x+4*k,y,k*(open+1),1,'#b3c2d4')
 const line=lane(dist+z)
 if(line>4)for(const side of [-.83,.83])box(x+k*(line+side-.125),y,k*.25,1,'#73849a')
}
let light=exp(-z*z/2200)
box(0,y,W,1,'rgba(3,14,39,'+(.78-.63*light)+')')
if(z>42)box(0,y,W,1,'rgba(64,100,148,'+min(.88,(z-42)/137)+')')
let a=((dist+z+28)%56)-28
if(abs(a)<18){
let X=x+((floor((dist+z+28)/56)%2)?3:-3)*k
let g=c.createLinearGradient(X-k*5,0,X+k*5,0)
g.addColorStop(0,'#ff912500');g.addColorStop(.5,'#ffb355');g.addColorStop(1,'#ff912500')
c.globalAlpha=(1-abs(a)/18)*(.22+.39*rnd());box(X-5*k,y,k*10,1,g);c.globalAlpha=1
}}
c=main;c.drawImage(asphalt,-floor((asphalt.width-W)/2),Y);c.save();c.globalCompositeOperation='screen';c.translate(mid,Y+F*.125);c.scale(1,.23);glow(0,0,F*.74,'#b0d7ff62','#92cbff24','#89bcff00');c.restore()
for(let i=floor((dist+210)/2);i>=floor(dist/2);i--){
let z=2*i-dist;if(z<.6)continue
let k=F/z,x=center(z),base=Y+k*1.26
for(let d of [-1,1]){
for(let j=2;j>=0;j--){
let n=abs(sin(i*483.21+j*33+d*8)*9999),r=n%1
let X=x+d*k*((d>0?apron(i*2):0)+7.6+j*5+r*5),h=k*(4+(n*31%1)*10+j*2)
if(X+h*.29<0||X-h*.29>W||j&&z>78)continue
c.globalAlpha=min(1,(210-z)/123)*(1-j*.17)
c.drawImage(forest[h>530?0:h>270?1:h>135?2:h>70?3:4][floor(n)%10],X-h*.26,base-h,h*.52,h)
c.globalAlpha=1
}
let X=x+d*(5.45+(d>0?apron(i*2):0))*k
if(i%4==0){
box(X-k*.065,base-k,k*.13,k,'#bacce0');box(X-k*.069,base-k*.92,k*.138,k*.31,'#151c2d')
dot(X,base-k*.8,k*.057,d>0?'#ff481f':'#ffe6b3');glow(X,base-k*.8,k*.24,'#ff782777','#ff561100')
}
if(i%28==0&&d==(i%56?1:-1)){
let b=base-k*6.2,L=X-d*k*2.45
path('#111b2b',k*.126,X,base,X,b+k*.78,X-d*k*.65,b+k*.18,L,b)
path('#827366',k*.026,X-d*k*.06,base,X-d*k*.06,b+k*.78,X-d*k*.65,b+k*.22,L,b)
c.save();c.translate(L,base);c.scale(1,.17);glow(0,0,k*4.6,"#ffb67055","#ffad5700");c.restore()
c.drawImage(lamp,L-4*k,b-4*k,k*8,k*8)
path('#fff8ce',k*.12,L-d*k*.46,b,L+d*k*.38,b)
}
}}
for(let f of flakes){
let z=(f[2]+440000-dist%44)%44;if(z<.65)continue
let k=F/z,x=mid+k*(f[0]+sin(time+f[2])*.63-yaw*z),y=Y+k*((f[1]+time*(1+f[3]))%13-10)
if(x<0||x>W||y<0||y>H*.77)continue
let r=min(3.2,k*.032)*(.4+f[3])
path('rgba(216,236,255,'+(.24+f[3]*.63)+')',max(.65,r),x,y,x+(x-mid)*speed*.007/z,y+k*.018+(y-Y)*speed*.007/z)
}
}
