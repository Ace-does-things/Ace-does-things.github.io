/* Player accounts: signing up, signing in, roles, and the page where an admin hands them out. The game never needs one, and nothing here runs while you drive.
   The rules aren't in this file. They're in the database (tools/accounts.sql), so changing anything here only changes what your own screen shows. */
"use strict";
const Acct={
  // where the accounts live. Both of these are meant to be public: the key only says which game is asking. The secret one must never go in here
  URL:'https://wpmszxagutnebunhlfte.supabase.co',KEY:'sb_publishable_to44_FFiKUN59F_DyKlIDg_Ad2z3UCQ',
  ROLES:{player:'Player',playtester:'Playtester',developer:'Developer',admin:'Admin'},NAME:/^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$/,LEAST:10,
  me:null,at:'in',mail:'',note:'',bad:false,busy:false,soon:null,
  get ready(){return!!(this.URL&&this.KEY&&SITE)},
  // playtesters and up get every truck and part, and the Dev screen, the way the dev password gives them
  get trucks(){return!!this.me&&['playtester','developer','admin'].includes(this.me.role)},get dev(){return this.trucks},get boss(){return this.me?.role==='admin'},

  /* ---------- staying signed in ----------
     It's kept outside the drawers the saves live in, so it never ends up in a backup file or a bug report */
  BOX:'pal-account',
  read(){try{const m=JSON.parse(localStorage.getItem(this.BOX));return m?.id&&m.rt?m:null}catch{return null}},
  keep(m){this.me=m;try{m?localStorage.setItem(this.BOX,JSON.stringify(m)):localStorage.removeItem(this.BOX)}catch{}},
  wire(){if(!this.ready)return;this.me=this.read();this.roles();this.hail();if(this.me)setTimeout(()=>this.who().catch(()=>{}),4000);
    // signed out or in on another tab
    addEventListener('storage',e=>{if(e.key===this.BOX){this.me=this.read();this.roles();this.draw()}})},
  // the Dev screen follows the role, and the garage looks again if that changed anything
  roles(){const was=this.was_,now=this.trucks+'/'+this.dev;Lab.on=this.dev||Lab.pref?.('lab')===Lab.KEY;this.was_=now;if(was!==undefined&&was!==now&&App.ready){Open.again();if(App.mode==='drive')Hands.build()}},

  let_(){return Lab.pref?.('lab')===Lab.KEY},
  /* ---------- telling playtesters to sign in ----------
     Once, on the menu, on a device that has the dev password in and nobody signed in */
  hail(){if(this.me||!this.let_()||Lab.pref('pal-hail'))return;const t=setInterval(()=>{if(this.me||!this.let_()){clearInterval(t);return}if(!App.ready||!['title','garage'].includes(App.mode)||App.mode==='title'&&!($('title').classList.contains('on')&&!$('title').classList.contains('waking'))||Intro.on||document.querySelector('.veil:not([hidden])'))return;clearInterval(t);
    const go=at=>{Lab.pref('pal-hail',1);v.remove();if(at){this.at=at;Lay.tab='Account';App.settings(true)}},b=(n,at,c='')=>el('button',{type:'button',class:c,textContent:n,on:{click:()=>go(at)}}),v=el('div',{class:'veil',id:'hail',style:'z-index:8',on:{keydown:e=>{if(e.key==='Escape'){e.stopPropagation();go()}}}},el('section',{class:'panel',role:'dialog','aria-labelledby':'hailh'},el('h2',{id:'hailh',textContent:'Playtesters, sign in!'}),el('p',{class:'say',textContent:'Make an account and you’re a playtester. You keep all the trucks and cheats you have now, and they’ll be there on any device you sign in on.'}),el('div',{class:'row'},b('Make an account','up','cta'),b('Sign in','in'),b('Not now','','flat'))));document.body.append(v);v.querySelector('.cta').focus()},700)},

  /* ---------- asking ---------- */
  async ask(path,{method='POST',body,token,head,wait=15000}={}){let r;const stop=new AbortController(),t=setTimeout(()=>stop.abort(),wait);
    try{r=await fetch(this.URL+path,{method,signal:stop.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:{apikey:this.KEY,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{}),...head},body:body&&JSON.stringify(body)});
      const s=await r.text();let j=null;try{j=s?JSON.parse(s):null}catch{}
      if(!r.ok)throw Object.assign(Error('refused'),{status:r.status,code:j?.error_code||j?.code||'',said:j?.msg||j?.message||''});return j}
    catch(e){throw e.status?e:Object.assign(Error('offline'),{code:'offline'})}finally{clearTimeout(t)}},
  took(j,m={}){return{...m,id:j.user?.id||m.id,at:j.access_token,rt:j.refresh_token,till:Date.now()+(j.expires_in||3600)*1000}},
  // a good token. A used one can't be used twice, so two tabs take turns
  async token(){const get=async()=>{const m=this.read();if(!m)throw Object.assign(Error('out'),{code:'out'});if(m.till-Date.now()>6e4){this.me=m;return m.at}
      try{this.keep(this.took(await this.ask('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:m.rt}}),m));return this.me.at}catch(e){if(e.status>=400&&e.status<500&&e.status!==429){this.keep(null);this.roles();this.draw();throw Object.assign(Error('out'),{code:'out'})}throw e}};
    return navigator.locks?navigator.locks.request(this.BOX,get):get()},
  async who(){const token=await this.token(),id=this.me.id,[p]=await this.ask(`/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=name,role`,{method:'GET',token});if(!p)throw Object.assign(Error('gone'),{code:'out'});// this device had the dev password in, so whoever it is was let in already. The server only ever makes a player a playtester this way, and only somebody whose role nobody's touched
    if(p.role==='player'&&this.let_()&&!this.me?.asked){try{p.role=await this.ask('/rest/v1/rpc/join_playtest',{token,body:{}})||p.role;if(this.me?.id===id)this.me.asked=1}catch{}}
    if(this.me?.id===id){this.keep({...this.me,name:p.name,role:p.role});this.roles()}return this.me},
  async enter(j){this.keep(this.took(j));try{await this.who()}catch(e){this.keep(null);throw e}this.go('me');Cloud.sync(true)},
  async out(everywhere){const m=this.me;try{if(m)await this.ask('/auth/v1/logout?scope='+(everywhere?'global':'local'),{token:await this.token()})}catch(e){if(everywhere&&e.code!=='out')throw e}this.keep(null);this.roles();this.go('in')},

  /* ---------- what went wrong, in words ---------- */
  why(e){const c=e.code||'';if(!e.status&&c!=='offline'&&c!=='out')console.error(e);
    return{offline:'Can’t reach the accounts right now. The game works fine without them.',out:'You’ve been signed out. Sign in again.',invalid_credentials:'That email and password don’t go together.',email_address_invalid:'That email doesn’t look right.',validation_failed:'That email doesn’t look right.',weak_password:'That password’s too easy to guess. Try a longer one.',same_password:'That’s the password you already have.',otp_expired:'That code’s wrong or too old. You can get a new one below.',over_email_send_rate_limit:'Too many emails just now. Try again in a few minutes.',over_request_rate_limit:'Too many tries. Wait a few minutes.',user_already_exists:'There’s already an account with that email.',email_exists:'There’s already an account with that email.',signup_disabled:'New accounts are closed right now.','42501':'You’re not allowed to do that.'}[c]||(e.status===429?'Too many tries. Wait a few minutes.':'That didn’t work. Try again in a minute.')},

  /* ---------- the page in Settings ---------- */
  page(){this.box=el('div',{class:'acct',on:{keydown:e=>{if(e.key!=='Escape')e.stopPropagation()}}});if(this.me&&!['me','all'].includes(this.at))this.at='me';if(!this.me&&['me','all','fresh'].includes(this.at)&&!this.soon)this.at='in';this.draw();if(this.me)this.who().then(()=>this.at==='me'&&this.draw()).catch(e=>{if(e.code==='out')this.draw()});return[this.box]},
  go(at,note='',bad=false){this.at=at;this.note=note;this.bad=bad;this.draw()},
  draw(){const B=this.box;if(!B?.isConnected&&B?.childNodes.length)return;if(!B)return;if(!this.me&&['me','all'].includes(this.at))this.at='in';B.replaceChildren(...[this[this.at+'_'](),this.note&&el('p',{class:'say'+(this.bad?' bad':''),role:'status',textContent:this.note})].flat().filter(Boolean))},
  say(t,bad=true){this.note=t;this.bad=bad;let p=this.box?.querySelector(':scope>[role=status]');if(!p){p=el('p',{role:'status'});this.box?.append(p)}p.className='say'+(bad?' bad':'');p.textContent=t;p.scrollIntoView?.({block:'nearest'})},
  // one thing at a time, and the button says it's working
  async run(b,f){if(this.busy)return;this.busy=true;if(this.note)this.say('',false);const l=b?.textContent;if(b){b.disabled=true;b.textContent='One second'}try{await f()}catch(e){this.say(this.why(e))}finally{this.busy=false;if(b){b.disabled=false;b.textContent=l}}},
  field(label,name,o={}){return el('label',{class:'ln'},el('span',{textContent:label}),el('input',{type:'text',name,required:true,autocapitalize:'off',autocorrect:'off',spellcheck:false,...o}))},
  form(fields,cta,go,...more){const b=el('button',{type:'submit',class:'cta',textContent:cta});return el('form',{noValidate:true,on:{submit:e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));for(const k in v)if(k!=='pass')v[k]=v[k].trim();if(Object.values(v).some(x=>!x))return this.say('Fill in every line first.');this.run(b,()=>go(v))}}},fields,el('div',{class:'row'},b,more))},
  link(t,f){return el('button',{type:'button',class:'flat',textContent:t,on:{click:f}})},text(t){return el('p',{class:'say',textContent:t})},
  mail_(){return this.field('Email','email',{type:'email',inputmode:'email',autocomplete:'username',value:this.mail,maxLength:254})},

  in_(){return[this.form([this.mail_(),this.field('Password','pass',{type:'password',autocomplete:'current-password',maxLength:72})],'Sign in',async v=>{this.mail=v.email;try{await this.enter(await this.ask('/auth/v1/token?grant_type=password',{body:{email:v.email,password:v.pass}}))}catch(e){if(e.code!=='email_not_confirmed')throw e;await this.again();this.go('code','That email hasn’t been checked yet, so here’s a new code.')}},this.link('Make an account',()=>this.go('up')),this.link('Lost password',()=>this.go('lost'))),this.text('You don’t need an account to play.')]},
  up_(){return[this.form([this.field('Username','name',{autocomplete:'nickname',maxLength:20}),this.mail_(),this.field('Password','pass',{type:'password',autocomplete:'new-password',maxLength:72})],'Make it',async v=>{this.mail=v.email;if(!this.NAME.test(v.name))return this.say('A username is 3 to 20 letters and numbers. Dashes and underscores work too, just not first.');if(v.pass.length<this.LEAST)return this.say(`Make the password at least ${this.LEAST} characters.`);
      if(!await this.ask('/rest/v1/rpc/name_free',{body:{want:v.name}}))return this.say('That username’s taken. Try another.');
      const j=await this.ask('/auth/v1/signup',{body:{email:v.email,password:v.pass,data:{name:v.name}}});if(j?.access_token)return this.enter(j);this.go('code')},this.link('I have one',()=>this.go('in'))),
    this.text('Your save goes with your account, so it’s there on any device. Your username is the only thing other players could ever see. Your email is only for codes like the one you’re about to get. Your password is scrambled, so nobody can read it, and you can delete all of it whenever you want. You have to be 13 or older.')]},
  // a code you type, not a link you tap: on an iPhone a link would open in Safari and leave the home screen app signed out
  code_(){return[this.text(`If ${this.mail} can have an account, there’s a code in its inbox. Check the junk folder too.`),this.form([this.num()],'Done',async v=>this.enter(await this.check('signup',v.code))),el('div',{class:'row'},this.link('Send a new code',e=>this.run(e.currentTarget,async()=>{await this.again();this.say('Sent. Only the newest one works.',false)})),this.link('Sign in instead',()=>this.go('in')))]},
  num(){return this.field('Code','code',{inputmode:'numeric',autocomplete:'one-time-code',maxLength:12})},check(type,code){return this.ask('/auth/v1/verify',{body:{type,email:this.mail,token:code.replace(/\D/g,'')}})},again(){return this.ask('/auth/v1/resend',{body:{type:'signup',email:this.mail}})},
  lost_(){return[this.form([this.mail_()],'Send a code',async v=>{this.mail=v.email;await this.ask('/auth/v1/recover',{body:{email:v.email}});this.go('back')},this.link('Never mind',()=>this.go('in')))]},
  back_(){return[this.text(`If there’s an account for ${this.mail}, a code is on its way.`),this.form([this.num()],'Next',async v=>{this.soon=await this.check('recovery',v.code);this.go('fresh')},this.link('Start over',()=>this.go('lost')))]},
  // the code let you in, but it isn't kept until there's a new password. Everywhere else gets signed out
  fresh_(){return[this.form([this.field('New password','pass',{type:'password',autocomplete:'new-password',maxLength:72})],'Save it',async v=>{if(v.pass.length<this.LEAST)return this.say(`Make the password at least ${this.LEAST} characters.`);const token=this.soon.access_token;await this.ask('/auth/v1/user',{method:'PUT',token,body:{password:v.pass}});await this.ask('/auth/v1/logout?scope=others',{token}).catch(()=>{});const j=this.soon;this.soon=null;await this.enter(j);this.say('New password saved.',false)},this.link('Never mind',()=>{const token=this.soon?.access_token;this.soon=null;if(token)this.ask('/auth/v1/logout?scope=local',{token}).catch(()=>{});this.go('in')}))]},

  me_(){const m=this.me,gone=el('div',{class:'row'},this.link('Delete my account',()=>gone.replaceChildren(this.text('This deletes your username, email, password and the save on your account for good. What’s on this device stays.'),el('button',{type:'button',textContent:'Keep it',on:{click:()=>this.draw()}}),el('button',{type:'button',class:'red',textContent:'Delete it',on:{click:e=>this.run(e.currentTarget,async()=>{await this.ask('/rest/v1/rpc/delete_me',{token:await this.token(),body:{}});Cloud.state(null);this.keep(null);this.roles();this.go('in','Your account’s gone.')})}}))));
    return[el('div',{class:'ln'},el('span',{textContent:'Signed in as'}),el('b',{textContent:m.name||'...'})),m.role&&m.role!=='player'&&el('div',{class:'ln'},el('span',{textContent:'Role'}),el('b',{textContent:this.ROLES[m.role]||m.role})),
      Cloud.lines(),this.boss&&el('div',{class:'row'},el('button',{type:'button',class:'cta',textContent:'Players and roles',on:{click:()=>this.go('all')}})),
      el('div',{class:'row'},el('button',{type:'button',textContent:'Sign out',on:{click:e=>this.run(e.currentTarget,()=>this.out())}}),this.link('Sign out everywhere',e=>this.run(e.currentTarget,()=>this.out(true)))),!this.boss&&gone]},

  /* ---------- who's who, for an admin ---------- */
  all_(){const list=el('div',{class:'folks'}),find=el('input',{type:'text',placeholder:'Find a username','aria-label':'Find a username',autocapitalize:'off',autocorrect:'off',spellcheck:false,maxLength:20});let n=0,t;
    const load=async()=>{const k=++n,q=find.value.replace(/[^A-Za-z0-9_-]/g,'').replace(/_/g,'\\_');try{const l=await this.ask(`/rest/v1/profiles?select=id,name,role,made&order=made.desc&limit=50${q?'&name=ilike.'+encodeURIComponent('*'+q+'*'):''}`,{method:'GET',token:await this.token()});if(k!==n)return;list.replaceChildren(...(l.length?l.map(p=>this.person(p)):[this.text(q?'Nobody by that name.':'Nobody yet.')]))}catch(e){if(k===n)list.replaceChildren(el('p',{class:'say bad',textContent:this.why(e)}))}};
    find.oninput=()=>{clearTimeout(t);t=setTimeout(load,300)};load();return[el('div',{class:'row find'},find,this.link('Done',()=>this.go('me'))),list]},
  person(p){const own=p.id===this.me?.id,s=el('select',{'aria-label':'Role for '+p.name,disabled:own},Object.entries(this.ROLES).map(([k,v])=>el('option',{value:k,textContent:v}))),row=el('div',{class:'folk'},el('div',{},el('b',{textContent:p.name}),el('small',{textContent:own?'You':'Joined '+new Date(p.made).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'})})),s),ask=el('div',{class:'row'});s.value=p.role;
    const put=async()=>{const to=s.value;ask.remove();s.disabled=true;try{await this.ask('/rest/v1/rpc/set_role',{token:await this.token(),body:{who:p.id,to_role:to}});p.role=to;this.say(`${p.name} is ${/^a/i.test(this.ROLES[to])?'an':'a'} ${this.ROLES[to].toLowerCase()} now.`,false)}catch(e){s.value=p.role;this.say(this.why(e))}s.disabled=false};
    // another admin can do everything you can, so that one asks first
    s.onchange=()=>{ask.remove();if(s.value!=='admin')return put();ask.replaceChildren(this.text(`Admins can change anybody’s role, yours too. Make ${p.name} one?`),el('button',{type:'button',class:'red',textContent:'Make them an admin',on:{click:put}}),el('button',{type:'button',textContent:'No',on:{click:()=>{s.value=p.role;ask.remove()}}}));row.append(ask)};return row}
};
