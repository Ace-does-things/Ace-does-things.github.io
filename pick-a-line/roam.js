/* Open country, for the rest of the game: starting where you left off, what's worth stopping for, filling the tank, and what the map says about a spot.
   The land's in wilds.js, the picture's in frontier.js, the paper's in folio.js. */
"use strict";
const Roam={
  home:null,                                                             // set when you've asked for the start instead of where you were
  get on(){return!!App.world?.open_},
  // where to put you down in this world, if you've been here. at: somewhere in particular
  was(word,at){if(at)return{x:at[0],z:at[1],a:at[2]||0};if(this.home===word){this.home=null;return null}const s=Folio.of(String(word).trim().toLowerCase()).at;return s&&Number.isFinite(s.x+s.z+s.a)?s:null},
  // forget the ground that's built and go somewhere else. Nothing on the map is lost
  go(x,z,a){App.world.key=null;App.anew([x,z,a])},
  // once the truck's on the ground. If the game got closed in the middle of a drive, the tank and the tires are how you left them
  begin(sim,run,again){const f=App.trail.paper,s=Folio.of(f.word),k=s.at;App.pin=s.pin&&Number.isFinite(s.pin.x+s.pin.z)?s.pin:null;this.t=0;this.pump=null;this.here='';run.miles=0;if(again&&k?.live&&k.rig===run.rig&&k.v===run.v){if(k.burn>0){sim.burn=Math.min(k.burn,sim.had*.97)}if(k.psi)sim.setPsi(k.psi);run.psi=sim.psi}f.look(sim.ch.x[0],sim.ch.x[2]);this.tick(9)},
  // what to write down: the last place it stood on its own wheels
  spot(live){const{sim,D,run}=App,x=sim?.ch.x;if(!x)return{};const R=sim.ch.R,l=D.safe[D.safe.length-1],q=R[4]>.86||!l?[x[0],x[2],Math.atan2(R[2],R[8])]:l;return{at:{x:+q[0].toFixed(2),z:+q[1].toFixed(2),a:+q[2].toFixed(3),...(live?{live:1,rig:run.rig,v:run.v,burn:+(sim.burn||0).toFixed(1),psi:+sim.psi.toFixed(1)}:{})},pin:App.pin?{x:Math.round(App.pin.x),z:Math.round(App.pin.z)}:null}},
  save(live=true){App.trail?.paper?.save(this.spot(live))},

  /* a few times a second: which sheet this is, and whether you've pulled up to something that has gas */
  tick(dt){if((this.t-=dt)>0)return;this.t=.3;const{sim,world:w,run}=App,x=sim.ch.x,t=w.tract(x[0],x[2]);if(t&&t.name!==this.here)this.here=t.name;run.miles=App.D.dist/1609.34;
    let p=null;for(const f of t?.finds||[]){const q=f.pump??=Places.pump(t,f)||0;if(q&&Math.hypot(q.x-x[0],q.z-x[2])<sim.P.half+sim.P.nose+1.6)p=f}const fuel=sim.P.fuel;if(!p||fuel.kind==='reactor'){this.pump=null;return}
    if(this.pump===p||Math.hypot(sim.ch.v[0],sim.ch.v[2])>.35)return;this.pump=p;const had=App.burned();if(had<(fuel.kind==='electric'?3:.4))return;const min=Math.round(2+had*.25);sim.burn=0;if(sim.dry){sim.dry=false;if(!sim.drown)sim.dead=false;sim.units.forEach(u=>u.reset())}run.time+=60*min;Sound.play('compressor',{vol:.35,rate:.7,len:1.6});Hands.sync();App.toast(`${fuel.kind==='electric'?'Charged up':'Filled it up'}. ${had<10?had.toFixed(1):n0(had)} ${FUEL[fuel.kind].unit}.`,'good',4)},
  // pulling up to one for the first time. Says what it is, and it stays on the map
  got(p){const w=App.world;if(w.found.has(p.id))return;const f=App.trail.paper,top=p.kind==='lookout';f.got(p);App.trail.reach(p.id);App.save();if(p.kind==='landing')return;Sound.bell(top?'summit':'flag');if(top){f.look(p.x,p.z,12);App.toast(`${p.name}, ${n0(p.y*FTM)} feet. Everything you can see from up here is on your map now.`,'good',7)}else App.toast(`${p.name}. ${Places.SAY[p.what]||''}`.trim(),'good',5.5)},
  // the small print under the name
  info(){const f=App.trail.paper,r=App.D.road,m=f.ink/1609.34;return`${r?r.name||r.no:'Off the road'}, ${m<10?m.toFixed(1):n0(m)} miles of road mapped`},
  paused(){const f=App.trail.paper,n=[...f.places.values()].filter(p=>p.got&&p.kind!=='landing').length,m=f.ink/1609.34;return`${m<10?m.toFixed(1):n0(m)} miles of road on paper${n?`, and ${plural(n,'place')} found`:''}. Dashes are roads you’ve seen but not driven. It keeps going in every direction.`},

  /* ---------- the big map ---------- */
  // how high a spot is, however far off
  high(x,z){const w=App.world;return w.tract(x,z)||w.vast.has(x,z)?w.land.at(x,z):w.atlas.coarse(x,z,2)},
  about(x,z){const w=App.world,f=App.trail.paper,near=[...f.places.values()].find(p=>Math.hypot(p.x-x,p.z-z)<70),r=f.road(x,z),t=w.tract(x,z),ft=d=>d*FTM<1000?n0(Math.round(d*FTM/10)*10)+' ft':n1(d/1609.34)+' mi';return[near?near.name:t?t.name:'Out there',r?r.d<18?`On ${r.name}.`:`${ft(r.d)} from ${r.name}.`:'No road you know of goes near it.']},
  // how far it is across something nice and round, for the bar along the bottom
  bar(m){return[[16093.4,'10 miles'],[8046.7,'5 miles'],[3218.7,'2 miles'],[1609.34,'1 mile'],[804.67,'Half a mile'],[304.8,'1,000 ft'],[152.4,'500 ft'],[60.96,'200 ft']].find(o=>o[0]<m)||[30.48,'100 ft']},
  // the corner of the map: which way's north, and how long that is on the ground. x, y: the bottom right
  key(g,x,y,k,ui,most){const[len,name]=this.bar(most/k),l=len*k,ink='#4a4339';g.save();g.fillStyle='#e8dcc4d8';g.fillRect(x-l-14*ui,y-30*ui,l+42*ui,36*ui);g.strokeStyle=g.fillStyle=ink;g.lineWidth=1.8*ui;g.beginPath();g.moveTo(x-l,y-8*ui);g.lineTo(x-l,y-2*ui);g.lineTo(x,y-2*ui);g.lineTo(x,y-8*ui);g.stroke();g.font=`600 condensed ${13*ui}px Saira,sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(name,x-l/2,y-13*ui);g.translate(x+15*ui,y-13*ui);g.beginPath();g.moveTo(0,-14*ui);g.lineTo(5*ui,1*ui);g.lineTo(0,-2.4*ui);g.lineTo(-5*ui,1*ui);g.closePath();g.fill();g.font=`700 ${12*ui}px Saira,sans-serif`;g.fillText('N',0,12.5*ui);g.restore()}
};
