// node dev/camp.mjs [only]   firewood, rock rings and campfires. only: paper (no browser), new, game or dry
// The fire on paper first, in plain node. Then in the game on a pretend phone: gather, stack, load the truck, build a ring, light it, sit through the night,
// put it out, close it and open it again. Then one left burning on a dry hill.
// new: somebody who's never seen it, tapping with a thumb and only doing what the screen says, in dry woods, wind on red rock, rain and snow. ONLY=red for one of them, ONLY=wrong for doing it wrong. Pictures go to /tmp/camp
import {createRequire} from 'module';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';import vm from 'vm';
const site=path.resolve(new URL('..',import.meta.url).pathname),only=process.argv[2],want=k=>!only||only===k;
let bad=0;const ok=(t,v,x='')=>{if(!v)bad++;console.log(v?'  ok  ':' FAIL ',t,x)};

if(want('paper')){console.log('the fire, on paper');
  const c={Math};vm.createContext(c);vm.runInContext('const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,PI=Math.PI;\n'+fs.readFileSync(site+'/ember.js','utf8')+'\nthis.Ember=Ember',c);const E=c.Ember;
  // a plan is what goes on when: [seconds, kind, how many, about the piece]
  const fire=(plan,env={},secs=600,H=E.hearth({T:env.T??15,Tg:env.T??15}))=>{const q=[...plan];E.step(H,.1,env);let t=0,most=0,smoke=0;
    while(t<secs){while(q.length&&q[0][0]<=t){const[,k,n=1,o={}]=q.shift();if(k==='strike')E.strike(H,env);else for(let i=0;i<n;i++)E.add(H,E.piece(k,{...E.damp(k,env.wet||0,env.hour||'midday'),...o}))}E.step(H,.25,env);t+=.25;most=Math.max(most,H.Qf);smoke+=H.smoke*.25}
    return{H,most,smoke,on:H.Qf>500}},kw=q=>(q/1000).toFixed(1)+' kW',after=(f,m)=>`${kw(f.most)} at best, ${kw(f.H.Qf)} at ${m} min`;
  const lay=[[0,'grass',2],[0,'bark',1],[0,'twig',4],[0,'strike'],[25,'stick',6],[60,'stick',4],[90,'limb',3],[200,'split',3]];
  const good=fire(lay,{},900);ok('tinder, then sticks, then wood, and it takes',good.on&&good.most>25e3&&good.most<200e3,after(good,15));
  const no=(t,plan,env)=>{const f=fire(plan,env);ok(t,!f.on&&E.feel(f.H)<3,after(f,10));return f};
  no('a match to a split does nothing',[[0,'split',3],[0,'strike']]);
  no('nor to sticks with nothing fine under them',[[0,'stick',6],[0,'strike']]);
  no('too much at once on the tinder smothers it',[[0,'grass',1],[0,'split',6],[0,'limb',5],[0,'strike']]);
  no('so does big wood too soon',[[0,'grass',2],[0,'twig',3],[0,'strike'],[8,'split',8],[9,'limb',6]]);
  no('soaked, with no bark, in the rain, it won’t go',lay,{wet:1,rain:2,wind:2});
  const pitch=fire([[0,'bark',3],[0,'pitch',5],[0,'twig',3],[0,'strike'],[30,'stick',6],[90,'stick',5],[150,'limb',3]],{wet:1});ok('birch bark and pitch get a wet fire going',pitch.on,after(pitch,10));
  no('green brush on a fire just starting puts it out',[[0,'grass',2],[0,'twig',3],[0,'strike'],[10,'brush',4]]);
  {const dry=fire([...lay,[300,'limb',3]]),green=fire([...lay,[300,'limb',3,{mc:.9}]]);ok('green wood smokes',green.smoke>dry.smoke*1.2,`${green.smoke.toFixed(0)} against ${dry.smoke.toFixed(0)}`)}
  {const a=fire(lay,{wind:6},400),b=fire(lay,{wind:6,shelter:.7},400);ok('a hard wind beats a match in the open, and not behind rock',!a.on&&b.on,`${kw(a.H.Qf)} open, ${kw(b.H.Qf)} sheltered`)}
  no('nor do sticks on grass with no twigs between',[[0,'grass',2],[0,'stick',6,{d:.022}],[0,'strike']]);
  // what the game tells you a fire takes really is enough, all on at once, in any wind it gets here without rocks
  for(const wind of[.7,2.6,4.2])for(const k of['grass','needles','bark']){const f=fire([[0,'stick',3,{d:.022}],[0,k,1],[0,'twig',2],[0,'strike']],{wind},200);ok(`one ${k}, two twigs, three sticks, wind ${wind}`,f.H.Qf>1e3,kw(f.H.Qf))}
  // and whether it'll light, asked ahead of time, against lighting it
  {let r=7,n=0,right=0;const R=()=>(r=r*16807%2147483647)/2147483647,I=n=>Math.floor(R()*(n+1));while(n<90){const P=[['grass',I(2)],['needles',I(1)],['cone',I(2)],['twig',I(3)],['stick',I(5)],['limb',I(2)]].flatMap(([k,m])=>Array.from({length:m},()=>E.piece(k,{mc:E.damp(k).mc,...(k==='stick'?{d:.014+.016*R()}:{})})));if(!P.length)continue;n++;const env={wind:[.7,1.5,2.6,4.2][I(3)],T:15},mk=()=>E.hearth({P:P.map(p=>({...p}))}),said=E.ask(mk(),env).go(),H=mk();E.strike(H,env);let last=0;for(let t=0;t<170;t+=1/15){E.step(H,1/15,env);if(H.Qf>300)last=t}if(said.yes===last>150)right++}ok('it can tell whether a match will do it',right>=84,`${right} of ${n}`)}
  {const f=fire(lay,{},600),H=f.H,seen=[];let t=0;for(const m of[20,45,90,180,480]){E.rest(H,m*60-t,{T:8});t=m*60;seen.push({m,q:H.Qf,T:H.T,coal:H.coal,feel:E.feel(H)})}
    const at=m=>seen.find(s=>s.m===m);ok('left alone it burns down to coals',at(45).q<2000&&at(45).T>250,`${at(45).T.toFixed(0)} C at 45 min`);ok('and the coals go to ash and it’s cold by morning',at(480).feel===0,seen.map(s=>`${s.m} min ${s.T.toFixed(0)} C`).join(', '))}
  {const H=fire(lay,{},600).H;let n=0;while(E.feel(H)&&n<5){n++;E.douse(H,4);for(let k=0;k<80;k++)E.step(H,.25,{});E.stir(H);for(let k=0;k<80;k++)E.step(H,.25,{})}ok('water, stir, feel: it’s out in a few rounds',n>0&&n<=4&&E.dead(H),n+' rounds')}
  {const H=fire(lay,{},600).H;for(let i=0;i<4;i++)E.bury(H,4.5);for(let k=0;k<2400;k++)E.step(H,.25,{});ok('enough dirt smothers it, and it stays warm under there',H.Qf<50&&E.feel(H)>0,kw(H.Qf))}
  {const H=fire(lay,{},1200).H;E.pour(H);E.step(H,.25,{});ok('a cup of gas on coals goes up at once',H.Qg>50e3,kw(H.Qg))}
  {const H=fire([[0,'stick',6,{mc:.4}],[0,'split',3,{mc:.4}]],{},2).H;E.pour(H);E.strike(H);let most=0;for(let k=0;k<1200;k++){E.step(H,.25,{});most=Math.max(most,H.Qf)}ok('on wet wood it flashes off and leaves it wet',H.Qf<500,`${kw(most)} at best, ${kw(H.Qf)} after 5 min`)}}

if(want('paper')){const L=JSON.parse(fs.readFileSync(site+'/sound/library.json','utf8')),src=fs.readFileSync(site+'/camp.js','utf8')+fs.readFileSync(site+'/wood.js','utf8'),silent=Object.keys(L.ring?.at||{}).filter(n=>!src.includes("'"+n+"'"));ok('every sound made for the fire is played somewhere',L.ring&&!silent.length,silent.join())}

if(want('game')||want('dry')||want('new')){
  const {chromium}=createRequire('/opt/npm-tools/')('playwright'),port=8950+Math.floor(Math.random()*800),OUT=process.env.OUT||'/tmp/camp';fs.mkdirSync(OUT,{recursive:true});
  const sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
  const rig0='cherokee',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
  const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args})),ctx=await b.newContext({viewport:{width:874,height:402},hasTouch:true,isMobile:true}),p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>m.type()==='error'&&!/GL Driver|ERR_|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,400)));
  await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(fs.readFileSync(new URL('./mock.js',import.meta.url),'utf8'));await p.addInitScript(fs.readFileSync(new URL('./mine.js',import.meta.url),'utf8'));
  const E=s=>p.evaluate(s),shot=n=>p.screenshot({path:`${OUT}/${n}.png`,timeout:90000}),clean=()=>{ok('nothing went wrong on the way',!errs.length,errs.slice(0,4).join(' | '));errs.length=0};
  const open=async()=>{await p.goto(`http://localhost:${port}/page.html?${Math.random()}#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready',{timeout:120000});await p.addScriptTag({content:fs.readFileSync(new URL('./helpers.js',import.meta.url),'utf8')});await p.addScriptTag({content:`
    // step the game by hand. Nothing is drawn till somebody asks
    window.run=(secs,dt=1/30)=>{for(let i=0;i<secs/dt;i++){App.step(dt);Camp.frame(dt)}return 1};
    window.draw=()=>{for(let i=0;i<3;i++)App.draw(.016);return 1};
    window.stand=(x,z,yaw,pitch=0)=>{const F=Foot;F.p[0]=x;F.p[2]=z;F.gy=F.under(x,z,1e9);F.p[1]=F.gy+F.tall;F.v[0]=F.v[1]=0;F.yaw=yaw;F.pitch=pitch;Camp.frame(.03);return 1};
    // stand back from a spot and look down at it
    window.face=(x,z,d=1.1,pitch=-.85,a=Foot.yaw)=>stand(x-Math.sin(a)*d,z-Math.cos(a)*d,a,pitch);
    // every button there is just now: the big one's offers, and the small ones beside it
    window.buttons=()=>{const o=Camp.offers(),l=o?Array.isArray(o)?o:[o]:[];return{big:l.map(q=>q.label),chips:Camp.chips.map(c=>c.t)}};
    window.press=t=>{const o=Camp.offers(),l=o?Array.isArray(o)?o:[o]:[],q=l.find(q=>q.label===t),c=Camp.chips.find(c=>c.t===t);if(q){if(q.go===null)return'shut';q.go?q.go():(()=>{for(let i=0;i<60;i++){q.during(1/30);App.step(1/30);Camp.frame(1/30)}})();return true}if(c){c.go();return true}return false};
    window.pressAt=(t,p)=>{const o=Camp.offers(),l=o?Array.isArray(o)?o:[o]:[],q=l.filter(q=>q.label===t).sort((a,b)=>Math.hypot(a.at[0]-p.x,a.at[2]-p.z)-Math.hypot(b.at[0]-p.x,b.at[2]-p.z))[0];if(!q)return false;q.go();return true};
    window.out=async(rig,map,seed,hour)=>{await go(rig,map,seed,0,.3,hour);App.sim.ch.v.fill(0);run(.5);Hands.held=true;const r=Foot.out();run(.3);return r||Foot.why};
    // the first thing of a kind lying on the ground, looking outward from where you are
    window.seek=(test,far=90)=>{const F=Foot,x=F.p[0],z=F.p[2];for(let r=3;r<far;r+=4)for(let a=0;a<6.28;a+=.35){const q=Wood.near(x+Math.sin(a)*r,z+Math.cos(a)*r,3).find(test);if(q)return q}return null};
    window.rock=(i,r=.1)=>({k:'rock',r,rk:1+i%20,s:11+i,m:0,w:0});
    window.bedspot=()=>{const S=App.sim,A=[0,0,0],F=Wood.floor(S.P,App.view.o);S.ch.at([0,F.y,-S.P.tail-.8],A);const B=[0,0,0];S.ch.at([0,F.y,-S.P.tail],B);stand(A[0],A[2],Math.atan2(B[0]-A[0],B[2]-A[2]),-.4);return 1};`})};
  // the game saves its camps on the way out of a page, so wipe them after it's open again or the last fire's still there
  const bare=()=>E(`localStorage.removeItem('line-camps');Camp.all=null;1`);
  try{if(want('new')){const cdp=await ctx.newCDPSession(p),touch=(type,...l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y])=>({x,y,id:1}))}),
      tap=async(q,s=.1)=>{const r=await p.locator(q).first().boundingBox();if(!r)return false;await touch('touchStart',[r.x+r.width/2,r.y+r.height/2]);await E(`run(${s})`);await touch('touchEnd');await E('run(.7);look()');return true};
    const fresh=async()=>{await p.evaluate(()=>{try{for(const k of['line-camps','line-told'])localStorage.removeItem(k)}catch{}}).catch(()=>{});await open();await bare();await E(`Camp.stale=false;window.SAID=[];{const t=App.tip;App.tip=q=>{SAID.push(q);t(q)}}
        // what's on the glass, and that's all this one goes by
        window.look=()=>{const g=App.gl.render;App.gl.render=()=>{};App.draw(.001);App.gl.render=g;const U=Foot.ui,C=$('cfire');return{big:U.go.hidden?'':U.label.textContent,off:U.go.classList.contains('off'),say:U.say.hidden?'':U.say.textContent,hold:!U.hold.hidden,chips:[...document.querySelectorAll('#fchips:not([hidden]) button')].map(b=>b.textContent),card:C&&!C.hidden?C.querySelector('p span').textContent:'',list:C&&!C.hidden?[...C.querySelectorAll('ul:not([hidden]) li')].map(l=>l.textContent).join(' '):''}};
        // walk where the arrow says
        window.follow=()=>{const F=Foot,q=Camp.shown,c=Camp.laid(F.p[0],F.p[2]),b=q||/^Back to/.test(look().card)&&c;if(!b)return'';face(b.x,b.z,q?.9:1.3,q?-.95:-.85,Math.atan2(b.x-F.p[0],b.z-F.p[2]));run(.7);look();return q?q.k:'fire'};1`);};
    for(const[map,hour,odd]of[['idaho','midday.clear'],['red','midday.clear','gas'],['idaho','evening.rain','gas'],['idaho','midday.snow','gas']].filter(q=>!process.env.ONLY||q.join().includes(process.env.ONLY))){console.log(`never seen it before: ${map}, ${hour}`);
      await fresh();
      const out=await E(`out('${rig0}','${map}','cedar','${hour}')`);ok('out of the truck',out===true,String(out));await E(`Hands.use(true);{const q=seek(q=>q.k==='stick'||q.k==='limb');face(q.x,q.z,.9);run(.7);look()}`);
      const did=[],dead=[];let fire=false,lit=0;for(let n=0;n<70&&!fire;n++){const to=await E('follow()'),s=await E('look()');fire=await E(`SAID.some(t=>/^That’s a fire/.test(t))`);if(fire)break;
        if(/^(Lighting|Sit)/.test(s.big)||/Catching|Burning/.test(s.card)){await E('run(8);look()');continue}if(s.off&&s.chips.includes('Splash gas')&&/gas/.test(s.say)){did.push('Splash gas');await tap('#fc-splash-gas');continue}
        if(!s.big||s.off){dead.push(s.big+' '+s.say+' '+s.card);await E('stand(Foot.p[0]+2,Foot.p[2]+2,Foot.yaw+.6,-.7);run(.7);look()');continue}
        did.push((to?to+': ':'')+s.big);if(s.big==='Light it'){lit++;await E('draw()');await shot('new-ready-'+map+'-'+hour)}await tap('#fdo',s.hold?1.5:.1)}
      ok('doing what it says gets a fire',fire,did.join(', '));ok('with one match, and it says when it’s ready',lit===1);ok('nothing sent them nowhere',dead.length<4,dead.join(' / '));ok(odd?'gas gets it past the weather':'and no gas',did.includes('Splash gas')===!!odd);await E('draw()');await shot('new-fire-'+map+'-'+hour)}
    if(!process.env.ONLY||process.env.ONLY==='wrong'){console.log('and doing it wrong');await fresh();await E(`out('${rig0}','idaho','cedar','midday.clear')`);await E('Hands.use(true);look()');const go=await E(`(()=>{Foot.hands=null;Wood.show();SAID.length=0;const F=Foot,W=App.world;let at=null;for(let d=6;d<40&&!at;d+=2)for(let a=0;a<6.28;a+=.4){const x=F.p[0]+Math.sin(a)*d,z=F.p[2]+Math.cos(a)*d;W.ground(x,z);if(![0,2,-2].some(k=>W.isWater(x+k,z)||W.isWater(x,z+k))&&!W.treesNear(x,z,4).length&&Math.hypot(W.gx,W.gz)<.18){at=[x,z];break}}const[x,z]=at,c=window.camp=Camp.make(x,z);for(let i=0;i<4;i++)Camp.feed(c,Wood.piece('stick',{s:9+i,d:.022,mc:.13}));face(x,z,1.3,-.8);run(1);return look()})()`);
      ok('sticks by themselves: the button says what’s missing and doesn’t take a match',go.big==='Light it'&&go.off&&/grass/.test(go.say)&&/Tinder0/.test(go.list),JSON.stringify(go));await tap('#fc-light-it-anyway');await E('run(20);look()');const a=await E('SAID.join(" | ")');ok('light it anyway and it says why it didn’t',/didn’t catch/.test(a),a);
      const b=await E(`(()=>{SAID.length=0;Camp.feed(camp,Wood.piece('grass',{s:4,mc:.08}));Camp.light(camp);run(75);return SAID.join(' | ')})()`);ok('and when it flares up and dies, why that was',/twigs/.test(b),b);
      const r=await E(`(()=>{const c=camp;for(let i=0;i<9;i++)Camp.place(rock(i,.09),c.x+Math.sin(i*.7)*.4,c.z+Math.cos(i*.7)*.4);const o=[];for(const[d,q]of[[1.1,-.98],[1.3,-.9],[1.5,-.83]]){face(c.x,c.z,d,q);run(.5);o.push(look().big)}return o})()`);ok('looking right at a fire in a ring, the button’s for the fire and not the rocks',r.every(t=>t==='Light it'),r.join());
      const h=await E(`(()=>{const c=camp;for(const[k,n]of[['grass',1],['twig',2],['stick',2]])for(let i=0;i<n;i++)Camp.feed(c,Wood.piece(k,{s:i+3,mc:.1}));Camp.light(c);run(60);face(c.x,c.z,1.3,-.8);run(.5);return look()})()`);ok('lit, there’s Sit down and Put it out, and putting it out isn’t first',h.big==='Sit down'&&h.chips.indexOf('Put it out')>0,JSON.stringify(h));await tap('#fc-put-it-out');await tap('#fdo');const k=await E('look()');ok('something you hold says so, and says it again if you only tap it',k.hold&&k.say==='Hold it down'&&/Pour water/.test(k.big),JSON.stringify(k));
      const w=await E(`(()=>{const F=Foot,c=camp;Wood.lay(Wood.piece('twig',{s:9}),c.x+1.3,c.z-.9);face(c.x+1.3,c.z-.9,.8,-1.1);run(.4);return look()})()`);ok('you can pick up something lying beside the fire',w.big==='Pick up'&&w.say==='twigs',JSON.stringify(w));
      await E(`Camp.R.camps.length=0;Foot.hands=null;Wood.show();stand(Foot.p[0]+14,Foot.p[2],0);run(1);look()`);ok('the card’s gone when there’s nothing to say',await E(`$('cfire').hidden&&$('fneed').hidden`))}
    clean()}
  if(want('game')||want('dry')){await p.evaluate(()=>{try{localStorage.clear()}catch{}});await open();await bare();
  // an open bed, so it can fall out
  const rig=await E(`Store.list().find(r=>(r.versions.find(v=>v.v===r.cur)||r.versions[0])?.build?.body?.style==='pickup')?.id`);ok('there’s a pickup to take',!!rig,String(rig));
  if(want('game')){console.log('in the game, a small mountain at dusk');
    ok('out of the truck',await E(`out('${rig}','idaho','cedar','evening')`)===true,rig);
    // gathering
    {const r=await E(`(()=>{const q=seek(q=>q.k==='stick');if(!q)return null;face(q.x,q.z,.9);run(.3);const b=buttons(),n=App.view.o;const near=Wood.near(q.x,q.z,6).map(p=>p.id+p.k).join();Wood.drop_cells();return{q:[q.x,q.z],b,same:near===Wood.near(q.x,q.z,6).map(p=>p.id+p.k).join()}})()`);
      ok('there’s wood lying about, the same every time',r&&r.same);ok('looking at a stick, the button picks it up',r&&r.b.big.includes('Pick up'),JSON.stringify(r?.b));
      const h=await E(`(()=>{press('Pick up');run(.2);const h=Foot.hands,id=h.items[0].id;return{n:h.n,kg:+h.kg.toFixed(2),kind:h.kind,view:!!Wood.view,gone:!Wood.near(Foot.p[0],Foot.p[2],3).includes(h.items[0]),taken:Camp.R.taken.length}})()`);
      ok('it’s in your arms, you can see it, and it’s gone off the ground',h.kind==='wood'&&h.n>=1&&h.view&&h.gone&&h.taken===h.n,JSON.stringify(h));await E('draw()');await shot('armload')}
    // into the truck
    {const r=await E(`(()=>{const S=App.sim,m0=S.ch.m,n=Foot.hands.n,kg=Foot.hands.kg;bedspot();run(.2);const b=buttons();press('Put it in the truck');run(.5);return{b,m0,m:S.ch.m,n,kg,bed:Wood.bed.length,hands:!!Foot.hands,mesh:!!Wood.cargo}})()`);
      ok('from the back of the truck it goes in',r.b.big.includes('Put it in the truck')&&r.bed===r.n&&!r.hands&&r.mesh,JSON.stringify(r.b));
      ok('and the truck weighs that much more',Math.abs(r.m-r.m0-r.kg)<.05,`${(r.m-r.m0).toFixed(2)} kg more`)}
    {const r=await E(`(()=>{run(.2);const b=buttons();const t=b.big.find(t=>/armload out/.test(t));press(t);run(.2);const n=Foot.hands?.n,bed=Wood.bed.length;press('Put it in the truck');run(.2);return{t,n,bed,after:Wood.bed.length}})()`);ok('and comes back out',!!r.t&&r.n>0&&r.bed===0&&r.after===r.n,JSON.stringify(r))}
    // rocks, and a ring out of them
    {const r=await E(`(()=>{const q=seek(q=>q.k==='rock'&&q.r<.14&&Wood.rockKg(q.r)<8);face(q.x,q.z,.9);run(.3);const b=buttons();pressAt('Pick up',q);run(.2);const h=Foot.hands;const a={b,kind:h?.kind,n:h?.n};
        // carry it to a clear bit of ground beside the truck and set it down
        const x0=App.sim.ch.x[0],z0=App.sim.ch.x[2],W=App.world;let at=null;for(let d=7;d<40&&!at;d+=3)for(let t=0;t<6.28;t+=.5){const x=x0+Math.sin(t)*d,z=z0+Math.cos(t)*d;W.ground(x,z);if(!W.treesNear(x,z,3).length&&!W.isWater(x,z)&&Math.hypot(W.gx,W.gz)<.15){at=[x,z];break}}
        window.spot=at;face(at[0],at[1],1.1,-.9,0);run(.3);const b2=buttons();press('Set it down');run(.2);return{...a,b2,loose:Camp.R.loose.length,left:Foot.hands?.n||0}})()`);
      ok('a rock picks up and sets down',r.kind==='rock'&&r.b2.big.includes('Set it down')&&r.loose>=1&&r.left===r.n-1,JSON.stringify(r))}
    {const r=await E(`(()=>{Foot.hands=null;Wood.show();const[x,z]=spot;for(const q of[...Camp.R.loose])Camp.R.loose.splice(Camp.R.loose.indexOf(q),1);Wood.dirty=true;for(let i=0;i<9;i++){const a=i*.7;Camp.place(rock(i,.08+.04*(i%3)/2),x+Math.sin(a)*.4,z+Math.cos(a)*.4)}run(1);const c=Camp.R.camps[0];if(!c)return null;const d=c.rocks.map(q=>Math.hypot(q.x-c.x,q.z-c.z));let touch=0;for(let i=0;i<c.rocks.length;i++)for(let j=0;j<i;j++){const a=c.rocks[i],b=c.rocks[j];if(Math.hypot(a.x-b.x,a.z-b.z)<(a.r+b.r)*.7&&Math.abs(a.y-b.y)<.03)touch++}window.camp=c;return{n:c.rocks.length,camps:Camp.R.camps.length,lo:Math.min(...d),hi:Math.max(...d),touch,low:Math.min(...c.rocks.map(q=>q.y-App.world.ground(q.x,q.z)))}})()`);
      ok('set down together, they make a ring around the spot',r&&r.camps===1&&r.n===9&&r.lo>.25&&r.hi<.7&&!r.touch&&r.low>-.01,JSON.stringify(r))}
    // the fire, by hand, with the buttons
    {const r=await E(`(()=>{const c=camp,give=(k,n)=>{const l=[];for(let i=0;i<n;i++)l.push(Wood.piece(k,{s:31+i*7,mc:k==='split'?.14:undefined}));Wood.arms(l)};const seen=[];
        for(const[k,n]of[['grass',2],['bark',1],['twig',4],['stick',6]]){give(k,n);face(c.x,c.z,1.3,-.75,0);for(let i=0;i<n;i++){const b=buttons();if(!seen.length)seen.push(b.big.join());const q=b.big.find(t=>/^Put on/.test(t));if(!q||!press(q))break}}Foot.hands=null;Wood.show();run(.7);const b=buttons();press('Light it');run(12);return{seen,b,on:c.H.P.length,q:c.H.Qf}})()`);
      ok('Put on, then Light it',/^Put on grass/.test(r.seen[0])&&r.b.big.includes('Light it')&&r.on>=6,JSON.stringify([r.seen,r.b]));ok('it catches',r.q>1000,(r.q/1000).toFixed(1)+' kW');await E('draw()');await shot('lit')}
    {const r=await E(`(()=>{const c=camp,feed=(k,n)=>{for(let i=0;i<n;i++)Camp.feed(c,Wood.piece(k,{s:91+i,mc:.14}))};run(20);feed('stick',4);run(30);feed('limb',3);run(60);feed('limb',2);feed('split',3);run(90);face(c.x,c.z,1.4,-.5,0);run(.2);return{q:c.H.Qf,T:c.H.T,coal:c.H.coal,warm:Camp.warm(),b:buttons()}})()`);
      ok('fed, it grows, and it’s something to sit by',r.q>8000&&r.warm&&r.b.big.includes('Sit down')&&r.b.chips.includes('Put it out'),`${(r.q/1000).toFixed(1)} kW ${JSON.stringify(r.b)}`);await E('draw()');await shot('fire')}
    // sitting by it
    {const r=await E(`(()=>{const h0=Camp.hours;press('Sit down');run(1);const a={h0,h:Camp.hours,panel:!$('csit').hidden,clock:$('csit').textContent,duck:Foot.duck,b:buttons()};draw();return a})()`);
      ok('sit, and there’s a clock and a slider',r.panel&&r.duck>0&&r.b.big.includes('Get up'),JSON.stringify(r));await E('draw()');await shot('sit')}
    {const r=await E(`(()=>{const s=$('csit').querySelector('input');s.value=100;s.dispatchEvent(new Event('input'));const h0=Camp.hours,sky0=App.trail.L.hour,c=camp;let n=0;for(;n<1500&&Camp.sit;n++){Camp.frame(1/30);if(n===60)window.mid={h:Camp.hours,sky:App.trail.L.hour}}return{h0,h:Camp.hours,n,sky0,mid:window.mid,sky:App.trail.L.hour,up:!Camp.sit,T:c.H.T,q:c.H.Qf,panel:!$('csit').hidden}})()`);
      ok('the night goes by, and you’re up at morning',r.up&&r.h>=6&&r.h<6.6&&!r.panel,JSON.stringify(r));ok('the light goes around with it',r.sky!==r.sky0,`${r.sky0} then ${r.mid?.sky} then ${r.sky}`);ok('and the fire burned down while you sat',r.q<500&&r.T<400,`${r.T.toFixed(0)} C`)}
    // putting it out
    {const r=await E(`(()=>{const c=camp;Camp.up();for(const[k,n]of[['grass',2],['bark',1],['twig',4],['stick',6]])for(let i=0;i<n;i++)Camp.feed(c,Wood.piece(k,{s:200+i,mc:.12}));Camp.light(c);run(40);face(c.x,c.z,1.4,-.5,0);run(.2);const was=c.H.Qf,steps=[];press('Put it out');for(let i=0;i<14&&c.out;i++){const t=buttons().big.find(t=>/water|dirt|Stir|Feel/.test(t));if(!t)break;steps.push(t);press(t);run(8)}return{was,steps,T:c.H.T,q:c.H.Qf,feel:Ember.feel(c.H),warm:Camp.warm()}})()`);
      ok('water, stir, feel, and it’s out',r.was>500&&r.feel===0&&!r.warm&&r.steps[0]==='Pour water on it'&&r.steps.includes('Stir it')&&r.steps.includes('Feel for heat'),JSON.stringify(r))}
    // what comes off a felled tree, and the axe on it
    {const r=await E(`(()=>{Foot.hands=null;Wood.show();const c=camp,x=c.x-3,z=c.z;face(x,z,1,-.85,0);const had=Camp.R.loose.length;Wood.drop('rounds',2,30,[x,App.world.ground(x,z),z]);Wood.drop('brush',1,4,[x+2.5,App.world.ground(x+2.5,z),z]);const new_=Camp.R.loose.slice(had),q=new_[0];face(q.x,q.z,.8,-.9,0);run(.3);const b=buttons();let n=0,stuck=0;while(Camp.R.loose.includes(q)&&n++<8){face(q.x,q.z,.8,-.9,0);if(!pressAt('Split it',q))break;run(1);if(Camp.R.loose.includes(q))stuck++}return{kinds:new_.map(p=>p.k).join(),b,n,stuck,split:Camp.R.loose.filter(p=>p.k==='split').length}})()`);
      ok('rounds and brush come off a felled tree, and a round splits',r.kinds==='round,round,brush'&&r.b.big.includes('Split it')&&r.split>=2,JSON.stringify(r));await E('draw()');await shot('split')}
    // a stack, and over she goes
    {const r=await E(`(()=>{const c=camp;Wood.arms([0,1,2,3,4].map(i=>Wood.piece('split',{s:300+i})));face(c.x+2.2,c.z,1,-.8,0);run(.2);const b=buttons();press('Stack it here')||press('Stack it');run(.3);const s=Camp.R.stacks[0];return{b,n:s?.items.length,hands:!!Foot.hands}})()`);ok('wood stacks, and stays stacked',r.n===5&&!r.hands,JSON.stringify(r))}
    {const r=await E(`(()=>{const S=App.sim,had=Wood.bed.length,loose=Camp.R.loose.length,m=S.ch.m,was=S.ch.R[4],open=Wood.open_(App.view.o);S.ch.R[4]=0;Camp.frame(.03);S.ch.R[4]=was;return{open,had,bed:Wood.bed.length,down:Camp.R.loose.length-loose,lighter:m-S.ch.m}})()`);
      ok('roll an open bed and it’s all on the ground',r.open&&r.had>0&&r.bed===0&&r.down===r.had&&r.lighter>0,JSON.stringify(r))}
    // some in the back for the ride, one in your arms, and close the game
    const before=await E(`(()=>{Wood.bed.push(Wood.piece('round',{s:5,d:.2,L:.4}),Wood.piece('split',{s:6}));Camp.reweigh();const c=camp;Wood.arms([Wood.piece('limb',{s:9})]);run(2);Camp.save();return{camps:Camp.R.camps.length,rocks:c.rocks.length,stacks:Camp.R.stacks.map(s=>s.items.length),taken:Camp.R.taken.length,bed:Wood.bed.length,x:c.x,z:c.z,m:App.sim.ch.m}})()`);
    await open();
    {const r=await E(`(async()=>{Shop.pick('${rig}');App.setMap('idaho','cedar');const k=Camp.camped(),b=$('campgo');const a={has:!!k,button:!!b&&!b.hidden};await App.drive(k.at);run(1);const c=Camp.R.camps[0];return{...a,camps:Camp.R.camps.length,rocks:c?.rocks.length,stacks:Camp.R.stacks.map(s=>s.items.length),taken:Camp.R.taken.length,bed:Wood.bed.length,x:c?.x,z:c?.z,m:App.sim.ch.m,near:Math.hypot(App.sim.ch.x[0]-c.x,App.sim.ch.x[2]-c.z)}})()`);
      ok('closed and opened again, the ring’s where you left it',r.camps===before.camps&&r.rocks===before.rocks&&r.x===before.x&&r.z===before.z&&r.taken===before.taken,JSON.stringify(r));
      ok('the stacks too, with what was in your arms',r.stacks.length===before.stacks.length+1&&r.stacks.reduce((a,b)=>a+b,0)===before.stacks.reduce((a,b)=>a+b,0)+1,JSON.stringify([before.stacks,r.stacks]));
      ok('the wood’s still in the back and still weighs',r.bed===before.bed&&Math.abs(r.m-before.m)<.5,`${r.bed} pieces, ${r.m.toFixed(1)} kg`);
      ok('and you can start from your camp',r.has&&r.button&&r.near<40,`${r.near.toFixed(0)} m from it`);await E(`Promise.resolve().then(()=>{App.sim.ch.v.fill(0);run(.5);Hands.held=true;Foot.out();run(.3);face(Camp.R.camps[0].x,Camp.R.camps[0].z,2,-.45,0);run(1);draw()})`);await shot('back')}
    {const r=await E(`(()=>{App.drawMap($('bigmap').getContext('2d'),720,0,0,App.world.size,true,{ui:1});const o=Store.backup(),had=Object.keys(o.more.camps?.maps||{});localStorage.removeItem('line-camps');Camp.all=null;Store.unpack({camps:JSON.parse(JSON.stringify(o.more.camps))},{maps:0},()=>true,new Set());const k=Object.keys(Camp.store().maps),back=k.join();Store.unpack({camps:{maps:{'x|y':null,'idaho|cedar':{camps:'no'}},bed:{a:7}}},{maps:0},()=>true,new Set());return{had,back,after:Object.keys(Camp.store().maps).join(),rocks:Camp.store().maps['idaho|cedar']?.camps[0]?.rocks.length}})()`);
      ok('a backup carries your camps, and a bad one hurts nothing',r.had.includes('idaho|cedar')&&r.back.includes('idaho|cedar')&&r.after===r.back&&r.rocks===before.rocks,JSON.stringify(r))}
    // a saved file that's been mangled
    {const r=await E(`(()=>{localStorage.setItem('line-camps',JSON.stringify({maps:{'idaho|cedar':{camps:[null,{x:1},{x:App.sim.ch.x[0],z:App.sim.ch.x[2]}],loose:'x',stacks:[{}]}},bed:7}));Camp.all=null;Camp.stale=false;Camp.key='';run(1);return{camps:Camp.R.camps.length,bed:Wood.bed.length}})()`);ok('a mangled save opens anyway',r.camps===1&&r.bed===0,JSON.stringify(r))}
    clean()}
  if(want('dry')){console.log('left burning on a dry hill');
    await E('localStorage.removeItem("line-camps");Camp.all=null;Camp.R=null;Camp.stale=false;App.frozen=true;1');await open();
    ok('out in the burned hills at midday',await E(`out('${rig}','burn','mesa','midday')`)===true);
    const r=await E(`(()=>{const F=Foot,x=F.p[0]+6,z=F.p[2]+6,c=Camp.make(x,z);window.camp=c;const hot=()=>{c.H.coal=.6;c.H.T=600;c.H.bank=1;c.H.wet=0;c.H.dirt=0},log=[],say=Camp.say;Camp.say=t=>log.push(t);
      const w={mean:5,x:5,z:0,v:5},at=d=>{F.p[0]=x-d;F.p[2]=z},away=(secs)=>{for(let i=0;i<secs;i++){hot();Camp.escape(1,w)}};
      at(10);away(300);const a={near:log.length,dry:Camp.dry()};at(80);away(15);a.early=log.length;away(10);a.warned=log.length;a.plume=!!c.plume;a.run=!!c.run;at(10);away(1);a.back=!c.plume&&!c.left;at(80);away(200);a.gone=!!c.run;for(let i=0;i<200;i++){hot();Camp.escape(1,w)}a.lit=App.trail.fire?.lit.length||0;a.why=[App.map,App.trail.L.sky,App.trail.L.hour,!!App.world.big,Camp.snow(),+AIR[80].toFixed(2),Camp.R.camps.includes(c)];a.log=log;Camp.say=say;
      // and it can be kept and opened with a fire still running
      Camp.save();Camp.key='';run(1);a.reopened=Camp.R.camps.length;return a})()`);
    ok('never while you’re by it',r.dry&&r.near===0,JSON.stringify(r.why));ok('walk off and there’s a warning well before anything happens',r.early===0&&r.warned===1&&r.plume&&!r.run,JSON.stringify(r.log));
    ok('go back and that’s the end of it',r.back);ok('leave it long enough and it gets into the grass',r.gone&&r.lit>3&&r.log.length>=2,r.lit+' patches alight');ok('a save with one running opens fine',r.reopened===1);
    await E(`(()=>{const c=camp;face(c.x,c.z,14,-.15,0);run(1);draw()})()`);await shot('plume');clean()}}
  }catch(e){bad++;console.log(' FAIL  the test itself fell over:',e.message.slice(0,600),errs.slice(0,3).join(' | '))}
  await b.close();sv.kill()}
console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
