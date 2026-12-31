/* What you watch while something loads: the name in the middle, and down in the corner a truck in white outline crawling along a line of rocks, with a line of mountains behind it.
   All of it is drawn once, into a few small pictures, when the game opens. After that the only things that move are CSS animations of transform. That's on purpose: a phone goes on running those by itself while the page is stuck
   putting a mountain together. It doesn't for a canvas, or even a video. And small finished pictures, because Safari paints one long strip a bit at a time as it comes into view, and while it's stuck it can't, so the ground went missing */
const Reel={up:false,ready:false,box:null,all:[],
  init(){const box=this.box=$('road');if(!box)return;try{this.build(box);this.ready=true}catch(e){/* it's only a picture. The loading goes on without it */console.warn(e)}},
  build(box){const k=innerWidth>1100&&innerHeight>640?1.12:.82,W=237*k,TALL=62*k,LOOP=520*k,TIME=13,FAR=390*k,K=.27*k,TAU=Math.PI*2,D=Math.min(3,window.devicePixelRatio||1),g0=44*k;
    box.style.width=W+'px';box.style.height=TALL+'px';
    const el=(up,css,c='')=>{const e=document.createElement('div');e.className=c;e.style.cssText=css;up.append(e);return e},
    pic=(up,x,y,w,h,draw)=>{const c=document.createElement('canvas');c.width=Math.ceil(w*D);c.height=Math.ceil(h*D);const g=c.getContext('2d');g.scale(c.width/w,c.height/h);g.lineJoin=g.lineCap='round';g.strokeStyle='#fff';g.fillStyle='#000';g.lineWidth=Math.max(1.25,1.4*k);draw(g);
      const e=new Image;e.alt='';e.decoding='sync';e.src=c.toDataURL();c.width=c.height=1;e.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;up.append(e);this.all.push(e);return e},
    line=(g,l,shut)=>{g.beginPath();l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(shut){g.closePath();g.fill()}g.stroke()};
    // the ground, all the way round: two slow swells and a few rocks
    const N=260,rocks=[[70,9,5],[128,7,3],[196,13,6.5],[262,6,3.5],[330,10,5],[352,8,7],[430,12,4.5],[486,7,3]],H=[];for(let i=0;i<=N;i++){const x=i*2,a=i/N*TAU;let y=2.6*Math.sin(a*2+1)+1.6*Math.sin(a*3+4);for(const[c,b,h]of rocks){const d=Math.abs(x-c)/b;if(d<1)y+=h*Math.min(1,(1-d)*1.9)}H.push(y*k)}
    const at=x=>{x=((x%LOOP)+LOOP)%LOOP/LOOP*N;const i=Math.floor(x);return H[i]+(H[Math.min(N,i+1)]-H[i])*(x-i)};
    // how the truck takes it, worked out ahead of time: tires on whatever's under them, the body on springs
    const R=20*K,WB=106*K,M=130,rest=x=>{let h=-1e9;for(let d=-R;d<=R;d+=R/6)h=Math.max(h,at(x+d)+Math.sqrt(Math.max(0,R*R-d*d)));return h},F=[],B=[],P=[],S=[];{let y=null,p,vy=0,vp=0;const dt=TIME/M/8;for(let n=0;n<M*24;n++){const x=n/(M*8)*LOOP,a=rest(x+WB/2),b=rest(x-WB/2),ty=(a+b)/2,tp=Math.atan2(a-b,WB);if(y===null){y=ty;p=tp}vy+=((ty-y)*70-vy*7)*dt;y+=vy*dt;vp+=((tp-p)*80-vp*8)*dt;p+=vp*dt;if(n>=M*16&&n%8===0){F.push(a);S.push(b);B.push(y);P.push(p)}}for(const l of[F,S,B,P])l.push(l[0])}
    const keys=(n,f)=>`@keyframes ${n}{${F.map((_,i)=>`${+(i/M*100).toFixed(2)}%{transform:${f(i)}}`).join('')}}`,up=l=>i=>`translate3d(0,${(-l[i]).toFixed(2)}px,0)`,css=document.createElement('style');css.textContent=keys('rd-fw',up(F))+keys('rd-rw',up(S))+keys('rd-body',i=>`${up(B)(i)} rotate(${(-P[i]*57.3).toFixed(2)}deg)`);document.head.append(css);
    // back to front: mountains, ground, truck. Each run is one time round plus enough to fill the window, and starts over where it can't be seen to
    const run=(w,secs,late=0)=>el(box,`left:0;top:0;width:${w}px;height:${TALL}px;animation-name:road;animation-duration:${secs}s;animation-delay:${-late}s`,'rd'),hills=run(FAR,34);
    for(const i of[0,1])pic(hills,i*FAR,0,FAR,TALL,g=>{g.globalAlpha=.45;g.lineWidth=1.1*k;const l=[[0,34],[34,17],[52,27],[92,5],[128,30],[150,22],[190,38],[232,12],[256,25],[276,18],[318,36],[352,24],[390,34]];line(g,l.map(([x,y])=>[x*k,y*k]))});
    const X=W*.46,land=run(LOOP,TIME,(1-X/LOOP)*TIME),Q=LOOP/2;for(let i=0;i<3;i++)pic(land,i*Q,0,Q,TALL,g=>{const l=[];for(let x=-4;x<=Q+4;x+=2*k)l.push([x,g0-at(i*Q+x)]);g.save();g.beginPath();l.forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.lineTo(Q+4,TALL);g.lineTo(-4,TALL);g.fill();g.restore();line(g,l)});
    const part=(n,x)=>el(box,`left:${x}px;top:${g0}px;width:0;height:0;animation-name:${n};animation-duration:${TIME}s`,'rd'),w=104*K,h=72*K,pt=l=>l.map(([x,y])=>[w+(x+53)*K,h-14*K-(y+6.3)*K]);
    pic(part('rd-body',X),-w,-h+14*K,2*w,h+4,g=>{line(g,pt([[27,3],[27,22],[-20,25],[-38,45],[-136,45],[-139,3]]),1);line(g,pt([[-30,27],[-41,39],[-128,39],[-130,27]]),1)});
    for(const[n,x]of[['rd-rw',X-WB/2],['rd-fw',X+WB/2]]){const r=R+2*k;pic(part(n,x),-r,-r,2*r,2*r,g=>{g.beginPath();g.arc(r,r,R,0,TAU);g.fill();g.stroke();g.beginPath();g.arc(r,r,R*.3,0,TAU);g.stroke()})}
    el(box,'','rd-edge')},
  show(){if(this.up)return;this.up=true;this.box?.classList.add('lit')},
  // everything has to be handed over before the page goes under. That's a couple of frames, once the pictures are unpacked
  async rolling(){const f=()=>new Promise(r=>requestAnimationFrame(r)),most=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);await most(Promise.all(this.all.map(e=>e.decode())).catch(()=>{}),300);await most((async()=>{await f();await f();await f()})(),200)},
  hide(){this.up=false;this.box?.classList.remove('lit')}};
