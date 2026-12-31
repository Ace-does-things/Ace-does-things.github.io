/* What the garage remembers. Rigs and drives are saved with the page, so they're there on any device and Claude can add a rig from a chat.
   rigs/<id> = {id, cur, versions:[{v, note, build, at}]}    runs/<id> = one drive
   If saved data can't be reached, everything falls back to this browser. The website and the home screen app always work that way.
   Corin's own rigs stay in shut unless the dev password's gone in. Nothing in there is ever thrown away. */
"use strict";
// true in the copy that lives on the website, false inside Claude. tools/ship.py turns it on
const SITE=!!window.LINE_APP;
const Store={db:null,rigs:new Map(),shut:new Map(),docs:null,runs:[],changed:()=>{},q:new Map(),
  // somebody who's put the dev password in, or signed in as a playtester or more, and isn't looking at it the way a player would
  dev(){return(Lab.on||Acct.trucks)&&!this.local('lab-plain')},hid(id){return GARAGE.some(g=>g.id===id)&&!this.dev()},lay(r){(this.hid(r.id)?this.shut:this.rigs).set(r.id,r)},got(id){return this.rigs.get(id)||this.shut.get(id)},
  // the one to open with when nothing else is picked
  first(){return this.rigs.has('monster')?'monster':this.rigs.has('cherokee')?'cherokee':this.list()[0]?.id},
  local(k,v){if(v!==undefined&&Open.busy)return true;try{if(v===undefined)return JSON.parse(localStorage.getItem('line-'+k));localStorage.setItem('line-'+k,JSON.stringify(v));return true}catch{return null}},
  // no room left: let go of the drawn lines of the oldest drives, a dozen at a time. Rigs are never touched
  room(){const o=this.drives.filter(x=>x.line?.length).sort((a,b)=>a.at-b.at).slice(0,12);for(const x of o)x.line=[];return o.length>0},
  // the garage's drives. During the campaign the ones on the shelf are the campaign's, and these are put away
  get drives(){return this.away?this.away.keep.runs:this.runs},
  // v makes what goes in, so it can be made again once there's room. If there's none to be had it says so, but not every few seconds
  put(k,v,say='This device is out of room, so that didn’t save. Copy the build file to keep it.'){while(!this.local(k,v())){if(!this.room()){const t=Date.now();if(!App.re&&!(t-this.told<(say===this.said?12e4:0))){this.told=t;this.said=say;App.warn?.(say)}return false}if(k!=='runs'&&!this.db)this.local('runs',this.drives.slice(-150))}return true},
  base(){this.rigs=new Map();this.shut=new Map();STOCK.forEach((g,i)=>this.lay({id:g.id,cur:g.cur??g.versions[0].v,real:g.real,versions:structuredClone(g.versions),stock:true,n:i}))},
  // everything there is, from here and from the page. Says whether the garage in front of you is the one that changed
  load(docs=this.docs){this.docs=docs;const a=this.away,k=this.rigs;this.base();for(const d of[...(this.local('rigs')||[]),...(docs||[])])this.take(d);if(a){a.keep.rigs=this.rigs;this.rigs=k}return!a},
  take(d){if(!d||!d.id)return;const b=STOCK.find(g=>g.id===d.id);if(d.gone){this.rigs.delete(d.id);this.shut.delete(d.id);return}const vs=(Array.isArray(d.versions)?d.versions:[]).filter(v=>v&&v.build);if(!vs.length&&!b)return;const own=b?b.versions.filter(v=>!vs.some(x=>x.v===v.v)):[];this.lay({id:d.id,cur:d.cur??(vs[vs.length-1]||own[0]).v,real:d.real===undefined?b?.real:d.real||undefined,versions:structuredClone([...own,...vs]).sort((p,q)=>p.v-q.v),stock:!!b,n:b?STOCK.indexOf(b):100+(d.t||0)/1e13})},
  init(){this.load();this.runs=this.local('runs')||[];
    (async()=>{const db=await window.claude?.use?.('db');if(!db)return;this.db=db;let first=true;
      db.collection('rigs').onSnapshot(s=>{if(!this.load(s.docs.map(q=>q.data())))return;const f=first;first=false;this.changed('rigs',f)},e=>{console.warn('rigs',e.code);this.db=null;this.changed('rigs')});
      db.collection('runs').orderBy('at','desc').limit(200).onSnapshot(s=>{const l=s.docs.map(d=>({...d.data(),id:d.id}));if(this.away){this.away.keep.runs=l;return}this.runs=l;this.changed('runs')},e=>console.warn('runs',e.code))})().catch(()=>{})},
  // one write at a time per document
  write(path,data){const go=async()=>{try{data===null?await this.db.doc(path).delete():await this.db.doc(path).set(data);return true}catch(e){console.warn('save',path,e.code||e);return false}};const p=(this.q.get(path)||Promise.resolve()).then(go);this.q.set(path,p);return p},
  async saveRig(r){r.t=Date.now();if(this.away)return this.away.saveRig(r);this.lay(r);const d={id:r.id,cur:r.cur,t:r.t,...(r.real!=null?{real:r.real}:{}),versions:this.mine(r).map(v=>({v:v.v,note:v.note||'',build:v.build,at:v.at||0}))};if(this.db&&await this.write('rigs/'+r.id,JSON.parse(JSON.stringify(d))))return;const l=(this.local('rigs')||[]).filter(x=>x.id!==r.id);l.push(d);this.put('rigs',()=>l)},
  async dropRig(id){if(this.away)return;const stock=STOCK.some(g=>g.id===id);this.rigs.delete(id);if(this.db&&await this.write('rigs/'+id,stock?{id,gone:true,t:Date.now()}:null))return;const l=(this.local('rigs')||[]).filter(x=>x.id!==id);if(stock)l.push({id,gone:true});this.put('rigs',()=>l)},
  async saveRun(r){if(this.away)return this.away.saveRun(r);const i=this.runs.findIndex(x=>x.id===r.id);i<0?this.runs.push(r):this.runs[i]=r;if(this.db&&await this.write('runs/'+r.id,JSON.parse(JSON.stringify(r))))return;this.put('runs',()=>this.runs.slice(-150))},

  /* Everything you've made and driven, in one file. It's how saves get from Claude to the phone, from one phone to the next, and back. */
  // the same rig, whatever order its parts were written down in
  same(a,b){const f=o=>JSON.stringify(normalize(o),(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([p],[q])=>p<q?-1:1)):v);return f(a)===f(b)},
  mine(r){const b=STOCK.find(g=>g.id===r.id);return r.versions.filter(v=>!b?.versions.some(x=>x.v===v.v&&this.same(x.build,v.build)))},
  // the drawers that go in the file as they are: the campaign and the job you're on, its map sheets, the maps you've drawn in free roam, dents, and what's hitched to what
  MORE:/^(career|career-copy|job|hurt|tow|camps|trek|feats|maps|(sheet|map)-[\w-]+|worlds|(open|page\/-?\d+,-?\d+)\/.+)$/,
  backup(){const rigs=[],more={};for(const k of Open.keys())if(this.MORE.test(k.slice(5))){const v=this.local(k.slice(5));if(v)more[k.slice(5)]=v}const S=Career.saved();if(S&&Career.begun(S))more.career=S;else{delete more.career;delete more.job}
    for(const r of[...(this.away?.keep.rigs||this.rigs).values(),...this.shut.values()]){const vs=this.mine(r);if(vs.length||(r.real||0)!==(STOCK.find(g=>g.id===r.id)?.real||0))rigs.push({id:r.id,cur:r.cur,t:r.t||0,...(r.real!=null?{real:r.real}:{}),versions:vs.map(v=>({v:v.v,note:v.note||'',build:v.build,at:v.at||0}))})}return{kind:'pick-a-line saves',at:Date.now(),rigs,runs:this.drives,more}},
  // loading one only ever adds. A version that's here already is skipped, and one that clashes gets the next free number
  async restore(o){if(!o||!Array.isArray(o.rigs)&&!Array.isArray(o.runs))throw Error('That isn’t a Pick a line backup.');if(this.away)throw Error('Go back to the garage first, then load it.');const n={rigs:0,runs:0,maps:0},moved={},ok=s=>typeof s==='string'&&/^[\w-]{1,60}$/.test(s),drove=new Set(this.runs.map(r=>r.rig));
    for(const d of o.rigs||[]){if(!d||!ok(d.id))continue;const vs=(Array.isArray(d.versions)?d.versions:[]).filter(v=>v&&v.build&&typeof v.build==='object'&&Number.isFinite(+v.v)),stock=STOCK.find(g=>g.id===d.id);if(!vs.length){const r=stock&&structuredClone(this.got(d.id));if(r&&d.real!==undefined&&(r.real||0)!==(d.real||0)){r.real=d.real;await this.saveRig(r);n.rigs++}continue}
      const r=structuredClone(this.got(d.id)||{id:d.id,cur:0,versions:stock?stock.versions:[],stock:!!stock,n:stock?STOCK.indexOf(stock):100+(d.t||Date.now())/1e13}),was=!!this.got(d.id),to=moved[d.id]={};let add=0;
      for(const v of vs){const twin=r.versions.find(x=>this.same(x.build,v.build));if(twin){to[v.v]=twin.v;continue}const free=!r.versions.some(x=>x.v===+v.v),num=free?+v.v:Math.max(...r.versions.map(x=>x.v))+1;to[v.v]=num;r.versions.push({v:num,note:String(v.note||'').slice(0,80),build:v.build,at:+v.at||0});add++}
      if(!add&&was)continue;r.versions.sort((a,b)=>a.v-b.v);if(d.real!==undefined)r.real=to[d.real]??d.real;if(!was||(d.t||0)>=(r.t||0))r.cur=to[d.cur]??r.versions[r.versions.length-1].v;await this.saveRig(r);n.rigs++}
    const have=new Set(this.runs.map(r=>r.id)),fresh=(o.runs||[]).filter(r=>r&&ok(r.id)&&ok(r.rig)&&MAPS[r.map]&&Number.isFinite(r.at)&&!have.has(r.id)).map(r=>({...r,v:moved[r.rig]?.[r.v]??r.v,line:Array.isArray(r.line)?r.line.filter(Number.isFinite).slice(0,1600):[],spots:Array.isArray(r.spots)?r.spots:[],broke:Array.isArray(r.broke)?r.broke:[]}));
    if(this.db)for(const r of fresh)await this.saveRun(r);else if(fresh.length){this.runs=[...this.runs,...fresh].sort((a,b)=>a.at-b.at);this.put('runs',()=>this.runs.slice(-150))}n.runs=fresh.length;this.unpack(o.more,n,ok,drove);return n},
  // the rest of the file. Maps get added to the ones here, dents and trailers only go on a rig that hasn't been out on this device, and the campaign goes in if there isn't one here. If there is, it's handed back as n.other for you to decide
  unpack(m,n,ok,drove){if(!m||typeof m!=='object')return;Feats.add(m.feats);if(m.camps&&typeof Camp!=='undefined')Camp.merge(m.camps);if(m.trek&&!this.local('trek')&&Trek.fit(m.trek)){this.local('trek',m.trek);Trek.read_=false}const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),mine=this.local('maps')||[],room=Math.max(0,10-mine.length),add=(Array.isArray(m.maps)?m.maps:[]).filter(k=>ok(k)&&k.startsWith('map-')&&obj(m[k])&&!mine.includes(k)&&!this.local(k)).slice(-room||99);
    for(const k of add)if(this.put(k,()=>m[k]))n.maps++;else break;if(n.maps)this.put('maps',()=>[...add.slice(0,n.maps),...mine]);if(m.worlds&&typeof Folio!=='undefined')Folio.merge(m,n);
    for(const k of['hurt','tow'])if(obj(m[k])){const a=this.local(k)||{};let c=0;for(const id in m[k])if(ok(id)&&obj(m[k][id])&&!a[id]&&!drove.has(id)&&this.got(id)&&(k==='tow'||Array.isArray(m[k][id].d))){a[id]=m[k][id];c++}if(c)this.put(k,()=>a)}
    const S=Career.fit(m.career),had=Career.saved();if(!S||had&&Career.same(had,S))return;if(had&&Career.begun(had)){n.other={S,m,had};return}if(this.swap(S,m))n.camp=S},
  // that campaign instead of whatever's here, with its own sheets, dents, and the job it was in the middle of. If it won't fit, nothing's changed
  swap(S,m){if(!this.put('career',()=>S,'This device is out of room, so the campaign didn’t load.'))return false;Career.S=null;Career.stuck=false;if(m['career-copy']?.S?.v===1&&!this.local('career-copy'))this.put('career-copy',()=>m['career-copy']);const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),a=this.local('hurt')||{},ids=[...S.rigs.map(r=>r.id),...TRUCKS.map(t=>t.id)];Keep.clear();
    for(const k of Open.keys())if(k.startsWith('line-sheet-'))Keep.drop(k.slice(5));for(const k in m)if(/^sheet-\d+$/.test(k)&&obj(m[k]))this.put(k,()=>m[k]);if(obj(m.job)&&Keep.fits(m.job,S))this.put('job',()=>m.job);
    for(const id of ids)if(!this.rigs.has(id)){const h=obj(m.hurt)&&m.hurt[id];if(h&&Array.isArray(h.d))a[id]=h;else delete a[id]}this.put('hurt',()=>a);return true},
  list(){return[...this.rigs.values()].sort((a,b)=>a.n-b.n)},
  of(id,v){return this.runs.filter(r=>r.rig===id&&(v==null||r.v===v)).sort((a,b)=>b.at-a.at)}
};
