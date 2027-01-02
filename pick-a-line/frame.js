/* Frames. What everything else bolts to: what it weighs, how far it gives with one corner up on a rock, and what it takes to bend one.
   o.frame is { kind, deep, wall, steel, cross, plate }. Leave it out and the truck has whatever it came with (Frame.came), worked out from its body.

   Twist is foot-pounds for each degree. An old open channel frame is around 1,000. A boxed one is about 3,300, and when Ford closed up the F-150's in 2004 they said it was nine times what the old one was.
   An eighties unibody with its roof on is somewhere near 4,500, and a welded cage is twice that. Stronger steel doesn't twist any less. It only takes more before it stays bent. */
"use strict";
const FRAMES={
  uni:{name:'Unibody',say:'No frame. The floor, the sides and the roof hold it all up. Light, and it cracks if you beat on it.',cost:240,tier:0},
  chan:{name:'Open channel',say:'Two rails folded out of plate, open on one side. It twists, and every bit it twists keeps a tire on the ground.',cost:320,tier:0,deep:[4.5,6,7.5],wall:[.134,.188,.25],wide:2.4},
  box:{name:'Boxed rails',say:'Close up the open side and it quits moving around. Now the springs have to do all of it.',cost:680,tier:1,deep:[3,4,6],wall:[.125,.188,.25],wide:2.5},
  tube:{name:'Tube chassis',say:'Round tube, bent and welded into one big cage. Lightest and stiffest there is. Somebody has to build it.',cost:2600,tier:2,deep:[1.5,1.75,2],wall:[.095,.12,.188]},
  big:{name:'Big truck rails',say:'Out of something with ten lug nuts. You won’t bend it. You’ll carry it everywhere.',cost:900,tier:2,deep:[8,10],wall:[.25,.31,.38],wide:3}};
const RAILSTEEL={mild:{name:'Mild steel',say:'What they came in. Welds with anything.',ksi:45,cost:0,tier:0},hsla:{name:'High strength',say:'Takes half again as much before it stays bent. Weighs the same.',ksi:68,cost:210,tier:1},cro:{name:'Chromoly',say:'Twice what mild takes. Weld it wrong and it cracks right beside the weld.',ksi:92,cost:640,tier:2}};
const CROSS={few:{name:'Three crossmembers',say:'Enough to hold the rails apart.',n:3,k:.78,cost:-40},std:{name:'Five crossmembers',say:'How most of them come.',n:5,k:1,cost:0},x:{name:'X brace',say:'Corner to corner through the middle. An open frame needs it more than a boxed one.',n:7,k:1.25,cost:190,tier:1}};
const PLATES={none:{name:'Left alone',say:'Sheet metal, folded up like a cereal box.',k:1,m:1,lb:0,cost:0,tier:0},rails:{name:'Stiffeners',say:'Plates down both sides, welded all the way along. Do it before you cut the fenders.',k:1.3,m:1.45,lb:58,cost:260,tier:0},cage:{name:'Tied to a cage',say:'Plates underneath, and a cage inside that goes right through the floor to them.',k:1.75,m:2.1,lb:150,cost:780,tier:1}};

const Frame={
  /* what each body sits on if nobody's changed it. Plenty of boxy little wagons had a frame under them, and those go by name */
  LADDER:/\b(samurai|jimny|cruiser|fj ?-?\d*|bronco|blazer|k5|scout|4runner|defender|g ?-?wagen|trooper|montero|patrol|excursion|tahoe|yukon|suburban)\b/i,
  came(o){const s=o.body.style,q=(kind,deep,wall)=>({kind,deep,wall});if(s==='wagon'&&this.LADDER.test(o.name))return this.tidy(q('box',/samurai|jimny/i.test(o.name)?3:4,.125));return this.tidy({pickup:q('chan',6,.188),suv:q('chan',7.5,.188),runner:q('box',6,.125),wagon:{kind:'uni'},van:{kind:'uni'},flatfender:q('chan',4.5,.188),kei:q('chan',4.5,.188),cabover:q('big',10,.31),buggy:q('tube',1.75,.12),cat:q('box',4,.25),tub:{kind:'uni'},bare:q('box',4,.188)}[s]||q('chan',6,.188))},
  of(o){return o.frame||this.came(o)},
  same(a,b){return JSON.stringify(this.tidy(a))===JSON.stringify(this.tidy(b))},
  // only choices that go together
  tidy(q){const d=q&&typeof q==='object'?q:{},kind=d.kind in FRAMES?d.kind:'chan',F=FRAMES[kind],near=(l,v,w)=>l.reduce((p,x)=>Math.abs(x-v)<Math.abs(p-v)?x:p,l[w]),n=(v,w)=>Number.isFinite(+v)&&v!=null?+v:w;if(kind==='uni')return{kind,plate:d.plate in PLATES?d.plate:'none'};
    const o={kind,deep:near(F.deep,n(d.deep,F.deep[1]),F.deep.length>2?1:0),wall:near(F.wall,n(d.wall,F.wall[1]),1),steel:d.steel in RAILSTEEL?d.steel:'mild'};if(kind!=='tube')o.cross=d.cross in CROSS?d.cross:'std';return o},

  /* ---------- the numbers ---------- */
  // one rail, cut through: square inches of steel, and how well it resists bending (cubic inches)
  cut(d){const F=FRAMES[d.kind],h=d.deep,t=d.wall,b=F.wide;if(d.kind==='tube'){const i=h-2*t;return[Math.PI/4*(h*h-i*i),Math.PI/32*(h**4-i**4)/h]}if(d.kind==='box')return[2*t*(h+b-2*t),(b*h**3-(b-2*t)*(h-2*t)**3)/6/h];return[(h+2*(b-t))*t,(b*h**3-(b-t)*(h-2*t)**3)/6/h]},
  long(o){return o.axles.at(-1).position+o.body.nose+o.body.tail},
  base(o){return Math.max(50,o.axles.at(-1).position)},
  pounds(o,d=this.of(o)){d=this.tidy(d);if(d.kind==='uni')return 150+PLATES[d.plate].lb;const[A]=this.cut(d),L=this.long(o);if(d.kind==='tube')return Math.round(A*.2836*12*(4*L/12+115)+40);return Math.round(2*A*L*.2836+CROSS[d.cross].n*(d.kind==='big'?34:13)+(d.kind==='big'?120:45))},
  // foot-pounds to twist it one degree, axle to axle. A long steel body bolted down on top of a frame helps hold it straight
  twist(o,d=this.of(o)){d=this.tidy(d);const L=this.base(o),{deep:h,wall:t}=d;if(d.kind==='uni')return 4600*PLATES[d.plate].k*101/L;if(d.kind==='tube')return 9500*(h/1.75)**3*(t/.12)*105/L;
    const x=(d.cross==='x'?d.kind==='box'?1.25:1.9:CROSS[d.cross].k)*({suv:1.7,wagon:1.5,runner:1.6}[o.body.style]||1);if(d.kind==='box'){const J=(h,b,t)=>((h-t)*(b-t))**2*t/(h+b-2*t);return 3300*J(h,2.5,t)/J(4,2.5,.188)*117/L*x}return 1000*(h/6)**2*(t/.188)**1.3*117/L*x},
  /* foot-pounds that bend the whole thing for good. A quick hit takes half again what a slow push does. If nobody's said what's under it, whoever built it is trusted to have made it
     strong enough for what it weighs */
  bend(o,d){const b=this.bends(o,d||this.of(o));return d||o.frame?b:Math.max(b,.086*o.weight*this.base(o))},
  bends(o,d){d=this.tidy(d);if(d.kind==='uni')return 46000*PLATES[d.plate].m;const s=RAILSTEEL[d.steel].ksi,[,Z]=this.cut(d);if(d.kind==='tube')return 1.5*s*1e3*this.cut(d)[0]*26/12*.62;return 1.5*2*Z*s*1e3/12},
  // how far it gives with a front corner all the way up and the other one all the way down
  gives(o,P){const a=P.axles[0],r=P.axles.at(-1),T=v=>2*v.susp.F0*v.susp.perch;return Math.min(T(a),T(r))/P.frame.k*180/Math.PI},
  line(o){const d=this.of(o);return d.kind==='uni'?`${FRAMES.uni.name}${d.plate==='none'?'':', '+PLATES[d.plate].name.toLowerCase()}`:d.kind==='tube'?`Tube chassis, ${+d.deep} inch tube`:`${FRAMES[d.kind].name}, ${+d.deep} inches tall`},

  /* ---------- money, and what has to be open first ---------- */
  worth(d){d=this.tidy(d);const F=FRAMES[d.kind];if(d.kind==='uni')return F.cost+PLATES[d.plate].cost;const i=F.deep.indexOf(d.deep)-(F.deep.length>2?1:0),j=F.wall.indexOf(d.wall)-1;return F.cost*(1+.16*i+.14*j)+RAILSTEEL[d.steel].cost*(d.kind==='tube'?1.4:1)+(d.cross?CROSS[d.cross].cost:0)},
  bill(a,b){const x=this.tidy(this.of(a)),y=this.tidy(this.of(b));if(this.same(x,y))return[];if(x.kind!==y.kind)return[[`${FRAMES[y.kind].name}, and moving everything onto it`,this.worth(y)+420-this.worth(x)*.35]];if(y.kind==='uni')return[[y.plate==='none'?'Cut the stiffeners off':PLATES[y.plate].name,PLATES[y.plate].cost-PLATES[x.plate].cost*.35]];
    const l=[];if(x.deep!==y.deep||x.wall!==y.wall)l.push([y.kind==='tube'?'A whole new cage':'New rails',this.worth({...y,steel:'mild',cross:'std'})+260-this.worth({...x,steel:'mild',cross:'std'})*.35]);if(x.steel!==y.steel)l.push([RAILSTEEL[y.steel].name+(y.kind==='tube'?' tube':' rails'),RAILSTEEL[y.steel].cost+140-RAILSTEEL[x.steel].cost*.35]);if((x.cross||0)!==(y.cross||0))l.push([CROSS[y.cross].name,Math.max(45,CROSS[y.cross].cost)]);return l},
  needs(o){if(!o.frame)return[];const d=this.tidy(o.frame),l=[],add=(k,t,n)=>{if(t)l.push({k:'fr:'+k,tier:t,name:n})};add(d.kind,FRAMES[d.kind].tier,FRAMES[d.kind].name+(d.kind==='uni'?'s':''));if(d.plate)add('plate-'+d.plate,PLATES[d.plate].tier,'A cage tied to the floor');if(d.steel)add('steel-'+d.steel,RAILSTEEL[d.steel].tier,RAILSTEEL[d.steel].name+' rails');if(d.cross)add('cross-'+d.cross,CROSS[d.cross].tier,'An X brace');return l},
  told(a,b){const x=this.tidy(this.of(a)),y=this.tidy(this.of(b));if(this.same(x,y))return'';if(x.kind!==y.kind)return{uni:'unibody',chan:'an open channel frame',box:'a boxed frame',tube:'a tube chassis',big:'big truck rails'}[y.kind];if(y.kind==='uni')return{none:'no stiffeners',rails:'frame stiffeners',cage:'a cage tied in'}[y.plate];return x.deep!==y.deep?`${+y.deep} inch ${y.kind==='tube'?'tube':'rails'}`:x.wall!==y.wall?`${y.wall>x.wall?'thicker':'thinner'} ${y.kind==='tube'?'tube':'rails'}`:x.steel!==y.steel?RAILSTEEL[y.steel].name.toLowerCase()+' '+(y.kind==='tube'?'tube':'rails'):{few:'fewer crossmembers',std:'five crossmembers',x:'an X brace'}[y.cross]}
};
if(typeof module!=='undefined')module.exports={Frame,FRAMES,RAILSTEEL,CROSS,PLATES};
