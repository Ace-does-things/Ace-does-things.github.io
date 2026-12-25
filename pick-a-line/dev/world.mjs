// fingerprints the land the physics feels, so a visual change can prove it moved nothing
import vm from 'vm';import fs from 'fs';import crypto from 'crypto';
const dir=process.argv[2]||new URL('..',import.meta.url).pathname,c={console,performance,module:undefined};vm.createContext(c);
vm.runInContext(['physics.js','rigs.js','suspend.js','garage.js','terrain.js'].map(f=>fs.readFileSync(dir+'/'+f,'utf8')).join('\n')+'\nthis.World=World;this.toPhysics=toPhysics;this.normalize=normalize;this.GARAGE=GARAGE;this.Sim=Sim;',c);
const H=a=>crypto.createHash('sha1').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex').slice(0,12);
for(const [m,s] of [['idaho','cedar'],['red','cedar'],['snow','granite'],['red','Falcon'],['yard','x']]){const w=new c.World(m,s);for(const _ of w.make());console.log(m,s,w.name,H(w.f),H(w.surf),w.trees.length,crypto.createHash('sha1').update(JSON.stringify([w.trees.map(t=>[t.x,t.z,t.r]),w.route,w.spots])).digest('hex').slice(0,12))}
