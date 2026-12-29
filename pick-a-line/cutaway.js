/* The engine you're building, sliced through its front cylinders the way a museum does it, with the cut faces painted. Everything is made from the same choices the
   simulator gets: bore, stroke, rod, bank angle, firing order, cam. So the pistons, valves and gas are where they'd really be, and air only moves when a valve lets it.
   Metres. The crank runs along z with the front of the engine at +z, and the middle of the crank is the origin. */
"use strict";
/* where every piston is. Angles in degrees of crank. at(j) is how far past its own firing cylinder j is */
class Works{
  constructor(d){const s=this.s=Forge.spec(d),n=s.cyl;this.d=d;this.n=n;this.r=d.stroke/2000;this.rod=s.rod/1000;this.fire=[];const V=d.layout!=='I',per=V?n/2:n,o=s.order||Array.from({length:n},(_,i)=>i+1);
    if(s.firing)s.firing.forEach((a,i)=>this.fire[i]=a);else o.forEach((c,k)=>this.fire[c-1]=k*720/n);const half=d.layout==='V'?d.angle/2:d.layout==='F'?90:0;
    // which way each cylinder leans, how far back it sits, and where its pin is
    this.cyl=Array.from({length:n},(_,j)=>{const b=V&&j>=per?1:0,lean=half*(b?-1:1)*(s.mirror?-1:1);return{j,bank:b,i:j%per,lean,pin:lean-this.fire[j]}});this.per=per;
    this.cam={in:clamp(d.cam+52,200,330),ex:clamp(d.cam+58,205,335),ci:360+s.cam.lsa-3,ce:360-s.cam.lsa-1}}
  at(j,a){return((a-this.fire[j])%720+720)%720}
  // crown of the piston, as a height over the crank, for a crank turned this far past its top
  rise(q){const c=q*DEG,r=this.r;return r*Math.cos(c)+Math.sqrt(this.rod**2-(r*Math.sin(c))**2)}
  lift(j,a){const c=this.at(j,a),f=(m,w)=>{const x=Math.abs(((c-m)%720+1080)%720-360)/(w/2);return x>=1?0:Math.cos(x*PI/2)**1.6};return[f(this.cam.ci,this.cam.in),f(this.cam.ce,this.cam.ex)]}
}

class Cutaway extends Cutout{
  constructor(design,o={}){super();const d=this.d=Forge.tidy(design),W=this.W=new Works(d);this.crank=0;this.gas=[];this.flows=[];this.boosted=!!AIRS_[d.air].kind;
    const{mat:m,BRIGHT:bright}=Jig,coat=ENAMEL[d.coat]?.[0]||(d.block==='alloy'?'#a9adaa':ENAMEL.paint[0]);
    this.paints({block:m(coat,.62),head:m(d.head==='port'||d.head==='dohc'||d.head==='sohc'?'#b0b3ae':shadeHex(coat,.92),.55),cover:m(o.accent||'#26292b',.42,{envMapIntensity:.8}),bore:m('#c3c8c9',.3,{metalness:.3,envMapIntensity:.9}),water:m('#'+Jig.warmth(88,new T.Color()).getHexString(),.6),air:m('#6f93a6',.8),burnt:m('#59483f',.9),pan:m('#303437',.6),pist:m('#cdd0cc',.38,{metalness:.25,envMapIntensity:.9}),hose:m('#2b2e30',.8),wire:m('#1f2224',.7),pipe:m('#8f8a84',.45,bright)});
    this.build()}
  free(){this.mark(null,0);super.free();this.fog?.dispose();this.dots?.material.dispose()}

  build(){const{d,W,m}=this,b=d.bore/1000,r=W.r,S=Slice,D=d.fuel==='diesel',h=Forge.head(d),K=this.K=new Kit(-.2,.5);this.b=b;
    const ch=.36*b,deck=this.deck=r+W.rod+ch,pitch=this.pitch=b*(D?1.22:1.17),V=d.layout!=='I',per=W.per,off=V?b*.24:0,len=per*pitch,zf=this.zf=len/2,za=zf+0;
    // how far each side of the bore reaches: liner, water, outside wall
    const li=.05*b,ja=.10*b,wa=.07*b,hw=this.hw=b/2+li+ja+wa,lo=this.lo=W.rod-r-.12*b,sweep=r+b*.36,flat=d.head==='flat',lean=V?Math.abs(W.cyl[0].lean)*DEG:0;this.sweep=sweep;this.bell=clamp(sweep+.075,.13,.185);
    this.banks=(V?[0,1]:[0]).map(k=>{const c=W.cyl[k*per],th=c.lean*DEG;return{k,th,z:zf-k*off,e:V?Math.sign(th):-1,first:k*per}});
    const at=(B,g,u=0,v=0,z=0)=>put(put(g,u,v,z),0,0,0,0,0,-B.th),P=(B,u,v)=>[u*Math.cos(B.th)+v*Math.sin(B.th),-u*Math.sin(B.th)+v*Math.cos(B.th)];this.at=at;this.P=P;
    const z1=-zf-b*.16-off;this.zb=z1;
    /* ---- the block ---- */
    for(const B of this.banks){const L=z1-B.z,v0=d.layout==='V'?hw*Math.tan(lean):d.layout==='F'?sweep+.012:Math.max(.02,lo-b*.18),vi=d.layout==='V'?Math.max(lo,hw/Math.tan(lean)):v0,jl=lo+(deck-lo)*.28,inS=-B.e;
      for(const s of[1,-1]){const inner=s===inS&&d.layout==='V',bot=inner?Math.min(vi,deck-.2*b):v0,xi=b/2,ports=flat&&s===inS;if(ports)continue;const face_=[[s*xi,Math.max(bot,lo)],[s*(xi+li),Math.max(bot,lo)-(bot<lo?.02*b:0)],[s*(hw-wa),Math.max(bot,lo)-.05*b],[s*(hw-wa),bot],[s*hw,bot],[s*hw,deck],[s*xi,deck]],w=[[s*(xi+li),jl],[s*(hw-wa),jl],[s*(hw-wa),deck-.055*b],[s*(xi+li),deck-.055*b]];
        K.add(m.cut,at(B,S.face(face_,[w]),0,0,B.z));K.add(m.water,at(B,S.side(w,0,-.12*b),0,0,B.z));K.add(m.water,at(B,S.face(w,[],-.12*b),0,0,B.z));
        K.add(m.block,at(B,S.side([[s*hw,bot],[s*hw,deck]],0,L,false),0,0,B.z));if(bot<lo)K.add(m.block,at(B,S.side([[s*(hw-wa),bot],[s*(hw-wa),lo-.05*b]],0,-pitch*.5,false),0,0,B.z));
        // brass plugs where the sand came out, and ribs between them
        if(!inner)for(let i=0;i<per;i++){const z=B.z-i*pitch-pitch*.02;K.add(m.brass,at(B,put(cyl(b*.17,.006,12),0,0,0,0,0,PI/2),s*(hw+.001),deck*.60+v0*.25,z));if(!flat||d.layout==='I')K.add(m.block,at(B,chunk(.014,(deck-v0)*.72,.016,.004),s*(hw+.004),(deck+v0)/2+.03*b,z-pitch/2))}}
      if(flat)this.sidevalves(B,L);
      const half=[];for(let i=0;i<=16;i++){const a=PI*i/16;half.push([b/2*Math.cos(a),-b/2*Math.sin(a)])}{const p=[];for(let i=0;i<16;i++){const[a,c]=half[i],[e,f]=half[i+1];p.push(a,lo,c,a,deck,c,e,deck,f,a,lo,c,e,deck,f,e,lo,f)}K.add(m.bore,at(B,tri3(p),0,0,B.z))}
      {const hs=flat?[[-hw,v0],[hw,v0],[hw,deck],[-hw,deck]]:[[-hw,Math.min(vi,deck-.2*b)],[hw,v0],[hw,deck],[-hw,deck]];K.add(m.block,at(B,S.face(hs.map(([u,v])=>[u*(inS>0?-1:1),v]),[],0),0,0,z1));K.add(m.block,at(B,S.side([[-hw,deck-.001],[hw,deck-.001]],-b*.5,L,false),0,0,B.z))}}
    /* ---- the bottom end: skirt, main bearing walls, pan ---- */
    const yr=this.yr=d.layout==='F'?hw+.004:b*.5+.012,xr=this.xr=d.layout==='V'?Math.max(hw/Math.cos(lean),sweep+.016):d.layout==='F'?sweep+.012:sweep+.016,t=wa,zq=this.banks[0].z;
    const wall=(l,t,mat,z=zq,back=z1,edge=m.cut)=>{const o=S.off(l,t);K.add(edge,S.face([...l,...o.slice().reverse()]),0,0,z);K.add(mat,S.side(o,z,back,false));K.add(mat,S.side(l,z,Math.max(back,z-pitch*.5),false))};this.wall=wall;
    if(d.layout==='V'){const v0=hw*Math.tan(lean);for(const s of[1,-1]){const j=[s*(hw*Math.cos(lean)+v0*Math.sin(lean)),0];wall([[s*(xr-t),-yr],[s*(xr-t),0],[s*(Math.abs(j[0])-t*.6),t*.5]],-s*t,m.block)}
      // the floor of the valley, from the foot of one bank to the foot of the other. Each half's cut off where its own bank is
      const[x,y]=this.P({th:lean},-hw,Math.max(lo,hw/Math.tan(lean))),x2=x+wa*Math.cos(lean),y2=y-wa*Math.sin(lean),zs=this.banks.map(B=>B.z),[za_,zb_]=[Math.max(...zs),Math.min(...zs)];this.valley=y;for(const B of this.banks){const s=B.e;K.add(m.cut,S.face([[0,y],[s*x,y],[s*x2,y2],[0,y2]]),0,0,B.z);K.add(m.block,S.side([[0,y],[s*x,y]],B.z,z1,false));K.add(m.block,S.side([[0,y2],[s*x2,y2]],B.z,z1,false))}{const g=S.face([[zb_,y2],[za_,y2],[za_,y],[zb_,y]]);g.rotateY(-PI/2);K.add(m.cut,g)}}
    else if(d.layout==='I')for(const s of[1,-1])wall([[s*(xr-t),-yr],[s*(xr-t),Math.max(.01,lo-b*.30)],[s*(hw-t),Math.max(.03,lo-b*.12)]],-s*t,m.block);
    else{wall([[-sweep-.012,hw-t],[sweep+.012,hw-t]],t,m.block);for(const s of[1,-1])wall([[s*(sweep*.95+.002),-hw],[s*(sweep+.012),-hw+t]],-s*t*.5,m.block)}
    // the wall behind the first throw, and the cap that holds the crank up
    const hub=b*.30,zw=zf-off/2-pitch*.52,dome=d.layout==='F'?[[-sweep-.012,-hw+.002],[sweep+.012,-hw+.002],[sweep+.012,hw-t],[-sweep-.012,hw-t]]:d.layout==='V'?[[-xr+t,-yr*.55],[xr-t,-yr*.55],[xr-t,0],...[1].map(()=>this.P({th:lean},hw-t,lo+b*.1)),this.P({th:lean},-hw,Math.max(lo,hw/Math.tan(lean))),this.P({th:-lean},-hw+t,lo+b*.1)]:[[-xr+t,-yr*.55],[xr-t,-yr*.55],[xr-t,lo-b*.1],[hw-t,lo+b*.12],[-hw+t,lo+b*.12],[-xr+t,lo-b*.1]];
    K.add(m.block,S.solid(dome,zw,zw-.02,[]));K.add(m.dark,chunk(hub*3.1,hub*1.5,.026,.006),0,-hub*.95,zw+.012);for(const s of[1,-1])K.add(m.steel,cyl(.0085,.012,6),s*hub*1.18,-hub*1.72,zw+.014,PI);K.add(m.brass,put(cyl(hub*.92,.008,18),0,0,0,PI/2),0,0,zw+.02);
    this.sump(zq,z1);this.turning(zq,z1,off);
    for(const B of this.banks)flat?this.lid(B,z1):this.top(B,z1);
    this.breathing(z1);this.stand(z1);
    K.nooks(.03);K.into(this.root);delete this.K;this.moving();this.weather()}

  /* the pan, with the oil in it */
  sump(z0,z1){const{K,m,d,b,yr}=this,F=d.layout==='F',x=F?this.sweep*.95:this.xr-.006,deep=F?b*.55:b*(1.02+.18*clamp(Forge.litres(d)/6,0,1)),y0=-yr-(F?0:0),y1=-yr-deep,l=[[-x,y0],[-x*.94,y0-deep*.3],[-x*.80,y1+.012],[-x*.72,y1],[x*.72,y1],[x*.80,y1+.012],[x*.94,y0-deep*.3],[x,y0]];this.low=y1;
    this.wall(l,-.005,m.pan);K.add(m.pan,Slice.face([...l],[],z1));K.add(m.black,chunk((x+.012)*2,.010,.02,.003),0,y0,z1+.01);for(const s of[1,-1])K.add(m.pan,chunk(.018,.009,z0-z1,.003),s*(x+.004),y0-.003,(z0+z1)/2);
    const yo=y1+deep*.42,at=y=>{for(let i=0;i<3;i++){const a=l[i],c=l[i+1];if(y<=a[1]&&y>=c[1])return-lerp(a[0],c[0],(a[1]-y)/Math.max(1e-6,a[1]-c[1]))}return x*.7},w=at(yo)-.004;K.add(m.oil,Slice.face([[-w,yo],[-x*.79,y1+.014],[-x*.71,y1+.003],[x*.71,y1+.003],[x*.79,y1+.014],[w,yo]],[],z0-.004));K.add(m.oil,Slice.side([[-w,yo],[w,yo]],z0-.004,z1+.01,false));
    // pickup: a pipe down into it with a screen on the end
    K.add(m.steel,pipe([[x*.36,-yr*.5,z0-this.pitch*.42],[x*.36,yo-.004,z0-this.pitch*.36],[x*.12,y1+.022,z0-this.pitch*.3]],.007,7));K.add(m.dark,cyl(.026,.010,12,.020),x*.12,y1+.016,z0-this.pitch*.3)}

  /* the crank itself. One group that spins */
  turning(z0,z1,off){const{d,W,m,b,pitch,zf}=this,C=this.spin=new T.Group(),K=new Kit(-.1,.1),r=W.r,hub=b*.27,pin=b*.235,S=Slice,per=W.per;K.add(m.steel,put(cyl(hub,z0-this.pitch*.40-z1,18),0,0,0,PI/2),0,0,(z0-pitch*.40+z1)/2);
    const wt=(ang,z,thick)=>{const o=[...S.arc(0,0,r+b*.30,PI*1.12,PI*1.88,9),[hub*.95,0],...S.arc(0,r,pin*1.16,-.12,PI+.12,8),[-hub*.95,0]];return put(S.solid(o,thick/2,-thick/2),0,0,z,0,0,-ang*DEG)};
    // front of the front throw is cut away, so you look straight at the pin
    for(let i=0;i<per;i++){const cs=W.cyl.filter(c=>c.i===i),zs=cs.map(c=>zf-c.bank*off-i*pitch),zc=(Math.max(...zs)+Math.min(...zs))/2,th=b*.16;cs.forEach((c,k)=>{K.add(m.steel,put(cyl(pin,b*.25,16),0,0,0,PI/2),r*Math.sin(c.pin*DEG),r*Math.cos(c.pin*DEG),zs[k])});if(i)K.add(m.dark,wt(cs[0].pin,zc+pitch*.33,th));K.add(m.dark,wt(cs.at(-1).pin,zc-pitch*.33,th))}
    K.nooks(.03);K.into(C);this.root.add(C)}

  /* a head: chamber, ports, valves, whatever pushes them, and the lid */
  top(B,z1){const{K,m,d,b,W,at,deck,hw}=this,S=Slice,D=d.fuel==='diesel',H=Forge.head(d),e=B.e,q=-e,L=z1-B.z,T4=d.head==='dohc'||d.head==='rail',ohc=d.head==='sohc'||d.head==='dohc',tilt=(D?0:{push:9,port:12,sohc:11,dohc:21}[d.head])*DEG,ri=b*H.valve*(T4?.52:.5),re=ri*.82,ui=q*b*(D?.235:T4?.235:.225),ue=e*b*(D?.235:T4?.235:.25),roof=D?0:T4?.20:.13,hh=b*(D?1.05:{push:.86,port:.90,sohc:.92,dohc:1.02}[d.head]),dep=b*.42;
    const seat=(u,s)=>{const a=s*tilt;return{u,a,h:D?0:b*roof*(1-Math.abs(u)/(b*.62))+.012*b,ax:[Math.sin(a),Math.cos(a)],r:s===q?ri:re}},I=seat(ui,q),E=seat(ue,e),cham=D?[]:T4?[[-.485*b,0],[-.46*b,.02*b],[-.05*b,(roof+.035)*b],[.05*b,(roof+.035)*b],[.46*b,.02*b],[.485*b,0]]:[[-.47*b,0],[-.42*b,.05*b],[-.08*b,(roof+.02)*b],[.10*b,(roof+.02)*b],[.43*b,.045*b],[.47*b,0]];
    // the way in and the way out, as a line down the middle of each
    const ph=b*(T4?.60:.50),xh=b*(T4?.48:.40),line=(s,sd,y,r2)=>{const a=[s.u,s.h],k=[s.u+s.ax[0]*b*.26,s.h+s.ax[1]*b*.26],z=[sd*hw,y];return{pts:S.curve(a,k,[sd*hw*.62,y+(sd===q?.03:.0)*b],z,10),r:t=>lerp(s.r*.86,r2,smooth(0,.55,t)),end:z}},Li=line(I,q,ph,b*(T4?.20:.185)),Le=line(E,e,xh,b*.16),hole=l=>[...S.off(l.pts,l.r),...S.off(l.pts,t=>-l.r(t)).reverse()];B.in=Li;B.ex=Le;B.I=I;B.E=E;B.hh=hh;B.dep=dep;
    const o=[[-hw,0],[hw,0],[hw,hh*.86],[hw*.9,hh],[-hw*.9,hh],[-hw,hh*.86]],hi=hole(Li),he=hole(Le),pre=d.head==='idi'?S.ring(e*b*.40,b*.20,b*.135,14):null;
    // cut where the ports are open at the side of the head
    const cap=S.face(D?o:[[-hw,0],...cham.map(p=>p),[hw,0],...o.slice(2)],[hi,he,...(pre?[pre]:[])],0);K.add(m.cut,at(B,cap,0,deck,B.z));for(const[l,mt]of[[hi,m.air],[he,m.burnt],...(pre?[[pre,m.burnt]]:[])]){K.add(mt,at(B,S.side(l,0,-dep*.55),0,deck,B.z));K.add(mt,at(B,S.face(l,[],-dep*.55),0,deck,B.z))}
    if(!D){K.add(m.dark,at(B,S.side(cham,0,-dep,false),0,deck,B.z));K.add(m.dark,at(B,S.face(cham,[],-dep),0,deck,B.z))}else K.add(m.dark,at(B,S.side([[-b/2,.0005],[b/2,.0005]],0,-b/2,false),0,deck,B.z));
    K.add(m.head,at(B,S.side(o,0,L),0,deck,B.z));K.add(m.head,at(B,S.face(o,[],0),0,deck,z1));K.add(m.black,at(B,chunk(hw*2+.003,.004,-L,.001),0,deck,B.z+L/2-.0005));
    // the lid
    const ch=b*(ohc?.62:.50)+(D?.05*b:0),cx=hw*(T4?.93:ohc?.74:.80),ca=T4&&!D?[[-cx,hh],[-cx,hh+ch*.62],[-cx*.72,hh+ch],[-cx*.22,hh+ch],[-cx*.14,hh+ch*.80],[cx*.14,hh+ch*.80],[cx*.22,hh+ch],[cx*.72,hh+ch],[cx,hh+ch*.62],[cx,hh]]:[[-cx,hh],[-cx,hh+ch*.60],[-cx*.62,hh+ch],[cx*.62,hh+ch],[cx,hh+ch*.60],[cx,hh]],co=S.off(ca,.006);B.lid=hh+ch;
    K.add(m.cut,at(B,S.face([...ca,...co.slice().reverse()]),0,deck,B.z));K.add(m.cover,at(B,S.side(co,0,L,false),0,deck,B.z));K.add(m.black,at(B,S.side(ca,0,-this.pitch*.62,false),0,deck,B.z));K.add(m.cover,at(B,S.face([...co],[],0),0,deck,z1));K.add(m.black,at(B,S.face(ca,[],-this.pitch*.62),0,deck,B.z));
    for(let i=0;i<4;i++)K.add(m.cover,at(B,chunk(cx*(T4?.30:.95),.006,-L*.9,.002),T4?(i%2?1:-1)*cx*.47+(i<2?-1:1)*cx*.12:(i-1.5)*cx*.30,deck+hh+ch+.004,B.z+L*.52));for(let i=0;i<3;i++)for(const s of[1,-1])K.add(m.steel,at(B,cyl(.0055,.007,6),s*(cx+.007),deck+hh+.004,B.z+L*(.1+.4*i)));
    if(B.k===0)K.add(m.black,at(B,cyl(.021,.016,10),0,deck+hh+ch+.012,B.z+L*.70));
    // plugs, or whatever lights it
    const u=clamp(b/.088,.74,1);if(!D)for(let i=0;i<W.per;i++){const z=B.z-i*this.pitch;if(T4){if(i)K.add(m.black,at(B,chunk(.034,.02,.05,.005),0,deck+hh+ch*.8+.012,z))}else{const g=pipe([[0,0,0],[0,.03*u,0],[0,.052*u,0]],[.0085*u,.0075*u,.005*u],6);K.add(m.steel,at(B,d.layout==='F'?put(g,q*hw,b*.12,0,0,0,e*.5):put(g,e*hw,b*.12,0,0,0,-e*2.0),0,deck,z-b*.5))}}
    if(D){const y=hh+ch;for(let i=0;i<W.per;i++){const z=B.z-i*this.pitch;if(i)K.add(m.steel,at(B,pipe([[0,0,0],[0,.03,0]],.007,6),0,deck+y,z))}}
    this.valves(B,I,E,hh,tilt,T4,ohc)}

  /* which valves are in the slice, and what moves them */
  valves(B,I,E,hh,tilt,T4,ohc){const{m,d,b,deck}=this,G=new T.Group();G.position.z=B.z;G.rotation.z=-B.th;this.root.add(G);const list=B.v=[];
    [I,E].forEach((s,k)=>{const g=new T.Group();g.position.set(s.u,deck+s.h,0);g.rotation.z=-s.a;G.add(g);const v=new T.Group();g.add(v);const K=new Kit(-.05,.2),len=(hh-s.h)/Math.cos(s.a)+b*.26,rr=s.r;K.add(k?m.dark:m.steel,wheelOf([[0,-.012*b],[rr,-.012*b],[rr,.012*b],[rr*.62,.055*b],[rr*.30,.12*b],[.0042,.20*b],[.0042,len]].map(p=>[Math.max(.0001,p[0]),p[1]]),16));K.add(m.steel,cyl(b*.115,.008,12),0,len-.018,0);K.into(v);
      const c=new T.Mesh(bare(Slice.coil(b*.098,.0032)),m.brass);c.castShadow=true;const base=(hh-s.h)/Math.cos(s.a)+.002;c.position.y=base;g.add(c);list.push({g,v,c,s,len,base,free:len-.022-base,lift:Math.min(.013,b*.105)})});
    // cams right on top, or a rocker and a stick from the cam down in the block
    const lobe=(R,n=22)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.cos(a);o.push([(R+(x>0?R*.62*x**3:0))*Math.cos(a),(R+(x>0?R*.62*x**3:0))*Math.sin(a)])}return Slice.solid(o,b*.10,-b*.10)};
    B.cams=[];if(T4&&d.fuel!=='diesel'||d.head==='sohc'){const twin=d.head==='dohc';list.forEach((q,k)=>{if(!twin&&k)return;const R=b*.135,c=new T.Mesh(bare(lobe(R)),m.steel),s=q.s,y=twin?q.len+R*1.02:0;if(twin){c.position.set(s.u+Math.sin(s.a)*y,deck+s.h+Math.cos(s.a)*y,0)}else c.position.set(0,deck+hh+b*.40,0);G.add(c);const j=new T.Mesh(bare(put(cyl(b*.075,b*.5,12),0,0,0,PI/2)),m.dark);j.position.copy(c.position);j.position.z-=b*.3;G.add(j);B.cams.push({c,k,s,twin})})}
    if(d.head!=='dohc'){const R=new T.Group();G.add(R);B.rock=list.map((q,k)=>{const s=q.s,tx=s.u+Math.sin(s.a)*q.len,ty=deck+s.h+Math.cos(s.a)*q.len,ps=-B.e,px=d.head==='sohc'?0:ps*b*(k?.60:.66),pv=d.head==='sohc'?null:[lerp(tx,px,k&&d.fuel!=='diesel'?.62:.5),ty+b*.02],g=new T.Group();if(!pv)return null;g.position.set(pv[0],pv[1],k?-b*.13:0);const a=[tx-pv[0],ty-pv[1]],c=[px-pv[0],-b*.03],K=new Kit(-.05,.05);K.add(m.steel,bar([a[0],a[1]+.004,0],[0,.004,0],.016,.013));K.add(m.steel,bar([0,.004,0],[c[0],c[1]+.004,0],.016,.012));K.add(m.dark,put(cyl(.0095,.03,9),0,0,0,PI/2));K.into(g);R.add(g);return{g,reach:Math.abs(a[0])||.03,dir:Math.sign(a[0])||1,push:[px,pv[1]+c[1]],k}}).filter(Boolean)}
    B.G=G}

  /* a flathead keeps its valves in the block, so its lid is just a lid */
  lid(B,z1){const{K,m,d,b,deck,hw,at}=this,S=Slice,q=-B.e,L=z1-B.z,w=B.lidw,wv=w-.15*b,hh=b*.34,o=[[-B.e*-hw,0],[q*w,0],[q*w,hh*.8],[q*w*.93,hh],[-q*hw*.9,hh],[-q*hw,hh*.8]],c=[[-q*.46*b,0],[-q*.40*b,.05*b],[q*.34*b,.09*b],[q*.55*b,.17*b],[q*wv,.17*b],[q*(wv+.09*b),0]];
    K.add(m.cut,at(B,S.face([[-q*hw,0],...c,[q*w,0],...o.slice(2)]),0,deck,B.z));K.add(m.dark,at(B,S.side(c,0,-b*.4,false),0,deck,B.z));K.add(m.dark,at(B,S.face(c,[],-b*.4),0,deck,B.z));K.add(m.head,at(B,S.side(o.slice(1),0,L,false),0,deck,B.z));K.add(m.head,at(B,S.face(o,[],0),0,deck,z1));B.lid=hh;B.hh=hh;
    for(let i=0;i<this.W.per;i++){const z=B.z-i*this.pitch-(i?0:b*.55);K.add(m.steel,at(B,pipe([[0,0,0],[0,.03,0],[0,.052,0]],[.0095,.0085,.005],6),q*b*.72,deck+hh,z));for(const u of[-q*.55*b,q*.35*b,q*(w-.08*b)])K.add(m.steel,at(B,cyl(.008,.010,6),u,deck+hh+.004,z-this.pitch*.5))}}
  /* The air goes in from the outside of the block, past the valve that's furthest out. The exhaust valve is next to the bore, and what comes past it turns and goes back between
     the cylinders: out below the intake on a straight engine, and right through the block to the other side on a V or a flat one. A tight V hasn't room for two valves side by side,
     so the exhaust one is behind, and the air drops in through the top of the block */
  sidevalves(B,L){const{K,m,d,b,deck,hw,at,lo}=this,S=Slice,q=-B.e,I_=d.layout==='I',V=d.layout==='V',th=Math.abs(B.th),li=.05*b,v0=V?hw*Math.tan(th):I_?Math.max(.02,lo-b*.18):this.sweep+.012,bot=Math.max(v0,deck-b*(I_?1.25:1.05)),ri=b*.20,re=b*.165,mid_=v=>v*Math.tan(th)-.0004,
      tight=B.tight=V&&(deck-.42*b)*Math.sin(th)-1.38*b*Math.cos(th)<b*.14+.009,lidw=B.lidw=b*(tight?1.0:1.41),ui=q*b*(tight?.76:1.10),ue=q*b*(tight?.76:.71),out=tight?mid_(deck):1.38*b,up=tight?(lidw+out)/2:0;
    B.slim=tight?clamp((out-lidw)/2-.0012,.0085,b*.14+.005):0;const r2=tight?B.slim-.004:b*.135,I={r:t=>lerp(ri*.86,r2,smooth(0,.55,t)),...(tight?{pts:S.curve([ui,deck],[ui,deck-b*.44],[q*up,deck-b*.44],[q*up,deck],14),end:[q*up,0],e:[Math.sin(B.th),Math.cos(B.th)]}:{pts:S.curve([ui,deck],[ui,deck-b*.30],[lerp(ui,q*out,.45),deck-b*.42],[q*out,deck-b*.42],10),end:[q*out,-b*.42]})},hole=l=>[...S.off(l.pts,l.r),...S.off(l.pts,t=>-l.r(t)).reverse()],
      bowl=tight?null:[[ue-q*re*.90,deck],[ue-q*b*.125,deck-b*.10],...S.arc(ue,deck-b*.30,b*.125,q>0?PI:0,q>0?TAU:-PI,8),[ue+q*b*.125,deck-b*.10],[ue+q*re*.90,deck]];
    // where two banks run into each other they're one casting
    const clip=V?l=>{const o=[],f=p=>mid_(p[1])-q*p[0];l.forEach((a,i)=>{const c=l[(i+1)%l.length],x=f(a),y=f(c);if(x>=0)o.push(a);if(x*y<0)o.push([lerp(a[0],c[0],x/(x-y)),lerp(a[1],c[1],x/(x-y))])});return o}:l=>l,
      o=clip([[q*b/2,lo],[q*(b/2+li),lo-.02*b],[q*hw,bot-.1*b],[q*(hw+.02*b),bot],[q*out,bot],[q*out,deck],[q*b/2,deck]]),skin=l=>K.add(m.block,at(B,S.side(clip(l),0,L,false),0,0,B.z));K.add(m.cut,at(B,S.face(o,[hole(I),...(bowl?[bowl]:[])]),0,0,B.z));for(const[h,M]of[[hole(I),m.air],...(bowl?[[bowl,m.burnt]]:[])]){K.add(M,at(B,S.side(h,0,-b*.24),0,0,B.z));K.add(M,at(B,S.face(h,[],-b*.24),0,0,B.z))}
    skin([[q*hw,bot-.1*b],[q*(hw+.02*b),bot],[q*out,bot],[q*out,deck]]);if(tight)K.add(m.block,at(B,S.side([[q*b*.6,deck],[q*out,deck]],0,L,false),0,0,B.z));if(bot>v0)K.add(m.block,at(B,S.side([[q*hw,v0],[q*hw,bot-.1*b]],0,L,false),0,0,B.z));K.add(m.block,at(B,S.face(clip([[q*hw,bot],[q*out,bot],[q*out,deck],[q*hw,deck]]),[],0),0,0,B.z+L));
    B.in={...I,pts:I.pts.map(([u,v])=>[u,v-deck])};B.deep=true;B.ex={pts:tight?[[ue,.12*b],[ue,.02*b]]:[[ue,0],[ue,-.16*b],[ue,-.32*b]],r:()=>b*.125,end:I_?[q*out,-.94*b]:[B.e*hw,-.50*b]};B.I={u:ui,h:0,a:0,r:ri,ax:[0,1]};B.E={u:ue,h:0,a:0,r:re,ax:[0,1]};B.dep=b*.4;B.flat=true;
    const G=new T.Group();G.position.z=B.z;G.rotation.z=-B.th;this.root.add(G);B.G=G;B.cams=[];B.v=[[ui,ri],[ue,re]].map(([u,r],k)=>{const g=new T.Group();g.position.set(u,deck,k?B.tight?-b*.44:.001:-b*.02);g.rotation.z=PI;G.add(g);const v=new T.Group();g.add(v);const J=new Kit(-.05,.2),len=b*1.02;J.add(k?m.dark:m.steel,wheelOf([[0,-.012*b],[r,-.012*b],[r,.012*b],[r*.62,.055*b],[r*.30,.12*b],[.0042,.20*b],[.0042,len]].map(p=>[Math.max(.0001,p[0]),p[1]]),16));J.add(m.steel,cyl(b*.10,.007,12),0,len-.012,0);J.into(v);const c=new T.Mesh(bare(S.coil(b*.085,.003)),m.brass),base=b*.62;c.position.y=base;g.add(c);return{g,v,c,s:{u,h:0,a:0},len,base,free:len-.016-base,lift:Math.min(.011,b*.09)}})}

  /* what it's sitting on: the back of it's bolted to a head that turns, on the same stand as everything else, in three inch */
  stand(z1){const{K,m,low,bell:R}=this,z=z1-.012,w=.076,g=this.ground=Math.min(low-.40,-.62),zp=z-.150,zn=this.nose||this.zf+.20,x=.24;K.add(m.dark,put(cyl(R*.98,.016,26),0,0,0,PI/2),0,0,z);K.add(m.steel,put(cyl(R*.99,.008,40),0,0,0,PI/2),0,0,z-.009);
    // four arms out to the bell housing's bolts
    for(let i=0;i<4;i++){const a=(i+.5)/4*TAU,c=Math.cos(a),s=Math.sin(a),r=R*.70;K.add(m.stand,put(cyl(.013,.030,10),0,0,0,PI/2),c*r,s*r,z-.027);Jig.bolt(K,[c*r,s*r,z-.042],'-z',.0095);K.add(m.stand,bar([c*r,s*r,z-.034],[c*.030,s*.030,z-.060],.026,.014))}
    K.add(m.stand,put(cyl(.052,.014,20),0,0,0,PI/2),0,0,z-.062);K.add(m.steel,put(cyl(.034,.050,18),0,0,0,PI/2),0,0,z-.090);K.add(m.stand,put(cyl(.047,.100,20),0,0,0,PI/2),0,0,zp);const y=Jig.sled(K,{way:'z',a0:zp-.115,a1:zn+w/2,b0:-x,b1:x,g,w,lift:.029,cross:[zp]});Jig.post(K,0,zp,y,-.034,{w,on:['x','-x'],s:.12});Jig.bolt(K,[0,.044,zp],'y',.0110,{h:.014})}

  /* ---------- what moves ---------- */
  moving(){const{d,b,m,W,deck}=this,S=Slice,D=d.fuel==='diesel';this.front=this.banks.map(B=>{const G=B.G,p=new T.Group(),K=new Kit(-.06,.02),R=b*.487,sk=b*.30,up=b*.36;
      // crown at the top, ring grooves, skirt cut away over the pin
      if(D&&d.head!=='idi')K.add(m.pist,wheelOf([[.0001,-.17*b],[.10*b,-.10*b],[.20*b,-.17*b],[.27*b,-.10*b],[.265*b,0],[R*.97,0],[R,-.012*b],[R,-.12*b]],26));else K.add(m.pist,wheelOf([[.0001,-.004*b],[R*.6,-.004*b],[R*.66,0],[R*.97,0],[R,-.012*b],[R,-.10*b]],26));for(let i=0;i<3;i++){const y=-(.115+.055*i)*b;K.add(m.dark,cyl(R*.965,.018*b,26),0,y,0);K.add(m.pist,cyl(R,.034*b,26),0,y-.027*b,0)}for(const s of[1,-1])K.add(m.pist,put(S.solid([...S.arc(0,0,R,-1.02,1.02,10),...S.arc(0,0,R*.86,1.02,-1.02,10)],0,-(sk+.36*b-.26*b)),0,0,0,-PI/2,0,s>0?0:PI),0,-(sk+up)+.005,0);
      K.add(m.steel,put(cyl(b*.115,b*.80,14),0,0,0,PI/2),0,-up,0);K.nooks(.03);K.into(p);G.add(p);
      const rod=new T.Group(),J=new Kit(-.05,.2),L=W.rod,w=b*.20;J.add(m.dark,S.solid([[-w*.62,b*.24],[w*.62,b*.24],[w*.42,L-b*.13],[-w*.42,L-b*.13]],b*.045,-b*.045));J.add(m.steel,S.solid([[-w*.32,b*.30],[w*.32,b*.30],[w*.20,L-b*.17],[-w*.20,L-b*.17]],b*.062,b*.044));J.add(m.dark,S.solid(S.ring(0,L,b*.185,16),b*.10,-b*.10,[S.ring(0,L,b*.12,14)]));J.add(m.dark,S.solid(S.ring(0,0,b*.335,20),b*.105,-b*.105,[S.ring(0,0,b*.245,18)]));for(const s of[1,-1]){J.add(m.dark,chunk(b*.10,b*.30,b*.19,.003),s*b*.335,0,0);J.add(m.steel,cyl(.0055,b*.36,6),s*b*.345,0,0)}J.add(m.brass,put(cyl(b*.250,b*.215,18),0,0,0,PI/2),0,0,-.0005);J.into(rod);G.add(rod);
      // the gas, and the flame
      const gm=new T.MeshBasicMaterial({color:'#9acbd0',transparent:true,opacity:.3,depthWrite:false}),gas=new T.Mesh(raw(new T.CylinderGeometry(b*.482,b*.482,1,26,1,false)),gm);gas.renderOrder=3;G.add(gas);const fm=new T.MeshBasicMaterial({color:'#ffd08a',transparent:true,opacity:0,depthWrite:false}),fl=new T.Mesh(blob(b*.42,1),fm);fl.renderOrder=4;G.add(fl);return{B,p,rod,gas,fl}});
    if(this.rotors){const q=this.rotors,n=q.screw?[4,5]:[3,3],mk=(lobes,out,sharp)=>{const o=[],N=lobes*12;for(let i=0;i<N;i++){const a=i/N*TAU,c=.5+.5*Math.cos(a*lobes),r=lerp(q.R*2*(q.x/q.R)-q.R*.985,q.R*.985,sharp?c**1.3:smooth(0,1,c));o.push([Math.cos(a)*r,Math.sin(a)*r])}return new T.Mesh(bare(S.solid(o,0,-.07,[S.ring(0,0,.008,10)])),this.m.steel)};q.g=[1,-1].map((s,i)=>{const g=mk(n[i],q.R,q.screw);g.position.set(q.cx+s*q.x,q.cy,q.z);this.root.add(g);return g});q.n=n}
    // block-cam engines: the sticks that run up to the rockers
    for(const B of this.banks)for(const r of B.rock||[]){const a=[r.push[0],r.push[1]],low=[r.push[0]*.55-(d.layout==='V'?B.e*b*.55:0),deck*.52],l=Math.hypot(a[0]-low[0],a[1]-low[1]),g=new T.Mesh(bare(cyl(.0042,l,7)),m.steel);g.position.set((a[0]+low[0])/2,(a[1]+low[1])/2,r.k?-b*.15:-b*.02);g.rotation.z=-Math.atan2(a[0]-low[0],a[1]-low[1]);B.G.add(g);r.stick=g;r.sy=g.position.y;r.sx=g.position.x;r.up=[(a[0]-low[0])/l,(a[1]-low[1])/l]}
    this.air();this.turn(0)}

  /* specks of air, fuel and smoke. Each front cylinder has a line in and a line out, and a speck only moves along it when the gas there is moving */
  air(){const{d,b,deck,W}=this,D=d.fuel==='diesel',N=this.per_=46,E=34,list=this.specks=[],geo=new T.OctahedronGeometry(b*.021,0);geo.scale(1,2.3,1);const n=this.banks.length*(N+E+14),I=this.dots=new T.InstancedMesh(raw(geo),new T.MeshBasicMaterial({color:'#ffffff'}),n);I.frustumCulled=false;I.renderOrder=2;this.root.add(I);
    this.lines=this.banks.map((B,q)=>{const inn=[...this.runs[q].slice().reverse()].map(p=>p),c0=this.plenum.C,W2=l=>l.map(([u,v])=>this.P(B,u,deck+v)),I_=W2(B.in.pts).reverse(),O=[...W2(B.ex.pts),...this.outs[q].slice(1)],mk=l=>{let s=0;const a=l.map((p,i)=>{if(i)s+=Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]);return[p[0],p[1],s]});a.len=s;return a};return{in:mk([[c0[0]+(d.layout==='I'?.02:0),c0[1]],...inn,...I_.slice(1)]),out:mk(O),vi:0,ve:0,rin:b*.13,rout:b*.095}});
    let seed=7;const R=()=>{seed=seed*16807%2147483647;return seed/2147483647};this.rnd=R;this.banks.forEach((B,q)=>{for(let i=0;i<N;i++)list.push({q,k:0,s:R(),a:R()*2-1,z:R(),w:.7+.6*R(),fuel:!D&&i%4===0});for(let i=0;i<E;i++)list.push({q,k:1,s:R(),a:R()*2-1,z:R(),w:.7+.6*R()});for(let i=0;i<14;i++)list.push({q,k:2,i,s:0,a:(i/13-.5)*2,z:R(),w:1})});this.hue={air:new T.Color('#9ccfdc'),fuel:new T.Color('#f0a63c'),hot:new T.Color('#ff9a4a'),smoke:new T.Color('#7d6a70'),spray:new T.Color('#ffc261')};this.tmp={M:new T.Matrix4(),Q:new T.Quaternion(),P:V3(),S:V3(),C:new T.Color(),Z:V3(0,0,1)}}
  weather(){}

  /* light up whatever would let go first, and say where it is. lvl: 0 leave it alone, 1 it's close, 2 it breaks. The paint's a copy, because the shop's steel is on everything */
  mark(what,lvl){const h=this.hot;if(h?.what===what&&h.lvl===lvl)return;if(h){for(const[o,m]of h.was)o.material=m;for(const m of h.mats)m.dispose();if(h.skin){this.root.remove(h.skin);h.skin.geometry.dispose()}}this.hot=null;if(!lvl)return;
    const q=this.hot={what,lvl,was:[],mats:[],skin:null},seen=new Map(),paint=m=>{let c=seen.get(m);if(!c){c=m.clone();c.color.lerp(new T.Color(lvl>1?'#c4200c':'#d08a34'),lvl>1?.78:.5);c.emissive.set(lvl>1?'#ff2a08':'#d8842c');seen.set(m,c);q.mats.push(c)}return c},on=g=>g.traverse(o=>{if(o.isMesh){q.was.push([o,o.material]);o.material=paint(o.material)}});
    if(what==='the pistons')this.front.forEach(f=>on(f.p));else if(what==='the rods')this.front.forEach(f=>on(f.rod));else if(what==='the valves')this.banks.forEach(B=>B.v.forEach(x=>on(x.v)));else if(what==='the block')this.root.children.forEach(o=>o.isMesh&&o.material===this.m.block&&on(o));else if(this.rotors)this.rotors.g.forEach(on);
    else if(this.comps?.[0]){this.fans.forEach(on);// one on a belt is part of the same lump as every other alloy thing, so it gets a skin of its own: every triangle that's near enough
      const{c,R}=this.comps[0],p=[],r2=(1.5*R)**2;for(const o of this.root.children){if(!o.isMesh||o.isInstancedMesh||o.material!==this.m.alloy)continue;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes.position.array;for(let i=0;i<a.length;i+=9){const x=(a[i]+a[i+3]+a[i+6])/3-c[0],y=(a[i+1]+a[i+4]+a[i+7])/3-c[1],z=(a[i+2]+a[i+5]+a[i+8])/3-c[2];if(x*x+y*y+z*z<r2)for(let j=0;j<9;j++)p.push(a[i+j])}if(g!==o.geometry)g.dispose()}
      if(p.length){const m=paint(this.m.alloy);m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-2;q.skin=new T.Mesh(bare(tri3(p)),m);this.root.add(q.skin)}}
    this.glow(0)}
  // it breathes, slowly
  glow(t){const h=this.hot;if(h)for(const m of h.mats)m.emissiveIntensity=h.lvl>1?.42+.22*Math.sin(t*3.2):.18}
  // the middle of it, once for each bank. A piston's is where it is on average, so nothing pointing at it bounces
  spots(what){const{b,W,deck}=this,at=(B,u,v,z)=>[...this.P(B,u,v),B.z+z];if(what==='the blower'){const q=this.rotors,c=this.comps?.[0]?.c;return q?[[q.cx,q.cy,q.z]]:c?[c]:[]}
    return this.banks.map(B=>what==='the pistons'?at(B,0,W.rod+b*.12,b*.49):what==='the rods'?at(B,0,W.rod*.5,b*.06):what==='the valves'?at(B,B.v[0].s.u,deck+B.v[0].s.h+(B.flat?-.3*b:B.v[0].len*.55),.01):at(B,B.e*(this.hw-.03*b),deck*.72,.002))}

  /* put everything where it goes with the crank at this angle */
  turn(a){this.crank=a;const{W,b,deck}=this,r=W.r;this.spin.rotation.z=-a*DEG;this.front.forEach(f=>{const B=f.B,c=W.cyl[B.first],q=this.at_(c,a),v=W.rise(q),u=r*Math.sin(q*DEG),w=r*Math.cos(q*DEG);f.p.position.y=v+b*.36;f.rod.position.set(u,w,0);f.rod.rotation.z=Math.atan2(u,v-w);const[li,le]=W.lift(c.j,a);
      B.v.forEach((x,k)=>{const l=(k?le:li)*x.lift;x.v.position.y=-l;x.c.scale.y=Math.max(.004,x.free-l);x.now=l});for(const r of B.rock||[]){const l=(r.k?le:li)*B.v[r.k].lift;r.g.rotation.z=r.dir*-Math.atan(l/r.reach);if(r.stick){r.stick.position.x=r.sx+r.up[0]*l*.7;r.stick.position.y=r.sy+r.up[1]*l*.7}}
      const cy=W.at(c.j,a);for(const m of B.cams||[]){const ctr=m.k?W.cam.ce:W.cam.ci;m.c.rotation.z=m.twin?PI*1.5-m.s.a+(ctr-cy)/2*DEG:PI*1.5+(W.cam.ci-cy)/2*DEG}
      // what's in the cylinder: cool air going in, squeezed, lit, spent
      const crown=v+b*.36,h=Math.max(.001,deck-crown),G=f.gas,M=G.material;G.position.y=crown+h/2;G.scale.y=h;const F=f.fl,D=this.d.fuel==='diesel';let o,col;if(cy<150){const k=cy/150;col=this.mix('#ffc56a','#c4683f',smooth(0,.8,k));o=lerp(.92,.38,smooth(0,1,k))}else if(cy<370){const k=(cy-150)/220;col=this.mix('#c4683f','#6d6068',k);o=lerp(.38,.10,k)}else if(cy<560){const k=(cy-370)/190;col='#8fc3d2';o=lerp(.06,.34,smooth(0,1,k))}else{const k=(cy-560)/160;col=this.mix('#8fc3d2',D?'#b08a90':'#4f8fa6',k);o=lerp(.34,.80,k*k)}M.color.set(col);M.opacity=o;
      const fire=cy>704?(cy-720)/60:cy/60,on=cy>708||cy<46,k=cy>704?(cy-706)/60:(cy+14)/60;F.visible=on;if(on){F.position.set(D?0:0,deck-Math.min(h*.45,b*.12)+(D?0:b*.03),0);F.scale.set(clamp(k*2.2,.12,1.1),clamp(Math.min(k*2.2,h/b*1.2),.08,.8),clamp(k*2.2,.12,1.1));F.material.opacity=.95*(1-smooth(.35,1,k));F.material.color.set(this.mix('#fff2cf','#ff9d3f',smooth(.1,.9,k)))}f.cy=cy;f.crown=crown;f.li=li;f.le=le;f.q=q});
    if(this.rotors){const q=this.rotors;q.g[0].rotation.z=a*DEG*1.35;q.g[1].rotation.z=-a*DEG*1.35*q.n[0]/q.n[1]+PI/q.n[1]}}
  at_(c,a){return((a-this.W.fire[c.j])%360+360)%360}
  mix(a,b,k){return this.tmp.C.set(a).lerp(this.tmp.D??=new T.Color(),0).lerp((this.tmp.E??=new T.Color()).set(b),clamp(k,0,1)).getHex()}

  /* da: degrees of crank since last time. Specks move as far as the piston pulled them */
  step(da){this.turn(this.crank+da);const{d,b,W,dots,tmp:{M,Q,P,S,Z},hue}=this,D=d.fuel==='diesel',port=d.feed==='port',straight=d.feed==='direct'||D;for(const g of this.fans||[])g.rotation.z-=da*DEG*2.7;
    this.front.forEach((f,q)=>{const L=this.lines[q],s=Math.sin(f.q*DEG),pull=f.cy>355&&f.cy<610?Math.max(0,s):0,shove=f.cy>120&&f.cy<375?Math.max(f.cy<200?(1-Math.abs(f.cy-160)/60)*1.5:0,-s*1.15):0,ki=da*b*.0125;L.vi+=((f.li>.03?pull*Math.min(1,f.li*2.2):0)*ki-L.vi)*.55;L.ve+=((f.le>.03?shove*Math.min(1,f.le*2.2):0)*ki*1.25-L.ve)*.45});
    const at=(l,s)=>{let i=1;while(i<l.length-1&&l[i][2]<s)i++;const a=l[i-1],c=l[i],k=clamp((s-a[2])/Math.max(1e-6,c[2]-a[2]),0,1);return[lerp(a[0],c[0],k),lerp(a[1],c[1],k),Math.atan2(c[0]-a[0],c[1]-a[1])]};
    this.specks.forEach((p,i)=>{const f=this.front[p.q],B=f.B,L=this.lines[p.q];let k=0,x=0,y=0,z=0,r=0,c=hue.air;if(p.k<2){const l=p.k?L.out:L.in,v=(p.k?L.ve:L.vi)*p.w,n=l.len;if(p.go==null)p.go=p.s*n;p.go+=v;const past=b*.34;if(p.go>n+(p.k?0:past)){p.go-=n+(p.k?0:past);p.a=this.rnd()*2-1;p.z=this.rnd()}const s=p.go,R=p.k?L.rout:L.rin,e=at(l,Math.min(s,n));r=e[2];x=e[0]+Math.cos(r)*p.a*R*.78;y=e[1]-Math.sin(r)*p.a*R*.78;z=B.z-(.12+.62*p.z)*R*.9;k=Math.min(1,s/(b*.2))*(p.k?Math.min(1,(n-s)/(b*.25)):1);
        if(!p.k){const fuel=p.fuel&&!straight&&(port?s>n*.52:true);c=fuel?hue.fuel:hue.air;if(port&&p.fuel&&s<n*.52)k=0;if(straight&&p.fuel)c=hue.air;if(s>n){// round the edge of the valve and into the cylinder
            const u=(s-n)/past,sd=p.a<0?-1:1,ax=[B.I.ax[0]*Math.cos(B.th)+B.I.ax[1]*Math.sin(B.th),-B.I.ax[0]*Math.sin(B.th)+B.I.ax[1]*Math.cos(B.th)],o=B.flat?1:-1;x=e[0]+ax[0]*o*u*b*.26+ax[1]*sd*B.I.r*(.75+.5*u);y=e[1]+ax[1]*o*u*b*.26-ax[0]*sd*B.I.r*(.75+.5*u);z=B.z-.1*b*p.z+b*.02;k*=1-u;if(f.li<.03)k=0}}
        else{c=tmpC(this,hue.hot,hue.smoke,s/n);if(L.ve<1e-5&&s<b*.3)k*=.3}}
      else{// fuel sprayed straight in
        const o=D?[704,748]:[430,520],q=f.cy>=o[0]?f.cy:f.cy+720,u=(q-o[0])/(o[1]-o[0]);if(straight&&u>=0&&u<=1&&B.tip){const t=clamp(u*1.5-p.z*.45,0,1),an=D?p.a*1.12:(-B.e*-1.05)+p.a*.32,len=b*(D?.36:.62)*t,g=this.P(B,B.tip[0]+Math.sin(an)*len,B.tip[1]-Math.cos(an)*len*(D?.32:.8));x=g[0];y=g[1];z=B.z+.004+b*.05*p.z;r=an+PI+B.th;k=t>0&&t<1?1-t*.6:0;c=hue.spray}}
      if(!Number.isFinite(x+y+z))k=0;P.set(x,y,z);Q.setFromAxisAngle(Z,-r);const h=Math.max(0,k)*(p.k===2?.8:1);S.set(h,h,h);dots.setMatrixAt(i,M.compose(P,Q,S));dots.setColorAt(i,c)});dots.instanceMatrix.needsUpdate=true;if(dots.instanceColor)dots.instanceColor.needsUpdate=true}
}
const tmpC=(e,a,b,k)=>(e.tmp.F??=new T.Color()).copy(a).lerp(b,clamp(k*1.15,0,1));
if(typeof module!=='undefined')module.exports={Works};
