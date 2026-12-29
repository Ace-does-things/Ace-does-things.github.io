/* What plays while you drive, and when. Songs come and go with a good stretch of quiet between them, so the truck and the woods get heard too.
   To add one: put the take through dev/sound/songs.py, then give it a line here. Moments in the story call Score.cue(name) */
"use strict";
const SONGS={
  'third-gear':{vol:.8,when:q=>q.quick>6&&q.clear&&!q.night},                                // the road finally lets you go
  'a-day-off':{vol:.8,when:q=>!q.job&&(q.map==='red'||q.map==='granite')&&q.t>15&&!q.night&&!q.storm}, // nobody's paying you to be here
  'unfinished-tape':{vol:.85}                                                               // 1986. Only on cue
};
const Score={run:null,q:null,rest:0,last:'',low:false,
  on(){return Object.hasOwn(SONGS,Sound.tune?.n||'')},
  // coming back from the pause screen keeps the song. Coming in from the garage lets its music fade
  enter(){if(!this.on())Sound.music(null,{fade:7})},
  start(n,o={}){this.last=n;this.low=false;Sound.music(n,{rise:2.5,fade:3,vol:SONGS[n].vol,...o})},
  cue(n){if(App.re)return;this.start(n,{rise:4})},
  // a song got to its end: leave it quiet for a minute and a half, give or take
  over(n){if(Object.hasOwn(SONGS,n))this.rest=75+45*Math.random()},
  tick(dt,run,sim,map,L,J){if(!Sound.ac||App.re)return;
    if(this.run!==run){this.run=run;this.q={t:0,quick:0};this.rest=0}
    const q=this.q,v=Math.hypot(...sim.ch.v),road=sim.wheels.filter(w=>w.air<.05&&(w.surf===GRAVEL||w.surf===DIRT)).length>=sim.wheels.length/2;
    q.t+=dt;q.quick=v>7&&road?q.quick+dt:Math.max(0,q.quick-dt*2);q.job=!!J;q.map=map;q.storm=(L.rain||0)>.1||(L.flakes||0)>.1;q.clear=!q.storm&&L.sky!=='fog';q.night=L.hour==='night';
    // step back while somebody's on the radio
    if(this.on()){const low=!!J?.line;if(low!==this.low&&Sound.tune.g){this.low=low;Sound.lean(SONGS[Sound.tune.n].vol*(low?.4:1),low?.25:1.2)}return}
    if((this.rest-=dt)>0||Sound.tune)return;
    const l=Object.keys(SONGS).filter(n=>SONGS[n].when?.(q));if(l.length)this.start(l.find(n=>n!==this.last)||l[0])}
};
