// accounts, from making one to handing out roles, against a pretend server. SHOTS=DIR saves pictures. ONLY=sizes just looks at the small screens. node dev/account.mjs [DIR]
import {createRequire} from 'module';import {spawn} from 'child_process';import path from 'path';
const {chromium}=createRequire('/opt/npm-tools/')('playwright');
const site=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),port=8600+Math.floor(Math.random()*290),sv=spawn('python3',['-m','http.server',String(port),'-d',site],{stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],b=await chromium.launch({args});let bad=0;const errs=[],ok=(n,v,x='')=>{if(v!==true)bad++;console.log(v===true?'  ok  ':' FAIL ',n,v===true?'':JSON.stringify(v)?.slice(0,300),x)};
/* ---------- the pretend server ---------- */
const U=[{id:'u-boss',email:'boss@x.test',pass:'boss password',name:'Boss',role:'admin',ok:true,made:1e12},{id:'u-ola',email:'ola@x.test',pass:'ola password',name:'Ola',role:'player',ok:true,made:1.1e12}],T={},seen=[];let n=0,down=false,refreshes=0;
const session=(u,life=3600)=>{const a='at'+ ++n,r='rt'+n;T[a]=u.id;T[r]=u.id;return{access_token:a,refresh_token:r,expires_in:life,user:{id:u.id}}},no=(s,c)=>({s,j:{error_code:c}});
const answer=(m,p,q,B,tok)=>{const me=U.find(u=>u.id===T[tok]);
  if(p==='/rest/v1/rpc/name_free')return{j:!U.some(u=>u.name.toLowerCase()===B.want.toLowerCase())};
  if(p==='/auth/v1/signup'){U.push({id:'u'+U.length,email:B.email,pass:B.password,name:B.data.name,role:'player',made:Date.now()});return{j:{id:'x'}}}
  if(p==='/auth/v1/resend'||p==='/auth/v1/recover')return{j:{}};
  if(p==='/auth/v1/verify'){const u=U.find(u=>u.email===B.email);if(!u||B.token!=='123456')return no(403,'otp_expired');u.ok=true;return{j:session(u)}}
  if(p==='/auth/v1/token'){if(q.get('grant_type')==='refresh_token'){refreshes++;const id=T[B.refresh_token];if(!id)return no(400,'refresh_token_not_found');delete T[B.refresh_token];return{j:session(U.find(u=>u.id===id))}}const u=U.find(u=>u.email===B.email&&u.pass===B.password);return!u?no(400,'invalid_credentials'):!u.ok?no(400,'email_not_confirmed'):{j:session(u)}}
  if(!me)return no(401,'bad_jwt');
  if(p==='/auth/v1/logout')return{s:204};if(p==='/auth/v1/user'){me.pass=B.password;return{j:{}}}
  if(p==='/rest/v1/profiles'){const id=q.get('id')?.slice(3),like=q.get('name')?.slice(7,-1).replace(/\\/g,'').toLowerCase();return{j:U.filter(u=>(me.role==='admin'||u===me)&&(!id||u.id===id)&&(!like||u.name.toLowerCase().includes(like))).map(({id,name,role,made})=>({id,name,role,made}))}}
  if(p==='/rest/v1/rpc/set_role'){if(me.role!=='admin'||B.who===me.id)return{s:403,j:{code:'42501'}};U.find(u=>u.id===B.who).role=B.to_role;return{s:204}}
  if(p==='/rest/v1/rpc/delete_me'){U.splice(U.indexOf(me),1);return{s:204}}return no(404,'?')};
const mk=async(size={width:852,height:393},o={})=>{const c=await b.newContext({viewport:size,hasTouch:true,isMobile:true,serviceWorkers:'block',...o}),p=await c.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>errs.push(e.message));
  await c.route('https://accounts.test/**',async r=>{if(down)return r.abort();const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});const tok=(q.headers().authorization||'').slice(7),a=answer(q.method(),u.pathname,u.searchParams,q.postDataJSON(),tok);seen.push(q.url());return r.fulfill({status:a.s||200,headers:{...H,'content-type':'application/json'},body:a.j===undefined?'':JSON.stringify(a.j)})});
  await c.route('**/account.js*',async r=>{const f=await r.fetch();return r.fulfill({response:f,body:(await f.text()).replace(/URL:'[^']*',KEY:'[^']*'/,"URL:'https://accounts.test',KEY:'pk'")})});
  await p.goto(`http://localhost:${port}/index.html#garage`);await p.waitForFunction('typeof App!=="undefined"&&App.ready');return p},
 open=async p=>{await p.evaluate(()=>{App.settings(true);[...document.querySelectorAll('.snav button')].find(e=>e.textContent==='Account').click()})},
 tap=(p,t)=>p.locator('.acct button',{hasText:t}).first().click(),fill=async(p,o)=>{for(const k in o)await p.fill(`.acct input[name=${k}]`,o[k])},says=(p,t)=>p.waitForFunction(t=>document.querySelector('.acct')?.textContent.includes(t),t,{timeout:15000}).then(()=>true,async()=>p.textContent('.acct')),
 shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/${n}.png`})};
try{
if(!process.env.ONLY){
let p=await mk();await open(p);await shot(p,'in');ok('nothing’s asked of the server before you sign in',seen.length===0,seen.join());
ok('every settings tab fits',await p.evaluate(()=>{const n=document.querySelector('.snav'),R=n.getBoundingClientRect();return[...n.children].every(e=>{const r=e.getBoundingClientRect();return r.bottom<=R.bottom+1&&r.right<=R.right+1})||n.scrollHeight>n.clientHeight&&getComputedStyle(n).overflowY==='auto'}));
await fill(p,{email:'ola@x.test',pass:'wrong wrong'});await tap(p,'Sign in');ok('a wrong password says so, and not which part is wrong',await says(p,'don’t go together'));
await tap(p,'Make an account');await shot(p,'up');await fill(p,{name:'<b>x',email:'pat@x.test',pass:'long enough pass'});await tap(p,'Make it');ok('a bad username is turned down',await says(p,'3 to 20'));
await fill(p,{name:'OLA'});await tap(p,'Make it');ok('so is a taken one',await says(p,'taken'));await fill(p,{name:'Pat',pass:'short'});await tap(p,'Make it');ok('and a short password',await says(p,'at least 10'));
await fill(p,{pass:'long enough pass'});await tap(p,'Make it');ok('then it asks for the code',await says(p,'there’s a code'));await shot(p,'code');
await fill(p,{code:'999999'});await tap(p,'Done');ok('a wrong code doesn’t work',await says(p,'wrong or too old'));await fill(p,{code:'123 456'});await tap(p,'Done');ok('the right one signs you in',await says(p,'Pat'));await shot(p,'me');
ok('a player gets no role page, no locked trucks, no Dev screen',await p.evaluate('!Acct.trucks&&!Lab.on&&Store.list().length===1&&!document.querySelector(".acct").textContent.includes("Players and roles")'));
ok('the sign in never gets into a backup or a reset copy',await p.evaluate(async()=>{const k=Acct.me.rt,s=JSON.stringify(await Store.backup())+JSON.stringify(await Open.pack());return!s.includes(k)&&!s.includes('pal-account')}));
const a=await mk();await open(a);await fill(a,{email:'boss@x.test',pass:'boss password'});await tap(a,'Sign in');await says(a,'Players and roles');ok('the admin gets the Dev screen without the password',await a.evaluate('Lab.on&&Store.list().length>5'));
await tap(a,'Players and roles');ok('and sees everybody',await says(a,'Pat'));ok('but no emails',await a.evaluate('!document.querySelector(".acct").innerHTML.includes("@")'));ok('their own role can’t be touched',await a.evaluate('document.querySelector("[aria-label=\\"Role for Boss\\"]").disabled'));
await a.selectOption('[aria-label="Role for Pat"]','playtester');ok('one pick makes a playtester',await says(a,'Pat is a playtester now'));await shot(a,'all');await a.selectOption('[aria-label="Role for Ola"]','admin');ok('making an admin asks first',await says(a,'Make Ola one?')===true&&U[1].role==='player');await tap(a,'No');
await a.fill('.find input','ol');await a.waitForFunction('document.querySelectorAll(".folk").length===1');ok('you can look one up',await a.textContent('.folk b')==='Ola');await a.close();
await p.evaluate('Acct.who()');ok('the playtester’s trucks come out, the Dev screen doesn’t',await p.evaluate('Store.list().length>5&&!Lab.on'));
await p.evaluate(()=>{const m=Acct.read();m.till=0;Acct.keep(m)});refreshes=0;await p.evaluate('Promise.all([Acct.token(),Acct.token(),Acct.token()])');ok('an old token’s swapped once, not three times',refreshes===1,String(refreshes));
down=true;await p.reload();await p.waitForFunction('App.ready');await p.evaluate(()=>{const m=Acct.read();m.till=0;Acct.keep(m);return Acct.who().catch(()=>{})});ok('with no signal you’re still signed in and still a playtester',await p.evaluate('Acct.me?.name==="Pat"&&Store.list().length>5'));down=false;
for(const k in T)delete T[k];await p.evaluate('Acct.who().catch(()=>{})');ok('if the server ends it, you’re out and the trucks go away',await p.evaluate('!Acct.me&&!localStorage.getItem("pal-account")&&Store.list().length===1'));
await open(p);await tap(p,'Lost password');await fill(p,{email:'pat@x.test'});await tap(p,'Send a code');await says(p,'on its way');await fill(p,{code:'123456'});await tap(p,'Next');await says(p,'New password');ok('the code alone doesn’t keep you signed in',await p.evaluate('!localStorage.getItem("pal-account")'));await fill(p,{pass:'a whole new one'});await tap(p,'Save it');ok('a lost password gets a new one',await says(p,'New password saved')===true&&U.find(u=>u.name==='Pat').pass==='a whole new one');
await tap(p,'Delete my account');await says(p,'for good');await tap(p,'Delete it');ok('deleting it deletes it',await says(p,'account’s gone')===true&&!U.some(u=>u.name==='Pat'));await p.close()}
for(const[n,s]of[['tall',{width:390,height:844}],['small',{width:667,height:375}]]){const q=await mk(s);await open(q);await tap(q,'Make an account');await shot(q,n);ok(n+': nothing runs off the side',await q.evaluate('(b=>b.scrollWidth<=b.clientWidth+1)(document.querySelector(".sbody"))&&(b=>b.scrollWidth<=b.clientWidth+1)(document.querySelector(".snav"))'));await q.close()}
ok('no errors',errs.length===0,errs.join(' | '))}catch(e){bad++;console.log(' FAIL ',e.message)}finally{await b.close();sv.kill()}process.exit(bad?1:0);
