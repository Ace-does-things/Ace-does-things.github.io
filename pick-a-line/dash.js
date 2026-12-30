/* The instruments. Every gauge in the game is drawn from these few pieces, so they all look like they came off the same bench:
   a dark well, unlit segments you can just make out, green when it's telling you something, amber when it wants a look, red when it's wrong. */
"use strict";
const INST={bg:'#252b2d',well:'#1a1f20',surf:'#394246',ink:'#e5d8bd',soft:'#a49a88',green:'#a5b18a',teal:'#668b91',blue:'#718a9b',amber:'#d89a4e',orange:'#c96e42',olive:'#747f5c',forest:'#3d5149',red:'#c0675a',off:'#a5b18a20',offred:'#a85c5048',hair:'#e5d8bd2e'};
const Dash={
  fits:new Map(),refit(){this.fits.clear()},
  type(px,w=650,wide='condensed'){return`${w} ${wide} ${px}px Saira,sans-serif`},
  // a gauge that would come out looking the same doesn't get painted again. key: everything on it that could have changed, rounded to what you could see
  same(c,key){const r=this.fits.get(c);if(r&&r.key===key)return true;this.key=key;return false},
  // work in the gauge's own units, however big it is on the glass. back is the part that never changes, painted once
  fit(c,w,h,back){let r=this.fits.get(c);if(!r){const d=Math.min(3,(window.devicePixelRatio||1)*Lay.z),W=Math.max(1,Math.round((c.clientWidth||w)*d));c.width=W;c.height=Math.round(W*h/w);r={g:c.getContext('2d'),k:W/w};if(back){r.back=document.createElement('canvas');r.back.width=c.width;r.back.height=c.height;const b=r.back.getContext('2d');b.scale(r.k,r.k);back(b)}this.fits.set(c,r)}
    r.key=this.key;this.key=null;const g=r.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);if(r.back)g.drawImage(r.back,0,0);g.setTransform(r.k,0,0,r.k,0,0);return g},

  /* seven little bars. Unit height, leaning a touch, the way they did */
  W:.56,LIT:{0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',r:'eg',n:'ceg',P:'abefg',L:'def',H:'bcefg',d:'bcdeg',E:'adefg',' ':''},
  bars(){if(this._bars)return this._bars;const W=this.W,t=.135,e=.016,m={},add=(k,p)=>{const q=new Path2D();p.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();m[k]=q},ver=(x0,x1,y0,y1,up)=>{const s=x1>x0?1:-1,a=t*.22,b=t*.55;return up?[[x0,y0+a],[x0+s*t,y0+t+e],[x0+s*t,y1-b-e],[x0+s*t*.5,y1-e],[x0,y1-b*.5-e]]:[[x0,y1-a],[x0+s*t,y1-t-e],[x0+s*t,y0+b+e],[x0+s*t*.5,y0+e],[x0,y0+b*.5+e]]};
    add('a',[[t*.22+e,0],[W-t*.22-e,0],[W-t-e,t],[t+e,t]]);add('d',[[t*.22+e,1],[W-t*.22-e,1],[W-t-e,1-t],[t+e,1-t]]);add('g',[[t*.5+e,.5],[t+e,.5-t*.5],[W-t-e,.5-t*.5],[W-t*.5-e,.5],[W-t-e,.5+t*.5],[t+e,.5+t*.5]]);
    add('f',ver(0,W,0,.5,true));add('b',ver(W,0,0,.5,true));add('e',ver(0,W,.5,1,false));add('c',ver(W,0,.5,1,false));return this._bars=m},
  digit(g,ch,x,y,h,on,off){const B=this.bars(),lit=this.LIT[ch]??'';g.save();g.transform(h,0,-.10*h,h,x+.10*h,y);for(const k in B){const l=lit.includes(k);if(!l&&!off||l&&!on)continue;g.fillStyle=l?on:off;g.fill(B[k])}g.restore()},
  dot(g,x,y,h,c){g.fillStyle=c;g.beginPath();g.rect(x,y+h-h*.13,h*.12,h*.13);g.fill()},
  // a number in lit segments: '12.4', at most n figures wide, lined up on the right
  number(g,t,n,x,y,h,on){const cells=[];for(const ch of t)if(ch==='.')cells[cells.length-1].dot=1;else cells.push({ch});while(cells.length<n)cells.unshift({ch:' '});cells.forEach((c,i)=>{const X=x+i*h*.735;this.digit(g,c.ch,X,y,h,on);if(c.dot)this.dot(g,X+h*.605,y,h,on)})},

  /* speed, engine, gear, fuel, heat */
  T0:8,TN:36,TP:4.4,wedge(i){return 3.5+18.5*Math.pow((i+1)/this.TN,1.55)},
  main(c,s){const N=this.TN,red=Math.round(N*.9),hot=clamp((s.temp-48)/82,.1,1);if(this.same(c,[Math.round(clamp(s.rpm,0,1.4)*red),s.mph<99.95?s.mph.toFixed(1):Math.round(s.mph),s.gear,s.range,s.low,s.word,s.bad,s.winch,s.fuel!=null?Math.ceil(clamp(s.fuel,0,1)*8-.001):'',Math.ceil(hot*8-.001),hot<.8||s.blink].join()))return;const g=this.fit(c,224,66,b=>{
      for(let i=0;i<N;i++){const h=this.wedge(i);b.fillStyle=i>=red?INST.offred:INST.off;b.fillRect(this.T0+i*this.TP,25-h,3.1,h)}
      for(let i=0;i<3;i++)this.digit(b,'8',8+i*20.6,32,28,INST.off,INST.off);this.dot(b,8+20.6+28*.605,32,28,INST.off);this.digit(b,'8',103,32,28,INST.off,INST.off);
      b.font=this.type(9.5);b.fillStyle=INST.soft;b.fillText('MPH',71.5,59.8);b.fillStyle=INST.hair;b.fillRect(174.5,7,1,52);b.fillRect(95.5,33,1,26);
      for(const[x,hot]of[[184,0],[205,1]])for(let i=0;i<8;i++){b.fillStyle=hot?i>5?INST.offred:INST.off:i<1?INST.offred:INST.off;b.fillRect(x,44.6-i*5.3,11,4)}
      b.strokeStyle=INST.soft;b.fillStyle=INST.soft;b.lineWidth=1.1;b.strokeRect(186.4,53.4,4.6,6.8);b.fillRect(185.3,60.2,6.8,1.3);b.beginPath();b.moveTo(191,56);b.lineTo(193,56);b.lineTo(193,59.4);b.stroke(); // a pump
      b.beginPath();b.arc(210.5,60,1.9,0,7);b.fill();b.fillRect(209.8,52.6,1.4,6.4);b.fillRect(212.2,53.4,2.4,1);b.fillRect(212.2,56,2.4,1)}); // a thermometer
    const n=Math.round(clamp(s.rpm,0,1.4)*red);for(let i=0;i<Math.min(N,n);i++){const h=this.wedge(i);g.fillStyle=i>=red?INST.red:i>=red-5?INST.amber:INST.green;g.fillRect(this.T0+i*this.TP,25-h,3.1,h)}
    const v=s.mph;this.number(g,v<99.95?v.toFixed(1):String(Math.min(999,Math.round(v))),3,8,32,28,INST.green);this.digit(g,s.gear,103,32,28,s.gear==='r'?INST.amber:INST.green);
    g.font=this.type(9.8,700);const say=(t,y,on)=>{g.fillStyle=on;g.fillText(t,128,y)};if(s.range)say(s.range.toUpperCase(),40.6,s.low?INST.amber:INST.green);say(s.word||'HOLD',50.6,s.word?s.bad?INST.red:INST.amber:INST.off);say('WINCH',60.4,s.winch?INST.amber:INST.off);
    const col=(x,k,f)=>{const m=Math.ceil(clamp(k,0,1)*8-.001);for(let i=0;i<m;i++){g.fillStyle=f(i,m);g.fillRect(x,44.6-i*5.3,11,4)}};
    if(s.fuel!=null)col(184,s.fuel,(i,m)=>m<2?INST.red:m<3?INST.amber:INST.green);const m=clamp((s.temp-48)/82,.1,1);if(m<.8||s.blink)col(205,m,i=>i>5?INST.red:i>4?INST.amber:INST.green)},
  // it quit, or it's about to. That goes over the top of whatever was in the slot
  word(c,t,on){const r=this.fits.get(c),g=r.g;r.key='';g.clearRect(127,42.2,47,10.2);g.font=this.type(9.8,700);g.fillStyle=on;g.fillText(t,128,50.6)},

  /* Rough ground throws every one of these numbers around, and a light that keeps blinking doesn't tell you anything. So a tire has to spin, or hang, for WAIT seconds
     before it changes color, and quit for as long before it changes back. How far over you are is the other way around: that color comes on right now, because
     a rollover doesn't wait, and only going back down takes a while. Called before the two of them get drawn. The manual's own little gauges skip all this and show it as it is */
  WAIT:1.5,tone:[0,0],calm:[0,0],
  steep(a,lim){a=Math.abs(a);return a>lim*.88?2:a>lim*.68?1:0},
  steeps(pitch,roll,back,tip){return[this.steep(pitch,pitch>0?Math.min(55,back):50),this.steep(roll,tip)]},
  steady(sim,pitch,roll,back,tip,dt){const W=this.WAIT;let news=false;/* only to tell when it's a new truck, so it doesn't hang on to the old one. A truck hangs on to all the land it was on */if(this.sim?.deref()!==sim){this.sim=new WeakRef(sim);this.tone=[0,0];this.calm=[0,0]}
    const sit=(w,on,sum,k)=>{const n=w[sum]=clamp((w[sum]||0)+(on?dt:-dt),0,W),now=n>=W?true:n<=0?false:!!w[k];if(now!==w[k]){w[k]=now;news=true}};
    for(const w of sim.wheels){const air=w.air>.06;sit(w,!air&&spinning(w),'spinT','spun');sit(w,air,'hangT','hung')}
    this.steeps(pitch,roll,back,tip).forEach((l,i)=>{if(l>=this.tone[i])this.calm[i]=0;else if((this.calm[i]+=dt)<W)return;if(l!==this.tone[i]){this.tone[i]=l;this.calm[i]=0;news=true}});
    if(news)for(const r of this.fits.values())r.key=''},

  /* the drivetrain from above: how much each tire is carrying, which ones are spinning, what's locked */
  train(c,sim){const P=sim.P,A=P.axles,n=A.length,mid=(A[0].z+A[n-1].z)/2,s=(n>2?46:36)/(A[0].z-A[n-1].z||1),st=P.total*GRAV/(2*n),tw=10,th=n>3?10:n>2?13:20,xw=17,Y=z=>33-(z-mid)*s;let key=''+sim.two;for(const a of sim.axles)key+=(a.cut?'c':a.front===false?'f':'')+(a.locked?'l':'.');for(const w of sim.wheels)key+=(w.air>.06?'a':spinning(w)?'s':'')+(w.broke||w.flat?'b':'')+Math.round(clamp(w.load/st/2,0,1)*(th-2)*2)+','+Math.round(w.steer*50)+' ';if(this.same(c,key))return;const g=this.fit(c,54,66);
    g.lineWidth=1.6;g.strokeStyle='#8d8878';g.beginPath();g.moveTo(27,sim.two?33:Y(A[0].z));g.lineTo(27,Y(A[n-1].z));for(const a of A){g.moveTo(27-xw,Y(a.z));g.lineTo(27+xw,Y(a.z))}g.stroke();g.fillStyle=INST.well;g.strokeStyle='#8d8878';g.beginPath();g.rect(23.6,33-3.4+(n===2?-1:0),6.8,6.8);if(n===2){g.fill();g.stroke()}
    for(const a of sim.axles){const y=Y(a.a.z);if(a.cut){g.save();g.strokeStyle=INST.red;g.setLineDash([3,3]);g.beginPath();g.moveTo(27,33+(y<33?-4:4));g.lineTo(27,y+(y<33?4:-4));g.stroke();g.restore()}else if(a.front===false){g.strokeStyle='#8d887855';g.beginPath();g.moveTo(27,33-4);g.lineTo(27,y+4);g.stroke()}g.beginPath();g.rect(27-4,y-4,8,8);g.fillStyle=a.locked?INST.amber:INST.well;g.fill();g.strokeStyle=a.locked?INST.amber:'#8d8878';g.stroke()}
    for(const w of sim.wheels){const x=27-w.side*xw,y=Y(w.ax.a.z),air=w.air>.06,bad=w.broke||w.flat,k=clamp(w.load/st/2,0,1);g.save();g.translate(x,y);g.rotate(-w.steer);g.fillStyle=INST.bg;g.fillRect(-tw/2,-th/2,tw,th);if(!air){g.fillStyle=bad?INST.red:(w.spun??spinning(w))?INST.orange:INST.green;const h=(th-2)*k;g.fillRect(-tw/2+1,th/2-1-h,tw-2,h)}g.lineWidth=1.3;g.strokeStyle=bad||(w.hung??air)?INST.red:'#b9ae98';g.strokeRect(-tw/2,-th/2,tw,th);g.restore()}},

  /* pitch and roll, like the gauge pod on an old Pajero */
  tilt(c,pitch,roll,back,tip,tone=this.steeps(pitch,roll,back,tip)){if(this.same(c,Math.round(pitch*3)+' '+Math.round(roll*3)+' '+Math.round(back)+' '+Math.round(tip)))return;const g=this.fit(c,108,66,b=>{for(const cx of[27,81]){b.strokeStyle=INST.soft;b.lineWidth=1;for(let a=-40;a<=40;a+=10){const q=(a-90)*DEG,r0=a%20?26:24.6;b.globalAlpha=a%20?.5:.95;b.beginPath();b.moveTo(cx+Math.cos(q)*r0,33+Math.sin(q)*r0);b.lineTo(cx+Math.cos(q)*28.4,33+Math.sin(q)*28.4);b.stroke()}b.globalAlpha=1}b.fillStyle=INST.hair;b.fillRect(54,8,1,50)});
    const one=(cx,a,tone,side)=>{const m=Math.abs(a),col=[INST.ink,INST.amber,INST.red][tone];g.save();g.translate(cx,34);g.rotate(side?a*DEG:-a*DEG);g.fillStyle=col;
      if(side){g.fillRect(-9,-4,18,8);g.fillRect(-7,-11,14,7.4);g.fillStyle=INST.well;g.fillRect(-5.4,-9.6,10.8,4.4);g.fillStyle=col;g.fillRect(-12.6,-1,5,10);g.fillRect(7.6,-1,5,10)}
      else{g.beginPath();g.moveTo(-17,-3.4);g.lineTo(-5,-3.8);g.lineTo(-3.4,-10.6);g.lineTo(4.6,-10.6);g.lineTo(8.2,-3.8);g.lineTo(17,-3);g.lineTo(17,3.4);g.lineTo(-17,3.4);g.closePath();g.fill();g.beginPath();g.arc(-10.4,4.4,4.9,0,7);g.arc(10.8,4.4,4.9,0,7);g.fill();g.fillStyle=INST.well;g.beginPath();g.arc(-10.4,4.4,1.7,0,7);g.arc(10.8,4.4,1.7,0,7);g.fill()}
      g.restore();const q=((side?a:-a)-90)*DEG;g.fillStyle=col===INST.ink?INST.amber:col;g.save();g.translate(cx+Math.cos(q)*23.4,33+Math.sin(q)*23.4);g.rotate(q+PI/2);g.beginPath();g.moveTo(0,-1.4);g.lineTo(2.8,3.4);g.lineTo(-2.8,3.4);g.closePath();g.fill();g.restore();
      g.fillStyle=col;g.font=this.type(12.5,650);g.textAlign='center';g.fillText(Math.round(m)+'°',cx+1.4,60.5);g.textAlign='left'};one(27,pitch,tone[0],false);one(81,roll,tone[1],true)},

  /* compass, height above the sea, and the way to wherever you're supposed to be going. t is {to: bearing, far: meters} */
  nav(c,head,feet,t,pin){const near=a=>Math.round(a*115);if(this.same(c,near(head)+' '+feet+' '+(t?near(t.to)+' '+this.far(t.far):'')+' '+(pin!=null?near(pin):'')))return;const H=t?54:36,g=this.fit(c,88,H,b=>{b.fillStyle=INST.hair;b.fillRect(0,20,88,1);if(t)b.fillRect(0,37.5,88,1)}),deg=head/DEG,px=88/110,norm=a=>((a%360)+540)%360-180;g.save();g.beginPath();g.rect(2,0,84,20);g.clip();g.textAlign='center';
    for(let a=0;a<360;a+=15){const d=norm(a-deg);if(Math.abs(d)>64)continue;const x=44+d*px,k=1-Math.abs(d)/80;g.globalAlpha=k;if(a%45){g.fillStyle=INST.soft;g.fillRect(x-.5,a%30?14:12.6,1,a%30?3:4.4)}else{g.fillStyle=a%90?INST.soft:INST.ink;g.font=this.type(a%90?9:11.5,700);g.fillText(['N','NE','E','SE','S','SW','W','NW'][a/45],x,16.4)}}g.globalAlpha=1;if(pin!=null){const x=44+clamp(norm(pin/DEG-deg),-50,50)*px;g.fillStyle=INST.ink;g.beginPath();g.arc(x,17.4,2,0,7);g.fill()}
    if(t){const d=clamp(norm(t.to/DEG-deg),-50,50);g.fillStyle=INST.teal;g.beginPath();const x=44+d*px;g.moveTo(x,19.6);g.lineTo(x-3.4,14.4);g.lineTo(x+3.4,14.4);g.closePath();g.fill()}g.restore();g.fillStyle=INST.amber;g.beginPath();g.moveTo(44,5.6);g.lineTo(41.2,1);g.lineTo(46.8,1);g.closePath();g.fill();
    g.textAlign='left';g.fillStyle=INST.soft;g.beginPath();g.moveTo(6,32.4);g.lineTo(10.4,25);g.lineTo(12.6,28.2);g.lineTo(14.2,26);g.lineTo(18,32.4);g.closePath();g.fill();g.fillStyle=INST.ink;g.font=this.type(12,650);g.fillText(feet.toLocaleString('en-US')+' ft',22,33);
    if(t){const d=norm(t.to/DEG-deg)*DEG;g.save();g.translate(12,46);g.rotate(d);g.fillStyle=INST.amber;g.beginPath();g.moveTo(0,-5.6);g.lineTo(4.4,4.4);g.lineTo(0,2.2);g.lineTo(-4.4,4.4);g.closePath();g.fill();g.restore();g.fillStyle=INST.amber;g.font=this.type(12.5,700);g.fillText(this.far(t.far),22,50.4)}},
  far(m){const ft=m*3.28084;return ft<1000?Math.round(ft/10)*10+' ft':(ft/5280).toFixed(ft<5280*9.95?2:1)+' mi'}
};
