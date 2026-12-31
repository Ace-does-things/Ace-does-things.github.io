/* Draws what's been done to the ground: ruts, holes, the piles beside them, and the dirt it turned up. terrain.js keeps track of it, this only shows it.
   The land is drawn in 25 cm pieces, which is too coarse for a tire track. So every square metre somebody's been in, close enough to tell, gets a second sheet of ground laid over it, twice as fine, with the cut taken out of it.
   The land underneath it tucks down out of the way. Farther off the land itself dips where the ruts are and they go in the picture that's laid over it, so a track across a hillside is still there from the next one.
   Nothing in here runs until there's a rut to draw, and after that only the few square metres under the tires get worked out again. */
"use strict";
const PANE=81,/* how far the land tucks down under a fine piece, by how coarse the land is there */TUCK=[1.3,2.6],/* how far off the fine ones go, by the Ground setting. Never past where the land itself is in 1 m pieces */SHARP=[10,21,28,34],/* as many metres as anybody could go, for keeping track of single square metres */WAY=1048576,
// what a spot's painted like: nothing special, turned dirt, mud, muskeg, snow
AS={plain:0,dirt:1,mud:2,mat:3,snow:4};
/* the same cloth the land wears, plus the cut. rut: how deep, how torn up, how wet (past half there's water standing in it), and how much of it is snow. Just barely torn up, under a tenth, is loose stuff that got scraped and piled:
   the bottom of it's a shade darker, the ridges are a shade lighter, and it's rough enough for the sun to find */
const rutCloth=(U,kind,big)=>{const m=groundCloth(U,kind==='red',big),own=m.onBeforeCompile,key=m.customProgramCacheKey,band=l=>`vec3(${[0,1,2].map(k=>(l.reduce((s,c)=>s+Math.pow(c[k]/255,2.2),0)/l.length).toFixed(3))})`;m.customProgramCacheKey=function(){return key.call(this)+'ruts'+kind};
  m.onBeforeCompile=s=>{own(s);s.vertexShader=s.vertexShader.replace('attribute float rock;','attribute float rock;attribute vec4 rut;varying vec4 vRut;').replace('vRock=rock;','vRock=rock;vRut=rut;');
    s.fragmentShader=s.fragmentShader.replace('flat varying vec3 vColor;','flat varying vec3 vColor;varying vec4 vRut;').replace('float under=rigShade(wq);diffuseColor.rgb*=gc*',`float rd=vRut.x*.6,rt=smoothstep(.1,.7,vRut.y),rw=smoothstep(.05,.4,vRut.z),rl=smoothstep(.02,.075,vRut.y)*(1.-smoothstep(.1,.22,vRut.y));cn=normalize(mix(cn,fn,.9*max(max(smoothstep(.015,.07,rd),rt),rl)));gc*=mix(1.,1.06-.05*air[20].x-.27*smoothstep(.003,.05,rd),rl);same=max(same,.6*smoothstep(.015,.07,rd));
gc=mix(gc,${band(PAINT[kind][MUD])}*(.92+.22*t1),rt*(.45+.5*rw));wet=max(wet,rw);gc*=1.-.36*smoothstep(.02,.34,rd);
float under=rigShade(wq);diffuseColor.rgb*=gc*`).replace('roughnessFactor=mix(roughnessFactor,.95,cov);',/* torn up mud's rough however wet it is. Without this a whole flake of it would catch the sun at once and go white */'roughnessFactor=mix(max(roughnessFactor,.62*rt*(1.-pud)),.95,cov);').replace('#include <alphamap_fragment>',`if(vRut.w>.01){vec3 ice=vec3(.72,.78,.84)*mix(vec3(1.),vec3(.64,.75,.90),smoothstep(.02,.36,rd));if(air[20].y>.01){float q=vRut.w*smoothstep(.0,.35,air[20].y);diffuseColor.rgb=mix(diffuseColor.rgb,ice*under,q);cov=max(cov,q);}else diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.88,.97),vRut.w*smoothstep(.02,.25,rd));}
{float w=smoothstep(.55,.8,vRut.z)*smoothstep(.55,.9,fn.y)*(1.-cov)*smoothstep(.35,.9,under);pud=max(pud,w*.85);diffuseColor.rgb*=1.-.35*w;}
#include <alphamap_fragment>`)};return m};

class Rutwork{
  constructor(trail,U){const w=trail.w;this.T=trail;this.w=w;this.R=w.ruts;this.big=!!w.near;this.mat=rutCloth(U,trail.kind,this.big?'big':'');this.live=new Map();this.pool=[];this.todo=[];this.short=[];this.wet=[];this.dirty=new Set();this.out=new Set();this.marked=new Map();this.at=null;this.v=-1;this.p=[0,0,0,0,0,0,0];
    this.X=new Float32Array(25);this.Y=new Float32Array(25);this.Z=new Float32Array(25);this.K=new Int32Array(25);this.c=new Float32Array(PANE);this.b=new Float32Array(121);this.s=new Float32Array(121);const pic=this.big?null:{n:GW,m:2047,bits:0,tc:trail.tcol,tn:trail.tnrm,col:trail.tcol.image.data,nrm:trail.tnrm.image.data};this.pic=()=>pic||w.near;
    // one to start with, so the phone gets the paint ready while the map's loading and not when you first leave a mark
    this.pool.push(this.sheet_());
    // a square of land that doesn't get made till somebody looks at it gets its ruts then
    if(!this.big)for(const L of[0,1]){const l=trail.land.level[L],n=GN/64>>L;l.forEach((t,k)=>{const own=t.cut;if(own)t.cut=()=>{const m=own();this.dress(L,k%n-n/2,(k/n|0)-n/2);return m}})}}
  free(){for(const o of[...this.live.values(),...this.pool])o.g.dispose();this.mat.dispose()}
  // the button on the pause screen. It's not there till there's something to smooth over, and never on a job
  rake(){App.sim.rise(()=>this.R.clear());this.keep();App.draw(.001);$('smooth').hidden=this.none=true;Lay.tight();Sound.play('dig',{vol:.6,bus:'ui'});App.toastG('Like nobody was ever here.');$('resume').focus()}

  /* ---------- the land the way it was made ---------- */
  // a corner of the land: i and j are in 25 cm steps from the middle of the map. Goes in slot k. False past the edge of what there is
  corner(i,j,k){const w=this.w,{X,Y,Z,K}=this;if(this.big){const W=w.near;if(i<W.i0||j<W.j0||i>=W.i1||j>=W.j1)return false;const o=(i&W.m)|((j&W.m)<<W.bits);nudge(i,j);X[k]=(i+nudge.x)*.25;Z[k]=(j+nudge.z)*.25;Y[k]=W.h[o];K[k]=o;return true}
    i+=GN/2;j+=GN/2;if(i<0||j<0||i>GN||j>GN)return false;const o=i+j*GW;X[k]=i*CELL-HALF+w.jx[o];Z[k]=j*CELL-HALF+w.jz[o];Y[k]=w.h[o];K[k]=o;return true}
  // how far down it's been pushed anywhere within a step of here, or how high it's piled. What the coarse land dips by, so a rut still has a bottom from far off
  dip(i,j){const R=this.R;i*=2;j*=2;let hi=0,lo=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const c=R.at(i+a,j+b);if(c>hi)hi=c;if(c<lo)lo=c}return hi>.02?hi:hi+lo}

  /* ---------- pieces ---------- */
  // is there a fine piece on this square metre?
  has(a,b){const o=this.live.get(Ruts.key(a>>3,b>>3));return o?o.slot[a&7|(b&7)<<3]>=0:false}
  // how covered a corner is. 2: everything touching it, so it can get out of the way. 1: some of it, so it has to meet them exactly. 0: not at all
  under(i,j){const a=i>>2,b=j>>2,x=!(i&3),z=!(j&3);let n=0,t=1;if(this.has(a,b))n++;if(x){t++;if(this.has(a-1,b))n++}if(z){t++;if(this.has(a,b-1))n++}if(x&&z){t++;if(this.has(a-1,b-1))n++}return n===t?2:n?1:0}
  // anything there to draw?
  cutIn(q,p){const x=(p&7)*8,z=(p>>3)*8,c=q.c;for(let j=0;j<9;j++)for(let i=0;i<9;i++){const u=x+i,v=z+j,d=u<64&&v<64?c[u|v<<6]:this.R.at(q.a*64+u,q.b*64+v);if(d>.004||d<-.004)return true}return false}
  sheet_(){const o=this.pool.pop();if(o)return o;const s={cap:0,slot:new Int8Array(64),/* what the cut looked like last time each piece was made, and what the chip hasn't seen yet */sum:new Int32Array(64),out:new Uint8Array(64),g:null,m:null};this.room(s,24);s.m=new T.Mesh(s.g,this.mat);s.m.receiveShadow=true;s.m.matrixAutoUpdate=false;s.m.visible=false;/* painted with the rest of the ground, after whatever's standing on it */s.m.renderOrder=LATE;this.T.scene.add(s.m);return s}
  // room for this many pieces. Hardly any square fills up, so they start small
  room(s,cap){const n=cap*PANE,old=s.g,pos=new Float32Array(n*3),nat=new Float32Array(n*3),paint=new Uint8Array(n*4),rut=new Uint8Array(n*4),kind=new Uint8Array(n),deep=new Uint8Array(n),fold=new Uint16Array(cap*384);if(old){fold.set(s.fold);pos.set(s.pos);nat.set(s.nat);paint.set(s.paint);rut.set(s.rut);kind.set(s.kind);deep.set(s.deep)}
    const g=new T.BufferGeometry(),cb=new T.InterleavedBuffer(paint,4),at=(a,k,z)=>{const b=new T.BufferAttribute(a,k,z);b.setUsage(T.DynamicDrawUsage);return b};g.setAttribute('position',at(pos,3));g.setAttribute('color',new T.InterleavedBufferAttribute(cb,3,0,true));g.setAttribute('rock',new T.InterleavedBufferAttribute(cb,1,3,true));g.setAttribute('rut',at(rut,4,true));g.setIndex(at(fold,1));g.boundingSphere=old?old.boundingSphere:new T.Sphere(V3(),1);
    Object.assign(s,{cap,g,pos,nat,paint,rut,kind,deep,fold,cb});if(s.m)s.m.geometry=g;old?.dispose();g.setDrawRange(0,(s.n||0)*384)}
  // start drawing a square
  open(q){if(this.live.has(q.K))return;let any=false;for(let p=0;p<64;p++)if(this.cutIn(q,p)){this.todo.push([q,p]);any=true}if(!any)return;this.clean(q.K);this.begin(q)}
  begin(q){const o=this.sheet_(),on=!!this.T.org;/* where the land goes on forever its corners are kept as how far they are from their own square's, so these are too */o.x0=on?(q.a>>1)*16:0;o.z0=on?(q.b>>1)*16:0;o.m.position.set(o.x0,0,o.z0);o.m.updateMatrix();o.q=q;o.n=0;o.lo=1e9;o.hi=-1e9;o.slot.fill(-1);o.m.visible=false;this.live.set(q.K,o);return o}
  // and stop. The land takes over again, and it goes in the picture
  shut(o){const q=o.q;this.live.delete(q.K);o.m.visible=false;o.g.setDrawRange(0,0);this.pool.push(o);for(let p=0;p<64;p++)if(o.slot[p]>=0)this.tuck(q.a*8+(p&7),q.b*8+(p>>3));this.stain(q)}
  /* one square metre: nine spots a side. The land's own corners, and the middles between them, so where nothing's been cut it lies exactly on the land it covers */
  piece(q,p){let o=this.live.get(q.K);if(!o)o=this.begin(q);let s=o.slot[p];if(s>=0){this.cut(o,s,true);return}const ca=q.a*32+(p&7)*4,cb=q.b*32+(p>>3)*4,{X,Y,Z,K,R}=this,W=this.pic(),so=SOIL_;for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(!this.corner(ca+i,cb+j,i+j*5)){this.short.push([q,p]);return}/* the big maps haven't got here yet. It'll try again when they have */
    if(o.n>=o.cap)this.room(o,o.cap<48?48:64);s=o.slot[p]=o.n++;const{nat,paint,x0,z0}=o,col=W.col,n0=s*PANE,steep=Math.hypot(Y[14]-Y[10],Y[22]-Y[2]),flat=Math.round(255*(1-smooth(.035,.11,steep)));
    for(let j=0;j<9;j++)for(let i=0;i<9;i++){const a=(i>>1)+(j>>1)*5,x=i&1,z=j&1,odd=(i>>1)+(j>>1)&1,A=x&&z&&!odd?a+1:a,B=!x&&!z?a:x&&!z?a+1:!x?a+5:odd?a+6:a+5,n=n0+i+j*9,o3=n*3,o4=n*4,c=K[a]*4,px=(X[A]+X[B])/2,pz=(Z[A]+Z[B])/2;nat[o3]=px-x0;nat[o3+1]=(Y[A]+Y[B])/2;nat[o3+2]=pz-z0;paint[o4]=col[c];paint[o4+1]=col[c+1];paint[o4+2]=col[c+2];paint[o4+3]=col[c+3]}
    this.kinds(o,s,flat);let lo=1e9,hi=-1e9;for(let k=0;k<25;k++){if(Y[k]<lo)lo=Y[k];if(Y[k]>hi)hi=Y[k]}o.lo=Math.min(o.lo,lo);o.hi=Math.max(o.hi,hi);const b=o.g.boundingSphere;b.center.set(q.a*8+4-x0,(o.lo+o.hi)/2,q.b*8+4-z0);b.radius=Math.hypot(5.9,(o.hi-o.lo)/2+.7);
    o.cb.addUpdateRange(n0*4,PANE*4);o.cb.needsUpdate=true;this.cut(o,s);o.g.setDrawRange(0,o.n*384);o.m.visible=true;this.tuck(q.a*8+(p&7),q.b*8+(p>>3))}
  // what each spot's made of. flat: whether water would stand there, 0 to 255
  kinds(o,s,flat){const so=SOIL_,{nat,kind,deep,x0,z0}=o;for(let n=s*PANE,e=n+PANE;n<e;n++){this.R.soil(nat[n*3]+x0,nat[n*3+2]+z0,so);const k=so.k,u=so.s;kind[n]=k===MIRE?AS.mud:k===MAT?AS.mat:k===DRIFT?AS.snow:u===DIRT||u===GRASS||u===DUFF?AS.dirt:AS.plain;deep[n]=k===DRIFT?Math.min(255,so.d*200):k===MIRE?Math.round(flat*clamp(1.5-so.p/50,.3,1)):flat}}
  // take the cut out of it. maybe: only if it's any different from last time, to half a millimeter
  cut(o,s,maybe){const{nat,pos,rut,kind,deep,fold,x0,z0}=o,{R,c:H,b:G,s:S}=this,q=o.q,n0=s*PANE,p=o.slot.indexOf(s),u0=(p&7)*8-1,v0=(p>>3)*8-1,i0=q.a*64+u0,j0=q.b*64+v0,C=u0>=0&&v0>=0&&u0<54&&v0<54?q.c:null;let sum=0;/* the spots it covers and one more all the way around. No corner's ever nudged farther than that */for(let j=0,k=0;j<11;j++)for(let i=0;i<11;i++,k++){const v=S[k]=C?C[u0+i|v0+j<<6]:R.at(i0+i,j0+j);G[k]=v<0?-v:v;sum=Math.imul(sum,31)+Math.round(v*2000)|0}if(maybe&&!q.t&&sum===o.sum[s])return;o.sum[s]=sum;
    for(let e=0;e<PANE;e++){const n=n0+e,i=n*3,u=n*4,x=nat[i],z=nat[i+2],su=(x+x0)*8-i0,sv=(z+z0)*8-j0,sk=(su|0)+(sv|0)*11,fu=su%1,sl=S[sk]+(S[sk+1]-S[sk])*fu,c=H[e]=sl+(S[sk+11]+(S[sk+12]-S[sk+11])*fu-sl)*(sv%1),g=e%9+1+((e/9|0)+1)*11,/* the paint runs a little past the edge of the cut, so it's a line and not a saw */a=(G[g]*4+(G[g-1]+G[g+1]+G[g-11]+G[g+11])*2+G[g-12]+G[g-10]+G[g+10]+G[g+12])/16,k=kind[n],scuff=.085*smooth(.002,.010,a);pos[i]=x;pos[i+1]=nat[i+1]-c;pos[i+2]=z;rut[u]=c>0?Math.min(255,c*425):0;let t=0,w=0,f=0;
      if(k===AS.mud){t=smooth(.006,.035,a);w=.5*t+(c>.05?.5*smooth(.06,.13,c)*deep[n]/255:0)}else if(k===AS.dirt)t=Math.max(scuff,.75*smooth(.012,.05,a));else if(k===AS.plain)t=scuff;else if(k===AS.mat){if(c>.02&&R.worn(Math.round((x+x0)*8),Math.round((z+z0)*8))>=1){t=1;w=1}else w=.4*smooth(.01,.04,a)+.6*smooth(.05,.10,c)*deep[n]/255}else if(k===AS.snow)f=smooth(.003,.025,a)*(c>0?1-smooth(deep[n]/200*.9,deep[n]/200,c):1);
      rut[u+1]=t*255;rut[u+2]=w*255;rut[u+3]=f*255}
    // fold each little square along the rut instead of across it. Where nothing's been cut, the way the land folds
    let turned=false;for(let j=0,k=s*384;j<8;j++)for(let i=0;i<8;i++,k+=6){const e=i+j*9,A=n0+e,B=A+1,C=A+10,D=A+9,d=Math.abs(H[e]-H[e+10])-Math.abs(H[e+1]-H[e+9]),ac=d<-.004||d<=.004&&(i>>1)+(j>>1)&1;if(fold[k+1]===(ac?C:D)&&fold[k]===A)continue;turned=true;fold[k]=A;if(ac){fold[k+1]=C;fold[k+2]=B;fold[k+3]=A;fold[k+4]=D;fold[k+5]=C}else{fold[k+1]=D;fold[k+2]=B;fold[k+3]=B;fold[k+4]=D;fold[k+5]=C}}
    o.out[s]|=turned?3:1;this.out.add(o)}
  // hand the chip what's changed, in long stretches and not piece by piece. Every time it's handed something costs about the same, however little it is
  ship(){for(const o of this.out){const a=o.g.attributes;this.run(o.out,1,a.position,PANE*3);this.run(o.out,1,a.rut,PANE*4);this.run(o.out,2,o.g.index,384);o.out.fill(0)}this.out.clear()}
  run(d,bit,t,n){for(let s=0,a=-1,b=0;s<=64;s++)if(s<64&&d[s]&bit){if(a<0)a=s;b=s}else if(a>=0&&(s>b+8||s===64)){touch(t,a*n,(b-a+1)*n);a=-1}}

  /* ---------- the land underneath ---------- */
  // the 25 corners of one square metre: down out of the way, or dipped, or back where they were
  tuck(a,b){for(let j=b*4;j<=b*4+4;j++)for(let i=a*4;i<=a*4+4;i++)this.low(i,j)}
  low(i,j){if(!this.corner(i,j,0))return;const y=this.Y[0],u_=this.under(i,j),h=u_>1,d=h?0:u_?this.R.cut(this.X[0],this.Z[0]):this.dip(i,j);for(let L=0;L<2;L++){if(L&&(i|j)&1)break;const u=i>>L,v=j>>L,a=u>>6,b=v>>6,p=u&63,q=v&63,Y=y-(h?TUCK[L]:d);this.poke(L,a,b,p,q,Y);if(!p)this.poke(L,a-1,b,64,q,Y);if(!q)this.poke(L,a,b-1,p,64,Y);if(!p&&!q)this.poke(L,a-1,b-1,64,64,Y)}}
  // the square of land that has this corner, if it's been built
  land(L,a,b){if(this.big)return this.T.tile(L,a,b,false)?.g;const l=this.T.land.level[L],n=GN/64>>L,i=a+n/2,j=b+n/2;return i<0||j<0||i>=n||j>=n?null:l[i+j*n]?.m?.geometry}
  poke(L,a,b,p,q,y){const g=this.land(L,a,b);if(!g)return;const t=g.attributes.position,k=(p+q*65)*3+1;if(t.array[k]===y)return;t.array[k]=y;const r=t.updateRanges;if(r.length>20){t.clearUpdateRanges();t.addUpdateRange(0,t.array.length)}else{const e=r[r.length-1];if(e&&k>=e.start&&k-e.start<800)e.count=Math.max(e.count,k-e.start+1);else t.addUpdateRange(k,1)}t.needsUpdate=true}
  // a square of land, before anybody's seen it: take what's been done to it out of it
  dress(L,a,b){if(L>1)return;const s=16<<L,x=a*s/8,z=b*s/8,n=s/8;for(let j=z;j<z+n;j++)for(let i=x;i<x+n;i++){const q=this.R.sq(i,j);if(q)this.sag(q)}}
  // the big maps build theirs as you go, and build over them. Whoever did it, its paint is new, and how far apart its corners are says which one it is
  built(l){for(const t of l){if(t.dug===t.cb.version)continue;t.dug=t.cb.version;const P=t.g.attributes.position.array,m=t.m.position,s=Math.round((P[192]-P[0])/16);if(s<3)this.dress(s>>1,Math.round((m.x+P[0])/s/16),Math.round((m.z+P[2])/s/16))}}
  // the same for everything in one 8 metre square
  sag(q){for(let j=q.b*32;j<=q.b*32+32;j++)for(let i=q.a*32;i<=q.a*32+32;i++)if(this.dip(i,j)||this.under(i,j))this.low(i,j)}

  /* ---------- the picture ---------- */
  /* one square, 32 dots a side, 25 cm each. Mud turns the dots wet, and everything else leans them the way the sides of the rut lean, so the sun finds it */
  stain(q){const W=this.pic(),a=q.a*32+(this.big?0:GN/2),b=q.b*32+(this.big?0:GN/2);if(this.big&&(a<W.i0||b<W.j0||a+32>W.i1||b+32>W.j1)||!this.big&&(a<0||b<0||a+32>GW||b+32>GW))return;const so=SOIL_,R=this.R,C=(i,j)=>{i*=2;j*=2;return(R.at(i,j)*2+R.at(i-1,j)+R.at(i+1,j)+R.at(i,j-1)+R.at(i,j+1))/6};let m=this.marked.get(q.K),any=false;
    for(let j=0;j<32;j++)for(let i=0;i<32;i++){const x=q.a*32+i,z=q.b*32+j,c=C(x,z),u=(C(x+1,z)-C(x-1,z))*2,v=(C(x,z+1)-C(x,z-1))*2;if(Math.abs(c)<.004&&Math.abs(u)+Math.abs(v)<.02)continue;const o=((a+i&W.m)|0)+((b+j&W.m)*W.n),k=o*4;if(!m){m={q:q.K,a,b,col:new Uint8Array(4096),nrm:new Uint8Array(4096)};for(let y=0;y<32;y++)for(let e=0;e<32;e++){const f=((a+e&W.m)+(b+y&W.m)*W.n)*4,g=(e+y*32)*4;for(let h=0;h<4;h++){m.col[g+h]=W.col[f+h];m.nrm[g+h]=W.nrm[f+h]}}this.marked.set(q.K,m)}any=true;
      R.soil(x*.25,z*.25,so);const dry=so.k===FIRM||so.k===LOOSE,t=dry?smooth(.003,.03,Math.abs(c)):smooth(.012,.06,Math.abs(c)),mud=so.k===MIRE||so.k===MAT,N=W.nrm,D=W.col,ny=Math.max(.2,(N[k+1]-127.5)/127.5),sx=-(N[k]-127.5)/127.5/ny-u,sz=-(N[k+2]-127.5)/127.5/ny-v,l=127.5/Math.sqrt(1+sx*sx+sz*sz);N[k]=127.5-sx*l;N[k+1]=127.5+l;N[k+2]=127.5-sz*l;
      if(mud){if(D[k+3]<200)D[k+3]=Math.round(lerp(D[k+3],SOAK,t));for(let h=0;h<3;h++)D[k+h]*=1-.22*t}else if(c>0){const f=1-(so.k===DRIFT?.10:.18)*t;for(let h=0;h<3;h++)D[k+h]*=f}}
    if(any)this.send(W,a,b)}
  // take it back out
  clean(K){const m=this.marked.get(K);if(!m)return;this.marked.delete(K);const W=this.pic();if(this.big&&(m.a<W.i0||m.b<W.j0||m.a+32>W.i1||m.b+32>W.j1))return;for(let y=0;y<32;y++)for(let e=0;e<32;e++){const f=((m.a+e&W.m)+(m.b+y&W.m)*W.n)*4,g=(e+y*32)*4;for(let h=0;h<4;h++){W.col[f+h]=m.col[g+h];W.nrm[f+h]=m.nrm[g+h]}}this.send(W,m.a,m.b)}
  send(W,a,b){Backcountry.prototype.push.call(this.T,W,a,b,a+32,b+32);this.blur=true}
  // smaller copies of the picture, for far off. Once in a while is plenty
  mip(){this.blur=false;this.wait=2;const W=this.pic(),G=App.gl,gl=G.getContext();for(const t of[W.tc,W.tn]){const p=G.properties.get(t).__webglTexture;if(p){G.state.bindTexture(gl.TEXTURE_2D,p);gl.generateMipmap(gl.TEXTURE_2D);G.state.unbindTexture?.()}}}
  // the big maps paint new ground as you come up on it. a, b, c, d: which dots
  painted(...r){this.wet.push(r)}
  dry(){const W=this.w.near;for(const[K,m]of this.marked)if(m.a<W.i0||m.b<W.j0||m.a+32>W.i1||m.b+32>W.j1)this.marked.delete(K);for(const[a,b,c,d]of this.wet)for(let j=b>>5;j<d>>5;j++)for(let i=a>>5;i<c>>5;i++){const K=Ruts.key(i,j);this.marked.delete(K);const q=this.R.sq(i,j);if(q&&!this.live.has(K))this.stain(q)}this.wet.length=0;this.todo.push(...this.short);this.short.length=0}

  /* ---------- every frame ---------- */
  // the ground itself changed here: a slide, a washout, a shovel. Do it over
  redo(x,z,r){for(const o of[...this.live.values()]){const q=o.q;if(Math.abs(q.a*8+4-x)>r+4||Math.abs(q.b*8+4-z)>r+4)continue;this.live.delete(q.K);o.m.visible=false;this.pool.push(o);this.open(q)}}
  // different weather, different ruts. Everything goes back the way it was made and starts over
  over(){for(const K of[...this.marked.keys()])this.clean(K);const all=new Set([...this.R.hit,...[...this.live.values()].map(o=>o.q)]);for(const o of this.live.values()){o.m.visible=false;this.pool.push(o)}this.live.clear();this.todo.length=this.short.length=0;for(const q of all)for(let j=q.b*32;j<=q.b*32+32;j++)for(let i=q.a*32;i<=q.a*32+32;i++)this.low(i,j);for(const q of this.R.m.values()){this.sag(q);this.stain(q)}this.R.hit.clear();this.at=null}
  // all of it at once: when a map opens with ruts already in it
  all(){const R=this.R;R.close();for(const q of R.m.values()){this.sag(q);this.stain(q)}R.hit.clear();R.fresh=false;this.wrote=R.n;if(this.blur)this.mip()}
  tick(dt,p,cam){const R=this.R,c=cam.position,far=SHARP[this.T.q.land??2],gap=(a,b)=>{const x=a*8+4,z=b*8+4;return Math.min(Math.max(Math.abs(x-p[0]),Math.abs(z-p[2])),Math.max(Math.abs(x-c.x),Math.abs(z-c.z)))};if(this.T.shown)this.built(this.T.shown);if(R.fresh){R.fresh=false;this.over()}if(this.wet.length&&!this.w.job)this.dry();const none=!!App.job||!R.any;if(none!==this.none)$('smooth').hidden=this.none=none;
    // plants go under as the snow comes up, and come back when it melts
    if(Math.abs(R.deep-(this.sown||0))>.12){this.sown=R.deep;if(this.T.at)this.T.at=[1e9,1e9]}
    // thirty times a second is plenty. The tire's sitting on whatever's a moment behind
    if(R.hit.size&&(this.pace=(this.pace||0)+dt)>.022){this.pace=0;const D=this.dirty;D.clear();for(const q of R.hit)for(let p=0;p<64;p++){const f=q.h[p];if(!f)continue;q.h[p]=0;const a=q.a*8+(p&7)+WAY,b=q.b*8+(p>>3)+WAY;for(let j=f&8?-1:0;j<=(f&16?1:0);j++)for(let i=f&2?-1:0;i<=(f&4?1:0);i++)D.add((a+i)*WAY*2+b+j)}R.hit.clear();
      for(const k of D){const a=Math.floor(k/WAY/2)-WAY,b=k%(WAY*2)-WAY,q=R.sq(a>>3,b>>3),i=a&7|(b&7)<<3;if(!q)continue;this.T.pluck?.(a,b);if(this.live.has(q.K)||gap(q.a,q.b)<far){const on=this.live.get(q.K);if(on&&on.slot[i]>=0||this.cutIn(q,i)){if(!on)this.clean(q.K);this.piece(q,i)}}else{this.tuck(a,b);if(!this.later?.has(q.K))(this.later??=new Set()).add(q.K)}}
      if(this.later?.size){for(const K of this.later){const q=R.m.get(K);if(q&&!this.live.has(K)){this.clean(K);this.stain(q)}}this.later.clear()}}
    if(R.v!==this.v&&!((this.hold=(this.hold||0)-dt)>0)){this.v=R.v;this.hold=1;for(const o of this.live.values())for(let i=0;i<64;i++){const s=o.slot[i];if(s<0)continue;const n=s*PANE*3,N=o.nat,steep=Math.hypot(N[n+(8+4*9)*3+1]-N[n+4*9*3+1],N[n+(4+8*9)*3+1]-N[n+4*3+1]);this.kinds(o,s,Math.round(255*(1-smooth(.035,.11,steep))));this.cut(o,s)}}
    const now=this.at;if(!now||Math.abs(now[0]-p[0])+Math.abs(now[1]-p[2])>1.5||Math.abs(now[2]-c.x)+Math.abs(now[3]-c.z)>2||now[4]!==far){this.at=[p[0],p[2],c.x,c.z,far];if(R.m.size||R.far.size||this.live.size){R.tidy(p[0],p[2],60,this.live);for(const o of[...this.live.values()])if(gap(o.q.a,o.q.b)>far+3)this.shut(o);
        for(const[u,v]of[[p[0],p[2]],[c.x,c.z]])for(let j=Math.floor((v-far)/8);j<=Math.floor((v+far)/8);j++)for(let i=Math.floor((u-far)/8);i<=Math.floor((u+far)/8);i++)if(gap(i,j)<far){const q=R.sq(i,j);if(q)this.open(q)}}}
    for(let k=0;k<10&&this.todo.length;k++){const[q,i]=this.todo.shift();const o=this.live.get(q.K);if(o&&o.slot[i]<0)this.piece(q,i)}
    if(this.out.size)this.ship();
    this.wait=(this.wait||0)-dt;if(this.blur&&!(this.wait>0))this.mip();
    // write it down every half a minute, if there's anything new
    if(this.going)this.going=!this.going.next().done&&this.going;else if((this.due=(this.due??30)-dt)<0){this.due=30;this.going=this.away()}}
  *away(){const R=this.R,n=R.n;if(n===(this.wrote??0))return;const k=Tracks.name(this.w),id=App.run?.id;if(!k)return;const o=yield*R.pack();this.wrote=n;Tracks.put(k,{...o,id})}
  // all of it, right now. You're stopping, or the phone's about to take the page away
  keep(){this.going=null;this.due=30;for(const _ of this.away());}
}
// how the picture says "wet" (its fourth number, 0 to 255)
const SOAK=64;
/* ---------- still there next time ----------
   What you did to the ground goes in the big drawer (Vault, in open.js) and not the one your rigs and the campaign are in, so it can't ever crowd those out. It's the last eight maps you were on. A job keeps its own, for as long as it takes.
   The Test yard gets raked every time you drive out, or a mud pit wouldn't tell you anything about a truck the second time through */
const Tracks={name(w){return App.job?'rut-job':w.map==='yard'?'':'rut-'+w.map+'-'+w.seed},
  put(k,o){(async()=>{if(k!=='rut-job'){const l=(Store.local('ruts')||[]).filter(x=>x!==k);if(o.d.length||o.s?.length)l.push(k);else await Vault.drop(k);while(l.length>8)await Vault.drop(l.shift());Store.local('ruts',l);if(!l.includes(k))return}await Vault.put(k,o)})().catch(()=>{})},
  // some phones never answer when you open that drawer. A second's long enough to wait
  get(k){return Promise.race([Vault.get(k),new Promise(ok=>setTimeout(ok,1000))]).then(o=>o?.v===1?o:null).catch(()=>null)},
  // you've been here before
  async load(w){const k=Tracks.name(w);if(!k||k==='rut-job'||!(Store.local('ruts')||[]).includes(k))return;const o=await this.get(k);if(o)w.ruts.back(o)}};

// asks for whichever land you're on right then. If the button knew one by name, that whole mountain would stay in memory after you went home
document.getElementById('smooth').onclick=()=>App.trail.cuts.rake();
