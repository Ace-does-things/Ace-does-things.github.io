// node dev/clash.mjs   every script shares one set of names. This says if two of them want the same one, or if one of them uses a name nobody has. That second kind only breaks when somebody gets there
import fs from 'fs';import {createRequire} from 'module';
const at=f=>new URL('../'+f,import.meta.url),L=[...fs.readFileSync(at('page.html'),'utf8').matchAll(/<script src="([\w.\/-]+\.js)">/g)].map(m=>m[1]).filter(f=>!f.startsWith('lib/')),src=L.map(f=>fs.readFileSync(at(f),'utf8'));
try{new Function(src.map(s=>s.replace(/^"use strict";/m,'')).join('\n'));console.log(L.length,'scripts, no clashes')}catch(e){console.log('CLASH',e.message);process.exit(1)}
/* names nobody has. Reads every script the way a browser would, keeps track of what's been named where, and lists whatever's left over */
let parse;try{({parse}=createRequire('/opt/npm-tools/')('acorn'))}catch{console.log('no parser on this machine, so nobody looked for names that are missing');process.exit()}
// what a browser comes with, that the game uses. Add to it when it's true
const HAS=new Set(`T globalThis window document navigator location history screen localStorage sessionStorage indexedDB console performance fetch caches crypto setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback queueMicrotask structuredClone matchMedia getComputedStyle addEventListener removeEventListener dispatchEvent innerWidth innerHeight devicePixelRatio visualViewport alert confirm prompt open close scrollTo
  Object Array Map Set WeakMap WeakSet WeakRef FinalizationRegistry Promise Symbol Proxy Reflect Math JSON Date RegExp Error TypeError RangeError String Number Boolean BigInt Function Infinity NaN undefined isNaN isFinite parseInt parseFloat encodeURIComponent decodeURIComponent encodeURI escape unescape eval Intl Atomics SharedArrayBuffer ArrayBuffer DataView Float32Array Float64Array Int8Array Int16Array Int32Array Uint8Array Uint8ClampedArray Uint16Array Uint32Array
  Node Element HTMLElement HTMLCanvasElement HTMLInputElement SVGElement Event CustomEvent KeyboardEvent PointerEvent MouseEvent TouchEvent MessageChannel MessageEvent Worker Blob File FileReader FormData URL URLSearchParams Response Request Headers AbortController AbortSignal TextEncoder TextDecoder CompressionStream DecompressionStream Image ImageData ImageBitmap OffscreenCanvas Path2D createImageBitmap DOMParser XMLSerializer DOMException DOMRect DOMMatrix MutationObserver ResizeObserver IntersectionObserver PerformanceObserver CSS FontFace Audio AudioContext webkitAudioContext OfflineAudioContext AudioWorkletNode AudioBuffer MediaMetadata MediaRecorder WebGL2RenderingContext btoa atob isSecureContext name top self parent frames origin Storage DOMPoint webkitOfflineAudioContext
  module Headtrack FaceLandmarker`.split(/\s+/)); // module is only there in node, and it's asked for politely. track.js puts Headtrack on the window when somebody wants it
const names=(p,out)=>{if(!p)return out;if(p.type==='Identifier')out.push(p.name);else if(p.type==='ObjectPattern')for(const q of p.properties)names(q.type==='RestElement'?q.argument:q.value,out);else if(p.type==='ArrayPattern')for(const q of p.elements)names(q,out);else if(p.type==='AssignmentPattern')names(p.left,out);else if(p.type==='RestElement')names(p.argument,out);return out},
  fn=n=>/^(Function|Arrow)/.test(n.type),kids=n=>{const l=[];for(const k in n){if(k==='type'||k==='start'||k==='end'||k==='loc')continue;const v=n[k];if(Array.isArray(v))for(const q of v){if(q&&q.type)l.push(q)}else if(v&&v.type)l.push(v)}return l};
// everything declared in a scope: block is only that block, whole goes down through the blocks for var
const block=(list,S)=>{for(const n of list){if(n.type==='VariableDeclaration'&&n.kind!=='var')for(const d of n.declarations)for(const k of names(d.id,[]))S.add(k);else if((n.type==='FunctionDeclaration'||n.type==='ClassDeclaration')&&n.id)S.add(n.id.name)}},
  whole=(n,S)=>{if(!n)return;if(n.type==='VariableDeclaration'&&n.kind==='var')for(const d of n.declarations)for(const k of names(d.id,[]))S.add(k);for(const q of kids(n))if(!fn(q))whole(q,S)};
const TOP=new Set(),trees=src.map((s,i)=>{const t=parse(s,{ecmaVersion:'latest',locations:true});block(t.body,TOP);for(const n of t.body)whole(n,TOP);return t}),miss=new Map();
const look=(n,up,f)=>{if(!n)return;const has=k=>{for(let s=up;s;s=s.up)if(s.set.has(k))return true;return TOP.has(k)||HAS.has(k)},go=(q,s=up)=>look(q,s,f),pat=(p,s)=>{/* the names in a pattern are being made, not used. What they fall back on is used */if(!p)return;if(p.type==='ObjectPattern')for(const q of p.properties){if(q.type==='RestElement')pat(q.argument,s);else{if(q.computed)go(q.key,s);pat(q.value,s)}}else if(p.type==='ArrayPattern')p.elements.forEach(q=>pat(q,s));else if(p.type==='AssignmentPattern'){pat(p.left,s);go(p.right,s)}else if(p.type==='RestElement')pat(p.argument,s);else if(p.type!=='Identifier')go(p,s)};
  if(fn(n)){const S={set:new Set(['arguments']),up};if(n.id)S.set.add(n.id.name);for(const p of n.params)for(const k of names(p,[]))S.set.add(k);whole(n.body,S.set);for(const p of n.params)pat(p,S);if(n.body.type==='BlockStatement'){block(n.body.body,S.set);for(const q of n.body.body)go(q,S)}else go(n.body,S);return}
  switch(n.type){
    case'Identifier':if(!has(n.name)){const k=miss.get(n.name)||[];k.push(f+':'+n.loc.start.line);miss.set(n.name,k)}return;
    case'BlockStatement':case'StaticBlock':{const S={set:new Set(),up};block(n.body,S.set);for(const q of n.body)go(q,S);return}
    case'SwitchStatement':{go(n.discriminant);const S={set:new Set(),up};for(const c of n.cases)block(c.consequent,S.set);for(const c of n.cases){go(c.test,S);for(const q of c.consequent)go(q,S)}return}
    case'ForStatement':case'ForInStatement':case'ForOfStatement':{const S={set:new Set(),up},h=n.init||n.left;if(h&&h.type==='VariableDeclaration')block([h],S.set);for(const q of kids(n))go(q,S);return}
    case'CatchClause':{const S={set:new Set(names(n.param,[])),up};go(n.body,S);return}
    case'ClassDeclaration':case'ClassExpression':{const S={set:new Set(n.id?[n.id.name]:[]),up};go(n.superClass,S);go(n.body,S);return}
    case'VariableDeclarator':pat(n.id,up);go(n.init);return;
    case'AssignmentExpression':/Pattern$/.test(n.left.type)?(pat(n.left,up),names(n.left,[]).forEach(k=>go({type:'Identifier',name:k,loc:n.loc}))):go(n.left);go(n.right);return;
    case'MemberExpression':go(n.object);if(n.computed)go(n.property);return;
    case'Property':case'MethodDefinition':case'PropertyDefinition':if(n.computed)go(n.key);go(n.value);return;
    case'UnaryExpression':/* typeof is how you ask if something's there */if(n.operator==='typeof'&&n.argument.type==='Identifier')return;go(n.argument);return;
    case'LabeledStatement':go(n.body);return;case'BreakStatement':case'ContinueStatement':case'MetaProperty':return}
  for(const q of kids(n))go(q)};
trees.forEach((t,i)=>{for(const n of t.body)look(n,null,L[i])});
if(miss.size){for(const[k,l]of miss)console.log('NOBODY HAS',k,'and it’s used in',[...new Set(l)].slice(0,5).join(', '));process.exit(1)}
console.log('and nobody uses a name that isn’t there');
