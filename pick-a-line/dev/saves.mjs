// saves that follow the account: two pretend devices, one pretend server. SHOTS=DIR saves pictures. node dev/saves.mjs [DIR]
import {createRequire} from 'module';import {spawn} from 'child_process';import path from 'path';
await import('./quick.mjs');const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=8900+Math.floor(Math.random()*90),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0,down=false;const errs=[],rows={},ok=(n,v,x='')=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',n,v===true?'':JSON.stringify(v)?.slice(0,300),x)};
const run=(id,at)=>({id,rig:'cherokee',v:1,map:'idaho',seed:'cedar',place:'x',at,time:1,line:[],spots:[],broke:[]});
const mk=async(before={},who='pat')=>{const c=await b.newContext({viewport:{width:852,height:393},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errs.push(e.message));
  await c.route('https://accounts.test/**',async r=>{if(down)return r.abort();const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});const me=(q.headers().authorization||'').slice(7),B=q.postDataJSON();let j=[];
    if(u.pathname.endsWith('/profiles'))j=[{name:me,role:'player'}];if(u.pathname.endsWith('/saves'))j=rows[me]?[rows[me]]:[];
    if(u.pathname.endsWith('/put_save')){const o=rows[me];if(B.base===0?o:o?.rev!==B.base)j=0;else{rows[me]={rev:(o?.rev||0)+1,at:new Date().toISOString(),data:B.save};j=rows[me].rev}}
    return r.fulfill({status:200,headers:{...H,'content-type':'application/json'},body:JSON.stringify(j)})});
  await c.route('**/account.js*',async r=>{const f=await r.fetch();return r.fulfill({response:f,body:(await f.text()).replace(/URL:'[^']*',KEY:'[^']*'/,"URL:'https://accounts.test',KEY:'pk'")})});
  await p.addInitScript(([o])=>{if(!localStorage.getItem('been')){localStorage.setItem('been','1');for(const k in o)localStorage.setItem(k,JSON.stringify(o[k]))}},[before]);p.who=who;await p.goto(`http://localhost:${port}/index.html#garage`);await up(p);return p},
 up=p=>p.waitForFunction('typeof App!=="undefined"&&App.ready'),
 // signed in as if from the Account page. If that loads a save, the page starts over
 enter=(p,who=p.who)=>p.evaluate(w=>{Acct.keep({id:w,name:w,role:'player',at:w,rt:'r',till:Date.now()+36e5});Cloud.sync(true)},who),
 runs=p=>p.evaluate('Store.runs.map(r=>r.id).sort().join()').catch(()=>'...'),till=async(p,w)=>{let g;const t0=Date.now();while(Date.now()-t0<25000){g=await runs(p);if(g===w)return true;await p.waitForTimeout(250)}return g},
 rev=async(n,who='pat')=>{for(let i=0;i<150;i++){if(rows[who]?.rev===n)return true;await new Promise(r=>setTimeout(r,200))}return rows[who]?.rev??0},drive=(p,id)=>p.evaluate(async r=>{Cloud.was=null;await Store.saveRun(r);const p=Cloud.sync();await Promise.race([p,new Promise(ok=>setTimeout(ok,1500))])},run(id,Date.now())),
 aside=p=>p.evaluate('Cloud.shelf().then(l=>l.map(o=>JSON.parse(o.drawer["line-runs"]||"[]").map(r=>r.id).join()).join("|"))'),pick=async(p,t)=>{const q=p.locator('.veil[style] button',{hasText:t});await q.waitFor();if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/pick.png'});await q.click()};
try{
const [e,a,c]=await Promise.all([mk(),mk({'line-runs':[run('a1',1e12)],'line-gfx':{sharp:1.5}}),mk({'line-runs':[run('c1',1e12)],'line-gfx':{sharp:3}})]);
await enter(e);await e.waitForTimeout(900);ok('a device with nothing on it doesn’t claim the account',!rows.pat);
await enter(a);ok('the first one with a save puts it there',await rev(1));ok('squeezed',rows.pat?.data[0]==='z');
await enter(c);ok('the next one loads it',await till(c,'a1'));await up(c);ok('what it had is set aside, not lost',await aside(c)==='c1',await aside(c));ok('its graphics stay its own',await c.evaluate('JSON.parse(localStorage["line-gfx"]).sharp===3'));
await c.waitForTimeout(700);ok('loading one doesn’t send it back up',rows.pat.rev===1);
await drive(c,'c2');ok('a drive on one goes up',await rev(2));await a.reload();ok('and shows up on the other, without asking',await till(a,'a1,c2'));await up(a);ok('with nothing set aside, since nothing was lost',await aside(a)==='');
down=true;await drive(a,'a3');down=false;await drive(c,'c3');ok('played apart: one gets there first',await rev(3));await enter(a);await pick(a,'this device');ok('it asks, and keeps the one you pick',await rev(4)===true&&await till(a,'a1,a3,c2'));ok('the other’s set aside',await aside(a)==='a1,c2,c3',await aside(a));
await drive(c,'c4');await pick(c,'from my account');ok('picking the account’s one loads it',await till(c,'a1,a3,c2'));await up(c);ok('and that one’s set aside too',(await aside(c)).split('|')[0]==='a1,c2,c3,c4',await aside(c));
await c.evaluate('Cloud.back(0)').catch(()=>{});ok('an older save can be put back',await till(c,'a1,c2,c3,c4'));await up(c);ok('and it goes up to the account',await rev(5));
// an older copy of the game doesn't know about achievements, so what it sends back has none
await c.evaluate(()=>{Feats.add({wood:1});return Cloud.sync()});ok('an achievement goes up too',await rev(6));rows.pat={rev:7,at:new Date().toISOString(),data:await c.evaluate(()=>{const o=Cloud.take();delete o['line-feats'];return Cloud.pack(o)})};
await c.evaluate(()=>{setTimeout(()=>Cloud.sync(true))});ok('and isn’t lost to a device that hasn’t updated',await c.waitForFunction(()=>typeof App!=='undefined'&&App.ready&&Cloud.state()?.rev===7&&Feats.has('wood'),null,{timeout:20000}).then(()=>true,()=>false));await up(c);
await enter(c,'sam');await pick(c,'Start fresh');ok('somebody else signing in here can start fresh',await till(c,''));await up(c);ok('without touching the first account',rows.pat.rev===5&&!rows.sam);
await a.evaluate(()=>{const real=Storage.prototype.setItem;let n=0;Storage.prototype.setItem=function(k,v){if(k==='line-runs'&&!n++)throw Error('full');return real.call(this,k,v)};try{Cloud.wear({'line-runs':'[]'},null,'x')}catch{}});ok('if a save won’t fit, the old one’s still there',await a.evaluate('JSON.parse(localStorage["line-runs"]).length===3&&!Open.busy'));
await a.evaluate(()=>{App.settings(true);[...document.querySelectorAll('.snav button')].find(e=>e.textContent==='Account').click()});await a.waitForTimeout(800);if(process.env.SHOTS)await a.screenshot({path:process.env.SHOTS+'/saved.png'});ok('the Account page says when it saved',/Saved to your account/.test(await a.textContent('.acct')),await a.textContent('.acct'));
ok('no errors',errs.length===0,errs.join(' | '))}catch(e){bad++;console.log(' FAIL ',e.message.slice(0,400))}finally{await b.close();sv.kill()}process.exit(bad?1:0);
