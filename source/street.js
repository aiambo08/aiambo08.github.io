// The street: one procedural Madrid street in metres, flat colours baked into the vertices, no lights.
// d = metres driven from the start (world z = -d). x: left is negative.
window.makeStreet=function(canvas,opt){
const T=THREE,V3=T.Vector3;
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,opt.phone?1.5:1.75));R.autoClear=false;
const aniso=R.capabilities.getMaxAnisotropy();
const U={uN:{value:0},uS:{value:0},uDepth:{value:0},uFog:{value:new T.Color()},uTop:{value:new T.Color()}};
const RAMP=`vec3 ramp(float d){float t=clamp(1.-log(max(d,2.)/2.)/log(85.),0.,1.);
vec3 a=vec3(.055,.14,.22),b=vec3(.10,.36,.45),c=vec3(.16,.58,.49),e=vec3(.62,.80,.28),f=vec3(1.,.89,.20);
vec3 k=t<.25?mix(a,b,t*4.):t<.5?mix(b,c,t*4.-1.):t<.75?mix(c,e,t*4.-2.):mix(e,f,t*4.-3.);
float w=t*22.;float l=abs(fract(w)-.5)/max(fwidth(w),1e-4);k*=mix(.80,1.,smoothstep(.4,1.6,l));return k;}`;
const HEAD=`uniform float uN,uS,uDepth;uniform vec3 uFog;varying float vD;${RAMP}
vec3 air(vec3 c,float g){vec3 n=c*vec3(.30,.40,.52)+vec3(.0,.015,.03);n=mix(n,min(c*1.05,vec3(1.)),g);c=mix(c,n,uN);
c=mix(c,c*vec3(1.07,.93,.80),uS*(1.-uN));return mix(c,uFog,smoothstep(55.,210.,vD)*.92);}`;
const mat=(o={})=>new T.ShaderMaterial({uniforms:U,extensions:{derivatives:true},side:o.side||T.FrontSide,
vertexShader:`attribute vec3 col;attribute float glow;varying vec3 vC;varying float vG,vD;void main(){vC=col;vG=glow;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
fragmentShader:`varying vec3 vC;varying float vG;${HEAD}void main(){gl_FragColor=vec4(uDepth>.5?ramp(vD):air(vC,vG),1.);}`});
const M=mat(),M2=mat({side:T.DoubleSide});
const pic=(map,o={})=>new T.ShaderMaterial({uniforms:{...U,map:{value:map},mapB:{value:map},t:{value:1},lit:{value:o.lit||0},alpha:{value:o.alpha?1:0}},extensions:{derivatives:true},transparent:!!o.alpha,depthWrite:!o.alpha,polygonOffset:!!o.alpha,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
vertexShader:`varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
fragmentShader:`uniform sampler2D map,mapB;uniform float t,lit,alpha;varying vec2 vU;${HEAD}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec4 c=texture2D(map,vU);if(alpha>.5){if(uDepth>.5||c.a<.02)discard;gl_FragColor=vec4(air(c.rgb,lit),c.a);return;}
if(t<1.){vec2 p=floor(vU*150.);vec3 n=vec3(h(p),h(p+7.),h(p+13.));
// straight line from noise to picture
vec3 a=texture2D(mapB,vU).rgb;c.rgb=t<.35?mix(a,n,t/.35):mix(n,c.rgb,(t-.35)/.65);}
gl_FragColor=vec4(uDepth>.5?ramp(vD):air(c.rgb,lit),1.);}`});
const SHADE=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
vertexShader:`varying float vD;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
fragmentShader:`uniform float uN,uDepth;varying float vD;void main(){if(uDepth>.5)discard;gl_FragColor=vec4(.05,.10,.18,mix(.30,.18,uN)*(1.-smoothstep(60.,170.,vD)));}`});
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
// ---- tiny mesh builder: everything ends up in one buffer ----
class Geo{constructor(){this.p=[];this.c=[];this.g=[]}
tri(a,b,c,col,k,g=0){this.p.push(...a,...b,...c);for(let i=0;i<3;i++){this.c.push(Math.min(1,col[0]*k),Math.min(1,col[1]*k),Math.min(1,col[2]*k));this.g.push(g)}return this}
quad(a,b,c,d,h,g=0,k){const C=typeof h==='number'?hex(h):h;if(k===undefined){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];k=Geo.k(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])}
return this.tri(a,b,c,C,k,g).tri(a,c,d,C,k,g)}
static k(x,y,z){const l=Math.hypot(x,y,z)||1;return .86+.15*x/l+.15*y/l+.04*z/l}
// 8 corners: bottom ring then top ring, counter-clockwise seen from above, starting front-left (towards the viewer)
hexa(b,t,h,g=0){const q=(a,c,d,e)=>this.quad(a,c,d,e,h,g);q(b[0],b[1],t[1],t[0]);q(b[1],b[2],t[2],t[1]);q(b[2],b[3],t[3],t[2]);q(b[3],b[0],t[0],t[3]);q(t[0],t[1],t[2],t[3]);return this}
box(x,y,d,w,h,l,c,g=0){return this.taper(x,y,d,w,h,l,w,l,c,g)}
taper(x,y,d,w,h,l,w2,l2,c,g=0,dx=0,dd=0){const r=(X,Y,D,W,L)=>[[X-W/2,Y,-D+L/2],[X+W/2,Y,-D+L/2],[X+W/2,Y,-D-L/2],[X-W/2,Y,-D-L/2]];return this.hexa(r(x,y,d,w,l),r(x+dx,y+h,d+dd,w2,l2),c,g)}
cyl(x,y,d,r0,r1,h,n,c,g=0){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,P=(q,r,Y)=>[x+Math.cos(q)*r,Y,-d-Math.sin(q)*r];
this.quad(P(a,r0,y),P(b,r0,y),P(b,r1,y+h),P(a,r1,y+h),c,g);if(r1>.01){const C=hex(c);this.tri([x,y+h,-d],P(a,r1,y+h),P(b,r1,y+h),C,1.01,g)}}return this}
ball(x,y,d,r,c,sy=1,det=1){const s=new T.IcosahedronGeometry(1,det).attributes.position,C=hex(c);for(let i=0;i<s.count;i+=3){const v=[0,1,2].map(j=>[s.getX(i+j),s.getY(i+j),s.getZ(i+j)]),m=[0,1,2].map(j=>(v[0][j]+v[1][j]+v[2][j])/3);
this.tri(...v.map(q=>[x+q[0]*r,y+q[1]*r*sy,-d+q[2]*r]),C,Geo.k(...m))}return this}
shape(geo,x,y,d,c){const g=geo.index?geo.toNonIndexed():geo,s=g.attributes.position,C=hex(c);for(let i=0;i<s.count;i+=3){const v=[0,1,2].map(j=>[s.getX(i+j)+x,s.getY(i+j)+y,s.getZ(i+j)-d]);const u=v[1].map((q,j)=>q-v[0][j]),w=v[2].map((q,j)=>q-v[0][j]);this.tri(...v,C,Geo.k(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]))}return this}
geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('col',new T.Float32BufferAttribute(this.c,3));g.setAttribute('glow',new T.Float32BufferAttribute(this.g,1));return g}
mesh(m=M){return new T.Mesh(this.geometry(),m)}}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pickOf=a=>a[Math.floor(rnd()*a.length)];
const scene=new T.Scene(),W=new Geo(),S=new Geo();
const shadow=(x0,d0,x1,d1,y=.035)=>S.quad([x0,y,-d0],[x1,y,-d0],[x1,y,-d1],[x0,y,-d1],0,0,1);
const blob=(x,d,w,l,y=.035)=>shadow(x-w/2,d-l/2,x+w/2,d+l/2,y);
// ---- ground ----
const END=246,flat=(x0,d0,x1,d1,y,c)=>W.quad([x0,y,-d0],[x1,y,-d0],[x1,y,-d1],[x0,y,-d1],c,0,1);
for(let d=-30;d<END;d+=12)flat(-6,d,6,d+12,0,0x3b4a53);
flat(-60,END,60,END+110,0,0x3b4a53);flat(-40,122,-6,134,0,0x3b4a53);flat(6,122,40,134,0,0x3b4a53);
const pave=(x0,d0,x1,d1)=>{W.box((x0+x1)/2,0,(d0+d1)/2,x1-x0,.16,d1-d0,0xd9d3c7);const e=x0<0?x1:x0;W.box(e,0,(d0+d1)/2,.3,.18,d1-d0,0xb9b6ae)};
pave(-10,-30,-6,122);pave(6,-30,10,122);pave(6,134,10,END);pave(-10,134,-6,146);pave(-46,146,-6,192);pave(-10,192,-6,END);
for(let d=-26;d<END-2;d+=7)if(!(d>116&&d<136))flat(-.09,d,.09,d+3.2,.03,0xf2f2ec);
// ---- buildings ----
const WALL=[0xc9694c,0xe0a35c,0xe9c9a0,0xb9523a,0xdd8b73,0xf0dcc0,0xc77f4f,0xe6b7a0],IRON=0x24323a,CREAM=0xf6ecdc,TILE=0xa9472f;
function building(side,d0,w,fl,wall,set=9.6){const fh=3.5,gh=4.3,h=gh+fl*fh,dep=13,x=side*(set+dep/2),f=side*set,dc=d0+w/2,s=-side; // s points to the street
W.box(x,0,dc,dep,h,w,wall);W.box(f+s*.12,0,dc,.5,.9,w,0x8b857b);W.box(f+s*.15,gh-.35,dc,.5,.3,w+.05,CREAM);
W.box(f+s*.2,h-.1,dc,.9,.45,w+.1,CREAM);W.taper(x,h+.35,dc,dep+.5,2.1,w,dep-5,w,TILE);
for(let k=0;k<w/5;k++)W.box(x-side*(dep/2-2.2),h+.6,d0+2.5+k*5,1.6,1.5,1.3,CREAM).box(x-side*(dep/2-1.35),h+.8,d0+2.5+k*5,.1,1,.8,0x35505c,rnd()<.3?1:0);
if(rnd()<.6)W.box(x,h+2,d0+w*.3,1,1.6,1,0xb0573f);
const n=Math.max(2,Math.round(w/2.9)),st=w/n,shut=pickOf([0x2f6b5b,0x6a4230,0x395f7a,0xf6ecdc]),bal=rnd()<.75;
for(let i=0;i<n;i++){const d=d0+st*(i+.5);
for(let r=0;r<fl;r++){const y=gh+r*fh+.25,H=2.45,on=rnd()<.38?1:0;W.box(f+s*.04,y-.05,d,.22,H+.3,1.55,CREAM);W.box(f+s*.12,y,d,.12,H,1.05,on?0xffd76a:0x3c5864,on);
if(!on||r%2)W.box(f+s*.17,y+H*(.4+rnd()*.5),d,.12,H*.32,1.05,0xe9e2d2);
if(bal){W.box(f+s*.42,y-.14,d,.95,.14,1.75,CREAM);W.box(f+s*.86,y+.95,d,.06,.07,1.75,IRON);for(let b=-3;b<=3;b++)W.box(f+s*.86,y,d+b*.28,.035,.95,.035,IRON);W.box(f+s*.45,y+.95,d-.86,.85,.07,.05,IRON);W.box(f+s*.45,y+.95,d+.86,.85,.07,.05,IRON);
if(rnd()<.22)W.box(f+s*.8,y+.05,d+.3,.3,.35,.7,0xc9302c).box(f+s*.8,y+.3,d+.3,.4,.3,.8,0x4f8a52)}
else{W.box(f+s*.1,y,d-.82,.16,H,.48,shut);W.box(f+s*.1,y,d+.82,.16,H,.48,shut)}}
const door=i===Math.floor(n/2),on=rnd()<.7?1:0;W.box(f+s*.1,door?0:.7,d,.3,door?3.2:2.5,st*.72,door?0x5a3527:on?0xffe08a:0x3c5864,door?0:on);
}
const aw=pickOf([0xc9302c,0x1f6277,0x2f6b5b,0xffd02e,0xe2794f]);if(rnd()<.75){const a=d0+.6,b=d0+w*.42,y=3.55;for(let k=0,m=Math.round((b-a)/.55);k<m;k++){const p=a+(b-a)*k/m,q=a+(b-a)*(k+1)/m,c=k%2?0xfaf5ea:aw;
W.quad(...(side<0?[[f,y,-p],[f+s*1.5,y-.75,-p],[f+s*1.5,y-.75,-q],[f,y,-q]]:[[f,y,-q],[f+s*1.5,y-.75,-q],[f+s*1.5,y-.75,-p],[f,y,-p]]),c);W.box(f+s*1.5,y-1,(p+q)/2,.05,.27,q-p,c)}}
return h}
const row=(side,a,b,set)=>{let d=a,i=side>0?0:3;while(d<b-6){let w=9+rnd()*6;if(b-d-w<7)w=b-d;const fl=3+Math.floor(rnd()*3),h=building(side,d,w,fl,WALL[(i+=1+Math.floor(rnd()*3))%WALL.length],set);
if(side>0)shadow(Math.max(-1.2,9.6-h*.52),d,10,d+w,.2),S.quad([Math.max(-1.2,9.6-h*.52),.035,-d],[6,.035,-d],[6,.035,-d-w],[Math.max(-1.2,9.6-h*.52),.035,-d-w],0,0,1);d+=w}};
row(-1,-24,122);row(1,-24,122);row(1,134,END);row(-1,134,146);row(-1,192,END);row(-1,144,194,46);
building(-1,196,1,0,0xe9c9a0,60);
// ---- street furniture ----
const lamp=(x,d)=>{W.cyl(x,.16,d,.16,.1,.8,8,IRON).cyl(x,.9,d,.06,.05,3.3,6,IRON);W.taper(x,4.2,d,.26,.55,.26,.42,.42,0xfff0b8,1);W.taper(x,4.75,d,.5,.25,.5,.08,.08,IRON);blob(x,d,.6,.6,.2)};
const tree=(x,d,s=1,c)=>{W.cyl(x,0,d,.16*s,.11*s,2.6*s,7,0x6a4a38);const g=c||pickOf([0x4f8a52,0x6a9c4f,0x3f7a5a]);W.ball(x,3.7*s,d,1.35*s,g,.95).ball(x+.6*s,3.1*s,d+.5*s,.95*s,g).ball(x-.6*s,3.2*s,d-.4*s,.95*s,g);blob(x,d,2.2*s,2.2*s,.2)};
for(let d=6;d<END-4;d+=16){if(d>112&&d<138)continue;if(Math.abs(d-34)>7&&Math.abs(d-205)>6)lamp(6.6,d);if(d<144||d>194&&Math.abs(d+4-218)>8)lamp(-6.6,d+4)}
for(let d=-2;d<END-4;d+=16){if((d>110&&d<140))continue;if(Math.abs(d-34)>8&&Math.abs(d-205)>8)tree(7,d,.95);if(d<140||d>196&&Math.abs(d-222)>9)tree(-7.1,d+6,1)}
// cars; origin at the rear bumper centre, on the ground
function car(G,x,d,c,o={}){const w=1.8,l=4.3,g=o.at||0;const D=v=>d+v;
G.taper(x,.32,D(l/2),w,.55,l,w*.98,l*.985,c).taper(x,.87,D(l*.47),w*.94,.58,l*.62,w*.76,l*.42,0x31474f,0,0,-.05).taper(x,1.44,D(l*.455),w*.77,.05,l*.43,w*.74,l*.4,c);
for(const s of[-1,1]){for(const p of[.8,3.45])G.shape(new T.CylinderGeometry(.33,.33,.24,14).rotateZ(Math.PI/2),x+s*.82,.33,D(p),0x182228).shape(new T.CylinderGeometry(.18,.18,.26,10).rotateZ(Math.PI/2),x+s*.82,.33,D(p),0xb8c4c8);
G.box(x+s*.7,.62,D(.02),.32,.2,.08,0xd9342b,1).box(x+s*.68,.6,D(l-.02),.36,.18,.08,0xfff3c4,1)}
G.box(x,.5,D(0),.55,.14,.06,0xf7fafa).box(x,.3,D(.02),w*.96,.16,.1,0x2a363c);
if(o.taxi){for(const s of[-1,1]){const X=x+s*(w/2+.012),a=D(1.35),b=D(1.75),c1=D(2.55),e=D(2.15);const q=[[X,.36,-a],[X,.36,-b],[X,.86,-c1],[X,.86,-e]];G.quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),0xd9342b,0,1)}
G.box(x,1.49,D(1.9),.7,.2,.24,0x2f9e5b,1).box(x,.95,D(.33),.01,.01,.01,c)}}
for(const[d,c]of[[8,0x2f7f8c],[29,0xe9e2d2],[41,0xc9302c],[56,0x31474f],[84,0xffd02e],[97,0xe9e2d2],[138,0x2f7f8c],[206,0xc9302c],[230,0xe9e2d2]])car(W,-4.7,d,c),blob(-4.7,d+2.15,2.3,4.6);
// people
const person=(G,x,d,shirt,leg=0x2a3b45,y=.16,skin=0xe2a883,hair=0x2a1f1b,k=1)=>{G.taper(x-.1*k,y,d,.13*k,.8*k,.16*k,.17*k,.2*k,leg).taper(x+.1*k,y,d,.13*k,.8*k,.16*k,.17*k,.2*k,leg).taper(x,y+.78*k,d,.36*k,.62*k,.22*k,.46*k,.26*k,shirt).taper(x-.29*k,y+.75*k,d,.1*k,.62*k,.12*k,.13*k,.15*k,shirt).taper(x+.29*k,y+.75*k,d,.1*k,.62*k,.12*k,.13*k,.15*k,shirt).ball(x,y+1.57*k,d,.15*k,skin,1.15).ball(x,y+1.65*k,d+.03*k,.155*k,hair,.85)};
[[-8,14,0xffd02e],[8.2,18,0x2f7f8c],[-7.9,48,0xc9302c],[-8.4,50,0xf6ecdc],[8.3,76,0xe2794f],[-8,92,0x2f6b5b],[8.1,104,0xf3c9dc],[-8.2,206,0x2f7f8c],[8.4,232,0xffd02e]].forEach(p=>(person(W,p[0],p[1],p[2]),blob(p[0],p[1],.6,.6,.2)));
// ---- LUAD-Gen: bus stop with the poster ----
const P={x:7.2,d:34};W.box(P.x,.16,P.d,3.3,.12,.5,IRON).box(P.x,.28,P.d+.06,3.1,3.3,.22,IRON);W.box(P.x+.2,3.6,P.d+1,3.8,.12,2.6,0x35505c);W.cyl(P.x+1.95,.16,P.d+2.1,.05,.05,3.5,6,IRON).cyl(P.x-1.55,.16,P.d+2.1,.05,.05,3.5,6,IRON);W.box(P.x+.2,.7,P.d+1.7,2.8,.1,.5,0x8a5a40);blob(P.x,P.d+.9,4,2.8,.2);
// ---- crossing with sign, light, person and the 1:10 car ----
for(let x=-5.6;x<5.8;x+=1.15)flat(x,124.5,x+.62,128.5,.04,0xf2f2ec);flat(.2,121.8,5.8,122.3,.04,0xf2f2ec);
W.cyl(6.75,.16,121.5,.05,.05,2.5,8,0x9aa8ad);blob(6.75,121.5,.5,.5,.2);
W.cyl(6.9,.16,130,.07,.06,3.2,8,IRON).box(6.75,2.7,129.85,.42,1.2,.34,0x17242a);for(const[k,c,g]of[[0,0x5a2a28,0],[1,0x5b4a1c,0],[2,0x4cd08a,1]])W.cyl(6.75,3.55-k*.36,129.66,.12,.12,.02,12,c,g).box(6.75,3.52-k*.36,129.66,.22,.22,.04,c,g);
person(W,3.6,126.3,0xffd02e,0x35505c,.04);blob(3.6,126.3,.6,.6,.05);
const mini=new Geo();car(mini,0,0,0xffd02e);mini.taper(0,1.5,1.9,.12,.9,.12,.12,.12,IRON).box(0,2.35,2,.8,.35,.3,0x17242a).box(0,1.45,2.6,1,.2,1,0x2f6b5b);
const miniM=mini.mesh();miniM.scale.setScalar(.13);miniM.position.set(3,.03,-117.4);miniM.rotation.y=-.35;scene.add(miniM);blob(3.05,117.7,.4,.75,.05);
// ---- plaza with the festival ----
const st={x:-24,d:176};W.box(st.x,.16,st.d,15,1.2,8,0x22323a);W.box(st.x,1.36,st.d+3.6,15,6,.4,0x1c4c5a);
for(const s of[-1,1]){W.box(st.x+s*7,1.36,st.d-3.4,.35,6.4,.35,0x8fa1a8).box(st.x+s*7,1.36,st.d+3,.35,6.4,.35,0x8fa1a8);for(let k=0;k<3;k++)W.box(st.x+s*5.8,1.36+k*1.05,st.d-2.6,1.5,1,1.1,0x17242a).box(st.x+s*5.8,1.55+k*1.05,st.d-3.17,.9,.62,.05,0x4b6470)}
{const n=12,r=8.2;for(let i=0;i<n;i++){const a=Math.PI*(i/n),b=Math.PI*((i+1)/n),Y=t=>7.4+Math.sin(t)*2.4,X=t=>st.x+Math.cos(t)*r,c=i%2?0xc9302c:0xb02723;W.quad([X(b),Y(b),-st.d+5],[X(a),Y(a),-st.d+5],[X(a),Y(a),-st.d-4.4],[X(b),Y(b),-st.d-4.4],c);
W.quad([X(a),Y(a)-.7,-st.d+5.02],[X(a),Y(a),-st.d+5.02],[X(b),Y(b),-st.d+5.02],[X(b),Y(b)-.7,-st.d+5.02],0xffd02e,1,1);W.quad([X(b),Y(b)-.7,-st.d+5.02],[X(b),Y(b),-st.d+5.02],[X(a),Y(a),-st.d+5.02],[X(a),Y(a)-.7,-st.d+5.02],0xffd02e,1,1)}}
person(W,st.x-1.5,st.d-2,0xf3c9dc,0x17242a,1.36,0xe2a883,0x2a1f1b,1.25);W.box(st.x-1.5,1.36,st.d-2.7,.05,1.7,.05,0x9aa8ad);person(W,st.x+2,st.d-1,0xffd02e,0x17242a,1.36,0xc98a63,0x2a1f1b,1.25);W.box(st.x+2,2.2,st.d-1.4,1,.35,.12,0xc9302c);
for(let i=0;i<7;i++)W.box(st.x-6+i*2,7.1,st.d-3.4,.35,.3,.35,[0xffd02e,0x7fd6a4,0xff6b57][i%3],1);
const shirts=[0xffd02e,0xc9302c,0x2f7f8c,0xf6ecdc,0xe2794f,0x2f6b5b,0xf3c9dc,0x395f7a];const pin={x:-17.2,d:165.6};
for(let i=0;i<64;i++){const x=st.x-8+rnd()*17,d=162.5+rnd()*8;if(Math.hypot(x-pin.x,d-pin.d)<1.8)continue;person(W,x,d,pickOf(shirts),pickOf([0x2a3b45,0x35505c,0x4a3a35]),.16,pickOf([0xe2a883,0xc98a63,0x8a5a40,0xf0c4a0]),pickOf([0x2a1f1b,0x5a3a25,0x17242a]));blob(x,d,.6,.6,.2)}
for(let i=0;i<9;i++){const x=-9.5-i*4;W.cyl(x,.16,158.5,.05,.05,1,6,0x9aa8ad);if(i<8)W.box(x-2,1.0,158.5,4,.12,.08,0xffd02e)}
// medical tent
W.box(-12.5,.16,170.5,.1,2.2,.1,IRON).box(-9.3,.16,170.5,.1,2.2,.1,IRON).box(-12.5,.16,174,.1,2.2,.1,IRON).box(-9.3,.16,174,.1,2.2,.1,IRON);W.taper(-10.9,2.3,172.2,3.8,1.5,4,.2,.2,0xf7fafa).box(-10.9,2.05,172.2,3.8,.3,4,0x1f8f7a);
for(let d=149;d<192;d+=9)tree(-43,d,1.5);tree(-34,190,1.3);tree(-12,189,1.2);
// ---- AIComply: advertising column ----
const Q={x:7.5,d:205};W.cyl(Q.x,.16,Q.d,1.12,1.05,.55,20,IRON).cyl(Q.x,3.75,Q.d,1.2,1.2,.22,20,IRON).cyl(Q.x,3.97,Q.d,1.05,.35,.6,20,0x2f6b5b).cyl(Q.x,4.55,Q.d,.35,.02,.5,12,0x2f6b5b);blob(Q.x,Q.d,3,3,.2);
// ---- GDG: podium ----
const G2={x:-7.9,d:221};W.box(G2.x,.16,G2.d,1.1,1.15,1.1,0xe9e2d2).box(G2.x-1.1,.16,G2.d,1.1,.8,1.1,0xffd02e).box(G2.x+1.1,.16,G2.d,1.1,.5,1.1,0xe9e2d2);person(W,G2.x-1.1,G2.d,0xf7fafa,0x2a3b45,.96);W.box(G2.x-1.45,2.2,G2.d-.1,.12,.7,.14,0xf7fafa).cyl(G2.x-1.45,2.95,G2.d-.1,.05,.16,.22,8,0xcfd8dc).box(G2.x-1.45,2.88,G2.d-.1,.2,.06,.2,IRON);blob(G2.x,G2.d,3.6,1.4,.2);
// ---- Puerta de Alcala ----
const A={d:286};{const Z=A.d,stone=0xe4dccd,dark=0xc9bfad;W.cyl(0,0,Z,34,34,.22,40,0x6a9c4f).cyl(0,.2,Z,27,27,.1,40,0xd9d3c7);
const wing=(x,w,h,holes)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.closePath();holes.forEach(([c,r,t,arch])=>{const p=new T.Path();p.moveTo(c-r,0.01);p.lineTo(c-r,t);if(arch)p.absarc(c,t,r,Math.PI,0,true);else p.lineTo(c+r,t);p.lineTo(c+r,.01);p.closePath();s.holes.push(p)});W.shape(new T.ExtrudeGeometry(s,{depth:7,bevelEnabled:false,curveSegments:14}),x,.3,Z+3.5,stone)};
wing(0,27,13,[[-9,2.6,6.2,1],[0,2.9,6.6,1],[9,2.6,6.2,1]]);wing(-18,9,10.5,[[0,2,6,0]]);wing(18,9,10.5,[[0,2,6,0]]);
W.box(0,13.3,Z,28.4,.9,8.4,0xf0e9dc).box(0,14.2,Z,27,2.6,6.6,stone).box(0,16.8,Z,28,.5,7.4,0xf0e9dc).box(0,17.3,Z,10,2.6,5.6,stone);W.box(-18.2,10.8,Z,9.8,.7,8,0xf0e9dc).box(18.2,10.8,Z,9.8,.7,8,0xf0e9dc).box(-18.2,11.5,Z,9,.8,6.6,stone).box(18.2,11.5,Z,9,.8,6.6,stone);
W.hexa([[-5.6,19.9,-Z+3.2],[5.6,19.9,-Z+3.2],[5.6,19.9,-Z-3.2],[-5.6,19.9,-Z-3.2]],[[-5.6,20.2,-Z+3.2],[5.6,20.2,-Z+3.2],[5.6,20.2,-Z-3.2],[-5.6,20.2,-Z-3.2]],0xf0e9dc);
const C=hex(stone);W.tri([-5.6,20.2,-Z+3],[5.6,20.2,-Z+3],[0,23,-Z+3],C,.9);W.quad([5.6,20.2,-Z+3],[5.6,20.2,-Z-3],[0,23,-Z-3],[0,23,-Z+3],stone);W.quad([-5.6,20.2,-Z-3],[-5.6,20.2,-Z+3],[0,23,-Z+3],[0,23,-Z-3],stone);W.box(0,17.9,Z-2.85,7.6,1.4,.1,dark);
for(const x of[-13,-11.9,-6.1,-4.9,-3.9,3.9,4.9,6.1,11.9,13])W.cyl(x,.3,Z-4.1,.5,.42,11.8,12,0xf0e9dc).box(x,.3,Z-4.1,1.25,1.1,1.25,dark).box(x,12.1,Z-4.1,1.2,1.1,1.2,0xf0e9dc);
for(const x of[-13,-6,6,13])W.cyl(x,17.3,Z-1.5,.55,.3,1.5,7,0xf0e9dc).ball(x,19.1,Z-1.5,.32,0xf0e9dc);
for(let i=0;i<210;i++){const a=i/210*6.283,r=29.5+(i%4)*.6;W.ball(Math.cos(a)*r,.35,Z+Math.sin(a)*r,.27,[0xc9302c,0xffd02e,0xf3c9dc,0x4f8a52][i%4],.8)}
for(let i=0;i<46;i++){const s=i%2?1:-1,x=s*(38+rnd()*46),d=END+6+rnd()*92;tree(x,d,1.6+rnd()*1.2)}for(let i=0;i<24;i++)tree(-70+i*6,END+112+rnd()*10,2.4+rnd())
}
// skyline, beyond the haze: the four towers and the two leaning ones
const F=new Geo();F.box(-52,0,520,15,150,15,0x9fc4cf).taper(-24,0,520,15,150,15,9,15,0x94bcc8).cyl(4,0,520,8,8,146,14,0xa6cad4).box(32,0,520,14,132,14,0x9ac0cb).box(32,132,520,14,18,3,0x9ac0cb);
F.taper(64,0,470,15,70,15,15,15,0x8fb7c3,0,-13).taper(-84,0,470,15,70,15,15,15,0x8fb7c3,0,13);
for(let i=0;i<40;i++)F.box(-160+i*8.4,0,440,8.6,14+rnd()*22,10,0xa9cdd6);
const farM=new T.ShaderMaterial({uniforms:U,vertexShader:`attribute vec3 col;varying vec3 vC;varying float vY;void main(){vC=col;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform float uN,uS,uDepth;uniform vec3 uFog;varying vec3 vC;varying float vY;void main(){vec3 c=mix(vC,uFog*.72+vec3(.02,.05,.07),max(uN,uS*.75));c=mix(uFog,c,.35+.5*smoothstep(0.,120.,vY));gl_FragColor=vec4(uDepth>.5?vec3(.05,.125,.20):c,1.);}`});
const world=W.mesh(M2);scene.add(world,new T.Mesh(S.geometry(),SHADE),F.mesh(farM));
// sky
const sky=new T.Mesh(new T.SphereGeometry(900,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`uniform vec3 uFog,uTop;uniform float uDepth,uN,uS;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float y=max(vP.y,0.);vec3 c=mix(uFog,uTop,pow(smoothstep(0.,.62,y),.75));vec3 s=normalize(mix(vec3(.62,.42,-1.),vec3(.20,.155,-1.),uS));float a=acos(clamp(dot(normalize(vP),s),-1.,1.));
c=mix(c,mix(vec3(1.,.96,.80),vec3(.93,.97,1.),uN),smoothstep(.062,.058,a));c+=mix(vec3(.10,.07,.02),vec3(.30,.13,.02),uS)*(1.-uN)*exp(-a*3.5);
vec2 g=floor(vec2(atan(vP.x,-vP.z)*90.,vP.y*90.));float k=step(.988,h(g))*uN*smoothstep(.12,.4,vP.y);vec2 q=fract(vec2(atan(vP.x,-vP.z)*90.,vP.y*90.))-.5;c+=k*smoothstep(.22,.05,length(q))*.7;
gl_FragColor=vec4(uDepth>.5?vec3(.045,.115,.185):c,1.);}`}));sky.renderOrder=-1;scene.add(sky);
// ---- pictures in the street ----
const tex=(c)=>{const t=new T.Texture(c);t.anisotropy=aniso;t.needsUpdate=true;return t};
const draw=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return tex(c)};
const plane=(w,h,m)=>new T.Mesh(new T.PlaneGeometry(w,h),m);
const blank=draw(8,8,(g)=>{g.fillStyle='#f3c9dc';g.fillRect(0,0,8,8)});
const poster=plane(2.9,2.9,pic(blank,{lit:1}));poster.position.set(P.x,2.0,-P.d+.06+.02);scene.add(poster);
// octagonal sign
{const m=pic(draw(512,512,(g)=>{const o=(r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g.lineTo(256+Math.cos(a)*r,256+Math.sin(a)*r)}g.fill()};o(256,'#f7fafa');o(236,'#c9302c');g.fillStyle='#f7fafa';g.font='900 168px '+opt.font;g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',256,268,420)}),{alpha:1,lit:.6});
const s=plane(1.15,1.15,m);s.position.set(6.75,2.9,-121.42);scene.add(s);const b=new Geo();b.shape(new T.CylinderGeometry(.6,.6,.03,8).rotateY(Math.PI/8).rotateX(Math.PI/2),0,0,0,0x9aa8ad);const bm=b.mesh();bm.position.set(6.75,2.9,-121.47);scene.add(bm)}
// code on the column
{const L=opt.code,m=pic(draw(2048,1024,(g,w,h)=>{g.fillStyle='#f7fafa';g.fillRect(0,0,w,h);g.font='600 40px '+opt.mono;g.textBaseline='middle';const x=w*.25-330;g.save();g.beginPath();g.rect(w*.25-420,0,840,h);g.clip();L.forEach((t,i)=>{const y=120+i*76,hit=t[0]==='!';if(hit){g.fillStyle='#ffd02e';g.fillRect(w*.25-420,y-36,840,72)}g.fillStyle='#14242b';g.fillText(t.slice(1),x-50,y)});g.restore()}),{lit:.35});
m.side=T.DoubleSide;const c=new T.Mesh(new T.CylinderGeometry(1.03,1.03,3.05,40,1,true),m);c.position.set(Q.x,2.23,-Q.d);c.rotation.y=opt.columnTurn;scene.add(c)}
// mural on the blank wall by the crossing: an eye, in the street's own colours
{const m=pic(draw(1024,1024,(g,w,h)=>{const q=(c,f)=>{g.fillStyle=c;g.beginPath();f();g.fill()};g.fillStyle='#1f6277';g.fillRect(0,0,w,h);
q('#2f7f8c',()=>g.rect(0,640,w,384));q('#ffd02e',()=>g.arc(790,210,120,0,7));for(let i=0;i<7;i++)q(['#c9302c','#e2794f','#f3c9dc'][i%3],()=>g.rect(i*150+20,1024-(140+(i*83)%150),120,400));
q('#f6ecdc',()=>{g.moveTo(70,540);g.quadraticCurveTo(512,140,954,540);g.quadraticCurveTo(512,900,70,540)});g.save();g.beginPath();g.moveTo(70,540);g.quadraticCurveTo(512,140,954,540);g.quadraticCurveTo(512,900,70,540);g.clip();
q('#e2794f',()=>g.arc(512,520,190,0,7));q('#c9302c',()=>g.arc(512,520,150,0,7));q('#14242b',()=>g.arc(512,520,88,0,7));q('#f7fafa',()=>g.arc(560,470,34,0,7));g.restore();
g.strokeStyle='#14242b';g.lineWidth=22;g.lineCap='round';for(let i=0;i<9;i++){const t=(i+1)/10,x=70+884*t,y=540-800*t*(1-t);g.beginPath();g.moveTo(x,y-10);g.lineTo(x+(t-.5)*120,y-95);g.stroke()}
g.strokeStyle='#ffd02e';g.lineWidth=12;g.strokeRect(300,308,424,424)}));const p=plane(12,12,m);p.position.set(16.3,8.4,-133.97);scene.add(p)}
// 2 on the podium
{const m=pic(draw(128,128,g=>{g.fillStyle='#14242b';g.font='900 110px '+opt.font;g.textAlign='center';g.textBaseline='middle';g.fillText('2',64,70)}),{alpha:1});const p=plane(.6,.6,m);p.position.set(G2.x-1.1,.56,-G2.d+.56);scene.add(p)}
// names painted on the lane, stretched like real road markings
opt.words.forEach(([t,d])=>{const m=pic(draw(1024,1024,(g,w,h)=>{g.fillStyle='#f2f2ec';g.textAlign='center';g.font='900 300px '+opt.font;const k=960/g.measureText(t).width;g.setTransform(Math.min(k,1.5),0,0,3.9,w/2,h-40);g.fillText(t,0,0);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.globalAlpha=.25+Math.random()*.5;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*7,2+Math.random()*16)}}),{alpha:1});
const p=plane(4.9,8.2,m);p.rotation.x=-Math.PI/2;p.position.set(3.05,.05,-d);scene.add(p)});
// ---- things that move ----
const tg=new Geo();car(tg,0,0,0xf7fafa,{taxi:1});const taxi=tg.mesh();const ts=new T.Mesh(new Geo().quad([-1.15,.04,.15],[1.15,.04,.15],[1.15,.04,-4.5],[-1.15,.04,-4.5],0,0,1).geometry(),SHADE);taxi.add(ts);scene.add(taxi);
const limb=(w,h,c,c2)=>{const a=new Geo();a.taper(0,-h/2,0,w*.8,h/2,w*.9,w,w*1.1,c);a.g.fill(.55);const m=a.mesh(),b=new Geo();b.taper(0,-h/2,0,w*.62,h/2,w*.7,w*.8,w*.9,c2);if(h>.7)b.box(0,-h/2-.06,-.07,w*.8,.1,.3,0xffd02e);b.g.fill(.55);const n=b.mesh();n.position.y=-h/2;m.add(n);m.k=n;return m};
const run=new T.Group(),rb=new Geo();rb.taper(0,0,0,.34,.62,.22,.46,.27,0xffd02e).ball(0,.8,0,.155,0xe2a883,1.15).ball(0,.89,.04,.158,0x1f1a18,.85).box(-.055,.79,-.14,.03,.035,.03,0x14242b).box(.055,.79,-.14,.03,.035,.03,0x14242b).box(0,.70,-.142,.06,.015,.02,0x8a3a2c).box(-.04,.71,-.138,.025,.018,.02,0x8a3a2c).box(.04,.71,-.138,.025,.018,.02,0x8a3a2c).box(0,-.12,0,.35,.16,.24,0x14242b);rb.g.fill(.55);const body=rb.mesh();body.position.y=.95;run.add(body);
const lL=limb(.17,.88,0x14242b,0xe2a883),lR=limb(.17,.88,0x14242b,0xe2a883),aL=limb(.12,.6,0xffd02e,0xe2a883),aR=limb(.12,.6,0xffd02e,0xe2a883);lL.position.set(-.1,.95,0);lR.position.set(.1,.95,0);aL.position.set(-.29,1.5,0);aR.position.set(.29,1.5,0);run.add(lL,lR,aL,aR);
run.add(new T.Mesh(new Geo().quad([-.3,.03,.3],[.3,.03,.3],[.3,.03,-.3],[-.3,.03,-.3],0,0,1).geometry(),SHADE));scene.add(run);
const mg=new Geo();person(mg,0,0,0x1f8f7a,0x17242a,0,0xe2a883,0x5a3a25,1.12);mg.box(0,1.05,-.17,.24,.08,.03,0xf7fafa,.6).box(0,.97,-.17,.08,.24,.03,0xf7fafa,.6).box(.42,.7,0,.18,.34,.46,0xc9302c);const medic=mg.mesh();scene.add(medic);
const pg=new Geo();person(pg,0,0,0xf3c9dc,0x395f7a,0);const hurt=pg.mesh();hurt.rotation.z=Math.PI/2;hurt.position.set(pin.x+.8,.36,-pin.d);scene.add(hurt);
const pn=new Geo();pn.cyl(0,0,0,.02,.42,.9,12,0xffd02e,1).ball(0,1.15,0,.46,0xffd02e,1,2);for(let i=0;i<pn.g.length;i++)pn.g[i]=1;const pinM=pn.mesh();pinM.position.set(pin.x,2.3,-pin.d);scene.add(pinM);
// ---- camera ----
const cam=new T.PerspectiveCamera(50,1,.25,1400),look=new V3();let w=1,h=1;
const size=()=>{w=canvas.clientWidth;h=canvas.clientHeight;R.setSize(w,h,false)};size();
const C1=new T.Color(),C2=new T.Color(),mixC=(o,a,b,t)=>o.set(a).lerp(C2.set(b),t);
const boxes={poster:[P.x-1.65,.2,P.d-.4,P.x+1.65,3.65,P.d+.3],sign:[6.1,2.25,121.4,7.4,3.5,121.5],light:[6.5,2.6,129.6,7.05,4,130],walk:[3.2,.05,126,4,1.85,126.6],mini:[2.75,.03,117.35,3.35,.36,118],stage:[st.x-8.3,.2,st.d-4,st.x+8.3,9.9,st.d+4],column:[Q.x-1.2,.2,Q.d-1.2,Q.x+1.2,5,Q.d+1.2],podium:[G2.x-1.7,.2,G2.d-.55,G2.x+1.7,2.9,G2.d+.55],gate:[-23,.3,A.d-5,23,23,A.d+3]};
const v=new V3();const api={size,boxes,low(){R.setPixelRatio(1);size()},get w(){return w},get h(){return h},
project(k){const b=k==='taxi'?[taxi.position.x-.95,.05,-taxi.position.z,taxi.position.x+.95,1.75,-taxi.position.z+4.3]:k==='runner'?[run.position.x-.45,.05,-run.position.z-.4,run.position.x+.45,2,-run.position.z+.4]:k==='medic'?[medic.position.x-.5,.1,-medic.position.z-.3,medic.position.x+.6,2.1,-medic.position.z+.3]:boxes[k];
let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<8;i++){v.set(b[i&1?3:0],b[i&2?4:1],-b[i&4?5:2]).applyMatrix4(cam.matrixWorldInverse);if(v.z>-.6)return null;v.applyMatrix4(cam.projectionMatrix);const X=(v.x+1)/2*w,Y=(1-v.y)/2*h;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y)}
const dist=Math.hypot((b[0]+b[3])/2-cam.position.x,b[2]+cam.position.z);return{x:x0,y:y0,w:x1-x0,h:y1-y0,dist:Math.max(0,k==='taxi'?b[2]+cam.position.z:dist)}},
poster(img,done){const t=tex(img),u=poster.material.uniforms;u.mapB.value=u.map.value;u.map.value=t;u.t.value=done?1:0;return x=>u.t.value=x},
render(s){ // s: cam{x,y,d}, look{x,y,d}, sx, sy, fov, taxi, runner{d,x}, phase, medic 0..1, pin, night, sun, split 0..1
U.uN.value=s.night;U.uS.value=s.sun;
mixC(U.uFog.value,'#d3ecef','#ffd3a1',s.sun).lerp(C1.set('#21424f'),s.night);mixC(U.uTop.value,'#56b4dc','#5aa3bd',s.sun).lerp(C1.set('#071a24'),s.night);
cam.fov=s.fov;cam.aspect=w/h;cam.position.set(s.cam.x,s.cam.y,-s.cam.d);look.set(s.look.x,s.look.y,-s.look.d);cam.lookAt(look);cam.setViewOffset(w,h,-s.sx*w,-s.sy*h,w,h);cam.updateMatrixWorld();sky.position.copy(cam.position);
taxi.visible=s.taxi<150;taxi.position.set(2.35,0,-(s.cam.d+s.taxi));
run.position.set(s.runner.x,.16+Math.abs(Math.sin(s.phase))*.07*s.go,-s.runner.d);run.rotation.y=Math.PI+(s.runner.turn||0);const a=Math.sin(s.phase)*s.go,b=Math.cos(s.phase)*s.go;
lL.rotation.x=a*.85;lR.rotation.x=-a*.85;lL.k.rotation.x=Math.max(0,.35+b*.75)*s.go;lR.k.rotation.x=Math.max(0,.35-b*.75)*s.go;aL.rotation.x=-a*.7;aR.rotation.x=a*.7;aL.k.rotation.x=aR.k.rotation.x=-1.35*s.go;body.rotation.x=.1*s.go;
const m=s.medic;medic.position.set(-10.9+(pin.x+1.3+10.9)*m,.16,-(170.2+(pin.d-.5-170.2)*m));medic.rotation.y=m>0&&m<1?1.2:0;pinM.visible=s.pin>0;pinM.position.y=2.3+(s.bob||0);
const pr=R.getPixelRatio(),x=Math.round(s.split*w);R.setScissorTest(true);
const half=(d,l,r)=>{if(r-l<1)return;U.uDepth.value=d;R.setScissor(l,0,r-l,h);R.setViewport(0,0,w,h);R.clear();R.render(scene,cam)};half(0,0,x);half(1,x,w)},
info:R.info,tris:W.p.length/9};
return api};
