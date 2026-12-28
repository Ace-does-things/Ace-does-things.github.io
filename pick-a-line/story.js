/* The North Line. Who's in it, who's paying, and every job, as plain data plus a script for each one. STORY.md is the whole thing on paper.
   Places are asked for, not typed in, so a job finds the third culvert or the far landing by looking. */
"use strict";
const PEOPLE={
  marlene:{name:'Marlene Haskett',role:'Long Draw'},dell:{name:'Dell Oakes',role:'The shop'},june:{name:'June Takala',role:'Maps and radio'},walt:{name:'Walt Haskett',role:'Founder'},
  gil:{name:'Gil Ferris',role:'County roads'},tess:{name:'Tess Halvorsen',role:'Halvorsen Timber'},hob:{name:'Hob Lindgren',role:'Inland Electric'},nell:{name:'Nell Whitcomb',role:'Search and rescue'},
  roy:{name:'Roy',role:'Grader operator'},ed:{name:'Ed Sorley',role:''},ruth:{name:'Ruth Sorley',role:''},you:{name:'You',role:''}};
const FIRMS={
  draw:{name:'Long Draw Field Company',short:'Long Draw',color:'#d89a4e',wants:'Roads found, sheets filled in'},
  county:{name:'Cedar County Road & Bridge',short:'Cedar County',color:'#718a9b',wants:'Light on bridges, handy with a shovel'},
  timber:{name:'Halvorsen Timber',short:'Halvorsen Timber',color:'#747f5c',wants:'Hauling, low gears, springs that hold'},
  electric:{name:'Inland Electric Co-op',short:'Inland Electric',color:'#668b91',wants:'Straight up, at night, in weather'},
  rescue:{name:'Kaniksu Search & Rescue',short:'Search & Rescue',color:'#c96e42',wants:'Quick, and a soft ride home'}};
// the 1986 sheets. seed is the word the land grows from. what: how it reads on the board
const SHEETS={
  5:{no:5,seed:'sheet 5',brief:{bridges:1,lines:[{from:'1450G',via:[-608,608],to:[-701,-345],name:'A line in the trees'}]},name:'Lookout Gulch',what:'Main road, a lookout, and more old spurs than anybody’s counted'},
  14:{no:14,seed:'sheet 14',name:'Cedar Creek',what:'Good gravel to the top, and a trail that goes straight there'},
  18:{no:18,seed:'sheet 18',name:'Cutthroat Creek',what:'Five bridges in a mile'}};

/* The chapters. last: the job that ends one, and starts the next. The next one opens with something said around the table (scene), half a season later (day),
   and heard is where the save writes down that it was. sky: the light at camp, a different one each time you're back.
   soon: what the board says once you've done everything there is, until the next one's built */
const CHAPTERS={1:{name:'Thaw',last:'water'}};
// what a tier is, when a whole one opens at once
const TIERS={1:'Everything trail-built: swaps, coilovers, one-tons, doublers',2:'Everything for the high country: big motors, portals, hydraulic ties, 42s'};

/* the company truck, and the lot behind the shop */
const LX={up:3,down:4.5,type:'leaf'};
const TRUCKS=[
  {id:'unit4',price:0,build:{name:'Unit 4',story:'The company truck. An ’84 F-150 with the 300 six, a granny gear and a bench seat somebody’s re-covered in canvas. Open diffs, tired springs, good heater.',
    body:{style:'pickup',color:'#5d7a78',trim:'#26282a',accent:'#d8cbb0',stripe:'#d8cbb0',stripes:'two',door:'LONG DRAW',patina:.24,parts:['mirrors','bumper'],width:72,nose:30,tail:44},weight:4050,frontWeight:58,belly:14.5,cgHeight:28,tires:{size:31,width:10.5,wheel:15,psi:30,tread:'all',beadlock:false},steerAngle:33,steering:'assist',winch:0,tank:19,
    axles:[{name:'Dana 44 front',position:0,track:64,gear:3.73,diff:'open',steer:1,suspension:{...LX,up:3}},{name:'Ford 8.8 rear',position:117,track:64,gear:3.73,diff:'open',suspension:{...LX,down:5}}],
    engine:{name:'Ford 300 six',kind:'gas',hp:122,hpRpm:3000,torque:255,torqueRpm:1600,idle:650,redline:4000,cylinders:6},transmission:{name:'NP435',kind:'manual',gears:[6.69,3.34,1.79,1],reverse:8.26},transferCases:[{name:'NP208',low:2.61}]}},
  {id:'c-xj',price:1900,tag:'Light, tight, quick to fix',flaw:'Unibody. The front axle is the weak spot and everybody knows it.',build:{name:'’89 Cherokee',story:'Four-door, straight six, five-speed. The clear coat’s gone and the headliner’s in your lap. It started on the first turn.',
    body:{style:'wagon',color:'#8b3d35',trim:'#2b2d2e',accent:'#c9b58c',finish:'flat',patina:.34,parts:['mirrors']},weight:3180,frontWeight:56,belly:12.5,cgHeight:25.5,tires:{size:29,width:8.5,wheel:15,psi:30,tread:'all',beadlock:false},steerAngle:33,steering:'assist',winch:0,tank:20,
    axles:[{name:'Dana 30 front',position:0,track:58,gear:3.55,diff:'open',steer:1,suspension:{type:'4link',up:3.5,down:4.5,spring:'coil'}},{name:'Dana 35 rear',position:101,track:58,gear:3.55,diff:'open',suspension:{...LX,up:3.5,down:4.5}}],
    engine:{name:'Jeep 4.0',kind:'gas',hp:177,hpRpm:4500,torque:224,torqueRpm:2500,idle:750,redline:5300,cylinders:6},transmission:{name:'AX-15',kind:'manual',gears:[3.83,2.33,1.44,1,.79],reverse:4.22},transferCases:[{name:'NP231',low:2.72}]}},
  {id:'c-toy',price:2500,tag:'Tough, honest, has a bed',flaw:'Ninety-seven horsepower on a good day.',build:{name:'’85 Toyota pickup',story:'22R, five-speed, straight axle up front. Rust in the bed, none in the frame. Two hundred and forty thousand miles, and it doesn’t know that.',
    body:{style:'pickup',color:'#c9b58c',trim:'#2b2d2e',accent:'#9c5338',stripe:'#9c5338',stripes:'triple',patina:.46,parts:['mirrors','roll bar'],width:64},weight:2870,frontWeight:57,belly:14,cgHeight:26,tires:{size:29,width:8.5,wheel:15,psi:28,tread:'mud',beadlock:false},steerAngle:32,steering:'assist',winch:0,tank:17,
    axles:[{name:'Toyota 8 front',position:0,track:56,gear:4.1,diff:'open',steer:1,suspension:{...LX,up:3}},{name:'Toyota 8 rear',position:103,track:56,gear:4.1,diff:'open',suspension:{...LX,down:5.5}}],
    engine:{name:'Toyota 22R',kind:'gas',hp:97,hpRpm:4800,torque:129,torqueRpm:2800,idle:800,redline:5400,cylinders:4},transmission:{name:'Toyota five-speed',kind:'manual',gears:[3.95,2.14,1.38,1,.85],reverse:4.09},transferCases:[{name:'Toyota gear case',low:2.28}]}},
  {id:'c-sam',price:1700,tag:'Goes where nothing else fits',flaw:'Sixty-three horsepower, and no room for anything but you and lunch.',build:{name:'’87 Samurai',story:'Thirteen hundred cc and a soft top somebody tried to make hard. It weighs about what the Suburban’s engine does.',
    body:{style:'wagon',color:'#8f9f86',trim:'#2b2c2b',accent:'#e4dac4',width:58,nose:23,tail:25,tall:46,doors:'half',patina:.2,parts:[]},weight:2120,frontWeight:53,belly:12.5,cgHeight:25,tires:{size:28,width:7.5,wheel:15,psi:22,tread:'all',beadlock:false},steerAngle:35,steering:'manual',winch:0,tank:10.6,
    axles:[{name:'Suzuki front',position:0,track:51,gear:3.73,diff:'open',steer:1,shaft:2300,weight:150,suspension:{...LX,down:4}},{name:'Suzuki rear',position:80,track:52,gear:3.73,diff:'open',shaft:2500,weight:130,suspension:{...LX,down:4.5}}],
    engine:{name:'Suzuki 1.3',kind:'gas',hp:63,hpRpm:6000,torque:74,torqueRpm:3500,idle:850,redline:6400,cylinders:4},transmission:{name:'Suzuki five-speed',kind:'manual',gears:[3.65,1.95,1.42,1,.8],reverse:3.47},transferCases:[{name:'Suzuki case',low:2.27}]}},
  {id:'c-sub',price:2600,tag:'Hauls anything, twice',flaw:'Fifty-four hundred pounds before you put a sandwich in it.',build:{name:'’85 Suburban',story:'Three-quarter ton, 350, four-speed, full-floating rear. It was a school’s. There’s still gum.',
    body:{style:'suv',color:'#6a5140',trim:'#26282a',accent:'#d9cdb0',stripe:'#d9cdb0',stripes:'two',patina:.38,parts:['bumper','mirrors'],nose:33,tail:46},weight:5400,frontWeight:53,belly:15,cgHeight:30,tires:{size:31,width:10.5,wheel:16,psi:36,tread:'all',beadlock:false},steerAngle:31,steering:'assist',winch:0,tank:31,
    axles:[{name:'Dana 44 front',position:0,track:67,gear:3.73,diff:'open',steer:1,suspension:{...LX,up:3.5}},{name:'14 bolt rear',position:130,track:66,gear:3.73,diff:'open',suspension:{...LX,up:4,down:5}}],
    engine:{name:'Chevy 350 TBI',kind:'gas',hp:190,hpRpm:4000,torque:300,torqueRpm:2400,idle:650,redline:4800,cylinders:8},transmission:{name:'SM465',kind:'manual',gears:[6.55,3.58,1.7,1],reverse:6.09},transferCases:[{name:'NP208',low:2.61}]}},
  {id:'c-willys',price:1500,tag:'Simple, narrow, gears for days',flaw:'Top speed forty-five. Downhill.',build:{name:'’51 Willys',story:'Flat fenders, a windshield that folds and not one thing on it you can’t fix with a crescent wrench. Bring a coat.',
    body:{style:'flatfender',color:'#5f6548',trim:'#2b2c2b',accent:'#e4dac4',doors:'none',finish:'flat',patina:.42,parts:['spare']},weight:2240,frontWeight:52,belly:13,cgHeight:25,tires:{size:29,width:7.5,wheel:16,psi:22,tread:'mud',beadlock:false},steerAngle:31,steering:'manual',winch:0,tank:10.5,
    axles:[{name:'Dana 25 front',position:0,track:49,gear:5.38,diff:'open',steer:1,shaft:2900,weight:190,suspension:{...LX,up:2.5,down:4}},{name:'Dana 44 rear',position:80,track:49,gear:5.38,diff:'open',suspension:{...LX,up:3,down:4.5}}],
    engine:{name:'Go Devil four',kind:'gas',hp:60,hpRpm:4000,torque:105,torqueRpm:2000,idle:600,redline:4200,cylinders:4},transmission:{name:'T-90 three-speed',kind:'manual',gears:[2.8,1.55,1],reverse:3.8},transferCases:[{name:'Dana 18',low:2.46}]}}];

/* what a chapter or a finished job puts on the shelf. Keys look like tire:33 or extra:winch. Everything your rig came with is always yours */
const SHELF={
  start:['tire:27','tire:29','tire:31','tread:all','tread:mud','tread:street','tread:snow','mod:tune','mod:stroke','cool:1','extra:grille','extra:cans','extra:battery','extra:whip','extra:fogs','extra:glow','extra:pods','extra:basket','extra:stack','engine:Suzuki 1.3','engine:Ford 300 six','engine:Go Devil four','box:T18','box:Toyota five-speed','box:AW4 automatic','box:C6 automatic','diff:open','diff:welded','susp:leaf','gear:3.73','gear:4.1','gear:4.3','gear:4.56','steer:manual','steer:assist','extra:mirrors','extra:rack','extra:toolbox','extra:spare','extra:rollbar','extra:ditch','extra:tube','extra:flares','extra:steps','extra:awning','box:AX-15','box:SM465','box:NP435','engine:Toyota 22R','engine:Jeep 4.0','axle:dana 30','axle:toyota 8'],
  plugged:['forge:feed-port','forge:jets-1','tire:33','tread:bog','extra:skid','brake:disc','extra:onair','extra:snorkel','diff:auto','gear:4.88'],posted:['forge:head-sohc','forge:block-alloy','engine:Ford 351','engine:Detroit 6.2 diesel','extra:guards','extra:sliders','axle:dana 44','axle:ford 8.8','diff:lsd','susp:radius','extra:lights'],lights:['forge:header-long','forge:fuel-e85','extra:tent','engine:Toyota 3.4 V6','engine:Subaru 2.5','engine:GM 3800 supercharged','extra:winch','susp:leaf-coupled','gear:5.13','gear:5.29','part:traction bar','part:wrap'],
  overdue:['forge:guts-forged','forge:head-port','mod:cam','brake:boost','cool:2','susp:3link','susp:4link','part:link','part:track bar','part:spring','part:radius arm','part:sway bar','gear:5.38','gear:5.71','low:any'],water:['tier:1']};

/* ---------- the opening scene, by the lake ---------- */
const SCENES={
  hired:[['','Harlow, Idaho. Population 412. The last week of February.'],['marlene','You’re the one who called about the driving job. I’m Marlene Haskett. This is Long Draw, and we make maps.'],['marlene','Two feet of snow, then eleven days of rain on top of it. Every map in three counties is wrong. We get paid to find out how wrong.'],['marlene','You drive the road. If it’s still there, it goes on the map. If it isn’t, that goes on the map too.'],['dell','Tell them what happened to the last driver.'],['marlene','He quit.'],['dell','He quit over the radio. From the bottom of the hole he’d driven into.'],['marlene','You’ll be in Unit 4, the green truck. Bring it back.']],
  first:[['dell','Huh. It came back with the same number of wheels.'],['june','You came down the Shortcut. In Unit 4. I had that penciled in as “maybe a trail.”'],['marlene','The road was fine when I sent you up it.'],['marlene','Here’s how it works. I can’t spare that truck again. There’s $3,400 in this envelope, and some rigs behind the shop with keys in them. Buy one. Whatever’s left over, spend it on not getting stuck.'],['dell','None of those trucks is the right answer. They’re all wrong in different ways. Pick the kind of wrong you can live with.']],
  bought:[['dell','That one. Alright.'],['dell','Anything you want done to it, come find me. You pay for the parts. I’ve got tools.'],['june','It’ll only hold so much, and it’ll only carry so much weight. Read what a job needs before you pack for it.']],
  plugged:[['june','That culvert that blew out? It’s on the old map. Somebody wrote “check in spring” next to it, in 1986.'],['marlene','That’s my dad’s handwriting. Walt drew all of those.'],['june','He numbered them, too. Every map sheet, one through forty-one.'],['marlene','Forty. There are forty.'],['june','Right. Forty.']],
  posted:[['tess','The grader’s running, so I’ll have that road back by Friday. That gives you about four days before I need something else.'],['dell','You cooked a fan belt out there. I can smell it from here. Carry a spare. Carry two.']],
  lights:[['hob','The hospital’s got its power back. They sent donuts. You weren’t here, so they’re gone.'],['june','There were eleven trees down across Lookout Road by morning. I counted.']],
  overdue:[['nell','Ed’s got two cracked ribs and he’s complaining about the hospital food, so he’s fine. Ruth asked me who was driving.'],['nell','Search and Rescue doesn’t pay much. What we do is remember.'],['walt','You found them up on 1431? That was a good road once.'],['june','Mr. Haskett. I didn’t know you were up.'],['walt','My crew took it north in ’86.'],['june','How far did you get?'],['walt','Depends who’s asking.']],
  water:[['june','I looked up that brass marker. It’s not on anybody’s map. Not ours, not the state’s, not the Geological Survey’s.'],['june','W.H., 1986. That’s Walt. And there’s an arrow. Marlene, it points north, right off the edge of the map.'],['marlene','…'],['marlene','Dad told everybody there wasn’t a way north.'],['dell','Maybe there wasn’t.'],['marlene','Then what’s he pointing at?'],['walt','Is there coffee?']]};

/* what doing right by somebody gets you, past the money. [how much standing, what goes on the shelf, what they say about it] */
const FAVORS={
  draw:[[6,['tire:35'],'June found you a deal on tires'],[12,['engine:GM 5.3 LM7'],'Dell’s been saving a motor for you'],[20,['low:any'],'Dell will build you any gears you can describe']],
  county:[[5,['extra:sliders','extra:skid','extra:stinger'],'Gil had some plate lying around'],[11,['low:1:2.72','low:1:2.61'],'Gil knows a guy with a second transfer case'],[18,['axle:dana 60'],'The county’s selling a plow truck. For parts']],
  timber:[[5,['engine:Chevy 350 TBI','box:NV4500'],'Tess is clearing out the equipment yard'],[11,['engine:Cummins 4BT','axle:14 bolt'],'Tess has a bread truck she doesn’t need'],[18,['engine:12-valve Cummins'],'Roy’s retiring a truck. The motor isn’t tired']],
  electric:[[5,['beadlock'],'Hob’s crew sold you some wheels'],[11,['tire:37','extra:onair'],'Inland’s surplus list came out'],[18,['diff:selectable','diff:spool'],'Hob put in a word at the locker place']],
  rescue:[[5,['diff:selectable'],'Somebody you brought home owns a parts store'],[10,['part:watts','part:pitch lock'],'Nell’s brother-in-law builds suspension'],[16,['extra:tent','tire:35'],'Search and Rescue passed a hat']]};

