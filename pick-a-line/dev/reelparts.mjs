// Cuts the loading picture (FILM in reel.js) into the still pieces that Safari can slide about by itself while the page is stuck: pics/road/*.webp, and where they go (ROAD in road.js). node dev/reelparts.mjs [which camp]   ten seconds or so. Run it again after changing how the picture looks
// Everything's drawn by FILM's own painter, on flat ground and seen square from the side, since then each row only ever moves straight across
import {createRequire} from 'module';import fs from 'fs';
const {chromium}=createRequire('/opt/npm-tools/')('playwright'),site=new URL('..',import.meta.url).pathname,one=(s,a,b)=>{if(s.split(a).length!==2)throw Error('FILM changed, no single: '+a);return s.replace(a,()=>b)};
let src=fs.readFileSync(site+'reel.js','utf8');src=src.slice(src.indexOf('const FILM='),src.indexOf('const Reel='));const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('FILM changed: '+a);return src.slice(i,j+b.length)};
const PATH=cut("for(let b=0;b<4;b++){g.beginPath();for(let i=0;i<22","g.fillStyle='rgba(255,228,182,.80)';g.fill()}"),BODY=cut('const cy=cos(B.yaw),sy','O[2]=-M[7]*20*IN'),GRASS=cut('const grass=l=>','g.fill()}};');
for(const[a,b]of[["const g=cv.getContext('2d',{alpha:false})","let TOP=null,PART=0,g=cv.getContext('2d')"],['const X=(x,y,z)=>{','const X=(x,y,z)=>{if(TOP){P[0]=(x-TOP.x)*TOP.q;P[1]=(TOP.z-z)*TOP.q;P[2]=9;return P}'],['const lay=(x,z)=>{','const lay=(x,z)=>{return 0;'],['for(const i of[0,2])tire(wheels[i],i)};',';};'],[PATH,''],
  ['for(let j=0;j<TEN;j++){const k=(j+1)%TEN,X_','if(PART!==2)for(let j=0;j<TEN;j++){const k=(j+1)%TEN,X_'],['fill(a,tone(rubber,1.02));','if(PART===1)return;fill(a,tone(rubber,1.02));'],['return{seen(){ahead--}','return{ev:s=>eval(s),seen(){ahead--}']])src=one(src,a,b);
const K=+(process.argv[2]||3);
const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.setContent('<canvas id=c></canvas>');await p.addScriptTag({content:src+';window.FILM_=FILM'});
const out=await p.evaluate(async([PATH,BODY,GRASS,K])=>{const f=FILM_(document.getElementById('c'));f.size(1300,1000,1);
return await f.ev(`(async()=>{
  const K=${K},PER=36,N=24,files={},parts=[],cvs=(w,h)=>{const c=document.createElement('canvas');c.width=W=Math.ceil(w);c.height=H=Math.ceil(h);g=c.getContext('2d');g.lineJoin='round';return c};
  const save=async(n,c,q=.9)=>{const b=await new Promise(r=>c.toBlob(r,'image/webp',q)),a=new Uint8Array(await b.arrayBuffer());let s='';for(const v of a)s+=String.fromCharCode(v);files[n]=btoa(s)};
  // nothing around the edges that isn't picture: a phone keeps every dot of it unpacked
  const trim_=c=>{const w=c.width,h=c.height,a=c.getContext('2d').getImageData(0,0,w,h).data;let x0=w,x1=0,y0=h,y1=0;for(let i=0;i<w*h;i++)if(a[4*i+3]>1){const x=i%w,y=(i-x)/w;x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}x0=max(0,x0-3);y0=max(0,y0-3);const o=document.createElement('canvas');o.width=min(w,x1+4)-x0;o.height=min(h,y1+4)-y0;o.getContext('2d').drawImage(c,-x0,-y0);return[o,x0,y0]};
  // the camera: square on, looking a little down
  const e=.093,dist=15.9,look=.5;C[0]=0;C[1]=look+sin(e)*dist;C[2]=-cos(e)*dist;F[0]=0;F[1]=-sin(e);F[2]=cos(e);R[0]=1;R[1]=R[2]=0;U[0]=0;U[1]=cos(e);U[2]=sin(e);turn=0;horizon=sin(e)/cos(e);half=1.4;heat=0;t=7;
  const at=(y,z)=>{const b=y-C[1],c=z-C[2],d=b*F[1]+c*F[2];return{d,y:-(b*U[1]+c*U[2])/d*1e3,k:1e3/d}},r1=v=>+v.toFixed(1);
  // past the lake
  {const q=1.4,l=700,r=650,up_=640,dn=300;const c=cvs((l+r)*q,(up_+dn)*q);D=q;Z=1e3*q;ox=l*q;oy=up_*q;tall=true;backdrop();sky();await save('far',c,.88);parts.push(['far',-l,-up_,l+r,up_+dn]);
    for(const n of[0,1]){const l=485,w=400,h=200,c=cvs(w*q,h*q);ox=l*q;oy=-40*q;t=7+n*1.4;const far=level(FAR),sx=ox+SX*Z;eval(${JSON.stringify(PATH)});const[o,x,y]=trim_(c);await save('glint'+n,o,.8);parts.push(['glint'+n,...[x/q-l,y/q+40,o.width/q,o.height/q].map(r1)])}t=7}
  // the ground, from straight above
  const cp=camp(K),i0=Math.round((cp[0]-22)/S),x0=i0*S,z1=13.4,z0=-13.6,q=46;let c=cvs(PER*q,(z1-z0)*q);TOP={x:0,z:z1,q};const tufts=[];
  for(let j=J1-2;j>=J0;j--)for(let i=-3;i<N+3;i++)for(let s=0;s<2;s++){const iw=((i%N)+N)%N,k=facet(i0+iw,j,s),v=[...tri(i,j,s)];/* corners past the end are the ones from the start again */const c3=(j&1?[[i,j],s?[i,j+1]:[i+1,j],[i+1,j+1]]:[s?[i+1,j]:[i,j],s?[i,j+1]:[i+1,j],s?[i+1,j+1]:[i,j+1]]).map(([a,b])=>{const w=((a%N)+N)%N,m=spot(i0+w,b);return[PX[m]-x0+(a-w)*S,PZ[m],PY[m]]});facet(i0+iw,j,s);
      if((c3[0][2]+c3[1][2]+c3[2][2])/3<-1.75)continue;const l=c3.map(a=>{const m=X(a[0],0,a[1]);return[m[0],m[1]]});g.lineWidth=1.2;g.strokeStyle=INK[k];fill(l,INK[k]);g.stroke();if(i===iw)for(const G of GROW[k])if(G[0]-x0>=0&&G[0]-x0<PER+2)tufts.push([(G[0]-x0)%PER,0,G[2],G[3],G[4],G[5]])}
  const ROWS=[8.6,7.1,5.7,4.4,3.1,-2.5,-3.5,-4.7,-6,-7.6,-9.3,-11],row=z=>ROWS.reduce((a,b)=>abs(b-z)<abs(a-z)?b:a);
  const things=spots(x0,x0+PER).filter(o=>o[2]>=x0&&o[2]<x0+PER).map(o=>{o=[...o];o[2]-=x0;o[0]=row(o[0]);if(o[1]==='pine')o[3]=min(o[3],10.6);return o});
  for(const o of things)if(o[1]==='pine')for(const m of[-PER,0,PER])shadow(o[2]+m,o[0],o[3]);TOP=null;await save('ground',c,.86);
  {const d0=at(0,z1),q_=q,b=z=>{const b=-C[1],c=z-C[2];return[b*F[1]+c*F[2],-(b*U[1]+c*U[2])]},A=b(z1),B1=b(z1-1/q),m=A[0],xl=-19;parts.push(['ground',[1e3/q/m,0,0,0, 0,(B1[1]-A[1])*1e3/m,0,(B1[0]-A[0])/m, 0,0,1,0, xl*1e3/m,A[1]*1e3/m,0,1].map(v=>+v.toPrecision(7)),PER*q,c.height])}
  // each row of what's standing on it
  ${GRASS}
  for(const z of ROWS){const a=at(0,z),mine=things.filter(o=>o[0]===z).sort((a,b)=>a[2]-b[2]),fire=z===5.7,pines_=mine.filter(o=>o[1]==='pine'),hi=max(1.05,fire?2.4:0,...pines_.map(o=>o[3]*1.03),...mine.filter(o=>o[1]==='rock').map(o=>o[3]*1.1)),mown=tufts.filter(G=>row(G[2])===z&&G[2]>-12.2).map(G=>[G[0],(a.y-at(0,G[2]).y)/a.k,z,...G.slice(3)]).sort((a,b)=>b[1]-a[1]),lo=Math.max(.22,.04-Math.min(0,...mown.map(G=>G[1]))),q=Math.min(105,a.k*(z>4?1.35:z>0?1.5:1.25)),c=cvs(PER*q,(hi+lo)*q);D=q/60;Z=q*a.d;const C0=C[0];oy=hi*q-a.y*Z/1e3;
    for(const m of[-PER,0,PER]){ox=m*q;const l=mown;if(z>0)grass([[0,l]]);for(const o of mine)o[1]==='pine'?pine(o[2],z,o[3],o[4],o[5]):rock(o[2],z,o[3],o[4]);if(z<0)grass([[0,l]]);
      if(fire){const cz=C[2];C[2]+=cp[1]-z;C[0]=cp[0];ox=(cp[0]-x0+m)*q;fires(K,1);fires(K,0);C[0]=C0;C[2]=cz}}
    const n='row'+ROWS.indexOf(z);await save(n,c,.88);parts.push([n,r1(a.y-hi*a.k),r1(PER*a.k),r1((hi+lo)*a.k),z>0?1:0,...(fire?[r1((cp[0]-x0)*a.k),r1((hi-.45)*a.k),r1(a.k)]:[])])}
  // the truck
  {const q=2.3,l=230,r=330,u=175,dn=95,go=async(n,f,b=[l,r,u,dn])=>{const c=cvs((b[0]+b[1])*q,(b[2]+b[3])*q);Z=1e3*q;ox=b[0]*q;oy=b[2]*q;D=q*.9;f();const[o,x,y]=n.startsWith('wheel')?[c,0,0]:trim_(c);await save(n,o,.9);parts.push([n,...[x/q-b[0],y/q-b[2],o.width/q,o.height/q].map(r1)])};
    B.x=WB*.5*IN-.1;B.yaw=-.10;B.steer=0;B.spin=0;B.p=.004;B.r=0;for(const a of ax){a.y=RT*IN;a.r=0}for(const w of wheels)w.y=RT*IN;B.y=RT*IN+.02;eval(${JSON.stringify(BODY)});
    await go('shade',cast);await go('truck',truck);await go('lamps',shine,[l,640,u,dn+30]);await go('tread',()=>{PART=1;tire(wheels[2],2);tire(wheels[0],0)});
    for(const i of[0,2]){let m=null;Z=1e3;ox=oy=0;const w=wheels[i],z=w.s*TR*IN+TW*IN,lx=(w.x+WB/2)*IN,s=X(B.x-WB/2*IN+lx*cos(B.yaw)-sin(B.yaw)*z,RT*IN,lx*sin(B.yaw)-cos(B.yaw)*z),cx=s[0],cy=s[1],o=42;await go('wheel'+i,()=>{PART=2;tire(w,i)},[o-cx,o+cx,o-cy,o+cy])}PART=0}
  return{files,parts,per:PER}})()`)},[PATH,BODY,GRASS,K]);
fs.mkdirSync(site+'pics/road',{recursive:true});let n=0;for(const[k,v]of Object.entries(out.files)){const d=Buffer.from(v,'base64');n+=d.length;fs.writeFileSync(`${site}pics/road/${k}.webp`,d)}
fs.writeFileSync(site+'road.js',`// Made by dev/reelparts.mjs: the pieces of the loading picture, from the back to the front, and where each goes. Reel in reel.js puts them together\nconst ROAD=${JSON.stringify(out.parts)};\n`);console.log(Object.keys(out.files).length,'pieces,',(n/1024).toFixed(0),'KB');await b.close();
