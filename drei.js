/* 3D: ein Renderer für Fahrzeug und Bauteile, gezeichnet wird nur bei Bedarf. */
import * as T from './lib/three.module.min.js';
import{OrbitControls}from'./lib/OrbitControls.js';
import{GLTFLoader}from'./lib/GLTFLoader.js';
import{RoomEnvironment}from'./lib/RoomEnvironment.js';
import{MeshoptDecoder}from'./lib/meshopt_decoder.module.js';
const $=(s,r=document)=>r.querySelector(s);
const P=a=>new T.Vector3(a[0],a[2],-a[1]);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R;
try{R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){kein3D()}
if(R){
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;
const licht=()=>new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;let env=licht();
const scene=()=>{const s=new T.Scene();s.environment=env;s.environmentIntensity=.85;const l=new T.DirectionalLight(0xfff4e8,2.1);l.position.set(-3,6,5);s.add(l);const k=new T.DirectionalLight(0xcfe0ff,1.1);k.position.set(4,4,-6);s.add(k);return s};
const cam=new T.PerspectiveCamera(30,1,.02,120);
const ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=!still;ctl.dampingFactor=.12;ctl.maxPolarAngle=1.62;ctl.addEventListener('change',()=>inv());
R.domElement.setAttribute('aria-label','3D-Modell. Mit einem Finger drehen, mit zwei Fingern zoomen.');
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),cache={};
const load=f=>cache[f]||(cache[f]=loader.loadAsync('m/'+f+'.glb').then(g=>g.scene).catch(e=>{delete cache[f];throw e}));
let cur=null,host=null,raf=0,tw=null,W=1,H=1;            /* cur: {s,root,upd} */
function inv(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(t){raf=0;if(!cur||!host||!W)return;
 if(tw){const k=Math.min(1,(t-tw.t0)/tw.d),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2;cam.position.lerpVectors(tw.p0,tw.p1,e);
  if(tw.arc){const c=ctl.target.clone().lerpVectors(tw.q0,tw.q1,e),r=tw.r0+(tw.r1-tw.r0)*e;cam.position.sub(c).setLength(r).add(c)}
  ctl.target.lerpVectors(tw.q0,tw.q1,e);if(k>=1)tw=null;else inv()}
 ctl.update();R.render(cur.s,cam);cur.upd&&cur.upd()}
function fly(p,q,d=700){if(still||d===0){cam.position.copy(p);ctl.target.copy(q);tw=null;inv();return}
 tw={t0:performance.now(),d,p0:cam.position.clone(),p1:p,q0:ctl.target.clone(),q1:q,arc:1};tw.r0=tw.p0.distanceTo(tw.q0);tw.r1=p.distanceTo(q);inv()}
function size(){if(!host)return;W=host.clientWidth;H=host.clientHeight;if(!W||!H)return;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();if(cur&&cur.fit)cur.fit(0);inv()}
function mount(h){host=h;h.append(R.domElement);size()}
/* Abstand, bei dem die Box in den freien Bereich (oben/unten frei) passt */
function fitCam(box,dir,pad){const c=box.getCenter(new T.Vector3()),v=[];for(let i=0;i<8;i++)v.push(new T.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z));
 const d=new T.Vector3(...dir).normalize(),o=new T.PerspectiveCamera(cam.fov,cam.aspect,.02,200),q=new T.Vector3();let a=.05,b=80;const ux=1-pad.x,ut=1-pad.t*2,ub=1-pad.b*2;
 for(let i=0;i<26;i++){const m=(a+b)/2;o.position.copy(c).addScaledVector(d,m);o.lookAt(c);o.updateMatrixWorld();let ok=true;for(const p of v){q.copy(p).project(o);if(Math.abs(q.x)>ux||q.y>ut||-q.y>ub||q.z>1){ok=false;break}}ok?b=m:a=m}
 return[c.clone().addScaledVector(d,b),c]}
const v3=new T.Vector3();
function place(el,p){v3.copy(p).project(cam);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H;el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;return[x,y,v3.z]}

/* ---------- Fahrzeug ---------- */
const S1=scene();let van=null,view='r',vbox=null;
const DIR={r:[.62,.34,1],l:[.45,.3,-1],i:[.3,.42,1],d:[-1,.95,.75]};
const g=document.createElement('canvas');g.width=g.height=128;{const c=g.getContext('2d'),q=c.createRadialGradient(64,64,8,64,64,64);q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(.6,'rgba(0,0,0,.4)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,128,128)}
const boden=new T.Mesh(new T.PlaneGeometry(10.5,4.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(g),transparent:true,depthWrite:false}));boden.rotation.x=-Math.PI/2;boden.position.set(3.7,.005,0);S1.add(boden);
const NRM={r:new T.Vector3(0,0,1),l:new T.Vector3(0,0,-1),d:new T.Vector3(0,1,0),h:new T.Vector3(-1,0,0)};
const pins=TEILE.map(t=>{const b=document.createElement('button');b.className='pin off';b.innerHTML=`<i></i><span></span>`;b.lastChild.textContent=t.n;b.setAttribute('aria-label',t.n);$('#wpins').append(b);
 const pos=[...t.pin];if(t.id==='dusche')pos[1]=-1.2;
 const o={t,b,p:P(pos),n:t.id==='traeger'?NRM.h:NRM[t.v],inn:t.v==='i'};
 b.onclick=()=>{const r=b.getBoundingClientRect(),s=$('#stage').getBoundingClientRect();openDet(t.id,[r.left+22-s.left,r.top+22-s.top])};return o});
const dirV=new T.Vector3();
function updPins(){const inn=view==='i';const l=[];
 for(const o of pins){dirV.copy(cam.position).sub(o.p).normalize();const vis=o.inn?inn:!inn&&o.n.dot(dirV)>.12;let[x,y,z]=place(o.b,o.p);const on=vis&&x>6&&x<W-6&&y>66&&y<H-90&&z<1;o.b.classList.toggle('off',!on);o.b.tabIndex=on?0:-1;if(on)l.push([o,x,y])}
 /* Pins mindestens 27 px auseinander, damit jeder antippbar bleibt */
 for(let n=0;n<4;n++)for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=b[1]-a[1],dy=b[2]-a[2],e=Math.hypot(dx,dy);if(e<27){const f=(27-e)/2,ux=e?dx/e:1,uy=e?dy/e:0;a[1]-=ux*f;a[2]-=uy*f;b[1]+=ux*f;b[2]+=uy*f}}
 for(const[o,x,y]of l)o.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
 const used=l.map(q=>[q[1]-13,q[2]-13,q[1]+13,q[2]+13]);let ln='';
 const frei=r=>r[0]>5&&r[2]<W-5&&r[1]>68&&r[3]<H-(W>900?90:146)&&!used.some(u=>r[0]<u[2]+3&&r[2]>u[0]-3&&r[1]<u[3]+3&&r[3]>u[1]-3);
 const my=vm(),ord=l.sort((a,b)=>Math.abs(b[2]-my)-Math.abs(a[2]-my));
 for(const[o,x,y]of ord){const w=o.w||(o.w=o.b.lastChild.offsetWidth||o.t.n.length*7.4+18),up=y<my?-1:1;let hit=null;
  /* zuerst die zuletzt genutzte Lage, dann daneben, dann mit Linie nach oben oder unten */
  const opt=[];if(o.lg)opt.push(o.lg);opt.push([1,0],[-1,0]);for(const s of[up,-up])for(let k=1;k<7;k++)for(const h of[0,.5,-.5,.9,-.9])opt.push([h,s*k,1]);
  for(const g of opt){const[cx,cy]=g[2]?[x+g[0]*w,y+g[1]*31+(g[1]>0?6:-6)]:[x+g[0]*(w/2+16),y],q=g[2]?Math.min(W-w/2-6,Math.max(w/2+6,cx)):cx,r=[q-w/2,cy-13,q+w/2,cy+13];if(frei(r)){hit=[g,q,cy,r];break}}
  o.b.classList.toggle('nol',!hit);if(hit){o.lg=hit[0];used.push(hit[3]);o.b.lastChild.style.transform=`translate(${(hit[1]-x-w/2).toFixed(1)}px,${(hit[2]-y-13).toFixed(1)}px)`;if(hit[0][2])ln+=`M${x.toFixed(1)} ${y.toFixed(1)}L${hit[1].toFixed(1)} ${(hit[2]+(hit[2]<y?12:-12)).toFixed(1)}`}}
 lines.setAttribute('d',ln)}
const lsv=document.createElementNS('http://www.w3.org/2000/svg','svg'),lines=document.createElementNS('http://www.w3.org/2000/svg','path');lsv.id='wln';lsv.append(lines);$('#wpins').prepend(lsv);
const vc=new T.Vector3();const vm=()=>{vc.set(3.7,1.35,0).project(cam);return(1-vc.y)/2*H};
const main={s:S1,upd:updPins,fit(d){if(!van)return;const[p,c]=fitCam(vbox,W>H||view==='d'?DIR[view]:[DIR[view][0]*1.35,DIR[view][1]*1.15,DIR[view][2]],{x:.05,t:(W>900?70:66)/H,b:(W>900?96:150)/H});ctl.minDistance=1.5;ctl.maxDistance=p.distanceTo(c)*1.5;fly(p,c,d)}};
function setV(v,d){view=v;if(!van)return;for(const n of['G_wall','G_door']){const o=van.getObjectByName(n);if(o)o.visible=v!=='i'}main.fit(d)}
load('womo').then(s=>{van=s;const D=s.getObjectByName('G_door');
 const w=s.getObjectByName('G_water');if(w)w.visible=false;
 S1.add(s);s.updateMatrixWorld(true);
 if(D){const pv=new T.Group();pv.position.set(.145,0,1.197);s.add(pv);pv.updateMatrixWorld(true);pv.attach(D);pv.rotation.y=158*Math.PI/180;pv.updateMatrixWorld(true)}
 vbox=new T.Box3(new T.Vector3(0,0,-1.2),new T.Vector3(7.45,2.85,1.2));$('#wload').hidden=true;setV(view,0)
}).catch(()=>{$('#wload').innerHTML='Das Modell konnte nicht geladen werden.<br>Alle Anleitungen findest du unter „Alle Bauteile“.'});

/* ---------- Bauteil ---------- */
const S2=scene();let det=null,seq=0;
const DD={dusche:[-1.1,.35,.75],heizung:[-.35,.45,1.2],markise:[-.55,.3,1.2],traeger:[.45,.25,1.2],reifen:[.7,.3,1],solar:[.3,.9,1],hubbett:[.4,.4,1.2],toilette:[.75,.55,1.1],kuehlschrank:[-.25,.2,1.2]};
function detail(t,el){const n=++seq;mount($('#dcv',el));if(det)S2.remove(det);det=null;cur=null;R.clear();const ps=$('#dpts',el);
 load(t.id).then(m=>{if(n!==seq)return;det=m;S2.add(m);m.updateMatrixWorld(true);$('.load',el).hidden=true;
  const box=new T.Box3().setFromObject(m),dir=DD[t.id]||[.35,.42,1.2],pt=t.pkt.map((p,i)=>{const b=document.createElement('button');b.className='pt';b.innerHTML=`<i>${i+1}</i>`;b.setAttribute('aria-label',`Punkt ${i+1}: ${p[0]}`);b.onclick=()=>el.pick(i);ps.append(b);return{b,p:P(p.slice(1))}});
  cur={s:S2,box,pt,dir,upd(){const u=[];pt.forEach(o=>{let[x,y]=place(o.b,o.p);for(const q of u)if(Math.hypot(q[0]-x,q[1]-y)<30){const a=Math.atan2(y-q[1],x-q[0])||.8;x=q[0]+Math.cos(a)*31;y=q[1]+Math.sin(a)*31;o.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}u.push([x,y])})},
   fit(d){const[p,c]=fitCam(box,dir,{x:.06,t:.05,b:.07});ctl.minDistance=p.distanceTo(c)*.18;ctl.maxDistance=p.distanceTo(c)*1.6;fly(p,c,d)}};
  cur.fit(0);const e=cam.position.clone(),q=ctl.target.clone();if(!still){cam.position.sub(q).multiplyScalar(1.25).applyAxisAngle(new T.Vector3(0,1,0),-.5).add(q);fly(e,q,900)}
 }).catch(()=>{if(n===seq)$('.load',el).textContent='Das Modell konnte nicht geladen werden. Die Anleitung steht darunter.'})}
function focus(k){if(!cur||!cur.pt)return;if(k===null){cur.fit(700);return}
 const[f,c]=fitCam(cur.box,cur.dir,{x:.06,t:.05,b:.07}),p=cur.pt[k].p,d=f.distanceTo(c)*.5,v=new T.Vector3(...cur.dir).normalize();fly(p.clone().addScaledVector(v,d),p.clone(),700)}
window.W3={view:v=>setV(v,900),size,detail,focus,
 end(){seq++;if(det)S2.remove(det);det=null;cur=null;host=null},
 main(on){if($('#det'))return;if(on){cur=main;mount($('#wgl'));}else{cur=null;host=null}}};
/* iPhones verwerfen das 3D-Bild manchmal im Hintergrund: danach Licht neu berechnen und zeichnen */
R.domElement.addEventListener('webglcontextrestored',()=>{env=licht();S1.environment=S2.environment=env;inv()});
W3.main(tab==='Womo');if(W3q){W3q();W3q=null}
}
