{const $=i=>document.getElementById(i),root=document.documentElement,mq=matchMedia('(prefers-reduced-motion:reduce)');
let kick=()=>{},poster=()=>{},step=1,gap=20,closing=30,level=0;
// ---- controls that work with or without the 3D street ----
const T=[4,2.5,1.2],D=[12,6,3],N=['No alert','Caution','Warning','Critical'],C=['--green','--yel','--orange','--red'];
const rank=(d,t)=>Math.max(T.filter(x=>t<=x).length,D.filter(x=>d<=x).length);
const ttc=()=>{const d=gap=+$('gap').value,k=closing=+$('spd').value,t=d/(k/3.6),l=level=rank(d,t);
$('gapo').value=d+' m';$('spdo').value=k+' km/h';const L=$('lane');L.style.setProperty('--w',L.clientWidth-2*Math.min(L.clientWidth*.2,180)+'px');L.style.setProperty('--g',d/50);L.style.setProperty('--c',`var(${C[l]})`);
$('lvl').textContent=N[l];$('lvl').style.color=`var(${C[l]})`;$('why').textContent=t.toFixed(1)+' seconds to impact'+(T.filter(x=>t<=x).length<l?', but already too close':'');kick()};
$('gap').addEventListener('input',ttc);$('spd').addEventListener('input',ttc);new ResizeObserver(ttc).observe($('lane'));
const pick=(box,img,name,src,o,first,then)=>{$(box).insertAdjacentHTML('beforeend',Object.keys(o).map(k=>`<label><input type="radio" name="${name}" id="${name}-${k.split('.')[0]}" value="${k}"${k===first?' checked':''}>${o[k][0]}</label>`).join(''));
const set=k=>{$(img).src=src+k;$(img).alt=o[k][1];if(o[k][2]){$('act').textContent=o[k][2];$('roomph').srcset=src+k.replace('.','-phone.')}then&&then(k)};$(box).addEventListener('change',e=>set(e.target.value));set(first)};
pick('cells','cell','cell','media/tissue-',Object.fromEntries(['Lepidic','Acinar','Papillary','Micropapillary','Solid','Cribriform'].map(n=>[n.toLowerCase()+'.jpg',[n,`Four synthetic microscope images of the ${n.toLowerCase()} growth pattern, in purple and pink`]])),'micropapillary.jpg',()=>poster());
pick('signs','sign','sign','media/sign-',{'photo.jpg':['Photo','A faded stop sign beside a white house'],'mask.png':['Colour mask','The same scene in black and white, with the sign and other reddish areas in white'],'result.jpg':['Result','The stop sign with a green outline around it']},'result.jpg');
pick('acts','room','act','media/resqval-',{'1.webp':['A report comes in','ResQval’s control room with a critical medical report open','Someone writes that a girl has fainted by the main stage and isn’t responding. Simple rules suggest a medical emergency, a life at risk, the place and two medics.'],
'2.webp':['Ask a medic','The same incident with the job offered to a medic','The room lists the medics who are free, starting with whoever is already in that zone. The operator offers the job to one of them.'],
'3.webp':['On the way','The medic marked as on the way, two minutes from the place','Accepting, setting off, arriving and finishing are separate facts, so the room knows what has really happened.'],
'4.webp':['A serious decision','A request to stop the show, waiting for approval','Stopping the show or evacuating needs the director’s approval. If nobody decides, the request expires.']},'1.webp',k=>{step=+k[0];kick()});
$('copy').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('aibo.ni@alumnos.upm.es');b.textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents(document.querySelector('.mail'));const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected, now copy it'}setTimeout(()=>b.textContent='Copy email',2500)});
$('menu').addEventListener('click',e=>{if(e.target.closest('a'))$('menu').open=false});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('menu').open){$('menu').open=false;$('menu').querySelector('summary').focus()}});
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const dress=()=>{$('theme').textContent=isDark()?'Day':'Night';kick()};$('theme').addEventListener('click',()=>{root.dataset.theme=isDark()?'light':'dark'});
new MutationObserver(dress).observe(root,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',dress);dress();
// ---- the drive ----
// one entry per stop: d x y = camera, l* = what it looks at (ld is metres ahead), s = how far the view moves to make room for the card
const S={top:{d:0,x:3.3,y:2.5,lx:3.3,ly:2.4,ld:40,s:.15,taxi:24,rd:18,rx:.5,sun:0,py:.17,ph:{d:-4,x:3.5,lx:3.5,rx:.9}},
me:{d:9,x:1.2,y:1.7,lx:-2.1,ly:1.15,ld:6,s:-.24,taxi:30,rd:5.4,rx:-1.9,sun:.05,turn:-2.75},
luadgen:{d:28,x:2.7,y:2,lx:6.9,ly:2.15,ld:6,s:.24,taxi:45,rd:17,rx:-2.2,sun:.1},
perception3d:{d:62,x:2.2,y:1.95,lx:2,ly:1.6,ld:30,s:-.22,taxi:20,rd:13,rx:-1.9,sun:.2},
bosch:{d:112.6,x:2.4,y:1.6,lx:4.1,ly:1.7,ld:9,s:.21,taxi:170,rd:24,rx:-2.6,sun:.35,ph:{lx:5.3}},
resqval:{d:154,x:.5,y:2.7,lx:-17,ly:3.2,ld:14,s:-.27,taxi:170,rd:46,rx:-2,sun:.5,ph:{lx:-14.5}},
aicomply:{d:198.6,x:2.6,y:2,lx:7.3,ly:2.55,ld:6.4,s:.24,taxi:170,rd:16,rx:-2.2,sun:.65},
gdg:{d:214.6,x:-.6,y:1.8,lx:-7.7,ly:1.7,ld:6.4,s:-.24,taxi:170,rd:14,rx:-1,sun:.75},
off:{d:247,x:1,y:2,lx:0,ly:6.2,ld:39,s:.2,taxi:170,rd:7.5,rx:-1,sun:1,turn:2.7,ph:{rx:.9,ly:5}},
contact:{d:236,x:-1,y:12.5,lx:0,ly:11.5,ld:50,s:-.19,taxi:170,rd:30,rx:-14,sun:1}};
const keys=['d','x','y','lx','ly','ld','sx','sy','fov','taxi','rd','rx','sun','turn'];
const els=[...document.querySelectorAll('[data-stop]')],navs=[...$('line').querySelectorAll('a')],nIds=navs.map(a=>a.hash.slice(1));
let pts=[],wide=true,navY=[];
const conf=e=>{const s=S[e.dataset.stop],p={...s,...(wide?{}:s.ph)};if(e.dataset.stop==='perception3d')p.taxi=gap;p.turn=s.turn||0;p.sx=wide?s.s:0;p.sy=wide?0:(s.py||.02);p.fov=wide?46:58;return p};
const measure=()=>{wide=innerWidth>=1000;const vh=innerHeight,Y=scrollY;pts=els.map((e,i)=>{const r=e.getBoundingClientRect(),cs=parseFloat(getComputedStyle(e).paddingTop),t=r.top+Y+(cs>200?cs:0),b=r.bottom+Y;
return{e,a:i?t-vh*(wide?.72:.98):0,z:i===els.length-1?1e9:b-vh*(wide?.42:.3)}});navY=nIds.map(i=>$(i).getBoundingClientRect().top+Y-90)};
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const aim=y=>{let i=0;while(i<pts.length-1&&y>=pts[i+1].a)i++;const A=conf(pts[i].e);if(i===pts.length-1||y<=pts[i].z)return A;const B=conf(pts[i+1].e),u=(y-pts[i].z)/Math.max(1,pts[i+1].a-pts[i].z);
if(mq.matches)return u<.5?A:B;const o={},k=smooth(u);for(const q of keys)o[q]=A[q]+(B[q]-A[q])*k;
// look at the road while driving, at the subject when stopping
const f=1-smooth(u/.3),g=smooth((u-.62)/.38),r=1-f-g;o.lx=A.lx*f+B.lx*g+o.x*.4*r;o.ly=A.ly*f+B.ly*g+(o.y+.1)*r;o.ld=A.ld*f+B.ld*g+34*r;o.sx=A.sx*f+B.sx*g;return o};
const bus=()=>{let i=navY.findIndex(y=>y>scrollY+1);i=i<0?navY.length:i;const last=scrollY>root.scrollHeight-innerHeight-8;const p=last?navY.length-1:i===0?0:i===navY.length?i-1:i-1+(scrollY-navY[i-1])/(navY[i]-navY[i-1]);$('bus').style.setProperty('--p',p/(navY.length-1)*100);
navs.forEach((a,j)=>j===Math.round(p)&&scrollY>innerHeight*.4?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
addEventListener('scroll',()=>{bus();kick()},{passive:true});
let remeasure=()=>{measure();bus();kick()};new ResizeObserver(()=>remeasure()).observe(document.body);addEventListener('resize',()=>remeasure());measure();bus();
// boxes: [label, link, from metre, to metre]
const B={runner:['Me','#me',-9,262],poster:['LUAD-Gen','#luadgen',-9,33],taxi:['Taxi','#perception3d',-9,100],sign:['Stop sign','#bosch',96,121],light:['Traffic light','#bosch',104,129],walk:['Pedestrian','#bosch',104,125],mini:['1:10 car','#bosch',107,116],stage:['ResQval','#resqval',140,166],medic:['Medic','#resqval',150,166],column:['AIComply','#aicomply',184,203],podium:['2nd place','#gdg',206,219],gate:['Puerta de Alcalá','#off',236,250]};
const start=async()=>{
if(!window.THREE)return;const phone=innerWidth<700;
try{await Promise.race([Promise.all([document.fonts.load('900 40px Overpass'),document.fonts.load('600 20px Figtree')]),new Promise(r=>setTimeout(r,1500))])}catch{}
let st;try{st=makeStreet($('street'),{phone,font:'Overpass,sans-serif',mono:'Menlo,Consolas,monospace',columnTurn:-2.36,
code:[' import openai',' from deepface import DeepFace',' ',' def score_candidate(photo, cv):','!    mood = DeepFace.analyze(photo)','!    answer = openai.chat','!        .completions.create(','         model="gpt-4o",','     )','!    return mood, answer'],
words:[['AIBO NI',12],['LUAD-GEN',25],['PERCEPTION3D',50],['BOSCH',103],['RESQVAL',146],['AICOMPLY',193],['2ND',209]]})}catch(e){return}
$('street').addEventListener('webglcontextlost',()=>root.classList.remove('gl'));$('street').addEventListener('webglcontextrestored',()=>{root.classList.add('gl');kick()});
const hud=$('hud'),bx={};for(const k in B){const e=document.createElement('div');e.className='box';e.innerHTML=`<b></b><a href="${B[k][1]}" tabindex="-1"></a>`;hud.append(e);bx[k]=[e,e.firstChild]}
const cards=[...document.querySelectorAll('.card,.sheet,nav')];
let cur=null,split=0,night=isDark()?1:0,sun=0,phase=0,go=0,medic=0,close=0,px=0,py=0,tx=0,ty=0,last=0,on=false,grow=null,slow=0,low=0;
poster=()=>{const im=new Image();im.onload=()=>{const set=st.poster(im,mq.matches||!grow&&!poster.n);poster.n=1;grow=mq.matches?null:{set,t:0};kick()};im.src=$('cell').src};poster();
$('lens').addEventListener('input',()=>{split=(24+$('lens').value/100*(st.w-48))/st.w;kick()});$('see').addEventListener('change',()=>kick());
if(matchMedia('(hover:hover) and (pointer:fine)').matches)addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;kick()},{passive:true});
const covered=()=>{const v=innerHeight;return[...document.querySelectorAll('.sheet')].some(e=>{const r=e.getBoundingClientRect();return r.top<=70&&r.bottom>=v})};
const tick=now=>{on=false;const raw=now-last;if(!low&&raw<400&&(slow=Math.max(0,slow+(raw>34?1:-1)))>30){low=1;st.low()}const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(covered()){on=false;return}
const rm=mq.matches,to=aim(scrollY),k=rm?1:1-Math.exp(-dt*6.5);if(!cur||rm||Math.abs(to.d-cur.d)>150)cur={...to};
const d0=cur.d,t0=cur.taxi;let busy=0;for(const q of keys){const e=to[q]-cur[q];cur[q]+=e*k;busy=Math.max(busy,Math.abs(e)*(q==='sx'||q==='sy'||q==='sun'?20:1))}
const v=(cur.d-d0)/dt,near=(t0-cur.taxi)/dt;go+=((rm?0:Math.min(1,Math.abs(v)/3))-go)*Math.min(1,dt*9);phase+=dt*Math.min(17,6+Math.abs(v)*.7)*Math.sign(v||1)*(go>.02?1:0);close+=(near-close)*Math.min(1,dt*6);
const hero=1-smooth(scrollY/(innerHeight*.55)),atCar=Math.abs(cur.d-S.perception3d.d)<6,want=atCar?+$('see').querySelector(':checked').value:1-(1-(24+$('lens').value/100*(st.w-48))/st.w)*hero;split+=(want-split)*(rm?1:Math.min(1,dt*5));if(Math.abs(want-split)<.002)split=want;
const nt=isDark()?1:0;night+=(nt-night)*(rm?1:Math.min(1,dt*4));if(Math.abs(nt-night)<.004)night=nt;
const mt=[0,0,.55,1][step-1];medic+=Math.sign(mt-medic)*Math.min(Math.abs(mt-medic),rm?1:dt*.4);
px+=(tx-px)*Math.min(1,dt*4);py+=(ty-py)*Math.min(1,dt*4);if(grow){grow.t=Math.min(1,grow.t+dt/1.7);grow.set(smooth(grow.t));if(grow.t>=1)grow=null}
const sway=rm?0:Math.sin(phase*.5)*.02*go;
if(!window.__quiet)st.render({cam:{x:cur.x+px*.5,y:cur.y-py*.25+sway,d:cur.d},look:{x:cur.lx-px*.6,y:cur.ly+py*.3,d:cur.d+cur.ld},sx:cur.sx,sy:cur.sy,fov:cur.fov,taxi:cur.taxi,runner:{d:cur.d+cur.rd,x:cur.rx,turn:cur.turn},phase,go,medic,pin:1,night,sun:cur.sun,split});
if(!root.classList.contains('gl')){root.classList.add('gl');requestAnimationFrame(remeasure)}
// boxes on top of what the camera sees
const W=st.w,H=st.h,taken=cards.map(e=>e.getBoundingClientRect()).filter(r=>r.bottom>0&&r.top<innerHeight).map(r=>[r.left,r.top,r.right,r.bottom]);
const hit=(a,m=0)=>taken.some(r=>a[0]<r[2]+m&&a[2]>r[0]-m&&a[1]<r[3]+m&&a[3]>r[1]-m);const out=[];
for(const n in B){const[l,,f,t]=B[n];let p=cur.d>=f&&cur.d<=t&&!(n==='taxi'&&cur.taxi>70)&&!(n==='runner'&&cur.y>5)&&st.project(n);if(p&&(p.w<14||p.w>W*.95||p.x<4||p.x+p.w>W-4||p.y<96||p.y+p.h>H-4))p=null;
if(p){const rx=p.x+p.w>W-150;let tag=l;if(n==='taxi'){const c=atCar?closing/3.6:close,s=cur.taxi/Math.max(.01,c);tag=(wide&&cur.d<8?'perception3d: taxi':'Taxi')+` ${cur.taxi.toFixed(0)} m`+(s<9.9?`, ${s.toFixed(1)} s`:'');bx[n][0].style.setProperty('--c',`var(${C[atCar?level:s<9.9||cur.taxi<12?rank(cur.taxi,s):0]})`)}
else if(n==='medic')tag=['Medic','Medic: can you go?','Medic: on the way','Medic: arrived'][step-1];else if(n!=='runner')tag+=` ${p.dist.toFixed(0)} m`;
const tw=tag.length*7.6+18,x=rx?p.x+p.w-tw:p.x,a=[Math.min(x,p.x),p.y-26,Math.max(x+tw,p.x+p.w),p.y+p.h],lb=[x,p.y-26,x+tw,p.y];if(hit(a)||split*W>p.x&&split*W<p.x+p.w&&0||out.some(o=>lb[0]<o[2]+4&&lb[2]>o[0]-4&&lb[1]<o[3]+4&&lb[3]>o[1]-4))p=null;else{out.push(lb);const e=bx[n][0];e.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;e.style.width=p.w.toFixed(1)+'px';e.style.height=p.h.toFixed(1)+'px';e.classList.toggle('r',rx);if(bx[n][1].textContent!==tag)bx[n][1].textContent=tag}}
bx[n][0].style.visibility=p?'visible':'hidden'}
$('cut').style.visibility=split>.003&&split<.997?'visible':'hidden';$('cut').style.transform=`translateX(${split*W}px)`;
if(busy>.004||go>.03||split!==want||night!==nt||medic!==mt||grow||Math.abs(tx-px)+Math.abs(ty-py)>.004||Math.abs(close)>.05)kick()};
kick=()=>{if(!on){on=true;if(!window.__still)requestAnimationFrame(tick);else on=false}};
window.__at=(y)=>{scrollTo({top:y,behavior:'instant'});cur=null;window.__quiet=1;for(let i=0;i<60;i++)tick(last+50);window.__quiet=0;tick(last+50);return true};
const rs=remeasure;remeasure=()=>{st.size();rs()};kick()};
document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start()}
