/* Chapter one: Thaw. Each job says what you know going in, and its script says what you find out.
   J is the job while it's running: J.W the land, J.T the picture of it, J.sim the rig. A yield waits: for a time, for a place, or for you to do something.
   A question (what a yield or a when asks) can keep count of how long something's gone on. What happens because of it goes in whatever comes next, never in the question:
   when you come back to a job (keep.js), each question gets asked once and then taken as answered. */
"use strict";
const roadTo=(W,to)=>W.roads.find(r=>r.to===to),onRoad=(W,r,s)=>{const p=W.on_(r,s);return{x:p.x,z:p.z,r,s}},besideRoad=(W,r,s,d)=>{const p=W.on_(r,s);return{x:p.x+p.uz*d,z:p.z-p.ux*d,yaw:Math.atan2(p.ux,p.uz)}};
const faceUp=(W,r,s,dir=1)=>{const p=W.on_(r,s);return[p.x,p.z,Math.atan2(p.ux*dir,p.uz*dir)]};
const JOBS=[
{id:'first',ch:1,firm:'draw',title:'First day',sheet:5,hour:'morning.clear',at:8*60+10,pay:0,truck:'unit4',kit:['tools','shovel','water','strap','jack'],
  line:'Set a marker at the lookout and come home.',art:'lookout',
  about:'Take Unit 4 up to the old fire lookout, set a survey marker in the rock, and bring the truck back. It’s a decent road and a nice morning. That’s why it’s your first one.',
  known:['Lookout Road was open as of Friday','Dry, light wind'],unknown:'Nobody’s been up since the rain quit.',lent:['marker'],climb:'Up to the top of the sheet',
  from:W=>{const r=W.roads.find(r=>r.to==='landing'&&r.off===0&&r.kind==='good')||W.roads[0];return r.id?faceUp(W,r,r.len-6,-1):[W.start.x,W.start.z,W.start.yaw]},
  *run(J){const W=J.W,top=W.spots[0],up=roadTo(W,'lookout'),trail=roadTo(W,'top'),home={x:J.x[0],z:J.x[2]};
    J.say('june','Unit 4, Long Draw. This is June. I draw the maps, you drive them.');J.say('june','Go left on the mainline, then stay on Lookout Road till you run out of it. What you see goes on the sheet by itself.');
    J.when(()=>J.along(up)>40,()=>J.say('june','That’s Lookout Road. There’s supposed to be a tower at the top. If there isn’t, that’s worth knowing too.'));
    yield*J.drive(top,'Drive up to the lookout',{r:10});J.say('june','Nice view? Set the marker, and tell me what you can see from up there.');
    yield*J.task('Set the survey marker',9,{at:top,r:14,icon:'marker',text:'Set the survey marker',sound:'dig'});J.say('june','Got it. Clean signal. Bring it home.');
    // the hill lets go when you're nearly on top of it
    const leave=trail?W.nearest(trail.pts.at(-1).x,trail.pts.at(-1).z,r=>r!==trail):null,at=up.len-clamp(up.len*.09,95,125);J.goal('Head back down to the truck yard',home);
    yield()=>{const s=J.along(up);return s!=null&&s<at+62&&s>at||J.far(home)<60};if(J.far(home)<60){J.done();return}
    yield*J.slide(up,at,{b:11,a:3.4,keep:1});J.say('june','What was that?',{secs:2.4});J.say('you','The road just left.');J.say('june','Left where?');yield J.quiet;J.say('you','Down the hill. All of it.');yield J.quiet;
    J.say('june','Okay. You’re okay? Okay. County can look at it Thursday. I’d rather have the truck tonight.');J.ask(1);J.say('june','There’s an old road off the top. It’s bermed shut, and past that somebody’s written “Shortcut?” with a question mark. I put it on your map.');J.goal('Find another way down',home);
    J.when(()=>W.roads.some(r=>r.kind==='old'&&r.hits.some(h=>h.t==='berm'&&J.far(h)<16)),()=>J.say('june','That pile of dirt’s there to keep you out. There’s a shovel behind the seat.'));
    if(trail)J.when(()=>J.along(trail)!=null,()=>{J.say('dell','You’re where? Low range, first gear. Let the engine hold it and leave the brake alone.');J.say('dell','And look before you drive it. Stop, get out, walk down. I mean it.')});
    yield()=>J.far(home)<18&&J.still;J.say('dell','I’ll be damned.');yield J.quiet;J.done()}},

{id:'plugged',ch:1,firm:'county',title:'Plugged',sheet:14,hour:'midday.overcast',at:12*60+40,pay:520,
  line:'Three culverts to clear before it rains.',art:'rain',
  about:'Gil Ferris has three plugged pipes on Cedar Creek and no crew to send. Dig them out before tonight’s rain or the creek finds its own way across the road.',
  known:['Rain by evening','Mud where it’s soft already'],unknown:'The county’s list is from November.',wants:['shovel'],bring:'You can’t open a pipe without a shovel.',
  *run(J){const W=J.W,m=W.roads[0],up=roadTo(W,'lookout'),P=[...m.hits,...up.hits].filter(h=>h.t==='pipe').map(h=>({h,k:h.r===m.id?h.s:m.len+h.s})).sort((a,b)=>a.k-b.k).map(q=>q.h),mine=P.filter(h=>h.r===m.id),a=mine[0],b=mine[1]||P[1],c=P.find(h=>h.r===up.id&&h.s>90)||P.at(-1),fourth=mine.find(h=>h!==a&&h!==b&&h.s>b.s)||b,home={x:W.start.x,z:W.start.z};
    J.say('gil','This is Gil Ferris with the county. I appreciate this. I’ve got forty-one culverts and two guys, and one of them’s at his daughter’s wedding.');J.say('gil','Three of them on your road. Clear the front, let it run, go to the next one.');
    const dig=(h,n,mins)=>J.task('Dig out the pipe',mins,{at:h,r:12,icon:'shovel',need:['shovel'],sound:'dig',text:`Clear culvert ${n} of 3`});
    yield*dig(a,1,12);J.say('gil','That one’s running? Good. Next one’s up the road.');yield*dig(b,2,12);
    J.say('june','Radar’s moving faster than they said. You’ve got maybe an hour, or maybe that’s it on your windshield.');J.goal('Clear culvert 3 of 3',c);
    let rained=false;J.when(()=>J.far(c)<420,()=>{rained=true;J.spawn(J.weather('midday.rain',10))});yield*dig(c,3,16);if(!rained)J.spawn(J.weather('midday.rain',8));
    J.say('gil','That’s all three. Come on out of there before it gets greasy.');J.goal('Get back out to the gate',home);
    // it's the one nobody had on a list
    const G=J.blowout(fourth);yield()=>J.far(fourth)<34||J.far(home)<20;if(J.far(fourth)<34){J.say('you','Gil, there’s a creek where your road was.');J.say('gil','Which one?');yield J.quiet;J.say('gil','That one’s not on my list.');yield J.quiet;J.say('gil','Well, it is now.');
      J.say('june','You could fill it enough to get across, or winch it. Or there’s a trail from up top that comes back down below you. It’s steep, and it’s wet.')}
    yield()=>J.far(home)<18&&J.still;J.say('gil','You’re out? Good. I’ll put cones on it. I’ve got cones.');J.pay('Washout found and mapped',90);yield J.quiet;J.done()}},

{id:'posted',ch:1,firm:'timber',title:'Posted',sheet:18,hour:'morning.overcast',at:7*60+30,pay:0,
  line:'Three drums of diesel, one bad bridge.',art:'bridge',
  about:'There’s a grader up the creek road with an empty tank and a season of road to fix. It needs three drums, 390 pounds each. The thaw got under the first bridge, so it’s posted: 4,000 pounds, truck and all. Go light and make trips, ford the creek, or read the sign and go anyway.',
  known:['Bridge posted at 4,000 lb','Drums are at the first landing','$180 a drum, delivered'],unknown:'The county put the sign up from the truck window.',limit:4000,
  from:W=>{const l=W.landings()[0],r=W.roads[l.road];return faceUp(W,r,r.len-7,-1)},
  *run(J){const W=J.W,m=W.roads[0],yard=W.landings()[0],B=m.hits.filter(h=>h.t==='bridge'&&h.s>(W.roads[yard.road].off===0?W.on_(m,0)&&W.nearest(W.roads[yard.road].pts[0].x,W.roads[yard.road].pts[0].z,r=>r===m).i*4:0))[0],deck=W.deckOf(B),site=onRoad(W,m,Math.min(m.len-60,B.s+300)),G=besideRoad(W,m,site.s,4.4);
    J.T.grader?.(G.x,G.z,G.yaw);W.posts.push({x:G.x,z:G.z,r:1.5,h:3,y:0});J.sign(B,'WEIGHT LIMIT 4,000 LB');let left=3,there=0,now=0,fell=false;const DR=390;
    const carry=n=>{now=n;J.cargo=n?[{name:'Diesel drum',lb:DR,n,look:'drum',high:17}]:[];J.repack()};
    J.say('tess','This is Tess Halvorsen. Drums are on the landing next to you. Roy’s just up the road with a grader that won’t start.');J.say('tess','I pay by the drum. I don’t care how you get them there.');
    J.goal('Take three drums to the grader',site);
    // loading and unloading, wherever it makes sense
    J.tasks.push({name:'Load a drum',sub:'390 lb each',mins:4,icon:'drumi',main:1,near:()=>J.far(yard)<17&&left>0&&now<3,go(){left--;carry(now+1);App.toastG(`${plural(now,'drum')} on. ${n0(J.weight)} lb with everything.`)}},{name:'Take a drum off',mins:3,icon:'drumi',near:()=>J.far(yard)<17&&now>0,go(){left++;carry(now-1);App.toastG(`${now?plural(now,'drum')+' on':'Empty'}. ${n0(J.weight)} lb.`)}},
      {name:'Pump the diesel into the grader',mins:8,icon:'drumi',main:1,near:()=>J.far(site)<15&&now>0,go(){there+=now;J.pay(`${plural(now,'drum')} of diesel, delivered`,now*180);carry(0);J.say('roy',there===1?'That’s one. She’ll turn over on one. She won’t get far.':there===2?'Two. One more and I can work till Friday.':'That’s the lot. Hear that? That’s a happy engine.')}});
    // the bridge knows what you weigh
    const deckAt=()=>{const x=J.x[0]-deck.x,z=J.x[2]-deck.z;return Math.abs(x*deck.ux+z*deck.uz)<deck.l*.9&&Math.abs(x*deck.uz-z*deck.ux)<deck.w+.4};let groan=0;
    J.when(()=>J.far(B)<42&&!fell,()=>J.say('june',`Bridge ahead. It’s posted 4,000. You’re at ${n0(J.weight)}.`));
    const watch=()=>{if(fell||!deckAt())return false;const over=J.weight/4000;if(over<=1.005)return false;const v=Math.hypot(J.sim.ch.v[0],J.sim.ch.v[2]);groan+=(over-1)*(1+v*.35)*.022;if(groan>.02&&!(J.creaked>J.run.time)){J.creaked=J.run.time+1.3;Sound.play('groan',{vol:clamp(.35+groan*2,0,1),rate:.85+.3*Math.random()});App.quake=.25}return groan>=1};
    J.when(watch,()=>{fell=true;Sound.play('timbers',{vol:1});App.quake=1;J.T.dropDeck(deck);B.known=1;J.say('june','What was that noise?');J.say('you','That was the bridge.');J.say('tess','I’m going to pretend I didn’t hear that, and you’re going to pretend you know how it happened.');J.pay('One bridge',-260);J.hurtBridge=1});
    yield()=>there>=3||there>0&&J.quit;J.say('tess',fell?'Fuel’s there, and I owe the county a bridge. Come on home.':'All three and I’ve still got a bridge. Come on home.');J.goal('Back to the landing',yard);J.tasks.length=0;
    // on the way out, something under the hood lets go
    let hit=false;yield()=>{const s=J.along(m);if(!hit&&s!=null&&s<site.s-90){hit=true;J.trouble('belt');J.say('dell','That squeal and then no squeal? That was your fan belt. Watch the needle. If it climbs, stop and let it sit.')}return J.far(yard)<16&&J.still};
    if(!fell)J.pay('Bridge still standing',80);yield J.quiet;J.done()}},

{id:'lights',ch:1,firm:'electric',title:'The lights are out',sheet:18,hour:'night.clear',at:1*60+50,pay:760,
  line:'260 pounds of steel to the tower, before five.',art:'tower',
  about:'The wind took an arm off the tower by the lookout and the hospital’s on its generator until five. Hob’s crew walked in. What they need is too heavy to walk. The road around is three miles with trees coming down on it. The trail’s a mile, and it’s straight up.',
  known:['Dark, and it’s blowing','Trees down on the long way, more by the minute','The generator’s good till 5:00'],unknown:'How many trees.',cargo:[{name:'Crossarm and insulators',lb:260,n:1,look:'crate',high:14}],by:5*60,wants:['saw','bow','lamp'],bring:'A saw. Anything that makes light.',
  *run(J){const W=J.W,m=W.roads[0],up=roadTo(W,'lookout'),trail=roadTo(W,'top'),top=W.spots[0],T=W.line.map(t=>({x:t[0],z:t[1]})).sort((a,b)=>Math.hypot(a.x-top.x,a.z-top.z)-Math.hypot(b.x-top.x,b.z-top.z))[0],near=W.nearest(T.x,T.z,r=>r===up),spot={x:W.web().x[near.k],z:W.web().z[near.k]};J.T.workLights?.(T.x,T.z);
    // what's already down, on the long way
    for(const f of[.16,.42,.61,.83])J.treeDown(up,up.len*f,{quiet:1,fat:.2+.11*J.rng(),k:(J.rng()-.5)*.7});
    J.say('hob','Hob Lindgren, Inland Electric. I’ve got four men on a hill and nothing to bolt up there. You see our lights yet? You will.');J.say('hob','Hospital says five o’clock. I say sooner.');
    J.say('june','Lookout Road goes all the way around. It’s good gravel with trees on it. The Shortcut leaves the main at the third bridge and goes straight at it. Your call.');
    J.goal('Get the steel up to the tower',spot);J.late={at:5*60,go:()=>{J.say('hob','That’s five. They’ve switched to batteries over there. Keep coming.');J.slow=1}};
    // the wind isn't finished
    let next=70;J.when(()=>{const q=W.roadHere(J.x[0],J.x[2]);if(!q||J.run.time-J.t0<next||J.falls>3)return false;const r=q[4],f=J.sim.ch.R,p=W.on_(r,q[1]),way=Math.sign(f[2]*p.ux+f[8]*p.uz)||1,s=q[1]+way*38;if(s<30||s>r.len-30||r.kind==='main')return false;J.falls=(J.falls||0)+1;next=J.run.time-J.t0+120;J.treeDown(r,s,{fat:.21+.08*J.rng(),k:(J.rng()-.5)*.6});return J.falls>=3},()=>{});
    J.when(()=>J.far(spot)<560&&J.run.time-J.t0>40,()=>{J.trouble('alternator');J.say('dell','Voltage light? That’s the alternator. You’re on the battery now, so what you’ve got is what you’ve got. Lights first, then everything else.');J.say('dell','If you brought a spare, now’s good. If you didn’t, drive while you can see.')});
    yield()=>J.far(spot)<17&&J.still;J.say('hob','Right here. Two of you on that end.');yield*J.task('Unload the steel',7,{at:spot,r:18,icon:'crate',text:'Unload the steel'});J.cargo=[];J.repack();const mins=Math.round(5*60-J.now);J.pay('Steel on the hill',0);if(mins>0)J.pay(`${mins} minutes to spare`,Math.min(200,mins*3));J.late.done=true;
    yield 2;J.say('hob','Watch the town.');yield 1.2;const town=J.T.townOn?.(spot);if(town)J.gaze(town.x,town.z,9);yield 4.4;J.say('hob','There she is.');yield 2;yield J.quiet;J.done()}},

{id:'overdue',ch:1,firm:'rescue',title:'Overdue',sheet:14,hour:'evening.fog',at:16*60+20,pay:240,
  line:'Two people, one car, a road that closed in 1991.',art:'fog',
  about:'Ed and Ruth Sorley went for a drive on Tuesday. It’s Wednesday. Nell has one tire track going past the berm on 1431, a road that closed in 1991. It’ll freeze tonight. Find them, and bring them back easy.',
  known:['One track, going in','Fog now, freezing after dark'],unknown:'How far they got.',lent:['litter'],wants:['aid','strap','bedroll'],bring:'First aid. A strap. Something warm.',
  *run(J){const W=J.W,old=W.roads.filter(r=>r.kind==='old').sort((a,b)=>b.len-a.len)[0],s=old.len*.62,at=besideRoad(W,old,s,.4),home={x:W.start.x,z:W.start.z},gate=onRoad(W,old,14);J.T.lostCar?.(at.x,at.z,at.yaw+.35);W.posts.push({x:at.x,z:at.z,r:1.1,h:1.4,y:0});
    J.say('nell','This is Nell. You’re the only one I’ve got who’s driven that side. So here’s what I know, and it’s not much.');J.say('nell','They like old roads. They told the lady at the gas station they were going to look for one.');
    yield*J.drive(gate,'Follow the track to the old road',{r:24,stop:0});J.say('june','That’s it. 1431, closed. The track goes over the berm. In a station wagon. Good for them, I guess.');J.goal('Find Ed and Ruth',null);
    let honked=0;yield()=>{const d=J.far(at);if(d<230&&!honked){honked=1;Sound.play('horn',{vol:.25});J.say('june','Stop a second. Was that a horn?')}if(d<110&&honked<2){honked=2;App.goal={x:at.x,z:at.z}}return d<17&&J.still};
    J.say('ruth','Oh, thank goodness. Ed, somebody’s here. Ed says he’s fine. He’s not fine.');J.say('ed','I’m fine.');J.say('ruth','He slipped getting out to look at the road. It’s his back or his ribs, we’ve been arguing about it.');
    yield*J.task('Get Ed onto the litter',12,{at,r:19,icon:'person',text:'Get Ed and Ruth into the truck'});J.cargo=[{name:'Ed and Ruth',lb:335,n:1,high:20}];J.repack();if(!J.has('aid'))J.say('nell','No kit? Then drive like he’s made of eggs.');
    // now it matters how you drive
    J.soft={g:J.has('aid')?1.55:1.15,hit:n=>{if(n===1)J.say('ed','Oof.');else if(n===3)J.say('ruth','Ed says to slow down. He said it differently.');else if(n===6)J.say('ed','Is there a road on this road?');else if(n===10)J.say('ruth','Please.')}};J.jolts=0;J.goal('Take them down easy',home);
    J.when(()=>J.far(at)>140,()=>J.spawn(J.weather('night.fog',12)));J.when(()=>J.far(at)>330,()=>{J.trouble('tire');J.say('you','Flat. Give me a few minutes.');J.say('ed','I’ve got all day. Apparently.')});
    yield()=>J.far(home)<20&&J.still;const n=J.jolts;J.pay(n<4?'Smooth ride':n<9?'Mostly smooth ride':'He’ll live',n<4?160:n<9?70:0);J.say('nell','I’ve got them. Somebody get that man a blanket he can’t refuse.');J.say('ruth','You drive very nicely.');yield J.quiet;J.done()}},

{id:'water',ch:1,firm:'draw',title:'High water',sheet:5,hour:'night.rain',at:5*60+5,pay:900,
  line:'Two people across the creek, and the creek’s coming up.',art:'flood',
  about:'It’s been raining on snow for three days. Dell and Roy are at the far landing with the grader, and there’s a log jam letting go upstream. Go get them before the bridges do.',
  known:['Two bridges in, and the water’s at the boards','Roy graded the road to the landing on Thursday','Rain till morning'],unknown:'Whether you’re coming back the same way.',open:W=>{const r=W.roads.find(r=>r.no==='1450G');for(const h of r?[...r.hits]:[])if(h.t!=='log')W.heal(h)},wants:['bedroll','saw','boards','strap'],bring:'Pack like you’re staying.',
  *run(J){const W=J.W,m=W.roads[0],br=m.hits.filter(h=>h.t==='bridge').sort((a,b)=>a.s-b.s),pads=W.landings(),site=pads.find(l=>l.name.endsWith('1450G'))||pads.at(-1),home={x:W.start.x,z:W.start.z},line=W.roads.find(r=>r.faint),pass=J.oldLine(line,[-608,608]),on=(s,f)=>{const p=pass.pts.find(p=>p.s>=s)||pass.pts.at(-1);J.when(()=>J.far(p)<26,f)};
    J.say('june','Everybody’s awake, so talk to me. Water’s over the marks at the first bridge. It’s still a bridge.');J.say('dell','We’re fine. We’d be more fine somewhere else.');J.goal('Get to Dell and Roy',site);
    J.when(()=>J.far(br[0])<60||J.along(m)>br[0].s-50,()=>J.spawn(J.flood(.35,40)));J.T.workLights?.(site.x,site.z,1);{const g=W.parkOn(site);J.T.grader?.(g.x,g.z,g.yaw);for(const t of[-2.4,0,2.4])W.posts.push({x:g.x+Math.sin(g.yaw)*t,z:g.z+Math.cos(g.yaw)*t,r:1.1,h:3,y:W.height(g.x,g.z)})}
    yield()=>J.far(site)<20&&J.still;J.say('dell','Took you long enough. Roy’s got his lunch. He’s not leaving his lunch.');yield*J.task('Load up Dell and Roy',5,{at:site,r:22,icon:'person',text:'Pick up Dell and Roy'});J.cargo=[{name:'Dell and Roy',lb:390,n:1,high:22}];J.repack();J.goal('Get back across the creek',home);
    // the jam goes
    yield 5;Sound.play('slide',{vol:.8,rate:.9});App.quake=.8;J.say('roy','What the hell is that?');J.say('dell','That’s the jam. That’s every log on this creek.');J.spawn(J.flood(1.95,16));for(const h of br.slice(1)){const d=W.deckOf(h);if(d)J.T.dropDeck(d);h.shut=h.known=1}
    yield()=>br.slice(1).some(h=>J.far(h)<46);J.say('dell','Stop. Stop stop stop.');yield J.quiet;J.say('dell','That was a bridge.');J.say('june','Second one’s gone, third one’s gone. The first one’s still up, but the water’s over it and there’s no road to it from where you are. Every road on your side ends on your side.');yield J.quiet;yield 1.5;
    J.say('june','Hold on.');yield 3;J.say('june','There’s a pencil line. It’s on the back of the ’86 sheet. No name on it. It goes up from your landing, over the top, and comes down right above the first bridge. There’s a bearing, and it says “mind the trees.”');J.say('dell','That’s Walt. That’s Walt’s writing.');yield J.quiet;
    J.showLine(line);J.goal('Follow Walt’s line over the ridge',pass.top);J.say('june','It’s forty years old. I don’t know what’s there. Look for where the trees are thin.');J.sleep={name:'Wait for daylight',mins:40,go:()=>J.spawn(J.weather('dawn.overcast',10))};
    let dawn=0;yield()=>{if(!dawn&&J.far(pass.top)<130){dawn=1;J.spawn(J.weather('dawn.clear',16))}return J.far(pass.top)<13&&J.still};J.sleep=null;
    J.gaze(pass.top.x+300,pass.top.z-60,7);yield 1.4;J.say('roy','Would you look at that.');yield 3.4;J.say('dell','There’s something in the rock.');yield*J.task('Look at the marker',2,{at:pass.top,r:15,icon:'marker',text:'See what’s in the rock'});J.say('you','It’s a survey cap. Brass. “W.H. 1986.” There’s an arrow on it.');J.say('june','Pointing where?');yield J.quiet;J.say('you','North.');yield 2.5;J.say('june','There’s nothing north of you. That’s the edge of the paper.');yield J.quiet;
    J.goal('Bring them home',home);
    on(pass.top.s+260,()=>{J.say('roy','My wife packed two sandwiches. I want it on the record that I’m offering one.');J.say('dell','What kind?');J.say('roy','I’m not offering it now.')});
    on(pass.len*.52,()=>{J.say('june','How’d he get a truck through here in ’86?');J.say('dell','He walked it first. Took him three weeks. Came back with a beard and wouldn’t say where he’d been.')});
    on((line.hits.find(h=>h.t==='ford')?.s||700)-60,()=>{J.say('june','There’s water coming up on the line. He wrote “small here” next to it.');J.say('dell','It was small then.')});
    on(pass.len*.86,()=>{J.say('june','Dell. You were on that crew. Did he find a way north?');J.say('dell','He said he didn’t.');J.say('june','That’s not what I asked.')});
    const b1=br[0],past=W.on_(m,b1.s-20);J.when(()=>J.far(b1)<48,()=>{J.goal('Get over the first bridge',home);J.say('june','That’s the last one, and that’s eight inches of water over the boards. The posts are at the corners. Stay between them and don’t stop.');J.when(()=>J.along(m)!=null&&J.along(m)<b1.s-16,()=>{const d=W.deckOf(b1);if(d){J.T.dropDeck(d);b1.shut=b1.known=1;Sound.play('timbers',{vol:1});App.quake=.7}J.say('dell','Don’t look back.');J.say('roy','I looked back.');J.goal('Go home',home)})});
    yield()=>J.far(home)<22&&J.still;J.say('marlene','I’ve got coffee on. Everybody. Inside.');J.pay('Everybody home',200);yield J.quiet;J.done()}}
];
