/* What you bring. Every rig has only so much room and can carry only so much weight, so what you pack decides what you can do when it goes wrong.
   lb and ft (cubic feet) are what it really weighs and takes up. cost is used price. once: it gets used up. lent: somebody hands it to you for a job and wants it back */
"use strict";
const GEAR={
  tools:{name:'Hand tools',lb:46,ft:1.2,cost:60,kind:'Fix it',say:'Sockets, a big hammer, wire, tape. Nothing gets fixed without them.'},
  shaft:{name:'Spare axle shaft',lb:38,ft:.4,cost:90,kind:'Fix it',once:1,say:'The one that always lets go. Half an hour and you’re whole again.'},
  spare:{name:'Full-size spare',lb:90,ft:7,cost:120,kind:'Fix it',say:'For a tire that’s cut, not just flat.'},
  plugs:{name:'Plug kit',lb:2,ft:.1,cost:15,kind:'Fix it',say:'Rope plugs and a reamer. Fixes a hole in the tread. Won’t fix a sidewall.'},
  belts:{name:'Belts and hoses',lb:4,ft:.3,cost:25,kind:'Fix it',once:1,say:'No belt means no fan and no charging.'},
  patch:{name:'Radiator patch',lb:1,ft:.05,cost:9,kind:'Fix it',once:1,say:'Epoxy and a pepper shaker. It holds long enough.'},
  alternator:{name:'Spare alternator',lb:14,ft:.3,cost:45,kind:'Fix it',once:1,say:'Lights, spark and winch all live off it.'},
  lines:{name:'Hose, clamps, brake line',lb:3,ft:.1,cost:14,kind:'Fix it',once:1,say:'Fuel leaks and brake leaks.'},
  joints:{name:'Spare u-joints',lb:4,ft:.1,cost:28,kind:'Fix it',once:1,say:'For a driveshaft that’s come apart.'},
  welder:{name:'Trail welder',lb:96,ft:1.6,cost:140,kind:'Fix it',say:'Two batteries, leads and a pack of rod. Fixes nearly anything steel.'},
  water:{name:'Water, 5 gallons',lb:44,ft:.9,cost:12,kind:'Keep going',once:1,say:'For you, and for the radiator.'},
  fuel:{name:'Fuel, 5 gallons',lb:36,ft:.9,cost:20,kind:'Keep going',once:1,say:'In a can, strapped down, outside if you can manage it.'},
  bedroll:{name:'Bedroll and stove',lb:26,ft:2.6,cost:55,kind:'Keep going',say:'Lets you wait it out: for the creek to drop, the fog to lift, the sun to come up.'},
  aid:{name:'First aid kit',lb:9,ft:.5,cost:40,kind:'Keep going',say:'A real one, in a real box.'},
  lamp:{name:'Work light',lb:4,ft:.2,cost:25,kind:'Keep going',say:'Runs on its own battery. Not much, but it isn’t the truck’s.'},
  saw:{name:'Chainsaw',lb:24,ft:1.4,cost:180,kind:'Get through',say:'A tree across the road is five minutes.'},
  bow:{name:'Bow saw',lb:3,ft:.3,cost:18,kind:'Get through',say:'A tree across the road is most of an hour.'},
  shovel:{name:'Shovel',lb:5,ft:.4,cost:22,kind:'Get through',say:'Knocks down a berm, ramps the edge of a washout, opens a plugged pipe.'},
  boards:{name:'Traction boards',lb:36,ft:1.6,cost:130,kind:'Get through',say:'Four of them. Something to climb out on.'},
  chains:{name:'Tire chains',lb:88,ft:1.4,cost:95,kind:'Get through',say:'Mud, snow, ice. Keep it under 25.'},
  air:{name:'Air compressor',lb:12,ft:.5,cost:70,kind:'Get through',say:'Air down for grip and still drive home on hard tires.'},
  strap:{name:'Tow strap',lb:8,ft:.3,cost:30,kind:'Get pulled out',say:'For pulling somebody, or being pulled.'},
  jack:{name:'Hi-lift jack',lb:29,ft:.5,cost:60,kind:'Get pulled out',say:'Changes a tire on any ground, and gets you up off whatever you’re hung on.'},
  snatch:{name:'Snatch block and line',lb:22,ft:.5,cost:85,kind:'Get pulled out',say:'Twice the pull, or half again the reach.'},
  anchor:{name:'Ground anchor',lb:30,ft:1.1,cost:160,kind:'Get pulled out',say:'Something to winch to where there isn’t a tree.'},
  axe:{name:'Splitting axe',lb:7,ft:.3,cost:34,kind:'Get through',say:'Splits rounds so they’ll burn.'},
  drone:{name:'Drone',lb:3,ft:.2,cost:420,kind:'Get through',shelf:1,say:'Two batteries. Goes up, looks at what’s ahead, and draws it on your map.'},
  litter:{name:'Litter and blankets',lb:34,ft:3.2,cost:0,kind:'Lent for this job',lent:1,say:'Folds down to nothing until you need it.'},
  marker:{name:'Survey markers',lb:18,ft:.4,cost:0,kind:'Lent for this job',lent:1,say:'Brass caps, a drill, epoxy.'}};

/* how much fits, and how much it can stand. Room comes from the body. Weight comes from the springs: it's what brings the back down two thirds of the way to the stops */
const Hold={
  room(o){const st=STYLES[o.body.style],span=o.axles.at(-1).position,base={pickup:36,wagon:33,suv:84,runner:47,van:44,flatfender:9,kei:28,cabover:260,buggy:3,cat:64,tub:14,bare:6,deckcat:120,jointed:190}[o.body.style],has=k=>o.body.parts.some(p=>p.includes(k));
    return Math.round(base*(o.body.width/st.width)*((span+o.body.tail)/(st.wb+st.tail))*(has('bed engine')?.4:1)+(has('roof rack')?12:0)+(has('toolbox')?3:0)+(has('basket')?8:0)+(o.body.back==='flatbed'?14:o.body.back==='tray'?18:o.body.back==='canopy'?9:0))},
  carry(o,P=toPhysics(o)){if(P.lanes)return Long.carry(P);const n=o.axles.length,back=P.axles.slice(Math.floor(n/2)),k=back.reduce((s,a)=>s+2*a.susp.k,0),sag=back.reduce((s,a)=>s+a.susp.up,0)/back.length*.66;return Math.round(Math.max(150,k*sag/.78/GRAV/LB)/25)*25},
  weigh(ids,tires){return ids.reduce((s,k)=>s+(k==='spare'&&tires?Math.round(wheelLb(tires)):GEAR[k]?.lb||0),0)},
  space(ids,tires){return ids.reduce((s,k)=>s+(k==='spare'&&tires?+(Math.PI*(tires.size/24)**2*tires.width/12*1.15).toFixed(1):GEAR[k]?.ft||0),0)},

  /* the build with all of it on board. The springs and brakes stay the ones it had empty, so it squats and takes its time stopping, the way a loaded truck does. stuff: [{lb, up, back}] with how high it sits off the bed and how far behind the front axle */
  load(o,stuff){const lb=stuff.reduce((s,x)=>s+x.lb,0);if(!lb)return{o,P:toPhysics(o)};const e=toPhysics(o),d=structuredClone(o),span=o.axles.at(-1).position;for(const x of stuff)if(d.rear)Long.stow(d,x.lb);else putWeight(d,x.lb,clamp((1-(x.back??this.bed(o)[2])/span)*100,-40,110),x.up??this.bed(o)[1]+10);const P=toPhysics(normalize(d));
    P.axles.forEach((a,i)=>{const b=e.axles[i].susp;for(const k of['k','F0','cb','cr','wrap','sway','friction'])a.susp[k]=b[k];if(b.drawn)a.susp.drawn=b.drawn});P.brake=e.brake;P.loaded=lb;if(P.lanes)Long.keep(P,e);return{o:d,P}},
  // the floor of wherever cargo goes: [half width, height, how far back the middle of it is], inches
  bed(o){if(o.tires.track==='long')return Long.bed(o);const s=o.body.style,span=o.axles.at(-1).position,f=o.belly+(s==='pickup'||s==='kei'?13:s==='cabover'?20:11);return[o.body.width/2-9,f,s==='pickup'?span+2:s==='kei'?span-14:s==='cabover'?span*.62:span+4]},
  /* the things you can see in the back: drums, crates, cans. Shapes for the rig's extras list. look: which model goes there (freight.js), or - for a piece of one that's already drawn */
  show(o,ids,load){const[hw,y,z]=this.bed(o),open=['pickup','kei','flatfender','buggy','cat','tub','bare','deckcat'].includes(o.body.style),rack=o.body.parts.some(p=>p.includes('roof rack')),top=o.belly+3.5+o.body.tall+5,L=[];if(!open&&!rack)return[];const box=(look,at,size,color,finish='paint',shape='box',turn=[0,0,0])=>L.push({shape,at,size,color,finish,turn,look});
    if(open)for(const d of load||[])for(let i=0;i<(d.n||1);i++){const as=d.as||(d.look==='drum'?'drum':d.look==='tank'?'tank':'crate'),x=(i%2?-1:1)*(d.n>1?hw*.46:0),q=z-6+Math.floor(i/2)*25;if(d.look==='drum'){box(as,[x,y+17,q],[22,34,22],d.color||'#4f6f58','paint','cylinder');box('-',[x,y+17,q],[23,1.6,23],'#3a4a40','metal','cylinder')}else if(d.look==='crate'){box(as,[x,y+11,q],[26,22,34],'#a98455','wood');box('-',[x,y+22.4,q],[27,1.4,35],'#8a6740','wood')}else if(d.look==='tank'){box(as,[x,y+17,q],[40,32,44],'#d6d2c0');box('-',[x,y+17,q],[41,33,3],'#5b6468','metal')}}
    const b=rack?[top,o.axles.at(-1).position*.62]:[y,z];if(rack||open){if(ids.includes('boards'))box('boards',[hw*.55,b[0]+2,b[1]],[12,3,46],'#c96e42');if(ids.includes('fuel'))box('fuel',[-hw*.6,b[0]+(rack?7:8),b[1]-20],[7,15,13],'#8f4a3c');if(ids.includes('water'))box('water',[-hw*.6,b[0]+(rack?7:8),b[1]-4],[7,15,13],'#4e6d86');if(ids.includes('jack'))box('jack',[0,b[0]+2,b[1]+12],[3,3,48],'#a8483a','metal');if(ids.includes('spare')&&!load?.length)box('spare',[hw*.1,b[0]+5,b[1]+4],[o.tires.size*.96,o.tires.width*.8,o.tires.size*.96],'#232626','paint','cylinder')}return L}
};
