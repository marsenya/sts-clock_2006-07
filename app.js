'use strict';
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
let W,H,dpr,boxed=false,video=false;

/* Цифры в системе координат кадра 80×135, снятые с видео */
const T=[0,0,80,26],M=[0,54,80,26],B=[0,109,80,26],
 UL=[0,0,29,80],UR=[51,0,29,80],LL=[0,54,29,81],LR=[51,54,29,81];
const D=[[T,B,UL,UR,LL,LR],[[22,0,58,26],UR,LR],[T,UR,M,LL,B],[T,UR,M,LR,B],[UL,M,UR,LR],
 [T,UL,M,LR,B],[T,UL,M,LL,LR,B],[T,UR,LR],[T,M,B,UL,UR,LL,LR],[T,UL,UR,M,LR,B]];
const X=[281,390,544,651,800,909];            // левый нижний угол каждой цифры

function resize(){
 dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
 cv.width=W*dpr;cv.height=H*dpr;
}
addEventListener('resize',resize);resize();

function time(){
 const d=new Date();
 const p=video?[5,59,d.getSeconds()]:[d.getHours(),d.getMinutes(),d.getSeconds()];
 return p.map(n=>String(n).padStart(2,'0')).join('');
}

/* Волнистые линии: толщина и изгиб медленно плывут */
function lines(w,top,h,s,t,alpha){
 g.save();g.beginPath();g.rect(0,top,w,h);g.clip();g.globalAlpha=alpha;
 const step=15*s,dx=Math.max(4,9*s),u=x=>(x-w/2)/s;
 const y=(i,x)=>top+i*step+u(x)*.28
  +s*(34*Math.sin(u(x)/125+t*.35+i*.11)+18*Math.sin(u(x)/57-t*.22+i*.07))
  +Math.sin(u(x)/330+t*.1)*u(x)*s*.12;
 const extra=Math.ceil((90*s+w*.2)/step)+2;
 for(let i=-extra;i<h/step+extra;i++){
  const up=[],dn=[];let thick=0;
  for(let x=-dx;x<=w+dx;x+=dx){
   const k=Math.max(0,Math.sin(u(x)/210+i*.23-t*.18));
   const half=(.7+3.4*k*k)*s,v=y(i,x);thick+=k;
   up.push([x,v-half]);dn.push([x,v+half]);
  }
  g.fillStyle=thick/up.length>.3?'#df0400':'#7a1c00';
  g.beginPath();up.concat(dn.reverse()).forEach(p=>g.lineTo(p[0],p[1]));g.fill();
 }
 g.restore();
}

function digit(n){for(const r of D[n])g.rect(...r)}

function draw(ms){
 g.setTransform(dpr,0,0,dpr,0,0);
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 let w=W,h=H,ox=0,oy=0;
 if(boxed){w=Math.min(W,H*4/3);h=w*3/4;ox=(W-w)/2;oy=(H-h)/2}
 g.save();g.translate(ox,oy);g.beginPath();g.rect(0,0,w,h);g.clip();
 const s=Math.min(h/720,w/(boxed?960:810)),cy=h/2-2*s,top=cy-106*s,bot=cy+107*s,t=ms/1000;

 const gr=g.createLinearGradient(0,0,0,h),mid=cy/h;
 const at=(y,c)=>gr.addColorStop(Math.min(1,Math.max(0,y)),c);
 at(0,'#fff');at(mid*.22,'#fffdc4');at(mid*.5,'#ffee35');at(mid*.72,'#fed904');
 at(mid+(1-mid)*.3,'#fed903');at(mid+(1-mid)*.55,'#ffe820');at(mid+(1-mid)*.82,'#fffcb0');at(1,'#fff');
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 lines(w,top-80*s,80*s,s,t+3,.07);

 g.fillStyle='#ffec28';g.fillRect(0,top,w,bot-top);
 const bt=top+10*s,bh=bot-top-21*s;
 const bg=g.createLinearGradient(0,bt,0,bt+bh);
 bg.addColorStop(0,'#e5740f');bg.addColorStop(.55,'#ea7010');bg.addColorStop(1,'#cf5204');
 g.fillStyle=bg;g.fillRect(0,bt,w,bh);
 lines(w,bt,bh,s,t,1);

 const str=time(),y0=cy-72*s;
 [[7,7,'#0006'],[0,0,'#000']].forEach(([sx,sy,c])=>{
  g.fillStyle=c;
  X.forEach((x,i)=>{
   g.save();
   g.translate(w/2+(x-640+sx)*s,y0+sy*s);
   g.transform(s,0,-22/135*s,s,22*s,0);
   g.beginPath();digit(+str[i]);g.fill();
   g.restore();
  });
 });
 g.restore();
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

/* Звук: минутная петля, привязанная к секундам часов */
let ac,buf,src,on=false;
function stop(){if(src){src.stop();src=null}}
function play(){
 stop();if(!on||!buf)return;
 src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.loopEnd=Math.min(60,buf.duration);
 src.connect(ac.destination);src.start(0,(Date.now()/1000)%60);
}
$('snd').onclick=async()=>{
 on=!on;$('snd').textContent=on?'Выключить звук':'Включить звук';
 if(!on)return stop();
 try{
  ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  await ac.resume();
  if(!buf){
   const bytes=Uint8Array.from(atob(CLOCK_AUDIO),c=>c.charCodeAt(0));
   buf=await new Promise((ok,no)=>ac.decodeAudioData(bytes.buffer,ok,no));
  }
  play();
 }catch(e){on=false;$('snd').textContent='Звук не запустился, нажмите ещё раз'}
};
/* пересинхронизация после сна вкладки и раз в минуту от дрейфа */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on){ac.resume();play()}});
setInterval(()=>{if(on)play()},600000);

$('mode').onclick=()=>{video=!video;$('mode').textContent=video?'Моё время':'Как в видео'};
$('ratio').onclick=()=>{boxed=!boxed;$('ratio').textContent=boxed?'Весь экран без полей':'Формат 4:3'};
const el=document.documentElement;
if(!el.requestFullscreen)$('full').hidden=true;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen();
let idle;
function wake(){$('ui').classList.remove('hide');clearTimeout(idle);idle=setTimeout(()=>$('ui').classList.add('hide'),3500)}
['pointermove','pointerdown','keydown'].forEach(e=>addEventListener(e,wake));wake();
