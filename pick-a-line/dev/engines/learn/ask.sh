#!/bin/sh
# run WORK/data.jsonl through the simulator, one process a core. It takes a while, and it can be stopped and started: anything already answered is skipped
W=${WORK:-/tmp/learn};D=${SAMPLER:-$W/sampler/sampler.dll};n=$(nproc)
node -e 'const fs=require("fs"),W=process.argv[1],got=new Set();for(const f of fs.readdirSync(W))if(/^ans/.test(f))for(const l of fs.readFileSync(W+"/"+f,"utf8").split("\n"))try{got.add(JSON.parse(l).i)}catch{}
const l=fs.readFileSync(W+"/data.jsonl","utf8").trim().split("\n").filter(l=>!got.has(JSON.parse(l).i));fs.writeFileSync(W+"/todo.jsonl",l.join("\n")+(l.length?"\n":""));console.log(got.size,"done,",l.length,"to go")' "$W"
k=0;while [ $k -lt $n ];do dotnet "$D" "$W/todo.jsonl" "$W/ans.$k" $k $n & k=$((k+1));done;wait
