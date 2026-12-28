/* The lay of a whole world, from one word. No drawing in here, and nothing that takes long.
   The world is cut into sheets two kilometres on a side, and it never ends. For any sheet you ask about, this says which neighbor its water runs to and where the creek
   crosses, how much country drains through it, how high that crossing is, how high the ridge between two sheets stands along its whole length, and what kind of country it is.
   Nothing here remembers anything it couldn't work out again, so two sheets made a year apart still meet.

   Water finds its way downhill sheet by sheet until it reaches a low spot with no way out, and that's a lake. Heights are worked out from the lake up:
   a big river hardly climbs, a creek at the head of a draw climbs fast. So a lake basin is ten or fifteen sheets of mountains draining to one piece of flat water.

   x runs west, z runs north, heights are metres above the sea. A sheet is named by two whole numbers, I and J, and its middle is at (I, J) times 2048. */
"use strict";
const AD=[[1,0],[-1,0],[0,1],[0,-1]],ABACK=[1,0,3,2],ASPAN=2048,AHALF=1024;
// a number from 0 to 1 for a pair of whole numbers, the same every time
const aHash=(i,j,s)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1013904223)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>13)>>>0)/4294967296},
  // the same thing, smooth between the whole numbers
  aNoise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,U=u*u*u*(u*(u*6-15)+10),V=v*v*v*(v*(v*6-15)+10),a=aHash(i,j,s),b=aHash(i+1,j,s),c=aHash(i,j+1,s),d=aHash(i+1,j+1,s);return a+(b-a)*U+(c-a+(a-b+d-c)*U)*V},
  aSmooth=(a,b,x)=>{x=x<=a?0:x>=b?1:(x-a)/(b-a);return x*x*(3-2*x)},aLerp=(a,b,t)=>a+(b-a)*t;
/* how a ridge falls away from its crest, and a valley wall climbs from its floor: round at the start, then a steady slope */
const aFall=(u,r,k)=>k*(Math.sqrt(u*u+r*r)-r);

class Atlas{
  constructor(word){this.word=String(word).trim().toLowerCase()||'cedar';let h=2166136261;for(const c of this.word+'|open'){h^=c.codePointAt(0);h=Math.imul(h,16777619)}this.s=h|0;this.memo=new Map();this.em=new Map()}
  h(i,j,k){return aHash(i,j,this.s+k)}
  key(I,J){return(I+32768)*65536+(J+32768)}

  /* ---------- which way the water goes ----------
     A smooth lie of the land nobody ever sees. Each sheet drains to one of the neighbors that sits lower on it, picked by chance, so creeks wander and join instead of running side by side */
  pot(I,J){return aNoise(I/13+.37,J/13+.11,this.s+1)+.36*aNoise(I/5.7+9.1,J/5.7+3.3,this.s+2)}
  node(I,J){const K=this.key(I,J);let o=this.memo.get(K);if(o)return o;if(this.memo.size>6000)this.memo.clear();const p=this.pot(I,J);let to=-1,sum=0;const w=[0,0,0,0];for(let d=0;d<4;d++){const q=p-this.pot(I+AD[d][0],J+AD[d][1]);if(q>0){w[d]=Math.pow(q,1.25);sum+=w[d]}}
    if(sum>0){let r=this.h(I,J,5)*sum;for(let d=0;d<4;d++)if(w[d]>0){to=d;r-=w[d];if(r<0)break}}o={I,J,p,to,n:0,z:null};this.memo.set(K,o);return o}
  // the sheet this one's water runs into, or nothing if it's a lake
  down(I,J){const d=this.node(I,J).to;return d<0?null:[I+AD[d][0],J+AD[d][1]]}
  // which of its four sides water comes in through
  ins(I,J){const l=[];for(let d=0;d<4;d++)if(this.node(I+AD[d][0],J+AD[d][1]).to===ABACK[d])l.push(d);return l}
  // how many sheets of country drain out through this one, itself included
  drains(I,J){const o=this.node(I,J);if(o.n)return o.n;let n=1;for(const d of this.ins(I,J))n+=this.drains(I+AD[d][0],J+AD[d][1]);return o.n=n}

  /* ---------- how high ----------
     A lake sits wherever the big country puts it. Everything above it is so many metres higher, sheet by sheet, and the less water there is the steeper it climbs */
  lake(I,J){return Math.round(560+640*aNoise(I/37+5.5,J/37+1.5,this.s+7)+90*aNoise(I/11,J/11,this.s+8))}
  // metres a creek falls crossing one sheet, when n sheets of country are behind it
  drop(n,I,J){return(7+78/Math.sqrt(1+.8*n))*(.8+.4*this.h(I,J,9))}
  // the height of the spot where this sheet's water leaves it. For a lake, the water itself
  out(I,J){const o=this.node(I,J);if(o.z!=null)return o.z;if(o.to<0)return o.z=this.lake(I,J);const[a,b]=this.down(I,J),q=this.node(a,b);return o.z=q.to<0?this.out(a,b)+3+8*this.h(I,J,10):this.out(a,b)+this.drop(this.drains(I,J),I,J)}
  // how tall the hills on a sheet stand over its creek
  relief(I,J){const o=this.node(I,J);return o.r??=Math.round(250*(.6+.66*aNoise(I/7.3+2.2,J/7.3+7.7,this.s+11))*(o.to<0?.6:1))}

  /* ---------- the ridges between sheets ----------
     Four sheets meet at a corner, and that's a high point. It isn't square on the grid: each one is pushed off a little, and the ridges between them wander */
  corner(I,J){const K=this.key(I,J)+.5;let o=this.memo.get(K);if(o)return o;let top=-1e9,r=0;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const R=this.relief(I+a,J+b);top=Math.max(top,this.out(I+a,J+b)+.52*R);r+=R/4}
    o={x:(I+.5)*ASPAN+(this.h(I,J,12)-.5)*190,z:(J+.5)*ASPAN+(this.h(I,J,13)-.5)*190,y:top+(.10+.34*this.h(I,J,14))*r};this.memo.set(K,o);return o}
  /* The edge between a sheet and its neighbor to the +x (axis 0) or +z (axis 1).
     a, b: the two corners it runs between. flow: 1 when water crosses it going up in x or z, -1 going down, 0 when it's a divide.
     c: where along it the creek crosses, or the low spot of the pass, in metres from the middle of the edge. z: how high that spot is. n: sheets of country behind the creek */
  edge(I,J,axis){const K=this.key(I,J)+(axis?.25:.125);let e=this.em.get(K);if(e)return e;if(this.em.size>3000)this.em.clear();const I2=I+(axis?0:1),J2=J+(axis?1:0),A=this.node(I,J),B=this.node(I2,J2),flow=A.to===(axis?2:0)?1:B.to===(axis?3:1)?-1:0,a=axis?this.corner(I-1,J):this.corner(I,J-1),b=this.corner(I,J),
      H=(this.relief(I,J)+this.relief(I2,J2))/2,ra=this.h(I,J,20+axis),rb=this.h(I,J,22+axis),rc=this.h(I,J,24+axis),rd=this.h(I,J,26+axis),lo=Math.max(this.out(I,J),this.out(I2,J2));
    e={I,J,axis,flow,a,b,H,k:I*7+J*13+axis*101,c:(ra-.5)*(flow?660:880),dip:H*(.2+.36*rb),wide:(.26+.2*rc)*ASPAN,lo,
      // the middle of the edge, and which way is along it
      mx:axis?I*ASPAN:(I+.5)*ASPAN,mz:axis?(J+.5)*ASPAN:J*ASPAN};
    if(flow){const up=flow>0?[I,J]:[I2,J2];e.n=this.drains(...up);e.z=this.out(...up);e.w=this.width(e.n);e.side=rd<.5?1:-1}else{e.z=Math.max(this.crest(e,e.c),lo+.34*H);e.kind=this.passKind(e,rd)}
    this.em.set(K,e);return e}
  // the edge on one side of a sheet: 0 is +x, 1 is -x, 2 is +z, 3 is -z
  side(I,J,d){return d===0?this.edge(I,J,0):d===1?this.edge(I-1,J,0):d===2?this.edge(I,J,1):this.edge(I,J-1,1)}
  // how high the ridge stands at s metres along an edge from its middle, before any creek cuts through it
  crest(e,s){const t=clamp((s+AHALF)/ASPAN,0,1),u=(s-e.c)/e.wide,sag=Math.abs(u)<1?e.dip*(1-u*u)*(1-u*u):0,knob=e.H*.3*(aNoise(t*5.3+e.k*.37,e.k*.11,this.s+30)-.5)*4*t*(1-t);return Math.max(aLerp(e.a.y,e.b.y,t)-sag+knob,e.lo+.3*e.H)}
  // how far the top of the ridge wanders off the line between the two sheets. None at its ends, none where a road or a creek goes through
  stray(e,s){const t=clamp((s+AHALF)/ASPAN,0,1);return 260*(aNoise(t*3.1+e.k*.53,e.k*.29,this.s+31)-.5)*aSmooth(0,.2,t)*aSmooth(0,.2,1-t)*aSmooth(60,330,Math.abs(s-e.c))}
  // half the width of the water where a creek leaves a sheet, by how much country it drains
  flowOf(n){return n<=2?n:2+1.5*Math.log2(n/2)}
  width(n){return .35+2.9*Math.pow(1+this.flowOf(n),.55)}
  // what crosses a divide: a road over a low pass, a two-track, or a jeep trail over a high one
  passKind(e,r){const up=e.z-e.lo;return up<70&&r<.6?'good':up<120&&r<.75||r<.2?'rough':r>.9?'old':'jeep'}

  /* ---------- the shape of it, roughly ----------
     Ridges where sheets meet, falling away on both sides, and a valley cut through wherever a creek crosses. Close to an edge this is exactly the ground.
     Out in the middle of a sheet it's only near enough for the horizon: the real thing has rain to answer to */
  // one ridge: how high the ground would be at (x, z) if this edge were the only thing there
  ridge(e,x,z){const s=e.axis?x-e.mx:z-e.mz,d=e.axis?z-e.mz:x-e.mx,sa=e.axis?e.a.x-e.mx:e.a.z-e.mz,sb=e.axis?e.b.x-e.mx:e.b.z-e.mz,da=e.axis?e.a.z-e.mz:e.a.x-e.mx,db=e.axis?e.b.z-e.mz:e.b.x-e.mx;
    // past either end it falls away from the corner itself. In between, the line leans from one corner's place to the other's and wanders on top of that
    if(s<=sa)return e.a.y-aFall(Math.hypot(s-sa,d-da),40,.56);if(s>=sb)return e.b.y-aFall(Math.hypot(s-sb,d-db),40,.56);const t=(s-sa)/(sb-sa),S=-AHALF+ASPAN*t;return this.crest(e,S)-aFall(d-aLerp(da,db,t)-this.stray(e,S),40,.56)}
  // one creek crossing: the valley it runs in, straight through the edge
  gap(e,x,z){const s=e.axis?x-e.mx:z-e.mz,d=(e.axis?z-e.mz:x-e.mx)*e.flow,u=Math.abs(s-e.c)-e.w-24;return e.z-d*(d>0?e.gd:e.gu)+(u>0?aFall(u,34,.5):0)}
  // every edge that touches a sheet: its own four, and the eight that run on from its corners
  around(I,J){const K=this.key(I,J)+.75;let l=this.em.get(K);if(l)return l;l=[this.edge(I,J,0),this.edge(I-1,J,0),this.edge(I,J,1),this.edge(I,J-1,1),this.edge(I,J+1,0),this.edge(I,J-1,0),this.edge(I-1,J+1,0),this.edge(I-1,J-1,0),this.edge(I+1,J,1),this.edge(I-1,J,1),this.edge(I+1,J-1,1),this.edge(I-1,J-1,1)];
    for(const e of l)if(e.flow&&e.gd==null){const dn=e.flow>0?[e.I+(e.axis?0:1),e.J+(e.axis?1:0)]:[e.I,e.J],q=this.node(...dn);e.gd=q.to<0?.004:clamp((e.z-this.out(...dn))/1500,.004,.06);e.gu=clamp(this.drop(e.n,e.I,e.J)/1700,.006,.07)}this.em.set(K,l);return l}
  // the ground near the edges of sheet (I, J), from the ridges and the gaps alone
  frame(I,J,x,z){const l=this.around(I,J);let y=-1e9,v=1e9;for(const e of l){const r=this.ridge(e,x,z);if(r>y)y=r;if(e.flow){const g=this.gap(e,x,z);if(g<v)v=g}}return v<y?v:y}
  sheetOf(x,z){return[Math.round(x/ASPAN),Math.round(z/ASPAN)]}
}
if(typeof module!=='undefined')module.exports={Atlas};
