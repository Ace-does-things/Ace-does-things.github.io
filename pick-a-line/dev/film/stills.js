/* The still pictures the menus use: every place in "Where to" and every job. Same camera as the film, one frame each.
   node dev/film/stills.mjs takes them and puts them in pics/. */
"use strict";
const Stills={};
{const F=Film,S=F.SHOTS,C=Stills,R=Math.random,{sin,cos,PI}=Math;
const at=(r,s)=>App.world.on_(r,s),gy=(x,z)=>App.world.ground(x,z),to=k=>App.world.roads.find(r=>r.to===k),hits=t=>App.world.roads[0].hits.filter(h=>h.t===t).sort((a,b)=>a.s-b.s),land=id=>JOBS.find(j=>j.id===id).land;
const pad=no=>{const W=App.world,r=W.roads.find(r=>r.no===no&&r.to==='landing');return W.pads.find(p=>p.road===r.id)},topPad=()=>App.world.pads.find(q=>q.kind==='top');
// stand here to take it. The land's only fine near the rig, so the rig comes along, out of sight
C.stand=(x,z,yaw=0,show=false)=>{const y=gy(x,z)+3;F.aim??=()=>({p:[x,y,z],at:[x+sin(yaw),y,z+cos(yaw)]});if(App.world.follow){jump(x,z,yaw);F.wide()}else{App.sim.place(x,z,yaw,1);for(let i=0;i<30;i++)App.step(1/60,{throttle:0,brake:1,steer:0,park:true});App.trail.at=null}App.view.root.visible=show;if(!show)App.view.lights(false);for(let i=0;i<3;i++)F.dress(.03)};
// from a spot, looking some way. up: eye height. rise: how much higher than that it's aimed, 40 m out
C.look=(x,z,h,{up=2.4,rise=2,fov=36,stand=8}={})=>{const y=gy(x,z);if(stand)C.stand(x-sin(h)*stand,z-cos(h)*stand,h);return{p:[x,y+up,z],at:[x+sin(h)*40,y+up+rise,z+cos(h)*40],fov}};
// from the middle of a road, looking along it. off: metres to the side. turn: away from the road
C.along=(r,s,dir=1,{off=0,turn=0,...o}={})=>{const p=at(r,s),q=at(r,Math.max(3,Math.min(r.len-3,s+dir*30))),h=Math.atan2(q.x-p.x,q.z-p.z);return C.look(p.x+cos(h)*off,p.z-sin(h)*off,h+turn,o)};
// from somewhere on the way up a small map, turned away from the top
C.route=(k,turn,o)=>{const W=App.world,P=W.route,a=P[Math.round(k*(P.length-1))],t=W.spots?.[0]||{x:P.at(-1)[0],z:P.at(-1)[1]};return C.look(a[0],a[1],Math.atan2(t.x-a[0],t.z-a[1])+turn,o)};
// what the picture's of, and a camera somewhere around it. a: round from the way it faces, d: how far, up: eye height over the ground there, rise: how high on it to aim, side: to its left or right
C.of=(x,z,yaw=0,y=App.world.height(x,z))=>C.it={x,z,yaw,y};
C.orb=(a,d,{up=1.7,rise=1.5,fov=40,side=0,over}={})=>{const s=C.it,h=s.yaw+a,x=s.x+sin(h)*d,z=s.z+cos(h)*d,g=Math.max(gy(x,z),App.world.level?.(x,z)??-1e9);return{p:[x,Math.max(g+up,over==null?-1e9:s.y+over),z],at:[s.x+cos(h)*side,s.y+rise,s.z-sin(h)*side],fov}};
C.near=(x,z)=>C.stand(x,z,0);
// no trees standing between the camera and what it's of. w: how wide a gap
C.clear=(c,w,past=0)=>{F.aim??=()=>c;const s=C.it,dx=s.x-c.p[0],dz=s.z-c.p[2],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;App.trail.bareTrees(t=>{const a=t.x-c.p[0],b=t.z-c.p[2],u=a*ux+b*uz;return u>-6&&u<l+past&&Math.abs(a*uz-b*ux)<w},c.p[0]+dx/2,c.p[2]+dz/2,l/2+past+w+6);App.trail.at=null;for(let i=0;i<3;i++)F.dress(.03)};
const sheet=(n,hour,land)=>()=>({seed:SHEETS[n].seed,hour,brief:{...SHEETS[n].brief,...land}});
const still=(id,go,cam,o={})=>{S[id]={n:5,norig:!o.rig,async set(){await F.go({rig:'unit4',crew:false,...go()});App.view.root.visible=!!o.rig;await o.set?.();F.c0=cam();if(o.clear)C.clear(F.c0,...[].concat(o.clear));return 1},cam:()=>F.c0,...(o.ev?{ev:()=>App.trail.L.ev*o.ev}:{}),lens:()=>({ap:0,focus:40,...(typeof o.lens==='function'?o.lens():o.lens)}),grade:()=>({grain:.006,vig:.16,bloom:.07,sat:1.12,con:.3,...o.grade})}};

/* ---------- places, for the taller tiles on a big screen ---------- */
still('p-forest',()=>({map:'forest',seed:SHEETS[14].seed,hour:'morning.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.7,-1,{rise:.6})},{grade:{ray:.2}});
still('p-burn',()=>({map:'burn',seed:'cedar',hour:'evening.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.5,1,{rise:2})});
still('p-granite',()=>({map:'granite',seed:'tamarack',hour:'evening.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.7,-1,{rise:.4})});
still('p-idaho',()=>({map:'idaho',seed:'cedar',hour:'morning.clear'}),()=>C.route(.32,2.4,{up:2.6,rise:2.4,fov:34}));
still('p-red',()=>({map:'red',seed:'mesa',hour:'morning.clear'}),()=>C.route(.35,-.9,{up:3,rise:3.4,fov:32}));
still('p-snow',()=>({map:'snow',seed:'whiteout',hour:'morning.clear'}),()=>C.route(.55,2.6,{up:2.6,rise:2.4,fov:34}));
// a truck halfway up a ledge, so you can see what the yard's for
const ledge=(up,at,fov)=>[()=>({map:'yard',seed:'yard',hour:'morning.clear',rig:'monster'}),()=>({p:[17.7,gy(17.7,-37)+up,-37],at,fov}),{rig:1,set(){C.stand(6.7,-24.5,0,true)}}];
still('p-yard',...ledge(3,[8.4,1.5,-19.3],20));

/* ---------- the same places again, very wide, for the short tiles a phone has room for. The name goes over the left end, so what it's of sits to the right ---------- */
still('s-forest',()=>({map:'forest',seed:SHEETS[14].seed,hour:'morning.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.55,1,{up:4,rise:1,fov:15})},{grade:{ray:.1}});
still('s-burn',()=>({map:'burn',seed:'cedar',hour:'evening.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.75,1,{up:3,rise:3,fov:15})});
still('s-granite',()=>({map:'granite',seed:'tamarack',hour:'evening.clear'}),()=>{const r=to('lookout');return C.along(r,r.len*.7,-1,{turn:.1,up:3,rise:1.6,fov:15})});
still('s-idaho',()=>({map:'idaho',seed:'cedar',hour:'morning.clear'}),()=>C.route(.35,2.86,{up:3,rise:2,fov:16}));
still('s-red',()=>({map:'red',seed:'mesa',hour:'morning.clear'}),()=>C.route(.35,-.76,{up:3,rise:2.6,fov:15}));
still('s-snow',()=>({map:'snow',seed:'whiteout',hour:'morning.clear'}),()=>C.route(.55,2.05,{up:3,rise:2.8,fov:15}));
still('s-yard',...ledge(2,[8.6,1.4,-19.3],10));

/* ---------- the story, tall ---------- */
// thicker air than you'd want to drive in
const thick=k=>{AIR[3]*=k};
// where the tower's legs are, and the way to the gate, which is the side the fire's never on
const tower=()=>{const W=App.world,p=topPad(),e=to('lookout').pts.at(-6),a=Math.atan2(p.x-e.x,p.z-e.z),g=W.start;return{p,a,x:p.x+sin(a)*p.r*.55,z:p.z+cos(a)*p.r*.55,home:Math.atan2(g.x-p.x,g.z-p.z)}};
// a column of smoke going up from somewhere, already as tall as it's going to get, lit from underneath
const plume=(x,z,{n=150,wide=60,tall=230,lean=.5,lit=1,glow=0,c=[120,100,88],a=.34,s=26}={})=>{const M=F.murk(App.trail.scene,{...App.trail.L,sun:'#ffb98a',over:'#6b5b54',lit},n+10),y=App.world.height(x,z);for(let i=0;i<n;i++){const k=Math.pow(R(),.8),w=wide*(.35+k);M.put({p:[x+(R()-.5)*w+k*tall*lean,y+k*tall,z+(R()-.5)*w],v:[1.5,1,0],s:s*(.5+.9*k),grow:.2,a:a*(1-.45*k),l:200,in:.01,drag:0,c,spin:.01})}if(glow)M.m.uniforms.glow.value.set(x,y+10,z,glow);M.step(.01);return M};
// the high country: same thing, on June's own sheets
const high=(n,hour)=>()=>({map:'granite',seed:SHEETS[n].seed,hour,brief:SHEETS[n].brief}),tow=()=>App.trail;
still('j-repeater',high(101,'evening.clear'),()=>C.orb(.62,9.4,{up:1.0,rise:3.0,fov:46,side:-.9}),{set(){C.near(70,-448);C.of(72,-446,2.6);tow().repeater(72,-446,2.6,3)}});
still('j-inches',high(102,'morning.clear'),()=>C.orb(.34,8.2,{up:1.5,rise:1.5,fov:50,side:.3}),{set(){const m=App.world.bore.mouths[0];C.near(m.x+m.ux*6,m.z+m.uz*6);C.of(m.x,m.z,Math.atan2(m.ux,m.uz))}});
still('j-cole',high(103,'evening.clear'),()=>C.orb(-.95,11.5,{up:2.3,rise:.9,fov:46,side:.2}),{set(){C.near(282,-534);tow().tipped(RIDGE,280,-520,PI/2,PI/2);tow().person(277.8,-522.4,2.2,{coat:'#b9342c',hat:'cap',pose:'cross'});C.of(280,-520,PI)}});
still('j-elk',high(104,'dawn.clear'),()=>C.orb(-.75,16,{up:1.5,rise:1.5,fov:40}),{set(){C.near(-262,-318);const h=tow().herd([[-262,-318],[-259,-324.5],[-256,-309],[-272,-320],[-251,-321],[-263,-302],[-266.5,-311.5]],[-250,-150]);h.all.forEach((e,i)=>{e.yaw=[.9,2.2,-.6,1.6,-1.2,.3,-2.03][i];e.neck=e.want=[1,.1,1,.8,1,0,0][i]});h.step(.01,()=>0);C.of(-262,-318,0)}});
still('j-snow',high(105,'midday.snow'),()=>C.orb(.42,6.4,{up:1.0,rise:1.15,fov:50,side:.9}),{rig:1,set(){const r=to('lookout'),h=r.hits.filter(h=>h.t==='ledge').sort((a,b)=>b.a-a.a)[0],p=at(r,h.s),q=at(r,Math.min(r.len-2,h.s+6));C.stand(q.x,q.z,Math.atan2(-q.ux,-q.uz),true);tow().lath(p.x+p.uz*1.9,p.z-p.ux*1.9,.4);C.of(p.x+p.uz*.8,p.z-p.ux*.8,Math.atan2(p.ux,p.uz)+PI)}});
still('j-cache',high(106,'evening.clear'),()=>C.orb(.5,11,{up:1.7,rise:1.0,fov:46,side:-.8}),{set(){C.near(-206,-612);tow().camp86(-205,-617,.35);tow().stake_(-215,-611);C.of(-205,-617,.35)}});
still('j-first',sheet(5,'morning.clear'),()=>C.orb(.86,31,{up:2.2,rise:4.4,fov:46,side:-1}),{rig:1,set(){const t=tower();C.stand(t.p.x-1,t.p.z+2,2.2,true);C.of(t.p.x,t.p.z)}});
// the end of a pipe, what's stuck in it, and the creek that can't get by
still('j-plugged',sheet(14,'midday.overcast'),()=>C.orb(PI/2-.12,9.6,{up:1.7,rise:-.1,fov:46}),{set(){const h=hits('pipe')[1],W=App.world,a=Math.atan2(h.ux,h.uz),k=ROADS[W.roads[0].kind].w+1.7,u=[sin(a+PI/2),cos(a+PI/2)],m=[h.x+u[0]*k,h.z+u[1]*k],y=Math.min(h.h-.55,W.height(...m)+.23);C.near(h.x,h.z);C.of(h.x,h.z,a);const s=App.trail.scene,p=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:'#6b6e60',roughness:.14,metalness:0,transparent:true,opacity:.94,envMapIntensity:.8}));p.rotation.set(-PI/2,0,a);p.scale.set(2.1,3,1);p.position.set(m[0]+u[0]*2.2,y+.02,m[1]+u[1]*2.2);p.receiveShadow=true;s.add(p);const r=rng(5);for(let i=0;i<11;i++){const l=.5+.8*r(),q=new T.Mesh(new T.CylinderGeometry(.018+.02*r(),.028+.026*r(),l,6),new T.MeshStandardMaterial({color:['#8a6f55','#9b8062','#6f5c49'][i%3],roughness:.95})),o=.8+r()*.45,w=(r()-.5)*1.0;q.position.set(m[0]+u[0]*o+sin(a)*w,y+.05+.3*r(),m[1]+u[1]*o+cos(a)*w);q.rotation.set(PI/2+(r()-.5)*.9,r()*6.3,(r()-.5)*1.2);q.castShadow=true;s.add(q)}}});
still('j-posted',sheet(18,'morning.overcast'),()=>C.orb(2.62,7.4,{up:1.35,rise:1.15,fov:48,side:-.9}),{set(){const W=App.world,m=W.roads[0],y=W.roads[W.landings()[0].road],off=y.off===0?W.nearest(y.pts[0].x,y.pts[0].z,r=>r===m).i*4:0,B=hits('bridge').find(h=>h.s>off),x=B.x-B.ux*(B.l+5)+B.uz*4.2,z=B.z-B.uz*(B.l+5)-B.ux*4.2,h=Math.atan2(B.ux,B.uz);App.trail.board(x,z,h,'WEIGHT LIMIT 4,000 LB');C.near(B.x-B.ux*(B.l+12),B.z-B.uz*(B.l+12));C.of(x,z,h)}});
still('j-lights',sheet(18,'night.clear'),()=>C.orb(6/8*2*PI,31,{up:2.6,rise:8.5,fov:46}),{set(){const W=App.world,t=W.spots[0],n=W.line.map(t=>({x:t[0],z:t[1]})).sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z))[0];C.near(n.x,n.z);App.trail.workLights(n.x,n.z);for(const[a,b]of[[2,3],[-1.6,3.4],[.6,5]])App.trail.person(n.x+a,n.z+b,a*2);C.of(n.x,n.z)}});
still('j-overdue',sheet(14,'evening.fog'),()=>C.orb(.3,10,{up:1.5,rise:1.5,fov:46}),{clear:3,set(){const o=App.world.roads.filter(r=>r.kind==='old').sort((a,b)=>b.len-a.len)[0],p=at(o,o.len*.62),x=p.x+p.uz*.4,z=p.z-p.ux*.4,h=Math.atan2(p.ux,p.uz)+.35;C.near(x-sin(h)*6,z-cos(h)*6);App.trail.lostCar(x,z,h);C.of(x,z,h);thick(4)},grade:{bloom:.12,sat:1}});
still('j-water',sheet(5,'night.rain'),()=>C.orb(-.75,13,{up:4.2,rise:-.2,fov:42}),{rig:1,ev:2.1,set(){const W=App.world,h=hits('bridge')[1],d=W.deckOf(h);C.stand(h.x-h.ux*3,h.z-h.uz*3,Math.atan2(h.ux,h.uz),true);App.view.lights(true);Overlook.glows(App.view);W.rise=1.1;C.of(d.x,d.z,Math.atan2(d.ux,d.uz),d.y)},grade:{bloom:.1,con:.16,expo:.1}});
still('j-tank',()=>sheet(10,'midday.smoke',land('tank'))(),()=>C.orb(.1,33,{up:3.4,rise:5,fov:46}),{clear:[9,4],set(){const t=tower();C.near(t.p.x,t.p.z);C.of(t.x,t.z,t.home);plume(t.x-sin(t.home)*210,t.z-cos(t.home)*210,{glow:2})}});
still('j-second',()=>sheet(9,'morning.smoke',land('second'))(),()=>C.orb(.72,10.5,{up:1.5,rise:1,fov:42}),{set(){const q=App.world.start,s=sin(q.yaw),c=cos(q.yaw),x=q.x+c*4.6+s*5,z=q.z-s*4.6+c*5;C.near(q.x-s*8,q.z-c*8);App.trail.parked(RIDGE,x,z,q.yaw);App.trail.person(x+c*1.9+s*1.2,z-s*1.9+c*1.2,q.yaw+.7,{coat:'#b9342c'});C.of(x,z,q.yaw)}});
still('j-calls',()=>sheet(22,'midday.smoke',land('calls'))(),()=>C.orb(5/8*2*PI,14.5,{up:1.8,rise:1.2,fov:46}),{set(){const a=App.world.parkOn(pad('1404F'),.6);C.near(a.x-9,a.z-9);App.trail.leftovers('bus',a.x,a.z,a.yaw);[0,1,2].forEach(i=>App.trail.person(a.x+3.4*cos(i*1.1+.4),a.z+3.4*sin(i*1.1+.4),i*2+1,{coat:['#c98b3d','#5f7a4c','#9c4b38'][i]}));C.of(a.x,a.z,a.yaw);thick(5)}});
still('j-seven',()=>sheet(38,'night.smoke',{fire:1,burn:W=>behind(W,46,420)})(),()=>C.orb(.35,25,{up:3,over:1.2,rise:4.4,fov:46}),{clear:[9,4],ev:2.2,set(){const t=tower(),s=App.trail.scene,b=d=>[t.x-sin(t.home)*d,t.z-cos(t.home)*d];C.near(t.p.x,t.p.z);C.of(t.x,t.z,t.home);App.trail.glow(t.x,t.z,8.8,'#ffcf8a',16,16);const lit=new T.Mesh(new T.BoxGeometry(4.03,1.02,4.03),new T.MeshBasicMaterial({color:'#ffc77a',toneMapped:false,fog:false}));lit.position.set(t.x,App.world.ground(t.x,t.z)+8.82,t.z);lit.rotation.y=t.a;s.add(lit);for(const l of s.children)if(l.isHemisphereLight)l.intensity*=1.5;plume(...b(120),{n:260,wide:230,tall:150,lean:.25,glow:16,s:30,c:[120,74,52],a:.3});const E=F.motes(s,500),y=C.it.y;for(let i=0;i<360;i++){const q=b(6+R()*60),w=(R()-.5)*70;E.put({p:[q[0]+cos(t.home)*w,y+R()*30,q[1]-sin(t.home)*w],v:[2+R()*2,2+3*R(),0],s:.05+.08*R(),l:60,c:[1,.5+.25*R(),.16],a:1,drag:0,tail:.05})}E.step(.01)},grade:{bloom:.16,halo:.04}});
S['j-backburn']={...S.fire,async set(){const r=await S.fire.set(),b=F.body(),f=F.fb,s=sin(b.h),c=cos(b.h),k=Math.sign(c*f.x-s*f.z)||1,at=(r,f)=>[b.x+c*r+s*f,b.z-s*r+c*f],p=at(k*9,6),q=at(-k*1.2,-1.1);C.of(b.x,b.z,b.h,b.y);F.c0={p:[p[0],Math.max(App.world.height(...p)+1.2,b.y+.9),p[1]],at:[q[0],b.y+2.2,q[1]],fov:46};C.clear(F.c0,5);return r},cam:()=>F.c0,lens:()=>({...S.fire.lens(),ap:.008}),grade:()=>({...S.fire.grade(),grain:.006,vig:.16})};
still('j-left',()=>sheet(10,'morning.overcast',land('left'))(),()=>C.orb(6/8*2*PI+.25,13.5,{up:1.9,rise:1.6,fov:46}),{set(){const s=App.world.parkOn(pad('1480G'),.72);C.near(s.x-9,s.z-9);App.trail.leftovers('cabin',s.x,s.z,s.yaw);C.of(s.x,s.z,s.yaw)}});

/* ---------- any other day, tall. For odd jobs, by what the sky's doing ---------- */
// part way along the main road (0), or the road to the lookout (1), or the first spur (2)
const road=(n,k,dir,o)=>()=>{const W=App.world,r=[W.roads[0],to('lookout'),W.roads.find(r=>r.to==='landing')][n];return C.along(r,r.len*k,dir,{fov:46,rise:2,...o})};
still('g-morning',sheet(14,'morning.clear'),road(0,.55,1),{grade:{ray:.3}});
still('g-midday',sheet(14,'midday.clear'),road(2,.7,-1));
still('g-evening',sheet(14,'evening.clear'),road(0,.25,1),{grade:{ray:.25}});
still('g-night',sheet(18,'night.clear'),()=>{const c=road(0,.4,1)();App.view.lights(true);return c},{ev:2});
still('g-overcast',sheet(9,'midday.overcast'),road(1,.5,1));
still('g-rain',sheet(14,'midday.rain'),road(0,.1,1));
still('g-fog',sheet(22,'morning.fog'),road(0,.3,1),{set(){thick(2.2)}});
still('g-snow',sheet(14,'midday.snow'),road(1,.62,1));
still('g-smoke',sheet(9,'evening.smoke'),road(0,.4,1),{set(){thick(1.6)}});
// the commonest days get three each, so a board with four jobs on it isn't the same road four times. spur: one of the roads that ends at a landing
const spur=(n,k,dir,o)=>()=>{const r=App.world.roads.filter(r=>r.to==='landing')[n];return C.along(r,r.len*k,dir,{fov:46,rise:2,...o})};
still('g-morning-2',sheet(22,'morning.clear'),road(1,.35,1),{grade:{ray:.3}});
still('g-morning-3',sheet(22,'morning.clear'),spur(2,.85,1));
still('g-midday-2',sheet(9,'midday.clear'),road(1,.4,-1));
still('g-midday-3',sheet(22,'midday.clear'),road(1,.7,-1));
still('g-overcast-2',sheet(22,'midday.overcast'),road(1,.5,1));
still('g-overcast-3',sheet(9,'morning.overcast'),spur(0,.3,1));
}
