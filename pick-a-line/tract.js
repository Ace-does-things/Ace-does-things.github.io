/* One sheet of open country: two kilometres of it, built from what the atlas says, so it fits the sheets around it on every side. No drawing in here.
   It's a Country that can sit anywhere. The hills and creeks come straight from the atlas. Roads get built the same way as in a Country, except that some of them come in through gates,
   which are spots on the edge both sides agreed on ahead of time. For forty metres either side of the line a road is exactly what the gate says it is, so the two halves meet.
   Everything a sheet does to the ground stays far enough from its edge that nobody next door has to know about it. */
"use strict";
const RIM=6,GATE=56,OUT=36,MIXED=[4,1,0,2,3,5],RANKS=['main','good','rough','old','jeep'];
class Tract extends Country{
  constructor(atlas,I,J){super('open',`${atlas.word}|${I},${J}`);this.atlas=atlas;this.I=I;this.J=J;this.key=aKey(I,J);this.cx=I*ASPAN;this.cz=J*ASPAN;this.lx=this.cx-AHALF;this.lz=this.cz-AHALF;this.bx=this.lx-48;this.bz=this.lz-48;this.bn+=6;/* what crosses the edge counts on both sides of it */this.p=atlas.p;this.seedN=hash(atlas.word+'|open|stones');this.logs=[];this.decks=[];this.units=[];this.posts=[]}
  has(x,z){return x>=this.lx&&z>=this.lz&&x<this.lx+ASPAN&&z<this.lz+ASPAN}

  /* ---------- the hills, and what kind of country they're in ---------- */
  *raise(){const A=this.atlas,q=8,n=257+2*RIM,x0=this.lx-RIM*q,z0=this.lz-RIM*q,N=n*n,mk=()=>new Float32Array(N),h=mk(),fl=this.floor=mk(),ar=mk(),pd=mk().fill(-1e9),sheet=a=>new Sheet(n,q,a,x0,z0);let ponds=0;
    for(let j=0;j<n;j++){for(let i=0;i<n;i++){const k=i+j*n,y=h[k]=A.at(x0+i*q,z0+j*q),e=A.sd-A.sw;fl[k]=A.sw>4?e<0?1:Math.max(0,1-e/16):0;ar[k]=A.sd<7?A.sa:0;if(y<A.sl){pd[k]=A.sl;ponds++}}yield .26*j/n}
    // frost and rain take the edge off the ridges
    const t=mk();for(let p=0;p<2;p++){t.set(h);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;h[k]+=.17*(t[k-1]+t[k+1]+t[k-n]+t[k+n]-4*t[k])}}yield .27;
    this.land=sheet(h);this.cut={n,q,h,area:ar};
    const mix=this.mix=new Uint8Array(N*6),slab=mk(),lie=mk(),o=new Float32Array(6);this.burn=null;for(let j=0;j<n;j++){for(let i=0;i<n;i++){const k=i+j*n;A.kinds(x0+i*q,z0+j*q,h[k],o);lie[k]=A.cb;slab[k]=o[3]+.7*o[5]-.3*o[0];for(let m=0;m<6;m++)mix[k*6+m]=o[m]*255+.5;if(o[2]>.02)this.burn=true}if(j%4===3)yield .27+.05*j/n}this.stony=sheet(slab);this.lie=sheet(lie);
    // a lake's level gets written a little way up its banks too, so the edge of the water is wherever the ground says it is
    if(ponds){const p2=mk().fill(-1e9);for(let j=2;j<n-2;j++)for(let i=2;i<n-2;i++){const k=i+j*n;if(pd[k]<-1e8)continue;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(p2[k+a+b*n]<pd[k])p2[k+a+b*n]=pd[k]}this.pond=sheet(p2)}yield .33}
  // how much of one kind of country there is at a spot, 0 to 1
  share(m,x,z){const L=this.land,n=L.n,M=this.mix;let u=(x-L.lx)/8,v=(z-L.lz)/8;u=u<0?0:u>n-1.001?n-1.001:u;v=v<0?0:v>n-1.001?n-1.001:v;const i=u|0,j=v|0,k=(i+j*n)*6+m,s=u-i,t=v-j,p=M[k]+(M[k+6]-M[k])*s;return(p+(M[k+n*6]+(M[k+n*6+6]-M[k+n*6])*s-p)*t)/255}
  // which kind a spot belongs to. Where two meet they trade patches, more of one and less of the other
  what(x,z){const L=this.land,n=L.n,M=this.mix,k=(clamp(Math.round((x-L.lx)/8),0,n-1)+clamp(Math.round((z-L.lz)/8),0,n-1)*n)*6;for(let m=0;m<6;m++)if(M[k+m]>247)return m;let r=255*clamp(.5+.66*this.n(x*.052+11,z*.052)+.20*this.n(x*.31,z*.31+5),0,.999);for(const m of MIXED){r-=M[k+m];if(r<0)return m}return 0}
  burnt(x,z){if(!this.burn)return 0;const v=smooth(.25,.62,this.share(2,x,z)+.16*this.n(x*.011+7,z*.011)+.07*this.n(x*.047,z*.047+3));return v?v*(1-.94*smooth(.26,.4,this.n(x*.0052+31,z*.0052-8)+.12*this.n(x*.04,z*.04+60))):0}

  /* ---------- creeks ---------- */
  *water_(){const L=this.land,{n,q}=L,C=this.creeks=this.mouths(yield*this.atlas.flow(this.lx,this.lz,this.lx+ASPAN,this.lz+ASPAN)),stem=this.stem=new Uint8Array(n*n),d=this.reach=new Float32Array(n*n).fill(1e9),ar=this.cut.area;for(const c of C){c.main=c.river;c.len=0;for(let i=0;i<c.pts.length;i++){const p=c.pts[i],k=L.id(p.x,p.z);if(i)c.len+=Math.hypot(p.x-c.pts[i-1].x,p.z-c.pts[i-1].z);if(Math.abs(p.x-L.x(k))<8&&Math.abs(p.z-L.z(k))<8){stem[k]=1;d[k]=0;if(ar[k]<p.a)ar[k]=p.a}}}if(this.pond)for(let k=0;k<n*n;k++)if(this.pond.a[k]>-1e8)d[k]=0;yield .35;
    // how far it is to water from everywhere
    const f=q*1.41421;for(let j=1;j<n;j++)for(let i=1;i<n-1;i++){const k=i+j*n;d[k]=Math.min(d[k],d[k-1]+q,d[k-n]+q,d[k-n-1]+f,d[k-n+1]+f)}for(let j=n-2;j>=0;j--)for(let i=n-2;i>0;i--){const k=i+j*n;d[k]=Math.min(d[k],d[k+1]+q,d[k+n]+q,d[k+n+1]+f,d[k+n-1]+f)}yield .36}

  /* a side creek gets to the one it runs into a few inches high, or a few low. Its last few metres come down to that one's level, or back up from it.
     It all goes by where the two creeks are, so the sheet next door gets the same answer */
  mouths(C){for(const c of C){let P=c.pts,E=P[P.length-1],m=null,big=null;const near=(x,z,a=0)=>{m=big=null;for(const o of C){if(o===c||o.a<a)continue;const v=this.runs(o,x,z);if(!m||v.e<m.e){m=v;big=o}}return m&&m.e<=0};
      // a few go straight across a bigger one and die out in the bank on the far side. That's as far as those go. One that stops a step short takes the step
      if(!near(E.x,E.z)){if(m&&m.e<2.5&&Math.abs(m.y-E.y)<.6)P=c.pts=[...P,E={...E,x:m.x,z:m.z,y:Math.min(m.y,E.y-.002)}];else{let cut=null;for(let i=P.length-1,l=0;i>1&&l<60&&!cut;i--){const a=P[i-1],b=P[i],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)));for(let t=n-1;t>=0&&!cut;t--){const x=lerp(a.x,b.x,t/n),z=lerp(a.z,b.z,t/n),y=lerp(a.y,b.y,t/n);if(near(x,z,c.a)&&Math.abs(m.y-y)<1.2)cut={i,p:{x,z,y,w:lerp(a.w,b.w,t/n),a:c.a}}}l+=n}if(cut)P=c.pts=[...P.slice(0,cut.i),E=cut.p]}near(E.x,E.z)}
      if(!m||m.e>0||big.into===c)continue;
      let k=P.length-2;while(k>0&&this.runs(big,P[k].x,P[k].z).e<0)k--;let s=0,f=k;while(f>0&&s<6){s+=Math.hypot(P[f].x-P[f-1].x,P[f].z-P[f-1].z);f--}
      // a spot every metre from there down
      const out=[];for(let i=f;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)));for(let t=i===f?1:0;t<n;t++)out.push({x:lerp(a.x,b.x,t/n),z:lerp(a.z,b.z,t/n),y:lerp(a.y,b.y,t/n),w:lerp(a.w,b.w,t/n),a:lerp(a.a,b.a,t/n)})}out.push({...E});const by=out.map(p=>this.runs(big,p.x,p.z)),e=by.findIndex(o=>o.e<.3);if(e<0)continue;
      const top=by[e].y,room=clamp(4*Math.abs(out[e].y-top)+1.2,1.6,6);out.forEach((p,i)=>{const o=by[i];p.y=lerp(o.y,Math.max(p.y,top),smooth(0,room,o.e));p.w*=1+.3*(1-smooth(0,3,o.e))});c.pts=[...P.slice(0,f+1),...out];c.into=big;
      // and it only ever runs down
      const Q=c.pts;let y=top;for(let i=f;i>=0&&Q[i].y<y+.002;i--)Q[i].y=y+=.002;for(let i=1;i<Q.length;i++)if(Q[i].y>Q[i-1].y-1e-4)Q[i].y=Q[i-1].y-1e-4}return C}

  /* ---------- roads ----------
     Whoever came in first came up the biggest valley. Everything else ties into that */
  *plan(){this.net();yield .36;const A=this.atlas,G=this.g,L=this.land,R=this.R,{n,q}=G,cx=this.cx,cz=this.cz,far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);    // nobody builds a road in a lake, and nobody bridges a river near the edge of the map or twice in a row
    const toll=G.toll=new Uint8Array(n*n);for(let k=0;k<n*n;k++){const x=G.x(k),z=G.z(k),i=k%n,j=k/n|0,m=L.id(x,z);if(this.pond&&this.pond.a[m]>G.h[k]-.8){toll[k]=255;continue}if(G.wet[k]>1){let a=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)a=Math.max(a,this.cut.area[m+u+v*L.n]);toll[k]=(a>5e6?6:0)+(Math.min(i,j,n-1-i,n-1-j)<8?50:0)}}
    yield .365;
    // which way every hill leans, so the search can ask once
    const gx=G.gx=new Float32Array(n*n),gz=G.gz=new Float32Array(n*n);for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;gx[k]=(G.h[k+1]-G.h[k-1])/(2*q);gz[k]=(G.h[k+n]-G.h[k-n])/(2*q)}G.go=new Float32Array(n*n);G.len=G.D.map(d=>Math.hypot(...d));
    const gates=this.gates=A.gates(this.I,this.J).sort((a,b)=>RANKS.indexOf(a.kind)-RANKS.indexOf(b.kind)||(b.a||0)-(a.a||0)||(a.id<b.id?-1:1));for(const g of gates){g.in=[g.x+g.ux*GATE,g.z+g.uz*GATE];g.k=G.id(...g.in);toll[g.k]=0}
    const letters=()=>{let i=0;return()=>`${this.no}${'ABCDEFGHJKLMNPQRSTUVW'[i++]||i}`},spot=(f,r=620,N=240)=>{let best=null;for(let i=0;i<N;i++){const x=cx+(R()-.5)*2*r,z=cz+(R()-.5)*2*r;if(this.reach[L.id(x,z)]<26)continue;const v=f(x,z);if(!best||v>best.v)best={v,x,z}}return best};
    this.no=gates[0]?.no||'200';const tag=letters();yield .37;
    // the first road in: from one gate to the other like it, or up the valley to wherever there's room to turn around
    const g0=gates[0],like=gates.find((g,i)=>i&&g.kind===g0.kind&&far(g.in,g0.in)>500),label=g=>({no:g.no,...(g.kind==='main'?{name:g.river+' Road'}:null)});
    if(g0){const hub=like?null:spot((x,z)=>-L.slope(x,z,14)*34-Math.abs(this.reach[L.id(x,z)]-44)*.02-Math.abs(far([x,z],g0.in)-950)*.012-L.at(x,z)*.012)||{x:cx,z:cz};let p=yield*this.seek(g0.k,like?like.k:G.id(hub.x,hub.z),g0.kind,false,g0,like);if(p){const r=this.lay(p,g0.kind,{...label(g0),start:g0.in,y0:g0.y+g0.g*GATE,...(like?{end:like.in,y1:like.y+like.g*GATE}:{end:[hub.x,hub.z]})});this.tie(r,g0,0);if(like){this.tie(r,like,1);like.done=true}else this.turn_(r,hub);g0.done=true}}yield .39;
    // then every other way in
    for(const g of gates){if(g.done)continue;const p=(yield*this.seek(0,g.k,g.kind,true,null,g))||(yield*this.seek(0,g.k,'jeep',true)),r=yield*this.build(p,g.kind,{...label(g),end:g.in,y1:g.y+g.g*GATE});if(r)this.tie(r,g,1);g.done=!!r;yield .39+.06*gates.indexOf(g)/gates.length}
    yield*this.ends(tag,spot);yield .53}
  /* The same search a Country does, for a grade a truck can hold and room to turn, with two differences. When a road only has to tie into whatever's there already, it starts from the
     far end and stops at the first road it finds. And a road to a gate leaves pointed straight at it. g0, g1: the gates at either end */
  *seek(a,b,kind,join,g0,g1){const G=this.g,{n,q,h,wet,D,road,cost,from,heap,toll,gx,gz,go,len}=G,K=ROADS[kind],N=n*n,big=1e9,ok=k=>road[k]>=0&&ROADS[this.roads[road[k]].kind].grade<=K.grade+.05,first=join?b:a,fits=(g,d,s)=>!g||s*(D[d][0]*g.ux+D[d][1]*g.uz)>=.5*len[d];if(join&&ok(b))return[b];
    // how far there is left to go, at least
    if(join){for(let k=0;k<N;k++)go[k]=ok(k)?0:big;const f=q*1.41421;for(let j=1;j<n;j++)for(let i=1;i<n-1;i++){const k=i+j*n;go[k]=Math.min(go[k],go[k-1]+q,go[k-n]+q,go[k-n-1]+f,go[k-n+1]+f)}for(let j=n-2;j>=0;j--)for(let i=n-2;i>0;i--){const k=i+j*n;go[k]=Math.min(go[k],go[k+1]+q,go[k+n]+q,go[k+n+1]+f,go[k+n-1]+f)}}else{const bx=b%n,bz=b/n|0;for(let k=0;k<N;k++)go[k]=Math.hypot(k%n-bx,(k/n|0)-bz)*q}
    const W=join?1.5:1.6;cost.fill(big);heap.n=0;for(let d=0;d<16;d++)if(fits(join?g1:g0,d,1)){cost[first*16+d]=0;from[first*16+d]=-1;heap.push(go[first]*W,first*16+d)}let c=0,end=-1;
    while(heap.n){const s=heap.pop(),k=s>>4,d=s&15,g=cost[s];if(heap.key>g+go[k]*W+1e-3)continue;if(join?k!==b&&ok(k):k===b&&fits(g1,d,-1)){end=s;break}if(++c%1500===0)yield 0;if(c>3.2e5)break;const x=k%n,z=k/n|0,y=h[k];
      for(let t=-3;t<=3;t++){const e=d+t+16&15,dx=D[e][0],dz=D[e][1],i=x+dx,j=z+dz;if(i<3||j<3||i>n-4||j>n-4)continue;const m=i+j*n;if(toll[m]===255)continue;const l=len[e]*q,r=Math.abs(h[m]-y)/l/K.grade,side=Math.abs((gx[k]+gx[m])*dz-(gz[k]+gz[m])*dx)/(2*len[e]);let f=l*(1+.5*r*r+(r>1?26*(r-1):0)+4.4*side*side+toll[m]);if(t>1||t<-1)f+=t*t*(2.6+16*side);
        if(wet[m]){if(!wet[k])f+=wet[m]>1?95:26;else if(wet[m]>1&&wet[k]>1)f+=l*1.6}if(!join&&road[m]>=0)f*=.5;if(i<7||j<7||i>n-8||j>n-8)f+=l*2;const v=m*16+e;if(g+f<cost[v]){cost[v]=g+f;from[v]=s;heap.push(g+f+go[m]*W,v)}}}
    if(end<0)return null;const p=[];for(let s=end;s>=0;s=from[s])p.push(s>>4);return join?p:p.reverse()}
  // squares into roads, but only where there isn't one already. It starts and ends right on the ones it meets
  *build(cells,kind,more){if(!cells)return null;const G=this.g,runs=[],snap=(k,t)=>{const r=this.roads[G.road[k]],x=G.x(t),z=G.z(t);let b=null,d=1e9;for(const p of r.pts){const e=Math.hypot(p.x-x,p.z-z);if(e<d){d=e;b=p}}return{x:b.x,z:b.z,y:b.y,r}};let cur=null,last=-1;for(const k of cells){if(G.road[k]>=0){if(cur){cur.push(k);runs.push(cur);cur=null}last=k}else{cur??=last>=0?[last]:[];cur.push(k)}}if(cur)runs.push(cur);let out=null;
    for(const c of runs){const tail=c===runs[runs.length-1];if(c.length<4&&!(tail&&more.end&&c.length>1))continue;const m={...more},a=c[0],b=c[c.length-1];if(G.road[a]>=0){const q=snap(a,c[1]);m.start=[q.x,q.z];m.y0=q.y;m.off=q.r.id}else if(c!==runs[0])delete m.start;if(G.road[b]>=0){const q=snap(b,c[c.length-2]);m.end=[q.x,q.z];m.y1=q.y;m.into=q.r.id}else if(!tail)delete m.end;out=this.lay(c,kind,m);yield 0}return out}
  // the last stretch to a gate, exactly the way the sheet next door has it
  tie(r,g,end){const P=r.pts,S=[];for(let t=GATE;t>=-OUT;t-=4)S.push({x:g.x+g.ux*t,z:g.z+g.uz*t,y:g.y+g.g*t,t});if(end)P.splice(P.length-1,1,...S);else P.splice(0,1,...S.reverse());
    for(let c=0;c<14;c++){const o=P.map(p=>[p.x,p.z]);for(let i=1;i<P.length-1;i++){const p=P[i],k=end?P.length-1-i:i;if(k>32||p.t<=OUT+4)continue;p.x=(o[i-1][0]+2*o[i][0]+o[i+1][0])/4;p.z=(o[i-1][1]+2*o[i][1]+o[i+1][1])/4}}
    let s=0;P.forEach((p,i)=>{if(i)s+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z);p.s=s});r.len=s;r.tied=(r.tied||0)|(end?2:1);(r.via??=[])[end]=g.id;r.hold=[];P.forEach((p,i)=>{if(p.t<=OUT+4)r.hold.push([i,p.y])})}
  // is this far enough from a gate to be nobody's business but ours?
  free(r,s){return s>(r.tied&1?OUT+64:0)&&s<r.len-(r.tied&2?OUT+64:0)}
  // a wide spot at the end of a road
  turn_(r,at,kind='landing',R=10){const p=r.pts[r.pts.length-1];this.pads.push({x:p.x,z:p.z,y:p.y,r:R,kind,road:r.id});return this.pads[this.pads.length-1]}
  // how far a spot is from any road
  offRoad(x,z,r){const G=this.g,q=Math.ceil(r/G.q),k=G.id(x,z),n=G.n;let d=1e9;for(let b=-q;b<=q;b++)for(let a=-q;a<=q;a++){const m=k+a+b*n;if(m>=0&&m<n*n&&G.road[m]>=0)d=Math.min(d,Math.hypot(a,b)*G.q)}return d}

  /* where the small roads go: up to the lookout, out to landings, and a few that nobody signed off on */
  *ends(tag,spot){const G=this.g,L=this.land,R=this.R,{n}=G,cx=this.cx,cz=this.cz,A=this.atlas,here=this.share_=[0,1,2,3,4,5].map(m=>{let s=0,c=0;for(let z=-900;z<=900;z+=300)for(let x=-900;x<=900;x+=300){s+=this.share(m,cx+x,cz+z);c++}return s/c}),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),used=this.gates.map(g=>g.in);if(!this.roads.length)return;
    const tops=[];for(let j=12;j<n-12;j++)for(let i=12;i<n-12;i++){const k=i+j*n,y=G.h[k];let top=true;for(let b=-3;b<=3&&top;b++)for(let a=-3;a<=3;a++)if((a||b)&&G.h[k+a+b*n]>y){top=false;break}if(top)tops.push({k,x:G.x(k),z:G.z(k),y,v:y-.06*Math.hypot(G.x(k)-cx,G.z(k)-cz)})}tops.sort((a,b)=>b.v-a.v);this.high=tops[0]||null;
    const plan=A.places(this.I,this.J,here),crown=plan.some(p=>p.crown)?A.crown():null;if(crown){let k=-1;for(let j=12;j<n-12;j++)for(let i=12;i<n-12;i++){const m=i+j*n;if(far([G.x(m),G.z(m)],[crown.x,crown.z])<60&&(k<0||G.h[m]>G.h[k]))k=m}if(k>=0)this.high={k,x:G.x(k),z:G.z(k),y:G.h[k]}}
    // a lookout stands where you can see the most
    if(plan.some(p=>p.kind==='lookout')&&this.high){const t=this.high,p=yield*this.seek(0,t.k,here[3]+here[5]>.5?'rough':'good',true),r=yield*this.build(p,here[3]+here[5]>.5?'rough':'good',{no:this.no+'L',name:'Lookout Road',end:[t.x,t.z],to:'lookout',...(crown?{/* right up on top of this one, and not down in a notch in it */y1:t.y+1.8}:null)});if(r){used.push([t.x,t.z]);const y=r.pts[r.pts.length-1].y;this.pads.push({x:t.x,z:t.z,y,r:8.5,kind:'top',road:r.id});this.spots.push({id:`top${this.I},${this.J}`,kind:'lookout',name:this.peakName()+' Lookout',x:t.x,z:t.z,r:9})}if(r&&crown)yield*this.hard(t)}yield .46;
    // the other places worth finding each get a road of some kind out to them, never a good one. Then landings, as many as the woods would pay for
    const want=[...plan.filter(p=>p.kind!=='lookout'),...Array.from({length:Math.round(1+4*here[0]+2.4*here[1]+2*here[2]+.8*here[3]+.5*here[4])},()=>({kind:'landing'}))],land=[];
    for(const{kind,at}of want){let b=null;const N=kind==='landing'?90:at?300:160,wet=kind==='spring',room=at?.16:kind==='mine'?.55:.30;for(let t=0;t<N;t++){const x=at?clamp(at[0]+(R()-.5)*900,cx-880,cx+880):cx+(R()-.5)*1700,z=at?clamp(at[1]+(R()-.5)*900,cz-880,cz+880):cz+(R()-.5)*1700,s=L.slope(x,z,at?24:14),d=this.reach[L.id(x,z)];if(s>room||d<(at?46:34)||used.some(u=>far(u,[x,z])<(at?120:kind==='landing'?300:260)))continue;const o=this.offRoad(x,z,150);if(at?o<44:o<110)continue;const v=R()*.5-s*(kind==='mine'?-.9:1.6)-(wet?Math.min(d,300)*.006:0)-(at?Math.min(o,400)*.012+far(at,[x,z])*.001:0)-(kind==='landing'||at?0:Math.abs(L.at(x,z)-this.lie.at(x,z))*.0015);if(!b||v>b.v)b={v,x,z,y:L.at(x,z),kind}}if(b){used.push([b.x,b.z]);land.push(b)}}
    const near=l=>{let d=1e9;for(const r of this.roads)for(let i=0;i<r.pts.length;i+=6)d=Math.min(d,Math.hypot(r.pts[i].x-l.x,r.pts[i].z-l.z));return d};let left=land.slice(),c=0;
    while(left.length){for(const l of left)l.d=near(l);left.sort((a,b)=>a.d-b.d);const l=left.shift(),big=l.kind==='station'||l.kind==='town',kind=big?'good':l.kind==='landing'?['rough','rough','old','good','rough','old'][Math.floor(R()*6)]:['rough','old','rough','jeep'][Math.floor(R()*4)],no=tag(),p=yield*this.seek(0,G.id(l.x,l.z),kind,true),r=yield*this.build(p,kind,{no,end:[l.x,l.z],to:l.kind});if(r){const P=this.turn_(r,l,'landing',big?17:9+4*R());P.what=l.kind;if(l.kind==='landing')this.spots.push({id:`pad${this.I},${this.J},${r.id}`,kind:'landing',name:'Landing '+r.no,x:P.x,z:P.z,r:9});else{P.kind=l.kind;const name=A.placeName(l.kind,this.I,this.J);(this.finds??=[]).push({kind:l.kind,name,x:P.x,z:P.z,y:P.y,r:P.r,road:r.id});this.spots.push({id:`${l.kind}${this.I},${this.J}`,kind:'find',what:l.kind,name,x:P.x,z:P.z,r:P.r+5})}}c++;yield .46+.05*c/land.length}
    // two dead ends close together but a long way around: somebody pushed a trail through
    const E=this.roads.filter(r=>this.pads.some(p=>p.road===r.id)).map(r=>r.pts[r.pts.length-1]);let made=0;for(let i=0;i<E.length&&made<2;i++)for(let j=i+1;j<E.length&&made<2;j++){const a=E[i],b=E[j],d=far([a.x,a.z],[b.x,b.z]);if(d<200||d>560)continue;const kind=made?'old':'jeep',p=yield*this.seek(G.id(a.x,a.z),G.id(b.x,b.z),kind);if(p&&p.length*G.q<d*2.4){const r=yield*this.build(p,kind,{no:tag(),start:[a.x,a.z],end:[b.x,b.z],to:'loop'});if(r)made++}}yield .515;
    // the power line goes over everything in a straight line, and a rough trail follows it from tower to tower
    const W=A.wires(this.I,this.J);if(W){this.line=W.towers;this.ends_=[W.first,W.last];this.lineDir=[W.ux,W.uz];this.lineAt=(x,z)=>Math.abs((z-W.z)*W.ux-(x-W.x)*W.uz);const T_=W.towers;for(let i=1;i<T_.length;i++){const a=T_[i-1],b=T_[i];if(Math.max(...[a,b].map(t=>Math.max(Math.abs(t[0]-cx),Math.abs(t[1]-cz))))>900)continue;const p=yield*this.seek(G.id(a[0],a[1]),G.id(b[0],b[1]),'jeep');if(p&&p.length*G.q<far(a,b)*2.6)yield*this.build(p,'jeep',{name:'Power line trail',no:'Line',start:[a[0]+W.uz*9,a[1]-W.ux*9],end:[b[0]+W.uz*9,b[1]-W.ux*9],to:'line'})}}}
  /* The hard way up to the lookout above the clouds: a two track that leaves some road well down the far side of the hill from Lookout Road and climbs to the same place.
     It's a jeep trail like the others, steeper, with a good deal more rock in it (wear, land.js) */
  *hard(t){const G=this.g,{n,toll,road}=G,was=toll.slice(),L=[],top=this.roads[this.roads.length-1],e=top.pts[Math.max(0,top.pts.length-40)],l=Math.hypot(e.x-t.x,e.z-t.z)||1;for(let k=0;k<n*n;k++){if(road[k]<0)continue;for(const m of[k-n-1,k-n,k-n+1,k-1,k,k+1,k+n-1,k+n,k+n+1])if(toll[m]<255)toll[m]=Math.max(toll[m],m===k?40:14);
      const x=G.x(k)-t.x,z=G.z(k)-t.z,d=Math.hypot(x,z),y=t.y-G.h[k];if(road[k]===top.id||d<420||d>1500||y<60)continue;L.push({k,v:Math.min(y,170)-.05*Math.abs(d-850)-70*(x*(e.x-t.x)+z*(e.z-t.z))/d/l})}
    L.sort((a,b)=>b.v-a.v||a.k-b.k);let best=null,tries=0;const seen=[];for(const c of L){if(seen.some(k=>Math.hypot(G.x(k)-G.x(c.k),G.z(k)-G.z(c.k))<260))continue;seen.push(c.k);if(++tries>4)break;const p=yield*this.seek(c.k,t.k,'jeep');if(!p)continue;let b=0;p.forEach((k,i)=>{if(road[k]>=0&&i>2&&i<p.length-3)b++});const d=p.length*G.q,v=c.v-b*6-Math.abs(d-1300)*.03;if(d>500&&(!best||v>best.v))best={v,p}}toll.set(was);if(!best)return;
    const q=this.roads[road[best.p[0]]],s=q.pts.reduce((a,b)=>Math.hypot(b.x-G.x(best.p[0]),b.z-G.z(best.p[0]))<Math.hypot(a.x-G.x(best.p[0]),a.z-G.z(best.p[0]))?b:a),i=this.roads.length,A=this.atlas,word=['Ladder','Staircase','Steps','Ledges','Backbone','Elevator'][Math.floor(aHash(this.I,this.J,A.s+121)*6)];
    yield*this.build(best.p,'jeep',{name:`${A.pick(ANAMES,this.I,this.J,122)} ${word}`,no:this.no+'X',start:[s.x,s.z],end:[t.x,t.z],y1:this.pads[this.pads.length-1].y,to:'top',hard:1});for(const r of this.roads.slice(i))r.hard=1}
  peakName(){return this.atlas.pick(ANAMES,this.I,this.J,70)}

  /* ---------- what grows where ---------- */
  *cover(){const L=this.land,{n,q,a:h}=L,x0=L.lx,z0=L.lz,mk=()=>new Sheet(n,q,null,x0,z0),st=this.steep=mk(),fl=this.flat=new Sheet(n,q,this.floor,x0,z0),ho=this.hollow=mk(),wo=this.woods=mk(),age=this.stand=mk(),R=this.R,M=this.mix;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const k=i+j*n;st.a[k]=Math.hypot(h[k+1]-h[k-1],h[k+n]-h[k-n])/(2*q);ho.a[k]=h[k]*2-(h[k-1]+h[k+1]+h[k-n]+h[k+n])/2}yield .555;
    // trees come down around a landing, and grow back. None of that reaches past the edge of the sheet
    this.units=this.pads.filter(p=>p.what==='landing'&&this.share(0,p.x,p.z)+this.share(1,p.x,p.z)>.6).map(p=>{const x=p.x+(R()-.5)*50,z=p.z+(R()-.5)*50;return{x,z,r:Math.min(62+58*R(),(AHALF-Math.max(Math.abs(x-this.cx),Math.abs(z-this.cz)))/1.6),s:.7+.6*R(),a:R()*3.14,kind:['fresh','young','young','seed','fresh'][Math.floor(R()*5)]}}).filter(u=>u.r>30);
    for(let j=0;j<n;j++){for(let i=0;i<n;i++){const k=i+j*n,x=i*q+x0,z=j*q+z0,f=fl.a[k],s=st.a[k],y=clamp(.42+(h[k]-this.lie.a[k])/430,0,1),m=k*6,P=M[m+1]/255,B=M[m+2]/255,H=M[m+3]/255,D=M[m+4]/255,S=M[m+5]/255,n1=this.n(x*.0068+5,z*.0068+3)+.3*this.n(x*.02,z*.02);
      let d=.95,t=1+.35*this.fbm(x*.006+20,z*.006,2)+.18*f;d*=1-.95*smooth(.45,.95,f)*smooth(-.22,.06,this.n(x*.0062+31,z*.0062));d*=1-.5*smooth(.52,.75,s);d*=1-.55*smooth(.74,.97,y+.08*this.n(x*.012,z*.012));d*=(1-.85*smooth(.2,.36,n1))*(1-.9*this.atlas.glade(x,z));
      // dry pine stands apart. Granite keeps trees in the cracks. The desert has a juniper here and there, and near the snow they're short and few
      d*=(1-P-B-H-D-S)+P*(.50-.30*smooth(-.1,.25,n1))+B*.66+H*(.62*(1-.8*smooth(.50,.86,y))*(1-.55*smooth(-.05,.3,this.n(x*.026+60,z*.026))))+D*(.16+.12*smooth(0,.3,n1)-.10*f)+S*.16;t*=1-B*.12-H*(.4*smooth(.3,.9,y))-D*.62-S*.45;
      for(const u of this.units){const dx=x-u.x,dz=z-u.z;if(dx*dx+dz*dz>u.r*u.r*2.6)continue;const c=Math.cos(u.a),e=Math.sin(u.a),r=Math.hypot((dx*c+dz*e)*u.s,(dz*c-dx*e)/u.s)/(u.r*(1+.28*this.n(x*.02+u.x,z*.02)));if(r<1.08){const v=1-smooth(.98,1.08,r);if(u.kind==='fresh'){d=lerp(d,.03,v);t=lerp(t,.35,v)}else if(u.kind==='seed'){d=lerp(d,.10,v);t=lerp(t,1.35,v)}else{d=lerp(d,1,v);t=lerp(t,.42+.1*this.n(u.x,u.z),v)}}}
      const w=this.lineAt?this.lineAt(x,z):99;if(w<24)d*=smooth(15,21,w);wo.a[k]=clamp(d,0,1);age.a[k]=clamp(t,.25,1.6)}if(j%4===3)yield .555+.02*j/n}
    yield*this.clear_();
    this.pbin=new Map();for(const p of this.pads)for(let j=Math.floor((p.z-p.r-14)/32);j<=Math.floor((p.z+p.r+14)/32);j++)for(let i=Math.floor((p.x-p.r-14)/32);i<=Math.floor((p.x+p.r+14)/32);i++){const k=i*4096+j;this.pbin.has(k)||this.pbin.set(k,[]);this.pbin.get(k).push(p)}
    this.name=this.creeks[0]?.name||A_name(this);yield .58}

  /* How much of a cliff the rimrock makes, everywhere on the sheet, clear of anything people built and of running water. This comes last, after the roads are in, so they never know */
  *clear_(){const L=this.land,{n,q}=L,N=n*n,A=this.atlas,d=new Float32Array(N).fill(1e9),rim=this.rim=new Sheet(n,q,null,L.lx,L.lz),M=this.mix,f=q*1.41421,put=(x,z,r)=>{const k=L.id(x,z),e=Math.hypot(x-L.x(k),z-L.z(k))-r;if(e<d[k])d[k]=e};
    for(const r of this.roads){const w=ROADS[r.kind].w;for(const p of r.pts)put(p.x,p.z,w)}for(const p of this.pads)put(p.x,p.z,p.r);for(const p of this.spots)put(p.x,p.z,6);for(const p of this.finds||[])put(p.x,p.z,18);if(this.line)for(const p of this.line)put(p[0],p[1],10);
    const spread=()=>{for(let j=1;j<n;j++)for(let i=1;i<n-1;i++){const k=i+j*n;d[k]=Math.min(d[k],d[k-1]+q,d[k-n]+q,d[k-n-1]+f,d[k-n+1]+f)}for(let j=n-2;j>=0;j--)for(let i=n-2;i>0;i--){const k=i+j*n;d[k]=Math.min(d[k],d[k+1]+q,d[k+n]+q,d[k+n+1]+f,d[k+n-1]+f)}},
      row=j=>{for(let i=0;i<n;i++){const k=i+j*n,c=(M[k*6]+M[k*6+1])/255;if(c<.55||d[k]<16||this.reach[k]<8)continue;const x=L.x(k),z=L.z(k);A.clim(x,z);if(Math.abs(L.a[k]-A.rim(x,z))>60)continue;let v=A.wall(x,z,c);if(!v)continue;v*=smooth(16,46,d[k])*smooth(8,30,this.reach[k])*smooth(.09,.24,this.steep.a[k])*(1-.9*this.flat.a[k]);if(this.lineAt)v*=smooth(18,40,this.lineAt(x,z));rim.a[k]=v}};
    spread();yield .578;for(let j=0;j<n;j++){row(j);if(j%32===31)yield .579}}
  /* a spot on a hillside with a cliff in it. M: how much of one. b: the smooth lie of the hill there. The face stands on two and a half metres of ground, never less, because anything thinner is something a truck could push its nose through.
     edge: 1 on the face and right at the lip, where nothing grows */
  cliff(x,z,y,b,st,M,q){const s=Math.max(.16,st),A=this.atlas,C=M*CLIFF,F=Math.max(.5+.155*C,q*.9);let u=b-(this.lie.at(x,z)-50+26*this.n(x/2900+5,z/2900+61))+s*(3.4*this.n(x*.031+9,z*.031)+1.5*this.n(x*.12,z*.12+40));if(u<-34||u>40)return y;
    // columns, a stride across. Some stand out from the rest, and some lost their tops
    let top=0;if(q<3){const i=Math.floor(x/1.35+.3*this.n(x*.4,z*.4)),j=Math.floor(z/1.35+.3*this.n(x*.4+9,z*.4)),e=aHash(i,j,5);u+=s*(e-.5)*1.25;top=(aHash(i,j,6)-.5)*.10*C}
    const w=u/(s*F),ro=M*(w<=0?smooth(-15,-3,u):w>=1?1-smooth(1,5.5,u/s-F):1);if(ro>this.ro)this.ro=ro;
    if(w<=0)return y+M*Atlas.lift(u);const hi=M*Atlas.lift(Math.max(u,0));if(w>=1)return y+hi+top*(1-smooth(0,2.5,u/s-F));this.edge=1;const lo=-5*M;/* a ledge partway up */return y+lo+(hi+top*w-lo)*(w<.42?w*1.2:w<.56?.504+(w-.42)*.35:.553+(w-.56)*1.016)}
  /* What the desert and the snow do to a spot of ground after everything else, and the rimrock. Leaves the surface in ws */
  wild(x,z,y,st,fl,wood,s,q,b){this.edge=0;const M=this.rim?this.rim.at(x,z):0;if(M>.03){const r0=this.ro;y=this.cliff(x,z,y,b,st,M,q);if(this.ro>r0&&this.ro>.3)s=this.edge||this.ro>.55+.5*this.n(x*.21,z*.21+8)?ROCK:this.ro>.45?GRAVEL:s}
    const D=this.share(4,x,z),S=this.share(5,x,z);if(D>.01){const e=D*(1-fl);if(q<3){// small ledges, and slickrock that rolls
        const lg=smooth(-.05,.3,this.n(x*.043,z*.043+50))*e*smooth(.05,.3,st+.2*D),dome=smooth(0,.3,this.n(x*.02+80,z*.02))*e;if(dome>0)y+=dome*1.5*Math.abs(this.n(x*.07,z*.07+7));if(lg>0){const T=.46+.16*this.n(x*.02,z*.02+30),w=.35*this.n(x*.11,z*.11),f=y/T+w,b=Math.floor(f),u=f-b;y+=lg*((b+smooth(.62,.93,u)-w)*T-y)*.85}}
      if(this.what(x,z)===4){const v=this.n(x*.055+20,z*.055)+.5*(st-.35)+.25*this.n(x*.17,z*.17);s=fl>.5?v>.18?GRAVEL:SAND:v>-.02?ROCK:v>-.10?GRAVEL:v>-.34?SAND:DIRT;if(s===SAND&&q<3)y+=.035*Math.sin(x*1.9+z*.7+4*this.n(x*.2,z*.2))*D}}
    if(S>.01){const v=S+.5*(this.n(x*.045+7,z*.045)+.3*this.n(x*.19,z*.19));if(v>.42&&(s!==ROCK||st<.72&&v>.62)){if(q<3)y+=.30*smooth(.42,.9,v)*(1-smooth(-.4,.2,this.n(x*.045+7,z*.045)));s=SNOW}}
    this.ws=s;return y}

  /* trees, a 32 m block at a time. Which ones depends on where you are */
  block(i,j){const K=i*4096+j;let b=this.blocks.get(K);if(b)return b;b=[];this.blocks.set(K,b);const R=rng(Math.imul(i+5000,83492791)^Math.imul(j+5000,27644437)^this.seedN);
    for(let v=0;v<8;v++)for(let u=0;u<8;u++){const x=i*32+(u+R())*4,z=j*32+(v+R())*4,a=R(),big=R(),tone=R(),turn=R()*6.28;if(a>this.woods.at(x,z)*.82)continue;const Q=this.roadHere(x,z);if(Q&&Q[0]<ROADS[Q[4].kind].w+1.1+.8*big||this.creekNear(x,z)&&this.cd<this.cw+.9)continue;const l=this.pbin.get(Math.floor(x/32)*4096+Math.floor(z/32));if(l&&l.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+1.8))continue;
      const y=this.height(x,z),age=this.stand.at(x,z),m=this.what(x,z);if(this.edge||this.ro>.55&&tone<.8&&m!==4||this.pond&&y<this.pond.a[this.pond.id(x,z)]+.5)continue;const damp=this.flat.at(x,z),high=clamp(.42+(y-this.lie.at(x,z))/430,0,1);
      if(m===4){b.push({x,z,y,r:.13+.09*big,h:(3.1+2.6*big)*clamp(age*1.6,.6,1.1),kind:'juniper',k:5,tone,turn});continue}
      // cedar and fir in the bottoms, pine where it's dry, thin spires up top, and a few dead ones everywhere, more of them along the rimrock
      const h=(5.8+7*big*big+2*tone)*age;let k;if(m===2&&this.burnt(x,z)>.22+.5*((tone*31)%1))k=4;else if(tone>(this.rim&&this.rim.at(x,z)>.08?.87:.955))k=4;else if(m===1)k=damp>.4&&tone<.4?0:tone<.82?2:0;else if(m===3||m===5)k=tone<.12?0:3;else k=high>.74?tone<.35?0:3:damp>.4?tone<.60?1:0:tone<.36?0:tone<.66?1:tone<.84?2:3;b.push({x,z,y,r:.07+.024*h,h,kind:'pine',k,tone,turn})}
    return b}
  kind(t){return t.k}

  *make(){yield*this.raise();yield*this.water_();yield*this.plan();yield*this.wear();yield*this.cover()}
}
// a dry sheet gets named for its high point
const A_name=t=>t.peakName()+(t.share_?.[4]>.5?' Mesa':' Ridge');
if(typeof module!=='undefined')module.exports={Tract};
