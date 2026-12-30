/* How a campfire burns. No drawing and no browser in here: dev/camp.mjs runs it on paper.
   Three things decide all of it. Heat: a surface has to be cooked until it gives off gas, and the flame has to hand back more than the wood loses, or it quits.
   Air: a pile you can't see through doesn't get any. Water: every bit of it gets boiled off first, out of that same heat.
   Metres, kilograms, seconds, joules, watts a square metre, degrees C. */
"use strict";
const Ember={
  HV:14e6,   // what the gas off a kilogram of wood gives up as flame
  HC:30e6,   // and the charcoal it leaves behind
  LG:1.8e6,  // what it costs to cook that gas out of dry wood
  LW:2.6e6,  // and to boil a kilogram of water away first, from cold
  QFL:15e3,  // what a flame hands back to the thing it's sitting on
  JCR:2.1e-3,// less gas than this off a square metre a second and there's no flame, only smoke
  /* What there is to burn. tier: 0 catches from a match, 1 catches from that, 2 is wood. d, L: how thick and how long. kg: dry weight of one, for things that aren't a stick.
     sv: square metres of surface in a kilogram, for anything fine. oil: pitch or bark oil, which sheds water and catches low. punk: it'll sit and glow. */
  K:{grass:{name:'dry grass',tier:0,kg:.022,sv:6.2,vol:.84},
    needles:{name:'needles',tier:0,kg:.03,sv:4.6,vol:.8,oil:.15,punk:1},
    bark:{name:'birch bark',tier:0,kg:.016,sv:4.4,vol:.86,oil:.75,hv:1.25},
    shave:{name:'shavings',tier:0,kg:.012,sv:7,vol:.83},
    pitch:{name:'pitch wood',tier:0,d:.006,L:.17,dens:880,vol:.86,oil:1,hv:1.45,soot:1},
    cone:{name:'cones',tier:0,kg:.028,sv:1.9,vol:.8,oil:.3,punk:1},
    twig:{name:'twigs',tier:1,kg:.04,sv:2.2,d:.004},
    stick:{name:'sticks',tier:1,d:.013,L:.45,dens:450},
    slash:{name:'slash',tier:1,kg:.3,sv:1.5,vol:.8,oil:.15},
    brush:{name:'green brush',tier:1,kg:.5,sv:2.3,vol:.8,oil:.1},
    limb:{name:'limb',tier:2,d:.05,L:.7,dens:420},
    split:{name:'split wood',tier:2,d:.085,L:.4,dens:430,face:1.18},
    round:{name:'round',tier:2,d:.22,L:.4,dens:430}},
  // one piece. mc: water as a share of its dry weight. wet: rain, dew or creek on the outside of it, 0 to 1. s: which one it is, for whoever draws it
  piece(k,o={}){const K=this.K[k],d=K.sv?0:o.d??K.d??0,L=o.L??K.L??0,m=o.m??K.kg??Math.PI/4*d*d*L*K.dens;return{k,d,L,m,m0:m,w:m*(o.mc??.14),wet:o.wet||0,a:0,e:0,q:0,j:0,s:o.s??0,...(o.look?{look:o.look}:{})}},
  // how thick it is right now, and how much outside it has
  thick(p){const K=this.K[p.k];return K.sv?K.d||.001:Math.max(.0015,p.d*Math.sqrt(p.m/p.m0))},
  // fine stuff keeps all its outside until it's nearly gone: the blades get thinner, there aren't fewer of them
  area(p){const K=this.K[p.k];return K.sv?K.sv*p.m0*Math.sqrt(Math.min(1,p.m/p.m0*4)):Math.PI*this.thick(p)*p.L*(K.face||1)},
  // kilograms of it in the outside square metre that has to get hot before anything happens
  skin(p){const K=this.K[p.k],d=this.thick(p);return K.sv?1/K.sv:K.dens*Math.min(d/4,.0032+.04*d)},
  // joules a square metre to get it going: up to where it smokes, and its water boiled off on the way
  need(p,Ta=15){const K=this.K[p.k],oil=K.oil||0;return this.skin(p)*(1500*(300-90*oil-Ta)+Math.min(1.5,p.w/Math.max(p.m,1e-6))*(1-.6*oil)*this.LW)+.16*p.wet*(1-oil)*this.LW},
  // how much a flame gives back to something this thick, and how much that thing throws away
  hold(d){return clamp(1.4-.33*Math.log10(d/.001),.55,1.4)},lose(d){return 9e3+3.1e3*Math.log10(d/.001)},

  /* A fire, or the makings of one. P: what's in it. coal, ash: kilograms. T: the bed, Tg: the dirt under it. wet: water standing in it. gas: fuel poured on and not burned yet, kilograms */
  hearth(o={}){return{P:[],coal:0,ash:0,T:15,Tg:15,wet:0,dirt:0,gas:0,vap:0,diesel:0,match:0,blow:0,bank:1,t:0,lit:0,Qf:0,Qc:0,Qg:0,tall:0,smoke:0,steam:0,soot:0,glow:0,spit:0,snow:0,peak:0,ev:[],...o}},
  add(H,p){H.P.push(p);return p},
  // weight of everything in it that could still burn
  left(H){let m=0;for(const p of H.P)m+=p.m;return m},
  // hold a match to it. Wind and rain shorten it
  strike(H,E={}){H.match=14/(1+(E.wind||0)*(1-(E.shelter||0))/2.5)/(1+(E.rain||0)/9);return H.match},
  // a long breath across the coals
  breathe(H){H.blow=1},
  // out of the can. A cup is about a quarter of a litre. Gasoline lies there turning into fumes. Diesel just soaks in
  pour(H,kg=.18,diesel=false){if(diesel)H.diesel+=kg;else H.gas+=kg;const hot=H.Qf>50||H.T>300&&H.coal>.02;if(hot&&!diesel){const v=kg*.5;H.gas-=v;H.vap+=v;this.flash(H)}return hot&&!diesel},
  flash(H){const v=H.vap;H.vap=0;H.boom=v+1e-9;H.ev.push(['whoomp',v]);return v},
  // water on it. A lot of what you pour runs straight through unless it's been stirred
  douse(H,kg,Tw=10){const k=H.stirT>0?.9:.55,C=this.mass(H),was=H.T;H.wet+=kg*k;H.T=(C*H.T+kg*k*4186*Tw)/(C+kg*k*4186);if(H.T>100)H.T=Math.max(100,H.T);const hit=Math.min(1,kg/2);for(const p of H.P){p.wet=Math.min(1,p.wet+.8*hit);if(p.a){p.a*=1-.85*hit;p.e=0}}H.ev.push(['steam',Math.min(kg,Math.max(0,was-100)*C/this.LW+.05*kg*(was>60?1:0))]);return this},
  // a shovel of dirt. It shuts the air off. It doesn't take the heat out
  bury(H,kg=4){H.dirt+=kg;for(const p of H.P)if(p.a)p.a*=.45;return this},
  // turn it over: ash off the coals, water and dirt down into them
  stir(H){H.bank=0;H.stirT=40;/* stirring water down into the dirt is what gets the heat out of it */if(H.wet>.1)H.Tg+=(H.T-H.Tg)*.6;if(H.dirt>0&&H.wet<=0)H.dirt*=.8;return this},
  mass(H){return 60+900*H.coal+700*H.ash+800*H.dirt+4186*H.wet},
  // what a hand held over it says: 0 cold, 1 warm, 2 hot, 3 burning
  feel(H){const t=Math.max(H.T,H.Tg);return H.Qf>20||H.glow>.15?3:t>58?2:t>36?1:0},
  dead(H){return H.Qf<1&&H.T<36&&H.Tg<36&&!H.P.some(p=>p.a>0)},

  /* One step. E: {T air, wind m/s, rain mm an hour, snow on the ground under it in metres, damp 0 to 1, shelter 0 to 1 from a ring or a pit, ring 0 to 1, near: wood stacked close by, to dry} */
  step(H,dt,E={}){const Ta=E.T??15,sh=E.shelter||0,w=(E.wind||0)*(1-sh),rain=E.rain||0,K=this.K,P=H.P;H.t+=dt;H.ev.length=0;
    let aL=0,aU=0;for(const p of P){p.A=this.area(p);if(p.a>p.A)p.a=p.A;aL+=p.a;aU+=p.A-p.a}
    const hotBed=H.coal>.004&&H.T>260,aC=hotBed?.12*Math.pow(H.coal,2/3):0,hot=aL+aC,B=clamp(.012+.22*aL,.012,.3),bed=hotBed?.9*5.67e-8*((H.T+273)**4-(Ta+273)**4):0;
    // air: fine stuff heaped on is a mat. Sticks and logs leave gaps between them
    let load=0;for(const p of P)load+=(p.A-p.a)*clamp((.003/this.thick(p))**.8,.06,1);/* dirt on top shuts it off from the air, and from its own heat */const D=Math.exp(-H.dirt/4),O=D/(1+(load/2.2)**2),blow=H.blow,rainQ=rain/3600*this.LW/Math.PI,was=H.Qf;
    let Qf=0,Qs=0,smoke=0,steam=0,soot=0,spit=0,char=0,ashed=0,dry=0;
    // poured fuel. Gasoline lies there making fumes until something lights them, all at once. Then what soaked in burns off the top. Diesel needs something to wick it
    let Qg=0;{const lit=H.match>0||was>30||hotBed&&H.T>320;if(H.gas>0&&!H.burning){const ev=Math.min(H.gas,.001*dt);H.gas-=ev;H.vap+=ev}if(H.vap>0&&lit&&(H.gas>0||H.vap>.002))this.flash(H);else H.vap*=Math.exp(-dt/30);
      if(H.boom){Qg+=H.boom*44e6/Math.max(dt,.5);H.burning=H.gas>0?1:0;H.boom=0}if(H.gas>0&&H.burning){const b=Math.min(H.gas,.0034*dt);H.gas-=b;Qg+=b*44e6/dt;soot+=.5;if(H.gas<=0)H.burning=0}
      if(H.diesel>0&&(was>200||H.wick)){const b=Math.min(H.diesel,.0011*dt);H.diesel-=b;Qg+=b*43e6/dt;soot+=1;H.wick=H.diesel>0?1:0}}
    // everything alight: how hard it's cooking, and whether that's enough to keep a flame on it
    for(const p of P){if(!(p.a>0)){p.j=p.q=0;continue}const k=K[p.k],oil=k.oil||0,d=this.thick(p),mc=p.w/Math.max(p.m,1e-9),u=1-p.m/p.m0,L=(this.LG+mc*this.LW*(1-.5*oil))*(1+1.5*u*Math.min(1.4,(p.d/.05)**.7)),thin=Math.min(1,.012/d);
      const qx=Math.min(22e3,Math.min(17e3,.16*Math.max(0,was+H.Qg-p.q)/B)+.28*bed*Math.min(1,aC/(.3*aL+.01)))*D,net=this.QFL*this.hold(d)*O*(k.hv||1)*(1+.45*blow)*clamp(1-(mc*(1-.6*oil)/.55)**1.5,.2,1)+qx-this.lose(d)-rainQ*(1-.5*sh)-1050*w*thin-(H.dirt>0?6e3*Math.min(1,H.dirt/3):0);
      let j=Math.min(13e-3,Math.max(0,net)/L);p.fl=j>=this.JCR?1:0;
      if(p.fl){const dm=Math.min(p.m,j*p.a*dt),v=k.vol||.78;p.m-=dm;p.w=Math.max(0,p.w-dm*mc);const q=this.HV*(k.hv||1)*v*dm/dt*(.35+.65*O);p.q=q;Qf+=q;char+=(1-v)*dm;ashed+=.012*dm;smoke+=v*dm/dt*.65*(1-O)*60+.015*q/1e3;steam+=dm*mc/dt;soot+=(k.soot||0)*q/2e3;spit+=dm/dt*(mc>.4?260*(mc-.3):6+60*oil);p.sm=0;
        // and it walks along itself
        {const r=(21e3*this.hold(d)*O+qx-8e3-rainQ)/this.need(p,Ta);p.a=r>0?Math.min(p.A,p.a+p.a*dt*Math.min(r,.6)):p.a*Math.exp(-dt*j/this.skin(p))}}
      else{// no flame. Punk and char sit and glow, anything else goes out
        j=(k.punk||k.tier>1?.5e-3:.22e-3)*(1+2.5*blow)*(1+.3*w);const dm=Math.min(p.m,j*p.a*dt);p.m-=dm;p.w=Math.max(0,p.w-dm*mc);p.q=this.HC*.3*dm/dt;Qs+=p.q;smoke+=dm/dt*(k.vol||.78)*90;steam+=dm*mc/dt;ashed+=.012*dm;char+=.1*dm;p.sm=(p.sm||0)+dt;
        const life=(k.punk?150:k.tier>1?70:35)*(1+2*blow)/(1+2*p.wet+rain/6+(mc>.3?3*(mc-.3):0));if(p.sm>life*.35)p.a*=Math.exp(-dt/(life*.5));if(p.a<2e-4&&p.sm>4)p.a=0}
      p.j=j;/* a log that's mostly charcoal by the time it stops flaming falls into the bed */if(!p.fl&&k.tier>1&&u>.5&&hotBed&&H.wet<.02&&p.wet<.3){char+=.5*p.m;ashed+=.02*p.m;p.m=0}if(p.m<p.m0*.02||p.m<2e-4){p.m=0}else if(k.tier>1){const u=1-p.m/p.m0,n=u>.82?3:u>.55?2:u>.28?1:0;if(n>(p.n||0)){p.n=n;H.ev.push(['settle',p.s,n])}}}
    // the match, held to whatever's easiest
    if(H.match>0){H.match-=dt;let b=null,be=1e12;for(const p of P)if(p.A-p.a>1e-5){const n=this.need(p,Ta);if(n<be){be=n;b=p}}if(b&&!b.a){b.e+=Math.max(0,48e3-rainQ*.6-2e3*w)*dt;if(b.e>=be){b.a=Math.min(b.A,7e-4);b.e=be*.4;H.ev.push(['catch',b.s])}}}
    /* What isn't alight yet gets cooked by what is. A flame reaches around about as much as it's burning, whatever catches easiest first, and it can't hand over more heat than it's making.
       So one handful of grass under an armload of sticks warms all of them a little and lights none of them */
    {const wet_=H.Qg>0?.3:0,Xb=.8*aL+aC+wet_,Xe=Math.min(aU,Xb),qi=Xe>0?D*Math.min(46e3,(Math.min(46e3*(.8*aL+wet_),.35*(was+H.Qg))+.5*bed*Math.min(aC,aU))/Xe):0,crit=1e4,ord=P.filter(p=>p.A-p.a>1e-6).map(p=>[this.need(p,Ta),p]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);let left=Xb;
      for(const p of ord){const U=p.A-p.a,k=K[p.k],oil=k.oil||0,ex=Math.min(U,left),x=ex/U;left-=ex;const net=x>0?qi-crit*(1-.55*oil)-rainQ*(1-.5*sh)*.6:-crit;
        if(x>0&&qi>1500){const ev=Math.min(p.w,.15*qi*ex*dt/this.LW);p.w-=ev;dry+=ev;/* green wood cooking by the flames gives off more than steam */smoke+=ev/dt*clamp(p.w/p.m-.3,0,.7)*8e3;p.wet=Math.max(0,p.wet-x*qi*dt/2.5e5)}
        if(net>0){p.e+=net*dt;const n=this.need(p,Ta);if(p.e>=n){const first=!p.a;p.a+=Math.min(U,Math.max(.25*p.A,ex,5e-4));p.e=n*.5;if(first)H.ev.push(['catch',p.s])}}else p.e=Math.max(0,p.e+net*.02*dt);
        // rain and wet air get into anything lying out in them
        if(rain>0&&!p.a)p.wet=Math.min(1,p.wet+rain*dt/(900*(1+3*oil)))}}
    // burned through: what's left of it is charcoal in the bed
    for(let i=P.length-1;i>=0;i--)if(P[i].m<=0){H.ev.push(['gone',P[i].s,K[P[i].k].tier]);P.splice(i,1)}
    // the bed. Coals burn as fast as air gets to them. Ash keeps the air off and the heat in, which is why a banked fire is still there in the morning
    H.bank=Math.min(1,H.bank+dt/600);if(H.stirT>0)H.stirT-=dt;
    {if(char>0){const C=this.mass(H);H.T=(C*H.T+char*900*650)/(C+char*900);H.coal+=char}H.ash+=ashed;
      const cover=.85*H.bank*H.ash/(H.ash+.35*H.coal+.02),air=(1-.85*cover)*(1+.35*w+2.2*blow)*Math.exp(-H.dirt/1.6)*(H.wet>.05?.15:1),aB=.12*Math.pow(H.coal,2/3),g=clamp((H.T-200)/350,0,1.6);
      const burn=Math.min(H.coal,1.35e-3*aB*g*Math.min(3,air)*dt),Qc=this.HC*burn/dt+Qs;H.coal-=burn;H.ash+=.06*burn;
      const TK=H.T+273,TaK=Ta+273,lose=(aB+.004)*(.9*5.67e-8*(TK**4-TaK**4)+14*(1+.6*w)*(H.T-Ta))*(1-.8*cover)*Math.exp(-H.dirt/4),Gg=.8+6*aB+(H.wet>.05?45:0),C=this.mass(H);
      let net=.9*Qc+.07*Qf+.01*Qg-lose-Gg*(H.T-H.Tg)-rain/3600*B*this.LW;
      // water in it boils before anything else gets hotter. Snow under it melts into it
      if(H.snow>0&&(H.T>20||Qf>0)){const melt=Math.min(H.snow*300*B,(.02*(Qf+Qc)+Gg*Math.max(0,H.T-0))*dt/3.4e5);H.snow=Math.max(0,H.snow-melt/(300*B));H.wet+=melt*.7;net-=melt*3.4e5/dt}
      if(H.wet>0){if(H.T>=100||net>0){const can=Math.max(0,net*dt+(H.T-100)*C)/this.LW,ev=Math.min(H.wet,Math.max(0,can));H.wet-=ev;steam+=ev/dt;net-=ev*this.LW/dt}if(H.wet>.02){H.wet=Math.max(0,H.wet-.0004*dt);for(const p of P)if(p.a&&K[p.k].tier<2)p.a*=Math.exp(-dt/4)}}
      // sudden, so worked out backwards: it can't overshoot however long the step is
      const G=Gg+(aB+.004)*(4*.9*5.67e-8*TK**3+14);H.T+=dt*net/(C+dt*G);if(H.wet>.02&&H.T>100)H.T=100;if(H.T<Ta-.5)H.T=Ta;
      H.Tg+=dt*(Gg*(H.T-H.Tg)-1.5*(H.Tg-Ta))/(14e3+dt*(Gg+1.5));H.Qc=Qc;H.glow=H.coal>.002?clamp((H.T-430)/330,0,1.3)*(1-.6*cover):0}
    H.dirt=Math.max(0,H.dirt);H.blow=Math.max(0,H.blow-dt/2.2);H.Qf=Qf;H.Qg=Qg;const all=Qf+Qg;
    if(all>60&&!H.lit){H.lit=1;H.ev.push(['lit'])}else if(all<5&&H.lit&&H.match<=0){H.lit=0;H.ev.push(['out'])}if(all>H.peak)H.peak=all;
    // how tall it stands: Heskestad, from how much heat and how wide
    H.tall=all>8?Math.max(.03,.235*Math.pow(all/1e3,.4)-1.02*Math.sqrt(4*B/Math.PI)*.55):0;H.wide=Math.sqrt(4*B/Math.PI);
    H.smoke=smoke;H.steam=steam+dry/dt;H.soot=all>0?Math.min(1,soot/(all/1e3+1)):0;H.spit=spit;H.air=O;
    // wood stacked close by dries out, slowly
    if(E.near&&all>2e3)for(const p of E.near){const q=.3*all/(4*Math.PI*Math.max(.3,p.far||1)**2);p.w=Math.max(p.m*.1,p.w-.5*q*this.area(p)*dt/this.LW);p.wet=Math.max(0,p.wet-dt/900)}
    return H},
  // let it go for a while with nobody there. Big steps once it's only coals
  rest(H,secs,E={}){let t=0;while(t<secs){const quiet=H.Qf<5&&!H.P.some(p=>p.a>0),dt=Math.min(secs-t,quiet?H.T>60?20:120:1);this.step(H,dt,E);t+=dt;if(quiet&&H.T<(E.T??15)+1&&H.Tg<(E.T??15)+1)break}return H},

  /* Would a match get this going? The same fire, run ahead of time on a copy, so whatever the game says about it is what's going to happen. It's a couple of minutes of burning,
     so it's done a bit at a time: call go(steps) until it hands back {yes, caught, air}. air: how much of it the pile got when the match went in */
  ask(H,E={}){const h={...H,ev:[],P:H.P.map(p=>({...p}))},e={...E,near:null};let air=1,caught=false,first=true;this.strike(h,e);return{go:(n=1e9)=>{while(n-->0){this.step(h,.25,e);h.ev.length=0;if(first){first=false;air=h.air}if(h.Qf>60)caught=true;const t=h.t-H.t;if(t>=110||t>16&&h.match<=0&&h.Qf<20&&!(h.Qg>0))return{yes:h.Qf>400,caught,air}}return null}}},

  /* A rock in the ring. A dry one only gets hot and black. One out of the creek has water in it, and when that boils the rock lets go */
  rock(H,r,dt,far=.45){if(H.Qf<500&&H.T<300)r.T=Math.max(15,(r.T||15)-dt*.02*((r.T||15)-15));else{const q=.3*(H.Qf+H.Qc)/(4*Math.PI*far*far);r.T=(r.T||15)+dt*(q-12*((r.T||15)-15))/(2.2e6*(r.r||.12));r.soot=Math.min(1,(r.soot||0)+dt*H.Qf/9e7)}
    if(r.wet>0&&r.T>100){r.wet-=dt/(260+900*(r.r||.12));if(r.T>(r.pop??(r.pop=118+70*(r.s%1||.5)))&&!r.broke){r.broke=1;r.wet=0;return true}if(r.wet<0)r.wet=0}return false},
  // what the fuel on the ground is like. wet: 0 to 1 from the weather. hour: night and dawn put dew on it
  damp(k,wet=0,hour='midday',snow=0){const dew=hour==='night'?.06:hour==='dawn'?.09:0,base={grass:.08,needles:.11,bark:.12,shave:.12,pitch:.05,cone:.1,twig:.12,stick:.13,slash:.14,brush:1.05,limb:.16,split:.15,round:.2}[k]??.15,K=this.K[k],fine=K.sv?1:K.tier<2?.6:.25,soak=fine*(1-.9*(K.oil||0));return{mc:base+(dew+wet*.36+snow*.14)*soak,wet:clamp((wet*(.5+.5*fine)+dew*fine*3+snow*.6)*(1-.9*(K.oil||0)),0,1)}}
};
if(typeof module!=='undefined')module.exports={Ember};
