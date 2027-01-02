/* Your phone as the controls. The game on a computer shows a code, the phone's camera reads it, and the phone turns into the pedals, the steering and the buttons. The phone's half is a small page of its own, ../steer/index.html, and link.js is what connects them.
   What the phone sends goes in the same place a thumb on the glass would (Hands.feet, Hands.wheel), so the truck drives exactly the way it does when you play on a phone, and every rule about the pedals still holds.
   The buttons on the phone are whatever buttons the game has up right now. Add one to items() in controls.js and it's on the phone too.
   In a menu the phone gets arrows, OK and Back. Those go in as a pretend controller (pad.js), which already knows how to get around every screen.
   If the phone goes quiet the truck's feet come off the pedals within a third of a second, and if it's gone the game pauses.
   Nothing here runs until somebody asks for it. */
"use strict";
const Phone={code:'',wait:null,p:null,gp:null,at:'',heard:0,down:false,held:null,t:0,was:'',box:null,
  get can(){return SITE&&!!window.RTCPeerConnection&&!!window.WebSocket&&!matchMedia('(pointer:coarse)').matches},
  // the phone's page sits beside the game's folder, not in it. The game keeps its own pages on the phone, and would answer for this one
  get url(){return new URL('../steer/',location.href.split(/[?#]/)[0]).href},

  /* ---------- finding each other ---------- */
  // the same code every time on this computer, so a phone that's been here before only has to open the page again
  mine(anew){if(!anew)try{const c=localStorage.getItem('pal-phone');if(Link.good(c||''))return c}catch{}const c=Link.code();try{localStorage.setItem('pal-phone',c)}catch{}return c},
  listen(anew){if(this.wait&&!anew)return;this.wait?.stop();this.code=this.mine(anew);this.at='';this.wait=Link.host(this.code,{peer:p=>this.meet(p),state:s=>{this.at=s;this.draw()}});this.draw()},
  hush(){this.wait?.stop();this.wait=null;this.at=''},
  meet(p){if(this.p){const o=this.p;o.on={};o.end()}this.hush();this.p=p;this.was='';this.heard=0;p.on={fast:o=>this.feel(o),say:o=>this.told(o),gone:()=>this.lost()};clearInterval(this.t);this.t=setInterval(()=>this.tick(),100);Hands.use(false);this.tick();this.draw();App.tip('Your phone’s the controls now.')},
  // it went to sleep, or walked out of range. Nobody's driving, so stop the clock, and leave the door open
  lost(){this.drop();if(App.mode==='drive'){App.pause(true);App.tip('Lost the phone. Wake it up and it’ll come back by itself.')}this.listen();clearTimeout(this.tired);this.tired=setTimeout(()=>{if(!this.p&&!this.box)this.hush()},12e5)},
  drop(){clearInterval(this.t);this.p=null;this.rest();this.let_();this.pretend(false);this.draw()},
  quit(){const p=this.p;if(p){p.on={};p.end()}this.drop();this.hush();this.draw()},

  /* ---------- what it says ---------- */
  num:(v,lo,hi)=>typeof v==='number'&&v===v?clamp(v,lo,hi):0,
  // g gas, b brake, w how far the wheel's over: -1 is all the way right, the same as Hands.wheel
  feel(o){this.heard=performance.now();if(App.mode!=='drive'){this.rest();return}const H=Hands,b=this.num(o.b,0,1);if(b>0&&!this.down)H.again=true;this.down=b>0;H.feet.go=this.num(o.g,0,1);H.feet.stop=b;H.wheel=this.num(o.w,-1,1);this.on=true},
  rest(){if(!this.on)return;this.on=this.down=false;Hands.feet.go=Hands.feet.stop=Hands.wheel=0},
  told(o){const go=App.mode==='drive';if(o.t==='btn')o.d?this.push(o.i,o.k):this.let_(o.i);
    else if(o.t==='look'&&go){const x=this.num(o.x,-3,3),y=this.num(o.y,-3,3);if(App.walking){Foot.yaw-=x*2.2;Foot.pitch=clamp(Foot.pitch-y*1.8,-1.45,1.45)}else{const C=App.C,seat=C.mode===1||App.flight;C.idle=0;C.yaw-=x*2.6;C.pitch=clamp(C.pitch+y*2,seat?-1.2:-.12,1.4)}}
    else if(o.t==='ahead'&&go&&!App.walking)App.act.ahead();
    else if(o.t==='nav'&&this.gp&&Number.isInteger(o.i)&&this.gp.buttons[o.i])this.nav(o.i,!!o.d)
    else if(o.t==='pause'){if(go)App.pause(true);else if(App.mode==='pause'&&!Pad.up_($('gfx')))App.pause(false)}},
  // a quick tap can be down and up again between two frames, and then the menu never sees it. So it stays down until it's been noticed
  nav(i,d){const b=this.gp.buttons[i],n=b.n=(b.n||0)+1;if(d){b.pressed=true;b.value=1;Pad.start();return}let k=0;const up=()=>{if(b.n!==n)return;if(!Pad.was[i]&&k++<60){requestAnimationFrame(up);return}b.pressed=false;b.value=0};up()},
  // a button has to still be there, and still be the same one, by the time the press gets here
  push(i,k){this.let_();if(App.mode!=='drive')return;if(i==='foot'||i==='in'){if(!App.walking)return;this.held=i;if(i==='foot')Foot.press();else{Hands.tick();Foot.in_()}return}
    const q=Number.isInteger(i)&&Hands.btns[i];if(!q||q.o.key!==k||q.b.hidden)return;const o=q.o;this.held=i;Hands.tick();if(o.latch)Hands.reelDown(o.latch);else if(o.hold){Hands.cut=1;Hands.sync()}else o.tap();this.tick()},
  let_(i){const h=this.held;if(h==null||i!=null&&i!==h)return;this.held=null;if(h==='foot'){Foot.let();return}const o=Hands.btns[h]?.o;if(o?.latch)Hands.reelUp(o.latch);else if(o?.hold){Hands.cut=0;Hands.sync()}this.tick()},

  /* ---------- what it gets told ---------- */
  // ten times a second, and only if something's different
  tick(){const p=this.p;if(!p)return;if(this.on&&performance.now()-this.heard>300)this.rest();
    const go=App.mode==='drive',menu=!go||!!Pad.root()||!!Pad.panel();this.pretend(menu);const f=this.face(go,menu),s=JSON.stringify(f);if(s!==this.was&&p.say(f))this.was=s;if(go)p.fast({m:String(Math.round(+$('mph').textContent||0)),r:$('gear').textContent});if(this.box)this.lag()},
  face(go,menu){const f={t:'face',go,menu,walk:!!App.walking,pause:App.mode==='pause',b:[]};if(!go)return f;const H=Hands,u=App.sim?.units[0];
    if(App.walking){const U=Foot.ui;if(U&&!U.go.hidden)f.b.push({i:'foot',n:U.label.textContent,s:'r',c:1,g:'boot'});if(U&&!U.back.hidden)f.b.push({i:'in',n:'Get in',s:'r',g:'cab'})}
    H.btns.forEach(({b,o},i)=>{if(b.parentElement?.id!=='tools'||b.hidden||o.key==='Esc'||o.key==='`')return;const n=o.name(),g=typeof o.icon==='function'?o.icon():o.icon;f.b.push({i,k:o.key,n:o.short||n,f:n,s:o.side,g,...(o.on?{on:!!o.on()}:{}),...((typeof o.cta==='function'?o.cta():o.cta)?{c:1}:{}),...(o.latch||o.hold?{h:1}:{})})});
    for(const q of f.b)q.d=this.draws(q.g);
    f.brake=App.walking?'Back':u?.reverse?'Backing up':H.ready&&!H.feet.stop?'Back up':'Brake';f.gas=App.walking?'Walk':'Gas';return f},
  // the pictures on the buttons, as a list of shapes and numbers and not as a piece of a page
  pics:{},draws(k){return this.pics[k]??=(()=>{const s=Hands.svg(k);return[...s.children].map(e=>[e.tagName,Object.fromEntries([...e.attributes].map(a=>[a.name,a.value]))])})()},
  // arrows, OK and Back, while there's a menu to use them on
  pretend(on){if(on){this.gp??={id:'Phone',index:90,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};return}if(!this.gp)return;if(Pad.on&&Pad.kind==='ph')Pad.leave();this.gp=null},

  /* ---------- the panel with the code on it ---------- */
  row(){return this.can?el('div',{class:'ln'},el('span',{textContent:'Phone as the controls'}),el('button',{type:'button',id:'phoneb',textContent:this.p?'Connected':'Set it up',on:{click:()=>this.show()}})):null},
  show(){if(this.box)return;const from=document.activeElement,shut=()=>{this.box?.remove();this.box=null;if(!this.p)this.hush();from?.focus?.()};
    this.box=el('div',{class:'veil phone',style:'z-index:9',on:{click:e=>{if(e.target===this.box)shut()},keydown:e=>{if(e.key==='Escape'){e.stopPropagation();shut()}}}},el('section',{class:'panel',role:'dialog','aria-labelledby':'phoneh'},el('h2',{id:'phoneh',textContent:'Drive with your phone'}),el('div',{class:'phb'}),el('div',{class:'row',style:'justify-content:flex-end'},el('button',{type:'button',class:'phx',on:{click:()=>{if(this.p){this.quit();shut()}else this.listen(true)}}}),el('button',{type:'button',class:'cta',textContent:'Done',on:{click:shut}}))));
    document.body.append(this.box);if(!this.p)this.listen();this.draw();this.box.querySelector('.cta').focus()},
  draw(){const B=this.box;if(!B)return;const b=B.querySelector('.phb'),x=B.querySelector('.phx'),say=t=>el('p',{class:'say',textContent:t});x.textContent=this.p?'Stop using it':'New code';
    if(this.p){b.replaceChildren(el('p',{textContent:'Your phone’s connected. Put it in both hands, sideways, and go drive.'}),el('p',{class:'say',id:'phlag',role:'status'}));this.lag();return}
    const u=this.url+'#'+this.code,short=this.url.replace(/^https?:\/\//,'').replace(/\/$/,'');b.replaceChildren(el('div',{class:'phq'},this.qr(u),el('div',{},el('p',{textContent:'Point your phone’s camera at this and tap the link that comes up.'}),el('p',{class:'say'},'Or open ',el('b',{textContent:short}),' on it and type ',el('b',{class:'phc',textContent:this.code.slice(0,4)+' '+this.code.slice(4)})),say('The phone and the computer need to be on the same Wi-Fi.'))),
      el('p',{class:'say',role:'status',textContent:{room:'Waiting for your phone.',knock:'Found it. Connecting.',offline:'Can’t get online right now. It keeps trying.'}[this.at]||'Getting ready.'}))},
  lag(){const e=this.box?.querySelector('#phlag'),l=this.p?.lag();if(!e)return;const t=l?`Delay, there and back: usually ${Math.round(l.mid)} milliseconds, ${Math.round(l.bad)} at the slow end.`:'Timing it.';if(e.textContent!==t)e.textContent=t},

  /* ---------- the square code ----------
     Always the same size, 33 dots across, which holds 78 letters of a web address and can be read with a little of it smudged (version 4, level L) */
  qr(text){const m=this.dots(text),n=m.length,c=el('canvas',{class:'qr',width:(n+8)*8,height:(n+8)*8,role:'img','aria-label':'Code for your phone’s camera'}),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#14181a';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])g.fillRect((x+4)*8,(y+4)*8,8,8);return c},
  dots(text){const N=33,by=[...new TextEncoder().encode(text)];if(by.length>78)throw Error('too long for the code');const bits=[],put=(v,n)=>{while(n--)bits.push(v>>n&1)};put(4,4);put(by.length,8);for(const b of by)put(b,8);put(0,Math.min(4,640-bits.length));while(bits.length%8)bits.push(0);for(let i=0;bits.length<640;i++)put(i%2?17:236,8);
    // twenty more bytes, so it can work out what a smudge was covering
    const data=Array.from({length:80},(_,i)=>parseInt(bits.slice(i*8,i*8+8).join(''),2)),E=[],L=[];for(let i=0,x=1;i<255;i++){E[i]=x;L[x]=i;x<<=1;if(x>255)x^=285}const mul=(a,b)=>a&&b?E[(L[a]+L[b])%255]:0;let gen=[1];for(let i=0;i<20;i++){const q=[...gen,0];for(let k=0;k<gen.length;k++)q[k+1]^=mul(gen[k],E[i]);gen=q}
    const rem=[...data,...Array(20).fill(0)];for(let i=0;i<80;i++){const k=rem[i];if(k)for(let j=0;j<21;j++)rem[i+j]^=mul(gen[j],k)}for(const b of rem.slice(80))put(b,8);
    // the parts that are the same on every one: three big corners, a small one, and the dotted lines
    const M=Array.from({length:N},()=>Array(N).fill(0)),F=M.map(r=>r.map(()=>false)),set=(x,y,v)=>{if(x>=0&&y>=0&&x<N&&y<N){M[y][x]=v?1:0;F[y][x]=true}};for(const[cx,cy]of[[3,3],[N-4,3],[3,N-4]])for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d<4)}for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(26+x,26+y,Math.max(Math.abs(x),Math.abs(y))!==1);for(let i=8;i<N-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}
    const label=k=>{let v=8|k,r=v<<10;for(let i=4;i>=0;i--)if(r>>(i+10)&1)r^=1335<<i;const f=(v<<10|r)^21522,at=i=>f>>i&1;for(let i=0;i<6;i++)set(8,i,at(i));set(8,7,at(6));set(8,8,at(7));set(7,8,at(8));for(let i=9;i<15;i++)set(14-i,8,at(i));for(let i=0;i<8;i++)set(N-1-i,8,at(i));for(let i=8;i<15;i++)set(8,N-15+i,at(i));set(8,N-8,1)};label(0);
    let i=0;for(let r=N-1;r>0;r-=2){if(r===6)r=5;for(let k=0;k<N;k++)for(let j=0;j<2;j++){const x=r-j,y=(r+1&2)?k:N-1-k;if(!F[y][x])M[y][x]=bits[i++]||0}}
    // eight ways to flip some of the dots, and the one with the fewest big blank patches is the easiest to read
    const WAYS=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+(y>>1))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2],flip=w=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!F[y][x]&&!w(x,y))M[y][x]^=1};
    let best=0,low=1e9;WAYS.forEach((w,k)=>{flip(w);label(k);let n=0;for(let a=0;a<N;a++)for(const g of[q=>M[a][q],q=>M[q][a]])for(let b=1,run=1;b<=N;b++)if(b<N&&g(b)===g(b-1))run++;else{if(run>4)n+=run-2;run=1}for(let y=1;y<N;y++)for(let x=1;x<N;x++)if(M[y][x]===M[y-1][x]&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x-1])n+=3;if(n<low){low=n;best=k}flip(w)});flip(WAYS[best]);label(best);return M}
};
