/* What cutting down a tree looks like, from a foot away: the trunk with your cuts in it, the stump, logs with their rings, boughs, the saw with its chain going, gloves, an axe, wedges
   and the lines on the ground. saw.js decides what's happening, timber.js works out why. Nothing in here changes anything.
   A trunk is built in the cut's own directions: s toward where it's going to fall, b to the left of that, y up from the ground at its foot. */
"use strict";
const Bark={
  mats(){return this.M??={bark:matte('#ffffff',{vertexColors:true,side:T.DoubleSide,envMapIntensity:.4}),end:plain(new T.MeshStandardMaterial({map:this.rings(),roughness:.92,metalness:0,envMapIntensity:.4,side:T.DoubleSide})),raw:matte('#ffffff',{vertexColors:true,roughness:.95,side:T.DoubleSide,envMapIntensity:.45}),dark:new T.MeshBasicMaterial({color:'#14100c',side:T.DoubleSide})}},
  // the end of a log: rings closing in on a middle that isn't quite in the middle, darker heartwood, and the saw's marks running across
  rings(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),sap=X(HUE.sand,HUE.tan,.42),heart=X(HUE.tan,HUE.rust,.28),ring=X(HUE.earth,HUE.tan,.35);g.fillStyle=X(HUE.umber,HUE.coal,.45);g.fillRect(0,0,256,256);
    for(let i=26;i>0;i--){const u=i/26,r=122*Math.pow(u,.94),x=128+7*(1-u),y=128-5*(1-u);g.beginPath();for(let k=0;k<=30;k++){const a=k/30*TAU,q=r*(.985+.03*vn(k%30*.5,i*.21,4));g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fillStyle=X(u<.52?heart:sap,ring,.10+.16*h2(i,2));g.fill();g.lineWidth=u<.52?1.3:.9;g.strokeStyle=X(ring,HUE.earth,.3+.4*h2(i,5));g.globalAlpha=.75;g.stroke();g.globalAlpha=1}
    g.globalAlpha=.10;g.strokeStyle=X(HUE.umber,HUE.earth,.4);for(let i=0;i<34;i++){g.lineWidth=.6+1.6*h2(i,7);g.beginPath();const y=i*7.7+4*h2(i,8);g.moveTo(0,y);g.quadraticCurveTo(128,y+9*(h2(i,9)-.5),256,y+5);g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t},
  // bark for each kind of tree: the plates and what's down in the cracks between them
  tone(k){return(this.t_??={})[k]??=({fir:[X(_e,_u,.55),X(_u,_k,.05)],hemlock:[X(_e,_u,.3),X(_u,HUE.coal,.3)],pine:[X(_e,_r,.34),X(_u,HUE.coal,.25)],larch:[X(_e,_r,.24),X(_u,HUE.coal,.2)],alpine:[X(_g,_u,.4),X(_u,HUE.coal,.3)],snag:[X(_s,_g,.45),X(_g,_u,.5)],juniper:[X(_e,_g,.3),X(_u,HUE.coal,.2)]}[k]||[X(_e,_u,.4),_u]).map(lin)},
  // not quite round, and ridged. The same at every height, so two pieces of one tree fit back together
  lump(a){const n=a/TAU*28;return 1+.035*(vn(Math.cos(a)*1.7+5,Math.sin(a)*1.7+5,3)-.5)+(Math.round(n)&1?.022:-.014)},
  soup(){const p=[],c=[];return{p,c,tri(a,b,d,k){p.push(...a,...b,...d);for(let i=0;i<3;i++)c.push(k[0],k[1],k[2])},geo(){const g=tri3(p);g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}}},
  angles(C,broke){const l=[];for(let i=0;i<28;i++)l.push(i/28*TAU);if(C){const add=s=>{const u=s/C.R;if(Math.abs(u)<.995){const a=Math.acos(u);for(const q of[a,TAU-a])l.push(q-2e-4,q+2e-4)}};add(Timber.apex(C));if(C.flat>0&&C.flat<1)add(C.R-(C.R-Timber.apex(C))*C.flat);if(broke)add(-C.R+C.back)}return l.sort((a,b)=>a-b)},
  /* which part of the cut a spot's in: 0 behind the hinge, 1 the hinge, 2 the face. And how high the wood stops there, looking up from the stump or down from the tree */
  part(C,s,b){return s>Timber.apex(C)-1e-9&&C.flat>=1?2:s<Timber.edge(C,b)-1e-9&&C.back>0?0:1},
  tops(C,o,part,s,b){const spl=k=>h2(Math.round(s*60),Math.round(b*70),k),mid=C.yf+Math.max(0,C.up)*.6;return part===2?C.yf:part===0?C.yf+C.up:o.chair?C.yf+o.chair*(.86+.28*spl(3)):mid+.012+(o.clean?.004:.055)*spl(5)},
  lows(C,o,part,s,b){const spl=k=>h2(Math.round(s*60),Math.round(b*70),k),mid=C.yf+Math.max(0,C.up)*.6,sf=Timber.apex(C);return part===2?C.yf+Math.max(.002,(s-sf)*Math.tan(Math.min(1.25,C.open))):part===0?C.yf+C.up+Timber.KERF:o.chair?C.yf+o.chair*(.86+.28*spl(3))+.01:mid-(o.clean?.002:.05)*spl(6)},
  /* a length of trunk with a cut at one end of it. T: the tree out of timber.js. y0 to y1. at: 'top' for a stump, 'low' for what stands on it, or nothing for a plain piece.
     o: {broke, chair, lean, wedge: the face is out} Its two materials are bark and sawn wood */
  column(W,y0,y1,C,at,o={}){const S=this.soup(),V=this.soup(),caps=[],uv=[],D=C?Timber.side(C):[0,1,1,0],lx=o.lean?.[0]||0,lz=o.lean?.[1]||0,[hi,lo]=this.tone(W.wood),A=this.angles(C,o.broke),open=C&&C.flat>=1&&C.slope>=1,P=(s,b,y)=>[D[0]*s+D[2]*b+lx*y,y,D[1]*s+D[3]*b+lz*y],
      on=(a,y,k=1)=>{const r=Timber.fat(W,y)*this.lump(a)*k;return P(Math.cos(a)*r,Math.sin(a)*r,y)},joint=C?C.yf+Math.max(0,C.up)*.6:0,
      end=(a,low)=>{if(!C)return low?y0:y1;const s=Math.cos(a)*C.R,b=Math.sin(a)*C.R,k=this.part(C,s,b);if(k===2&&!open||k!==2&&!o.broke)return joint;return low?this.lows(C,o,k,s,b):this.tops(C,o,k,s,b)},n=A.length;
    const L=[];{const a=at==='low'?C.yf+.45:y0,z=at==='top'?C.yf-.12:y1;for(let y=a;y<z;y+=Math.max(.16,.35*Math.min(1,.4+y*.25)))L.push(y);if(at!=='low'&&L[L.length-1]>z-.05)L.pop();L.push(z)}
    // the bark, ring by ring
    const ring=y=>A.map(a=>on(a,y)),R=[];if(at==='low')R.push(A.map(a=>on(a,end(a,true))));for(const y of L)R.push(ring(y));if(at==='top')R.push(A.map(a=>on(a,end(a,false))));
    for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n,g=Math.round(A[i]/TAU*28),sh=.72+.5*h2(g,Math.round(R[j][i][1]*2.3),3),c=mixc(lo,hi,clamp((g&1?.75:.18)+.5*(h2(g,j,8)-.4),0,1)),q=[c[0]*sh,c[1]*sh,c[2]*sh],a=R[j][i],b=R[j][k],d=R[j+1][k],e=R[j+1][i];S.tri(a,d,b,q);S.tri(a,e,d,[q[0]*.93,q[1]*.93,q[2]*.93])}
    // the flat ends. A cut end is laid out in rows across the trunk, and every row knows where the face, the hinge and the back cut are on it
    const flat=(s,b,r,y)=>{const a=Math.atan2(b,s),k=this.lump(a);caps.push(...P(s*k,b*k,y));uv.push(.5+s/r*.476,.5+b/r*.476)},disc=(y,up)=>{const r=Timber.fat(W,y);for(let i=0;i<28;i++){const a=i/28*TAU,b=(i+1)/28*TAU,q=[[0,0],[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r]];for(const[s,t]of up?q:[q[0],q[2],q[1]])flat(s,t,r,y)}};
    if(C&&(open||o.broke)){const r=C.R,M=18,low=at==='low',f=low?this.lows:this.tops,sf=C.flat>=1?Timber.apex(C):r;const row=j=>{const b=-r*Math.cos(j/M*Math.PI),c=Math.sqrt(Math.max(0,r*r-b*b)),e=clamp(C.back>0?Timber.edge(C,b):-r,-c,c),z=clamp(sf,-c,c);return{b,x:[-c,Math.min(e,z),z,c]}},pale=lin(X(HUE.sand,HUE.tan,.45));
      for(let j=0;j<M;j++){const p=row(j),q=row(j+1);for(let k=0;k<3;k++){if(k===2&&!open||k<2&&!o.broke)continue;const m=k===1?5:4;for(let i=0;i<m;i++){const u=i/m,v=(i+1)/m,at4=[[p,u],[p,v],[q,v],[q,u]].map(([w,t])=>{const s=lerp(w.x[k],w.x[k+1],t);return[s,w.b,f.call(this,C,o,k,s,w.b)]});if(Math.abs(at4[1][0]-at4[0][0])+Math.abs(at4[2][0]-at4[3][0])<1e-6)continue;for(const t of[0,1,2,0,2,3])flat(at4[t][0],at4[t][1],r,at4[t][2])}
          // the step from one part to the next: the back of the notch, and the torn side of the hinge
          if(k<2){const s0=p.x[k+1],s1=q.x[k+1],h=(w,s,g)=>g===2&&!open||g<2&&!o.broke?joint:f.call(this,C,o,g,s,w.b),a0=h(p,s0,k),a1=h(p,s0,k+1),b0=h(q,s1,k),b1=h(q,s1,k+1),c=pale.map(v=>v*(.8+.35*h2(j,k,4)));if(Math.abs(a0-a1)+Math.abs(b0-b1)>.002){V.tri(P(s0,p.b,a0),P(s0,p.b,a1),P(s1,q.b,b1),c);V.tri(P(s0,p.b,a0),P(s1,q.b,b1),P(s1,q.b,b0),c)}}}}}
    if(at!=='top')disc(y1,true);if(at!=='low'&&o.foot)disc(y0,false);
    const gs=[S.geo()];if(V.p.length)gs.push(V.geo());const M=this.mats(),grp=new T.Group(),bark=new T.Mesh(gs.length>1?T.mergeGeometries(gs):gs[0],M.bark);bark.geometry.computeVertexNormals();bark.castShadow=bark.receiveShadow=true;grp.add(bark);if(caps.length){const g=tri3(caps);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new T.Mesh(g,M.end);m.receiveShadow=true;grp.add(m)}return grp},
  // the chunk that comes out of the face
  wedge(W,C){const S=this.soup(),caps=[],uv=[],r=C.R,sf=Timber.apex(C),D=Timber.side(C),P=(s,b,y)=>[D[0]*s+D[2]*b,y,D[1]*s+D[3]*b],[hi,lo]=this.tone(W.wood),half=Math.acos(clamp(sf/r,-1,1)),N=10,top=s=>Math.max(.002,(s-sf)*Math.tan(Math.min(1.25,C.open)))-.006,cap=(s,b,y)=>{caps.push(...P(s,b,y));uv.push(.5+s/r*.476,.5+b/r*.476)};
    for(let i=0;i<N;i++){const a=lerp(-half,half,i/N),b=lerp(-half,half,(i+1)/N),A=[Math.cos(a)*r*this.lump(a),Math.sin(a)*r*this.lump(a)],B=[Math.cos(b)*r*this.lump(b),Math.sin(b)*r*this.lump(b)],c=mixc(lo,hi,i&1?.7:.25);S.tri(P(...A,.004),P(...B,top(B[0])),P(...B,.004),c);S.tri(P(...A,.004),P(...A,top(A[0])),P(...B,top(B[0])),c);for(const f of[()=>.004,top]){cap(sf,A[1],f(sf));cap(A[0],A[1],f(A[0]));cap(B[0],B[1],f(B[0]));cap(sf,A[1],f(sf));cap(B[0],B[1],f(B[0]));cap(sf,B[1],f(sf))}}
    const g=new T.Group(),M=this.mats(),m=new T.Mesh(S.geo(),M.bark),q=tri3(caps);q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.computeVertexNormals();m.castShadow=true;g.add(m,new T.Mesh(q,M.end));return g},
  // the dark line a saw leaves, around the outside from one spot to another. y(s) says how high, and wide(s) how far open
  line(C,lean,from,to,y,wide,side=0){const p=[],D=Timber.side(C),N=48;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,ok=q=>{const s=Math.cos(q)*C.R;return s>=from-1e-6&&s<=to+1e-6&&(!side||Math.sin(q)*side>0)};if(!ok(a)||!ok(b))continue;const at=(q,u)=>{const s=Math.cos(q),t=Math.sin(q),r=C.R*this.lump(q)*1.012,h=y(s*C.R)+u*wide(s*C.R)*.5;return[D[0]*s*r+D[2]*t*r+lean[0]*h,h,D[1]*s*r+D[3]*t*r+lean[1]*h]};p.push(...at(a,-1),...at(b,-1),...at(b,1),...at(a,-1),...at(b,1),...at(a,1))}return p},
  /* the boughs, out of the same shape the tree had while it stood. bits: which twelfths of it have been limbed. flat: how much the ground's squashed the underside, and down: which way that is. bare: nothing hangs lower than this.
     The dark middle of a standing tree is a few long triangles. Once there's a trunk to see, they go */
  boughs(k,red,snow,p,a,b,bits=0,flat=0,down=[0,0,0],bare=0){const key=k+(red?'r':'')+(snow?'s':''),g=(this.b_??={})[key]??=(()=>{let g=red?juniperGeo(2):k===4?snagGeo(2):firGeo(k,2,snow);if(g.index)g=g.toNonIndexed();const P=g.attributes.position.array,n=P.length/9;let cut=n;if(k===4&&!red){const t=pipe([[0,-.05,0],[0,.02,0],[.004,.3,.004],[-.004,.62,0],[.006,.86,.002]],[.036,.024,.019,.013,.008],7).attributes.position.count/3;return{P,C:g.attributes.color.array,from:t,to:n}}
      for(let i=0;i<n;i++)if(P[i*9+1]<-.04||P[i*9+4]<-.04||P[i*9+7]<-.04){cut=i;break}return{P,C:g.attributes.color.array,from:0,to:cut}})(),out=[],col=[],e=p.m,sx=Math.hypot(e[0],e[2]),sy=e[5],ca=e[0]/sx,sa=e[2]/sx;
    for(let i=g.from;i<g.to;i++){const y=(g.P[i*9+1]+g.P[i*9+4]+g.P[i*9+7])/3*sy,u=clamp(Math.floor(y/sy*12),0,11);if(y<a||y>b||bits>>u&1||bare&&Math.min(g.P[i*9+1],g.P[i*9+4],g.P[i*9+7])*sy<bare||(bits||flat||bare)&&Math.max(Math.abs(g.P[i*9+1]-g.P[i*9+4]),Math.abs(g.P[i*9+4]-g.P[i*9+7]))>.2)continue;for(let q=0;q<3;q++){let x=g.P[i*9+q*3]*sx,z=g.P[i*9+q*3+2]*sx;const h=g.P[i*9+q*3+1]*sy;let X_=ca*x+(e[8]/sx)*z,Z=sa*x+(e[10]/sx)*z;if(flat){const d=X_*down[0]+Z*down[2],most=.05*sy*(1-flat*.55);if(d>most){const w=(d-most)*flat;X_-=down[0]*w;Z-=down[2]*w}}out.push(X_,h,Z);col.push(g.C[i*9+q*3],g.C[i*9+q*3+1],g.C[i*9+q*3+2])}}
    if(!out.length)return null;const o=tri3(out);o.setAttribute('color',new T.Float32BufferAttribute(col,3));o.computeVertexNormals();return o},
  // what limbing leaves behind: short stubs, sawn off
  stubs(W,a,b,bits,from=2){const gs=[],[hi]=this.tone(W.wood);for(let u=from;u<11;u++){if(!(bits>>u&1))continue;for(let i=0;i<3;i++){const y=(u+h2(u,i,1))/12*W.h;if(y<a+.03||y>b-.03)continue;const q=u*2.1+i*2.3,r=Timber.fat(W,y),l=r+.02+.05*h2(u,i,2),w=.012+.012*h2(u,i,3);gs.push(withColor(pipe([[Math.cos(q)*r*.7,y,Math.sin(q)*r*.7],[Math.cos(q)*l,y+.015,Math.sin(q)*l]],[w*1.3,w],6),()=>scalec(mixc(hi,lin(HUE.sand),.45),.8+.4*h2(u,i,4))))}}return gs.length?new T.Mesh(T.mergeGeometries(gs),this.mats().bark):null}
};

/* ---------- the saw, your hands, and the rest of what's on your belt ---------- */
const Kitbag={
  // teeth ride around the bar. path: how far along, to a spot and the way it's pointed
  BAR:.52,
  path(u){const L=this.BAR,r=.040,run=L-.02,all=2*run+Math.PI*2*r;u=(u%1+1)%1*all;if(u<run)return[r,u,0];u-=run;if(u<Math.PI*r){const a=u/r;return[r*Math.cos(a),run+r*Math.sin(a),a]}u-=Math.PI*r;if(u<run)return[-r,run-u,Math.PI];u-=run;const a=u/r;return[-r*Math.cos(a),-r*Math.sin(a),Math.PI+a]},
  /* a saw. z runs out along the bar, y is up, x is left. The end of the bar meets the body at 0 */
  saw(){const G=new T.Group(),K=new Kit(-.12,.16),m={shell:std(X(HUE.sand,HUE.taupe,.3),.55),lower:std(X(HUE.coal,HUE.umber,.22),.7),dark:std(X(HUE.coal,'#101314',.5),.7),steel:std(X(HUE.grey,HUE.slate,.35),.32),bare:std(X(HUE.grey,HUE.bone,.4),.28),rub:std(X(HUE.coal,'#0c0e0f',.62),.9),cap:std(X(HUE.umber,HUE.coal,.3),.6)};for(const k of['steel','bare'])m[k].metalness=.7;
    // engine: crankcase, the cover you pull off to clean the filter, the starter side with its fins, the clutch cover the bar bolts under
    K.add(m.lower,chunk(.125,.10,.25,.018),.012,-.012,-.150);K.add(m.shell,chunk(.108,.070,.165,.022),.016,.068,-.170);K.add(m.shell,chunk(.095,.022,.10,.010),.016,.106,-.185);K.add(m.dark,chunk(.030,.014,.034,.005),.016,.120,-.150);
    K.add(m.shell,cyl(.056,.022,16,.050),.086,.002,-.140,0,0,PI/2);for(let i=0;i<6;i++){const y=-.034+i*.0145;K.add(m.lower,chunk(.006,.005,2*Math.sqrt(.044*.044-y*y),.0015),.097,.002+y,-.140)}
    K.add(m.shell,chunk(.024,.088,.135,.010),-.064,-.006,-.070);for(const z of[-.050,-.088])K.add(m.bare,cyl(.0085,.012,6),-.080,-.002,z,0,0,PI/2);
    // muffler out front with its guard, the dogs that bite the bark, the fuel and oil caps
    K.add(m.steel,chunk(.074,.062,.040,.008),.030,.012,-.008);for(let i=0;i<3;i++)K.add(m.dark,chunk(.052,.006,.006,.002),.030,.028-i*.014,.0135);for(const y of[-.030,-.010,.010])K.add(m.bare,put(cyl(.007,.024,4,.0012),0,0,0,PI/2),-.048,y,.012);K.add(m.steel,chunk(.010,.066,.012,.003),-.048,-.010,.000);
    for(const z of[-.085,-.225])K.add(m.cap,cyl(.017,.014,10),.082,-.040,z,0,0,PI/2);
    // the handles: a bar that wraps over the top and down the left, and the one behind with the trigger in it
    K.add(m.rub,pipe([[-.058,.052,-.100],[-.060,.128,-.094],[-.040,.150,-.092],[.070,.150,-.096],[.112,.128,-.102],[.120,.030,-.118],[.086,-.050,-.130]],.0125,8));
    K.add(m.lower,pipe([[.010,.066,-.262],[.010,.070,-.330],[.010,.052,-.400],[.010,.004,-.425],[.010,-.038,-.400],[.010,-.048,-.270]],[.017,.0155,.0155,.015,.015,.016],8));K.add(m.dark,chunk(.012,.026,.030,.004),.010,.036,-.330,.3);K.add(m.dark,chunk(.016,.010,.060,.004),.010,.086,-.345,.08);K.add(m.lower,chunk(.070,.012,.150,.005),.010,-.060,-.340);
    // the guard your knuckles hit that stops the chain
    K.add(m.dark,put(panel([[-.012,0],[.012,0],[.030,.072],[.004,.076]],.112,.004),0,0,0),.012,.128,-.040);
    // the bar
    K.add(m.bare,put(panel((()=>{const l=[],r=.036,e=this.BAR-.02;l.push([-.06,-r*.8],[e*.5,-r-.002]);for(let i=0;i<=8;i++){const a=-PI/2+i/8*PI;l.push([e+Math.cos(a)*r,Math.sin(a)*r])}l.push([e*.5,r+.002],[-.06,r*.8]);return l})(),.0052,0)),-.048,0,0);K.add(m.steel,cyl(.011,.0066,12),-.048,0,this.BAR-.022,0,0,PI/2);K.add(m.dark,chunk(.0058,.012,.16,.002),-.048,0,.20);
    K.nooks(.03);K.into(G);
    // the chain: every other link has a tooth
    const n=this.links=76,g=T.mergeGeometries([put(chunk(.0062,.0055,.0125,.001),0,.0015,0),put(chunk(.0050,.0045,.0060,.001),.0008,.0062,.002,.35)]),c=G.chain=new T.InstancedMesh(g,m.steel,n);c.frustumCulled=false;c.instanceMatrix.setUsage(T.DynamicDrawUsage);c.castShadow=false;G.add(c);G.run=u=>{const M=this.m_??=new T.Matrix4(),Q=this.q_??=new T.Quaternion(),E=this.e_??=new T.Euler();for(let i=0;i<n;i++){const[y,z,a]=this.path(i/n+u);M.compose(V3(-.048,y,z),Q.setFromEuler(E.set(-a+0,0,0)),V3(1,i&1?.6:1,1));c.setMatrixAt(i,M)}c.instanceMatrix.needsUpdate=true};G.run(0);
    G.grip={rear:[[.010,.062,-.350],[0,.12,-1]],front:[[.030,.150,-.095],[1,0,0]]};return G},
  // a leather glove closed around something that runs along x. The wrist's back along -z
  glove(s){const g=new T.Group(),K=new Kit(-.05,.05),lea=std(X(HUE.tan,HUE.earth,.38),.88),cuff=std(X(HUE.umber,HUE.earth,.35),.92),seam=std(X(HUE.umber,HUE.coal,.25),.95);
    K.add(lea,put(chunk(.088,.032,.088,.013),0,.026,-.040,-.32));for(let i=0;i<4;i++){const x=(-.033+i*.022)*s,l=[.94,1,.97,.84][i];K.add(lea,pipe([[x,.036,-.004],[x,.033,.022*l],[x,.012,.034*l],[x,-.012,.028*l],[x,-.024,.008]],[.0128,.0122,.0116,.0108,.0092],7))}
    K.add(lea,pipe([[.040*s,.018,-.052],[.050*s,-.004,-.022],[.036*s,-.022,.004],[.014*s,-.026,.012]],[.0155,.0140,.0122,.0098],7));K.add(cuff,put(cyl(.040,.050,10,.046),0,.040,-.098,PI/2-.32));K.add(seam,put(cyl(.0475,.007,10,.0475),0,.0465,-.119,PI/2-.32));K.add(seam,chunk(.078,.004,.004,.001),0,.041,-.020);K.nooks(.022);K.into(g);return g},
  // a sleeve from one spot to another, a unit long until it's stretched
  sleeve(r0,r1){const m=new T.Mesh(withColor(T.mergeGeometries([put(blob(r0*1.02,1),0,0,0,0,0,0,[1,1,.25]),pipe([[0,0,0],[.004,.004,.25],[-.004,.002,.55],[.003,-.003,.8],[0,0,1]],[r0,r0*1.05,(r0+r1)*.52,r1*1.06,r1],10)]),(x,y,z,i)=>scalec(lin(X(HUE.pine,HUE.umber,.38)),.84+.3*h2(i,3))),matte('#ffffff',{vertexColors:true,envMapIntensity:.35}));m.matrixAutoUpdate=false;m.castShadow=false;return m},
  axe(){const g=new T.Group(),K=new Kit(-.4,.1),haft=std(X(HUE.tan,HUE.sand,.3),.75),iron=std(X(HUE.coal,HUE.grey,.42),.5),edge=std(X(HUE.grey,HUE.bone,.5),.3);for(const m of[iron,edge])m.metalness=.6;K.add(haft,pipe([[0,.05,0],[0,-.12,.003],[0,-.30,-.008],[0,-.46,.006],[0,-.52,.022]],[.013,.0135,.0125,.0145,.017],8));
    // a blunt back for driving wedges and a bit on the other side
    K.add(iron,put(panel([[-.050,-.024],[-.012,-.028],[.050,-.036],[.052,.044],[-.012,.030],[-.050,.026]],.028,.004),0,0,0));K.add(edge,put(panel([[.050,-.037],[.086,-.046],[.092,.0],[.086,.054],[.050,.045]],.010,.002),0,0,0));K.nooks(.025);K.into(g);return g},
  wedge(){const g=new T.Group(),K=new Kit(-.02,.03),m=std(X(HUE.apricot,HUE.khaki,.35),.55);K.add(m,put(panel([[0,0],[.150,-.0135],[.150,.0135]],.062,.001)));for(let i=0;i<4;i++)for(const s of[1,-1])K.add(m,chunk(.050,.0016,.004,.0005),0,s*(.0135*(.045+i*.026)/.15),.045+i*.026);K.add(std(X(HUE.apricot,HUE.umber,.35),.7),chunk(.056,.025,.010,.003),0,0,.151);K.into(g);return g},
  // a strap around a trunk
  strap(r){const N=24,p=[],q=(a,h)=>[Math.cos(a)*r*Bark.lump(a)*1.03,h,Math.sin(a)*r*Bark.lump(a)*1.03];for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;p.push(...q(a,-.03),...q(b,.03),...q(b,-.03),...q(a,-.03),...q(a,.03),...q(b,.03))}const g=new T.Group(),m=new T.Mesh(tri3(p),matte(X(HUE.khaki,HUE.taupe,.3),{side:T.DoubleSide}));g.add(m);return g}
};

/* ---------- lines in the world: where it'll land, how it's leaning ---------- */
const Chalk={
  make(){const mk=(c,o)=>{const m=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.visible=false;m.renderOrder=2;return m};return{line:mk('#f3cf97',.62),fan:mk('#f3cf97',.13),bob:mk('#f3cf97',.9)}},
  set(m,p){m.geometry.dispose();m.geometry=tri3(p);m.visible=p.length>0},
  // a strip lying on the ground from here to there
  strip(W,x,z,yaw,a,b,w,out=[]){const s=Math.sin(yaw),c=Math.cos(yaw),n=Math.max(1,Math.ceil((b-a)/.5)),at=(u,t)=>{const X_=x+s*u+c*t,Z=z+c*u-s*t;return[X_,W.ground(X_,Z)+.07,Z]};for(let i=0;i<n;i++){const u=lerp(a,b,i/n),v=lerp(a,b,(i+1)/n);out.push(...at(u,-w),...at(v,-w),...at(v,w),...at(u,-w),...at(v,w),...at(u,w))}return out},
  fan(W,x,z,yaw,sp,a,b){const out=[],n=8,m=Math.ceil((b-a)/1.2),at=(i,j)=>{const q=yaw-sp+2*sp*i/n,r=lerp(a,b,j/m),X_=x+Math.sin(q)*r,Z=z+Math.cos(q)*r;return[X_,W.ground(X_,Z)+.06,Z]};for(let j=0;j<m;j++)for(let i=0;i<n;i++)out.push(...at(i,j),...at(i+1,j),...at(i+1,j+1),...at(i,j),...at(i+1,j+1),...at(i,j+1));return out}
};
