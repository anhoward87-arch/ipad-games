// Shared touch layer for the iPad games.
// It draws the on-screen controls on their own canvas above the game, turns fingers into game input, and looks after
// the things iPad Safari does differently: no page zoom or scroll, sound that wakes after a tap, and picture sharpness
// that steps down by itself when an older iPad can't keep up.
'use strict';
(function(){
const FONT='-apple-system,system-ui,"Segoe UI",Roboto,sans-serif',TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// ---------------------------------------------------------------- page behaviour
const inCard=(t)=>!!(t&&t.closest&&t.closest('.card,.scroll'));
for(const n of['gesturestart','gesturechange','gestureend'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if((e.touches&&e.touches.length>1)||!inCard(e.target))e.preventDefault();},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());

// ---------------------------------------------------------------- sound
// iPad Safari starts sound only from a finished tap, and stops it when you switch apps.
const audio={get:()=>null,watch(fn){audio.get=fn;}};
try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
const wake=()=>{const c=audio.get();if(c&&c.state!=='running'&&c.state!=='closed'){try{const p=c.resume();if(p&&p.catch)p.catch(()=>{});}catch(e){}}};
for(const n of['pointerup','touchend','click','keydown'])window.addEventListener(n,wake,true);

// ---------------------------------------------------------------- picture sharpness
const STEPS=[2,1.6,1.3,1];
const quality={step:0,n:0,sum:0,last:0,before:0,settled:false,
  tick(now){const dt=now-this.last;this.last=now;if(this.settled||!(dt>0)||dt>200)return;this.n++;if(this.n<90)return;this.sum+=dt;if(this.n<210)return;
    const avg=this.sum/120;this.n=0;this.sum=0;
    // Low Power Mode caps every page at 30 frames a second: if a lower setting didn't help, go back to the sharp one
    if(this.before&&avg>this.before*.88){this.step--;this.settled=true;return;}
    if(avg>23&&this.step<STEPS.length-1){this.before=avg;this.step++;}else this.before=0;},
  watch(){this.settled=false;this.n=0;this.sum=0;this.before=0;}};
const ratio=()=>Math.min(window.devicePixelRatio||1,STEPS[quality.step]);
// a lost picture (iPad reclaimed the memory while the game was in the background) needs a fresh page
function guard(canvas){canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();});canvas.addEventListener('webglcontextrestored',()=>location.reload());}

// ---------------------------------------------------------------- icons, drawn in a box from -1 to 1
const P=(c,pts,close)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(close)c.closePath();};
const dot=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fill();};
const ICONS={
  pause(c){c.fillRect(-.55,-.7,.38,1.4);c.fillRect(.17,-.7,.38,1.4);},
  stop(c){c.fillRect(-.6,-.6,1.2,1.2);},
  left(c){P(c,[[.45,-.75],[-.55,0],[.45,.75]],true);c.fill();},
  right(c){P(c,[[-.45,-.75],[.55,0],[-.45,.75]],true);c.fill();},
  back(c){P(c,[[-.7,-.1],[0,.7],[.7,-.1]]);c.stroke();P(c,[[-.7,-.7],[0,.1],[.7,-.7]]);c.stroke();},
  jump(c){P(c,[[0,-.85],[.65,-.1],[.25,-.1],[.25,.45],[-.25,.45],[-.25,-.1],[-.65,-.1]],true);c.fill();c.fillRect(-.6,.65,1.2,.16);},
  sword(c){P(c,[[.8,-.85],[.75,-.55],[-.15,.35],[-.35,.15],[.5,-.75]],true);c.fill();P(c,[[-.62,.02],[-.02,.62]]);c.stroke();P(c,[[-.35,.35],[-.75,.75]]);c.stroke();},
  shield(c){c.beginPath();c.moveTo(0,-.85);c.quadraticCurveTo(.4,-.6,.7,-.62);c.quadraticCurveTo(.75,.4,0,.88);c.quadraticCurveTo(-.75,.4,-.7,-.62);c.quadraticCurveTo(-.4,-.6,0,-.85);c.stroke();dot(c,0,-.05,.2);},
  go(c){P(c,[[-.65,.1],[0,-.6],[.65,.1]]);c.stroke();P(c,[[-.65,.7],[0,0],[.65,.7]]);c.stroke();},
  auto(c){c.beginPath();c.arc(0,0,.7,-.6,4.2);c.stroke();P(c,[[.62,-.8],[.68,-.32],[.2,-.36]],true);c.fill();},
  bolt(c){P(c,[[.2,-.9],[-.6,.15],[-.05,.15],[-.2,.9],[.6,-.2],[.05,-.2]],true);c.fill();},
  bubble(c){c.beginPath();c.arc(0,0,.75,0,TAU);c.stroke();c.beginPath();c.arc(0,0,.45,3.4,4.5);c.stroke();},
  magnet(c){c.beginPath();c.moveTo(-.55,.75);c.lineTo(-.55,-.1);c.arc(0,-.1,.55,Math.PI,0);c.lineTo(.55,.75);c.stroke();c.fillRect(-.75,.5,.4,.32);c.fillRect(.35,.5,.4,.32);},
  mist(c){for(const[y,a,b]of[[-.45,-.5,.7],[0,-.8,.5],[.45,-.4,.8]]){P(c,[[a,y],[b,y]]);c.stroke();}},
  view(c){c.beginPath();c.ellipse(0,0,.85,.5,0,0,TAU);c.stroke();dot(c,0,0,.26);},
  ball(c){c.beginPath();c.arc(0,0,.75,0,TAU);c.stroke();c.beginPath();c.moveTo(0,-.75);c.quadraticCurveTo(.4,0,0,.75);c.stroke();c.beginPath();c.moveTo(0,-.75);c.quadraticCurveTo(-.9,0,0,.75);c.stroke();},
  fetch(c){c.beginPath();c.arc(.05,.1,.6,-2.6,1.9);c.stroke();P(c,[[-.85,-.35],[-.2,-.5],[-.5,.1]],true);c.fill();},
  heart(c){c.beginPath();c.moveTo(0,.75);c.bezierCurveTo(-1.2,-.1,-.6,-1,0,-.4);c.bezierCurveTo(.6,-1,1.2,-.1,0,.75);c.fill();},
  book(c){P(c,[[0,-.5],[-.8,-.7],[-.8,.5],[0,.7],[.8,.5],[.8,-.7]],true);c.stroke();P(c,[[0,-.5],[0,.7]]);c.stroke();},
  berries(c){dot(c,-.35,.25,.38);dot(c,.38,.3,.38);dot(c,.02,-.25,.38);P(c,[[.02,-.6],[.3,-.9]]);c.stroke();},
  cake(c){c.fillRect(-.7,.05,1.4,.6);c.beginPath();c.ellipse(0,.05,.7,.35,0,Math.PI,0);c.fill();P(c,[[0,-.35],[0,-.75]]);c.stroke();},
  drop(c){c.beginPath();c.moveTo(0,-.85);c.quadraticCurveTo(.65,0,.6,.3);c.arc(0,.27,.6,0,Math.PI);c.quadraticCurveTo(-.65,0,0,-.85);c.fill();},
  mitten(c){c.beginPath();c.moveTo(-.4,.75);c.lineTo(-.45,-.2);c.quadraticCurveTo(-.35,-.9,.1,-.85);c.quadraticCurveTo(.5,-.8,.45,-.1);c.quadraticCurveTo(.95,-.35,.9,.05);c.quadraticCurveTo(.8,.35,.35,.45);c.lineTo(.35,.75);c.closePath();c.stroke();},
  paw(c){dot(c,0,.3,.42);dot(c,-.6,-.12,.2);dot(c,-.24,-.5,.21);dot(c,.24,-.5,.21);dot(c,.6,-.12,.2);},
  spring(c){P(c,[[-.6,.75],[.6,.45],[-.6,.15],[.6,-.15],[-.6,-.45],[.6,-.75]]);c.stroke();},
  seed(c){c.beginPath();c.ellipse(0,.3,.38,.5,0,0,TAU);c.fill();P(c,[[0,-.1],[0,-.8]]);c.stroke();P(c,[[0,-.5],[.45,-.85]]);c.stroke();P(c,[[0,-.5],[-.45,-.85]]);c.stroke();},
  gust(c){for(const[y,x,r]of[[-.35,.35,.26],[.12,.6,.24],[.5,.1,.2]]){c.beginPath();c.moveTo(-.8,y);c.lineTo(x,y);c.arc(x,y-r,r,Math.PI/2,-Math.PI*.8,true);c.stroke();}},
  glow(c){dot(c,0,0,.38);for(let i=0;i<8;i++){const a=i/8*TAU;P(c,[[Math.cos(a)*.58,Math.sin(a)*.58],[Math.cos(a)*.88,Math.sin(a)*.88]]);c.stroke();}},
  open(c){P(c,[[-.65,-.1],[-.65,.7],[.65,.7],[.65,-.1]]);c.stroke();P(c,[[-.75,-.25],[.6,-.75]]);c.stroke();}
};
function icon(c,name,x,y,s,col){const f=ICONS[name];if(!f)return;c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=c.strokeStyle=col||'#fff';c.lineWidth=.2;c.lineCap=c.lineJoin='round';f(c);c.restore();}
function text(c,t,x,y,size,o={}){let s=size;c.font=`${o.weight||700} ${s}px ${FONT}`;if(o.max){const w=c.measureText(t).width;if(w>o.max){s=Math.max(9,s*o.max/w);c.font=`${o.weight||700} ${s}px ${FONT}`;}}
  c.textAlign=o.align||'center';c.textBaseline='middle';c.fillStyle=o.col||'#fff';c.fillText(t,x,y);return c.measureText(t).width;}
function box(c,x,y,w,h,r,fill){r=Math.min(r,h/2,w/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();if(fill){c.fillStyle=fill;c.fill();}}
// a dark rounded label; returns its width
function pill(c,t,x,y,size,o={}){c.font=`700 ${size}px ${FONT}`;const w=c.measureText(t).width+size*1.4,h=size*2,x0=o.align==='right'?x-w:o.align==='center'?x-w/2:x;box(c,x0,y,w,h,h/2,o.fill||'rgba(18,22,34,.72)');text(c,t,x0+w/2,y+h/2+1,size,{col:o.col});return w;}

// ---------------------------------------------------------------- controls
// opts: accent, active() -> show the controls, controls[], stick(x,y), look(dx,dy), tap(x,y), start/move/end for free fingers,
//       info(c,L,kit) and infoKey() for score panels, hints[] shown for the first few seconds
function controls(game,opts){
  const cv=document.createElement('canvas');cv.id='touch';cv.setAttribute&&cv.setAttribute('aria-hidden','true');
  Object.assign(cv.style,{position:'fixed',left:'0',top:'0',width:'100%',height:'100%',touchAction:'none',display:'none'});
  game.parentNode.insertBefore(cv,game.nextSibling);const c=cv.getContext('2d');
  const safe=document.createElement('div');Object.assign(safe.style,{position:'fixed',visibility:'hidden',pointerEvents:'none',padding:'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'});document.body.appendChild(safe);
  const fingers=new Map(),st={x:0,y:0,on:false,bx:0,by:0},list=opts.controls||[];
  let L={w:0,h:0,u:1,t:0,r:0,b:0,l:0,portrait:false},shown=false,key='',hintT=0,hinted=false,trail=[];
  function measure(){const w=game.clientWidth||window.innerWidth,h=game.clientHeight||window.innerHeight;if(w===L.w&&h===L.h)return;
    const s=window.getComputedStyle?window.getComputedStyle(safe):{},px=(v)=>parseFloat(v)||0;
    L={w,h,u:clamp(Math.min(w,h)/800,.62,1.25),t:px(s.paddingTop),r:px(s.paddingRight),b:px(s.paddingBottom),l:px(s.paddingLeft),portrait:h>w};key='';}
  // a place is [corner, x, y, radius] in design units from that corner of the screen
  function place(a){const[k,x,y,r]=typeof a==='function'?a(L):a,u=L.u,right=k[1]==='r',mid=k[1]==='c',bottom=k[0]==='b';
    return{x:mid?L.w/2+x*u:right?L.w-L.r-x*u:L.l+x*u,y:bottom?L.h-L.b-y*u:L.t+y*u,r:r*u};}
  const seen=(q)=>!q.show||q.show();
  const stickHome=()=>place(opts.stickAt||['bl',125,130,78]);
  function hit(x,y){let best=null,bd=1e9;for(const q of list){if(!seen(q))continue;const p=place(q.at),d=Math.hypot(x-p.x,y-p.y)-p.r;if(d<10*L.u&&d<bd){bd=d;best=q;}}return best;}
  const held=(q)=>{for(const f of fingers.values())if(f.q===q)return f;return null;};
  function drop(f,cancel){if(f.q){if(f.q.release&&![...fingers.values()].some(g=>g!==f&&g.q===f.q))f.q.release(cancel);}
    else if(f.stick){st.on=false;st.x=st.y=0;opts.stick(0,0);if(!cancel&&f.far<12&&f.age()<300&&opts.tap)opts.tap(f.x,f.y);}
    else{if(opts.end)opts.end(f,cancel);if(!cancel&&f.far<14&&f.age()<400&&opts.tap)opts.tap(f.x,f.y);}}
  function clear(){const a=[...fingers.values()];fingers.clear();for(const f of a)drop(f,true);trail=[];}
  const at=(e)=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  cv.addEventListener('touchstart',e=>{if(e.cancelable!==false)e.preventDefault();},{passive:false}); // also stops Safari's swipe-back at the screen edge
  cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!shown)return;const[x,y]=at(e),t0=performance.now();try{cv.setPointerCapture(e.pointerId);}catch(_){}
    const old=fingers.get(e.pointerId);if(old){fingers.delete(e.pointerId);drop(old,true);}
    const f={id:e.pointerId,x,y,sx:x,sy:y,far:0,age:()=>performance.now()-t0,q:hit(x,y),stick:false};fingers.set(e.pointerId,f);
    if(opts.wake)opts.wake();
    if(f.q){hinted=true;if(f.q.press)f.q.press(f);return;}
    if(opts.stick&&(!opts.stickOn||opts.stickOn())&&!st.on&&x<L.w*(L.portrait?.5:.42)&&y>L.h*.3){f.stick=true;st.on=true;const p=stickHome();
      // the stick comes to the thumb, unless the thumb landed on it
      const near=Math.hypot(x-p.x,y-p.y)<p.r;st.bx=near?p.x:clamp(x,p.r*.8,L.w);st.by=near?p.y:clamp(y,0,L.h-p.r*.8);moveStick(f);return;}
    if(opts.start)opts.start(f);});
  function moveStick(f){const r=stickHome().r*.72;let dx=(f.x-st.bx)/r,dy=(f.y-st.by)/r;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}const m=Math.min(1,l),k=m<.14?0:(m-.14)/.86/(m||1);st.x=dx;st.y=dy;opts.stick(dx*(l>1?1:k),dy*(l>1?1:k));}
  cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;e.preventDefault();const[x,y]=at(e),dx=x-f.x,dy=y-f.y;f.x=x;f.y=y;f.far=Math.max(f.far,Math.hypot(x-f.sx,y-f.sy));
    if(f.q){if(f.q.drag)f.q.drag(dx,dy,f);}else if(f.stick)moveStick(f);else{if(opts.look)opts.look(dx,dy);if(opts.move)opts.move(f,dx,dy);if(opts.trail)trail.push([x,y,performance.now(),f.id]);}});
  const up=(cancel)=>(e)=>{const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);if(!cancel){[f.x,f.y]=at(e);}drop(f,cancel);};
  cv.addEventListener('pointerup',up(false));cv.addEventListener('pointercancel',up(true));
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  function drawButton(q){const p=place(q.at),down=!!held(q)||!!(q.lit&&q.lit()),col=(typeof q.color==='function'?q.color():q.color)||opts.accent,lab=typeof q.label==='function'?q.label():q.label,ic=typeof q.icon==='function'?q.icon():q.icon;
    if(q.draw){q.draw(c,p,down,L);return;}
    c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fillStyle=down?col:'rgba(18,22,34,.58)';c.fill();c.lineWidth=3*L.u;c.strokeStyle=down?'#fff':col;c.stroke();const ink=down?'#10151f':'#fff';
    if(lab){icon(c,ic,p.x,p.y-p.r*.2,p.r*.38,ink);text(c,lab,p.x,p.y+p.r*.5,p.r*.32,{max:p.r*1.5,col:ink});}else icon(c,ic,p.x,p.y,p.r*.46,ink);}
  function draw(){const s=Math.min(window.devicePixelRatio||1,2),w=Math.round(L.w*s),h=Math.round(L.h*s);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,L.w,L.h);
    if(opts.info)opts.info(c,L,kit);
    if(opts.stick&&(!opts.stickOn||opts.stickOn())){const p=stickHome(),bx=st.on?st.bx:p.x,by=st.on?st.by:p.y;c.beginPath();c.arc(bx,by,p.r,0,TAU);c.fillStyle='rgba(18,22,34,.42)';c.fill();c.lineWidth=3*L.u;c.strokeStyle='rgba(255,255,255,.55)';c.stroke();
      for(let i=0;i<4;i++){const a=i*Math.PI/2;c.save();c.translate(bx,by);c.rotate(a);P(c,[[-9*L.u,-p.r*.74],[0,-p.r*.88],[9*L.u,-p.r*.74]],true);c.fillStyle='rgba(255,255,255,.5)';c.fill();c.restore();}
      c.beginPath();c.arc(bx+st.x*p.r*.5,by+st.y*p.r*.5,p.r*.42,0,TAU);c.fillStyle=st.on?opts.accent:'rgba(255,255,255,.72)';c.fill();}
    for(const q of list)if(seen(q))drawButton(q);
    if(opts.trail&&trail.length>1){const n=performance.now();c.lineCap='round';for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(a[3]!==b[3])continue;const k=1-(n-b[2])/170;if(k<=0)continue;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineWidth=13*k*L.u;c.strokeStyle=`rgba(255,255,255,${(.8*k).toFixed(2)})`;c.stroke();}}
    if(hintOn())for(const q of opts.hints){if(q.show&&!q.show())continue;const p=place(q.at),lines=typeof q.text==='function'?q.text():q.text;lines.forEach((t,i)=>pill(c,t,p.x,p.y+i*36*L.u,16*L.u,{align:q.align||'center',fill:'rgba(18,22,34,.82)',col:'#fff'}));}}
  const hintOn=()=>!!(opts.hints&&!paused()&&hintT>performance.now());
  const paused=()=>!!(opts.quiet&&opts.quiet());
  const kit={canvas:cv,get L(){return L;},get shown(){return shown;},fingers,stick:st,held:(id)=>list.some(q=>q.id===id&&!!held(q)),place,icon:(...a)=>icon(...a),text:(...a)=>text(...a),pill:(...a)=>pill(...a),box:(...a)=>box(...a),clear,
    find:(id)=>{const q=list.find(v=>v.id===id);return q&&seen(q)?place(q.at):null;},
    // call once for every frame drawn on the iPad's own screen
    frame(now){quality.tick(now);measure();const on=!!opts.active();if(on!==shown){shown=on;cv.style.display=on?'block':'none';if(on){hintT=performance.now()+9000;quality.watch();}else clear();key='';}
      if(!shown)return;for(const q of list)if(!seen(q)){const f=held(q);if(f){fingers.delete(f.id);drop(f,true);}}
      if(trail.length){const n=performance.now();trail=trail.filter(t=>n-t[2]<170);key='';}
      let k=L.w+'x'+L.h+'|'+st.on+st.x.toFixed(2)+st.y.toFixed(2)+(st.on?st.bx+','+st.by:'')+'|'+hintOn()+'|'+(opts.infoKey?opts.infoKey():'');
      for(const q of list){if(!seen(q)){k+='-';continue;}k+=(held(q)?1:0)+(q.lit&&q.lit()?'L':'')+(typeof q.label==='function'?q.label():'')+(typeof q.icon==='function'?q.icon():'')+(q.key?q.key():'');}
      if(k!==key){key=k;draw();if(trail.length)key='';}},
    redraw(){key='';}};
  return kit;}
window.IPad={controls,ratio,audio,guard,quality,ICONS};
})();
