/* Two devices talking straight to each other. The phone that's being the controls uses it now (phone.js, and ../steer/), and playing together can use it later: nothing in here knows what's being said.
   They find each other through a room on Supabase, named after a code one of them shows. All that goes through the room is three short notes about how to connect. After that they talk device to device, and both leave the room.
   On the same Wi-Fi nothing leaves the house, which is why it's quick. Two houses can usually reach each other too. Some networks won't allow it (cellular, a guest one that keeps devices apart, a VPN), and those need something in the middle to pass things along. That's RELAY, and it's empty until there is one. Without it, it says it can't connect.
     Link.host(code,{peer(p){...},state(s){...}})   waits in the room and answers anybody who knocks
     Link.join(code,{...})                           knocks until somebody answers. Both hand back {stop()}
   A peer: say(o) always gets there and in order. fast(o) is for things that are old news in a twentieth of a second: a lost one stays lost, and a late one gets thrown out.
   p.on.say, p.on.fast and p.on.gone are yours to fill in. p.lag() is the trip there and back, in milliseconds: the usual one and a bad one.
   Whatever comes out of here was sent by somebody who had the code. That doesn't make it safe: check it before using it, and never put it on a page as HTML. */
"use strict";
const Link={
  VER:1,
  // both of these are meant to be public, the same as in account.js
  ROOM:'wss://wpmszxagutnebunhlfte.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_to44_FFiKUN59F_DyKlIDg_Ad2z3UCQ',
  // only asked what this device looks like from outside. Two devices on one Wi-Fi hardly ever need it
  ICE:[{urls:'stun:stun.cloudflare.com:3478'}],
  // the address of tools/relay.ts once that's running somewhere. It hands out passes that are good for a few hours, and only to somebody with an account. One end having one is enough
  RELAY:'',pass:null,
  async more(){if(!this.RELAY||!this.pass)return null;if(this.had&&Date.now()-this.had.at<36e5)return this.had.l;const stop=new AbortController(),t=setTimeout(()=>stop.abort(),3000);try{const r=await fetch(this.RELAY,{method:'POST',signal:stop.signal,credentials:'omit',headers:{Authorization:'Bearer '+await this.pass()}}),l=r.ok&&(await r.json()).iceServers;if(!Array.isArray(l))return null;this.had={at:Date.now(),l};return l}catch{return null}finally{clearTimeout(t)}},
  // eight of these, and none that look like each other. Six hundred billion codes, and a room's only there while somebody's waiting in it
  ABC:'23456789ABCDEFGHJKMNPQRSTVWXYZ',
  code(n=8){const o=[];while(o.length<n)for(const b of crypto.getRandomValues(new Uint8Array(16)))if(b<240&&o.length<n)o.push(this.ABC[b%30]);return o.join('')},
  // however somebody typed it
  clean(s){return String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/[O0]/g,'Q').replace(/[IL1]/g,'J').replace(/U/g,'V').slice(0,8)},
  good(s){return s.length===8&&[...s].every(c=>this.ABC.includes(c))},

  /* ---------- the room ---------- */
  room(code,hear,state){let w=null,beat=0,again=0,over=false,tries=0,ref=1;const topic='realtime:line-'+code,send=(event,payload,t=topic)=>{if(w?.readyState===1)w.send(JSON.stringify({topic:t,event,payload,ref:String(ref++),join_ref:'1'}))};
    const open=()=>{if(over)return;let s;const lost=()=>{if(w!==s||over)return;w=null;clearInterval(beat);state('offline');clearTimeout(again);again=setTimeout(open,Math.min(8000,700*2**tries++))};
      try{s=w=new WebSocket(this.ROOM)}catch{w=s=null;lost();return}
      s.onopen=()=>{send('phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[],private:false}});beat=setInterval(()=>send('heartbeat',{},'phoenix'),25e3)};
      s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.topic!==topic)return;if(m.event==='phx_reply'&&m.ref==='1'||m.event==='phx_reply'&&!s.in){if(m.payload?.status==='ok'){s.in=true;tries=0;state('room')}else s.close()}else if(m.event==='phx_error'||m.event==='phx_close')s.close();else if(m.event==='broadcast'&&m.payload?.event==='note'&&m.payload.payload&&typeof m.payload.payload==='object')hear(m.payload.payload)};
      s.onclose=s.onerror=lost};
    open();return{note:o=>send('broadcast',{type:'broadcast',event:'note',payload:o}),stop(){over=true;clearInterval(beat);clearTimeout(again);const s=w;w=null;try{s?.close()}catch{}}}},

  /* ---------- one of the people you're talking to ---------- */
  peer(id,up){const pc=new RTCPeerConnection({iceServers:this.ICE}),p={id,pc,on:{},open:false,trips:[],at:performance.now()};let A=null,B=null,n=0,last=0,tick=0,over=false;
    const end=(tell=true)=>{if(over)return;over=true;const was=p.open;p.open=false;clearInterval(tick);clearTimeout(slow);if(was&&tell)p.on.gone?.();try{pc.close()}catch{}},slow=setTimeout(()=>{if(!p.open)end()},15e3);
    const put=(c,o)=>{if(c?.readyState!=='open')return false;try{c.send(JSON.stringify(o));return true}catch{return false}};
    p.say=o=>put(A,{o});p.fast=o=>B&&B.bufferedAmount<2000?put(B,{n:++n,o}):false;
    p.end=()=>{put(A,{bye:1});/* time for that to get out the door */const was=p.open;p.open=false;clearInterval(tick);setTimeout(()=>{p.open=false;end(false)},was?120:0)};p.dead=()=>over;
    p.lag=()=>{const l=[...p.trips].sort((a,b)=>a-b);return l.length?{mid:l[l.length>>1],bad:l[Math.floor(l.length*.95)]}:null};
    const live=()=>{if(p.open||over||A?.readyState!=='open'||B?.readyState!=='open')return;p.open=true;p.at=performance.now();clearTimeout(slow);
      // twice a second: are you there, and how long did that take. Three seconds of nothing and they aren't
      tick=setInterval(()=>{if(performance.now()-p.at>3000){end();return}put(B,{p:performance.now()})},500);put(B,{p:performance.now()});up(p)};
    const hear=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(!m||typeof m!=='object'||over)return;p.at=performance.now();
      if(typeof m.p==='number')put(B,{q:m.p});else if(typeof m.q==='number'){const t=p.at-m.q;if(t>=0&&t<9000){p.trips.push(t);if(p.trips.length>40)p.trips.shift()}}
      else if(m.bye)end();else if(!p.open)return;else if(m.n){if(m.n>last&&m.o&&typeof m.o==='object'){last=m.n;p.on.fast?.(m.o)}}else if(m.o&&typeof m.o==='object')p.on.say?.(m.o)};
    // the same two on both ends, agreed on ahead of time, so neither has to wait for the other to make them
    A=pc.createDataChannel('say',{negotiated:true,id:0});B=pc.createDataChannel('fast',{negotiated:true,id:1,ordered:false,maxRetransmits:0});for(const c of[A,B]){c.onopen=live;c.onmessage=hear;c.onclose=()=>end()}
    pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')end()};
    // one note with everything in it, instead of a dozen as they turn up. A second's plenty on a home network
    const all=()=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,1000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
    p.make=async sdp=>{const l=await Link.more();if(l)pc.setConfiguration({iceServers:l});if(sdp)await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await(sdp?pc.createAnswer():pc.createOffer()));await all();return pc.localDescription.sdp};
    p.take=sdp=>pc.setRemoteDescription({type:'answer',sdp});return p},

  /* ---------- waiting, and knocking ---------- */
  host(code,{peer,state=()=>{}}){const on=new Map();let over=false;const room=this.room(code,async m=>{const id=m.from;if(over||m.to!=='host'||typeof id!=='string'||id.length>40)return;let q=on.get(id);
      if(m.t==='knock'){if(m.v!==this.VER){room.note({to:id,t:'ver',v:this.VER});return}if(q&&!q.dead()){if(q.sdp)room.note({to:id,t:'offer',sdp:q.sdp});return}
        for(const[k,v]of on)if(v.dead())on.delete(k);if(on.size>5)return;q=this.peer(id,p=>{on.delete(id);peer(p)});on.set(id,q);state('knock');try{q.sdp=await q.make();if(!over&&!q.dead())room.note({to:id,t:'offer',sdp:q.sdp})}catch{q.end();on.delete(id)}}
      else if(m.t==='answer'&&q&&!q.took&&typeof m.sdp==='string'){q.took=true;q.take(m.sdp).catch(()=>{q.end();on.delete(id)})}},state);
    return{stop(){over=true;room.stop();for(const q of on.values())q.end();on.clear()}}},
  join(code,{peer,state=()=>{}}){const me=this.code(12);let q=null,over=false,knocks=0,fails=0,t=0;const stop=()=>{over=true;clearInterval(t);room.stop();if(q&&!q.open)q.end()};
    const knock=()=>{if(over)return;if(q&&q.dead()){q=null;if(++fails>1)state('blocked')}if(!q){room.note({to:'host',from:me,t:'knock',v:this.VER});if(++knocks===6)state('nobody')}};
    const room=this.room(code,async m=>{if(over||m.to!==me)return;if(m.t==='ver'){state(m.v>this.VER?'old':'behind');return}
      if(m.t!=='offer'||typeof m.sdp!=='string'||q)return;state('found');const p=q=this.peer('host',p=>{stop();peer(p)});try{const sdp=await p.make(m.sdp);if(!over)room.note({to:'host',from:me,t:'answer',sdp})}catch{p.end();q=null}},s=>{state(s);if(s==='room'){knocks=0;knock()}});
    t=setInterval(knock,1300);return{stop}}
};
