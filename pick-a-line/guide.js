/* Telling you what to do. In a job there are always three things on the screen: the goal says what, the line under it says what to do about it
   right here and right now, and a tag hangs over the spot and says how far. It shows the place and never the way there. Picking the way is still yours. */
"use strict";
Object.assign(Job.prototype,{
  // what a spot's called, when whoever wrote the job didn't say
  placeOf(at){const W=this.W,near=(p,r)=>p&&Math.hypot(p.x-at.x,p.z-at.z)<r;if(near(this.home,24))return this.def.yard||'Gate';if(near(W.spots?.[0],20))return'Lookout';const p=W.pads?.find(p=>p.road!=null&&near(p,28)&&W.roads[p.road].no);return p?'Landing '+W.roads[p.road].no:''},
  // same step, new words: two drums left instead of three
  retell(text,at,{tag,how}={}){this.fx++;const g=this.goals.at(-1);if(!g)return this.goal(text,at,{tag,how});g.text=text;g.at=at;this.now_=text;if(tag!=null)this.tag=tag;if(how!=null)this.how=how;App.goal=at?{x:at.x,z:at.z}:null;this.T?.point?.(at)},

  /* ---------- what your hands could do right here ----------
     what this spot's for, or the tree you're looking at. Only what you've got the gear to do */
  hands(){if(!this.on||this.over||this.busy||App.walking||App.flight||!this.still)return[];const l=this.options().filter(o=>!o.off),m=l.filter(o=>o.main);return m.length?m:l.filter(o=>o.key?.[0]==='cut').slice(0,1)},
  // one line, for whatever matters most
  hint(h=[]){if(!this.on||this.over||this.busy)return'';const say=typeof this.how==='function'?this.how():this.how,tap=Hands.touch?'Tap':'Press',out=Hands.touch?'Tap Get out':'Press H',low=t=>/^(Ed|Dell|Roy|Rey|Tom|Walt|June)\b/.test(t)?t:t[0].toLowerCase()+t.slice(1),can=w=>(w.need||[]).every(k=>this.has(k));
    // something's broken, and there's something you could do about it
    const b=this.bad.find(b=>b.T.ways.some(w=>!w.done&&!w.keep&&(!w.if||w.if(this))&&can(w)));if(b)return`${b.name}. ${this.still?`${out} to fix it`:'Stop and fix it'}.`;
    const near=this.tasks.filter(t=>t.main&&t.near());if(near.length){const t=near.find(can),tip=t?.tip;if(tip)return tip;if(!t){const k=near[0].need.find(k=>!this.has(k)),n=GEAR[k].name.toLowerCase();return`You didn’t bring ${/s$/.test(n)?'':/^[aeiou]/.test(n)?'an ':'a '}${n}. ${out} to see what else you can do.`}
      if(!this.still)return`Stop here to ${low(t.name)}.`;return near.filter(can).length>1?`${out} and pick one.`:`${tap} ${Hands.touch?'':'Enter: '}${t.short||t.name}.`}
    // a tree over the road, close enough to see
    const W=this.W,f=this.sim.ch.R,log=W.logs?.find(l=>l.road!=null&&l.r>this.sim.P.R*.32&&Math.hypot(l.x-this.x[0],l.z-this.x[2])<17&&(l.x-this.x[0])*f[2]+(l.z-this.x[2])*f[8]>-2);if(log)return this.has('saw')||this.has('bow')?this.still?h.length?'Cut the tree, or find a way around it.':'Pull up a little closer to cut it.':'Tree across the road. Stop in front of it to cut it.':`Tree across the road, and you didn’t bring a saw. ${out} to see what else you can do.`;
    const g=App.goal;if(g&&this.r_){const d=this.far(g);if(d<this.r_&&!this.still)return'Stop here.';if(d<this.r_*1.6&&this.still&&d>this.r_)return'A little closer.'}
    return say||''},
  look(){const h=this.hands(),t=this.hint(h);this.hand_=h.length===1?h[0]:null;this.hint_=t},

  // a flat bit of ground beside where you're parked: off the road, clear of everything, where you can see it
  beside(){const W=this.W,[x0,z0,a]=this.def.from?.(W)||[W.start.x,W.start.z,W.start.yaw],fx=Math.sin(a),fz=Math.cos(a);let best=null;for(const s of[1,-1])for(let u=2;u<=12;u++)for(let d=3.2;d<=7.6;d+=.4){const x=x0+fx*u+fz*d*s,z=z0+fz*u-fx*d*s,n=W.roadHere(x,z),off=n?n[0]-ROADS[n[4].kind].w:6;if(off<1.5||W.isWater(x,z))continue;let c=3.2;for(const t of W.treesNear(x,z,5))c=Math.min(c,Math.hypot(t.x-x,t.z-z)-(t.r||.2));if(c<1.3)continue;const y=W.height(x,z),tilt=Math.abs(W.height(x+1.2,z)-W.height(x-1.2,z))+Math.abs(W.height(x,z+1.2)-W.height(x,z-1.2)),v=c-4*tilt-.16*Math.abs(u-8)-.3*d-Math.max(0,Math.abs(y-W.height(x0,z0))-.8);if(!best||v>best.v)best={v,x,z,yaw:a}}
    return best||{x:x0+fx*5+fz*4,z:z0+fz*5-fx*4,yaw:a}}
});

/* things waiting to be picked up, standing on the ground where you can see them. set(n) leaves that many. Solid, so don't back over them */
Backcountry.prototype.stack=function(look,n,x,z,yaw,{color='#4f6f58'}={}){const W=this.w,g=[],c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*(look==='drum'?.78:1.02),v=look==='drum'?(i%2?.16:-.08):.1*(h2(i,3)-.5),px=x+c*u+s*v,pz=z-s*u+c*v,K=new Kit(0,1.2),turn=h2(i,5)*TAU;
    if(look==='drum'){const b=std(color,.62),r=std(shadeHex(color,.72),.6),d=std('#2b2f30',.7);K.add(b,cyl(.29,.86,16),0,.44,0);for(const y of[.02,.30,.58,.87])K.add(r,cyl(.302,.035,16),0,y,0);K.add(r,cyl(.255,.012,16),0,.865,0);K.add(d,cyl(.035,.03,7),.15,.885,.04);K.add(d,cyl(.022,.025,7),-.16,.885,-.06);K.add(std('#d8cbb0',.8),chunk(.26,.2,.012,.002),0,.45,.291)}
    else{const w=std('#a98455',.92),k=std('#8a6740',.94);K.add(w,chunk(.66,.52,.86,.012),0,.27,0);for(const q of[-1,1]){for(const y of[.06,.48])K.add(k,chunk(.70,.07,.03,.004),0,y,q*.435),K.add(k,chunk(.03,.07,.88,.004),q*.335,y,0);K.add(k,chunk(.05,.52,.035,.004),-.30,.27,q*.437);K.add(k,chunk(.05,.52,.035,.004),.30,.27,q*.437)}K.add(k,chunk(.70,.035,.90,.006),0,.545,0)}
    K.nooks(.2);const m=this.prop(K,px,pz,look==='drum'?turn:yaw+.14*(h2(i,7)-.5)),p={x:px,z:pz,r:look==='drum'?.3:.46,h:.9,y:W.height(px,pz)};g.push({m,p})}
  const o={n:0,set(k){o.n=k=clamp(k,0,g.length);g.forEach(({m,p},i)=>{const on=i<k;m.visible=on;const at=W.posts.indexOf(p);if(on&&at<0)W.posts.push(p);else if(!on&&at>=0)W.posts.splice(at,1)});SHADE.stale=Math.max(SHADE.stale,1);return o}};return o.set(n)};

/* the tag over wherever you're headed. If it's off the edge of the glass it slides along the edge and points */
const Way={on:true,els:[],p:null,
  wire(h){this.pref=h.pref;this.on=h.pref('way')!==false},turn(on){this.on=on;this.pref('way',on);if(!on)this.clear()},
  clear(){for(const e of this.els)e.b.hidden=true},
  list(){const J=App.job,p=App.pin,l=[];if(J&&J.on&&!J.over){if(J.marks.length)for(const m of J.marks)l.push(m);else if(App.goal)l.push({x:App.goal.x,z:App.goal.z,name:J.tag});for(const m of J.also)l.push({...m,pin:1})}if(p&&!(J&&App.goal===p))l.push({x:p.x,z:p.z,name:'Pin',pin:1});return l},
  // the part of the glass that's free: under the instruments and the goal, clear of your thumbs and whatever buttons are up
  fit(){const H=Hands,V=$('view'),w=V.clientWidth||innerWidth,h=V.clientHeight||innerHeight,S=getComputedStyle(document.documentElement),g=k=>parseFloat(S.getPropertyValue(k))||0,m=g('--m')||1,k=g('--k')||1,n=getComputedStyle($('safe')),q=s=>Math.max(12,parseFloat(n[s])||0),wide=w>h,P=$('place').getBoundingClientRect(),N=$('navc').getBoundingClientRect(),Z=$('mini').getBoundingClientRect(),R=w-Math.max(12,H.edgeR||0),L=Math.max(12,H.edge||0),T0=q('paddingTop'),floor=h-q('paddingBottom');
    this.box={w,h,l:H.touch&&wide?L+222*k+50:L+46,r:wide?R-46:R-104,slim:R-284*k-50,L:H.touch&&wide?L+222*k:L,R,goal:[wide?P.right+44:w,P.bottom+(wide?34:44+g('--rh'))],map:[Math.min(N.left,Z.left)-64,Math.max(N.bottom,Z.bottom)+54],top:T0+(wide?66:132)*m+34,feet:H.touch?[R-205*k-44,floor-g('--lift')-(wide?156:220)*k-12]:[w,floor],low:floor-(H.touch?wide?112:300*k:80)}},
  // how high and how low a tag can sit this far across
  room(X){const B=this.box,t=Math.max(B.top,X<B.goal[0]?B.goal[1]:0,X>B.map[0]?B.map[1]:0);return[t,Math.max(t,Math.min(B.low,X>B.feet[0]?B.feet[1]-(this.tall||0):1e4))]},
  tick(cam){const box=$('ways'),S=App.sim,W=App.world;if(!box)return;const l=this.on&&S&&App.mode==='drive'&&!App.job?.busy&&$('out').hidden?this.list():[];if(!this.box)this.fit();const B=this.box;this.tall=App.job?.hand_&&B.w<B.h?66:0;const right=App.job?.hand_&&Hands.held&&Hands.touch&&B.w>B.h?B.slim:B.r;
    while(this.els.length<l.length){const t=el('b'),d=el('span',{class:'num'}),b=el('div',{class:'way'},el('div',{},t,d),el('i'));box.append(b);this.els.push({b,t,d})}
    this.els.forEach((e,i)=>{const m=l[i];if(!m){if(!e.b.hidden)e.b.hidden=true;return}const x=App.walking?.p||S.ch.x,far=Math.hypot(m.x-x[0],m.z-x[2]);if(e.x!==m.x||e.z!==m.z||!(performance.now()<e.till)){e.x=m.x;e.z=m.z;e.y=(W.big?W.height(m.x,m.z):W.ground(m.x,m.z))+(m.up||2.5);e.till=performance.now()+1500}
      const t=m.name||'',ft=far*3.28084,d=ft<95?Math.round(ft/5)*5+' ft':ft<995?Math.round(ft/10)*10+' ft':(ft/5280).toFixed(ft<52800?2:1)+' mi';if(e.t.textContent!==t)e.t.textContent=t;if(e.d.textContent!==d)e.d.textContent=d;if(e.b.hidden)e.b.hidden=false;// long ones need more room than most, so they stop sooner
      if(e.long!==t.length+d.length){e.long=t.length+d.length;e.half=e.b.firstChild.offsetWidth/2+3}const lo=Math.max(B.l,B.L+e.half),hi=Math.max(lo,Math.min(right,B.R-e.half));
      const v=(this.p??=V3()).set(m.x,e.y,m.z).applyMatrix4(cam.matrixWorldInverse),back=v.z>-.3;let X,Y,off=false,a=0;if(back){X=v.x>0?hi:lo;const[t,b]=this.room(X);Y=lerp(t,b,.4);off=true;a=v.x>0?0:PI}else{v.applyMatrix4(cam.projectionMatrix);const u=(v.x*.5+.5)*B.w,w=(.5-v.y*.5)*B.h;X=clamp(u,lo,hi);const[t,b]=this.room(X);Y=clamp(w,t,b);if(Math.abs(X-u)+Math.abs(Y-w)>1){off=true;v.set(m.x,e.y-(m.up||2.5)+.5,m.z).project(cam);a=Math.atan2((.5-v.y*.5)*B.h-Y,(v.x*.5+.5)*B.w-X)}}
      const c='way'+(off?' off':'')+(m.pin?' pin':'')+(far<9?' here':'');if(e.b.className!==c)e.b.className=c;if(off)e.b.style.setProperty('--a',a.toFixed(2)+'rad');e.b.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`})}
};
