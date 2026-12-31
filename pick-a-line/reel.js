/* What you watch while something loads: an electric XJ, as few flat pieces as it takes, driving along a lake at the end of the day with a drone alongside.
   It's the same evening as the opening (overlook.js), drawn from a few hundred numbers, so there's nothing to download and nothing to wait for. It draws on its own
   thread wherever the phone allows that, so loading can't make it stutter, and it goes for as long as the loading does. Nothing here knows about the game.

   FILM is the whole film. It gets turned into text and handed to that other thread, so it can't use anything from outside itself */
const FILM=(cv,sent)=>{
  const g=cv.getContext('2d',{alpha:false}),{sin,cos,hypot,atan2,max,min,floor,PI,sqrt,abs,tan,exp,round}=Math,TAU=PI*2,mix=(a,b,k)=>a+(b-a)*k,sat=v=>v<0?0:v>1?1:v,ease=v=>v*v*(3-2*v),ramp=(a,b,v)=>ease(sat((v-a)/(b-a))),IN=.0254;
  let W=1,H=1,D=1,tall=false,t=0,last=0,on=false,id=0;
  const next=f=>typeof requestAnimationFrame==='function'?requestAnimationFrame(f):setTimeout(()=>f(performance.now()),16);
  const hash=(x,z)=>{let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},
  noise=(x,z)=>{const i=floor(x),j=floor(z),a=ease(x-i),b=ease(z-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};

  /* ---------- paint ----------
     The game's own palette, seen at the end of the day: a low sun over the lake, off to the left. Everything's flat facets, one color each */
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),css=(c,a)=>a==null?`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`:`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`,blend=(a,b,k)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*k),dim=(c,k)=>[0,1,2].map(i=>min(255,c[i]*k));
  const C_={slate:hex('#354F68'),forest:hex('#496653'),moss:hex('#788B63'),sand:hex('#C2A477'),earth:hex('#8C694F'),rust:hex('#B96D48'),sage:hex('#98A985'),dry:hex('#D1A875'),gold:hex('#D99A5C'),mauve:hex('#887987'),stone:hex('#B6A99B'),taupe:hex('#9A8978'),dirt:hex('#706253'),pine:hex('#45534E'),ivory:hex('#E5D7C1'),coal:hex('#414548'),amber:hex('#F0BC59'),red:hex('#B84F45'),deep:hex('#365A7C'),violet:hex('#796E83')};
  const SUN=[-.60,.42,.68],KEY=[.92,.66,.50],SKY=[.80,.76,.86],LOW=[.60,.51,.50];{const l=hypot(...SUN);for(let i=0;i<3;i++)SUN[i]/=l}
  const lit=(c,x,y,z,k=1)=>{const s=max(0,x*SUN[0]+y*SUN[1]+z*SUN[2]),u=.5+.5*y;return[0,1,2].map(i=>min(255,c[i]*k*(LOW[i]*(1-u)+SKY[i]*u+KEY[i]*s)))};

  /* ---------- ground ----------
     x is the way it drives, z is away from the camera, out over the lake. It's worked out on the same triangles it's drawn with, so a tire sits on what you see */
  const LAKE=-2.5,GAP=74,camp=k=>[k*GAP+14+22*hash(k,71),6.1+.9*hash(k,72)],nearest=x=>{let b=null,d=1e9;for(let k=floor(x/GAP)-1;k<=floor(x/GAP)+1;k++){const c=camp(k),e=abs(c[0]-x);if(e<d){d=e;b=c}}return b};
  const roll=(x,z)=>1.5*noise(x*.034,z*.03+7)+.5*noise(x*.11+9,z*.10)-.9,land=(x,z)=>{let y=roll(x,z)+.16*noise(x*.6,z*.6+40);
    // rock on the trail: mostly under one side at a time, so the axles have something to do
    const l=sat(1-abs(z)/3.4),r=noise(x*.42+3,z*.7+90);y+=l*max(0,r-.46)*1.35;const q=((x+hash(floor(x/21),5)*7)%21+21)%21;y+=l*.24*sat((q-3)/1.2)*sat((13-q)/7);
    {const c=nearest(x),d=hypot(x-c[0],z-c[1]);if(d<5.4)y=mix(roll(c[0],c[1])+.1,y,ramp(2.4,5.4,d))}
    // it falls away to the water, further out in some places than others
    const e=8.6+4.4*noise(x*.05+40,3)+1.4*noise(x*.21,8),o=z-e;if(o>-2.4)y-=.055*(o+2.4)*(o+2.4)+.16*(o+2.4);if(z<-2)y-=.035*(z+2)*(z+2)*sat(1-(-z-2)/16)+.02*(-2-z);return y};
  const S=1.5,DZ=1.25,J0=-13,J1=17,NJ=J1-J0+1,TAG=new Float64Array(256*NJ).fill(NaN),PX=new Float32Array(256*NJ),PY=new Float32Array(256*NJ),PZ=new Float32Array(256*NJ),INK=new Array(512*NJ),KIND=new Int8Array(512*NJ),GROW=new Array(512*NJ);
  const spot=(i,j)=>{const k=(i&255)+256*(j-J0);if(TAG[k]!==i){TAG[k]=i;const x=(i+(j&1)*.5+.46*(hash(i,j*7+1)-.5))*S,z=(j+.5*(hash(i*3+5,j)-.5))*DZ;PX[k]=x;PZ[k]=z;PY[k]=land(x,z);INK[2*k]=INK[2*k+1]=null}return k};
  // the two triangles that hang off a point, between its row and the next one out
  const T1=[0,0,0],tri=(i,j,s)=>{if(j&1){T1[0]=spot(i,j);T1[1]=s?spot(i,j+1):spot(i+1,j);T1[2]=spot(i+1,j+1)}else{T1[0]=s?spot(i+1,j):spot(i,j);T1[1]=s?spot(i,j+1):spot(i+1,j);T1[2]=s?spot(i+1,j+1):spot(i,j+1)}return T1};
  const lay=(x,z)=>{const jj=floor(z/DZ);for(const j of[jj,jj-1,jj+1]){if(j<J0||j>=J1)continue;const i0=floor(x/S-(j&1)*.5);for(let i=i0-1;i<=i0+1;i++)for(let s=0;s<2;s++){const[a,b,c]=tri(i,j,s),ax=PX[a],az=PZ[a],e=PX[b]-ax,f=PZ[b]-az,g_=PX[c]-ax,h=PZ[c]-az,q=e*h-g_*f,u=((x-ax)*h-g_*(z-az))/q,v=(e*(z-az)-(x-ax)*f)/q;if(u>=-1e-4&&v>=-1e-4&&u+v<=1.0002)return PY[a]+u*(PY[b]-PY[a])+v*(PY[c]-PY[a])}}return land(x,z)};
  // what a facet's made of, and what grows on it. Worked out once, when it first comes into view
  const facet=(i,j,s)=>{const[a,b,c]=tri(i,j,s),k=2*((i&255)+256*(j-J0))+s;if(INK[k])return k;const x=(PX[a]+PX[b]+PX[c])/3,y=(PY[a]+PY[b]+PY[c])/3,z=(PZ[a]+PZ[b]+PZ[c])/3;let e=PX[b]-PX[a],f=PY[b]-PY[a],h=PZ[b]-PZ[a],p=PX[c]-PX[a],q=PY[c]-PY[a],r=PZ[c]-PZ[a],nx=f*r-h*q,ny=h*p-e*r,nz=e*q-f*p;const l=hypot(nx,ny,nz)*(ny<0?-1:1);nx/=l;ny/=l;nz/=l;
    const o=hash(i*2+s,j+50),way=abs(z+.35*sin(x*.21)),n=noise(x*.13+5,z*.17)+.35*(o-.5),wet=y-LAKE;let m,kind=0;if(way<1.75){m=blend(blend(C_.earth,C_.dirt,.25+.6*o),C_.sage,.24);if(way>1.2&&o>.5)m=blend(m,C_.moss,.35)}else if(wet<.75){m=blend(C_.stone,C_.taupe,o);kind=0}else if(ny<.80||n>.74){m=blend(C_.taupe,C_.dirt,.2+.6*o)}else if(n<.30){m=blend(blend(C_.earth,C_.dry,.25+.3*o),C_.sage,.46);kind=2}else{m=blend(blend(C_.moss,C_.forest,.1+.5*o),C_.taupe,.18+.25*hash(i+9,j*2+s));kind=1}
    let v=lit(m,nx,ny,nz,.92+.16*o);if(z<-2)v=blend(v,hex('#33374a'),.62*ramp(-2,-12,z));{const cc=nearest(x),d=hypot(x-cc[0],z-cc[1],.5),w=1.5/(1+d*d*.42);v=[0,1,2].map(q=>min(255,v[q]+m[q]*[1.25,.56,.16][q]*w))}
    INK[k]=css(v);KIND[k]=kind;const G=[];if(kind&&hypot(x-nearest(x)[0],z-nearest(x)[1])>1.9)for(let q=0,N=(kind===2?3.4:2.4)*(z<-4?1.2:1);q<N;q++){if(hash(i*5+q,j*3+s+9)<.34)continue;let u=hash(i+q*7,j+s*3+1),w=hash(i*2+q,j*5+s);if(u+w>1){u=1-u;w=1-w}G.push([PX[a]+u*(PX[b]-PX[a])+w*(PX[c]-PX[a]),PY[a]+u*(PY[b]-PY[a])+w*(PY[c]-PY[a]),PZ[a]+u*(PZ[b]-PZ[a])+w*(PZ[c]-PZ[a]),.20+.32*hash(q+i,j+77),floor(hash(q+3*i,j+s)*(kind===2?2.4:3.4)),hash(i,q*9+j)])}GROW[k]=G;return k};

  /* ---------- the drone ---------- */
  const C=[0,0,0],R=[1,0,0],U=[0,1,0],F=[0,0,1];let Z=1,ox=0,oy=0,turn=0,half=.5,horizon=0,wide=0;const P=[0,0,0];
  const X=(x,y,z)=>{const a=x-C[0],b=y-C[1],c=z-C[2],d=a*F[0]+b*F[1]+c*F[2];P[2]=d;const k=Z/(d<.3?.3:d);P[0]=ox+(a*R[0]+b*R[1]+c*R[2])*k;P[1]=oy-(a*U[0]+b*U[1]+c*U[2])*k;return P};
  const poly=l=>{for(let i=0;i<l.length;i++)i?g.lineTo(l[i][0],l[i][1]):g.moveTo(l[i][0],l[i][1]);g.closePath()},fill=(l,c)=>{g.beginPath();poly(l);g.fillStyle=c;g.fill()};
  const dots={},glow=(x,y,r,c,a,sq=1)=>{if(r<1||x<-r||x>W+r||y<-r||y>H+r)return;let q=dots[c];if(!q){q=dots[c]=sheet(96,96);const k=q.getContext('2d'),m=k.createRadialGradient(48,48,0,48,48,48);for(const[o,v]of[[0,1],[.18,.60],[.35,.32],[.6,.10],[.8,.025],[1,0]])m.addColorStop(o,css(c,v));k.fillStyle=m;k.fillRect(0,0,96,96)}
    g.globalCompositeOperation='lighter';g.globalAlpha=min(1,a);g.drawImage(q,x-r,y-r*sq,2*r,2*r*sq);g.globalAlpha=1;g.globalCompositeOperation='source-over'};

  const SWAY=[.04,.50];
  /* ---------- everything past the lake ----------
     Painted once. The sky with its mountains is one picture, the same thing upside down in the water is another, and the far shore slides along between them */
  const AZ=1.7,AIR=hex('#d9a49b'),SX=-.285,SY=.132,FAR=560,wrap=v=>((v%AZ)+AZ)%AZ,sheet=(w,h)=>{w=Math.ceil(w);h=Math.ceil(h);if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};let back=null,lake=null,bank=null,az0=0,up=0;
  // a mountain: a lit side and a shaded side that meet in a crooked ridge, snow wherever it's high enough
  const peak=(put,az,h,w,seed,warm,cool,snow,at,rows)=>{const n=rows,L=[],M=[],N=[],r=(a,b)=>hash(seed*31+a,b);for(let i=0;i<=n;i++){const k=i/n,y=h*(1-k**.92)-(i===n?.004:0);L.push([az-w*(k**.95)*(1+(i&&i<n?.34*(r(i,1)-.5):0)),y*(1+(i&&i<n?.12*(r(i,2)-.5):0))]);M.push([az+w*(.16*k+(i&&i<n?.30*(r(i,3)-.5)*k**.5:0)),y*(1-(i&&i<n?.10*r(i,4):0))]);N.push([az+w*1.08*(k**.95)*(1+(i&&i<n?.34*(r(i,5)-.5):0)),y*(1+(i&&i<n?.12*(r(i,6)-.5):0))])}
    const q=(a,b,c,base,s)=>{const y=(a[1]+b[1]+c[1])/3,sn=snow&&y>at+.35*at*(r(floor(y*900),7)-.5),k=.90+.22*r(floor(a[0]*911+b[1]*7919),s);put([a,b,c],css(dim(sn?(base===warm?snow[0]:snow[1]):base,k)))};
    for(let i=0;i<n;i++){const m1=[(L[i][0]+M[i][0])/2,(L[i][1]+M[i][1])/2+.004*(r(i,8)-.5)],m2=[(L[i+1][0]+M[i+1][0])/2,(L[i+1][1]+M[i+1][1])/2],p1=[(N[i][0]+M[i][0])/2,(N[i][1]+M[i][1])/2],p2=[(N[i+1][0]+M[i+1][0])/2,(N[i+1][1]+M[i+1][1])/2];
      if(!i){q(L[0],L[1],m2,warm,1);q(L[0],m2,M[1],warm,2);q(M[0],M[1],p2,cool,3);q(M[0],p2,N[1],cool,4)}else{q(L[i],L[i+1],m1,warm,1);q(m1,L[i+1],m2,warm,2);q(m1,m2,M[i],warm,3);q(M[i],m2,M[i+1],warm,4);q(M[i],M[i+1],p1,cool,5);q(p1,M[i+1],p2,cool,6);q(p1,p2,N[i],cool,7);q(N[i],p2,N[i+1],cool,8)}}};
  const range=put=>{const w=hex('#cf9f95'),c=hex('#a5868f'),s=[hex('#f8d8c2'),hex('#c2a3ac')];for(const[a,h,b]of[[-1.12,.125,.20],[-.90,.100,.16],[-.72,.128,.18],[-.47,.104,.16],[-.10,.112,.17],[.12,.092,.15],[.36,.120,.18],[.62,.128,.20]])peak(put,a,h,b,floor(a*97)+300,blend(w,AIR,.30),blend(c,AIR,.26),s.map(v=>blend(v,AIR,.12)),.074,4);for(const[a,h,b]of[[-1.02,.092,.15],[-.61,.146,.18],[-.28,.152,.175],[.02,.088,.13],[.235,.142,.18],[.52,.100,.15]])peak(put,a,h,b,floor(a*131)+300,w,c,s,.084,5);
    const hw=hex('#a97f80'),hc=hex('#7f6b7d');for(let i=0;i<11;i++){const a=-1.2+(i+.6*hash(i,301))*.178,h=.036+.046*hash(i,302);peak(put,a,h,.14+.08*hash(i,303),i+400,blend(hw,AIR,.12*hash(i,304)),blend(hc,AIR,.10*hash(i,305)),null,1,4)}
    for(let i=0;i<300;i++){const a=-1.2+hash(i,311)*1.95,y=.004+.020*hash(i,312),h=.0052+.004*hash(i,313);put([[a-h*.24,y],[a,y+h],[a+h*.24,y]],css(blend(hc,C_.slate,.20+.12*hash(i,314))))}};
  const facets=(q,X_,Y_)=>(l,k)=>{q.beginPath();l.forEach((p,i)=>i?q.lineTo(X_(p[0]),Y_(p[1])):q.moveTo(X_(p[0]),Y_(p[1])));q.closePath();q.fillStyle=k;q.fill();q.strokeStyle=k;q.lineWidth=.7;q.stroke()};
  const backdrop=()=>{az0=-SWAY[1]-ox/Z-.03;const w=(SWAY[1]-SWAY[0]+.06)*Z+W,h=up=Math.ceil((tall?.52:.38)*Z),dn=Math.ceil(.02*Z),x=a=>(a-az0)*Z;
    {back=sheet(w,h+dn);const q=back.getContext('2d',{alpha:false}),y=e=>h-e*Z,k=q.createLinearGradient(0,y(.60),0,h);for(const[a,c]of[[0,'#4f6496'],[.32,'#7f7dab'],[.58,'#b591b3'],[.78,'#e3a5a6'],[.92,'#fab592'],[1,'#ffc79a']])k.addColorStop(a,c);q.fillStyle=k;q.fillRect(0,0,w,h+dn);
      const sx=x(SX),sy=y(SY);for(const[r,c,v]of[[.50,'#ffbf8a',.80],[.16,'#ffdca6',.75]]){const m=q.createRadialGradient(sx,sy,0,sx,sy,r*Z),e=hex(c);m.addColorStop(0,css(e,v));m.addColorStop(.35,css(e,v*.36));m.addColorStop(.7,css(e,v*.07));m.addColorStop(1,css(e,0));q.fillStyle=m;q.fillRect(0,0,w,h+dn)}
      const put=facets(q,x,y),disc=[];for(let i=0;i<24;i++)disc.push([SX+cos(i/24*TAU)*.0325,SY+sin(i/24*TAU)*.0325]);
      // long thin clouds, some behind the sun and some across it
      for(let i=0;i<17;i++){if(i===11)put(disc,'#ffe4ba');const a=-1.15+1.9*((i*.618+.23)%1),e=.120+.42*(i/17)**1.25+.012*hash(i,803),l=.10+.17*hash(i,804),b=.0042+.0062*hash(i,805),p=[],n=7;for(let k=0;k<=n;k++)p.push([a+(k/n*2-1)*l,e+b*(k%n?.35+.95*hash(i*9+k,806):0)]);for(let k=n-1;k>0;k--)p.push([a+(k/n*2-1)*l*.94+.02*l,e-b*(.2+.40*hash(i*9+k,807))]);const f=sat((e-.13)/.34);put(p,css(blend(hex('#ffc9a4'),hex('#b893bd'),f),.42));put([p[1],p[2],p[3],p[4],p[5],[a+.2*l,e+b*.05]],css(blend(hex('#ffe0ba'),hex('#cfa6c2'),f),.30))}
      range(put)}
    {// the lake. Whatever's up there, upside down, darker toward you
      const d=.27*Z,q=(lake=sheet(w,d)).getContext('2d',{alpha:false}),k=q.createLinearGradient(0,0,0,d);for(const[a,c]of[[0,'#eeb096'],[.18,'#cf9c9d'],[.48,'#93839f'],[1,'#50668c']])k.addColorStop(a,c);q.fillStyle=k;q.fillRect(0,0,w,d+1);q.save();q.globalAlpha=.52;q.scale(1,-1);q.drawImage(back,0,0,w,h,0,-h,w,h);q.restore();const m=q.createLinearGradient(0,0,0,d);for(const[a,c]of[[0,'rgba(238,176,150,.10)'],[.30,'rgba(190,150,160,.12)'],[.62,'rgba(120,112,150,.42)'],[1,'rgba(80,102,140,.75)']])m.addColorStop(a,c);q.fillStyle=m;q.fillRect(0,0,w,d+1)}
    {const w=round(AZ*Z),h=Math.ceil(.050*Z);bank=[sheet(w,h),sheet(w,h),w,h];const q=bank[0].getContext('2d'),put=(l,c)=>{for(const o of[-AZ,0,AZ])if(l.some(p=>p[0]+o>0)&&l.some(p=>p[0]+o<AZ))facets(q,a=>(a+o)*Z,e=>h-e*Z)(l,c)},wm=hex('#7e6c70'),cl=hex('#5d5b6c');
      for(let i=0;i<13;i++){const a=(i+.7*hash(i,501))*AZ/13;peak(put,a,.010+.018*hash(i,502)*(hash(i,506)<.3?1.6:1),.10+.07*hash(i,503),i+600,wm,cl,null,1,3)}
      const l=[];for(let i=0;i<230;i++){const a=hash(i,511)*AZ,k=noise(a/AZ*13,4);if(k<.36)continue;l.push([a,.0006+.016*hash(i,512)*k,(.0085+.0105*hash(i,513))*(.7+.6*k),i])}l.sort((a,b)=>b[1]-a[1]);
      for(const[a,y,k,i]of l){const sh=blend(hex('#4a5163'),AIR,.06+y*7),wr=blend(hex('#776468'),AIR,.05+y*7),v=k*(.20+.07*hash(i,514));for(let j=0;j<2;j++){const b=y+k*(.06+.36*j),e=y+k*(j?1:.70),z=v*(1-.36*j);put([[a-z,b],[a,e],[a+z*.1,b-k*.03]],css(wr));put([[a+z*.1,b-k*.03],[a,e],[a+z,b]],css(sh))}}
      put([[-.1,-.01],[-.1,.0014],[AZ+.1,.0014],[AZ+.1,-.01]],css(hex('#c9a094')));
      // mist lying on the water
      const m=q.createLinearGradient(0,h,0,h-.024*Z);m.addColorStop(0,'rgba(244,190,164,.60)');m.addColorStop(.4,'rgba(240,184,164,.24)');m.addColorStop(1,'rgba(236,180,162,0)');q.globalCompositeOperation='source-atop';q.fillStyle=m;q.fillRect(0,0,w,h);
      const f=bank[1].getContext('2d');f.globalAlpha=.55;f.scale(1,-1);f.drawImage(bank[0],0,-h)}};
  const level=far=>oy-(horizon-(C[1]-LAKE)/far)*Z;
  const sky=()=>{const h=oy-horizon*Z,far=level(FAR),x0=ox-(turn-az0)*Z,sx=ox+(SX-turn)*Z,d=lake.height;
    g.drawImage(back,x0,h-up);g.drawImage(lake,x0,far-1);if(far+d<H*.9){g.fillStyle='#50668c';g.fillRect(0,far+d-2,W,H-far-d+2)}birds(h);
    for(const i of[0,1]){const u=wrap(turn+C[0]/FAR+.5)*Z-ox,w=bank[2];for(let x=((-u)%w+w)%w-w;x<W;x+=w)g.drawImage(bank[i],x,i?far:far-bank[3]+1)}
    // the sun's path across the water, broken up by the ripples
    for(let b=0;b<4;b++){g.beginPath();for(let i=0;i<22;i++){const f=(b+hash(i+b*40,901))/4,e=f**1.7,y=far+(.0010+.150*e)*Z,c=hash(i+b*40,902)-.5,sp=.016+.080*e,x=sx+c*2.2*sp*Z*(1+.8*abs(c)),k=.5+.5*sin(t*(1.1+1.9*hash(i+b*40,903))+i*2.4),l=(.005+.026*e+.010*hash(i,904))*Z*k*(1-abs(c)),q=(.0005+.0015*e)*Z*k;if(l<1)continue;g.moveTo(x-l,y);g.lineTo(x-l*.1,y-q);g.lineTo(x+l,y);g.lineTo(x+l*.1,y+q);g.closePath()}g.fillStyle='rgba(255,228,182,.80)';g.fill()}
    for(let b=0;b<6;b++){g.beginPath();for(let i=b;i<24;i+=6){const f=((i>>1)+hash(i,911))/12,e=f**1.5,m=i&1,y=far+(.004+.19*e)*Z,x=((hash(i,912)*1.6-turn*.9-C[0]/(30+300*(1-e)))%1.6+1.6)%1.6*Z-.3*Z,l=(.02+.11*e*(.4+hash(i,913)))*Z*(.7+.3*sin(t*.5+i)),q=(.0006+.0028*e)*Z;g.moveTo(x-l,y);g.lineTo(x-l*.2,y-q);g.lineTo(x+l,y);g.lineTo(x+l*.1,y+q);g.closePath()}g.fillStyle=b&1?'rgba(62,74,112,.20)':'rgba(255,214,186,.24)';g.fill()}};
  const birds=h=>{const a=(t*.011+.5)%1.7-1.05-turn,x0=ox+a*Z,y0=h-(.215+.012*sin(t*.2))*Z,u=.0042*Z;if(x0<-90*D||x0>W+90*D)return;g.beginPath();for(let i=0;i<9;i++){const r=Math.ceil(i/2),q=i%2?1:-1,x=x0-r*u*2.7-u*hash(i,1),y=y0+q*r*u*.95,f=sin(t*7+i*1.7)*.8;g.moveTo(x+u*.8,y);g.lineTo(x-u*.2,y-u*.12);g.lineTo(x-u*.7,y-u*1.25*f);g.lineTo(x-u*.55,y+u*.05);g.lineTo(x-u*.25,y-u*.9*f);g.lineTo(x-u*.55,y+u*.14);g.closePath()}g.fillStyle='rgba(92,78,110,.9)';g.fill()};

  /* ---------- the truck ----------
     Inches, from the front axle: x forward, y up from the bottom of the doors, z out to the side you see. An electric Cherokee on forties */
  const WB=106,TR=34.5,RT=20,TW=6.75,sill=26.3,side=34.5,top=29.2;
  const M=[1,0,0,0,1,0,0,0,1],O=[0,0,0];  // body: which way it's turned, and where the front axle would be with no springs
  const Q=[0,0,0],V=(x,y,z)=>{x=(x+WB/2)*IN;y=(y+sill)*IN;z=-z*IN;return X(Q[0]=O[0]+M[0]*x+M[1]*y+M[2]*z,Q[1]=O[1]+M[3]*x+M[4]*y+M[5]*z,Q[2]=O[2]+M[6]*x+M[7]*y+M[8]*z)};
  // which way a face points once the truck's leaning, whether you can see it, and what the light does to it
  const nrm=n=>{const[a,b,c]=n,l=hypot(a,b,c);return[(M[0]*a+M[1]*b-M[2]*c)/l,(M[3]*a+M[4]*b-M[5]*c)/l,(M[6]*a+M[7]*b-M[8]*c)/l]};
  const seen=(p,n)=>{V(...p);const m=nrm(n);return(C[0]-Q[0])*m[0]+(C[1]-Q[1])*m[1]+(C[2]-Q[2])*m[2]>0};
  const out=y=>y<=24.5?side:mix(side,top,(y-24.5)/21.3),path=l=>l.map(p=>{const s=V(p[0],p[1],p[2]);return[s[0],s[1]]});
  const paint=hex('#55809f'),trim=hex('#504c4c'),steel=hex('#6b6663'),glassy=hex('#465468'),rubber=hex('#5a4b43'),FIRE=[0,0];
  let heat=0;  // how much of a campfire it's getting
  const shade=(c,n,k=1)=>{const m=nrm(n),v=lit(c,m[0],m[1],m[2],k);if(heat>.01){const w=heat*max(0,m[2]*.8+.25+abs(m[0])*.3);for(let i=0;i<3;i++)v[i]=min(255,v[i]+c[i]*[1.3,.6,.2][i]*w)}return v};
  const panel=(l,n,c,k=1,a)=>{if(!seen(l[0],n))return false;fill(path(l),a?a:css(shade(c,n,k)));return true};
  const line=(ls,c,w=1)=>{g.beginPath();for(const l of ls){const p=path(l);p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]))}g.lineWidth=w*D;g.strokeStyle=c;g.stroke()};
  const on_=(l,s,o=0)=>l.map(([x,y])=>[x,y,s*(out(y)+o)]);
  const box=(x0,x1,y0,y1,z0,z1,c,k=1)=>{const f=(n,...l)=>panel(l,n,c,k),a=[x0,y0,z0],b=[x1,y0,z0],q=[x1,y1,z0],d=[x0,y1,z0],e=[x0,y0,z1],h=[x1,y0,z1],i=[x1,y1,z1],j=[x0,y1,z1];f([0,-1,0],a,b,h,e);f([-1,0,0],a,d,j,e);f([1,0,0],b,q,i,h);f([0,1,0],d,q,i,j);f([0,0,1],e,h,i,j)};
  const arch=(c,o=0)=>[[c-24-o,-(o?1:0)],[c-17-o*.7,19.5+o],[c+17+o*.7,19.5+o],[c+23.5+o,-(o?1:0)]];
  const wheels=[{x:0,s:1},{x:0,s:-1},{x:-WB,s:1},{x:-WB,s:-1}].map(w=>({...w,y:0})),ax=[{y:0,r:0},{y:0,r:0}],B={x:0,y:0,vy:0,p:0,vp:0,r:0,vr:0,go:3,spin:0,steer:0,yaw:0};
  // where the tire would sit on the ground under it, feeling out over its whole footprint
  const rest=(x,z)=>{const r=RT*IN;let h=-1e9;for(let i=-4;i<=4;i++){const d=i/4.5*r,c=sqrt(r*r-d*d);for(const o of[-.13,.13])h=max(h,lay(x+d,z+o)+c)}return h};
  const drive=dt=>{const wb=WB*IN,tr=TR*IN;B.steer=.10*sin(t*.41)+.05*sin(t*.93+1);B.yaw=.05*sin(t*.41-.9);B.go+=((2.9-2.6*(B.p>0?B.p:B.p*.5)*2.2)-B.go)*min(1,dt*1.6);B.x+=B.go*dt;B.spin+=B.go*dt/(RT*IN);
    for(const w of wheels){const q=rest(B.x+w.x*IN,-w.s*tr);w.y+=(q-w.y)*(w.set?1-exp(-dt*24):1);w.set=1}
    for(const i of[0,1]){const a=wheels[i*2],b=wheels[i*2+1];ax[i].y=(a.y+b.y)/2;ax[i].r=atan2(a.y-b.y,2*tr)}
    const y=(ax[0].y+ax[1].y)/2,p=atan2(ax[0].y-ax[1].y,wb),r=(ax[0].r+ax[1].r)*.46,k=62,c=5.6;if(!B.set){B.y=y;B.p=p;B.r=r;B.set=1}
    B.vy+=((y-B.y)*k-B.vy*c)*dt;B.y+=B.vy*dt;B.vp+=((p-B.p)*k-B.vp*c)*dt;B.p+=B.vp*dt;B.vr+=((r-B.r)*k*.8-B.vr*c)*dt;B.r+=B.vr*dt;
    // body: yaw, then nose up, then lean
    const cy=cos(B.yaw),sy=sin(B.yaw),cp=cos(B.p),sp=sin(B.p),cr=cos(B.r),sr=sin(B.r);
    M[0]=cp*cy;M[3]=sp;M[6]=cp*sy;M[1]=-sp*cr*cy+sr*sy;M[4]=cp*cr;M[7]=-sp*cr*sy-sr*cy;M[2]=-sp*sr*cy-cr*sy;M[5]=cp*sr;M[8]=-sp*sr*sy+cr*cy;
    const mx=B.x-WB/2*IN;O[0]=mx-M[1]*20*IN;O[1]=B.y-M[4]*20*IN;O[2]=-M[7]*20*IN};

  /* one tire: ten flat sides, a rim, a hub. It leans with the axle and turns with the steering */
  const TEN=10;
  const tire=(w,i)=>{const A=ax[i>>1],st=(i<2?B.steer:0)+B.yaw,cr=cos(A.r),sr=sin(A.r),n=[-sin(st)*cr,sr,-cos(st)*cr],e=[cos(st),0,sin(st)],mx=B.x-WB/2*IN,lx=(w.x+WB/2)*IN;
    // n points out toward the camera on the near side
    const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],up=f[1]<0?-1:1;for(const k of[0,1,2])f[k]*=up;
    const z=w.s*TR*IN,c=[mx+lx*cos(B.yaw)+n[0]*z,A.y+n[1]*z,lx*sin(B.yaw)+n[2]*z],see=(C[0]-c[0])*n[0]+(C[1]-c[1])*n[1]+(C[2]-c[2])*n[2]>0?1:-1,near=c.map((v,k)=>v+n[k]*TW*IN*see),back=c.map((v,k)=>v-n[k]*TW*IN*see),r=RT*IN*1.03;
    const ring=(o,k,m,q0)=>{const l=[];for(let j=0;j<m;j++){const q=q0+j/m*TAU,a=cos(q)*r*k,b=sin(q)*r*k,s=X(o[0]+e[0]*a+f[0]*b,o[1]+e[1]*a+f[1]*b,o[2]+e[2]*a+f[2]*b);l.push([s[0],s[1]])}return l},a=ring(near,1,TEN,-B.spin),b=ring(back,1,TEN,-B.spin);
    const mid=l=>[l.reduce((s,p)=>s+p[0],0)/TEN,l.reduce((s,p)=>s+p[1],0)/TEN],[cx,cy]=mid(a),[bx,by]=mid(b),dx=bx-cx,dy=by-cy;
    // the tread, in the light: bright over the top, dark underneath
    for(let j=0;j<TEN;j++){const k=(j+1)%TEN,X_=(a[j][0]+a[k][0])/2-cx,Y_=(a[j][1]+a[k][1])/2-cy;if(X_*dx+Y_*dy<-.02*hypot(dx,dy)*hypot(X_,Y_))continue;const v=(j+.5)/TEN*TAU-B.spin,u=sin(v),h=cos(v);fill([a[j],a[k],b[k],b[j]],css(lit(rubber,e[0]*h+f[0]*u,f[1]*u,e[2]*h+f[2]*u,j&1?1:.88)))}
    const m=[n[0]*see,n[1]*see,n[2]*see],k0=heat*.7,tone=(q,k)=>{const v=lit(q,m[0],m[1],m[2],k);return css(v.map((x,i)=>min(255,x+q[i]*[1.2,.5,.15][i]*k0*max(0,m[2]))))};
    fill(a,tone(rubber,1.02));if(w.s<0&&see<0)return;fill(ring(near,.55,8,-B.spin+.2),tone(C_.ivory,1.16));fill(ring(near,.36,5,-B.spin+.2),tone(C_.earth,.80))};

  // an axle, and one fat shock a corner
  const under=()=>{const mx=B.x-WB/2*IN,G=(i,x,y,z)=>{const A=ax[i],lx=((i?-WB:0)+x+WB/2)*IN,u=z*IN,v=y*IN,s=X(mx+lx*cos(B.yaw),A.y+sin(A.r)*u+cos(A.r)*v,lx*sin(B.yaw)-cos(A.r)*u+sin(A.r)*v);return[s[0],s[1]]},K=IN*Z/hypot(C[0]-B.x,C[1]-B.y,C[2]),rod=(p,q,w,c)=>{g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineWidth=w*K;g.strokeStyle=c;g.stroke()};
    for(const i of[0,1]){for(const s of[-1,1]){const v=[...V((i?-WB:0)+(i?5:-5),20,s*22)];rod(G(i,i?2:-2,3,s*24),v,4.6,css(lit(C_.taupe,-.3,.2,-.8,.92)))}rod(G(i,0,0,-29),G(i,0,0,29),5.5,css(lit(steel,0,-.3,-1,.7)))}};

  const lamps=[];
  const truck=()=>{lamps.length=0;const black=dim(trim,.5),face=(l,n,c,k)=>fill(path(l),css(shade(c,n,k)));
    for(const i of[1,3])tire(wheels[i],i);
    // the dark inside the wheel wells, and what's under the floor
    for(const c of[0,-WB])face([[c-25,1,side-7],[c-25,22,side-7],[c+25,22,side-7],[c+25,3,side-7]],[0,0,1],trim,.46);under();box(-88,-20,-5,1,-17,17,steel,.62);
    box(-146,-138.5,0,8,-31,31,trim);
    if(panel([[-139,3,-side],[-139,24.5,-side],[-139,24.5,side],[-139,3,side]],[-1,.02,0],paint)){panel([[-139,24.5,-34.5],[-135,45,-top],[-135,45,top],[-139,24.5,34.5]],[-1,.18,0],paint,1.06);face([[-138.4,27,-28],[-136,42.4,-25],[-136,42.4,25],[-138.4,27,28]],[-1,.2,0],glassy,1.1);for(const m of[-1,1]){fill(path([[-139.2,11,m*33],[-139.2,23,m*33],[-139.2,23,m*26],[-139.2,11,m*26]]),'#d8523c');const s=V(-139.4,17,m*30);lamps.push([s[0],s[1],s[2],.34,[255,70,40],.42])}}
    const nose=panel([[26,4,-side],[26,4,side],[26,23,side],[26,23,-side]],[1,0,0],paint,.96);
    if(nose){face([[26.2,20.8,-15],[26.2,20.8,15],[26.2,10.6,15],[26.2,10.6,-15]],[1,0,0],black);for(const m of[-1,1])fill(path([[26.3,20.8,m*17.6],[26.3,20.8,m*30],[26.3,11,m*30],[26.3,11,m*17.6]]),'#fff1cf')}
    for(const m of[-1,1]){const s=V(27.5,16,m*23.5);lamps.push([s[0],s[1],s[2],nose?.62:.40,[255,206,140],nose?.62:.30])}
    // hood, windshield, roof: two flat pieces each, one a little brighter
    if(panel([[26,23,-side],[26,23,side],[-21,24.8,side],[-21,24.8,-side]],[.04,1,0],paint,1.04))face([[26,23,-side],[-21,24.8,-side],[-21,24.8,side]],[-.05,1,0],paint,1.15);
    if(panel([[-21,24.6,-33],[-21,24.6,33],[-39,45,top],[-39,45,-top]],[.76,.65,0],paint,.92)){const w=[[-22.8,26.6,-28.6],[-22.8,26.6,28.6],[-37.2,43,25.6],[-37.2,43,-25.6]];face(w,[.76,.65,0],glassy,1.12);face([w[0],w[2],w[3]],[.76,.65,0],blend(glassy,C_.gold,.24),1.3)}
    if(panel([[-39,45,-top],[-39,45,top],[-135,45,top],[-135,45,-top]],[0,1,0],paint,1.04))face([[-39,45,-top],[-135,45,-top],[-135,45,top]],[-.08,1,0],paint,1.14);
    box(-46,-40,45.2,50.4,-23,23,trim,.8);if(seen([-40,48,0],[1,0,0]))fill(path([[-39.9,46.2,-22],[-39.9,46.2,22],[-39.9,49.8,22],[-39.9,49.8,-22]]),'#fff0cc');for(const m of[-1,0,1]){const s=V(-39,48.2,m*15);lamps.push([s[0],s[1],s[2],.46,[255,206,140],nose?.40:.20])}
    // the near side: posts and glass, then six big pieces of body
    {const u=[0,.24,1];if(seen([-60,40,top],u)){face(on_([[-21,24.5],[-39,45],[-90,45],[-90,24.5]],1),u,paint,1.02);face(on_([[-90,24.5],[-90,45],[-135,45],[-139,24.5]],1),u,paint,.95);
      for(const[l,a]of[[[[-30,26.6],[-41.6,42.6],[-57,42.6],[-57,26.6]],0],[[[-62,26.6],[-62,42.6],[-87,42.6],[-89,26.6]],1],[[[-95,26.6],[-93,42.6],[-127,42.6],[-131,26.6]],0]]){face(on_(l,1,.1),[0,.2,1],glassy,1);face(on_(a?[l[0],l[1],l[2]]:[l[0],l[1],l[3]],1,.2),[0,.2,1],blend(glassy,C_.mauve,.34),1.18)}}
      const a=on_([[26,23],[26,4],[23.5,0],[17,19.5],[-17,19.5],[-21,24.5]],1),d=[0,0,1];face(a,[.1,.12,1],paint,1.04);
      face(on_([[-21,24.5],[-17,19.5],[-24.5,0],[-52,24.5]],1),[0,.10,1],paint,1);face(on_([[-52,24.5],[-24.5,0],[-WB+23.5,0]],1),[0,-.12,1],paint,.90);face(on_([[-52,24.5],[-WB+23.5,0],[-WB+17,19.5],[-WB+20,24.5]],1),[0,.06,1],paint,.97);
      face(on_([[-WB+20,24.5],[-WB+17,19.5],[-WB-17,19.5],[-139,24.5]],1),[0,.14,1],paint,1.03);face(on_([[-139,24.5],[-WB-17,19.5],[-WB-23.5,0],[-139,3]],1),[-.1,-.05,1],paint,.92)}
    for(const c of[0,-WB]){const a=arch(c),b=arch(c,3.4),q=a.map(([x,y])=>[x,y,side]),r=b.map(([x,y])=>[x,y,side+4]);for(let i=0;i<3;i++)face([q[i],q[i+1],r[i+1],r[i]],[[-.5,.3,1],[0,.9,.8],[.5,.3,1]][i],trim,.84)}
    box(-80,-27,-3,.4,side-1,side+3.4,trim,.88);box(26,34,2.6,10,-30,30,trim,.9);
    for(const i of[0,2])tire(wheels[i],i)};
  // its shadow, lying toward you
  const cast=()=>{const l=[];for(const z of[-30,30])for(const[x,y]of[[24,-6],[26,22],[-22,25],[-40,46],[-134,45],[-140,-4]]){V(x,y,z);const h=max(0,Q[1]-lay(Q[0],max(-9,Q[2])));l.push([Q[0]-SUN[0]/SUN[1]*h*.78,Q[2]-SUN[2]/SUN[1]*h*.78])}for(const w of wheels){const x=B.x+w.x*IN,z=-w.s*TR*IN;l.push([x+.5,z],[x-.5,z],[x+.5,z-.3])}
    l.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x3=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=[];for(const s of[l,[...l].reverse()]){const n=h.length;for(const p of s){while(h.length>=n+2&&x3(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop()}
    fill(h.map(([x,z])=>{const s=X(x,lay(x,z)+.02,z);return[s[0],s[1]]}),'rgba(44,36,62,.36)')};

  /* ---------- things along the way ---------- */
  const pines=[0,1,2,3].map(v=>{const n=7+v%3,l=[];for(let i=n-1;i>=0;i--){const a=i/n,b=(i+1)/n,w=(.026+.130*b**.88)*(.84+.32*hash(v*7+i,21)),yt=1-a*.90+(i?.050:0),yb=1-b*.905,j=q=>.022*(hash(v*11+i*3+q,22)-.5);l.push([[.006*(hash(v,i)-.5),yt],[-w,yb+j(1)],[-w*.52,yb-.020+j(2)],[w*.06,yb-.006+j(3)],[w*.55,yb-.024+j(4)],[w*(.92+.14*hash(v+i,23)),yb+j(5)]])}return l});
  const pine=(x,z,h,v,fl)=>{const y=lay(x,z)-.08;X(x,y,z);const d=P[2];if(d<2.4)return;const bx=P[0],by=P[1],u=Z/d*h;if(bx<-u*.26||bx>W+u*.26)return;const n=hash(floor(x*9),floor(z*9)),far=1-.5*sat((-z-2)/6),L=css(dim(blend(hex('#83796a'),hex('#6d7466'),n),far)),M_=css(dim(blend(hex('#4a5c56'),hex('#43565a'),n),far)),S_=css(dim(blend(hex('#33434b'),hex('#38484a'),n),far)),K=css(dim(hex('#2b383e'),far));
    const f=fl?-1:1;fill([[bx-.020*u,by+.01*u],[bx-.012*u,by-.16*u],[bx+.012*u,by-.16*u],[bx+.020*u,by+.01*u]],css(dim(hex('#5a4a44'),far)));
    for(const l of pines[v]){const p=l.map(q=>[bx+q[0]*u*f,by-q[1]*u]),a=f>0?[p[1],p[2],p[3],p[4],p[5]]:[p[5],p[4],p[3],p[2],p[1]];fill([p[0],a[0],a[1]],L);fill([p[0],a[1],a[2],a[3]],M_);fill([p[0],a[3],a[4]],S_);if(l!==pines[v][pines[v].length-1])fill([[p[0][0],p[0][1]],[mix(p[0][0],a[0][0],.52),mix(p[0][1],a[0][1],.52)],[mix(p[0][0],a[2][0],.42),mix(p[0][1],a[2][1],.42)],[mix(p[0][0],a[4][0],.52),mix(p[0][1],a[4][1],.52)]],K)}};
  const shadow=(x,z,h)=>{const l=[],r=[],sx=-SUN[0]/SUN[1]*.92,sz=-SUN[2]/SUN[1]*.92;for(let i=0;i<=5;i++){const k=i/5,a=x+sx*h*k,b=z+sz*h*k;if(b<-13)break;const w=h*(k<.12?.03:.17*(1-(k-.12)/.88))+.05,y=lay(a,b)+.03;let s=X(a-w*.72,y,b+w*.6);if(P[2]<1)break;l.push([s[0],s[1]]);s=X(a+w*.72,y,b-w*.6);r.unshift([s[0],s[1]])}if(l.length>1)fill([...l,...r],'rgba(44,40,72,.30)')};
  const rock=(x,z,r,n)=>{const y=lay(x,z)-r*.18;X(x,y,z);const d=P[2],u=Z/d*r,a=P[0],b=P[1];if(d<2||a<-u*1.4||a>W+u*1.4)return;const c=blend(C_.stone,C_.mauve,.25+.5*n),q=(X_,Y_)=>[a+X_*u,b-Y_*u],k=.86+.3*n,p=[q(-1,0),q(-.86,.46+.2*n),q(-.30,.80),q(.36,.72+.16*n),q(.92,.34),q(1.02,0)],m=q(-.12,.34),e=q(.42,.30);fill([p[0],p[1],m,q(-.3,-.06)],css(lit(c,-.75,.2,-.4,k)));fill([p[1],p[2],m],css(lit(c,-.5,.75,-.1,k)));fill([p[2],p[3],e,m],css(lit(c,.0,.9,-.4,k)));fill([m,e,q(.5,-.08),q(-.3,-.06)],css(lit(c,.1,.1,-1,k)));fill([p[3],p[4],p[5],q(.5,-.08),e],css(lit(c,.7,.15,-.5,k*.86)))};
  // what's growing along the trail and the shore. The big trees stand in groups, with open water between them
  const spots=(x0,x1)=>{const l=[];for(let i=floor(x0/5);i<=x1/5;i++){const x=(i+.15+.7*hash(i,31))*5,cc=nearest(x);{const z=5.0+4.6*hash(i,33),k=noise(x*.045+20,2),d=hypot(x-cc[0],z-cc[1]);if(k>.56&&hash(i,32)<.8&&d>4.8)l.push([z,'pine',x,3.6+8.6*hash(i,34)*(.6+.7*hash(i,35)),floor(hash(i,36)*4),hash(i,37)<.5])}
      if(hash(i,41)<.55){const z=2.9+6.4*hash(i,42);if(hypot(x-cc[0],z-cc[1])>2.6)l.push([z,'rock',x+1.4,.20+.62*hash(i,43)**2,hash(i,44)])}if(hash(i,51)<.40)l.push([-2.7-4.2*hash(i,52),'rock',x+.7,.16+.34*hash(i,53),hash(i,54)]);if(hash(i,61)<.13)l.push([-4.6-1.8*hash(i,62),'pine',x,.9+.8*hash(i,63),floor(hash(i,64)*4),false])}return l};
  // a tongue of land out in the lake with somebody else's fire on it
  const PT=[css(blend(hex('#7c7267'),AIR,.16)),css(blend(hex('#3b4a52'),AIR,.14))];
  const point=(k)=>{const x=k*GAP+52+18*hash(k,81),z=44+26*hash(k,82),w=11+6*hash(k,83);X(x,LAKE,z);if(P[2]<5||P[0]<-w*Z/P[2]*1.4||P[0]>W+w*Z/P[2]*1.4)return;const q=(a,b,y)=>{const s=X(x+a*w,LAKE+y,z+b*w*.42);return[s[0],s[1]]},n=8,o=[],m=[];for(let i=0;i<n;i++){const a=i/n*TAU,r=.82+.36*hash(k*9+i,84);o.push(q(cos(a)*r,sin(a)*r,-.02));m.push(q(cos(a)*r*.62,sin(a)*r*.62,.9+1.1*hash(k*9+i,85)))}const c=q(0,0,2.1),e=(v,i)=>{const a=(i+.5)/n*TAU;return css(blend(lit(v,cos(a)*.62,.7,sin(a)*.62,.86+.2*hash(k+i,86)),AIR,.16))};
    // it's upside down in the water too
    {const y=P[1];X(x,LAKE,z);const y0=P[1],l=[...o.map((p,i)=>[p[0],y0+(y0-m[i][1])*.8+(p[1]-y0)])];g.globalAlpha=.32;fill(l,'#5f5668');g.globalAlpha=1}
    for(let i=0;i<n;i++){const j=(i+1)%n;fill([o[i],o[j],m[j],m[i]],e(C_.taupe,i))}for(let i=0;i<n;i++)fill([m[i],m[(i+1)%n],c],e(blend(C_.moss,C_.forest,.4),i));
    const T_=[];for(let i=0;i<11;i++)T_.push([(hash(k*7+i,87)-.5)*1.25,(hash(k*7+i,88)-.35)*.8,3.2+4.0*hash(k*7+i,89),i]);T_.sort((a,b)=>b[1]-a[1]);for(const[a,b,h,i]of T_){if(abs(a-.16)<.16)continue;const s=X(x+a*w,LAKE+1,z+b*w*.42),u=Z/s[2]*h,X0=s[0],Y0=s[1];g.globalAlpha=.22;fill([[X0-u*.13,Y0+u*.22],[X0,Y0+u*1.1],[X0+u*.13,Y0+u*.22]],'#4d5068');g.globalAlpha=1;for(let j=0;j<4;j++){const v=.045+.115*(1-j/4),yb=.10+.21*j,yt=min(1,.46+.20*j);fill([[X0-v*u,Y0-yb*u],[X0,Y0-yt*u],[X0+v*.15*u,Y0-(yb-.02)*u]],PT[0]);fill([[X0+v*.15*u,Y0-(yb-.02)*u],[X0,Y0-yt*u],[X0+v*u,Y0-yb*u]],PT[1])}}
    const f=q(.16,-.42,1.5),u=Z/P[2],fl=.85+.15*sin(t*9+k)*sin(t*3.7);{const y=q(.16,-1.05,0);g.beginPath();for(let i=0;i<9;i++){const yy=y[1]+(.3+i*.34)*u,w_=(.34+.12*i)*u*(.6+.4*sin(t*3+i*2)),b=.07*u;g.moveTo(y[0]-w_,yy);g.lineTo(y[0],yy-b);g.lineTo(y[0]+w_,yy);g.lineTo(y[0],yy+b);g.closePath()}g.fillStyle='rgba(255,170,90,.5)';g.fill()}
    flame(f[0],f[1],u*.95,k);glow(f[0],f[1]-u*.4,u*4.6*fl,[255,132,52],.50)};
  const flame=(x,y,u,s)=>{for(let i=0;i<5;i++){const a=[0,-.26,.27,-.10,.13][i],h=[1.25,.70,.78,.95,.52][i]*(.82+.18*sin(t*(7+i*1.3)+s+i*2)+.09*sin(t*17+i)),w=[.30,.19,.20,.20,.15][i],l=.10*sin(t*5+i*1.9+s),c=[['#e8702e','#f79a3c'],['#e2602a','#f08a35'],['#e2602a','#f08a35'],['#f9ab45','#ffcf6e'],['#ffd77e','#ffedb4']][i],k=i>2?.72:1;const X0=x+a*u,b=[[X0-w*u,y-h*u*.26],[X0-w*.5*u,y],[X0+w*.5*u,y],[X0+w*u,y-h*u*.30],[X0+l*u,y-h*u*k]];fill([b[0],b[1],[X0+.04*u,y],b[4]],c[0]);fill([[X0+.04*u,y],b[2],b[3],b[4]],c[1])}};
  // a camp by the trail: a ring of rocks, a fire, a chair turned to the water, a tent
  const fires=(k,back)=>{const[x,z]=camp(k),y=lay(x,z),s=X(x,y,z),u=Z/s[2];if(s[2]<3||s[0]<-6*u||s[0]>W+6*u)return;const q=(a,b,h)=>{const p=X(x+a,y+h,z+b);return[p[0],p[1]]},f=q(0,0,0),fl=.88+.12*sin(t*9.1+k)*sin(t*3.7)+.05*sin(t*17.3);
    if(back){glow(f[0],f[1]+.1*u,3.4*u*fl,[255,128,50],.50,.30);
      // tent
      const c=C_.sand,A=[q(-4.4,-.9,0),q(-2.5,-.9,0),q(-3.45,-.9,1.42),q(-4.4,1.5,0),q(-2.5,1.5,0),q(-3.45,1.5,1.42)];fill([A[0],A[3],A[5],A[2]],css(lit(c,-.8,.5,0,.92)));fill([A[1],A[4],A[5],A[2]],css(blend(lit(c,.8,.5,0,.9),[255,150,80],.30*fl)));fill([A[0],A[1],A[2]],css(blend(lit(c,0,0,-1,.8),[255,170,90],.34*fl)));fill([q(-3.75,-.92,0),q(-3.15,-.92,0),q(-3.45,-.92,1.05)],css(blend(C_.earth,[255,190,110],.50*fl)));
      // chair
      const r=css(lit(C_.red,.2,.4,-.7,1.2)),r2=css(blend(lit(C_.red,-.7,.2,-.2,1.1),[255,140,70],.3*fl)),i_=css(lit(trim,0,0,-1,.7));g.beginPath();for(const[a,b]of[[q(1.55,.7,0),q(1.72,1.12,.62)],[q(1.62,1.1,0),q(1.50,.66,.52)],[q(2.1,.6,0),q(2.24,1.02,.62)],[q(2.18,1.0,0),q(2.06,.56,.52)]]){g.moveTo(...a);g.lineTo(...b)}g.lineWidth=max(1,.035*u);g.strokeStyle=i_;g.stroke();fill([q(1.50,.66,.46),q(2.06,.56,.46),q(2.16,1.0,.42),q(1.62,1.1,.42)],r2);fill([q(1.60,1.08,.44),q(2.16,.98,.44),q(2.30,1.24,1.0),q(1.74,1.34,1.0)],r);
      for(let i=0;i<6;i++){const a=PI*(i+.5)/6,b=q(cos(a)*.62,sin(a)*.62,.0),v=.15*u;fill([[b[0]-v,b[1]],[b[0]-v*.6,b[1]-v*.9],[b[0]+v*.5,b[1]-v],[b[0]+v,b[1]]],css(blend(lit(C_.stone,0,.3,-1,.6),[255,150,70],.45*fl)))}return}
    {g.beginPath();for(const[a,b]of[[q(-.42,-.2,.04),q(.34,.22,.20)],[q(.44,-.16,.04),q(-.30,.24,.20)],[q(.02,-.44,.04),q(.0,.3,.24)]]){g.moveTo(...a);g.lineTo(...b)}g.lineWidth=.11*u;g.strokeStyle='#5a3b2c';g.stroke()}flame(f[0],f[1]-.10*u,u*.95,k);
    for(let i=0;i<7;i++){const a=PI+PI*(i+.5)/7,b=q(cos(a)*.64,sin(a)*.64,0),v=(.15+.05*hash(i,k+9))*u;fill([[b[0]-v,b[1]+v*.1],[b[0]-v*.7,b[1]-v*.8],[b[0],b[1]-v*.95],[b[0]-v*.1,b[1]+v*.16]],css(lit(C_.stone,-.5,.4,-.7,.86)));fill([[b[0]-v*.1,b[1]+v*.16],[b[0],b[1]-v*.95],[b[0]+v*.8,b[1]-v*.6],[b[0]+v,b[1]+v*.1]],css(lit(C_.mauve,.5,.1,-.8,.8)))}
    // sparks
    g.beginPath();for(let i=0;i<14;i++){const l=1.7+1.6*hash(i,4),p=(t/l+hash(i,5))%1,a=hash(i,6)*TAU+floor(t/l+hash(i,5))*2.3,r=.05+.4*p*hash(i,7),b=q(cos(a+p*2)*r+.25*p*p,0,.3+p*(1.4+1.3*hash(i,8))),v=.022*u*(1-p)**.7;g.moveTo(b[0]-v,b[1]);g.lineTo(b[0],b[1]-v);g.lineTo(b[0]+v,b[1]);g.lineTo(b[0],b[1]+v);g.closePath()}g.fillStyle='#ffc270';g.fill();glow(f[0],f[1]-.5*u,2.7*u*fl,[255,140,60],.55)};
  // dust off the back tires, lit from behind
  const dust=()=>{for(const s of[1,-1])for(let i=0;i<7;i++){const l=1.9,p=(t/l+i/7+s*.07)%1,n=floor(t/l+i/7+s*.07),h=hash(i*3+n,s+60),x=B.x-WB*IN-.25-p*(2.3+1.3*h)+B.go*0,z=-s*TR*IN+(h-.5)*.8*p,y=lay(x,z)+.10+p*(.35+.5*h),c=X(x,y,z),u=Z/c[2]*(.14+.62*p)*(.7+.6*h),a=.26*(1-p)*sat(p*9);if(a<.01)continue;const m=[];for(let k=0;k<6;k++){const q=k/6*TAU+h*5;m.push([c[0]+cos(q)*u*(1+.3*hash(k,i)),c[1]+sin(q)*u*.62])}fill(m,css(s>0?hex('#c79a86'):hex('#eab692'),a))}};

  const BL=[[[-.20,.84,-.20],[.04,1.0,.10],[.26,.66,.30]],[[-.30,.70,-.30],[-.06,1.05,-.06],[.14,.86,.16],[.32,.58,.38]],[[-.10,.92,-.16],[.12,.74,.22]],[[-.18,.70,-.28],[.05,1.0,.12]]],tuftInk=['#b99a80','#a58671','#87876c','#5f6b5c'];
  const shot=dt=>{// slow, and never the same twice: swings that don't line up
    const a=min(SWAY[1],max(SWAY[0],.27+.19*sin(t*.113+.5)+.04*sin(t*.071))),e=(tall?.098:.090)+.026*sin(t*.093+1.2)+.007*sin(t*.31),d=(tall?15.2:15.6)+2.2*sin(t*.081+2.4)+.5*sin(t*.19);wide+=(B.y-wide)*(B.cam?min(1,dt*2.2):1);B.cam=1;
    const tx=B.x-WB*.5*IN+.1,ty=wide+.50,tz=0;C[0]=tx+sin(a)*cos(e)*d;C[1]=ty+sin(e)*d;C[2]=tz-cos(a)*cos(e)*d;C[1]=max(C[1],land(C[0],max(C[2],J0*DZ))+1.0);
    let f=[tx-C[0],ty-C[1],tz-C[2]],n=hypot(...f);f=f.map(v=>v/n);F[0]=f[0];F[1]=f[1];F[2]=f[2];const h=hypot(f[0],f[2]);R[0]=f[2]/h;R[1]=0;R[2]=-f[0]/h;U[0]=-(f[1]*f[0])/h;U[1]=h;U[2]=-(f[1]*f[2])/h;turn=atan2(f[0],f[2]);horizon=-f[1]/h;half=Math.atan(max(ox,W-ox)/Z)+.03};

  const draw=()=>{g.lineJoin='round';sky();
    for(let k=floor(C[0]/GAP)-1;k<=C[0]/GAP+1;k++)point(k);
    {const c=nearest(B.x-WB*.5*IN),d=hypot(B.x-WB*.5*IN-c[0],c[1]);heat=1.1/(1+max(0,d-4.5)**2*.10)*sat((14-d)/8)*(.88+.12*sin(t*9.1)*sin(t*3.7))}
    const near=[],late=[];
    // ground, from the water's edge toward you
    for(let j=J1-1;j>=J0;j--){const dz=j*DZ-C[2];if(dz<1.1)break;const e=(dz+DZ+1)*.02+1.6,x0=C[0]+dz*tan(turn-half),x1=C[0]+dz*tan(turn+half),i0=floor((min(x0,C[0]+(dz+DZ)*tan(turn-half))-e)/S),i1=floor((max(x1,C[0]+(dz+DZ)*tan(turn+half))+e)/S)+1;let row=-1;
      for(let i=i0;i<=i1;i++)for(let s=0;s<2;s++){const k=facet(i,j,s),[a,b,c]=tri(i,j,s);if(PY[a]<LAKE&&PY[b]<LAKE&&PY[c]<LAKE)continue;let l=[a,b,c].map(q=>[PX[q],PY[q],PZ[q]]);
        if(PY[a]<LAKE||PY[b]<LAKE||PY[c]<LAKE){const o=[];for(let q=0;q<3;q++){const A=l[q],B_=l[(q+1)%3];if(A[1]>=LAKE)o.push(A);if(A[1]>=LAKE!==B_[1]>=LAKE){const m=(LAKE-A[1])/(B_[1]-A[1]);o.push([mix(A[0],B_[0],m),LAKE,mix(A[2],B_[2],m)])}}l=o}
        const p=l.map(q=>{const v=X(q[0],q[1],q[2]);return[v[0],v[1]]});let cx=0,cy=0;for(const q of p){cx+=q[0];cy+=q[1]}cx/=p.length;cy/=p.length;for(const q of p){const u=q[0]-cx,v=q[1]-cy,m=.7/(hypot(u,v)||1);q[0]+=u*m;q[1]+=v*m}fill(p,INK[k]);const G=GROW[k];if(G.length)(j>=1?near:late).push([j,G])}}
    const things=spots(C[0]+22*tan(turn-half)-9,C[0]+22*tan(turn+half)+9);for(const o of things)if(o[1]==='pine')shadow(o[2],o[0],o[3]);
    const ks=[];for(let k=floor(C[0]/GAP)-1;k<=C[0]/GAP+1;k++)ks.push(k);
    const grass=l=>{const b=[[],[],[],[]];for(const[,G]of l)for(const q of G)b[q[4]].push(q);for(let c=0;c<4;c++){if(!b[c].length)continue;g.beginPath();for(const[x,y,z,h,,r]of b[c]){const s=X(x,y,z);if(s[2]<1.2)continue;const L_=s[2]>17?BL[r>.4?3:2]:BL[r>.4?1:0];const u=Z/s[2]*h,a=s[0],d=s[1],w=.10*sin(t*1.3+x*.6)+(r-.5)*.3;if(a<-u||a>W+u||d>H+u)continue;for(const[o,k,q]of L_){const v=(s[2]>17?.064:.050)*u;g.moveTo(a+o*u*.6-v,d);g.lineTo(a+(o*.6+q*.7+w)*u,d-k*u);g.lineTo(a+o*u*.6+v,d)}}g.fillStyle=tuftInk[c];g.fill()}};
    // then everything standing on it, furthest first, with the truck in the middle
    const all=[...things.map(o=>[o[0],o]),...ks.map(k=>[camp(k)[1]+.5,k])].sort((a,b)=>b[0]-a[0]);let gi=0;near.sort((a,b)=>b[0]-a[0]);const upto=z=>{const l=[];while(gi<near.length&&near[gi][0]*DZ>=z)l.push(near[gi++]);if(l.length)grass(l)},put=o=>{if(typeof o==='number'){fires(o,1);fires(o,0)}else if(o[1]==='pine')pine(o[2],o[0],o[3],o[4],o[5]);else rock(o[2],o[0],o[3],o[4])};
    let done=0;for(const[z,o]of all){if(!done&&z<0){upto(-99);cast();dust();truck();shine();done=1;grass(late)}else if(!done)upto(z);put(o)}if(!done){upto(-99);cast();dust();truck();shine();grass(late)}};
  // headlights: a pool of light on the ground ahead, the beams, then a glow on each lamp
  const shine=()=>{{const s=X(B.x+3.6,lay(B.x+3.6,-.1),-.1);glow(s[0],s[1],Z/s[2]*3.3,[255,196,120],.20,.24)}
    g.globalCompositeOperation='lighter';for(const m of[1,-1]){const a=V(27,16.5,m*23),p=[a[0],a[1]],d=X(Q[0]+7.5*M[0],Q[1]+7.5*M[3]-.95,Q[2]+7.5*M[6]),c=[d[0],d[1]],u=Z/d[2],q=g.createLinearGradient(p[0],p[1],c[0],c[1]);q.addColorStop(0,'rgba(255,208,140,.17)');q.addColorStop(.4,'rgba(255,200,130,.05)');q.addColorStop(1,'rgba(255,200,130,0)');fill([[p[0],p[1]-.07*u],[c[0],c[1]-.85*u],[c[0],c[1]+.42*u],[p[0],p[1]+.07*u]],q)}g.globalCompositeOperation='source-over';
    for(const[x,y,d,r,c,a]of lamps)glow(x,y,Z/d*r,c,a)};

  const step=dt=>{t+=dt;for(let n=max(1,Math.ceil(dt/.012)),i=0;i<n;i++)drive(dt/n);shot(dt)};
  /* Every frame from this thread goes to the page as a copy, 31 MB of one on a MacBook, and Safari keeps them all till the page has a moment to take them. While something's loading it doesn't,
     and they piled up to 17 GB. So in Safari it only gets so far ahead: the page says when it's had one (seen), and past a quarter of a GB the film holds still till it does.
     On an iPhone it's 40 MB. A frame's smaller there, but a few seconds of putting a big truck together was still over a GB of them, and a phone closes the game for that.
     It also draws later than it's asked to and never says it's behind. Asking for one dot back takes until the whole frame's been drawn, so there's never more than one of those waiting either */
  let slow=0,room=0,ahead=0;const loop=now=>{if(!on)return;id=next(loop);if(room&&ahead*W*H>room)return;const gap=now-last;if(slow>24&&gap<29)return;if(slow<=24)slow=gap>21?slow+1:max(0,slow-.34);last=now;step(min(.05,max(.001,gap/1e3)));draw();if(room){g.getImageData(0,0,1,1);ahead++;sent()}};
  const place=(at,x)=>{t=at;B.set=B.cam=0;B.x=x;B.vy=B.vp=B.vr=0;for(const w of wheels)w.set=0;for(let i=0;i<50;i++)step(1/60)};
  return{seen(){ahead--},/* most: how many dots' worth of frames can be waiting. Nothing for no limit */size(w,h,d,most){room=sent?most:0;const a=round(w*d),b=round(h*d);if(a===W&&b===H&&cv.width===a&&back)return;W=a;H=b;tall=h>w;Z=tall?W*2.08:min(H*2.24,W*1.32);cv.width=W;cv.height=H;D=d*min(1.15,max(.8,min(w,h)/400));ox=W*(tall?.5:.56);oy=H*(tall?.53:.64);backdrop()},
    // it opens a few seconds short of a camp, wherever that is this time
    go(){if(on)return;place(20+Math.random()*90,camp(1+floor(Math.random()*40))[0]-8-Math.random()*4);on=true;last=performance.now();draw();id=next(loop)},stop(){on=false;back=lake=bank=null;cv.width=cv.height=1},
    still(at){place(at,at*2.9);draw()},step(dt){step(dt);draw()}}};

/* Starting and stopping it. The film's thread gets made when the game opens, so it's already sitting there when something needs to load */
const Reel={cv:null,far:null,near:null,up:false,road:null,ready:false,film:false,
  /* What you see is a paper theater: the film cut into stills (dev/reelparts.mjs), and each row of them slid along by a CSS animation. Safari only puts up what the drawn film paints when the page has a moment, and while
     something's loading it hasn't got one, so on a phone the truck stopped dead. A video of it stopped too. What never stopped was the glint on the little lamps, and that's a CSS animation of a transform, which the phone runs by itself.
     So this is only ever transforms and opacity. Anything else in here would stop again. The drawn film is for until the pieces are in, and for anybody who's asked for less motion */
  async build(){const r=this.road=$('road');if(!r||document.body.classList.contains('still'))return;const el=(up,c,css='',tag='div')=>{const e=document.createElement(tag);if(c)e.className=c;e.style.cssText=css;up.append(e);return e},all=[],
    pic=(up,n,x,y,w,h,c='')=>{const e=el(up,c,`left:${x}px;top:${y}px;width:${w}px;height:${h}px`,'img');e.alt='';e.decoding='sync';e.src=`pics/road/${n}.webp`;all.push(e);return e},
    in_=el(r,'rd-in'),far=el(in_),back=el(in_),rig=el(in_),front=el(in_),bob=el(rig,'rd-bob');this.in_=in_;
    for(const[n,...q]of ROAD){if(n==='ground'){const[m,w,h]=q,e=el(el(far,'rd-flat',`transform:matrix3d(${m})`),'rd-run',`width:${w}px;height:${h}px`);for(const i of[0,1])pic(e,n,i*w,0,w,h)}
      else if(n.startsWith('row')){const[y,w,h,behind,fx,fy,u]=q,e=el(behind?back:front,'rd-run',`left:-650px;top:${y}px;width:${w}px;height:${h}px`);for(const i of[0,1]){pic(e,n,i*w,0,w,h);if(fx)el(e,'rd-fire',`left:${i*w+fx-2.6*u}px;top:${fy-2.6*u}px;width:${5.2*u}px;height:${5.2*u}px`)}}
      else if(n==='far'||n.startsWith('glint'))pic(far,n,...q,n);else if(n==='truck'||n==='lamps')pic(bob,n,...q);else if(n==='shade')rig.prepend(pic(rig,n,...q));else pic(rig,n,...q,n.startsWith('wheel')?'rd-wheel':'')}
    this.fit();try{await Promise.all(all.map(e=>e.decode()));this.all=all;this.ready=true}catch(e){/* some of it didn't come down. The drawn one, then */}},
  // the same framing the drawn one has: the truck's at the middle of everything, and a thousand of these dots are one Z
  fit(){if(!this.in_)return;const p=this.cv.parentElement||document.body,w=p.clientWidth||innerWidth,h=p.clientHeight||innerHeight,tall=h>w;this.in_.style.left=w*(tall?.5:.56)+'px';this.in_.style.top=h*(tall?.53:.64)+'px';this.in_.style.setProperty('--z',(tall?w*2.08:Math.min(h*2.24,w*1.32))/1e3)},
  roll(){this.film=true;this.road.style.setProperty('--at',-Math.random()*12.4+'s');this.fit();this.road.classList.add('lit')},
  // everything has to be handed over before the page goes under. That's a couple of frames, once the pictures are unpacked
  async rolling(){if(!this.film)return;const f=()=>new Promise(r=>requestAnimationFrame(r));await Promise.race([Promise.all(this.all.map(e=>e.decode())).catch(()=>{}),new Promise(r=>setTimeout(r,500))]);await Promise.race([(async()=>{await f();await f();await f()})(),new Promise(r=>setTimeout(r,200))])},
  init(){const c=this.cv=$('reel');if(!c)return;this.build();const size=()=>{const r=this.cv.parentElement||document.body;return[r.clientWidth||innerWidth,r.clientHeight||innerHeight,Math.min(2,window.devicePixelRatio||1),!/^Apple/.test(navigator.vendor)?0:matchMedia('(pointer:coarse)').matches?1e7:6e7]};this.size=size;
    try{if(c.transferControlToOffscreen&&typeof Worker==='function'){const u=URL.createObjectURL(new Blob([`let R;const FILM=${FILM};onmessage=e=>{const d=e.data;if(d.cv){try{R=FILM(d.cv,()=>postMessage('sent'));postMessage('ok')}catch(x){postMessage('no')}return}R?.[d.f]?.(...d.a);if(d.f==='go'||d.f==='still')postMessage('drawn')}`],{type:'text/javascript'})),w=new Worker(u);
      // some places won't let a page have a second thread. Then it's drawn right here
      w.onerror=()=>this.here();w.onmessage=e=>{if(e.data==='no')this.here();else if(e.data==='sent')this.tell('seen');else if(e.data==='drawn')this.lit();else this.ok=true};const o=c.transferControlToOffscreen();w.postMessage({cv:o},[o]);this.far=w;this.tell('size',...size());setTimeout(()=>{if(!this.ok)this.here()},4e3)}else this.here()}catch(e){this.here()}
    addEventListener('resize',()=>{if(this.film)this.fit();else if(this.up)this.tell('size',...size())})},
  here(){if(this.near)return;try{this.far?.terminate()}catch(e){}this.far=null;const a=this.cv,c=a.cloneNode();a.replaceWith(c);this.cv=c;try{this.near=FILM(c)}catch(e){this.near=null;return}this.tell('size',...this.size());if(this.up&&!this.film){this.tell('go');this.lit()}},
  // it's only a picture. Whatever goes wrong with it, the loading carries on
  tell(f,...a){try{if(this.far)this.far.postMessage({f,a});else this.near?.[f]?.(...a)}catch(e){this.near=null}},
  show(){if(this.up||!this.cv)return;this.up=true;if(this.ready&&!document.body.classList.contains('still'))this.roll();else this.draw()},
  draw(){this.tell('size',...this.size());if(document.body.classList.contains('still'))this.tell('still',3+Math.random()*40);else this.tell('go');if(this.near)this.lit()},
  /* Between films it's put away to one black dot, and painting the sky and the mountains again takes a phone a moment. So nobody sees it until there's a picture on it. Until then it's just the evening sky on the curtain.
     This thread hears it's been drawn a little before it's there to see, and the fade covers that */
  lit(){if(this.up&&!this.film)this.cv.classList.add('lit')},
  hide(){if(!this.up)return;this.up=false;if(this.film){this.film=false;this.road.classList.remove('lit')}else{this.cv.classList.remove('lit');this.tell('stop')}}};
