/* 3D: ein Renderer für Fahrzeug und Bauteile, gezeichnet wird nur bei Bedarf. */
import * as T from './lib/three.module.min.js';
import{OrbitControls}from'./lib/OrbitControls.js';
import{GLTFLoader}from'./lib/GLTFLoader.js';
import{MeshoptDecoder}from'./lib/meshopt_decoder.module.js';
const $=(s,r=document)=>r.querySelector(s);
const P=a=>new T.Vector3(a[0],a[2],-a[1]);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R;
try{R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){kein3D()}
if(R){
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;

/* Licht und Schatten stecken fertig berechnet in den Dateien m/*.webp (Lightmaps aus Blender).
   Hier kommen nur noch die Spiegelungen dazu: dieselben Studioleuchten als Umgebungsbild. */
const LAMPEN=[[-.62,-.75,.95,1.25,.9,1,0xfff6eb],[.95,-.62,.42,1.1,1.3,.22,0xe6f2ff],[.25,.95,.8,1.3,.5,.42,0xf2faff],[0,-.05,1.25,1.6,1.6,.3,0xffffff]];
function studio(aussen){const s=new T.Scene(),add=(x,y,z,w,h,k,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,z,-y).setLength(3.2);m.lookAt(0,0,0);s.add(m)};
 for(const[x,y,z,w,h,e,c]of LAMPEN)add(x,y,z,w*2,h*2,e*7.74/(w*h),c);
 if(aussen)add(.05,.9,.4,2.4,1.5,2.6,0xf2f7ff);
 const g=new T.Mesh(new T.SphereGeometry(9,32,24),new T.ShaderMaterial({side:T.BackSide,uniforms:{h:{value:aussen?.42:.17}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;uniform float h;void main(){float y=normalize(p).y;gl_FragColor=vec4(mix(vec3(.10,.10,.105)*(1.+h),vec3(.82,.88,1.)*h,smoothstep(-.06,.05,y)),1.);}'}));s.add(g);
 const t=new T.PMREMGenerator(R).fromScene(s,.012).texture;s.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return t}
const envT=studio(0),envA=studio(1);
const scene=e=>{const s=new T.Scene();s.environment=e;return s};
const bild=new T.TextureLoader(),tex=(f,o={})=>{const t=bild.load(f,()=>inv());t.flipY=false;t.anisotropy=8;return Object.assign(t,o)};
const W2={wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping},holz=tex('m/holz.webp',{...W2,colorSpace:T.SRGBColorSpace}),relief=tex('m/relief.webp',W2),schilder=tex('m/schilder.webp',{colorSpace:T.SRGBColorSpace});
/* Oberfläche je Material: [Kanal im Reliefbild, Wiederholungen je Meter, Höhe in m]; Kanäle r Korn, g Gewebe, b Bürstung */
const OB={kst:['r',9,.00010],alu:['b',5,.00005],stahl:['b',5,.00006],verzinkt:['r',4,.00012],flasche:['r',5,.00012],gummi:['r',7,.00022],schlauch:['r',9,.00012],leder:['r',4,.0006],stoff:['g',7,.0009],markise:['g',9,.0006],beton:['r',2.2,.0012],wand:['r',4,.00012],platte:['r',6,.00006]};
function stoffe(root,lm){const M={};root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name,I=o.name.startsWith('G_innen')||o.parent&&o.parent.name.startsWith('G_innen'),key=n+(I?'_i':'');if(M[key]){o.material=M[key];return}let m=o.material=o.material.clone();
 if(n==='studio'){m=new T.MeshBasicMaterial({map:lm.b,transparent:true,depthWrite:false,color:new T.Color(.5,.5,.5)});m.name=n;o.name='boden';o.renderOrder=-1;M[key]=o.material=m;return}
 if(m.transparent||m.opacity<1){m.transparent=true;m.depthWrite=false;m.side=T.FrontSide;m.envMapIntensity=.9;M[key]=m;return}
 m.side=/schild|gurt|zellen/.test(n)?T.FrontSide:T.DoubleSide;
 if(/^(schild|schirm|zellen)$/.test(n)){m.map=schilder;m.color.set(0xffffff);if(n==='schirm'){m.emissive.set(0xffffff);m.emissiveMap=schilder;m.emissiveIntensity=.85;m.color.set(0x222222)}}
 m.lightMap=I?lm.i:lm.a;m.lightMapIntensity=lm.k||1;const ob=OB[n.split('_')[0]],hz=n==='holz';
 m.onBeforeCompile=q=>{q.uniforms.uRel={value:relief};q.uniforms.uHolz={value:holz};
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=mat3(modelMatrix)*objectNormal;');
  let f=q.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWP,vWN;uniform sampler2D uRel,uHolz;
vec2 flaeche(){vec3 n=abs(vWN);return n.y>n.x&&n.y>n.z?vWP.xz:n.x>n.z?vWP.zy:vWP.xy;}`);
  if(hz)f=f.replace('#include <map_fragment>','vec2 hu=flaeche();diffuseColor.rgb*=texture2D(uHolz,hu*vec2(.9,1.15)+floor(vWP.y*1.7)*.37).rgb*1.5;');
  if(ob)f=f.replace('#include <normal_fragment_maps>',`{vec2 u=flaeche()*${ob[1].toFixed(2)};float h0=texture2D(uRel,u).${ob[0]};vec2 dx=dFdx(u),dy=dFdy(u);
   float w=clamp(1.4-length(fwidth(u))*${ob[0]==='g'?'40.':'60.'},0.,1.);if(w>0.){vec2 dH=vec2(texture2D(uRel,u+dx).${ob[0]}-h0,texture2D(uRel,u+dy).${ob[0]}-h0)*${ob[2].toFixed(6)}*w*4.;
   vec3 sx=normalize(dFdx(-vViewPosition)),sy=normalize(dFdy(-vViewPosition));vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition),r1=cross(ay,normal),r2=cross(normal,ax);float dt=dot(ax,r1)*faceDirection;vec3 gr=sign(dt)*(dH.x*r1+dH.y*r2);normal=normalize(abs(dt)*normal-gr);}}`);
  f=f.replace('#include <lights_fragment_maps>',`vec3 lmL=pow(texture2D(lightMap,vLightMapUv).rgb,vec3(2.2))*2.*lightMapIntensity;irradiance+=lmL*PI;float so=clamp(dot(lmL,vec3(.4,.4,.2))*1.6+.20,0.,1.);
   radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*so;
   #ifdef USE_CLEARCOAT
   clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness)*so;
   #endif`);q.fragmentShader=f};
 m.customProgramCacheKey=()=>(ob?ob.join():'')+hz;m.dithering=true;m.needsUpdate=true;M[key]=m})}
const cam=new T.PerspectiveCamera(30,1,.02,120);
const ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=!still;ctl.dampingFactor=.12;ctl.maxPolarAngle=1.62;ctl.addEventListener('change',()=>inv());
R.domElement.setAttribute('aria-label','3D-Modell. Mit einem Finger drehen, mit zwei Fingern zoomen.');
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),cache={};
const lmap=f=>{const t=tex('m/'+f+'.webp');t.channel=1;t.generateMipmaps=true;return t};
/* Modelle liegen gepackt vor (gzip); höchstens vier Bauteile bleiben im Speicher */
async function holen(f){const r=await fetch('m/'+f+'.bin');if(!r.ok)throw Error(r.status);let b=await r.arrayBuffer();const k=new Uint8Array(b,0,2);if(k[0]===31&&k[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const g=(await loader.parseAsync(b,'')).scene,v=f==='womo',lm=v?{a:lmap('womo-a'),i:lmap('womo-i'),k:.74}:{a:lmap(f)};lm.b=tex('m/'+f+'-b.webp',{colorSpace:T.SRGBColorSpace});stoffe(g,lm);g.userData.weg=()=>{g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});Object.values(lm).forEach(t=>t.dispose&&t.dispose())};return g}
const folge=[];
const load=f=>{if(f!=='womo'){const i=folge.indexOf(f);if(i>=0)folge.splice(i,1);folge.push(f);if(folge.length>4){const a=folge.shift(),p=cache[a];delete cache[a];p&&p.then(g=>{if(g!==det)g.userData.weg()}).catch(()=>{})}}
 return cache[f]||(cache[f]=holen(f).catch(e=>{delete cache[f];throw e}))};
let cur=null,host=null,raf=0,tw=null,W=1,H=1;            /* cur: {s,root,upd} */
function inv(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(t){raf=0;if(!cur||!host||!W)return;
 if(tw){const k=Math.min(1,(t-tw.t0)/tw.d),e=k<.5?4*k*k*k:1-(-2*k+2)**3/2;cam.position.lerpVectors(tw.p0,tw.p1,e);
  if(tw.arc){const c=ctl.target.clone().lerpVectors(tw.q0,tw.q1,e),r=tw.r0+(tw.r1-tw.r0)*e;cam.position.sub(c).setLength(r).add(c)}
  ctl.target.lerpVectors(tw.q0,tw.q1,e);if(k>=1)tw=null;else inv()}
 ctl.update();{const d=cam.position.distanceTo(ctl.target),n=Math.max(.004,d*.04);if(Math.abs(n-cam.near)>n*.05){cam.near=n;cam.far=d*6+20;cam.updateProjectionMatrix()}}R.render(cur.s,cam);cur.upd&&cur.upd()}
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
const S1=scene(envA);let van=null,view='r',vbox=null;
const DIR={r:[.62,.34,1],l:[.45,.3,-1],i:[.3,.42,1],d:[-1,.95,.75]};
const NRM={r:new T.Vector3(0,0,1),l:new T.Vector3(0,0,-1),d:new T.Vector3(0,1,0)};
const pins=TEILE.map(t=>{const b=document.createElement('button');b.className='pin off';b.innerHTML=`<i></i><span></span>`;b.lastChild.textContent=t.n;b.setAttribute('aria-label',t.n);$('#wpins').append(b);
 const pos=[...t.pin];if(t.id==='dusche')pos[1]=-1.2;
 const o={t,b,p:P(pos),n:NRM[t.v],inn:t.v==='i'};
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
function setV(v,d){view=v;if(!van)return;for(const n of['G_wall','G_wall_klar']){const o=van.getObjectByName(n);if(o)o.visible=v!=='i'}main.fit(d)}
load('womo').then(s=>{van=s;S1.add(s);s.updateMatrixWorld(true);
 vbox=new T.Box3(new T.Vector3(0,0,-1.2),new T.Vector3(7.45,2.85,1.2));$('#wload').hidden=true;setV(view,0)
}).catch(()=>{$('#wload').innerHTML='Das Modell konnte nicht geladen werden.<br>Alle Anleitungen findest du unter „Alle Bauteile“.'});

/* ---------- Bauteil ---------- */
const S2=scene(envT);let det=null,seq=0;
const DD={dusche:[-1.1,.35,.75],heizung:[-.35,.45,1.2],markise:[-.55,.3,1.2],reifen:[.7,.3,1],solar:[.3,.9,1],hubbett:[.4,.4,1.2],toilette:[.75,.55,1.1],kuehlschrank:[-.25,.2,1.2]};
function detail(t,el){const n=++seq;mount($('#dcv',el));if(det)S2.remove(det);det=null;cur=null;R.clear();const ps=$('#dpts',el);
 load(t.id).then(m=>{if(n!==seq)return;det=m;S2.add(m);m.updateMatrixWorld(true);$('.load',el).hidden=true;
  const box=new T.Box3();m.traverse(o=>{if(o.isMesh&&o.name!=='boden')box.expandByObject(o)});const dir=DD[t.id]||[.35,.42,1.2],pt=t.pkt.map((p,i)=>{const b=document.createElement('button');b.className='pt';b.innerHTML=`<i>${i+1}</i>`;b.setAttribute('aria-label',`Punkt ${i+1}: ${p[0]}`);b.onclick=()=>el.pick(i);ps.append(b);return{b,p:P(p.slice(1))}});
  cur={s:S2,box,pt,dir,upd(){const u=[];pt.forEach(o=>{let[x,y]=place(o.b,o.p);for(const q of u)if(Math.hypot(q[0]-x,q[1]-y)<30){const a=Math.atan2(y-q[1],x-q[0])||.8;x=q[0]+Math.cos(a)*31;y=q[1]+Math.sin(a)*31;o.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}u.push([x,y])})},
   fit(d){const[p,c]=fitCam(box,dir,{x:.06,t:.05,b:.07});ctl.minDistance=p.distanceTo(c)*.18;ctl.maxDistance=p.distanceTo(c)*1.6;fly(p,c,d)}};
  cur.fit(0);const e=cam.position.clone(),q=ctl.target.clone();if(!still){cam.position.sub(q).multiplyScalar(1.25).applyAxisAngle(new T.Vector3(0,1,0),-.5).add(q);fly(e,q,900)}
 }).catch(()=>{if(n===seq)$('.load',el).textContent='Das Modell konnte nicht geladen werden. Die Anleitung steht darunter.'})}
function focus(k){if(!cur||!cur.pt)return;if(k===null){cur.fit(700);return}
 const[f,c]=fitCam(cur.box,cur.dir,{x:.06,t:.05,b:.07}),p=cur.pt[k].p,d=f.distanceTo(c)*.42,D=cur.dir,up=new T.Vector3(0,1,0);
 /* Blickrichtung suchen, aus der nichts vor dem Punkt steht */
 let v=null;for(const[h,w]of[[1,0],[.35,0],[2.2,0],[1,.6],[1,-.6],[.35,.7],[.35,-.7],[2.5,.9],[2.5,-.9]]){const q=new T.Vector3(D[0],D[1]*h,D[2]).applyAxisAngle(up,w).normalize();if(!v)v=q;ray.set(p.clone().addScaledVector(q,.02),q);ray.far=d;if(!ray.intersectObject(det,true).some(i=>i.object.name!=='boden'&&!i.object.material.transparent)){v=q;break}}
 fly(p.clone().addScaledVector(v,d),p.clone(),700)}
const ray=new T.Raycaster();
window.W3={view:v=>setV(v,900),size,detail,focus,
 end(){seq++;if(det)S2.remove(det);det=null;cur=null;host=null},
 main(on){if($('#det'))return;if(on){cur=main;mount($('#wgl'));}else{cur=null;host=null}}};
/* iPhones verwerfen das 3D-Bild manchmal im Hintergrund: danach Licht neu berechnen und zeichnen */
R.domElement.addEventListener('webglcontextrestored',()=>{S2.environment=studio(0);S1.environment=studio(1);inv()});
W3.main(tab==='Womo');if(W3q){W3q();W3q=null}
}
