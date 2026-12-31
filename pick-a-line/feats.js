/* Achievements, and the stickers that come with them. Eight of them, one a secret. Each one's a thing you did out there, and it's a sticker you can put on any truck.
   They're saved in one drawer, feats: {id: when}. That goes along with your account like the rest of your save, and works the same without one. They only ever add up: nothing in here takes one away.
   To have the achievements and not the stickers on trucks, set STICKERS to false. The bench page, the drawing and the words about it all go. */
"use strict";
const FEATS=[
  {id:'hired',name:'On the payroll',how:'Finish your first job for Long Draw.',got:'Marlene pays every Friday.'},
  {id:'stock',name:'Bone stock',how:'Take a truck nobody’s changed to the top of a mountain.',got:'Nobody’d done a thing to it. Nobody had to.'},
  {id:'three',name:'Three wheels down',how:'Keep a tire in the air for three seconds without stopping.',got:'The other three did the work.'},
  {id:'fine',name:'Probably fine',how:'Break something, then drive another half mile on it.',got:'It held. Dell would’ve told you to bring a spare.'},
  {id:'match',name:'One match',how:'Light a campfire with one match and no gas.',got:'You laid it right the first time.'},
  {id:'wood',name:'Cut your own',how:'Drop a tree, split it, and burn it.',got:'It warms you twice.'},
  {id:'slept',name:'Slept out',how:'Finish a camping trip in Open country.',got:'You got there, and you took your time.'},
  {id:'beer',name:'Hold my beer',secret:true,how:'You’ll know when you’ve done it.',got:'All the way over and back onto the tires. Nobody’s going to believe you.'}
];

/* What's on each sticker: flat pieces of vinyl, bottom one first, [color, corners]. It's two across, one each way from the middle, y up. The menus and the trucks both draw from this */
const Vinyl=(()=>{
  const {bone,coal,amber,orange,red,deep,pine,khaki,earth,aqua,navy,sand,moss}=HUE,
    ring=(r,n=18,x=0,y=0,ry=r,a=0)=>Array.from({length:n},(_,i)=>{const t=a+i/n*TAU;return[x+Math.sin(t)*r,y+Math.cos(t)*ry]}),box=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],
    turn=(l,a,x=0,y=0)=>l.map(([p,q])=>[x+p*Math.cos(a)-q*Math.sin(a),y+p*Math.sin(a)+q*Math.cos(a)]),
    disc=(c,n=20)=>[[bone,ring(1,n)],[c,ring(.89,n)]],shape=(l,c,k=.86)=>[[bone,l],[c,l.map(([x,y])=>[x*k,y*k])]],
    tire=(x,y,c=coal)=>[[c,ring(.25,12,x,y)],[bone,ring(.10,8,x,y)]];
  return{
    // a way up through the hills, and somewhere to be
    hired:[...disc(deep),[aqua,[[-.72,-.34],[-.26,.44],[.02,.06],[.30,.56],[.76,-.34]]],[pine,[[-.82,-.34],[.82,-.34],[.55,-.70],[0,-.88],[-.55,-.70]]],[bone,[[-.26,.44],[-.42,.17],[-.26,.23],[-.12,.15]]],[bone,[[.30,.56],[.13,.27],[.29,.34],[.44,.25]]],...[[-.44,-.62,.5],[-.14,-.52,.15],[.16,-.55,-.2],[.42,-.44,.6]].map(([x,y,a])=>[amber,turn(box(-.10,-.035,.10,.035),a,x,y)])],
    stock:[...shape(turn(box(-.98,-.68,.98,.68),0),moss,.88),[bone,turn([[-.38,-.13],[.38,-.13],[.38,.13],[-.38,.13]],.32)],...[[-.44,.13],[-.44,-.13],[.44,.13],[.44,-.13]].map(([x,y])=>[bone,ring(.19,10,...turn([[x,y]],.32)[0])])],
    // up on a rock with a tire hanging
    three:[...disc(orange),[earth,[[-.80,-.38],[-.10,-.38],[.12,-.16],[.42,-.12],[.62,-.38],[.80,-.38],[.52,-.71],[0,-.88],[-.52,-.71]]],...tire(-.46,-.16),...tire(.36,.10),[coal,turn([[-.62,-.08],[.66,-.08],[.66,.14],[.24,.17],[.12,.44],[-.46,.44],[-.62,.16]],.28,-.02,.20)],[aqua,turn([[-.40,.17],[-.18,.17],[-.18,.36],[-.37,.36]],.28,-.02,.20)],[aqua,turn([[-.11,.17],[.13,.17],[.05,.36],[-.11,.36]],.28,-.02,.20)]],
    // the warning light, with a piece of tape over it
    fine:[...shape([[0,1],[.98,-.72],[.86,-.90],[-.86,-.90],[-.98,-.72]].map(([x,y])=>[x,y]),amber,.88),[coal,[[-.12,.42],[.12,.42],[.07,-.22],[-.07,-.22]]],[coal,ring(.12,10,0,-.46)],[bone,turn([[-.50,-.13],[-.44,-.06],[-.50,.01],[-.44,.08],[-.50,.13],[.50,.13],[.44,.06],[.50,-.01],[.44,-.08],[.50,-.13]],.36,0,.0)]],
    match:[...disc(navy),[sand,turn(box(-.055,-.74,.055,.16),-.42,-.04,-.06)],[orange,[[.02,.02],[-.20,.24],[-.16,.48],[.06,.80],[.12,.56],[.24,.64],[.38,.32],[.26,.08]]],[amber,[[.08,.08],[-.05,.26],[.06,.52],[.14,.36],[.24,.30],[.18,.12]]],[red,ring(.085,8,.05,.10)]],
    wood:[[bone,ring(1,14)],[earth,ring(.90,14)],[khaki,ring(.74,14)],[earth,ring(.52,14)],[khaki,ring(.46,14)],[earth,ring(.25,10)],[khaki,ring(.19,10)],[coal,[[-.05,.02],[.05,.02],[.12,.92],[-.12,.92]]]],
    slept:[...disc(navy),[bone,ring(.20,12,.42,.42)],[navy,ring(.17,12,.33,.48)],[pine,[[-.82,-.34],[.82,-.34],[.55,-.70],[0,-.88],[-.55,-.70]]],[orange,[[-.62,-.38],[-.06,.36],[.50,-.38]]],[amber,[[-.24,-.38],[-.06,.10],[.12,-.38]]],[bone,ring(.035,5,-.45,.42)],[bone,ring(.03,5,.02,.66)]],
    beer:[...disc(red),[bone,turn(box(.24,-.34,.66,.24),-.2)],[red,turn(box(.30,-.21,.50,.11),-.2)],[bone,turn(box(-.48,-.60,.34,.34),-.2)],[amber,turn(box(-.40,-.52,.26,.18),-.2)],...[[-.36,.38,.17],[-.10,.46,.21],[.20,.40,.18],[.46,.60,.07],[.60,.44,.045]].map(([x,y,r])=>[bone,ring(r,10,...turn([[x,y]],-.2)[0])])]
  }})();

const Feats={STICKERS:true,air:0,far:0,over:null,due:[],up:0,
  all(){const v=Store.local('feats');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}},
  // the first job counts even if you did it before there was anything to win. That's looked up and not written down: just opening the game shouldn't change your save
  has(id){return!!this.all()[id]||id==='hired'&&(S=>!!S&&!S.dev&&Object.keys(S.done||{}).length>0)(Career.on?Career.S:Career.saved())},
  mine(){return FEATS.filter(f=>this.has(f.id))},
  // from a backup, or from the same account's save on another device. It only adds
  add(v){if(!v||typeof v!=='object'||Array.isArray(v))return;const l=this.all();let n=0;for(const f of FEATS)if(Number.isFinite(v[f.id])&&!(l[f.id]<=v[f.id])){l[f.id]=v[f.id];n++}if(n)Store.local('feats',l)},
  // nothing counts on a test drive, while a job's being played back, or with the Dev screen helping
  counts(){return!App.re&&!App.job?.re&&!Career.ghost&&!Career.trying&&!Lab.tough&&!Lab.ghost},
  win(id){if(!this.counts()||this.all()[id])return;const old=this.has(id),l=this.all();l[id]=Date.now();Store.local('feats',l);if(!old){this.due.push(id);this.show()}},

  /* ---------- out driving. dt: seconds, down: how many tires are on the ground, up: 1 is level and -1 is on its roof ---------- */
  tick(dt,down,up){const S=App.sim,n=S.all.wheels.length,v=Math.hypot(S.ch.v[0],S.ch.v[2]);
    // one tire well clear, and still going
    if(n===4&&down===3&&up>.5&&v>.25&&S.wheels.some(w=>w.air>.12)){if((this.air+=dt)>3){this.air=-1e9;this.win('three')}}else if(this.air>0)this.air=0;
    // limping
    if(this.hurt(S)){if((this.far+=v*dt)>804.67){this.far=-1e9;this.win('fine')}}else this.far=0;
    // over, and back up, without anybody's help
    const o=this.over;if(up<-.35){if(!o)this.over={t:0,n:App.run.rescue,own:!S.winch.on,ok:0};else if(S.winch.on)o.own=false}
    if(this.over){const q=this.over;q.t+=dt;if(q.t>12||App.run.rescue!==q.n)this.over=up<0?q:null;else if(up>.8&&down>=n-1){if((q.ok+=dt)>.8){this.over=null;if(q.own)this.win('beer')}}else q.ok=0}},
  hurt(S){for(const w of S.all.wheels)if(w.broke||w.flat||w.bent)return true;for(const a of S.all.axles)if(a.strip||a.cut||a.sag)return true;for(const u of S.units)if(u.bent||u.lost||u.blown>.5)return true;return S.bow>.12},
  fresh(){this.air=this.far=0;this.over=null},
  // at the top. Paint, stickers and a name don't count as changing it
  top(){if(!App.run.rescue&&this.plain(Shop.o))this.win('stock')},
  plain(o){const f=b=>{const q=normalize(b);for(const k of['name','story'])delete q[k];for(const k of['color','trim','accent','stripe','stripes','finish','patina','inside','door','banner','badge','decals'])delete q.body[k];return q},me=f(o);return[...PLATFORMS.map(buildOf),...TRUCKS.map(t=>t.build)].some(b=>b.body.style===o.body.style&&Store.same(f(b),me))},

  /* ---------- telling you ---------- */
  busy(){return['donebox','bill','talk','loading','film'].some(k=>{const e=$(k);return e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'})},
  show(){if(this.wait||!this.due.length)return;this.wait=setTimeout(()=>{this.wait=0;if(!this.due.length)return;if(this.up||this.busy())return this.show();const id=this.due.shift(),f=FEATS.find(f=>f.id===id);this.up=1;Sound.bell('flag');
    const b=el('div',{id:'feat',role:'status'},this.art(f.id),el('div',{},el('b',{textContent:f.name}),el('span',{textContent:f.got}),this.STICKERS&&el('small',{textContent:'There’s a sticker for that. It’s under Paint and body.'})));document.body.append(b);setTimeout(()=>{b.remove();this.up=0;this.show()},7000)},700)},
  art(id,dull){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','-1.04 -1.04 2.08 2.08');s.setAttribute('aria-hidden','true');s.setAttribute('class','stk'+(dull?' dull':''));s.innerHTML=(dull==='secret'?[Vinyl[id][0]]:Vinyl[id]).map(([c,l])=>`<path fill="${c}" d="M${l.map(([x,y])=>x.toFixed(3)+' '+(-y).toFixed(3)).join('L')}Z"/>`).join('');return s},

  /* ---------- the page ---------- */
  door(){const n=this.mine().length;return el('div',{class:'ln'},el('span',{textContent:'Achievements'}),el('button',{type:'button',id:'featsgo',textContent:`${n} of ${FEATS.length}`,on:{click:()=>this.page(true)}}))},
  page(on){$('feats')?.remove();if(!on){$('featsgo')?.focus({preventScroll:true});return}const T_=this.all(),n=this.mine().length,when=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}),back=Lay.bk('Back',()=>this.page(false));
    document.body.append(el('div',{id:'feats',class:'veil topped',style:'z-index:9'},el('header',{class:'vbar'},back,el('div',{class:'ttl'},el('h2',{id:'featsh',textContent:'Achievements'})),el('b',{class:'num',textContent:`${n} of ${FEATS.length}`})),el('section',{class:'panel',role:'dialog','aria-labelledby':'featsh'},
      this.STICKERS&&el('p',{class:'say',textContent:'Each one’s a sticker too. Put them on any truck, under Paint and body.'}),el('ul',{},FEATS.map(f=>{const h=this.has(f.id);return el('li',{class:h?'got':''},this.art(f.id,!h&&(f.secret?'secret':'dull')),el('div',{},el('b',{textContent:h||!f.secret?f.name:'A secret'}),el('span',{textContent:h?f.got:f.how}),h&&T_[f.id]&&el('small',{class:'num',textContent:when(T_[f.id])})))})))));back.focus({preventScroll:true})},

  /* ---------- the bench ---------- */
  // the ones you've earned, and any that are on this truck already. A sand rail's all pipe, so there's nowhere to put one
  group(o){if(!this.STICKERS||o.body.style==='buggy'||o.body.style==='bare')return[];const on=o.body.decals||[],l=FEATS.filter(f=>on.includes(f.id)||this.has(f.id));return l.length?[{name:'Stickers',many:1,small:1,now:on,of:l.map(f=>({id:f.id,name:f.name,art:()=>this.art(f.id),set:d=>{const a=d.body.decals||[],b=a.includes(f.id)?a.filter(k=>k!==f.id):[...a,f.id];if(b.length)d.body.decals=b;else delete d.body.decals}}))}]:[]}
};

/* ---------- on a truck ----------
   No two bodies have the same back end, so nobody says where these go. It looks at the finished body from behind, the way you do while you're driving, and finds paint that's flat, big enough, and has nothing
   in front of it. They bunch up from the left. When the back's full or there isn't one, they go on the driver's side behind the back tire. They're cut into the body like everything else, so they get muddy, dent with it, and cost no draws */
RigView.prototype.stickers=function(){const l=(this.o.body.decals||[]).filter(k=>Vinyl[k]);if(!Feats.STICKERS||!l.length||this.o.rear/* they go on its back half, which is a truck of its own */||this.no.has('body'))return;
  const {P,K,m}=this,C=.022,mats=new Map(),host=new Set([m.paint,m.dark]);let left=l;
  for(const back of[true,false]){if(!left.length)break;
    // the picture: how far away the first thing is at every spot, and whether it's paint. u runs across, y up, and t gets bigger going away from you
    const y0=P.belly-.1,y1=P.roof+.1,u0=back?-P.half-.05:-P.tail-.1,u1=back?P.half+.05:this.o.body.door?P.axles.at(-1).z+.4:P.nose,nu=Math.ceil((u1-u0)/C),ny=Math.ceil((y1-y0)/C),D=new Float32Array(nu*ny).fill(1e3),H=new Uint8Array(nu*ny),near=back?1e9:-P.half*.4;
    for(const[q,gs]of K.b){const h=host.has(q)?1:0;for(const g of gs){const p=g.attributes.position.array,x=g.index?.array,n=x?x.length:p.length/3;
      for(let i=0;i<n;i+=3){const a=(x?x[i]:i)*3,b=(x?x[i+1]:i+1)*3,c=(x?x[i+2]:i+2)*3,U=k=>back?p[k]:p[k+2],Z=k=>back?p[k+2]:-p[k],au=(U(a)-u0)/C,av=(p[a+1]-y0)/C,at=Z(a),bu=(U(b)-u0)/C,bv=(p[b+1]-y0)/C,bt=Z(b),cu=(U(c)-u0)/C,cv=(p[c+1]-y0)/C,ct=Z(c);if(Math.min(at,bt,ct)>near)continue;const w=(bu-au)*(cv-av)-(cu-au)*(bv-av);if(Math.abs(w)<1e-6)continue;
        const i0=Math.max(0,Math.ceil(Math.min(au,bu,cu))),i1=Math.min(nu-1,Math.floor(Math.max(au,bu,cu))),j0=Math.max(0,Math.ceil(Math.min(av,bv,cv))),j1=Math.min(ny-1,Math.floor(Math.max(av,bv,cv)));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const s=((i-au)*(cv-av)-(cu-au)*(j-av))/w,r=((bu-au)*(j-av)-(i-au)*(bv-av))/w;if(s<-1e-4||r<-1e-4||s+r>1.0001)continue;const t=at+s*(bt-at)+r*(ct-at),k=j*nu+i;if(t<D[k]-1e-4||t<D[k]+1e-4&&h){D[k]=t;H[k]=h}}}}}
    // somewhere for each one. r: how many squares out from the middle it reaches
    const at=[],want=back?[-u0/C+P.half*.62/C,(lerp(P.rock,P.roof,.42)-y0)/C]:[(-P.tail+.32-u0)/C,(lerp(P.rock,P.roof,.36)-y0)/C];
    for(const size of[.074,.055]){const r=Math.ceil(size/C),rest=[];
      for(const id of left){let best=1e9,B=null;const mid=at.length?[at.reduce((s,q)=>s+q.i,0)/at.length,at.reduce((s,q)=>s+q.j,0)/at.length]:want;
        for(let j=r;j<ny-r;j++)for(let i=r;i<nu-r;i++){const k=j*nu+i;if(!H[k])continue;const c=Math.hypot(i-mid[0],(j-mid[1])*1.25)+.25*Math.hypot(i-want[0],j-want[1])+(back?Math.max(0,D[k]+P.tail-.3)*30:0);if(c>=best||at.some(q=>Math.hypot(q.i-i,q.j-j)*C<q.s+size+.012))continue;
          const a=(D[k+r]-D[k-r])/(2*r),b=(D[k+r*nu]-D[k-r*nu])/(2*r);if(Math.abs(a)>C||Math.abs(b)>C)continue;let ok=true;for(let y=-r;y<=r&&ok;y++)for(let x=-r;x<=r;x++){if(x*x+y*y>r*r+1)continue;const q=k+y*nu+x;if(!H[q]||Math.abs(D[q]-D[k]-a*x-b*y)>.0045){ok=false;break}}if(ok){best=c;B={id,i,j,a:a/C,b:b/C,t:D[k],s:size}}}
        if(B)at.push(B);else rest.push(id)}left=rest;if(!left.length)break}
    for(const q of at){const w=(h2(q.i,q.j,5)-.5)*.34,c=Math.cos(w),s=Math.sin(w);Vinyl[q.id].forEach(([color,L],n)=>{const o=[],e=L.map(([x,y])=>{const X=-(x*c-y*s)*q.s,Y=(x*s+y*c)*q.s,t=q.t+q.a*X+q.b*Y-.0055-n*.0009,u=u0+q.i*C+X,y_=y0+q.j*C+Y;return back?[u,y_,t]:[-t,y_,u]});
      for(const f of T.ShapeUtils.triangulateShape(L.map(([x,y])=>new T.Vector2(x,y)),[]))for(const i of f)o.push(...e[i]);let M=mats.get(color);if(!M)mats.set(color,M=weather(std(color,.6),{hold:.55,fade:.1}));K.add(M,tri3(o))})}
    this.stuck=[...this.stuck||[],...at.map(q=>[q.id,back?'back':'side',q.s])]}};
