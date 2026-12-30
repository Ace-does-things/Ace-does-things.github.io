/* What plays while you drive, and when. Songs come and go with a good stretch of quiet between them, so the truck and the woods get heard too.
   Every song planned for the score has its place here already, and one that isn't recorded yet gets passed over. To put a new take in:
   python3 dev/sound/songs.py NAME TAKE. It gets the file ready and adds the name to MADE. Moments in the story call Score.cue(name) */
"use strict";
// the ones that are in sound/. dev/sound/songs.py writes this line, and tools/ship.py reads it: a song comes down the first time it plays, not with the game
const MADE=new Set('third-gear a-day-off unfinished-tape mile-0 forty-below the-float second-place two-track wet-road dash-lights stuck'.split(' '));
// a flood, a fire, somebody missing, or racing Cole: these have a song of their own, so the easygoing ones stay out of it, made or not
const OWN=/^(water|tank|seven|backburn|overdue|calls|second)$/;
// in order: when two fit, the one higher up goes first, and then they take turns
const SONGS={
  // trouble
  'high-water':{when:q=>q.id==='water'},
  'crown-fire':{when:q=>/^(tank|seven|backburn)$/.test(q.id)},
  'overdue':{when:q=>/^(overdue|calls)$/.test(q.id)||q.fog},
  'second-place':{when:q=>q.id==='second'},                                                 // racing Cole
  'long-draw':{when:q=>q.sit},                                                              // sitting by a fire
  // places
  'the-float':{when:q=>q.mat>1},                                                            // muskeg under the tires, wherever there is any. For now that's the pit in the Test yard
  'third-gear':{when:q=>q.quick>6&&q.clear&&!q.night},                                      // the road finally lets you go
  'a-day-off':{when:q=>!q.job&&(q.map==='red'||q.map==='granite')&&q.t>15&&!q.night&&!q.storm}, // nobody's paying you to be here. Ledge Day on the music page
  'whats-left':{when:q=>q.t>15&&(q.map==='burn'||q.id==='left')},
  'white-season':{when:q=>q.t>15&&(q.map==='snow'||q.flakes)},
  'dash-lights':{when:q=>q.t>15&&!q.own&&q.night&&!q.storm},
  'wet-road':{when:q=>q.t>15&&!q.own&&q.woods&&q.rain},
  'slickrock':{when:q=>q.t>15&&q.map==='red'&&!q.night&&!q.storm},
  'high-side':{when:q=>q.t>15&&q.map==='granite'&&!q.night&&!q.storm},
  'two-track':{when:q=>q.t>15&&!q.own&&q.woods&&q.clear&&!q.night},
  // on the winch and not getting anywhere, or sunk in with the tires spinning. The one song that cuts in on another, because it's no use ten minutes later. See mired()
  'stuck':{},
  // only on cue. Bench Light, Dyno Day and Friday aren't on this list: room() has the first two, and Friday is what getting paid sounds like (career.js)
  'unfinished-tape':{vol:.85},                                                              // 1986. Forty Sheets on the music page
  'mile-0':{},                                                                              // chapter six, leg one: pulling out of the yard with nine days on the truck
  'forty-below':{},                                                                         // chapter seven, on the ice
  'town-hall':{},                                                                           // chapter seven, Nuvik
  'sheet-41':{}                                                                             // chapter eight, the last drive
};
const Score={run:null,q:null,rest:0,last:'',low:false,was:'garage',vol:n=>SONGS[n].vol||.8,
  on(){return Object.hasOwn(SONGS,Sound.tune?.n||'')},
  // coming back from the pause screen keeps the song. Coming in from the garage lets its music fade
  enter(){if(!this.on())Sound.music(null,{fade:7})},
  start(n,o={}){this.last=n;this.low=false;
    // no signal and it's never been played here: try again in a while, not every frame
    Sound.music(n,{rise:2.5,fade:3,vol:this.vol(n),...o}).then(()=>{if(!Sound.tune)this.rest=60})},
  cue(n){if(App.re||!MADE.has(n))return;this.start(n,{rise:4})},
  // a song got to its end: leave it quiet for a minute and a half, give or take
  over(n){if(Object.hasOwn(SONGS,n))this.rest=75+45*Math.random()},
  // what the garage plays, and what the bench does. With neither one recorded it's the quiet part of the theme
  room(){return Bench.on&&MADE.has('dyno-day')?'dyno-day':MADE.has('bench-light')?'bench-light':'garage'},inside:n=>n==='garage'||n==='bench-light'||n==='dyno-day',
  indoors(){const n=this.room();if(n===this.was)return;this.was=n;if(this.inside(Sound.tune?.n))Sound.music(n,{rise:2,fade:2})},
  pick(q){const l=Object.keys(SONGS).filter(n=>MADE.has(n)&&SONGS[n].when?.(q));return l.find(n=>n!==this.last)||l[0]},
  // not on a rescue, not over a moment in the story, and not twice in five minutes
  mired(q){const n=Sound.tune?.n;return q.stuck>6&&MADE.has('stuck')&&!q.own&&!(q.t-q.sank<300)&&(!n||!!SONGS[n]?.when)},
  tick(dt,run,sim,map,L,J){if(!Sound.ac||App.re)return;
    if(this.run!==run){this.run=run;this.q={t:0,quick:0,stuck:0,mat:0};this.rest=0}
    const q=this.q,v=Math.hypot(...sim.ch.v),road=sim.wheels.filter(w=>w.air<.05&&(w.surf===GRAVEL||w.surf===DIRT)).length>=sim.wheels.length/2;
    q.t+=dt;q.quick=v>7&&road?q.quick+dt:Math.max(0,q.quick-dt*2);q.stuck=sim.winch?.on&&v<1.5||v<.7&&sim.wheels.filter(w=>w.z>.05&&Math.abs(w.om)*w.ax?.a.wheel.R>1.5).length>=2?q.stuck+dt:Math.max(0,q.stuck-dt*.5);q.mat=sim.wheels.filter(w=>w.air<.05&&w.on?.k===MAT).length>=sim.wheels.length/2?q.mat+dt:0;q.job=!!J;q.id=J?.id||'';q.own=OWN.test(q.id);q.map=map;q.woods=map==='idaho'||map==='forest'||map==='open';q.sit=!!Camp.sit;q.rain=(L.rain||0)>.1;q.flakes=(L.flakes||0)>.1;q.fog=L.sky==='fog';q.storm=q.rain||q.flakes;q.clear=!q.storm&&!q.fog;q.night=L.hour==='night';
    if(this.mired(q)){q.sank=q.t;this.start('stuck',{fade:2});return}
    // step back while somebody's on the radio
    if(this.on()){const low=!!J?.line;if(low!==this.low&&Sound.tune.g){this.low=low;Sound.lean(this.vol(Sound.tune.n)*(low?.4:1),low?.25:1.2)}return}
    if((this.rest-=dt)>0||Sound.tune)return;
    const n=this.pick(q);if(n)this.start(n)}
};
