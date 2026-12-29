/* Whoever's driving. Corin picked the look from a picture of a low poly figure: a person cut out of flat triangles, no face. Then asked for some down south cowboy clothes on them, so that's what they've got on.
   They sit in the seat that's really in there, at the height you see out from, with their hands on whatever steers it and their feet on the pedals it came with. Nothing here is typed in for any one truck. The cab says where it put things (chairs, sw, pads, levers, grips) and they work it out.
   It's all one shape. Every corner is pinned to a frame, which is a place on somebody: a ring around the forearm, a knuckle, the hat. pose() moves the frames and lay() takes the corners along.
   On top of that, joined.js pours the whole rig into one shape, and they go in with it. Then the chip moves the corners, and all it needs from here is where the frames are.
   They're supposed to be close to free. The steering wheel goes in the same shape as the hands on it, so having somebody in the truck isn't one more draw. An arm or a leg only gets sent to the graphics chip again once it's gone most of a dot on your screen. And there's next to no garbage while you drive. dev/driver.mjs checks all of that
   From their own eyes you get everything but the head and the hat, because those would be in the way.
   Driver.board(view) seats one, and view.update() moves them from there. They get out when you do. In x, plus is their left; y is up; z is ahead */
"use strict";
const Driver=(()=>{
const{sin,cos,sqrt,hypot,atan2,abs,min,max,exp}=Math;
/* ---------- three numbers at a time ----------
   Each one writes into something that's already there */
const V=()=>[0,0,0],set=(o,x,y,z)=>{o[0]=x;o[1]=y;o[2]=z;return o},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],long=(x,y,z)=>sqrt(x*x+y*y+z*z),gap=(a,b)=>long(a[0]-b[0],a[1]-b[1],a[2]-b[2]),
  as=(o,a)=>set(o,a[0],a[1],a[2]),mad=(o,a,b,k)=>set(o,a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k),mix=(o,a,b,k)=>set(o,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k),cross=(o,a,b)=>set(o,a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]),
  unit=o=>{const l=long(o[0],o[1],o[2])||1;o[0]/=l;o[1]/=l;o[2]/=l;return o},
  // u, with whatever part of it runs along d taken out
  square=(o,u,d)=>unit(mad(o,u,d,-dot(u,d))),
  // what faces across, up and ahead once somebody's turned w to their left, leaned s to their left and laid a back
  turned=(w,s,a,X,Y,Z)=>{const cw=cos(w),sw=sin(w),cs=cos(s),ss=sin(s),ca=cos(a),sa=sin(a);set(X,cs*cw,-ss,-cs*sw);set(Y,ca*ss*cw-sa*sw,ca*cs,-ca*ss*sw-sa*cw);set(Z,sa*ss*cw+ca*sw,sa*cs,ca*cw-sa*ss*sw)},
  // frame i: where it is, which way its sides point, how big
  pin=(F,i,p,x,y,z,k)=>{i*=12;for(let c=0;c<3;c++){F[i+c]=x[c]*k;F[i+3+c]=y[c]*k;F[i+6+c]=z[c]*k;F[i+9+c]=p[c]}},
  spot=(o,F,i,x,y,z)=>{i*=12;return set(o,F[i]*x+F[i+3]*y+F[i+6]*z+F[i+9],F[i+1]*x+F[i+4]*y+F[i+7]*z+F[i+10],F[i+2]*x+F[i+5]*y+F[i+8]*z+F[i+11])};
const a_=V(),b_=V(),c_=V(),d_=V(),e_=V(),u_=V(),v_=V(),w_=V(),X_=V(),Y_=V(),Z_=V(),M_=V(),N_=V(),P_=V(),Q_=V(),S_=V(),W_=V(),up_=V(),wx_=V(),wy_=V(),wz_=V();
// a over there, getting closer to where it's going. t: about how long that takes, in seconds
const drift=(a,to,t,dt)=>a+(to-a)*(1-exp(-dt/t));
// a spring. z[i]: how far it is, z[i+3]: how fast it's going. K: how stiff, D: how soon it settles
const give=(z,i,to,K,D,dt)=>{for(let j=0;j<3;j++){z[i+3]+=((to-z[i])*K-z[i+3]*D)*dt/3;z[i]+=z[i+3]*dt/3}};
// two bones of a given length from S toward B. pole: which way the joint in the middle goes. Writes the joint into E and as far as they got into W
const reach=(S,B,p,q,pole,E,W)=>{const d=set(d_,B[0]-S[0],B[1]-S[1],B[2]-S[2]),l=min(long(d[0],d[1],d[2]),(p+q)*.988),n=unit(d),x=(l*l+p*p-q*q)/(2*l),y=sqrt(max(0,p*p-x*x)),o=square(e_,pole,n);mad(E,mad(E,S,n,x),o,y);mad(W,S,n,l)};

/* ---------- the pattern ----------
   Half of each ring, front to back, in meters: across, up from the hip, ahead. Five corners start and end on the middle line, four go either side of it, and that's where the long uneven triangles come from */
const SEAT=[
  [[0,-.078,.062],[.092,-.080,.054],[.142,-.066,-.012],[.095,-.080,-.100],[0,-.074,-.106]],               // what's on the seat
  [[.064,.010,.112],[.158,.018,.056],[.177,.012,-.048],[.082,.004,-.133]],                                   // hips
  [[0,.086,.116],[.098,.088,.092],[.142,.087,-.006],[.100,.092,-.100],[0,.088,-.104]]],                     // where the belt goes
SHIRT=[
  [[0,.108,.117],[.099,.110,.093],[.143,.109,-.006],[.101,.114,-.101],[0,.110,-.105]],                      // tucked in
  [[.056,.158,.134],[.146,.168,.070],[.156,.172,-.042],[.062,.166,-.116]],                                   // and let out a little over the belt
  [[0,.250,.130],[.106,.258,.114],[.157,.262,.010],[.114,.264,-.094],[0,.256,-.106]],                      // ribs
  [[.062,.334,.149],[.158,.350,.086],[.178,.362,-.032],[.080,.344,-.124]],                                  // the points of the yoke
  [[0,.416,.131],[.112,.434,.140],[.190,.446,.014],[.130,.458,-.112],[0,.436,-.106]],                      // chest and shoulder blades
  [[.052,.504,.097],[.162,.524,.046],[.172,.536,-.042],[.070,.542,-.109]],                                  // collarbones
  [[0,.556,.058],[.064,.582,.036],[.090,.590,-.016],[.064,.602,-.062],[0,.598,-.074]]],                    // where the neck comes up out of it
NECK=[[[0,.556,.052],[.046,.572,.040],[.066,.584,-.012],[.049,.596,-.056],[0,.596,-.066]],[[.034,.692,.052],[.064,.698,.010],[.060,.704,-.028],[.030,.708,-.050]]],
// the head, from its own middle
HEAD=[
  [[0,-.112,.078],[.043,-.100,.050],[.060,-.090,.000],[.049,-.092,-.054],[0,-.090,-.068]],                 // under the jaw
  [[.033,-.066,.094],[.068,-.048,.044],[.076,-.034,-.018],[.040,-.036,-.090]],                              // mouth, and the corner of the jaw
  [[0,-.004,.110],[.057,.016,.082],[.084,.024,.004],[.068,.018,-.069],[0,.022,-.101]],                     // nose, cheekbones
  [[.031,.080,.085],[.069,.086,.036],[.067,.093,-.037],[.033,.084,-.092]]],                                  // forehead
/* sleeves and pants: how far along (0 to 1 is the first bone, 1 to 2 the second), across the hinge, across the bend, pushed off the bone */
SLEEVE=[[-.15,.026,.036],[.01,.053,.060],[.17,.063,.068],[.42,.060,.066],[.70,.052,.059],[.93,.051,.057],[1.08,.049,.054],[1.30,.051,.052],[1.56,.045,.044],[1.82,.033,.031]],CUFF=[[1.74,.0420,.0390],[1.96,.0405,.0365]],
PANT=[[-.10,.068,.078],[.10,.092,.094],[.40,.082,.086],[.74,.069,.073],[.95,.061,.069],[1.08,.058,.064],[1.32,.056,.062,-.006],[1.64,.054,.060],[1.92,.064,.074]],SHAFT=[[1.80,.050,.057],[1.955,.046,.052]],
// how far up from the hip each ring of the trunk is
RISE=[-.072,.012,.088,.110,.166,.256,.348,.436,.526,.590],THIN=[.92,.80,.68,.60],NS=RISE.length,ARMS=NS+2,AN=SLEEVE.length+CUFF.length+10,LEGS=ARMS+AN*2,LN=PANT.length+SHAFT.length+1,HELM=LEGS+LN*2,FRAMES=HELM+1,
// only how far along each ring is, and how far it's pushed off, for when they're moving
ALONG=[SLEEVE,CUFF,PANT,SHAFT].map(l=>Float64Array.from(l.flatMap(r=>[r[0],r[3]||0]))),
// a hand, around whatever's in it. How far around each joint is, starting from the side that faces you and going around the outside, and how far off the middle. Then the same with it open
GRIP=[[.92,.0410],[2.02,.0265],[2.98,.0165],[3.86,.0110]],OPEN=[[.92,.0440],[1.50,.0580],[1.86,.0760],[2.12,.0900]],
FINGERS=[[.0305,.0186,0],[.0102,.0192,.0035],[-.0100,.0184,.0015],[-.0290,.0162,-.0045]],
PALM=[[.0265,.0195],[.0275,.0200],[.0385,.0185],[.0415,.0120]],HEX=[[-1,0],[-.70,1],[.70,1],[1,0],[.70,-1],[-.70,-1]];
const loop=h=>{const m=p=>[-p[0],p[1],p[2]];return h.length===5?[...h,m(h[3]),m(h[2]),m(h[1])]:[...h,m(h[3]),m(h[2]),m(h[1]),m(h[0])]};

/* ---------- what they've got on ---------- */
const CLOTHES=()=>({hat:[X(HUE.bone,HUE.straw,.34),.90],band:[X(HUE.umber,HUE.coal,.45),.74],shirt:[X(HUE.brick,HUE.rust,.26),.92],yoke:[X(HUE.bone,HUE.sand,.16),.92],pearl:['#f1ebdf',.30],denim:[X(HUE.navy,HUE.slate,.34),.95],belt:[X(HUE.umber,HUE.coal,.30),.66],buckle:['#cfbd92',.36,.45],boot:[shadeHex(X(HUE.earth,HUE.rust,.34),.80),.62],sole:[X(HUE.coal,HUE.umber,.35),.85],skin:[X(X(HUE.tan,HUE.earth,.46),HUE.rust,.16),.80],hair:[X(HUE.umber,HUE.coal,.42),.95]});

// where a joint of the fingers is, j of them out from the palm. Leaves what faces off of whatever they're holding in Z_, and which way the finger's going in Y_
const joint=(h,j,m,o)=>{const e=h.open,g=GRIP[j],w=OPEN[j],a=lerp(g[0],w[0],e),r=lerp(g[1],w[1],e)*m+h.rt*lerp(j?1:.7,.5,e),c=cos(a),n=sin(a),N=h.near,O=h.out;mad(o,h.P,N,c*r);mad(o,o,O,n*r);set(Z_,N[0]*c+O[0]*n,N[1]*c+O[1]*n,N[2]*c+O[2]*n);set(Y_,O[0]*c-N[0]*n,O[1]*c-N[1]*n,O[2]*c-N[2]*n)},
  // the back of a hand, and a thumb that lies along whatever it is
  flat=(F,i,p,ax,d,m)=>{square(X_,ax,d);square(Z_,up_,d);square(Z_,Z_,X_);pin(F,i,p,X_,d,Z_,m)},
  lies=(o,h,m,t,a,b)=>{mad(o,h.P,h.ax,t*m);mad(o,o,h.near,(a+h.open*.018)*m+h.rt);mad(o,o,h.out,b*m)},
  thumb=(F,i,p,q,r,out,m)=>{unit(set(Y_,q[0]-p[0],q[1]-p[1],q[2]-p[2]));square(X_,out,Y_);cross(Z_,Y_,X_);pin(F,i,r,X_,Y_,Z_,m)};
// where the ankle goes, for a heel on the floor or the ball of a foot on a pedal, tipped by a
const heel=(f,x,y,z,a,k)=>{f.tip=a;return set(f.P,x,y+(.094*cos(a)+.050*sin(a))*k,z+(.050*cos(a)-.094*sin(a))*k)},ball=(o,x,y,z,a,k)=>set(o,x,y-(-.086*cos(a)+.125*sin(a))*k,z-(.125*cos(a)+.086*sin(a))*k);
// what to do once it's gone to the graphics chip, and once they're done for. Out here, so they don't hang on to all the scraps from cutting somebody out
const gone=l=>()=>{for(const q of l)q.sent=true},toss=(...l)=>()=>{for(const g of l)g.dispose()},
  // for joined.js: every corner, measured in the frame it's pinned to, and which line of the picture that frame's on. P: three numbers a corner. W: four, and the line goes in the last one
  pours=l=>(P,W,v,line)=>{for(const q of l){const S=q.spots,w=q.who;for(let i=0,j=(v+q.c)*3,k=(v+q.c)*4+3;i<w.length;i++,j+=3,k+=4){const s=w[i]*4;P[j]=S[s+1];P[j+1]=S[s+2];P[j+2]=S[s+3];W[k]=line+q.line+S[s]-q.f}}};
let desk=new Float32Array(0);

class Driver{
  // somebody to drive it. all: put the rest of the cab in too, ahead of time. The next frame puts away whatever you can't see from where you are
  static board(v,all){if(all)v.sit(true);return v.driver=new Driver(v)}
  /* hold: how far down from the top of the wheel each hand goes, in radians. arms: only those, which is all the film wants when it looks out through somebody's eyes */
  constructor(v,{hold=1.22,arms=false}={}){this.v=v;this.F=new Float32Array(FRAMES*12);this.hold=hold;this.hands=[1,-1].map(s=>({s,P:V(),ax:V(),out:V(),near:V(),P0:V(),ax0:V(),near0:V(),E:V(),W:V(),pole:V(),rt:.012,rt0:.012,t:1,dur:.2,g:s*hold,on:'wheel',open:0}));this.now={s:null,u:null,dt:0,low:0,two:false,cutting:0,park:false,mph:0,brake:0};this.sway=new Float64Array(6);this.last=V();this.busy=0;this.still=0;this.rest=.03;this.lax=1;this.feet=[1,-1].map(s=>({s,P:V(),K:V(),A:V(),tip:.6,yaw:s*.10,pole:V()}));
    this.q={turn:0,side:0,back:0,sit:0,bob:0,yaw:0,nod:0,roll:0,gas:0,brake:0,clutch:0};this.hip=V();this.fit();if(!arms&&this.mind())this.fit();this.pose();this.build(arms);this.turn(0)}

  /* ---------- getting comfortable ----------
     Size comes from how far it is between the seat and where you see out, so the eyes in this head are the ones you've been looking through */
  fit(){const v=this.v,x=v.den.x,e=v.eye,q=this.q,l=(v.chairs||[]).filter(c=>abs(c.x-x)<=c.w/2+.03).sort((a,b)=>b.z-a.z),c=this.seat=l[0]||{kind:'bench',x:v.chair[0],y:v.chair[1]-.05,z:v.chair[2]-.25,w:.5,lean:.2},hard=c.kind==='shell',sink=hard?-.004:c.flat?.018:.028;
    const k=this.k=min(this.cap??9,clamp((e[1]-c.y+sink)/.842,.74,.95));this.hk=lerp(k,1,.45);
    const hip=set(this.hip,c.w>.7?x:c.x,c.y-sink+.080*k+.004,c.z+(hard?-.030:c.flat?.002:.020)+.130*k);q.sit=q.back=this.back=clamp(c.lean-.10,.06,.18);
    // slide up if it's a long way to the wheel or the pedals
    this.wheel();const S=set(S_,0,hip[1]+.50*k,hip[2]-.50*k*sin(q.back));let need=this.nudge??0;for(const h of this.hands){S[0]=hip[0]+h.s*.187*k;const far=gap(S,h.P)-.082*this.hk,have=.554*k*.90;if(far>have){const dy=h.P[1]-S[1],dx=h.P[0]-S[0];need=max(need,h.P[2]-S[2]-sqrt(max(.01,(have+.07)**2-dy*dy-dx*dx)))}}
    this.steps();for(const f of this.feet){const dy=hip[1]-f.P[1],dx=f.P[0]-hip[0]-f.s*.088*k,have=.82*k*.965,z=sqrt(max(.01,have*have-dy*dy-dx*dx));need=max(need,min(.16,f.P[2]-hip[2]-z))}
    this.slid=clamp(need,0,.34);hip[2]+=this.slid;
    // how far back you'd have to lay to have your eyes right where the camera is
    this.seen=clamp((hip[2]+.103*k-e[2])/(.750*k),-.24,.52);
    // knees go out around the wheel, and stop at the door
    const w=v.sw,R=(v.rw||0)+.012,wall=(v.dw?v.dw/2:v.W-.052)-.035,K=V(),A=V(),J=V();for(const f of this.feet){for(const sp of[.10,.24,.38,.52,.68,.86,1.05]){set(f.pole,f.s*sp,1,.35);set(J,hip[0]+f.s*.088*k,hip[1]-.004*k,hip[2]);reach(J,f.P,.415*k,.405*k,f.pole,K,A);if(v.roofed&&abs(K[0])>wall-.066*k){set(f.pole,f.s*max(.10,sp-.14),1,.35);break}if(!w)break;let near=9;for(let i=0;i<28;i++){const a=i/28*TAU,t=w.rotation.x;set(P_,w.position.x+R*sin(a),w.position.y+R*cos(a)*cos(t),w.position.z+R*cos(a)*sin(t));for(const[p,r]of[[J,K],[K,A]]){const d=set(Q_,r[0]-p[0],r[1]-p[1],r[2]-p[2]),u=clamp(((P_[0]-p[0])*d[0]+(P_[1]-p[1])*d[1]+(P_[2]-p[2])*d[2])/dot(d,d),0,1);near=min(near,hypot(p[0]+d[0]*u-P_[0],p[1]+d[1]*u-P_[1],p[2]+d[2]*u-P_[2]))}}if(near>.076*k+.012)break}}
    // and so do elbows
    for(const h of this.hands){S[0]=hip[0]+h.s*.187*k;S[2]=hip[2]-.50*k*sin(q.back);for(const o of[.55,.38,.22,.08,-.06]){set(h.pole,h.s*o,-1,-.12);reach(S,h.P,.292*k,.262*k+.05,h.pole,h.E,h.W);if(!v.roofed||abs(h.E[0])<wall-.055*k)break}}
    this.inner=x>0||x===0?1:0;this.levers={};for(const L of v.levers||[])if(L.what&&!this.levers[L.what])this.levers[L.what]={...L,q:{},a:0}}

  /* Mind your head. Feels around for the roof, the visor and the bar behind them, whatever's really there, and says yes if they had to scoot down or up to make room for the hat */
  mind(){const{v,F,k}=this;this.pose();const H=spot(V(),F,NS+1,0,0,0),m=k*1.08,l=[],lo=[H[0]-.24,H[1],H[2]-.34],hi=[H[0]+.24,H[1]+.42,H[2]+.28],M=new T.Matrix4(),p=V3();
    const look=(o,at)=>{if(!o.visible||o===v.sw)return;o.updateMatrix();const A=at?at.clone().multiply(o.matrix):M;if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent){const q=o.geometry.attributes.position.array,ix=o.geometry.index?.array,n=ix?ix.length:q.length/3,t=new Float32Array(9);for(let i=0;i<n;i+=3){for(let j=0;j<3;j++){const a=(ix?ix[i+j]:i+j)*3;p.set(q[a],q[a+1],q[a+2]).applyMatrix4(A);t[j*3]=p.x;t[j*3+1]=p.y;t[j*3+2]=p.z}let near=true;for(let c=0;c<3&&near;c++)near=max(t[c],t[c+3],t[c+6])>lo[c]&&min(t[c],t[c+3],t[c+6])<hi[c];if(near)l.push(...t)}}for(const c of o.children)look(c,A)};look(v.body);
    // how far it is along one axis to whatever's first
    const far=(x,y,z,c,s)=>{const o=[H[0]+x*m,H[1]+y*m,H[2]+z*m],a=(c+1)%3,b=(c+2)%3;let d=9;for(let i=0;i<l.length;i+=9){const x0=l[i+a]-o[a],y0=l[i+b]-o[b],x1=l[i+3+a]-o[a],y1=l[i+3+b]-o[b],x2=l[i+6+a]-o[a],y2=l[i+6+b]-o[b],w0=x1*y2-x2*y1,w1=x2*y0-x0*y2,w2=x0*y1-x1*y0,w=w0+w1+w2;if(!w||(w0<0||w1<0||w2<0)&&(w0>0||w1>0||w2>0))continue;const t=((l[i+c]*w0+l[i+3+c]*w1+l[i+6+c]*w2)/w-o[c])*s;if(t>0&&t<d)d=t}return d};
    let down=0,up=0;for(const[x,z,y]of[[0,.05,.166],[0,-.07,.166],[.06,0,.172],[-.06,0,.172],[.165,0,.106],[-.165,0,.106],[0,.185,.044],[0,-.185,.050]])down=max(down,(y-.03)*m+.014-far(x,.03,z,1,1));for(const y of[.040,.062,.084,.106,.128])for(const x of[0,.09,-.09])up=max(up,(y<.11?.196:.115)*m+.014-far(x,y,0,2,-1));
    if(down<=0&&up<=0)return false;if(down>0)this.cap=max(.60,k-down/1.018);if(up>0)this.nudge=min(.18,(this.slid||0)+up);return true}

  /* ---------- what's in their hands ---------- */
  // where on the wheel: f, around from the top, plus is left. Or whichever lever's on that side
  rim(h,f){const v=this.v,w=v.sw,s=h.s;if(v.grips&&!w){const G=v.grips[s>0?0:1],t=G[0],b=G[1],a=Cabin.tiller(this.steer||0,this.q.brake,s),y=t[1]-b[1],z=t[2]-b[2];set(P_,t[0],b[1]+y*cos(a)-z*sin(a),b[2]+y*sin(a)+z*cos(a));unit(set(h.ax,P_[0]-b[0],P_[1]-b[1],P_[2]-b[2]));mad(h.P,P_,h.ax,-.030);square(h.out,set(a_,s,0,0),h.ax);cross(h.near,h.ax,h.out);if(s<0)set(h.near,-h.near[0],-h.near[1],-h.near[2]);h.rt=.017;return}
    const t=w?w.rotation.x:.5,R=v.rw||.175,p=w?w.position:null,c=cos(f),n=sin(f),x=p?p.x:v.den.x,y=p?p.y:v.den.top-.03,z=p?p.z:v.den.z-.28;set(h.P,x+R*n,y+R*c*cos(t),z+R*c*sin(t));set(h.ax,-c*s,n*cos(t)*s,n*sin(t)*s);set(h.out,n,c*cos(t),c*sin(t));set(h.near,0,sin(t),-cos(t));h.rt=v.rt||.0122}
  // a knob, from above
  knob(h,L,m){const q=L.q,o=L.top,x=o[0],y=o[1],z=o[2],A=L.at;if(L.rule===Cabin.shift){L.rule(m,q);const a=(q.b||0)*.17,b=-(q.a||0)*.13,y1=x*sin(b)+y*cos(b),x1=x*cos(b)-y*sin(b);set(h.P,A[0]+x1,A[1]+y1*cos(a)-z*sin(a),A[2]+y1*sin(a)+z*cos(a))}
    else{const to=L.rule?L.rule(m,q)||0:0;L.a+=(to-L.a)*(1-exp(-m.dt/(L.ease||.09)));const a=L.a;set(h.P,A[0]+x,A[1]+y*cos(a)-z*sin(a),A[2]+y*sin(a)+z*cos(a))}
    set(h.ax,-h.s,0,0);unit(set(h.near,0,.80,-.60));cross(h.out,h.near,h.ax);if(h.s<0)set(h.out,-h.out[0],-h.out[1],-h.out[2]);h.rt=.021}
  wheel(){for(const h of this.hands)this.rim(h,h.g+(this.at||0))}

  /* ---------- what's under their feet ---------- */
  steps(){const p=this.v.pads,q=this.q,k=this.k,hip=this.hip,L=this.feet[0],R=this.feet[1];
    if(!p){const f=this.v.foot??this.v.den.f;for(let i=0;i<2;i++){const o=this.feet[i];heel(o,hip[0]+o.s*.115*k,f,hip[2]+.47*k-(this.slid||0)*.5,.10,k)}return}
    // the right one's on the gas until it's on the brake. The left one's off to the side until it's needed
    const x=p.x,z=p.z,f=p.f,on=smooth(.02,.22,q.brake),y=.175*lerp(1,p.big,.3);heel(R,x-.110,f,z-.062,.92-.17*q.gas,k);const a=.74-.10*q.brake;ball(a_,x+(p.n>2?.004:.026),f+y-.030*q.brake,z-.006+.036*q.brake,a,k);mix(R.P,R.P,a_,on);R.P[1]+=.030*sin(PI*on);R.tip=lerp(R.tip,a,on);R.yaw=lerp(-.12,-.02,on);
    const c=p.n>2?smooth(.02,.30,q.clutch):0;heel(L,x+.205,f,z-.105,.62,k);if(c>0){const b=.74-.12*q.clutch;ball(a_,x+.118,f+y-.040*q.clutch,z-.006+.046*q.clutch,b,k);mix(L.P,L.P,a_,c);L.P[1]+=.030*sin(PI*c);L.tip=lerp(L.tip,b,c)}}

  /* ---------- put every ring where it goes ---------- */
  pose(){const{F,k,hip,q,seated}=this;let u0=0;set(c_,hip[0],hip[1]+q.bob,hip[2]);as(b_,c_);
    for(let i=0;i<NS;i++){const u=RISE[i],n=clamp((u+u0)/1.12,0,1),t=clamp(u/.56,0,1);turned(q.turn*n,q.side*n,lerp(q.sit,q.back,smooth(-.02,.22,(u+u0)/2)),X_,M_,Z_);turned(q.turn*t,q.side*t,lerp(q.sit,q.back,smooth(-.02,.22,u)),X_,Y_,Z_);if(u<0)mad(P_,b_,Y_,u*k);else{mad(c_,c_,M_,(u-u0)*k);u0=u;as(P_,c_)}pin(F,i,P_,X_,Y_,Z_,k);/* you don't see much of your own chest unless you go looking for it, and never the hole your neck comes out of */if(seated&&i>3){const f=THIN[min(i-4,3)],m=i===NS-1?-.085*k:0;for(let c=0;c<3;c++){F[i*12+6+c]*=f;F[i*12+9+c]+=Z_[c]*m+Y_[c]*m*.25}}}
    // the neck gives a little each way, and the head goes where it's looking
    if(!seated){mad(N_,c_,Y_,.050*k);turned(q.turn+q.yaw,q.roll,-q.nod,wx_,wy_,wz_);unit(mad(M_,Y_,wy_,1));mad(P_,N_,M_,.042*k);square(a_,mad(a_,X_,wx_,1),M_);cross(b_,a_,M_);pin(F,NS,P_,a_,M_,b_,k);mad(P_,mad(P_,N_,wy_,.110*k),wz_,.022*k);pin(F,NS+1,P_,wx_,wy_,wz_,k*1.08)}
    for(let i=0;i<2;i++){this.arm(i);this.leg(i)}
    // and the wheel, if it's in with them
    if(this.helm){const w=this.v.sw;w.updateMatrix();const e=w.matrix.elements,i=HELM*12;for(let c=0;c<3;c++){F[i+c]=e[c];F[i+3+c]=e[4+c];F[i+6+c]=e[8+c];F[i+9+c]=e[12+c]}}}
  // rings along two bones, A to B to C
  limb(i,A,B,C,hinge,rows,end){const F=this.F,k=this.k;set(u_,B[0]-A[0],B[1]-A[1],B[2]-A[2]);set(v_,C[0]-B[0],C[1]-B[1],C[2]-B[2]);unit(as(wx_,u_));unit(as(wy_,v_));unit(mad(wz_,wx_,wy_,1));for(let j=0;j<rows.length;j+=2){const t=rows[j],o=rows[j+1];if(t<=1)mad(P_,A,u_,t);else mad(P_,B,v_,t-1);const d=abs(t-1)<.08?wz_:t<1?wx_:wy_;square(X_,hinge,d);if(end&&t>1){square(a_,end,d);if(dot(a_,X_)<0)set(a_,-a_[0],-a_[1],-a_[2]);unit(mix(X_,X_,a_,t-1));square(X_,X_,d)}cross(Z_,d,X_);if(o)mad(P_,P_,Z_,o*k);pin(F,i++,P_,X_,d,Z_,k)}return i}
  arm(n){const F=this.F,h=this.hands[n],s=h.s,k=this.k,m=this.hk,P=h.P,ax=h.ax,out=h.out,near=h.near,E=h.E,W=h.W,rt=h.rt;
    // reaching a long way brings the shoulder with it
    spot(w_,F,NS-2,s*.187,-.046,-.006);const far=gap(w_,P);mix(S_,w_,P,clamp((far-.60*k)/far,0,.09));
    // the wrist stops a hand short, on the side the arm comes from
    for(let j=0;j<2;j++){unit(set(a_,E[0]-P[0],E[1]-P[1],E[2]-P[2]));const u=clamp(dot(a_,ax),-.75,.75),o=dot(a_,out);mad(W_,P,near,.080*m+rt);mad(W_,W_,out,(.020+.030*o)*m);mad(W_,W_,ax,u*.054*m);reach(S_,W_,.292*k,.262*k,h.pole,E,W)}
    set(u_,E[0]-S_[0],E[1]-S_[1],E[2]-S_[2]);set(v_,W[0]-E[0],W[1]-E[1],W[2]-E[2]);unit(cross(w_,u_,v_));let i=ARMS+AN*n;i=this.limb(i,S_,E,W,w_,ALONG[0],ax);i=this.limb(i,S_,E,W,w_,ALONG[1],ax);
    // four joints around whatever it is. All four fingers bend together
    joint(h,0,m,Q_);as(up_,Z_);unit(set(M_,Q_[0]-W[0],Q_[1]-W[1],Q_[2]-W[2]));unit(as(wx_,v_));
    mad(P_,W,wx_,-.050*k);flat(F,i++,P_,ax,wx_,m);flat(F,i++,W,ax,unit(mad(N_,wx_,M_,1)),m);mix(P_,W,Q_,.46);mad(P_,P_,up_,.004*m);flat(F,i++,P_,ax,M_,m);
    joint(h,0,m,Q_);unit(mad(N_,Y_,M_,.7));square(Z_,Z_,N_);pin(F,i++,Q_,ax,N_,Z_,m);for(let j=1;j<4;j++){joint(h,j,m,Q_);pin(F,i++,Q_,ax,Y_,Z_,m)}
    lies(a_,h,m,.022,.044,.020);lies(b_,h,m,.052,.0225,.005);lies(c_,h,m,.076,.0130,-.004);thumb(F,i++,a_,b_,a_,out,m);thumb(F,i++,a_,c_,b_,out,m);thumb(F,i++,b_,c_,c_,out,m)}
  leg(n){const F=this.F,f=this.feet[n],k=this.k,P=f.P,K=f.K,A=f.A;spot(S_,F,1,f.s*.088,-.016,0);reach(S_,P,.415*k,.405*k,f.pole,K,A);set(u_,K[0]-S_[0],K[1]-S_[1],K[2]-S_[2]);set(v_,A[0]-K[0],A[1]-K[1],A[2]-K[2]);unit(cross(w_,u_,v_));if(w_[0]<0)set(w_,-w_[0],-w_[1],-w_[2]);let i=LEGS+LN*n;i=this.limb(i,S_,K,A,w_,ALONG[2]);i=this.limb(i,S_,K,A,w_,ALONG[3]);turned(f.yaw,0,f.tip,X_,Y_,Z_);pin(F,i,A,X_,Y_,Z_,k)}
  /* and the corners go with them. near: leave a part of somebody where it is until something on it has gone this far, in meters. Without it, everything gets put where it goes */
  lay(near){const F=this.F,a=this.p.array,l=this.parts,one=!this.mesh.layers.mask;let any=false;
    for(let n=0;n<l.length;n++){const q=l[n],L=q.was,f0=q.f*12;const slack=q.leg?near*this.lax:near;if(q.hat&&this.seated){L.fill(0);continue}
      // a frame that's turned shows the most at the far end of what's pinned to it
      if(near){let far=0;for(let i=0,j=f0;i<L.length&&far<slack;i+=12,j+=12){let t=0;for(let c=0;c<9;c++){const d=abs(F[j+c]-L[i+c]);if(d>t)t=d}far=t*q.r+max(abs(F[j+9]-L[i+9]),abs(F[j+10]-L[i+10]),abs(F[j+11]-L[i+11]))}if(far<slack)continue}
      for(let i=0;i<L.length;i++)L[i]=F[f0+i];if(one)continue;
      // each spot once, and then to every corner that's on it
      const S=q.spots,W=q.who;if(desk.length<S.length)desk=new Float32Array(S.length);for(let i=0,j=0;i<S.length;i+=4,j+=3){const f=S[i]*12,x=S[i+1],y=S[i+2],z=S[i+3];desk[j]=F[f]*x+F[f+3]*y+F[f+6]*z+F[f+9];desk[j+1]=F[f+1]*x+F[f+4]*y+F[f+7]*z+F[f+10];desk[j+2]=F[f+2]*x+F[f+5]*y+F[f+8]*z+F[f+11]}
      for(let i=0,j=q.c*3;i<W.length;i++,j+=3){const s=W[i]*3;a[j]=desk[s];a[j+1]=desk[s+1];a[j+2]=desk[s+2]}q.sent=false;any=true}
    if(!any)return;
    // only the parts that haven't gone to the graphics chip yet. Neighbors go together
    const R=this.p.updateRanges;R.length=0;for(let n=0,r=null;n<l.length;n++){const q=l[n],k=q.who.length*3;if(q.sent)r=null;else if(r)r.count+=k;else{r=q.ask;r.start=q.c*3;r.count=k;R.push(r)}}this.p.needsUpdate=true}

  /* ---------- cut it out and sew it together ----------
     Every corner is [frame, across, up, ahead] in that frame. Once it's all been put where it goes, it gets its shade and its colors, and the frames stay pinned to it.
   It comes in parts, each one with its corners side by side, so one can move without the others: the legs, the trunk, the arms, the wheel they're holding, and last the head and the hat, because from their own eyes those get left off the end */
  build(arms){const{v,F}=this,wear=CLOTHES(),trunk_=new Map(),legs=[new Map(),new Map()],sleeves=[new Map(),new Map()],top=new Map(),lid=new Map(),H=NS+1;let to=trunk_;
    const at=c=>spot(V(),F,...c),mid=l=>{const o=V();for(const c of l){const p=at(c);mad(o,o,p,1/l.length)}return o},
      // o: a spot inside of it, so the front of it faces out
      tri=(m,a,b,c,o,k=1)=>{const A=at(a),B=at(b),C=at(c);cross(X_,set(u_,B[0]-A[0],B[1]-A[1],B[2]-A[2]),set(v_,C[0]-A[0],C[1]-A[1],C[2]-A[2]));if(o&&X_[0]*((A[0]+B[0]+C[0])/3-o[0])+X_[1]*((A[1]+B[1]+C[1])/3-o[1])+X_[2]*((A[2]+B[2]+C[2])/3-o[2])<0){[b,c]=[c,b]}const l=to.get(m)||to.set(m,{pin:[],k:[]}).get(m);l.pin.push(...a,...b,...c);l.k.push(k)},
      // between two rings of the same number of corners. odd: the first one's the one that's turned half a step. pick(i, up): what one triangle's made of, if it's not m. up: it's standing on its base
      band=(m,A,B,odd,k,pick)=>{const n=A.length,o=mid([...A,...B]);for(let i=0;i<n;i++){const j=(i+1)%n,p=u=>pick?.(i,u)||m;if(odd){tri(p(0),A[i],B[i],B[j],o,k);tri(p(1),A[i],A[j],B[j],o,k)}else{tri(p(1),A[i],A[j],B[i],o,k);tri(p(0),B[i],B[j],A[j],o,k)}}},
      cap=(m,A,p,o,k)=>A.forEach((a,i)=>tri(m,a,A[(i+1)%A.length],p,o,k)),
      // a ring around a bone, a little uneven, every other one turned half a step
      ring=(f,a,b,j,n,rough=.10)=>Array.from({length:n},(_,i)=>{const t=(i+(j&1)/2)/n*TAU,q=1+rough*(h2(i,j,f%7+1)-.5);return[f,cos(t)*a*q,0,sin(t)*b*q]}),
      grow=(A,x,y=0,z=x)=>A.map(c=>[c[0],c[1]*x,c[2]+y,c[3]*z]),trunk=(h,i)=>loop(h).map(p=>[i,p[0],p[1]-RISE[i],p[2]]);
    if(!arms){const J=SEAT.map(trunk),S=SHIRT.map((h,i)=>trunk(h,i+3)),in_=mid([...J[1],...S[2]]);
      cap('denim',J[0],[0,0,-.010,-.02],mid(J[1]));band('denim',J[0],J[1],0);band('denim',J[1],J[2],1);
      band('shirt',S[0],S[1],0);band('shirt',S[1],S[2],1);band('shirt',S[2],S[3],0);
      // the yoke comes to points across the front, and lower down on the back
      band('shirt',S[3],S[4],1,1,(i,up)=>!up&&(i===3||i===4)?'yoke':0);band('yoke',S[4],S[5],0,1,(i,up)=>up&&(i<2||i>5)?'shirt':0);band('yoke',S[5],S[6],1);to=lid;cap('shirt',S[6],[NS-1,0,.004,-.01],mid(S[4]),.62);to=trunk_;
      // a collar with long points
      {const up=[[0,.648,-.072],[.050,.644,-.056],[.073,.630,-.010],[.055,.604,.037],[.021,.572,.064]],lo=[[0,.596,-.098],[.069,.600,-.076],[.103,.595,-.016],[.091,.560,.050],[.062,.500,.112]],o=mid(S[6]),c=(p,s)=>[NS-1,p[0]*s,p[1]-RISE[NS-1],p[2]];for(const s of[1,-1])for(let i=1;i<5;i++){tri('shirt',c(up[i-1],s),c(lo[i-1],s),c(lo[i],s),o,1.06);tri('shirt',c(up[i-1],s),c(up[i],s),c(lo[i],s),o,1.06)}}
      // the belt, and what holds it shut
      {const A=grow(J[2],1.040,-.014),B=grow(J[2],1.046,.028);band('belt',A,B,0);band('belt',B,grow(J[2],.99,.029),0);const z=.1255,y=.008,n=12,o=(a,b,d)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU,x=sin(t)*a;return[2,x,y+cos(t)*b,z+d-3.4*x*x]}),R=[o(.047,.034,-.007),o(.047,.034,.002),o(.038,.026,.0065)];band('buckle',R[0],R[1],0);band('buckle',R[1],R[2],0);cap('buckle',R[2],[2,0,y,z+.0072],in_,.86);const st=Array.from({length:10},(_,i)=>{const t=i/10*TAU,r=i%2?.0080:.0195;return[2,sin(t)*r,y+cos(t)*r,z+.0078]});cap('buckle',st,[2,0,y,z+.0118],in_,1.25)}
      // down the front: a strip with snaps on it
      const line=[[6+3,.556,.058],[5+3,.504,.097],[4+3,.416,.131],[4+3,.397,.135],[3+3,.334,.149],[2+3,.250,.130],[1+3,.158,.134],[3,.108,.117]],edge=q=>[1,-1].map(x=>[q[0],x*.0125,q[1]-RISE[q[0]],q[2]+.0042]);for(let i=1;i<line.length;i++){const A=edge(line[i-1]),B=edge(line[i]),m=i<4?'yoke':'shirt';tri(m,A[0],A[1],B[0],in_,.93);tri(m,B[0],B[1],A[1],in_,.93)}
      for(const y of[.140,.204,.278,.358,.440,.522]){let i=1;while(line[i][1]>y)i++;const a=line[i-1],b=line[i],t=(a[1]-y)/(a[1]-b[1]),q=t<.5?a:b,z=lerp(a[2],b[2],t)+.0052,Y=y-RISE[q[0]];cap('pearl',Array.from({length:6},(_,j)=>[q[0],sin(j/6*TAU)*.0066,Y+cos(j/6*TAU)*.0066,z]),[q[0],0,Y,z+.0042],in_)}
      for(let n=0;n<2;n++){to=legs[n];const f0=LEGS+LN*n,P=PANT.map((r,j)=>ring(f0+j,r[1],r[2],j,7)),ft=f0+LN-1,s=n?-1:1;cap('denim',P[0],[f0,0,0,0],mid(P[1]));for(let j=1;j<P.length;j++)band('denim',P[j-1],P[j],(j-1)&1,j>2&&j<6?1.10:1);{const l=P.at(-1);cap('denim',l,[l[0][0],0,-.03,0],null,.34)}
        // boots: the shaft goes up under the jeans. Then the instep, the ball of the foot, and a toe you could put through a chain link fence
        const B=SHAFT.map((r,j)=>ring(f0+PANT.length+j,r[1],r[2],j,7,.03)),foot=(y,z,a,b,vy,vz,j)=>Array.from({length:7},(_,i)=>{const t=(i+(j&1)/2)/7*TAU,q=sin(t)*b;return[ft,cos(t)*a,y+q*vy,z+q*vz]}),R=[...B,foot(-.022,.003,.038,.070,.541,.841,2),foot(-.038,.098,.042,.032,1,0,3),foot(-.054,.152,.042,.022,1,0,4),foot(-.063,.206,.025,.012,1,0,5)];for(let j=1;j<R.length;j++)band('boot',R[j-1],R[j],(j-1)&1);cap('boot',R.at(-1),[ft,0,-.066,.236],mid(R.at(-2)));
        const half=[[.027,-.018,0],[.026,.036,0],[.045,.108,-.002],[.041,.158,0],[.024,.212,.006]],out=[...half,[0,.241,.010],...half.slice().reverse().map(([x,z,y])=>[-x,z,y])],A=out.map(([x,z,y])=>[ft,x,-.069+y,z]),C=out.map(([x,z,y])=>[ft,x*.98,-.079+y,z]);band('sole',A,C,0);cap('sole',C,[ft,0,-.080,.09],mid(A));
        const hl=(w,a,b,y)=>[[ft,w,y,a],[ft,w,y,b],[ft,-w,y,b],[ft,-w,y,a]],h1=hl(.033,-.076,-.012,-.052),h0=hl(.028,-.068,-.018,-.094);band('sole',h1,h0,0);cap('sole',h0,[ft,0,-.094,-.043],mid(h1))}}
    for(let n=0;n<2;n++){to=sleeves[n];const f0=ARMS+AN*n,s=n?-1:1,A=SLEEVE.map((r,j)=>ring(f0+j,r[1],r[2],j,7)),c0=f0+SLEEVE.length,w0=c0+2;cap('shirt',A[0],[f0,0,0,0],mid(A[1]));for(let j=1;j<A.length;j++)band('shirt',A[j-1],A[j],(j-1)&1);
      const C=CUFF.map((r,j)=>ring(c0+j,r[1],r[2],0,8,0));band('yoke',grow(C[0],.93,0),C[0],0);band('yoke',C[0],C[1],0);band('yoke',C[1],grow(C[1],.86,0),0,.62);
      // three snaps on the outside of each cuff
      {const o=mid(C[0]),h=this.hands[n];let b=0,far=-9;for(let i=0;i<8;i++){const p=at(C[1][i]),q=at(C[1][(i+1)%8]),d=((p[0]+q[0])/2-o[0])*(h.out[0]*.6+h.near[0]*.8)+((p[1]+q[1])/2-o[1])*(h.out[1]*.6+h.near[1]*.8)+((p[2]+q[2])/2-o[2])*(h.out[2]*.6+h.near[2]*.8);if(d>far){far=d;b=i}}const t=(b+.5)/8*TAU,ct=cos(t),st=sin(t);for(const u of[.25,.72]){const f=u<.5?c0:c0+1,r=CUFF[u<.5?0:1],y=u<.5?.014:-.016,x=ct*r[1]*.93,z=st*r[2]*.93,tx=-st,tz=ct;cap('pearl',Array.from({length:6},(_,j)=>{const a=j/6*TAU,p=cos(a)*.0062,q=sin(a)*.0062;return[f,x+tx*p+ct*.0012,y+q,z+tz*p+st*.0012]}),[f,x+ct*.0052,y,z+st*.0052],o)}}
      const P=PALM.map(([w,t],j)=>HEX.map(([x,z])=>[w0+j,x*w,0,z*t]));for(let j=1;j<4;j++)band('skin',P[j-1],P[j],0);cap('skin',P[3],[w0+3,0,.004,0],mid(P[2]));
      for(const[t,w,l]of FINGERS){const R=[0,1,2,3].map(j=>{const a=w/2*[1,.98,.91,.74][j],h=[.0190,.0174,.0152,.0112][j]/2,y=j?l*[0,.45,.85,1.1][j]:-.010;return[[-1,-.8],[-.72,1],[.72,1],[1,-.8]].map(([x,z])=>[w0+3+j,t+x*a,y,z*h])});for(let j=1;j<4;j++)band('skin',R[j-1],R[j],0);cap('skin',R[3],[w0+6,t,l*1.1+.0058,-.0010],mid(R[2]))}
      const T=[[.0180,.0160],[.0150,.0135],[.0122,.0105]].map(([a,b],j)=>ring(w0+7+j,a,b,0,5,0));band('skin',T[0],T[1],0);band('skin',T[1],T[2],0);cap('skin',T[2],[w0+9,0,.0090,-.002],mid(T[1]))}
    if(!arms){to=top;const L=HEAD.map(h=>loop(h).map(p=>[H,...p]));
      // hair shows below the hat at the back and the sides
      const back=A=>A.reduce((n,c)=>n+c[3],0)/A.length<-.030;for(let i=1;i<L.length;i++){const A=L[i-1],B=L[i],odd=HEAD[i-1].length===4,n=A.length,o=mid([...A,...B]);for(let a=0;a<n;a++){const b=(a+1)%n;for(const t of odd?[[A[a],B[a],B[b]],[A[a],A[b],B[b]]]:[[A[a],A[b],B[a]],[B[a],B[b],A[b]]])tri(i>1&&back(t)?'hair':'skin',...t,o)}}cap('skin',L[0],[H,0,-.092,0],mid(L[1]));cap('hair',L[3],[H,0,.104,-.004],mid(L[2]));
      const N=[NECK[0],NECK[1]].map((h,i)=>loop(h).map(p=>[NS-1+i,p[0],p[1]-(i?.698:RISE[NS-1]),p[2]]));band('skin',N[0],N[1],0);cap('skin',N[1],[NS,0,.03,0],mid(N[0]));
      // the hat. The brim's rolled up at the sides and dips in front, and the crown's got a crease down the middle and a pinch on each side of it
      const n=14,oval=(a,b,y,x=()=>1)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU;return[H,sin(t)*a*x(t),y(t),cos(t)*b-.004]}),s2=t=>sin(t)**2,C=[oval(.0880,.1100,t=>.053+.006*s2(t)),oval(.0850,.1060,()=>.104),oval(.0640,.0920,t=>.150+.020*s2(t)-.006*cos(t),t=>cos(t)>.5&&cos(t)<.95?.74:1)],in_=[H,0,.06,0],o=at(in_);band('hat',C[0],C[1],0);band('hat',C[1],C[2],0);
      {const cr=[[H,0,.126,.050],[H,0,.120,-.004],[H,0,.128,-.060]],of=i=>{const c=cos((i+.5)/n*TAU);return cr[c>.5?0:c<-.5?2:1]};for(let i=0;i<n;i++){const a=C[2][i],b=C[2][(i+1)%n],p=of(i),q=of((i+1)%n);tri('hat',a,b,p,o);if(p!==q)tri('hat',b,p,q,o)}}
      const low=at([H,0,-.6,0]),B=[C[0],oval(.134,.154,t=>.050+.013*s2(t)),oval(.171,.192,t=>.044+.060*s2(t)**1.3-(cos(t)>0?.010:.003)*cos(t)**2)],rim=grow(B[2],1.010,-.0065);for(let i=1;i<3;i++)for(let a=0;a<n;a++){const b=(a+1)%n;tri('hat',B[i-1][a],B[i-1][b],B[i][a],low);tri('hat',B[i][a],B[i][b],B[i-1][b],low)}band('band',B[2],rim,0,1.15);
      const r0=grow(C[0],1.030,.006),r1=grow(C[1],1.034,-.021);band('band',r0,r1,0);band('band',r1,grow(r1,.965,.001),0);{const x=.0905;cap('buckle',Array.from({length:6},(_,j)=>[H,x,.0705+cos(j/6*TAU)*.0115,-.006+sin(j/6*TAU)*.0135]),[H,x+.0055,.0705,-.006],o)}}
    /* every triangle's a little different, and lighter the more it faces up and to the side, so you can still count them in the shade behind a windshield */
    const K=new Kit(-1,1.2),make=(l,m)=>{const g=new T.BufferGeometry(),n=l.pin.length/4,P=new Float32Array(n*3),W=Float32Array.from(l.pin);for(let i=0;i<n;i++){spot(a_,F,W[i*4],W[i*4+1],W[i*4+2],W[i*4+3]);P.set(a_,i*3)}g.setAttribute('position',new T.BufferAttribute(P,3));K.add(m,g);const c=g.attributes.color.array;for(let t=0;t<n/3;t++){const i=t*9,x=P[i+3]-P[i],y=P[i+4]-P[i+1],z=P[i+5]-P[i+2],a=P[i+6]-P[i],b=P[i+7]-P[i+1],d=P[i+8]-P[i+2],nx=y*d-z*b,ny=z*a-x*d,nz=x*b-y*a,f=(nx*.36+ny*.80+nz*.48)/(hypot(nx,ny,nz)||1),r=l.k[t]*(.91+.18*h2(t,n,5))*(.92+(f>0?.24:.14)*f),w=.03*(h2(t,n,8)-.5);for(let j=0;j<9;j+=3){c[i+j]*=r*(1+w);c[i+j+1]*=r;c[i+j+2]*=r*(1-w)}}g.setAttribute('pin',new T.BufferAttribute(W,4));return n/3};
    const cloth=k=>{const[c,r,q]=wear[k];return weather(std(c,r,q?{metalness:q}:{}),{hold:.10,top:1})},cut=[];let sewn=0;const all=l=>{const c=sewn;for(const[k,q]of l)sewn+=make(q,cloth(k))*3;if(sewn>c)cut.push([c,sewn])};K.dry=v.roofed;for(const l of[...legs,trunk_,...sleeves,top])all(l);
    K.nooks(.05);const hat=arms?null:cut.pop();if(!arms){all(lid);/* next to the rest of the trunk */cut.splice(3,0,cut.pop())}K.shine=v.inn?.lamplight?.();const g=new T.Group();K.fuse(g,v.skin,false);
    /* the wheel goes in with them, since that's who's turning it. The one in the truck stays put away until they get out */
    const G=loosen(g.userData.fused.geometry),w=this.helm=!arms&&v.sw?.userData.fused||null,wg=w?.geometry,wn=wg?wg.attributes.position.count:0,wp=new Float32Array(wn*4);for(let i=0;i<wn;i++){const a=wg.attributes.position.array;wp[i*4]=HELM;for(let c=0;c<3;c++)wp[i*4+1+c]=a[i*3+c]}
    const lots=[...cut.map(c=>[G,...c]),...(w?[[wg,0,wn]]:[]),...(hat?[[G,...hat]]:[])],n=lots.reduce((n,[,a,b])=>n+b-a,0),m=new T.BufferGeometry(),ix=[];let pins;
    for(const[name,a]of Object.entries(G.attributes)){const z=a.itemSize,o=new a.array.constructor(n*z);let c=0;for(const[q,i,j]of lots){o.set((name==='pin'&&q===wg?wp:q.attributes[name].array).subarray(i*z,j*z),c*z);c+=j-i}if(name==='pin')pins=o;else m.setAttribute(name,new T.BufferAttribute(o,z,a.normalized))}
    /* the same spot on somebody is a corner of five or six triangles. It only has to be worked out once */
    this.parts=[];{let c=0;for(const[q,i,j]of lots){const h=q===G&&hat&&i===hat[0],e=new T.BufferGeometry();if(h)this.bare=ix.length;if(q===wg)this.rimmed=ix.length;if(q===wg)for(const k of wg.index.array)ix.push(c+k);else for(let k=0;k<j-i;k++)ix.push(c+k);e.setAttribute('position',new T.BufferAttribute(pins.slice(c*4,(c+j-i)*4),4));weld(e);const S=e.attributes.position.array;let f=1e9,g=0,r=0;for(let k=0;k<S.length;k+=4){f=min(f,S[k]);g=max(g,S[k]+1);r=max(r,abs(S[k+1])+abs(S[k+2])+abs(S[k+3]))}this.parts.push({hat:h,leg:f>=LEGS&&f<HELM,f,r,c,spots:S,who:e.index.array,n:g-f,sent:false,ask:{start:0,count:0}});c+=j-i}}
    // was: a part's frames, the last time its corners went along. All of them side by side
    let line=0;for(const q of this.parts){q.line=line;line+=q.n}const places=new Float32Array(line*12);for(const q of this.parts)q.was=places.subarray(q.line*12,(q.line+q.n)*12);
    this.all=ix.length;this.bare??=this.all;this.rimmed??=this.bare;m.setIndex(new T.BufferAttribute(Uint16Array.from(ix),1));this.p=m.attributes.position;this.p.setUsage(T.DynamicDrawUsage);this.p.onUpload(gone(this.parts));
    // they're never far from the seat, so there's no need to go looking for how big they are
    m.boundingSphere=new T.Sphere(V3(this.hip[0],this.hip[1]+.30,this.hip[2]+.15),1.35);const k=this.mesh=new T.Mesh(m,v.skin);k.receiveShadow=true;k.matrixAutoUpdate=false;k.userData.joints={at:places,pour:pours(this.parts)};v.body.add(k);this.lay();
    /* out in the open they throw a shadow. It goes in with the truck's, so that's not another draw either, and it's cut out once, the way they first sat down. Nobody's going to check the elbows, and it's got a hat on even when you're looking out from under it */
    if(!v.roofed&&!arms){const c=v.body.userData.fused.geometry,out=thin(c),mine=new T.BufferGeometry(),P=out.attributes.position,both=new T.BufferGeometry();mine.setAttribute('position',this.p);mine.setIndex(new T.BufferAttribute(m.index.array.filter((_,i)=>i<this.rimmed||i>=this.bare),1));const t=thin(mine),q=new Float32Array(P.array.length+t.attributes.position.array.length),j=[...out.index.array];q.set(P.array);q.set(t.attributes.position.array,P.array.length);for(const i of t.index.array)j.push(i+P.count);both.setAttribute('position',new T.BufferAttribute(q,3));both.setIndex(j);both.boundingSphere=out.boundingSphere;this.shade={of:thinned.get(c),in:both,out};m.addEventListener('dispose',toss(both,out))}
    this.aboard(true);this.sit(!!v.seated)}
  // in it, or out. When they're out, the wheel's just a wheel again
  aboard(is){this.is=is;this.mesh.visible=is;if(this.helm)this.helm.visible=!is;const q=this.shade;if(q){q.of.g=is?q.in:q.out;SHADE.owner=null}}
  on(is){if(this.is!==is)this.aboard(is)}
  // looking out of their eyes, or at them
  sit(on){if(this.seated===on)return;this.seated=on;this.mesh.geometry.setDrawRange(0,on?this.bare:this.all);this.q.back=on?this.seen:this.back;this.pose();this.lay()}
  /* ---------- driving ----------
     What the wheel, the pedals and the levers are doing is already decided. This is just somebody doing it */
  tick(s){/* on foot, that's you standing out there */this.on(!App.walking);if(!this.is)return;/* back on their own after being in with the rig: catch up */const one=!this.mesh.layers.mask;if(this.one&&!one)this.lay();this.one=one;const v=this.v,on=!!v.seated;this.sit(on);const first=this.t==null,W=v.sw?-v.sw.rotation.z:0,near=this.dot(on,s.ch.x);let dt=first?0:s.time-this.t;
    // when you're in there with them, hands that are busy get every frame. Breathing room for the rest of it: twenty times a second is plenty
    if(!first&&(dt<=0||!this.eager&&dt<this.rest&&!(on&&(this.hands[0].t<1||this.hands[1].t<1||(v.sw?abs(W-this.at)*.2:abs(s.steer-this.steer)*.3)>near))))return;this.t=s.time;dt=min(dt,.06);
    const q=this.q,z=this.sway,l=this.last,c=s.ch,x=c.v,R=c.R,H=Hands.ctl,u=s.units[0],m=this.now,spin=dt?clamp((W-this.at)/dt,-9,9):0,turn=clamp(s.steer/(s.P.steerMax||1),-1,1);this.at=W;this.steer=s.steer;m.s=s;m.u=u;m.dt=dt;m.low=u?.range||0;m.two=!!s.two;m.cutting=H.cut||0;m.park=!!H.park;m.mph=abs(x[0]*R[2]+x[1]*R[5]+x[2]*R[8])*2.237;m.brake=H.brake||0;
    // feet
    const stick=u&&!u.u.fluid&&!u.u.servo;q.gas=drift(q.gas,s.dead?0:H.throttle||0,.07,dt);q.brake=drift(q.brake,H.brake||0,.07,dt);q.clutch=drift(q.clutch,stick&&(u.shiftT>0||u.neutral)?1:0,.05,dt);
    /* the truck throws them around some, and they lean to stay up straight. From their own eyes there's less of it, because what you're looking out of is bolted to the truck, and none of the up and down */
    const h=1/max(dt,.008),ax=dt?clamp((x[0]-l[0])*h,-16,16):0,ay=dt?clamp((x[1]-l[1])*h,-16,16):0,az=dt?clamp((x[2]-l[2])*h,-16,16):0,bx=R[0]*ax+R[3]*ay+R[6]*az,by=R[1]*ax+R[4]*ay+R[7]*az,bz=R[2]*ax+R[5]*ay+R[8]*az,lx=atan2(R[3],max(.25,R[4])),lz=atan2(R[5],max(.25,R[4])),k=on?.20:1;as(l,x);
    z[0]=q.side;z[1]=q.back;z[2]=q.bob;give(z,0,clamp(.40*lx-.012*bx,-.26,.26)*k,90,11,dt);give(z,1,(on?this.seen:this.back)+clamp(-.30*lz+.011*bz,-.30,.07)*k,90,12,dt);give(z,2,on?0:clamp(-by*.0016,-.020,.014),240,14,dt);q.side=z[0];q.back=z[1];q.bob=z[2];
    // where they're looking: into the turn, back over their shoulder in reverse, and now and then at a mirror or down past a tire
    const mid=v.den.x<0?1:-1,back=u?.reverse&&(m.mph>.4||H.throttle>.05)?1:0,g=this.look??={n:0,yaw:.01,nod:.01,till:0},slow=m.mph<9;if(s.time>g.till){g.n++;const r=h2(g.n,3,7),w=h2(g.n,5,2),to=r<.42?[0,slow?.12:.02]:r<.60?[-mid*.62,.10]:slow&&r<.76?[-mid*.44,.36]:slow&&r<.90?[mid*.36,.28]:[mid*.58,-.04];g.yaw=to[0];g.nod=to[1];g.till=s.time+(r<.42?1.6+2.6*w:.5+.8*w)}
    q.turn=drift(q.turn,(back?mid*.46:.10*turn)*(on?.2:1),.22,dt);q.yaw=drift(q.yaw,back?mid*1.02:clamp(.55*turn+g.yaw*(1-abs(turn)*.7),-1.15,1.15),.13,dt);q.roll=drift(q.roll,.72*lx,.16,dt);q.nod=drift(q.nod,clamp((back?-.04:.04+g.nod)+.42*lz,-.5,.6),.15,dt);
    this.work(dt,W,spin,m,stick);this.steps();this.pose();this.lay(this.eager?0:near)}
  // about a dot on your screen, in meters, from where you're looking. The farther off that is, the less often they need to move (rest, in seconds). Legs can wait longer (lax), since from out there a door's in the way
  dot(on,x){const c=App.cam,g=App.gl;if(!c||!g){this.rest=.03;return 1e-4}const p=c.position,d=on?.40:max(.5,long(p.x-x[0],p.y-x[1],p.z-x[2])-1);this.rest=on||d>4?d<24?.045:d<60?.09:.2:.03;this.lax=!on&&d>4?4:1;return (on||d<4?1.5:2.2)*d*Math.tan(c.fov*PI/360)/g.domElement.height}
  // let go of one thing and take hold of another
  go(h,on,dur){as(h.P0,h.P);as(h.ax0,h.ax);as(h.near0,h.near);h.rt0=h.rt;h.t=0;h.dur=dur;h.on=on}
  want(k,t){if(this.levers[k]){this.busy=max(t,this.what===k?this.busy:0);this.what=k}}
  work(dt,W,spin,m,stick){const v=this.v,L=this.levers,u=m.u,o=this.hands[this.inner],rev=!!u?.reverse,sh=stick&&u.shiftT>0,w=this.was??={s:sh,r:m.low,t:m.two,b:rev};
    // the hand by the shifter does the shifting, and the transfer case, and the cutting brakes
    this.busy=max(0,this.busy-dt);if(sh&&!w.s||rev!==w.b)this.want(L.shift?'shift':'auto',.62);if(m.low!==w.r||m.two!==w.t)this.want('case',1.15);if(m.cutting>.05)this.want('cut',.30);w.s=sh;w.b=rev;w.r=m.low;w.t=m.two;
    this.still=abs(spin)<.25?this.still+dt:0;if(v.sw)for(let i=0;i<2;i++){const h=this.hands[i],a=this.hands[1-i],free=h.t>=1&&a.t>=1&&a.on==='wheel';
      if(h===o){if(this.busy>0){if(h.on!==this.what&&a.t>=1)this.go(h,this.what,h.on==='wheel'?.24:.18)}else if(h.on!=='wheel'){h.g=h.s*this.hold-W-spin*.26;this.go(h,'wheel',.28)}}
      if(h.on!=='wheel'||h.t<1||v.yoke)continue;const f=h.s*(h.g+W),far=f<.08||f>2.32;
      // out of arm: take a new hold up the other way, one hand at a time. When it's been quiet, both go home
      if(free&&far){const t=.23,to=abs(spin)>.6?f<.08?1.95:.42:this.hold;h.g=h.s*to-W-spin*t;this.go(h,'wheel',t)}else if(free&&this.still>.45&&abs(f-this.hold)>.32){h.g=h.s*this.hold-W;this.go(h,'wheel',.36);this.still=.15}
      // and if the other one's busy, let it slide
      else if(f<-.75)h.g=-h.s*.75-W;else if(f>2.75)h.g=h.s*2.75-W}
    for(let i=0;i<2;i++){const h=this.hands[i];if(h.on==='wheel')this.rim(h,h.g+W);else this.knob(h,L[h.on],m);if(h.t<1){h.t=min(1,h.t+dt/h.dur);const e=smooth(0,1,h.t),l=sin(PI*h.t);mix(h.P,h.P0,h.P,e);unit(mix(h.ax,h.ax0,h.ax,e));square(h.near,mix(a_,h.near0,h.near,e),h.ax);cross(h.out,h.near,h.ax);if(h.s<0)set(h.out,-h.out[0],-h.out[1],-h.out[2]);mad(h.P,h.P,h.near,.042*l);h.rt=lerp(h.rt0,h.rt,e);h.open=.95*l**.7}else h.open+=((h.on==='wheel'?0:.10)-h.open)*(1-exp(-dt/.05))}}
  /* hold still with the wheel turned this far, for pictures */
  turn(st){const q=this.q;this.steer=st;this.at=st*(this.v.ratio||5.5);for(const h of this.hands){h.g=h.s*this.hold+1.05*Math.tanh(this.at/1.05)-this.at;h.open=0}q.back=this.seated?this.seen:this.back;this.wheel();this.steps();this.pose();this.lay()}
}
return Driver})();
