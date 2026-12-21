let amber='#ff793e',black='#030509'
function rect(x,y,w,h,r,color){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fillStyle=color;c.fill()}
function txt(s,x,y,size,color=amber,font='Arial'){c.font='bold '+size+'px '+font;c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y)}
function ring(x,y,r,width,color,a=0,b=7){c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function dial(x,y,r,steps,m,label){
dot(x,y,r+5,'#010205');ring(x,y,r+2,3,grad(y-r,y+r,'#566379','#101118','#5a423a'))
dot(x,y,r,grad(y-r,y+r,'#141620','#08080c','#140c0a'))
for(let i=0;i<=steps*5;i++){
let a=2.49+i/(steps*5)*4.44,u=cos(a),v=sin(a),l=r-(i%5?8:15),col=m==1&&i>=33?'#ff2915':amber
path(col,i%5?1:2.6,x+(r-3)*u,y+(r-3)*v,x+l*u,y+l*v)
if(!(i%5))txt(i*m/5,x+(r-26)*u,y+(r-26)*v+4,13,col)
}
txt(label,x,y+31,10)
}
function needle(x,y,r,f){
let a=2.49+f*4.44;c.shadowColor='#ff4315';c.shadowBlur=6
path('#ff5c2d',3,x-11*cos(a),y-11*sin(a),x+r*cos(a),y+r*sin(a));c.shadowBlur=0;dot(x,y,9,'#171515');dot(x,y,7,black)
}
let cabin,wheel
function loadFallbackdash(){
cabin=surface(2400,430,()=>{
let dark=grad(85,300,'#263448','#101520','#08090f','#030407')
c.beginPath();c.moveTo(0,0);c.lineTo(420,100);c.quadraticCurveTo(900,65,1360,94);c.lineTo(2400,70);c.lineTo(2400,430);c.lineTo(0,430);c.fillStyle=dark;c.fill()
for(let i=0;i<6;i++)path('#070e1b',3,1260+i*5,103+i*4,1930-i*14,94+i*4)
rect(450,226,1850,44,5,grad(226,270,'#06080d','#536176','#242834','#131823','#020306'))
for(let i=0;i<2;i++){
let x=1365+i*169
rect(x-5,133,173,104,10,'#28303f');rect(x-3,136,169,100,10,black)
for(let j=0;j<10;j++)rect(x,142+j*9,162,5,2,grad(142+j*9,147+j*9,'#343c49','#0d1016'))
rect(x+64,177,34,11,3,'#454858');rect(x+64,179,34,10,3,'#16171e')
}
rect(1522,137,19,97,5,'#090b0f');for(let i=0;i<9;i++)box(1527,155+i*7,8,2,i<4?'#345698':'#9a2c15')
rect(1352,249,355,144,9,'#05060b');rect(1358,255,343,132,7,grad(255,390,'#1d2027','#090911'))
txt('BMW  BUSINESS  CD',1600,273,10,'#a49d98');rect(1380,268,140,5,2,black)
rect(1420,288,224,40,4,'#390f04')
for(let x of [1389,1670]){dot(x,309,21,black);ring(x,309,17,1,amber);dot(x,309,15,'#15141a');box(x-1,294,2,6,amber)}
for(let i=0;i<8;i++){rect(1369+i*41,345,38,25,3,black);txt(['FM','1','2','3','4','5','6','AM'][i],1388+i*41,362,11)}
c.beginPath();c.moveTo(690,340);c.bezierCurveTo(707,67,791,54,981,52);c.bezierCurveTo(1190,50,1280,85,1310,340);c.fillStyle=grad(52,190,'#43526b','#1c2330','#090b12','#030408');c.fill()
rect(753,101,492,244,115,black)
c.shadowColor='#ff5a14';c.shadowBlur=5
dial(899,209,91,12,20,'km/h');dial(1099,209,91,7,1,'1/min x 1000')
for(let x of [780,1218]){ring(x,224,38,2,amber,3.54,5.88);for(let i=0;i<=4;i++){let a=3.54+.585*i;path(amber,2,x+29*cos(a),224+29*sin(a),x+38*cos(a),224+38*sin(a))}txt(x<999?'1/2':'°C',x,239,11);needle(x,224,34,x<999?.62:.5)}
rect(925,263,150,33,3,'#341003');c.shadowBlur=0
for(let i=0;i<52000;i++)box(400+rnd()*1600,310+rnd()*120,1,1,'#ffffff0d')
})
wheel=surface(640,640,()=>{
let leather=grad(0,600,'#394356','#141722','#0c0e15','#020305')
ring(320,320,280,74,black);ring(320,319,280,68,leather)
ring(320,319,308,2,'#8693a544');ring(320,319,253,2,'#050507')
c.setLineDash([4,5]);ring(320,319,250,2,'#896651');c.setLineDash([])
for(let d of [-1,1]){
c.save();c.translate(320,320);c.scale(d,1)
path(leather,0,60,-52,271,-96,270,24,121,73,70,120)
path(grad(-92,63,'#697184','#232731','#11131a','#495063'),0,100,-45,248,-80,239,15,126,60)
path(black,0,110,-40,241,-74,233,6,123,46)
for(let i=0;i<3;i++){rect(146+i*29,-42-i*7,26,34,4,'#191a20');c.save();c.scale(d,1);txt(['−','+','▲'][i],d*(159+i*29),-20-i*7,13);c.restore()}
c.restore()
}
dot(320,320,132,black);dot(320,318,129,grad(168,454,'#343848','#141722','#08090d'))
for(let i=0;i<68000;i++){let x=rnd()*640,y=rnd()*640,r=Math.hypot(x-320,y-320);if(r<129||abs(r-280)<31)box(x,y,1.3,1.2,'#ffffff0c')}
dot(320,290,53,'#030509');ring(320,290,49,3,'#a1a7b2');ring(320,290,31,2,'#afb7c4')
for(let i=0;i<4;i++){c.beginPath();c.moveTo(320,290);c.arc(320,290,30,i*pi/2,(i+1)*pi/2);c.fillStyle=i%2?'#2168a5':'#ccd3dd';c.fill()}
for(let i=-1;i<=1;i++){c.save();c.translate(320,290);c.rotate(i*.63);txt('BMW'[i+1],0,-35,14,'white');c.restore()}
})
}
function cockpit(){
if(!cabin)loadFallbackdash()
let s=min(W/1600,H/840),x=W*.443,y=H-s*379
if(W/H<1.1){s=W/1060;x=W*.48;y=H*.65-s*52}
c.save();c.translate(x,y);c.scale(s,s)
box(-3200,104,6400,1800,black)
c.drawImage(cabin,-1000,0)
needle(-101,209,84,speed*3.6/240);needle(99,209,84,rpm/7000)
c.shadowColor='#ff4b11';c.shadowBlur=6
txt((dist/1000).toFixed(1)+' km   D'+gear+'   −12°C',0,285,13,amber,'monospace')
txt(song.paused?'BMW   E46':track.textContent.slice(0,21).toUpperCase(),530,315,17,amber,'monospace')
if(auto)txt('◉',0,185,20,'#85ee88')
txt('≋',0,218,23,'#498cff')
c.shadowBlur=0
c.translate(0,354);c.rotate(steer*.74+slip*.7);c.drawImage(wheel,-320,-320);c.restore()
let m=W*.78,b=H*(W/H>1.95?.152:.095)
c.save();c.translate(m,b);c.scale(s,s);c.rotate(-.045)
box(-30,-160,48,178,black);rect(-176,-8,352,99,26,black);rect(-164,0,328,79,20,grad(0,79,'#101629','#304564','#080f1c'))
c.clip();path('#121c32',0,-165,80,-24,36,22,36,165,80)
for(let i=0;i<42;i++){let u=((i*5+dist)%210)/210,X=(i%2?1:-1)*u*210;c.drawImage(forest[3][i%10],X-32*u,38-u*98,64*u,145*u);if(i%6==0)glow(X*.62,40-u*45,u*20,'#ffb469','#fc7a1800')}
c.restore()
for(let d of [-1,1]){
let edge=d<0?0:W
path(grad(0,H*.7,'#050915','#0e1421','#05070d'),0,edge,0,edge-d*W*.018,0,edge-d*W*.084,H*.76,edge,H*.9)
}
}
