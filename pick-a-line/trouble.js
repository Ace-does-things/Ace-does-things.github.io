/* The deck of things that go wrong with a rig. Each one does the real thing to the simulation: no belt means no air through the radiator, so it gets hot because it's hot.
   hit: what happens. ways: what you can do about it, best first. need: gear it takes. mins: how long it takes out there. If you brought nothing, there's always some way to limp */
"use strict";
const TROUBLE={
  belt:{name:'Fan belt’s gone',icon:'belt',sound:'squeal',hit(J){J.sim.cool=J.sim.P.fans?.5:.10;J.flat=true},say:'No fan. It’ll get hot anywhere it’s working hard and moving slow.',
    ways:[{name:'Put the spare belt on',need:['tools','belts'],mins:12,go(J){J.sim.cool=1;J.flat=false;return true}},{name:'Pour water over the radiator',need:['water'],mins:3,keep:1,if:J=>J.sim.temp>98,go(J){J.sim.temp=Math.max(80,J.sim.temp-38)}}]},
  radiator:{name:'Hole in the radiator',icon:'drop',hit(J){J.sim.cool=.42;J.leaks=.0035},say:'It’s losing water. The longer you wait, the less there is to work with.',
    ways:[{name:'Patch it and top it off',need:['patch','water'],mins:14,go(J){J.leaks=0;J.sim.cool=.92;J.sim.temp=Math.max(80,J.sim.temp-30);return true}},{name:'Pinch the tubes shut',need:['tools'],mins:20,go(J){J.leaks=0;J.sim.cool=Math.max(.34,J.sim.cool*.9);return true}},{name:'Top it off and keep moving',need:['water'],mins:4,keep:1,go(J){J.sim.cool=Math.max(J.sim.cool,.42);J.sim.temp=Math.max(82,J.sim.temp-34)}}]},
  alternator:{name:'Alternator quit',icon:'bolt',hit(J){J.flat=true},say:'You’re running on the battery, and the battery’s running down. Lights and winch go first.',
    ways:[{name:'Bolt on the spare',need:['tools','alternator'],mins:18,go(J){J.flat=false;J.charge=1;return true}},{name:'Set up the work light',need:['lamp'],mins:2,go(J){J.torch=1;return false},once:1}]},
  tire:{name:'Cut a sidewall',icon:'tire',hit(J){const w=J.pick(J.sim.wheels.filter(w=>!w.flat&&!w.ax.a.wheel.belt));if(!w)return;w.flat=true;w.cut=true;w.told=true;J.wheel=w},say:'A plug won’t hold in a sidewall.',
    ways:[{name:'Put the spare on',need:['tools','spare'],mins:J=>J.has('jack')?14:28,go(J){J.wheel.flat=J.wheel.cut=false;J.sim.setPsi(J.sim.psi);J.wheel=null;return true}}]},
  puncture:{name:'Picked up a nail',icon:'tire',hit(J){const w=J.pick(J.sim.wheels.filter(w=>!w.flat&&!w.ax.a.wheel.belt));if(!w)return;w.flat=w.hole=w.told=true;J.sim.setPsi(J.sim.psi);J.holed=w},say:'A hole in the tread. That one you can fix.',
    ways:[{name:'Plug it and fill it back up',need:['plugs','air'],mins:9,go(J){J.holed.flat=J.holed.hole=false;J.sim.setPsi(J.sim.psi);return true}},{name:'Plug it and use the hand pump',need:['plugs'],mins:26,if:J=>!J.has('air'),go(J){J.holed.flat=J.holed.hole=false;J.sim.setPsi(J.sim.psi);return true}},{name:'Put the spare on',need:['tools','spare'],mins:J=>J.has('jack')?14:28,go(J){J.holed.flat=J.holed.hole=false;J.sim.setPsi(J.sim.psi);return true}}]},
  driveshaft:{name:'Front driveshaft came apart',icon:'shaft',hit(J){for(const a of J.sim.axles)if(a.a.z>0&&a.a.driven)a.on=false},say:'You’ve got rear wheels and that’s it.',
    ways:[{name:'Put new joints in it',need:['tools','joints'],mins:26,go(J){for(const a of J.sim.axles)a.on=true;return true}},{name:'Weld it back together',need:['welder'],mins:34,go(J){for(const a of J.sim.axles)a.on=true;return true}}]},
  brakes:{name:'Lost a brake line',icon:'drop',hit(J){J.sim.brk=.14},say:'The pedal’s on the floor. Your gears are your brakes now. Stay in low.',
    ways:[{name:'Patch the line and bleed it',need:['tools','lines'],mins:20,go(J){J.sim.brk=1;return true}},{name:'Pinch that corner off',need:['tools'],mins:8,once:1,if:J=>J.sim.brk<.5,go(J){J.sim.brk=.62}}]},
  leak:{name:'Fuel line rubbed through',icon:'drop',hit(J){J.drips=.00042},say:'You can smell it.',
    ways:[{name:'Cut out the bad piece',need:['tools','lines'],mins:10,go(J){J.drips=0;return true}},{name:'Wrap it and hope',need:['tools'],mins:9,once:1,go(J){J.drips*=.25}}]}};
// breaks the physics does on its own, answered the same way
const BROKE=J=>{const o=[],S=J.sim,two=S.axles.length<3;for(const w of S.wheels){const n=`${w.ax.a.z>0?'front':'rear'} ${w.side>0?'left':'right'}`;
    if(w.broke&&w.how==='joint')o.push({key:'joint'+n,name:`Put a new joint in the ${n}`,icon:'shaft',need:['tools','joints'],mins:34,go(){w.broke=false;w.snap=0}});
    if(w.broke)o.push({key:'shaft'+n,name:`Swap the ${n} shaft`,icon:'shaft',need:['tools','shaft'],mins:30,go(){w.broke=false;w.snap=0}});
    if(w.broke&&w.how!=='joint')o.push({key:'weld'+n,name:`Weld the ${n} shaft and hope`,sub:'It won’t take what a new one would',icon:'shaft',need:['welder'],mins:45,go(){w.broke=false;w.snap=.012}});
    if(w.flat&&!w.cut&&!w.hole)o.push({key:'bead'+n,name:`Seat the ${n} tire back on the rim`,icon:'tire',need:['tools',J.has('air')?'air':'strap'],mins:J.has('air')?10:22,go(){w.flat=false;w.kp=0;S.setPsi(S.psi)}});
    if(w.bent)o.push({key:'rod'+n,name:`Straighten the ${n} tie rod`,icon:'shaft',need:[J.has('welder')?'welder':'tools'],mins:J.has('welder')?22:15,go(){w.bent*=J.has('welder')?0:.35;if(Math.abs(w.bent)<.015)w.bent=0;w.told=false}})}
  // an axle that's come apart inside isn't getting fixed out here. You can stop it from grinding, though
  for(const a of S.axles){const n=two?a.i?'rear':'front':'axle '+(a.i+1);if(a.strip&&!a.free)o.push({key:'pull'+n,name:`Pull the ${n} driveshaft`,sub:S.axles.some(q=>q.a.driven&&!q.strip)?'Quits the grinding. You drive out on what’s left':'Quits the grinding. It still isn’t going anywhere',icon:'shaft',need:['tools'],mins:14,go(){a.free=true}});
    if(a.sag>.012)o.push({key:'brace'+n,name:`Weld a brace under the ${n} axle`,sub:'It won’t be straight. It’ll be straighter',icon:'shaft',need:['welder'],mins:50,go(){a.sag*=.35}})}
  // people really do this
  if(S.bow>.12){if(S.P.winch>0)o.push({key:'pullframe',name:'Chain it to a tree and winch it straight',sub:'It gets most of the way there',icon:'hook',need:['strap'],mins:70,sound:'winch',go(){S.bow=S.bow>.35?S.bow*.3:0}});else o.push({key:'plateframe',name:'Weld a plate over it',sub:'It stays crooked. It quits getting worse',icon:'bolt',need:['welder'],mins:55,go(){S.bow*=.6}})}
  if(App.light?.()===0&&!J.torch)o.push({key:'strap',name:'Strap the work light to the bumper',sub:'Nothing else up front works anymore',icon:'bolt',need:['lamp'],mins:3,go(){J.torch=1}});
  // a motor that's been over-revved. You can put some of that right with a hammer, if it's the kind with pushrods
  for(const u of S.units)if(u.bent&&u.gone!=='rod'&&!u.trued){const d=Forge.from(Shop.o.engine),easy=['push','port','flat','di','idi'].includes((Shop.o.engine.design||d).head);if(easy)o.push({key:'valves',name:'Straighten the pushrods and set the valves',sub:'It’ll run better. It won’t run right',icon:'wrench',need:['tools'],mins:55,go(){u.bent=Math.floor(u.bent/2);u.trued=true;if(u.gone){u.gone='';S.dead=!!S.dry;u.reset()}}})}
  if(S.dead&&!S.dry&&!S.units.some(u=>u.gone))o.push({key:'drown',name:'Pull the plugs and clear the water out',icon:'drop',need:['tools'],mins:35,go(){S.dead=false;S.drown=0;S.units.forEach(u=>u.reset())}});
  if(S.dry)o.push({key:'dry',name:'Pour in the spare fuel',icon:'drop',need:['fuel'],mins:4,go(){S.had=S.burn+5*FUEL[S.P.fuel.kind].mj*1e6;S.dry=S.dead=false;S.units.forEach(u=>u.reset())}});return o};
