/* What the garage remembers. Rigs and drives are saved with the page, so they're there on any device and Claude can add a rig from a chat.
   rigs/<id> = {id, cur, versions:[{v, note, build, at}]}    runs/<id> = one drive
   If saved data can't be reached, everything falls back to this browser. The website and the home screen app always work that way.
   Corin's own rigs stay in shut unless the dev password's gone in. Nothing in there is ever thrown away. */
"use strict";
// true in the copy that lives on the website, false inside Claude. tools/ship.py turns it on
const SITE=!!window.LINE_APP;
const Store={db:null,rigs:new Map(),shut:new Map(),docs:null,runs:[],changed:()=>{},q:new Map(),
  // somebody who's put the dev password in, and isn't looking at it the way a player would
  dev(){return Lab.on&&!this.local('lab-plain')},hid(id){return GARAGE.some(g=>g.id===id)&&!this.dev()},lay(r){(this.hid(r.id)?this.shut:this.rigs).set(r.id,r)},got(id){return this.rigs.get(id)||this.shut.get(id)},
  // the one to open with when nothing else is picked
  first(){return this.rigs.has('monster')?'monster':this.rigs.has('cherokee')?'cherokee':this.list()[0]?.id},
  local(k,v){if(v!==undefined&&Open.busy)return true;try{if(v===undefined)return JSON.parse(localStorage.getItem('line-'+k));localStorage.setItem('line-'+k,JSON.stringify(v));return true}catch{return null}},
  // no room left: let go of the drawn lines of the oldest drives, a dozen at a time. Rigs are never touched
  room(){const o=this.runs.filter(x=>x.line?.length).sort((a,b)=>a.at-b.at).slice(0,12);for(const x of o)x.line=[];return o.length>0},
  put(k,v){while(!this.local(k,v())){if(!this.room()){App.warn?.('This device is out of room, so that didn’t save. Copy the build file to keep it.');return false}if(k!=='runs')this.local('runs',this.runs.slice(-150))}return true},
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
  backup(){const rigs=[];for(const r of[...this.rigs.values(),...this.shut.values()]){const vs=this.mine(r);if(vs.length||(r.real||0)!==(STOCK.find(g=>g.id===r.id)?.real||0))rigs.push({id:r.id,cur:r.cur,t:r.t||0,...(r.real!=null?{real:r.real}:{}),versions:vs.map(v=>({v:v.v,note:v.note||'',build:v.build,at:v.at||0}))})}return{kind:'pick-a-line saves',at:Date.now(),rigs,runs:this.runs}},
  // loading one only ever adds. A version that's here already is skipped, and one that clashes gets the next free number
  async restore(o){if(!o||!Array.isArray(o.rigs)&&!Array.isArray(o.runs))throw Error('That isn’t a Pick a line backup.');const n={rigs:0,runs:0},moved={},ok=s=>typeof s==='string'&&/^[\w-]{1,60}$/.test(s);
    for(const d of o.rigs||[]){if(!d||!ok(d.id))continue;const vs=(Array.isArray(d.versions)?d.versions:[]).filter(v=>v&&v.build&&typeof v.build==='object'&&Number.isFinite(+v.v)),stock=STOCK.find(g=>g.id===d.id);if(!vs.length){const r=stock&&structuredClone(this.got(d.id));if(r&&d.real!==undefined&&(r.real||0)!==(d.real||0)){r.real=d.real;await this.saveRig(r);n.rigs++}continue}
      const r=structuredClone(this.got(d.id)||{id:d.id,cur:0,versions:stock?stock.versions:[],stock:!!stock,n:stock?STOCK.indexOf(stock):100+(d.t||Date.now())/1e13}),was=!!this.got(d.id),to=moved[d.id]={};let add=0;
      for(const v of vs){const twin=r.versions.find(x=>this.same(x.build,v.build));if(twin){to[v.v]=twin.v;continue}const free=!r.versions.some(x=>x.v===+v.v),num=free?+v.v:Math.max(...r.versions.map(x=>x.v))+1;to[v.v]=num;r.versions.push({v:num,note:String(v.note||'').slice(0,80),build:v.build,at:+v.at||0});add++}
      if(!add&&was)continue;r.versions.sort((a,b)=>a.v-b.v);if(d.real!==undefined)r.real=to[d.real]??d.real;if(!was||(d.t||0)>=(r.t||0))r.cur=to[d.cur]??r.versions[r.versions.length-1].v;await this.saveRig(r);n.rigs++}
    const have=new Set(this.runs.map(r=>r.id)),fresh=(o.runs||[]).filter(r=>r&&ok(r.id)&&ok(r.rig)&&MAPS[r.map]&&Number.isFinite(r.at)&&!have.has(r.id)).map(r=>({...r,v:moved[r.rig]?.[r.v]??r.v,line:Array.isArray(r.line)?r.line.filter(Number.isFinite).slice(0,1600):[],spots:Array.isArray(r.spots)?r.spots:[],broke:Array.isArray(r.broke)?r.broke:[]}));
    if(this.db)for(const r of fresh)await this.saveRun(r);else if(fresh.length){this.runs=[...this.runs,...fresh].sort((a,b)=>a.at-b.at);this.put('runs',()=>this.runs.slice(-150))}n.runs=fresh.length;return n},
  list(){return[...this.rigs.values()].sort((a,b)=>a.n-b.n)},
  of(id,v){return this.runs.filter(r=>r.rig===id&&(v==null||r.v===v)).sort((a,b)=>b.at-a.at)}
};
