/* The lookout above the clouds, for somebody going there (billow.js is the clouds, Atlas.crown is which peak). The way to it drawn on the map, signs at the forks, stairs you can climb, and a bed.
   However you sleep up there, you wake up at sunrise with a clear sky and the sun in front of you. None of that's ever by luck. */
"use strict";
const Peak={
  t:0,was:null,route:null,slip:null,signs:[],bed_:null,known:new Map(),
  get on(){return!!App.world?.open_&&!App.job},
  bend:a=>Math.atan2(Math.sin(a),Math.cos(a)),
  name(c,A){return A.pick(ANAMES,c.I,c.J,70)+' Lookout'},
  // the peak in some world you might not be in yet. Nothing the first time you ask, and then f gets called once it's known. It's a second or two of work, so it goes to a crew of its own
  of(word,A,f){const K=this.known;if(K.has(word))return K.get(word);if(App.world?.atlas?.word===word&&App.world.atlas.cr_)return App.world.atlas.cr_;K.set(word,null);const C=new Crew(word,A),s=C.ask({do:'crown'}),look=()=>{C.tick(8);if(!s.ready){setTimeout(look,40);return}C.free();if(s.err){K.delete(word);return}K.set(word,A.cr_=s.o);f()};look();return K.get(word)},
  leave(){this.was=this.route=this.slip=this.bed_=this.up_=this.ask_=null;this.signs=[];this.tower=null;Foot.offer('loft');Foot.floor('loft');Foot.solid('loft');clearTimeout(this.hush);$('hud').classList.remove('hush')},
  // near enough to the top of it that it's where you'd say you were
  here(x=Foot.on?Foot.p:App.sim?.ch.x){const c=Billow.at;return!!c&&!!x&&this.on&&Math.hypot(x[0]-c.x,x[2]-c.z)<170},

  tick(dt){const W=App.world;if(!this.on)return;if(this.was!==W){this.leave();this.was=W;Foot.offer('loft',()=>this.offer());Foot.floor('loft',(x,z,y)=>this.floor(x,z,y));Foot.solid('loft',(q,r,y)=>this.rail(q,y))}
    if(this.nap)this.napping(dt);if(this.up_?.next().done)this.up_=null;if((this.t-=dt)>0)return;this.t=.4;const c=Billow.at;if(c&&W.atlas.cr_)this.mark(c);this.steer(W);this.post(W);
    // which tower you could climb from here
    const x=Foot.on?Foot.p:App.sim.ch.x,t=W.tract(x[0],x[2]),p=t?.pads.find(p=>p.kind==='top');this.tower=null;if(p&&Foot.on&&Math.hypot(p.x-x[0],p.z-x[2])<30){const e=t.roads[p.road]?.pts.at(-6)||{x:p.x+1,z:p.z},a=Math.atan2(p.x-e.x,p.z-e.z);this.tower={x:p.x+Math.sin(a)*4.675,z:p.z+Math.cos(a)*4.675,y:p.y,s:Math.sin(a),c:Math.cos(a)}}},
  // it's on the map from the start, with its name. Anything else you have to go and find
  mark(c){const f=App.trail.paper,id=`top${c.I},${c.J}`;if(!f||f.places.has(id))return;const name=this.name(c,App.world.atlas),x=App.sim.ch.x;f.places.set(id,{id,name,kind:'lookout',x:Math.round(c.x),z:Math.round(c.z)});f.dirty=true;f.ver++;if(!Trek.on)App.toast(`${name} is ${n1(Math.hypot(c.x-x[0],c.z-x[2])/1609.34)} miles ${Trek.way(c.x-x[0],c.z-x[2])}, up above the clouds. It’s on your map. Put a pin on it to get the roads there.`,'',8)},

  /* ---------- the way there ----------
     For a camping trip, or a pin you put on a place you know about */
  to(){if(Trek.going())return Trek.s.to;const p=App.pin;if(!p)return null;let b=null,d=260;for(const q of App.trail.paper.places.values()){const e=Math.hypot(q.x-p.x,q.z-p.z);if(e<d&&q.kind!=='landing'){d=e;b=q}}return b},
  steer(W){const t=this.to();if(!t){this.route=this.slip=null;return}const x=App.sim.ch.x,key=[Math.round(t.x/40),Math.round(t.z/40)].join(),s=this.slip;let R=this.route;if(R&&R.key!==key)R=this.route=null;
    if(s){if(!s.ready)return;this.slip=null;if(s.key===key&&!s.err)this.route=R=this.lay(s.o,key,t)}
    if(R){// real road, for every sheet on the way that's in
      const l=R.legs.find(l=>!l.road&&W.sheets.has(aKey(l.I,l.J)));if(l){l.road=1;const w=W.sheets.get(aKey(l.I,l.J)).way(l.a,l.b);if(w){l.pts=w.pts.slice();l.pts.unshift([l.a.x,l.a.z]);l.pts.push([l.b.x,l.b.z]);l.sure=1}}
      let d=1e9;R.legs.forEach((l,i)=>{const P=l.pts;for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k],ux=b[0]-a[0],uz=b[1]-a[1],f=clamp(((x[0]-a[0])*ux+(x[2]-a[1])*uz)/(ux*ux+uz*uz||1),0,1),e=Math.hypot(a[0]+ux*f-x[0],a[1]+uz*f-x[2])*(l.sure?1:.35);if(e<d){d=e;R.i=i;R.k=k;R.at=[a[0]+ux*f,a[1]+uz*f]}}});R.off=d;if(d<240)return}
    if((this.again=(this.again||0)-.4)>0&&R)return;this.again=12;this.slip=W.crew.ask({do:'route',x:x[0],z:x[2],tx:t.x,tz:t.z});this.slip.key=key},
  lay(o,key,t){if(!o)return null;const legs=[];for(let i=1;i<o.length;i++){const a=o[i-1],b=o[i];legs.push({I:b.I,J:b.J,a,b,pts:[[a.x,a.z],[b.x,b.z]]})}return{key,legs,i:0,k:1,at:[o[0].x,o[0].z]}},
  // what's left of it, on whichever map's asking. Dashes where it's only the general idea
  draw(g,X,Y,s){const R=this.route;if(!R||!this.on)return;g.lineCap=g.lineJoin='round';for(const[c,w]of[['#f4ead2d0',7],['#1f8a86',3.6]]){g.strokeStyle=c;g.lineWidth=w*s;for(const sure of[1,0]){g.setLineDash(sure?[]:[1*s,9*s]);g.beginPath();let on=false;for(let i=R.i;i<R.legs.length;i++){const l=R.legs[i];if(!!l.sure!==!!sure){on=false;continue}let P=l.pts;if(i===R.i)P=[R.at,...P.slice(R.k)];else if(on)P=P.slice(1);P.forEach((p,k)=>on||k?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));on=true}g.stroke()}}g.setLineDash([])},

  /* ---------- signs ----------
     Within a few sheets of it, every fork on the way has one: which way, and how far. They're always there, whether you're headed for it or not */
  post(W){const c=Billow.at;if(!c||this.up_)return;const q=this.ask_;if(q){if(!q.s.ready)return;this.ask_=null;const v=App.trail.views?.get(q.t.key);if(q.s.o&&v&&W.sheets.get(q.t.key)===q.t)this.up_=this.forks(q.t,v,q.s.o);return}
    for(const[K,t]of W.sheets){if(t.told||!App.trail.views?.get(K)||Math.max(Math.abs(t.I-c.I),Math.abs(t.J-c.J))>4)continue;t.told=1;if(t.I===c.I&&t.J===c.J){const p=t.pads.find(p=>p.kind==='top');if(p)this.up_=this.forks(t,App.trail.views.get(K),[null,{x:p.x,z:p.z}])}else this.ask_={t,s:W.crew.ask({do:'route',x:t.cx,z:t.cz,tx:c.x,tz:c.z})};return}},
  // one thing a frame: working out a way through a sheet, or putting a sign up
  *forks(t,v,o){yield*t.webs();const c=Billow.at,out=o[1],put=[],name=this.name(c,App.world.atlas);let rest=0;for(let i=2;i<o.length;i++)rest+=Math.hypot(o[i].x-o[i-1].x,o[i].z-o[i-1].z)*1.3;
    for(const g of t.gates||App.world.atlas.gates(t.I,t.J)){if(Math.hypot(g.x-out.x,g.z-out.z)<60)continue;yield;if(v.gone)return;const w=t.way(g,out);if(!w)continue;for(let i=1;i<w.legs.length&&put.length<9;i++){const A=w.legs[i-1],B=w.legs[i],P=A.r.pts,Q=B.r.pts,da=Math.sign(A.b-A.a),db=Math.sign(B.b-B.a);if(!da||!db)continue;const at=(L,k)=>L[clamp(k,0,L.length-1)],p=at(P,A.b-da*4),p0=at(P,A.b-da*6),p1=at(P,A.b-da),q0=at(Q,B.a),q1=at(Q,B.a+db*5);
        // the first stretch of it says which way to lean
        const hx=p1.x-p0.x,hz=p1.z-p0.z,l=Math.hypot(hx,hz)||1,ux=hx/l,uz=hz/l,qx=q1.x-q0.x,qz=q1.z-q0.z,turn=Math.atan2(ux*qz-uz*qx,ux*qx+uz*qz);if(put.some(s=>Math.hypot(s[0]-p.x,s[1]-p.z)<30))continue;put.push([p.x,p.z]);
        let left=rest;for(let j=i;j<w.legs.length;j++)left+=Math.abs(w.legs[j].r.pts[w.legs[j].b].s-w.legs[j].r.pts[w.legs[j].a].s);const mi=left/1609.34,far=mi<.95?`${Math.max(1,Math.round(mi*10))/10} mi`:`${n1(mi)} mi`,k=ROADS[A.r.kind].w+1.5;
        // looking down +z, +x is on your left, so a turn to the left comes out below zero
        App.trail.sign(v,turn<-.35?`←  ${name}  ${far}`:turn>.35?`${name}  ${far}  →`:`↑  ${name}  ${far}`,p.x-uz*k,p.z+ux*k,Math.atan2(ux,uz),true);yield;if(v.gone)return}}
    // and the hard way up says what it is before you're on it
    const h=t.roads.find(r=>r.hard);if(h&&h.pts.length>8){const a=h.pts[4],b=h.pts[6],l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,k=ROADS.jeep.w+1.9;App.trail.sign(v,`${h.name}.  The hard way up`,a.x-uz*k,a.z+ux*k,Math.atan2(ux,uz)-.15,true)}},

  /* ---------- up the stairs ----------
     Everything's measured from the middle of the tower, the way works.js builds it: stairs on the left side going up, a walk all the way around, and the cab in the middle */
  H:7.275,LANES:[[2.32,2.74,-2.74,2.74,1],[-2.74,-2.32,-2.74,2.74,1],[-2.74,2.74,2.32,2.74,1],[-2.74,2.74,-2.74,-2.32,1],[2.32,3.84,-2.84,-2.42,1],[3.36,3.86,-2.84,3.5,0]],
  local(x,z){const t=this.tower,a=x-t.x,b=z-t.z;return[a*t.c-b*t.s,a*t.s+b*t.c]},
  world(u,v){const t=this.tower;return[t.x+u*t.c+v*t.s,t.z-u*t.s+v*t.c]},
  floor(x,z,y){const t=this.tower;if(!t)return;const[u,v]=this.local(x,z),Y=y-t.y;if(Math.abs(u)>4.3||Math.abs(v)>4.2)return;const H=this.H;if(Y>H-1.1&&(Math.max(Math.abs(u),Math.abs(v))<3.12||u>3&&u<4.14&&v<-2.1&&v>-3.14))return t.y+H;if(u>3.1&&u<4.1&&v>-2.3&&v<3.55){const h=clamp((3.45-v)/5.6,0,1)*H;if(h<Y+1.7)return t.y+Math.min(h,Y+.45)}},
  rail(q,y){const t=this.tower;if(!t)return;const Y=y-t.y;if(Y<.55||Y>12)return;const[u,v]=this.local(q[0],q[1]);if(Math.hypot(u,v)>7)return;let b=null,d=1e9;for(const[a0,a1,b0,b1,top]of this.LANES){if(top&&Y<this.H-.5)continue;const U=clamp(u,a0,a1),V=clamp(v,b0,b1),e=Math.hypot(U-u,V-v);if(e<d){d=e;b=[U,V]}}if(!b||d<1e-4)return;const w=this.world(...b);q[0]=w[0];q[1]=w[1]},

  /* ---------- a bed for the night ---------- */
  offer(){const t=this.tower;if(!t||this.nap||Trek.asleep)return null;const up=Foot.gy-t.y>this.H-.6,[x,z]=this.world(...(up?[2.3,-1.42]:[3.62,3.6]));if(!up)return Foot.hands?null:{label:'Climb up',key:'up',at:[x,t.y+1,z],near:2.6,hold:0,go:()=>this.climb()};
    const late=!Trek.going()||Trek.h>=17||Trek.h<5;return[{label:'Sleep till sunrise',key:'bed',at:[x,Foot.gy+1,z],near:2.4,hold:late?.8:0,...(late?{go:()=>this.sleep()}:{}),say:late?'':'Too early to turn in'},{label:'Climb down',key:'down',at:[...this.world(3.62,-2.3).slice(0,1),Foot.gy+.9,this.world(3.62,-2.3)[1]],near:1.3,hold:0,go:()=>this.climb(-1)}]},
  // up or down the stairs by yourself, for anybody who'd rather not steer
  climb(way=1){const S=[[3.62,3.7],[3.62,-2.62],[2.55,-2.62]],P=way>0?S:S.slice().reverse();let i=0;Foot.lead=(dt,mz)=>{if(!this.tower||mz<-.5)return false;const p=Foot.p,[u,v]=this.local(p[0],p[2]),g=P[i],du=g[0]-u,dv=g[1]-v,d=Math.hypot(du,dv);if(d<.14)return++i<P.length;const sp=Math.min(d,dt*(i===1&&way>0||i===2&&way<0?1.15:1.7)),w=this.world(u+du/d*sp,v+dv/d*sp),a=Math.atan2(w[0]-p[0],w[1]-p[2]);p[0]=w[0];p[2]=w[1];Foot.yaw+=this.bend(a-Foot.yaw)*Math.min(1,dt*3);Foot.step_(sp,dt)}},
  sleep(){if(Trek.going()){Trek.sleep(null,true);return}this.nap={t:0};const b=this.box??=(()=>{const e=el('div',{id:'nap',hidden:true},el('b',{textContent:'Asleep in the lookout'}));$('hud').append(e);return e})();b.hidden=false;b.style.opacity=0;Hands.release()},
  napping(dt){const n=this.nap,b=this.box;n.t+=dt;if(!this.on){this.nap=null;b.hidden=true;return}b.style.opacity=(n.t<1.2?n.t/1.2:1-clamp((n.t-3.2)/2.4,0,1)).toFixed(2);if(n.t>1.9&&!n.up){n.up=1;App.setHour('dawn.clear');App.run.time+=6*3600;this.rise()}if(n.t>5.6){this.nap=null;b.hidden=true}},
  // on your feet at the rail, looking at it come up
  rise(){const S=Math.atan2(SUN.x,SUN.z),h=$('hud').classList;h.remove('hush');void $('hud').offsetWidth;h.add('hush');clearTimeout(this.hush);this.hush=setTimeout(()=>h.remove('hush'),8200);if(Foot.on){Foot.yaw=S-.16;Foot.pitch=-.05;Foot.v[0]=Foot.v[1]=0;Foot.lead=null;if(this.tower&&Foot.gy-this.tower.y>3){const t=this.tower,s=Math.sin(S),c=Math.cos(S),u=s*t.c-c*t.s,v=s*t.s+c*t.c,/* out at whichever corner's closest, where there's no shutter prop in the way */w=this.world(u<0?-2.66:2.66,v<0?-2.66:2.66);Foot.p[0]=w[0];Foot.p[2]=w[1];Foot.gy=t.y+this.H;Foot.p[1]=Foot.gy+Foot.tall}}else{App.C.yaw=this.bend(S+.2-App.C.head);App.C.idle=-20}}
};
