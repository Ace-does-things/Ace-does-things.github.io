/* Worlds from a seed. Same map and seed, same mountain, every time. No drawing in here either.
   The land is a mesh of loose triangles 25 cm across. Physics feels a 12.5 cm copy of those same triangles, so what you see is what the tire touches. */
"use strict";
const MAP=256,CELL=.25,GN=MAP/CELL,GW=GN+1,FN=GN*2,FW=FN+1,FC=CELL/2,HALF=MAP/2;
const ROCK=0,DIRT=1,SAND=2,DUFF=3,MUD=4,SNOW=5,WOODS=6,GRAVEL=7,CONCRETE=8,ICE=9,GRASS=10; // GRASS drives like dirt with a little less bite
SURF[GRASS]={name:'grass',mu:.64,rr:.045};for(const k in TREAD)TREAD[k][GRASS]=TREAD[k][DUFF];BELT.mu[GRASS]=1.2;BELT.rr[GRASS]=.047; // and the same for a track, or it locks up solid on the first green spot
const MAPS={
  open:{name:'Open country',tag:'It never runs out. Pick a direction',peak:0,big:true,open:true},
  forest:{name:'Forest roads',tag:'Two kilometers of logging country, and a blank map',peak:0,big:true},
  burn:{name:'Burned hills',tag:'Two kilometers of last summer’s fire, and the green it missed',peak:0,big:true},
  granite:{name:'High granite',tag:'Slabs, ledges and gold larches. Hardly a road in it',peak:0,big:true},
  idaho:{name:'North Idaho',tag:'Meadow, creek, pines and granite',peak:46},
  red:{name:'Red rock',tag:'Ledges, slickrock and sand',peak:44},
  snow:{name:'Snow pass',tag:'Low grip, deep drifts',peak:27},
  yard:{name:'Test yard',tag:'Ramp, ledges, twister and hills',peak:0}};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0},rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const smooth=(a,b,x)=>{x=x<=a?0:x>=b?1:(x-a)/(b-a);return x*x*(3-2*x)};
const WORDS=['Cedar','Tamarack','Granite','Lookout','Copper','Hemlock','Badger','Larkspur','Kettle','Juniper','Saddle','Thunder','Miner','Cutthroat','Ponderosa','Blackwell','Elkhorn','Sagebrush','Hoodoo','Whiskey'],ENDS=['Ridge','Knob','Point','Butte','Mountain','Hump','Peak','Dome'];

const NX=new Float64Array([1,-1,1,-1,.7,.7,-.7,-.7]),NY=new Float64Array([.7,.7,-.7,-.7,1,-1,1,-1]);
// what a word turns into, without raising the whole mountain to find out
const nameOf=(map,r)=>map==='yard'?'Test yard':map==='open'?WORDS[Math.floor(r()*WORDS.length)]+[' Country',' Range',' Country'][Math.floor(r()*3)]:map==='granite'?WORDS[Math.floor(r()*WORDS.length)]+[' Basin',' Crags',' Divide',' Basin',' Lakes'][Math.floor(r()*5)]:map==='forest'||map==='burn'?WORDS[Math.floor(r()*WORDS.length)]+[' Creek',' Creek',' Creek',' Fork',' Gulch'][Math.floor(r()*5)]:WORDS[Math.floor(r()*WORDS.length)]+' '+ENDS[Math.floor(r()*ENDS.length)],placeName=(map,seed)=>nameOf(map,rng(hash(String(seed)+'|'+map)));
class World{
  constructor(map,seed){this.map=MAPS[map]?map:'idaho';this.seed=String(seed);const r=rng(hash(this.seed+'|'+this.map));this.R=r;this.name=nameOf(this.map,r);
    const p=new Uint8Array(512),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)p[i]=a[i&255];this.p=p;
    this.h=new Float32Array(GW*GW);this.surf=new Uint8Array(GW*GW);this.shade=new Uint8Array(GW*GW).fill(128);this.jx=new Float32Array(GW*GW);this.jz=new Float32Array(GW*GW);this.f=new Float32Array(FW*FW);
    this.gx=0;this.gz=0;this.top=1e6;this.water=null;this.half=HALF;this.size=MAP;this.trees=[];this.plants=[];this.spots=[];this.route=[];this.grid=new Map();this.builds=[]}
  // some places only want the noise it rolls, and not 30 MB of empty land to go with it
  noiseOnly(){for(const k of['h','surf','shade','jx','jz','f'])this[k]=null;return this}
  n(x,y){const p=this.p,X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=X&255,b=Y&255,U=u*u*u*(u*(u*6-15)+10),V=v*v*v*(v*(v*6-15)+10),A=p[a]+b,B=p[a+1&255]+b,h0=p[A&511]&7,h1=p[B&511]&7,h2=p[A+1&511]&7,h3=p[B+1&511]&7,u1=u-1,v1=v-1,l0=NX[h0]*u+NY[h0]*v,l2=NX[h2]*u+NY[h2]*v1,m=l0+U*(NX[h1]*u1+NY[h1]*v-l0);return m+V*(l2+U*(NX[h3]*u1+NY[h3]*v1-l2)-m)}
  fbm(x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=a*this.n(x+i*17.3,y-i*9.1);t+=a;a*=.5;x*=2.03;y*=2.03}return s/t}
  ridge(x,y,o){let s=0,a=1,t=0;for(let i=0;i<o;i++){const q=1-Math.abs(this.n(x+i*31.7,y+i*11.9))*1.75;s+=a*q*q;t+=a;a*=.5;x*=2.1;y*=2.1}return s/t}

  /* ---------- what physics asks ---------- */
  ground(x,z){let u=(x+HALF)/FC,v=(z+HALF)/FC;u=u<0?0:u>FN-.001?FN-.001:u;v=v<0?0:v>FN-.001?FN-.001:v;const i=u|0,j=v|0,a=u-i,b=v-j,k=i+j*FW,f=this.f,h0=f[k],h1=f[k+1],h2=f[k+FW],h3=f[k+FW+1],p=h1-h0,q=h3-h2;this.gx=(p+(q-p)*b)/FC;const l=h0+p*a,m=h2+q*a;this.gz=(m-l)/FC;return l+(m-l)*b}
  surface(x,z){const i=clamp(Math.round((x+HALF)/CELL),0,GN),j=clamp(Math.round((z+HALF)/CELL),0,GN);return this.surf[i+j*GW]}
  level(){return this.water??-1e9} // how high the water stands at a spot
  isWater(x,z){return this.water!=null&&this.ground(x,z)<this.water}
  treesNear(x,z,r){const o=[];for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const c=this.grid.get(i+','+j);if(c)for(const t of c)if(!t.down&&Math.hypot(t.x-x,t.z-z)<r)o.push(t)}if(this.posts)for(const t of this.posts)if(Math.hypot(t.x-x,t.z-z)<r)o.push(t);return o}

  /* ---------- the long shape of the land, usable past the edge of the map for scenery ---------- */
  macro(x,z){const m=this.map,s=this.sum,wx=x+24*this.n(x*.0115,z*.0115+5)+6*this.n(x*.03,z*.03+5),wz=z+22*this.n(x*.0115+40,z*.0115)+6*this.n(x*.03+40,z*.03),d=Math.hypot((wx-s.x)*this.sx,wz-s.z),P=MAPS[m].peak,u=clamp(1-d/168,0,1),up=smooth(-92,-46,z+7*this.n(x*.03,3.3));
    let h=P*Math.pow(u,1.32);const rough=clamp(h/P*2.2,0,1);
    if(m==='red'){h+=rough*4.2*this.fbm(x*.022,z*.022,3)+rough*1.8*(this.ridge(x*.045,z*.045,2)-.5)}
    else{h+=rough*(m==='snow'?3.2:6)*this.fbm(x*.021,z*.021,3)+rough*(m==='snow'?1.6:3.4)*(this.ridge(x*.034+9,z*.034,3)-.5)}
    h=h*up+(1-up)*.25;h+=.9*this.fbm(x*.03+70,z*.03,2)*(1-rough*.5)+.6;return h}
  *make(){
    const m=this.map,r=this.R;this.sum={x:(r()-.5)*64,z:52+r()*22};this.sx=.82+r()*.36;this.start={x:(r()-.5)*50,z:-106,yaw:0};
    if(m==='yard'){yield*this.yard()}else{yield*this.land();yield*this.rocks()}
    yield .53;if(m!=='yard')yield*this.line();yield .7;this.growAO();yield .78;yield*this.fine();yield .92;this.life();this.places();this.top=this.max+.5;yield 1}

  *land(){
    const m=this.map,h=this.h,S=this.surf,r=this.R,creek=m==='idaho'?-64+r()*8:null,cw=r()*50;this.creekAt=x=>creek==null?1e9:creek+9*Math.sin(x*.035+cw)+4*this.n(x*.05,8.8);if(creek!=null)this.water=.12;
    for(let j=0;j<GW;j++){for(let i=0;i<GW;i++){const k=i+j*GW,edge=i===0||j===0||i===GN||j===GN,jx=edge?0:(r()-.5)*.62*CELL,jz=edge?0:(r()-.5)*.62*CELL;this.jx[k]=jx;this.jz[k]=jz;const x=i*CELL-HALF+jx,z=j*CELL-HALF+jz;
        let y=this.macro(x,z),s=GRASS;const near=smooth(8,20,Math.hypot(x-this.start.x,z-this.start.z)),pk=Math.hypot(x-this.sum.x,z-this.sum.z),hill=smooth(3,12,y);
        if(m==='red'){
          // cliff bands with gaps in them, then small ledges, then smooth slickrock
          const cl=smooth(-.12,.28,this.n(x*.026+3,z*.026))*hill*smooth(7,20,pk),lg=smooth(-.05,.3,this.n(x*.043,z*.043+50))*hill;
          if(cl>0){const st=4.6,f=y/st+.12*this.n(x*.06,z*.06),b=Math.floor(f),u=f-b;y+=cl*((b+smooth(.7,.97,u)*.86+u*.14-.12*this.n(x*.06,z*.06))*st-y)*.55}
          const dome=smooth(.0,.3,this.n(x*.02+80,z*.02))*hill;if(dome>0)y+=dome*1.9*Math.abs(this.n(x*.07,z*.07+7));
          if(lg>0){const st=.5+.16*this.n(x*.02,z*.02+30),w=.35*this.n(x*.11,z*.11),f=y/st+w,b=Math.floor(f),u=f-b;y+=lg*((b+smooth(.62,.93,u)-w)*st-y)*.9}
          const slope=this.n(x*.055+20,z*.055),edgy=y+5*this.n(x*.028+90,z*.028)+1.6*this.n(x*.11,z*.11),sand=edgy<5.5?smooth(-.2,.15,slope)+(1-smooth(2.5,8,edgy)):smooth(.32,.5,slope);s=sand>.55&&lg<.55&&cl<.5?SAND:ROCK;if(s===SAND)y+=.045*Math.sin(x*1.9+z*.7+4*this.n(x*.2,z*.2))*(1-lg);if(s===SAND&&y>5&&sand<.8)s=GRAVEL}
        else{
          const out=smooth(.02,.3,this.n(x*.03+60,z*.03)+.16*smooth(12,40,y)-(m==='snow'?.1:.04))*hill*smooth(4,10,pk);
          if(out>0){const st=1.15+.5*this.n(x*.02,z*.02+30),w=.45*this.n(x*.08,z*.08),f=y/st+w,b=Math.floor(f),u=f-b;y+=out*((b+smooth(.55,.95,u)*.8+u*.2-w)*st-y)*.8}
          const g=this.n(x*.038,z*.038+20)+.3*this.n(x*.17,z*.17),hi=y+7*this.n(x*.03+15,z*.03)+2*this.n(x*.13,z*.13);s=out>.6?ROCK:out>.38?GRAVEL:hi>33?(g>.2?ROCK:GRAVEL):hi>11?(g>.2?DIRT:DUFF):g>.2?DIRT:GRASS;
          y+=(.055*this.n(x*.5,z*.5)+.03*this.n(x*1.3,z*1.3))*(1-out);if(m==='idaho'&&hi>35&&this.n(x*.06+44,z*.06)+.3*this.n(x*.2,z*.2)>.16-.012*(hi-35))s=SNOW;
          if(m==='snow'){const wind=this.n(x*.045+7,z*.045)+.12*smooth(10,24,y);if(s!==ROCK||wind<.05){if(wind<.3||y<6){const drift=.34*(1-smooth(-.4,.2,wind));y+=drift;s=SNOW}}}
          if(creek!=null){const c=this.creekAt(x),d=Math.abs(z-c),w=3.4+1.1*this.n(x*.09,2.2);if(d<w+11){const bed=-.34+.1*this.n(x*.3,z*.3),bank=smooth(w-1.4,w+10.5,d);y=bed+(Math.max(y,.42)-bed)*bank;if(d<w+.4)s=GRAVEL;else if(d<w+2.4)s=this.n(x*.12,z*.12)>.05?MUD:DIRT}else if(y<.42)y=.42}}
        // a gentle pad to start on, and room to park at the top
        if(near<1){const f=this.padH??=this.macro(this.start.x,this.start.z);y=f+(y-f)*near;if(near<.6&&m!=='red'&&m!=='snow')s=this.n(x*.3,z*.3)>0?DIRT:GRASS}
        if(pk<9){const f=this.sumH??=Math.max(this.macro(this.sum.x,this.sum.z),MAPS[m].peak*.93),q=smooth(3.5,9,pk);y=f+(y-f)*q}
        h[k]=y;S[k]=s}if(j%64===0)yield .02+.33*j/GW}}

  /* boulders: chunky blocks cut by flat planes, dropped on the hill */
  stamp(cx,cz,r,ht,flat=.3,surf=ROCK){const R=this.R,h=this.h,ci=(cx+HALF)/CELL,cj=(cz+HALF)/CELL,q=Math.ceil(r*1.35/CELL),i0=Math.max(1,Math.floor(ci-q)),i1=Math.min(GN-1,Math.ceil(ci+q)),j0=Math.max(1,Math.floor(cj-q)),j1=Math.min(GN-1,Math.ceil(cj+q));if(i0>=i1||j0>=j1)return;
    const K=5+Math.floor(R()*3),a0=R()*6.28,side=[],tops=[],str=.72+R()*.5;for(let k=0;k<K;k++){const a=a0+(k+(R()-.5)*.5)/K*6.283,st=1.5+R()*2.4;side.push([Math.cos(a),Math.sin(a)*str,r*(.74+R()*.3),st])}for(let k=0;k<3;k++)tops.push([(R()-.5)*2*flat,(R()-.5)*2*flat,ht*(.82+R()*.22)]);
    const base=h[Math.round(ci)+Math.round(cj)*GW]-r*.1,tone=60+Math.floor(R()*150);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=i+j*GW,dx=i*CELL-HALF+this.jx[k]-cx,dz=j*CELL-HALF+this.jz[k]-cz;let v=1e9;for(const t of tops)v=Math.min(v,t[2]+t[0]*dx+t[1]*dz);for(const p of side)v=Math.min(v,(p[2]-dx*p[0]-dz*p[1])*p[3]);if(v>0&&base+v>h[k]){h[k]=base+v;this.surf[k]=surf;this.shade[k]=tone}}}
  *rocks(){const R=this.R,m=this.map,N=m==='red'?1500:m==='snow'?900:1500;this.garden={x:0,z:0};
    // the boulder garden sits part way up, off to one side
    const a=(R()-.5)*1.5,q=.38+R()*.2;this.garden={x:clamp(lerp(this.sum.x,this.start.x,q)+Math.sin(a)*42,-95,95),z:lerp(this.sum.z,this.start.z,q)};
    for(let i=0;i<(m==='snow'?14:26);i++){const x=(R()-.5)*230,z=-50+R()*165;if(Math.hypot(x-this.sum.x,z-this.sum.z)<12)continue;this.stamp(x,z,3+R()*4.5,.5+R()*1.3,.12)}
    for(let i=0;i<N;i++){const x=(R()-.5)*244,z=(R()-.5)*244,d=this.n(x*.04+11,z*.04)+.22*smooth(-60,0,z);if(d<.05+R()*.22&&R()<.86)continue;if(Math.hypot(x-this.start.x,z-this.start.z)<13||Math.hypot(x-this.sum.x,z-this.sum.z)<7||Math.abs(z-this.creekAt(x))<2)continue;const u=R(),r=.2+1.55*u*u*u*u+.25*u;this.stamp(x,z,r,r*(.55+R()*.5));if(i%300===0)yield .38+.08*i/N}
    for(let i=0;i<150;i++){const t=R()*6.28,d=Math.sqrt(R())*15,x=this.garden.x+Math.cos(t)*d*1.25,z=this.garden.z+Math.sin(t)*d,r=.32+R()*R()*.85;this.stamp(x,z,r,r*(.6+R()*.4))}
    if(m==='idaho')for(let i=0;i<40;i++){const x=(R()-.5)*240,z=this.creekAt(x)+(R()-.5)*8;const r=.18+R()*.4;this.stamp(x,z,r,r*.7)}yield .5}

  /* ---------- prove there is a way up ----------
     Find the cheapest line from the start to the top on a 1 m grid, counting steepness against the grip there, side slope and steps.
     Then grade that one line: cap how steep it gets and how tall its ledges are. The rest of the mountain stays as rough as it came out. */
  solve(){const n=MAP,W=n+1,H=new Float32Array(W*W),st=new Float32Array(W*W),mu=new Float32Array(W*W),ss=this.start,sm=this.sum,h=this.h,S=this.surf;
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){let s=0,lo=1e9,hi=-1e9,g=0;const ci=clamp(i*4,3,GN-3),cj=clamp(j*4,3,GN-3);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const y=h[ci+a+(cj+b)*GW];s+=y;if(a*a+b*b<=5){if(y<lo)lo=y;if(y>hi)hi=y}}for(const a of[-2,0,2])for(const b of[-2,0,2])g+=SURF[S[ci+a+(cj+b)*GW]].mu;const k=i+j*W;H[k]=s/49;st[k]=hi-lo;mu[k]=g/9}
    const cost=new Float64Array(W*W).fill(1e9),from=new Int32Array(W*W).fill(-1),heap=[],push=(c,k)=>{let i=heap.length;heap.push(0);while(i){const p=i-1>>1;if(heap[p][0]<=c)break;heap[i]=heap[p];i=p}heap[i]=[c,k]},pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let l=2*i+1;if(l>=heap.length)break;if(l+1<heap.length&&heap[l+1][0]<heap[l][0])l++;if(heap[l][0]>=e[0])break;heap[i]=heap[l];i=l}heap[i]=e}return t};
    const id=(x,z)=>Math.round(x+HALF)+Math.round(z+HALF)*W,s0=id(ss.x,ss.z+4),s1=id(sm.x,sm.z);cost[s0]=0;push(0,s0);
    while(heap.length){const[c,k]=pop();if(c>cost[k])continue;if(k===s1)break;const i=k%W,j=k/W|0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const x=i+a,y=j+b;if(x<6||y<6||x>n-6||y>n-6)continue;const q=x+y*W,d=a&&b?1.4142:1,gr=(H[q]-H[k])/d,rel=Math.abs(gr)/(mu[q]*.72),sl=Math.hypot(H[q+1]-H[q-1],H[q+W]-H[q-W])/2,side=Math.max(0,sl-Math.abs(gr)),step=Math.max(0,st[q]-sl*1.15);
        const e=c+d*(1+3*rel*rel*rel*rel+25*Math.max(0,rel-.9)+(side/.36)**4+(step/.34)**3+(mu[q]<.45&&this.map!=='snow'?1.2:0));if(e<cost[q]){cost[q]=e;from[q]=k;push(e,q)}}}
    const path=[];for(let k=s1;k>=0;k=from[k])path.push(k);path.reverse();const N=path.length,xy=path.map(k=>[k%W-HALF,(k/W|0)-HALF]);
    return path.map((k,i)=>{let x=0,z=0,c=0;for(let j=Math.max(0,i-3);j<=Math.min(N-1,i+3);j++){x+=xy[j][0];z+=xy[j][1];c++}return{x:x/c,z:z/c,mu:mu[k]}})}
  avg(i,j){const h=this.h;let s=0;for(const a of[-6,-3,0,3,6])for(const b of[-6,-3,0,3,6])s+=h[clamp(i+a,0,GN)+clamp(j+b,0,GN)*GW];return s/25}
  *line(){const tough=.86+this.R()*.34,lim=.1+.09*(tough-.86)/.34;let pts=this.solve();yield .57;
    // resample every half metre, then relax the profile until nothing is too steep
    const P=[];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(d/.5));for(let k=0;k<n;k++){const t=k/n;P.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),mu:lerp(a.mu,b.mu,t)})}}P.push(pts[pts.length-1]);
    const N=P.length,y=new Float64Array(N),r0=new Float64Array(N);for(let i=0;i<N;i++)r0[i]=this.avg(Math.round((P[i].x+HALF)/CELL),Math.round((P[i].z+HALF)/CELL));for(let i=0;i<N;i++){let s=0,c=0;for(let j=Math.max(0,i-4);j<=Math.min(N-1,i+4);j++){s+=r0[j];c++}y[i]=s/c}
    for(let k=0;k<900;k++){let big=0;for(let q=1;q<N;q++){const i=k&1?N-q:q,d=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z)||.01,m=d*P[i].mu*(this.map==="snow"?.6:.52)*tough,e=y[i]-y[i-1],o=e>m?e-m:e<-m?e+m:0;if(o){big=Math.max(big,Math.abs(o));if(i-1>0)y[i-1]+=o/2;if(i<N-1)y[i]-=o/2}}if(big<.002)break}
    yield .6;
    const h=this.h,best=new Map(),Q=Math.ceil(5.4/CELL);for(let i=0;i<N;i++){const ci=Math.round((P[i].x+HALF)/CELL),cj=Math.round((P[i].z+HALF)/CELL);for(let b=-Q;b<=Q;b++)for(let a=-Q;a<=Q;a++){const u=ci+a,v=cj+b;if(u<4||v<4||u>GN-4||v>GN-4)continue;const d=Math.hypot(u*CELL-HALF-P[i].x,v*CELL-HALF-P[i].z);if(d>5.4)continue;const k=u+v*GW,o=best.get(k);if(!o||d<o[0])best.set(k,[d,y[i]])}}
    const out=[];for(const[k,[d,t]]of best){const i=k%GW,j=k/GW|0,w=1-smooth(2,5.4,d),det=clamp(h[k]-this.avg(i,j),-lim,lim);out.push(k,h[k]+(t+det-h[k])*w)}for(let i=0;i<out.length;i+=2)h[out[i]]=out[i+1];yield .66;
    pts=this.solve();this.route=pts.map(p=>[p.x,p.z]);
    let steep=0,ledge=0,len=0;const at=(x,z)=>h[clamp(Math.round((x+HALF)/CELL),0,GN)+clamp(Math.round((z+HALF)/CELL),0,GN)*GW];for(let i=2;i<pts.length-2;i++){const a=pts[i-2],b=pts[i+2],d=Math.hypot(a.x-b.x,a.z-b.z)||1,g=(this.avg(Math.round((b.x+HALF)/CELL),Math.round((b.z+HALF)/CELL))-this.avg(Math.round((a.x+HALF)/CELL),Math.round((a.z+HALF)/CELL)))/d;steep=Math.max(steep,Math.atan(g)*57.3);len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);
      const ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;for(const o of[-.75,.75]){const x=pts[i].x-uz*o,z=pts[i].z+ux*o;ledge=Math.max(ledge,at(x+ux*.3,z+uz*.3)-at(x-ux*.3,z-uz*.3)-Math.max(0,g)*.6)}}
    this.rate={steep,ledge:ledge*39.37,length:len,score:clamp(Math.round((steep-13)*.24+(ledge*39.37-7)*.26+(this.map==='snow'?2:0)),1,10)}}

  /* soft shadow in the creases */
  growAO(){const h=this.h,b=new Float32Array(GW*GW),t=new Float32Array(GW*GW),q=5,w=2*q+1;for(let j=0;j<GW;j++){let s=0;for(let i=-q;i<=q;i++)s+=h[clamp(i,0,GN)+j*GW];for(let i=0;i<GW;i++){t[i+j*GW]=s/w;s+=h[Math.min(GN,i+q+1)+j*GW]-h[Math.max(0,i-q)+j*GW]}}for(let i=0;i<GW;i++){let s=0;for(let j=-q;j<=q;j++)s+=t[i+clamp(j,0,GN)*GW];for(let j=0;j<GW;j++){b[i+j*GW]=s/w;s+=t[i+Math.min(GN,j+q+1)*GW]-t[i+Math.max(0,j-q)*GW]}}
    this.ao=new Uint8Array(GW*GW);let mx=-1e9;for(let k=0;k<b.length;k++){this.ao[k]=255*clamp(.92+(h[k]-b[k])*1.05,.5,1.12)/1.12;if(h[k]>mx)mx=h[k]}this.max=mx}
  /* copy the triangles onto the fine grid physics uses */
  *fine(){const f=this.f,h=this.h,jx=this.jx,jz=this.jz,I=1/FC;const tri=(ax,az,ah,bx,bz,bh,cx,cz,ch)=>{const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)return;const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-1e-4)),x1=Math.min(FN,Math.floor(Math.max(ax,bx,cx)+1e-4)),z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-1e-4)),z1=Math.min(FN,Math.floor(Math.max(az,bz,cz)+1e-4)),e=-1e-3;for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w=1-u-v;if(u>=e&&v>=e&&w>=e)f[x+z*FW]=u*ah+v*bh+w*ch}};
    for(let j=0;j<GN;j++){for(let i=0;i<GN;i++){const a=i+j*GW,b=a+1,c=a+GW+1,d=a+GW,ax=2*i+jx[a]*I,az=2*j+jz[a]*I,bx=2*i+2+jx[b]*I,bz=2*j+jz[b]*I,cx=2*i+2+jx[c]*I,cz=2*j+2+jz[c]*I,dx=2*i+jx[d]*I,dz=2*j+2+jz[d]*I;if(i+j&1){tri(ax,az,h[a],bx,bz,h[b],cx,cz,h[c]);tri(ax,az,h[a],cx,cz,h[c],dx,dz,h[d])}else{tri(ax,az,h[a],bx,bz,h[b],dx,dz,h[d]);tri(bx,bz,h[b],cx,cz,h[c],dx,dz,h[d])}}if(j%96===0)yield .78+.14*j/GN}}

  /* ---------- trees and brush ---------- */
  life(){const R=this.R,m=this.map,near=(x,z)=>{for(const p of this.route)if(Math.abs(p[0]-x)<2.9&&Math.abs(p[1]-z)<2.9)return true;return false},steep=(x,z)=>{this.ground(x,z);return Math.hypot(this.gx,this.gz)},add=t=>{this.trees.push(t);const k=Math.floor(t.x/8)+','+Math.floor(t.z/8);this.grid.has(k)||this.grid.set(k,[]);this.grid.get(k).push(t)};
    const want=m==='red'?70:m==='yard'?60:m==='snow'?430:620;let tries=0;while(this.trees.length<want&&tries++<want*26){const x=(R()-.5)*250,z=(R()-.5)*250,s=this.surface(x,z),den=this.n(x*.025+33,z*.025);
      if(m==='yard'?Math.abs(x)<78&&Math.abs(z)<84:Math.hypot(x-this.start.x,z-this.start.z)<13||Math.hypot(x-this.sum.x,z-this.sum.z)<11)continue;if(m!=='yard'&&(den<-.12+R()*.3||s===ROCK&&R()<.9||s===CONCRETE))continue;if(steep(x,z)>.72||this.isWater(x,z)||Math.abs(z-this.creekAt?.(x))<4)continue;if(m!=='yard'&&near(x,z)||this.treesNear(x,z,m==='red'?6:3.7).length)continue;
      const big=R();add({x,z,y:this.ground(x,z),r:m==='red'?.13+.1*big:.13+.17*big,h:m==='red'?2.2+1.6*big:5.5+7*big*big+2*R(),kind:m==='red'?'juniper':'pine',tone:R(),turn:R()*6.28})}
    const P=m==='red'?900:0;for(let i=0;i<P;i++){const x=(R()-.5)*250,z=(R()-.5)*250;if(this.surface(x,z)===ROCK&&R()<.75||steep(x,z)>.6||Math.hypot(x-this.sum.x,z-this.sum.z)<5)continue;this.plants.push({x,z,y:this.ground(x,z),s:.5+R()*.9,tone:R(),turn:R()*6.28})}}

  /* ---------- places worth finding ---------- */
  places(){const S=this.spots,add=(id,name,x,z,r=5)=>S.push({id,name,x,z,y:this.ground(x,z),r});if(this.map==='yard')return;
    add('summit',this.name+' summit',this.sum.x,this.sum.z,5);add('garden','Boulder garden',this.garden.x,this.garden.z,5);
    if(this.map==='idaho'){let b=1e9,bx=0;for(const p of this.route){const d=Math.abs(p[1]-this.creekAt(p[0]));if(d<b){b=d;bx=p[0]}}const x=clamp(bx+(this.R()<.5?-1:1)*(22+this.R()*16),-100,100);add('creek','Creek crossing',x,this.creekAt(x),4.5)}
    // a second high point away from the summit
    let best=null;for(let i=0;i<900;i++){const x=(this.R()-.5)*200,z=-30+this.R()*140,y=this.ground(x,z);if(Math.hypot(x-this.sum.x,z-this.sum.z)<46||Math.hypot(x-this.garden.x,z-this.garden.z)<24)continue;const v=y-.5*Math.max(this.ground(x+9,z),this.ground(x-9,z),this.ground(x,z+9),this.ground(x,z-9));if(!best||v>best.v)best={x,z,v}}if(best)add('overlook','Overlook',best.x,best.z);
    // the biggest climbable step on the hill
    let led=null;for(let i=0;i<5000;i++){const x=(this.R()-.5)*190,z=-30+this.R()*110,y=this.ground(x,z),up=this.ground(x+(this.sum.x-x)/Math.hypot(this.sum.x-x,this.sum.z-z)*.7,z+(this.sum.z-z)/Math.hypot(this.sum.x-x,this.sum.z-z)*.7)-y;if(up<.55||up>.95||S.some(s=>Math.hypot(s.x-x,s.z-z)<26))continue;const v=-Math.abs(up-.75);if(!led||v>led.v)led={x,z,v,up}}if(led)add('ledge','The '+Math.round(led.up*39.37)+' inch ledge',led.x,led.z,4)}

  /* ---------- the test yard: everything flat, square and measured ---------- */
  *yard(){const h=this.h,S=this.surf;this.start={x:0,z:-62,yaw:0};this.sum={x:0,z:0};this.water=-.28;const T=Math.tan,d=Math.PI/180,B=this.builds=[];
    const box=(name,x0,x1,z0,z1,f,s=CONCRETE)=>B.push({name,x0,x1,z0,z1,f,s});
    box('Flex ramp, 20 degrees',-29,-28,-22,-14.6,(x,z)=>Math.min(2.7,(z+22)*T(20*d)));
    [12,18,24,30,36].forEach((n,i)=>box(n+' inch ledge',-10+i*7,-4.6+i*7,-24,-14,(x,z)=>z<-17?n*IN:n*IN*clamp((-14-z)/3,0,1)));
    [25,35,45].forEach((a,i)=>box(a+' degree climb',-34+i*8,-28+i*8,20,64,(x,z)=>{const u=z-20,top=7,run=top/T(a*d);return u<run?u*T(a*d):u<run+6?top:Math.max(0,top-(u-run-6)*.36)}));
    for(let i=0;i<10;i++){const l=i%2;box('Frame twister',14+(l?0:1.25),15.15+(l?0:1.25),16+i*1.9,17.9+i*1.9,(x,z)=>.52*Math.sin((z-16-i*1.9)/1.9*Math.PI),DIRT)}
    box('Side hill, 20 to 38 degrees',36,44,-24,24,(x,z)=>(x-36)*T((20+18*clamp((z+24)/44,0,1))*d)*smooth(-24,-19,z)*(1-smooth(20,24,z)),DIRT);
    for(let i=0;i<12;i++)box('Whoops',-46,-40,-24+i*4,-20+i*4,(x,z)=>.42*Math.sin((z+24-i*4)/4*Math.PI)**2,DIRT);
    box('Stairs',26,30.5,-24,-12,(x,z)=>clamp(Math.floor((z+24)/.29)+1,0,10)*.178);
    box('Water pit, 34 inches',-20,-9,-52,-38,(x,z)=>-1.14*smooth(0,3.2,Math.min(z+52,-38-z))*smooth(0,1.2,Math.min(x+20,-9-x)),MUD);
    for(let j=0;j<GW;j++){for(let i=0;i<GW;i++){const x=i*CELL-HALF,z=j*CELL-HALF,k=i+j*GW,lot=Math.max(Math.abs(x)-56,Math.abs(z)-70),g=smooth(0,10,lot);let y=g*(1.1*this.fbm(x*.03,z*.03,3)+.5),s=lot>1.5+2*this.n(x*.1,z*.1)?(this.n(x*.08,z*.08)>.1?DIRT:GRASS):GRAVEL;if(lot<0)y+=.012*this.n(x*.9,z*.9);for(const b of B)if(x>=b.x0-1e-6&&x<=b.x1+1e-6&&z>=b.z0-1e-6&&z<=b.z1+1e-6){const v=b.f(x,z);if(v>.004||v<-.01){y=v;s=b.s}}h[k]=y;S[k]=s}if(j%128===0)yield .1+.3*j/GW}
    this.water=-.28;this.stones=[];for(let i=0;i<70;i++){const x=12+this.R()*15,z=-46+this.R()*14,r=.25+this.R()*.42,t=r*(.65+this.R()*.4);this.stones.push([x,z,r,t]);this.stamp(x,z,r,t)}}
}
if(typeof module!=='undefined')module.exports={World,MAPS};
