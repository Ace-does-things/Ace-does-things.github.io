/* What a mine looks like. granite.js says where it is and what the truck feels in it. This is the rock, the timber, the old rails, and how dark it gets.
   From outside it's a black hole with timber around it. From inside, the side nearest you isn't drawn, so you're looking at a slice of the mountain with a truck in it.
   It has its own light: daylight that only gets so far in from each end, and your headlights. Nothing else in the game has to know about it. */
"use strict";
const MINE={vertex:`varying vec3 vC;varying vec3 vP;varying vec3 vN;varying float vD;uniform vec3 m0;uniform vec3 m1;
#ifndef USE_INSTANCING
attribute vec3 color;
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;vC=instanceColor;
#else
vC=color;
#endif
vP=(modelMatrix*p).xyz;vN=mat3(modelMatrix)*n;vec3 a=m0-vP,b=m1-vP;float u=length(a),v=length(b);vec3 t=u<v?a/u:b/v;vD=exp(-min(u,v)/5.2)*(.34+.66*max(0.,dot(normalize(vN),t)));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  // peel: 1 when you're looking in from above. Whatever's between you and the truck gets thinned out, and the caps go to a ghost of themselves
  fragment:`varying vec3 vC;varying vec3 vP;varying vec3 vN;varying float vD;uniform vec3 at,aim,day,rig,fore,box;uniform float lamp,lift,red,peel;
void main(){float g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),far=length(vP-rig);if(g<peel*smoothstep(17.,38.,far))discard;
#ifdef WOOD
if(peel>0.){vec3 w=rig-cameraPosition;float L=length(w);w/=L;vec3 q=vP-cameraPosition;float t=dot(q,w),o=length(q-w*t);float k=smoothstep(3.4,1.9,o)*smoothstep(L+.4,L-1.4,t);
#ifdef CAP
k=max(k,smoothstep(20.,11.,far)*.72);
#endif
if(g<k*peel*.94)discard;}
#endif
vec3 n=normalize(vN),a=pow(vC,vec3(2.2)),d=vP-at;float r=length(d);d/=r;float c=dot(d,aim),b=smoothstep(.80,.975,c)+.16*smoothstep(-.1,.8,c);
float l=lamp*b/(1.+r*r*.0075)*(.16+.84*max(0.,dot(n,-d)));
vec3 e=vP-rig;vec2 q=abs(vec2(dot(e,vec3(fore.z,0.,-fore.x)),dot(e,fore)))-box.xz;float under=n.y>.5?1.-.72*smoothstep(.55,-.35,length(max(q,0.))+min(max(q.x,q.y),0.)):1.,back=dot(e,fore)+box.z;
vec3 o=a*(vec3(1.,.90,.72)*l*3.1+day*vD+vec3(.014,.016,.020)+vec3(1.,.10,.05)*red*smoothstep(.5,-.6,back)/(1.+back*back*.5+dot(q,q)*.05))*under;
gl_FragColor=vec4(o*lift,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`};
Object.assign(Backcountry.prototype,{
  // flat pieces with a color each, in one go. tri(a, b, c, color) and quad(a, b, c, d, color). Set facing to a spot in the open and every one of them turns to look at it
  slabs(){const P=[],N=[],C=[],o={facing:null},tri=(a,b,c,k)=>{let u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1,f=o.facing;if(f&&n[0]*(f[0]-a[0])+n[1]*(f[1]-a[1])+n[2]*(f[2]-a[2])<0){[b,c]=[c,b];n=n.map(x=>-x)}P.push(...a,...b,...c);for(let i=0;i<3;i++){N.push(n[0]/l,n[1]/l,n[2]/l);C.push(k[0],k[1],k[2])}};
    return Object.assign(o,{tri,quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)},mix(a,b,t){const u=new T.Color(a).convertLinearToSRGB(),v=new T.Color(b).convertLinearToSRGB();return[lerp(u.r,v.r,t),lerp(u.g,v.g,t),lerp(u.b,v.b,t)]},get n(){return P.length/9},done(m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return new T.Mesh(g,m)}})},
  mine(M){const w=this.w,g=new T.Group(),n=(x,z)=>w.n(x,z),U={m0:{value:V3()},m1:{value:V3()},at:{value:V3(0,-99,0)},aim:{value:V3(0,0,1)},day:{value:V3(.9,.95,1)},rig:{value:V3(0,-99,0)},fore:{value:V3(0,0,1)},box:{value:V3(1,1,2)},lamp:{value:0},lift:{value:1},red:{value:0},peel:{value:0}},mk=d=>new T.ShaderMaterial({uniforms:U,defines:d,vertexShader:MINE.vertex,fragmentShader:MINE.fragment}),mat=mk({}),wood_=mk({WOOD:1}),cap_=mk({WOOD:1,CAP:1}),K=this.slabs(),W=M.w,H=M.h,rgb_=h=>K.mix(h,h,0);
    const end=e=>{const s=e?M.segs[M.segs.length-1]:M.segs[0];return e?[s.x+s.ux*s.l,s.z+s.uz*s.l]:[s.x,s.z]},[a0,a1]=[end(0),end(1)];U.m0.value.set(a0[0],M.y0+H*.55,a0[1]);U.m1.value.set(a1[0],M.y1+H*.55,a1[1]);
    // rock, with some rust running down it. The same spot always gets the same shade, so the seams don't show
    const tone=(x,y,z,k)=>{const a=.5+.5*n(x*.37+y*.3,z*.37-y*.21),b=smooth(.12,.5,n(x*.11+30,z*.11)+.25*n(x*.9,z*.9+y)),c=K.mix(X(HUE.coal,HUE.stone,.30),X(HUE.stone,HUE.taupe,.45),a*.75),r=K.mix(HUE.rust,HUE.umber,.35);return[0,1,2].map(i=>lerp(c[i],r[i],b*.42)*k)},muck=(x,z)=>{const a=.5+.5*n(x*.8,z*.8),c=K.mix(X(HUE.umber,HUE.coal,.35),X(HUE.taupe,HUE.stone,.35),a*.8);return c};
    /* one stretch: rings of rock every so often, with the corners knocked about. o: how far off the middle, u: how high up, for each corner going round from the right side of the floor */
    const ring=[[-W-.46,-.05],[-W*.42,.02],[W*.42,.02],[W+.46,-.05],[W+.52,.72],[W+.40,1.5],[W*.72,H+.36],[0,H+.42],[-W*.72,H+.36],[-W-.40,1.5],[-W-.52,.72]],R=ring.length;
    const tube=(s,a,b,shut)=>{const c=Math.max(1,Math.round((b-a)/1.25)),rows=[];for(let i=0;i<=c;i++){const t=lerp(a,b,i/c),x=s.x+s.ux*t,z=s.z+s.uz*t,f=M.floor(s.s+clamp(t,0,s.l));rows.push(ring.map(([v,u],j)=>{const hard=i===0||i===c,k=j>3&&!hard?.17:j===4||j===10?.05:0,q=j>=4?1+0*u:0,X_=x+s.uz*v,Z_=z-s.ux*v,e=k*n(X_*1.7+j*5,Z_*1.7+u*3),up=q?k*n(X_*1.3+40,Z_*1.3+u*2):0;return[X_+s.uz*e*Math.sign(v||1),f+u+(j>5&&j<9?Math.max(-.05,up):up),Z_-s.ux*e*Math.sign(v||1)]}))}
      for(let i=0;i<c;i++)for(let j=0;j<R;j++){if(!j){const t=lerp(a,b,(i+.5)/c);K.facing=[s.x+s.ux*t,M.floor(s.s+clamp(t,0,s.l))+H*.55,s.z+s.uz*t]}const q=(j+1)%R,A=rows[i][j],B=rows[i][q],C=rows[i+1][q],D=rows[i+1][j],m=[(A[0]+C[0])/2,(A[1]+C[1])/2,(A[2]+C[2])/2],col=j<3?muck(m[0],m[2]):tone(m[0],m[1],m[2],j>5&&j<9?.86:1);K.quad(A,B,C,D,col)}if(shut){const A=rows[c],x=A.reduce((p,q)=>p+q[0],0)/R,y=A.reduce((p,q)=>p+q[1],0)/R,z=A.reduce((p,q)=>p+q[2],0)/R;for(let j=0;j<R;j++)K.tri(A[j],A[(j+1)%R],[x+s.ux*.35,y,z+s.uz*.35],tone(A[j][0],A[j][1],A[j][2],.9))}return rows};
    const cut=M.bays.length?Math.sqrt(M.bay**2-(W+.52)**2):0,edges=[];for(const s of M.segs){const a=s.first?-.35:cut,b=s.last?s.l+.35:s.l-cut,r=tube(s,a,b);if(!s.first)edges.push(r[0]);if(!s.last){edges.push(r[r.length-1]);const q=tube(s,s.l+cut,s.l+M.stub,true);edges.push(q[0])}}
    // where it turns, they opened it out into a room. Its walls run from one way out to the next
    M.bays.forEach((c,i)=>{const f=M.floor(c.s),s=M.segs[i],q=M.segs[i+1],hw=Math.asin((W+.52)/M.bay),dirs=[[-s.ux,-s.uz],[s.ux,s.uz],[q.ux,q.uz]].map(([x,z])=>Math.atan2(x,z)).sort((a,b)=>a-b),pt=(a,u,r=M.bay)=>[c.x+Math.sin(a)*r,f+u,c.z+Math.cos(a)*r],top=H+.95,mid=[c.x,f+.03,c.z],roof=[c.x+.3,f+top+.25,c.z-.2];K.facing=[c.x,f+H*.6,c.z];
      dirs.forEach((d,k)=>{const e=dirs[(k+1)%3]+(k===2?6.28319:0),A=d+hw,B=e-hw,n_=Math.max(1,Math.ceil((B-A)/.42)),lv=[-.05,.75,1.55,top];for(let v=0;v<n_;v++){const p=lerp(A,B,v/n_),r=lerp(A,B,(v+1)/n_);if(B<=A)break;const bump=(a,u)=>{const hard=a===A||a===B;return pt(a,u,M.bay+(hard?0:.22*n(Math.sin(a)*4+u,Math.cos(a)*4)))};for(let y=0;y<3;y++){const P=bump(p,lv[y]),Q=bump(r,lv[y]),S=bump(r,lv[y+1]),V=bump(p,lv[y+1]);K.quad(Q,P,V,S,tone(P[0],P[1],P[2],1))}K.tri(bump(p,-.05),bump(r,-.05),mid,muck(P_(p),P_(r)));K.tri(bump(r,top),bump(p,top),roof,tone(c.x+p,f+top,c.z,.8))}
        // the floor and the roof across each way out, and the rock over the top of it
        const L=pt(d-hw,-.05),Rr=pt(d+hw,-.05),L1=pt(d-hw,top),R1=pt(d+hw,top),L2=pt(d-hw,H+.36),R2=pt(d+hw,H+.36);K.tri(L,Rr,mid,muck(d,1));K.tri(R1,L1,roof,tone(c.x,f+top,c.z+d,.8));K.quad(R2,L2,L1,R1,tone(L1[0],L1[1],L1[2],.9))});function P_(a){return Math.sin(a)*3+c.x}});
    const rock=K.done(mat);rock.frustumCulled=false;g.add(rock);
    // the timber: two posts and a cap, and boards laid over the top of them to catch whatever comes down
    const wood=[X(HUE.umber,HUE.taupe,.42),X(HUE.umber,HUE.earth,.5),X(HUE.taupe,HUE.umber,.6),X(HUE.earth,HUE.coal,.35)],inst=(list,mt)=>{const m=new T.InstancedMesh(box,mt,list.length),k=new T.Color();list.forEach(([M4,h],i)=>{m.setMatrixAt(i,M4);k.set(h).convertLinearToSRGB();m.setColorAt(i,k)});m.frustumCulled=false;g.add(m);return m},E=new T.Euler(),Q=new T.Quaternion(),mtx=(x,y,z,yaw,sx=1,sy=1,sz=1,roll=0,pitch=0)=>new T.Matrix4().compose(V3(x,y,z),Q.setFromEuler(E.set(pitch,yaw,roll,'YXZ')),V3(sx,sy,sz));
    const box=new T.BoxGeometry(1,1,1),posts=[],tops=[],boards=[],roof_=[],yaw=s=>Math.atan2(s.ux,s.uz);let i=0;M.frames=[];for(const c of M.caps){const s=c.g,f=M.floor(c.s),y=yaw(s),k=h2(i,7),big=(c.t<.3&&s.first||c.t>s.l-.3&&s.last)?1.35:1,b=.21*big,col=wood[Math.floor(k*4)%4],r=i;M.frames.push({c,i:tops.length});
        for(const v of[1,-1])posts.push([mtx(c.x+s.uz*v*(W+.11),f+(c.h)/2-.03,c.z-s.ux*v*(W+.11),y+.06*(h2(i,v+4)-.5),b,c.h+.06,b,.02*v),col]);tops.push([mtx(c.x,f+c.h+.11*big,c.z,y+.03*(h2(i,9)-.5),(W+.36)*2,.22*big,b,.012*(h2(i,12)-.5)),wood[Math.floor(h2(i,3)*4)%4]]);i++;
        const nx=M.caps[M.caps.indexOf(c)+1];if(nx&&nx.g===s){const L=nx.t-c.t,mx=(c.x+nx.x)/2,mz=(c.z+nx.z)/2,F=M.floor((c.s+nx.s)/2),slope=-Math.atan2(M.floor(nx.s)-M.floor(c.s),L);for(let v=-2;v<=2;v++){if(h2(r*7+v,21)<.20)continue;roof_.push([mtx(mx+s.uz*v*.44,F+H+.255+.02*h2(r,v+3),mz-s.ux*v*.44,y+.03*(h2(r,v+9)-.5),.30,.045,L+.24,0,slope),wood[Math.floor(h2(r,v+30)*4)%4]])}for(const v of[1,-1])for(let u=0;u<3;u++)if(h2(r*5+u,v+44)<.38)boards.push([mtx(mx+s.uz*v*(W+.245),F+.45+u*.52,mz-s.ux*v*(W+.245),y,.05,.27,L+.2,0,slope),wood[Math.floor(h2(r,u+50)*4)%4]])}}
    // two rails for a cart nobody's pushed since the war, and what's left of the ties
    const rail='#6e5244',lay=(s,a,b)=>{const n_=Math.max(1,Math.ceil((b-a)/9));for(let q=0;q<n_;q++){const t=(a+(b-a)*(q+.5)/n_),L=(b-a)/n_+.02,f=M.floor(s.s+clamp(t,0,s.l)),k=-Math.atan2(M.y1-M.y0,M.len);for(const v of[.31,-.31])boards.push([mtx(s.x+s.ux*t+s.uz*v,f+.055,s.z+s.uz*t-s.ux*v,yaw(s),.045,.075,L,0,k),rail])}for(let t=a+.3;t<b;t+=.95){if(h2(t,s.s)<.16)continue;const f=M.floor(s.s+clamp(t,0,s.l));boards.push([mtx(s.x+s.ux*t,f+.012,s.z+s.uz*t,yaw(s)+.10*(h2(t,3)-.5),1.05+.2*h2(t,4),.07,.16),wood[Math.floor(h2(t,5)*4)%4]])}};for(const s of M.segs)lay(s,s.first?-6:M.bay*.5,s.last?s.l+6:s.l+(s.last?0:M.stub-.5));
    inst(posts.concat(boards),wood_);M.tops=inst(tops,cap_);M.lag=inst(roof_,wood_);M.group=g;g.renderOrder=60;M.U=U;this.scene.add(g);g.userData.mine=true;
    // from inside, the way out is only a bright shape. It fades as your eyes get used to it
    M.glare=[0,1].map(e=>{const s=e?M.segs[M.segs.length-1]:M.segs[0],[x,z]=end(e),k=e?1:-1,y=(e?M.y1:M.y0),q=new T.Group(),pane=new T.Mesh(new T.PlaneGeometry(W*2+.1,H+.1),new T.MeshBasicMaterial({color:'#f4f8fb',transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false})),soft=new T.Sprite(new T.SpriteMaterial({map:this.haze_??=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.35,'rgba(255,255,255,.28)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})(),color:'#e8f1f8',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}));pane.position.y=H/2;soft.position.y=H*.55;soft.scale.set(W*5,H*4.2,1);q.add(pane,soft);q.position.set(x+s.ux*k*.1,y,z+s.uz*k*.1);q.rotation.y=Math.atan2(-s.ux*k,-s.uz*k);q.visible=false;this.scene.add(q);q.userData.mine=true;return{q,pane,soft}});
    return M},
  // how far in the truck is, from the nearest way out. Nothing if it isn't in there
  den(M,x){return M.has(x[0],x[1],x[2])?Math.max(.01,Math.min(M.s,M.len-M.s)):0},
  /* One pane, drawn after the hill and before the mine and the truck. It turns the hill black, and it forgets how far away the hill was, so what's drawn next is never behind it.
     That's how you can see into a mountain. open lets it through a speck at a time as you roll in */
  veil(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{open:{value:0},dark:{value:0}},blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,depthFunc:T.AlwaysDepth,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform float open,dark;void main(){if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=open)discard;gl_FragColor=vec4(0.,0.,0.,dark);}'})),q=new T.Group();m.frustumCulled=false;q.add(m);q.renderOrder=50;q.visible=false;q.userData.mine=true;this.scene.add(q);this.veil_=q;return m},
  // everything on the truck gets drawn after the pane, and nothing on it has a sky to shine back. It's put back when you come out
  front(view,on){const was=this.gloss||new Map(),now=this.gloss=new Map();view.root.traverse(o=>{if(o.isGroup)o.renderOrder=on?61:0;else for(const m of o.material?[o.material].flat():[])if(m.envMapIntensity&&!now.has(m))now.set(m,was.get(m)??m.envMapIntensity)});if(!on){for(const[m,v]of now)m.envMapIntensity=v;this.gloss=null}this.ahead=on?view:null},
  /* called every frame. Turns the day down and the headlights up as you go in, and puts the rest of the world away once you can't see it */
  dim(dt,sim,view,cam){const w=this.w,L=this.L,S=this.light,x=sim.ch.x;let M=null,d=0;if(!App.flight)for(const b of w.bores){const q=this.den(b,x);if(q>d){d=q;M=b}}const s=M?(M.look(x[0],x[2]),M.s):0;w.low=M?M.floor(s):null;
    if(!M&&this.in_==null&&!this.night){for(const b of w.bores)b.U.lamp.value=0;return}
    const k=M?smooth(1.5,15,d):0,e=1-.42*k,b=M||w.bores[0],U=b.U,P=sim.P,R=sim.ch.R,A=[0,0,0],c=cam.position,out=!M||M.look(c.x,c.z)>.25||M.out||c.y>M.floor(M.s)+M.h+.1,cab=!out;if(this.was?.[3]!==S)this.was=[L.ev,S.sun.intensity,S.hemi.intensity,S];const[ev,su,he]=this.was;this.in_=M?k:null;this.dark=k;
    L.ev=ev*e;S.sun.intensity=su*(1-k);S.hemi.intensity=he*(1-.52*k);
    // while the camera's down inside the hill there's no world to see. It comes up out of the top of it on your way out, and that's when the lights come on
    const under=!cab&&c.y<w.far.at(c.x,c.z,w)-.3&&(M||this.night>.02),to=cab?0:under?1:M?smooth(2.5,10,d):0;this.night=lerp(to,this.night||0,Math.exp(-dt*(to>(this.night||0)?9:5)));if(this.night<.01)this.night=0;if(d>0&&d<4.5)w.low=null;
    const V=this.veil_||(this.veil(),this.veil_),vu=V.children[0].material.uniforms,on_=!!M||this.night>0;V.visible=on_;vu.open.value=cab?1.1:Math.max(smooth(.2,4.5,d),this.night)*1.1;vu.dark.value=this.night;if(!on_){if(this.ahead)this.front(this.ahead,false)}else if((this.again=(this.again||0)-dt)<0||this.sat!==view.seated||this.ahead!==view){this.again=.7;this.sat=view.seated;this.front(view,true)}
    if(this.gloss)for(const[m,v]of this.gloss)m.envMapIntensity=v*(1-.86*k);
    // peel: you're looking in from outside, not from in there
    U.peel.value=M&&out?smooth(.1,.5,vu.open.value):0;b.lag.visible=!(M&&out&&d>2);
    const l=view.lamps?.filter(q=>!q.out&&q.w)||[],on=l.length?Math.min(1,.45+.55*l.length/2):0;sim.ch.at([0,P.hood-.14,P.nose],A);U.at.value.set(...A);U.aim.value.set(R[2]-.05*R[1],R[5]-.05*R[4],R[8]-.05*R[7]).normalize();U.lamp.value=on*k*(App.volts??1);U.lift.value=1/e;const f=Math.hypot(R[2],R[8])||1;U.rig.value.set(x[0],x[1],x[2]);U.fore.value.set(R[2]/f,0,R[8]/f);U.box.value.set(P.half,1,(P.nose+P.tail)/2);U.red.value=k*(App.ctl?.brake>.05?.55:.13);
    for(const q of b.glare){const g=Math.max(smooth(.15,.85,k),this.night);q.q.visible=g>.01;q.pane.material.opacity=g;q.soft.material.opacity=.8*Math.max(smooth(.3,1,k),this.night)}
    // the lamps, and the glow around them
    const lit=k>.25;if(lit!==!!this.lampsOn){this.lampsOn=lit;if(L.hour!=='night'){view.lights(lit||L.sky!=='clear'||/evening|dawn/.test(L.hour));if(lit)Overlook.glows(view);else Overlook.unglow()}}
    // once it's dark, the hill, the sky and the trees don't get drawn at all. What's see-through goes first, since it's drawn last
    const lvl=this.night>.97||cab&&k>.72?2:on_?1:0,stay=o=>o.isLight||o.userData.mine||o.userData.keep||o===view.root||o===App.cart?.root||o===this.rope||o===this.far||o===this.puffs||o===this.clods,H=this.away??=new Set();if(lvl<(this.lvl||0)){for(const o of H)o.visible=true;H.clear()}this.lvl=lvl;
    if(lvl){for(const o of this.scene.children)if(o.visible&&!stay(o)&&(lvl>1||o.isMesh&&o.material.transparent)){o.visible=false;H.add(o)}}if(lvl>1)this.scene.background??=(this.pitch??=new T.Color(0));else if(this.scene.background===this.pitch)this.scene.background=null;if(!M&&!on_)this.in_=null}
});
/* Only a sheet with a mine on it runs any of this. The hill's own picture gets a hole cut in it at each mouth, and every frame ends with a look at how far in you are */
{const cloth0=Backcountry.prototype.cloth,build0=Backcountry.prototype.build;
Backcountry.prototype.cloth=function(){cloth0.call(this);const B=this.w.bores;if(!B)return;const m=this.gmat,f=m.onBeforeCompile,k=m.customProgramCacheKey,v=[];for(const b of B)for(const e of[0,1]){const s=e?b.segs[b.segs.length-1]:b.segs[0],q=e?-1:1;v.push(new T.Vector4(e?s.x+s.ux*s.l:s.x,e?s.z+s.uz*s.l:s.z,s.ux*q,s.uz*q),new T.Vector4(e?b.y1:b.y0,b.w+.02,b.h+.02,1.3))}
  m.onBeforeCompile=s=>{f(s);s.uniforms.mouth={value:v};s.fragmentShader=s.fragmentShader.replace('float hq(vec2 p)',`uniform vec4 mouth[${v.length}];\nfloat hq(vec2 p)`).replace('vec3 wq=HERE;',`vec3 wq=HERE;for(int i=0;i<${v.length};i+=2){vec4 a=mouth[i],b=mouth[i+1];vec2 d=wq.xz-a.xy;float t=dot(d,a.zw),u=abs(d.x*a.w-d.y*a.z),y=wq.y-b.x;if(t>-.25&&t<b.w&&u<b.y&&y>.10&&y<b.z)discard;}`)};m.customProgramCacheKey=()=>k()+'mine'+v.length};
Backcountry.prototype.build=function*(){yield*build0.call(this);const w=this.w;if(!w.bores)return;for(const b of w.bores)this.mine(b);const up=this.update,ground=w.ground;w.low=null;
  // under the hill, everything that asks about the ground without saying how high up it is means the floor. Tire tracks, dust, the camera
  w.ground=function(x,z){if(this.low!=null&&this.eye>=1e8){for(const b of this.bores){const d=b.look(x,z);if(d<.4&&!b.out){this.gx=this.gz=0;return b.floor(b.s)}}return this.low}return ground.call(this,x,z)};
  this.update=function(dt,sim,view,cam){up.call(this,dt,sim,view,cam);this.dim(dt,sim,view,cam)};const free=this.free,track=this.track;this.track=function(i,q){if(this.in_!=null)this.last[i]=null;else track.call(this,i,q)};this.free=function(){if(this.ahead)this.front(this.ahead,false);free.call(this)}}}
