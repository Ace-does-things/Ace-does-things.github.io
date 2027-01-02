/* What keeps the motor from cooking itself, picked a piece at a time: how big the radiator is, how many rows of tubes, what it's made of, what pulls air through it, and what's in it. It works out how hot the motor runs
   crawling, on the highway, up a pass with a trailer, and stuck with your foot in it. Inches, pounds, psi and fahrenheit in the file. Metres and celsius going out.
   There are only two things that matter. How much air goes through it, and how much of the heat the air takes with it on the way. */
"use strict";

/* nt: how much a row passes along. deep: inches front to back for each row. lb: pounds a square inch, each row. psi: the most the tanks'll take */
const CORES={copper:{name:'Copper and brass',nt:.55,deep:.625,lb:.018,tanks:9,psi:17,cost:.10,say:'Heavy, and it only holds so much pressure. Anybody with a torch can fix one on the trail.'},
  alum:{name:'Aluminum',nt:.86,deep:1.05,lb:.0085,tanks:5,psi:30,cost:.24,tier:0,say:'Wider tubes, so each row gets rid of more. Half the weight, and it holds more pressure.'}};
/* what pulls the air. A belt turns the first two. go: cubic metres a second through the core at 18 inches, or 16 for an electric one */
const FANS={fixed:{name:'Bolted on',belt:1,go:1.02,lb:7,cost:20,say:'Always turning as fast as the pump is. It moves the most air, it takes power to do it, and in deep water it’ll grab hold and bend into the radiator.'},clutch:{name:'Clutch fan',belt:1,go:.62,lb:11,cost:70,say:'It grabs when it’s hot and slips when it isn’t. What most trucks came with.'},
  one:{name:'One electric',n:1,go:.52,lb:10,cost:140,say:'Pulls just as hard sitting still as it does wound out. It shuts off when you don’t need it.'},two:{name:'Two electrics',n:2,go:.52,lb:18,cost:230,say:'Two small ones cover a wide radiator better than one big one can.'},none:{name:'No fan',go:0,lb:0,cost:0,say:'Only what blows through it. Fine as long as you never slow down.'}};
/* the water. low, high: how much better it does at an idle and wound out */
const PUMPS={stock:{name:'Stock pump',low:0,high:0,cost:0,say:'It turns with the motor, so at an idle it’s barely moving any.'},high:{name:'High flow pump',low:.13,high:.06,lb:2,cost:90,say:'Better vanes and more of them. Helps most down low.'},electric:{name:'Electric pump',low:.24,high:.08,lb:4,cost:320,tier:1,say:'Runs flat out no matter what the motor’s doing, and it keeps going after you shut it off. There’s no pulley on it, so the fan has to be electric too.'}};
const SPOTS_={front:{name:'Up front',say:'Right behind the grille, where the air is. So are the rocks and the sticks.'},back:{name:'In the back',cost:260,lb:26,tier:1,say:'Nothing can poke it, and there’s room for a big one. It hardly gets any wind back there, so it lives on its fans.'}};
// how big an opening each body's got up front: part of how wide it is, and inches tall
const GRILLES={pickup:[.47,18],wagon:[.45,15],flatfender:[.34,20],kei:[.42,15],suv:[.43,20],runner:[.44,17],van:[.42,14],cabover:[.46,28],buggy:[.42,18],cat:[.46,28],tub:[.42,18],bare:[.42,19],deckcat:[.40,17],jointed:[.275,18]};
const C_=f=>(f-32)/1.8,F_=c=>c*1.8+32;

/* how fast the air's going through it, in metres a second. r: from Cool.phys. t: how hot the water is. on: whether the electric ones are running */
const airThrough=(r,rev,v,t,on,dead)=>{const ram=7*(1-Math.exp(-v/11))*r.ram,q=r.belt?dead?0:r.belt==='fixed'?r.fan*Math.pow(rev,.8):r.fan*(1-Math.exp(-rev/.32))*clamp((t-86)/7,.3,1):on?r.fan:0;return r.calm+Math.sqrt(ram*ram+q*q)};
// and what that's worth, next to a stock one going down the road
const shedding=(r,V,rev)=>r.k*(1+lerp(r.low,r.high,clamp(rev,0,1)))*V*(1-Math.exp(-r.nt*Math.pow(V/5.5,-.6)));

const Cool={
  open:o=>o.engine.kind==='gas'||o.engine.kind==='diesel',made:o=>!!o.rad,
  // where it can go. On a rig that bends, the back half's too far for a hose
  spots:o=>Object.keys(SPOTS_).filter(k=>k!=='back'||o.body.style!=='jointed'),
  // how big a one there's room for: [across, tall]
  room(o,where='front'){const st=o.body.style,g=GRILLES[st]||GRILLES.pickup;return where==='back'?[Math.min(36,Math.floor(o.body.width*.52)),st==='kei'||st==='flatfender'?20:24]:[Math.floor(o.body.width*g[0]),g[1]]},
  // heat going into the water at full tilt, in watts. A diesel wastes less
  heat(o){const E=built(o.engine),k=fuelKind(E);return E.hp*HP/FUEL[k].work*(E.kind==='diesel'?.24:.30)},
  // what it takes to keep up with that. A big motor hardly ever gets to use all of it for long
  need(o){return 1543*Math.pow(this.heat(o)/127000,.62)},
  /* ---------- how much a radiator can do ---------- */
  thick:d=>d.rows*CORES[d.metal].deep,
  // the biggest fan that'll go on it
  fits(d){return d.fan==='two'?Math.min(16,Math.floor(Math.min(d.w/2,d.h+1))):Math.min(d.fan==='one'?20:22,Math.floor(Math.min(d.w,d.h+(FANS[d.fan].belt?4:2))))},
  /* the parts of it that don't change while you're driving. A thick one's harder to pull air through. Without a shroud a fan only pulls through what's right in front of it, and with one there's a wall in the wind */
  shape(d){const A=d.w*d.h*6.4516e-4,Q=FANS[d.fan],n=Q.n||1,back=d.where==='back',res=1/(1+.11*(this.thick(d)-1.25)),disc=n*Math.PI/4*d.size*d.size*.92/(d.w*d.h),cover=d.shroud?1:.32+.55*Math.min(1,disc),vent=d.vents&&!back?1:0;
    return{A,nt:CORES[d.metal].nt*d.rows*(1+.16*(.5-d.mix/100)),low:PUMPS[d.pump].low,high:PUMPS[d.pump].high,ram:res*(back?.30:1)*(d.shroud&&Q.n?.95:1)*(vent?1.08:1),calm:back?.25:.35,belt:Q.belt?d.fan:'',fan:n*Q.go*Math.pow(d.size/(Q.n?16:18),Q.n?2.3:2.6)/A*res*res*cover*(vent?1.12:1)}},
  // watts for every degree, going down the road
  can(d){const s=this.shape(d);return 1.35*1157*s.A*shedding({...s,k:1},airThrough(s,.6,15,99,1),.6)},

  /* ---------- what's in it now ---------- */
  /* what a truck like this would've come with. of: which of the three on the motor's own page it is */
  from(o){const of=o.cooling|0,back=of===2,want=COOLING[of].k*this.need(o),[W,H]=this.room(o,back?'back':'front'),make=(metal,rows,w,h)=>{const d={of,where:back?'back':'front',metal,w,h,rows,fan:of?w>=h*1.45?'two':'one':'clutch',size:0,shroud:true,on:200,pump:'stock',stat:180,psi:10,mix:50};d.size=Math.min(d.fan==='clutch'?18:16,this.fits(d));return d};let best=null,b=0;
    for(const[m,n]of of?[['alum',2],['alum',3]]:[['copper',2],['copper',3],['copper',4]]){let d=make(m,n,W,H);const c=this.can(d);if(c>b){b=c;best=d}if(c<want*.99)continue;/* no bigger than it has to be */for(let w=W,h=H;w>10&&h>8;){const q=w/W>h/H||h<=10&&w>12?make(m,n,--w,h):make(m,n,w,--h);if(this.can(q)<want)break;d=q}return d}return best},
  tidy(q,o){const S=this.from(o),d=q&&typeof q==='object'&&(q.of==null||q.of===S.of)?q:{},num=(v,a,b,c,st)=>Number.isFinite(v)?+(Math.round(clamp(v,b,c)/st)*st).toFixed(2):a,pick=(T,k)=>d[k]in T?d[k]:S[k],where=o.body.style==='jointed'?'front':pick(SPOTS_,'where'),[W,H]=this.room(o,where),metal=pick(CORES,'metal'),r={of:S.of,where,metal,w:num(d.w,Math.min(W,S.w),10,W,1),h:num(d.h,Math.min(H,S.h),8,H,1),rows:num(d.rows,S.rows,1,4,1),fan:pick(FANS,'fan')};
    // a belt can't reach the back
    if(where==='back'&&FANS[r.fan].belt)r.fan='two';const top=this.fits(r);r.size=r.fan==='none'?0:num(d.size,Math.min(top,r.fan===S.fan&&S.size?S.size:FANS[r.fan].n?16:18),Math.min(8,top),top,1);r.shroud=d.shroud==null?S.shroud:!!d.shroud;r.on=num(d.on,S.on,170,225,5);r.pump=pick(PUMPS,'pump');/* a fan on a belt bolts to the pump's pulley, and an electric one hasn't got a pulley */if(r.pump==='electric'&&FANS[r.fan].belt)r.pump='high';r.stat=num(d.stat,S.stat,160,205,5);r.psi=num(d.psi,Math.min(S.psi,CORES[metal].psi),0,CORES[metal].psi,1);r.mix=num(d.mix,S.mix,0,70,5);if(d.vents&&where==='front')r.vents=true;return r},
  plain(o){return JSON.stringify(this.tidy(o.rad,o))===JSON.stringify(this.tidy({},o))},
  // normalize calls this. One that's how it came doesn't need writing down
  rig(o){if(!o.rad)return;if(!this.open(o)){delete o.rad;return}o.rad=this.tidy(o.rad,o);if(this.plain(o))delete o.rad},

  /* ---------- what it weighs, and what's in it ---------- */
  gallons:d=>d.w*d.h*Cool.thick(d)*.0022+(d.where==='back'?1.6:0)+.5,
  // up front, and in the back
  parts(o,d=this.tidy(o.rad,o)){const M=CORES[d.metal],Q=FANS[d.fan],lb=M.tanks*Math.sqrt(d.w*d.h/420)+M.lb*d.w*d.h*d.rows+this.gallons(d)*8.6+(Q.lb||0)*(Q.lb?Math.pow(d.size/(d.fan==='two'?13:17),1.5):0)+(d.shroud&&Q.lb?d.w*d.h*.009:0)+(PUMPS[d.pump].lb||0)+(d.where==='back'?SPOTS_.back.lb:0);return d.where==='back'?[0,lb]:[lb,0]},lb(o,d){return this.parts(o,d).reduce((s,v)=>s+v,0)},

  /* ---------- what it can take ---------- */
  // where it boils, in celsius. Pressure holds it down, and so does what's mixed in
  boils:d=>1/(1/373.15-Math.log((d.psi+14.7)/14.7)*8.314/40660)-273.15+6.1*Math.pow(d.mix/50,1.9),
  // and where it freezes
  freezes:d=>-37*Math.pow(d.mix/50,1.55),
  // a bolted on fan never stops asking. What it costs at the top, in horsepower
  takes:d=>FANS[d.fan].belt?(d.fan==='fixed'?11:3)*Math.pow(d.size/18,4):0,

  /* ---------- for the physics ----------
     k is how much it can do next to what the truck came with, so a truck nobody's touched and one somebody's just opened up run the same */
  phys(o,d=o.rad&&this.open(o)?this.tidy(o.rad,o):null){if(!d)return null;const S=this.from(o),s=this.shape(d),N=this.need(o),fair=clamp(COOLING[S.of].k*N/this.can(S),.9,1.3),C=this.heat(o)/1.12;return{...s,k:1.35*1157*s.A/N*fair,where:d.where,stat:C_(d.stat),on:C_(d.on),boil:this.boils(d),ice:this.freezes(d),slow:1/clamp(1+(this.gallons(d)-this.gallons(S))*14000/C,.6,2),drag:this.takes(d)*HP,keep:d.pump==='electric'}},
  /* one step of getting hotter or cooler, the same one the game uses. q: {x: how hard it's working, rev, v}. st: {t, on} */
  step(r,q,st,amb,dt,heat=1){if(r.belt===''&&r.fan)st.on=st.t>r.on||st.on&&st.t>r.on-5.5;const V=airThrough(r,q.rev,q.v,st.t,st.on),open=clamp((st.t-r.stat+2.2)/11,.06,1);st.open=open;st.V=V;st.t+=(1.12*heat*q.x-.0136*shedding(r,V,q.rev)*open*(st.t-amb))*r.slow*dt;if(st.t<amb)st.t=amb;return st},

  /* ---------- what you'd ask of it ----------
     x: how much of all the fuel it could burn, it's burning. rev: how wound out it is. v: how fast it's going. All of it comes from this truck: what it weighs, what it's geared like and what the motor's got */
  work(o,P=toPhysics(o)){const U=P.units[0],Pm=P.units.reduce((s,u)=>s+u.Pmax,0),M=P.total,g=9.81,R=P.roll||P.R,ax=P.axles.find(a=>a.driven)?.gear||4,top=U.gears.at(-1),low=U.gears[0]*(U.cases.at(-1)||1),spin=(v,n)=>v/R*ax*n/U.wR,idle=U.idle/U.wR,rub=(r,th)=>P.units.reduce((s,u)=>s+u.drag*(.45+.75*r)*r*u.wR,0)*(1+.6*th),
      // as fast as it'll go, up to what you wanted
      go=(id,name,say,v,F,eff,rev)=>{let a=0,b=v;const p=v=>F(v)*v/eff,most=Pm*(id==='road'?.72:.93);if(p(b)>most)for(let i=0;i<30;i++){const c=(a+b)/2;p(c)>most?b=c:a=c}const r=clamp(typeof rev==='function'?rev(b):rev,idle,.98),w=p(b);return{id,name,say,v:b,rev:r,x:(w+rub(r,w/Pm))/Pm}},T=Math.min(5000*LB,M*.85),air=P.air;
    return[{id:'idle',name:'Idling',say:'sitting at an idle',v:0,rev:idle,x:rub(idle,0)/Pm},go('crawl','Crawling',"crawling rocks",.9,()=>.32*M*g,.7,v=>Math.max(idle*1.2,spin(v,low))),go('road','Highway','at 65 on the highway',29,v=>.016*M*g+air*v*v,.85,v=>Math.max(.32,spin(v,top))),go('sand','Deep sand','in deep sand',7,()=>.32*M*g,.75,.72),go('pass','Up a pass','up a pass with a trailer',20,v=>(M+T)*g*.088+air*v*v*1.15,.85,.74),{id:'stuck',name:'Stuck',say:'stuck with your foot in it',v:.7,rev:.85,x:.92+rub(.85,1)/Pm}]},
  // where it settles, if it stays at it. on: it's shutting the fans off and on to stay there
  settle(r,q,amb,heat=1){const f=(t,on)=>{const s={t,on};const V=airThrough(r,q.rev,q.v,t,on),open=clamp((t-r.stat+2.2)/11,.06,1);return 1.12*heat*q.x-.0136*shedding(r,V,q.rev)*open*(t-amb)},find=on=>{let a=amb,b=420;for(let i=0;i<34;i++){const c=(a+b)/2;f(c,on)>0?a=c:b=c}return(a+b)/2};if(r.belt||!r.fan)return{t:find(true),on:true};const off=find(false);if(off<=r.on)return{t:off,on:false};const on=find(true);return on>=r.on-5.5?{t:on,on:true}:{t:r.on-2,on:true,cycles:true}},
  /* ten minutes of it, starting warmed up. Comes back with [minutes, celsius, fans, how far the thermostat's open], and when it boiled over, if it did */
  run(r,q,amb,{minutes=10,heat=1}={}){const st={t:88,on:false},l=[],dt=.25;let boil=0;for(let t=0;t<=minutes*60;t+=dt){if(Math.round(t/dt)%8===0)l.push([t/60,st.t,st.on?1:0,st.open||.3]);this.step(r,q,st,amb,dt,heat);if(!boil&&st.t>r.boil)boil=t/60}return{l,boil,t:st.t,hot:Math.max(...l.map(p=>p[1]))}},
  // how much heat it gets rid of on a trail, next to how much there is. Only good for holding two of them up to each other
  worth(o){const r=this.phys(o,this.tidy(o.rad,o));return shedding(r,airThrough(r,.7,8,99,true),.7)/(built(o.engine).heat||1)},

  /* ---------- what it's called, what it costs ---------- */
  F:c=>Math.round(F_(c)),
  line:d=>`${d.w} by ${d.h} ${d.metal==='alum'?'aluminum':'copper'} radiator`,
  told(a,b){const l=[],A=this.tidy(a.rad,a),B=this.tidy(b.rad,b);if(A.where!==B.where)l.push(`${this.line(B)} ${B.where==='back'?'in the back':'up front'}`);else if(A.w!==B.w||A.h!==B.h||A.metal!==B.metal)l.push(this.line(B));if(A.rows!==B.rows)l.push(B.rows===1?'one row radiator':`${['','','two','three','four'][B.rows]} rows of tubes`);
    if(A.fan!==B.fan)l.push({fixed:'bolted on fan',clutch:'clutch fan',one:'electric fan',two:'two electric fans',none:'no fan'}[B.fan]);else if(A.size!==B.size)l.push(`${B.size} inch fan${B.fan==='two'?'s':''}`);if(A.shroud!==B.shroud&&B.fan!=='none')l.push(B.shroud?'fan shroud':'no fan shroud');if(!!A.vents!==!!B.vents)l.push(B.vents?'hood louvers':'no hood louvers');if(A.pump!==B.pump)l.push(PUMPS[B.pump].name.toLowerCase());if(A.psi!==B.psi)l.push(`${B.psi} pound cap`);if(A.stat!==B.stat)l.push(`${B.stat}° thermostat`);if(A.mix!==B.mix)l.push(B.mix?`${B.mix}% antifreeze`:'straight water');if(A.on!==B.on&&FANS[B.fan].n)l.push(`fans on at ${B.on}°`);return l},
  // the radiator by itself, and whatever turns next to it
  core$:d=>60+d.w*d.h*d.rows*CORES[d.metal].cost+(d.where==='back'?SPOTS_.back.cost:0),fan$:d=>FANS[d.fan].cost+(d.shroud&&d.fan!=='none'?35:0),
  /* a to b, a line for each thing. Trade in what comes off, like everything else at the shop */
  bill(a,b){const A=this.tidy(a.rad,a),B=this.tidy(b.rad,b),L=[],add=(t,v)=>{v=Math.round(v/5)*5;if(v)L.push([t,v])},up=s=>s[0].toUpperCase()+s.slice(1);if(['w','h','rows','metal','where'].some(k=>A[k]!==B[k]))add(up(this.line(B))+(B.where==='back'&&A.where!=='back'?', in the back':''),this.core$(B)-this.core$(A)*.35);if(A.fan!==B.fan||A.size!==B.size)add(B.fan==='none'?'Took off the fan':{fixed:'Bolted on fan',clutch:'Clutch fan',one:'Electric fan',two:'Two electric fans'}[B.fan],this.fan$(B)-this.fan$(A)*.35);else if(A.shroud!==B.shroud)add(B.shroud?'Fan shroud':'Took off the shroud',B.shroud?35:-10);
    if(!!A.vents!==!!B.vents)add(B.vents?'Hood louvers':'Welded the hood shut',B.vents?120:60);if(A.pump!==B.pump)add(PUMPS[B.pump].name,PUMPS[B.pump].cost+30-PUMPS[A.pump].cost*.35);if(A.psi!==B.psi)add(`${B.psi} pound cap`,12);if(A.stat!==B.stat)add('Thermostat',10);if(A.mix!==B.mix)add('Coolant',20);return L},
  needs(o){const l=[];if(!o.rad)return l;const d=this.tidy(o.rad,o),S=this.from(o),add=(k,t,n)=>l.push({k:'rad:'+k,tier:t,name:n});if(d.metal==='alum'&&S.metal!=='alum')add('alum',1,'Aluminum radiators');if(d.fan==='two'&&S.fan!=='two')add('two',1,'Two electric fans');if(d.pump==='electric')add('electric',1,'Electric water pumps');if(d.where==='back'&&S.where!=='back')add('back',1,'A radiator in the back');return l}
};
if(typeof module!=='undefined')module.exports={Cool,CORES,FANS,PUMPS};
