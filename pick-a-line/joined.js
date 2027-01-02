/* One truck, one draw.
   A rig is thirty-some separate pieces: the body, what's in the cab, each axle, each rim, every link and shock. Handing them to the graphics chip one at a time is most of what
   the phone's processor does in a frame, and with shadows on it all happens twice. So here they get poured into one shape. Every corner remembers which piece it came off (at),
   and a small picture holds where each piece is right now (12 numbers apiece). The chip puts each corner where its piece is, and the whole truck goes over in one go. The tires are one more.
   The pieces themselves are still there, still moved by RigView.update, and still what a dent or a broken lamp changes. They only stop being drawn: layers.mask is 0 while a piece is in here.
   Nothing has to tell this about a change. It looks the truck over every frame, and if a piece came, went, or was cut differently, it's poured again.
   The one thing that does say so is a hit (dent and smash in towview.js). It leaves a list of the corners it moved in worn, and then only those and the new ones go in, instead of the whole truck in the middle of a crash.
   Whoever's driving goes in too (driver.js). They bend, so they're one piece with a lot of joints: a line in the picture for each, and every corner of them says which joint it goes with.
   Tried and dropped: leaving out triangles nobody can see from outside, or ones on pieces too small to see. Each came to about a tenth of a truck, and cost more to work out than it saved. */
"use strict";
{
const SPOT=`uniform highp sampler2D spots;attribute float at;
mat4 spot(){int i=int(at+.5);if(i>=512)i-=512;vec4 a=texelFetch(spots,ivec2(0,i),0),b=texelFetch(spots,ivec2(1,i),0),c=texelFetch(spots,ivec2(2,i),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
`,MOST=512,M1=new T.Matrix4(),M2=new T.Matrix4();
// the same paint a piece has, reading its place out of the picture. 512 and up: it's part of the body, and twists along with the frame
const jointMat=(U,spots)=>{const m=fusedMat(U),own=m.onBeforeCompile;m.customProgramCacheKey=()=>'joined';m.onBeforeCompile=s=>{own(s);s.uniforms.spots=spots;s.vertexShader=SPOT+s.vertexShader.replace('if(give.x!=0.){','if(at>=511.5&&give.x!=0.){').replace('#include <project_vertex>','transformed=(spot()*vec4(transformed,1.)).xyz;\n#include <project_vertex>')};return m};
const jointShade=spots=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.customProgramCacheKey=()=>'joinedshade';m.onBeforeCompile=s=>{s.uniforms.spots=spots;s.vertexShader=SPOT+s.vertexShader.replace('#include <project_vertex>','transformed=(spot()*vec4(transformed,1.)).xyz;\n#include <project_vertex>')};return m};
// four tires, one shape. How each one's squashed rides along with it instead of being told to the chip four times
const tiresMat=(V,k)=>{const m=V.rubber(true),own=m.onBeforeCompile;m.customProgramCacheKey=()=>'tires';m.onBeforeCompile=s=>{own(s);s.vertexShader='attribute vec4 iH;attribute vec3 iN,iA;\n'+s.vertexShader.replace('uniform vec3 sqH,sqN,sqA;uniform float sqD;','').replace('vec4 wp0=modelMatrix*vec4(transformed,1.);','vec3 sqH=iH.xyz,sqN=iN,sqA=iA;float sqD=iH.w;vec4 wp0=instanceMatrix*vec4(transformed,1.);')};return m};

// what a corner is made of. i: which one on the piece, j: which one in here
const corner=(c,cs,mt,mx,gw,i,at,wide,kind,j)=>{const w=j*4,k=j*12;i*=4;for(let e=0;e<3;e++)wide[w+e]=Math.min(65535,Math.max(0,c[i/4*cs+e]*65535+.5));wide[w+3]=at;for(let e=0;e<4;e++){kind[k+e]=mt[i+e];kind[k+4+e]=mx[i+e];kind[k+8+e]=gw[i+e]}};
const shape=(pos,wide,kind,ix)=>{const g=new T.BufferGeometry(),B=new T.InterleavedBuffer(wide,4),K=new T.InterleavedBuffer(kind,12);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.InterleavedBufferAttribute(B,3,0,true));g.setAttribute('at',new T.InterleavedBufferAttribute(B,1,3,false));for(const[k,o]of[['mt',0],['mx',4],['gw',8]])g.setAttribute(k,new T.InterleavedBufferAttribute(K,4,o,true));g.setIndex(new T.BufferAttribute(ix,1));g.boundingSphere=new T.Sphere(V3(),9);return g};
// a piece's triangles, going by where its corners ended up in here: v0 on for the first nv, and out on the end for the rest (more)
const remap=(ix,i0,x,v0,nv,more)=>{const n=x.length;for(let i=0;i<n;i++){const v=x[i];if(v<nv){ix[i0+i]=v0+v;continue}let k=more.length-1;while(v<more[k][0])k--;ix[i0+i]=more[k][1]+v-more[k][0]}};

class Joined{
  constructor(V){this.V=V;this.src=[];this.tag=[];this.turned=0;this.spots={value:null}}
  // every piece that's painted with the truck's own paint and showing. Needles and levers in the cab change shape by themselves, so they stay out
  find(){const V=this.V,l=this.now??=[];l.length=0;const go=o=>{if(!o.visible||o===this.mesh||o===this.tires)return;const m=o.material;if(o.isMesh&&(m===V.fused||m===V.skin)&&(o.userData.joints||o.geometry.attributes.position.usage!==T.DynamicDrawUsage))l.push(o);for(const c of o.children)go(c)};go(V.root);return l}
  // the same pieces, cut the same way, as last time?
  same(l){const s=this.tag;if(l.length!==this.src.length)return false;for(let i=0;i<l.length;i++){const o=l[i],p=o.geometry.attributes.position,k=i*4;if(o!==this.src[i]||p!==s[k]||p.version!==s[k+1]||o.geometry.index!==s[k+2]||o.material!==s[k+3])return false}return true}
  tick(on){const V=this.V;if(!on){if(this.mesh)this.part();return}const l=this.find();if(!this.mesh||!this.same(l)&&!this.mend(l))this.pour(l)}
  // back to separate pieces
  part(){for(const o of this.src)o.layers.mask=1;for(const w of this.rolls||[])w.tire.layers.mask=1;this.src=[];this.tag=[];for(const k of['mesh','tires']){const o=this[k];if(!o)continue;SHADE.whole.delete(o);this.V.root.remove(o);o.geometry.dispose();o.userData.cast?.dispose();if(o.isInstancedMesh)o.dispose();this[k]=null}this.rolls=null}
  pour(l){this.part();if(!l.length)return;const V=this.V;this.src=l.slice();for(const o of l)this.tag.push(o.geometry.attributes.position,o.geometry.attributes.position.version,o.geometry.index,o.material);
    // one row of the picture for each piece, one for each of the pieces there are many of, and one for each joint of somebody who bends. n: how many copies, c: how many rows
    // whatever throws a shadow goes in first, so the shadow only has to draw that far
    const rows=[],rest=l.filter(o=>!o.castShadow);let nv=0,ni=0;for(const o of[...l.filter(o=>o.castShadow),...rest]){const J=o.userData.joints,g=o.geometry,c=o.isInstancedMesh?o.count:1,v=g.attributes.position.count,i=g.index?g.index.count:v;rows.push({o,J,n:c,c:J?J.at.length/12:c,at:0});nv+=v*c;ni+=i*c}let n=0;for(const r of rows){r.at=n;n+=r.c}if(n>MOST){this.src=[];this.tag=[];return}
    const pos=new Float32Array(nv*3),wide=new Uint16Array(nv*4),kind=new Uint8Array(nv*12),ix=new(nv>65535?Uint32Array:Uint16Array)(ni),cast=[];let v0=0,i0=0,throws=0;
    for(const r of rows){const g=r.o.geometry,A=g.attributes,p=A.position.array,c=A.color.array,nq=A.position.count,x=g.index?.array,mt=A.mt.array,mx=A.mx.array,gw=A.gw.array;r.v0=v0;r.i0=i0;r.nv=nq;r.ni=x?x.length:nq;r.more=[];if(!r.J&&r.n===1&&!r.o.isInstancedMesh)worn.set(g,[]);const twist=!r.J&&r.o.material===V.skin?512:0,cs=A.color.itemSize;
      for(let q=0;q<r.n;q++){pos.set(p,v0*3);for(let i=0;i<nq;i++)corner(c,cs,mt,mx,gw,i,r.at+q+twist,wide,kind,v0+i);r.J?.pour(pos,wide,v0,r.at);
        const m=x?x.length:nq;for(let i=0;i<m;i++)ix[i0+i]=v0+(x?x[i]:i);if(r.o.castShadow)cast.push([r.at+q+twist,r.dark=thin(g),r]);v0+=nq;i0+=m;if(r.o.castShadow)throws=i0}}
    const g=shape(pos,wide,kind,ix);this.nv=nv;this.ni=ni;
    // what throws the shadow: the plain cut of whatever threw one before
    let q=null;if(cast.length){let a=0,b=0;for(const[,h]of cast){a+=h.attributes.position.count;b+=h.index.count}const P=new Float32Array(a*4),J=new(a>65535?Uint32Array:Uint16Array)(b);a=b=0;for(const[at,h,r]of cast){r.d0=a;const p=h.attributes.position.array,x=h.index.array,m=p.length/3;for(let i=0;i<m;i++){P[(a+i)*4]=p[i*3];P[(a+i)*4+1]=p[i*3+1];P[(a+i)*4+2]=p[i*3+2];P[(a+i)*4+3]=at}for(let i=0;i<x.length;i++)J[b+i]=a+x[i];a+=m;b+=x.length}const S=new T.InterleavedBuffer(P,4);q=new T.BufferGeometry();q.setAttribute('position',new T.InterleavedBufferAttribute(S,3,0));q.setAttribute('at',new T.InterleavedBufferAttribute(S,1,3));q.setIndex(new T.BufferAttribute(J,1));q.boundingSphere=g.boundingSphere}
    if(!this.spots.value||this.spots.value.image.height<n){this.spots.value?.dispose();const h=Math.ceil(n/16)*16,t=this.spots.value=new T.DataTexture(new Float32Array(h*12),3,h,T.RGBAFormat,T.FloatType);t.name='spots'}
    const o=this.mesh=new T.Mesh(g,this.mat??=jointMat({...V.U,give:V.give},this.spots));o.name='rig';o.castShadow=!!q;o.receiveShadow=true;o.frustumCulled=false;o.customDepthMaterial=this.dark??=jointShade(this.spots);o.userData.cast=q;o.userData.from=l.filter(s=>s.castShadow);o.userData.rest=rest;o.userData.throws=throws;SHADE.whole.add(o);o.matrixAutoUpdate=false;this.rows=rows;/* start over from nothing, in both places, or a zero looks like it's already there and what's left from the last time stays */this.last=new Float64Array(n*12);this.spots.value.image.data.fill(0);
    // it's the last thing in the truck, so by the time the scene gets to it every piece has been put where it goes
    o.updateMatrixWorld=()=>this.place();V.root.add(o);for(const s of l)s.layers.mask=0;
    // tires that are all the one shape
    const W=V.wheels.filter(w=>!w.belt&&w.tire?.geometry===V.wheels[0].tire.geometry&&w.mat?.userData.u);if(W.length>1){this.rolls=W;const own=W[0].tire.geometry,h=twin(own),k=W.length,add=(name,s)=>{const a=new T.InstancedBufferAttribute(new Float32Array(k*s),s);a.setUsage(T.DynamicDrawUsage);h.setAttribute(name,a);return a};this.iH=add('iH',4);this.iN=add('iN',3);this.iA=add('iA',3);const t=this.tires=new T.InstancedMesh(h,this.tmat??=tiresMat(V),k);t.name='tires';t.castShadow=t.receiveShadow=true;t.frustumCulled=false;t.instanceMatrix.setUsage(T.DynamicDrawUsage);t.userData.cast=twin(thin(own));t.userData.from=W.map(w=>w.tire);t.updateMatrixWorld=()=>{};t.matrixAutoUpdate=false;V.root.add(t);for(const w of W)w.tire.layers.mask=0}}
  // a hit moved some corners and cut some triangles smaller, and nothing else is different. false: something is, so it has to be poured
  mend(l){const s=this.tag,hit=[];if(l.length!==this.src.length)return false;
    for(let i=0;i<l.length;i++){const o=l[i],k=i*4;if(o!==this.src[i]||o.material!==s[k+3])return false;const g=o.geometry,p=g.attributes.position;if(p===s[k]&&p.version===s[k+1]&&g.index===s[k+2])continue;const r=this.rows.find(r=>r.o===o);if(!worn.get(g)?.length||r.dark&&thin(g)!==r.dark)return false;hit.push([r,k])}
    for(const[r,k]of hit)this.patch(r,k);return true}
  patch(r,k){const f=r.o,g=f.geometry,w=worn.get(g),s=this.tag,A=g.attributes,p=A.position.array,x=g.index?.array,n=A.position.count,add=n-r.nv,grew=x?x.length-r.ni:0,o=this.mesh,row=r.at+(f.material===this.V.skin?512:0);let G=o.geometry;
    // out of room: a bigger one, with enough left over for a few more hits like it
    if(this.nv+add>G.attributes.position.count||this.ni+grew>G.index.count){/* never smaller than it is: only one of the two has to be full for this to run, and the other can be nowhere near */const c=Math.max(G.attributes.position.count,this.nv+add*4+512),m=Math.max(G.index.count,this.ni+grew*4+1536),B=G.attributes,bigger=(a,n)=>{const b=new a.constructor(n);b.set(a);return b},ix=new(c>65535?Uint32Array:Uint16Array)(m);ix.set(G.index.array.subarray(0,this.ni));const q=shape(bigger(B.position.array,c*3),bigger(B.color.data.array,c*4),bigger(B.mt.data.array,c*12),ix);G.dispose();G=o.geometry=q}
    const B=G.attributes,pos=B.position,wide=B.color.data,kind=B.mt.data,ix=G.index.array,c=A.color.array,cs=A.color.itemSize,mt=A.mt.array,mx=A.mx.array,gw=A.gw.array;const nv0=r.more[0]?.[0]??n-add;if(add)r.more.push([r.nv,this.nv]);r.nv=n;this.nv+=add;
    // where a corner of the body is in here: with the rest of it, or out on the end with the others from the same hit
    const to=i=>{for(let k=r.more.length-1;k>=0;k--)if(i>=r.more[k][0])return r.more[k][1]+i-r.more[k][0];return r.v0+i};
    // only what changed goes to the chip. Corners close together in the list go as one piece
    let a=-1,b=-1;const send=()=>{if(a<0)return;pos.addUpdateRange(a*3,(b-a+1)*3);wide.addUpdateRange(a*4,(b-a+1)*4);kind.addUpdateRange(a*12,(b-a+1)*12)},put=i=>{const j=to(i);pos.array[j*3]=p[i*3];pos.array[j*3+1]=p[i*3+1];pos.array[j*3+2]=p[i*3+2];corner(c,cs,mt,mx,gw,i,row,wide.array,kind.array,j);if(a>=0&&j>=a&&j<b+400)b=Math.max(b,j);else{send();a=b=j}};
    for(const q of w)for(const i of q)if(i<n-add)put(i);for(let i=n-add;i<n;i++)put(i);send();pos.needsUpdate=wide.needsUpdate=kind.needsUpdate=true;w.length=0;
    if(x&&g.index!==s[k+2]){if(grew)ix.copyWithin(r.i0+x.length,r.i0+r.ni,this.ni);remap(ix,r.i0,x,r.v0,nv0,r.more);if(grew)for(const q of this.rows)if(q.i0>r.i0)q.i0+=grew;r.ni=x.length;this.ni+=grew;G.index.addUpdateRange(r.i0,(grew?this.ni:r.i0+r.ni)-r.i0);G.index.needsUpdate=true}
    const U=o.userData;if(f.castShadow)U.throws+=grew;U.all=this.ni;G.setDrawRange(0,U.all);if(r.dark){const S=U.cast.attributes.position.data,d=r.dark.attributes.position.array;for(let i=0;i<d.length/3;i++)for(let e=0;e<3;e++)S.array[(r.d0+i)*4+e]=d[i*3+e];S.addUpdateRange(r.d0*4,d.length/3*4);S.needsUpdate=true}
    U.turned=++this.turned;s[k]=A.position;s[k+1]=A.position.version;s[k+2]=g.index}
  place(){const o=this.mesh,W=this.V.body.matrixWorld.elements,c=[W[12],W[13],W[14]],D=this.spots.value.image.data,L=this.last,t=.0003,S=o.matrixWorld.elements,far=(this.n_=(this.n_||0)+1)<3||Math.abs(S[12]-c[0])+Math.abs(S[13]-c[1])+Math.abs(S[14]-c[2])>1e-5;let any=far,big=far;if(far){S[12]=c[0];S[13]=c[1];S[14]=c[2]}const ox=S[12],oy=S[13],oz=S[14];
    // four columns down to three rows, measured from the middle of the truck so there's no rounding far from the middle of the map
    const put=(e,b,k,cast)=>{for(let r=0;r<3;r++,k+=4)for(let q=0;q<4;q++){const v=e[b+q*4+r]-(q<3?0:r?r>1?oz:oy:ox),d=v-L[k+q];if(d>1e-6||d<-1e-6){L[k+q]=D[k+q]=v;any=true;if(cast&&(d>t||d<-t))big=true}}};
    for(const r of this.rows){const s=r.o;if(r.J)this.bend(r,put);else if(r.c>1||s.isInstancedMesh){const a=s.instanceMatrix.array,R=s.matrixWorld,plain=R.elements[0]===1&&R.elements[5]===1&&!R.elements[12]&&!R.elements[14];for(let i=0;i<r.c;i++)if(plain)put(a,i*16,(r.at+i)*12,false);else put(M1.fromArray(a,i*16).premultiply(R).elements,0,(r.at+i)*12,false)}else put(s.matrixWorld.elements,0,r.at*12,s.castShadow)}
    if(any)this.spots.value.needsUpdate=true;if(big)o.userData.turned=++this.turned;this.wheel()}
  // where each joint is, twelve numbers apiece, measured on the truck. They twist along with the frame, because the seat does
  bend(r,put){const F=r.J.at,B=r.o.matrixWorld,w=this.V.give.value,m=M2.elements;for(let i=0,k=r.at*12;i<F.length;i+=12,k+=12){const q=w.x?w.x*(F[i+11]-w.y):0,c=Math.cos(q),n=Math.sin(q);for(let a=0;a<4;a++){const f=i+a*3,o=a<3?0:w.z,x=F[f],y=F[f+1]-o;m[a*4]=x*c-y*n;m[a*4+1]=x*n+y*c+o;m[a*4+2]=F[f+2]}put(M1.multiplyMatrices(B,M2).elements,0,k,false)}}
  wheel(){const t=this.tires;if(!t)return;const M=t.instanceMatrix.array,H=this.iH.array,N=this.iN.array,A=this.iA.array;let any=false,n=0;const set=(a,i,v)=>{if(a[i]!==v&&Math.abs(a[i]-v)>1e-6){a[i]=v;any=true}};
    for(const w of this.rolls){let on=true;for(let o=w.tire;o;o=o.parent)if(!o.visible){on=false;break}if(!on)continue;const e=w.tire.matrixWorld.elements,u=w.mat.userData.u,h=u.h.value,q=u.n.value,a=u.a.value;for(let i=0;i<16;i++)set(M,n*16+i,e[i]);set(H,n*4,h.x);set(H,n*4+1,h.y);set(H,n*4+2,h.z);set(H,n*4+3,u.d.value);set(N,n*3,q.x);set(N,n*3+1,q.y);set(N,n*3+2,q.z);set(A,n*3,a.x);set(A,n*3+1,a.y);set(A,n*3+2,a.z);n++}
    if(n!==t.count){t.count=n;any=true}if(any){t.instanceMatrix.needsUpdate=this.iH.needsUpdate=this.iN.needsUpdate=this.iA.needsUpdate=true}}
  free(){this.part();this.spots.value?.dispose();this.mat?.dispose();this.dark?.dispose();this.tmat?.dispose()}
}
RigView.joined=V=>new Joined(V);
const update=RigView.prototype.update,free=RigView.prototype.free;
// ghosted, or with something lit up on the bench, it's separate pieces again
RigView.prototype.update=function(t){update.call(this,t);if(RigView.apart)return;(this.one??=new Joined(this)).tick(!this.see);const l=this.load;if(l)(l.one??=new Joined(l)).tick(true)};
RigView.prototype.free=function(){this.one?.free();free.call(this)};
}
