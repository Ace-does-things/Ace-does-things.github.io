// node dev/clash.mjs   every script shares one set of names. This says if two of them want the same one
import fs from 'fs';const at=f=>new URL('../'+f,import.meta.url),L=[...fs.readFileSync(at('page.html'),'utf8').matchAll(/<script src="([\w.\/-]+\.js)">/g)].map(m=>m[1]).filter(f=>!f.startsWith('lib/'));
try{new Function(L.map(f=>fs.readFileSync(at(f),'utf8').replace(/^"use strict";/m,'')).join('\n'));console.log(L.length,'scripts, no clashes')}catch(e){console.log('CLASH',e.message);process.exit(1)}
