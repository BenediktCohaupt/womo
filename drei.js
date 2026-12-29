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
/* Bilder im Hintergrund entpacken, damit die Oberfläche beim Laden bedienbar bleibt; ältere Safari-Versionen können das nicht zuverlässig */
const UA=navigator.userAgent,ios=UA.match(/(?:iPhone|CPU) OS (\d+)/),sf=ios?+ios[1]:/^((?!chrome|android).)*safari/i.test(UA)?+(UA.match(/Version\/(\d+)/)||[,17])[1]:99;
const bmp=typeof createImageBitmap==='function'&&sf>=17?new T.ImageBitmapLoader().setOptions({imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}):new T.ImageLoader();
const tex=(f,o={})=>{const t=Object.assign(new T.Texture(),{flipY:false,anisotropy:8},o);t.da=bmp.loadAsync(f).then(b=>{t.image=b;t.needsUpdate=true}).catch(()=>{});return t};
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
 const g=(await loader.parseAsync(b,'')).scene,v=f==='womo',lm=v?{a:lmap('womo-a'),i:lmap('womo-i'),k:.74}:{a:lmap(f),k:f==='reifen'?1.7:1};lm.b=tex('m/'+f+'-b.webp',{colorSpace:T.SRGBColorSpace});stoffe(g,lm);
 /* erst zeigen, wenn alles da ist; Bilder einzeln an die Grafikkarte geben statt alle in einem Bild */
 const alle=[...Object.values(lm).filter(t=>t.isTexture),holz,relief,schilder];await Promise.all(alle.map(t=>t.da));for(const t of alle)if(t.image&&!t.oben){t.oben=1;R.initTexture(t);await pause()}
 g.userData.weg=()=>{g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});Object.values(lm).forEach(t=>{if(t.isTexture){t.dispose();t.image&&t.image.close&&t.image.close()}})};return g}
const pause=()=>new Promise(r=>setTimeout(r,0));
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
function size(){if(!host)return;W=host.clientWidth;H=host.clientHeight;if(!W||!H)return;if(R.sw!==W||R.sh!==H){R.sw=W;R.sh=H;R.setSize(W,H,false)}cam.aspect=W/H;cam.updateProjectionMatrix();
 /* gemerkte Ansicht wiederherstellen; neu ausrichten nur, wenn sich das Format wirklich ändert (nicht bei der Adressleiste) */
 const a=cur===main&&main.alt;if(a&&gleich(a)){tw=null;cam.position.copy(a.p);ctl.target.copy(a.q);ctl.minDistance=1.5;ctl.maxDistance=a.x;cam.updateMatrixWorld();cur.f={w:W,h:H}}
 else if(cur&&cur.fit&&!(cur.f&&gleich(cur.f))){cur.nah=null;cur.fit(0);cur.f={w:W,h:H}}inv()}
const gleich=a=>a.w===W&&Math.abs(a.h-H)<H*.2;
function mount(h){host=h;h.append(R.domElement);size();const s=h.querySelector('.std');if(s)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(host!==h)return;s.remove();s.width=0}))}
/* Standbild: Es gibt nur eine 3D-Fläche. Verlässt sie einen Platz, bleibt dort das letzte Bild stehen, solange die Ebenen sich bewegen. */
function stand(){if(!host||!cur||!W||!H||host.querySelector('.std'))return;R.render(cur.s,cam);const q=R.domElement,c=document.createElement('canvas');c.className='std';c.width=q.width;c.height=q.height;c.getContext('2d').drawImage(q,0,0);host.append(c)}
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
function updPins(){if(!vbox)return;const inn=view==='i';const l=[];
 for(const o of pins){dirV.copy(cam.position).sub(o.p).normalize();const vis=o.inn?inn:!inn&&o.n.dot(dirV)>.12;let[x,y,z]=place(o.b,o.p);const on=vis&&x>6&&x<W-6&&y>66&&y<H-90&&z<1;o.b.classList.toggle('off',!on);o.b.tabIndex=on?0:-1;if(on)l.push([o,x,y])}
 /* Pins mindestens 27 px auseinander, damit jeder antippbar bleibt */
 for(let n=0;n<4;n++)for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],dx=b[1]-a[1],dy=b[2]-a[2],e=Math.hypot(dx,dy);if(e<27){const f=(27-e)/2,ux=e?dx/e:1,uy=e?dy/e:0;a[1]-=ux*f;a[2]-=uy*f;b[1]+=ux*f;b[2]+=uy*f}}
 for(const[o,x,y]of l)o.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
 /* Namen stehen über und unter dem Fahrzeug, nicht darauf; eine Linie führt zum Punkt */
 let yo=1e9,yu=-1e9;for(let i=0;i<8;i++){vc.set(i&1?vbox.max.x:vbox.min.x,i&2?vbox.max.y:vbox.min.y,i&4?vbox.max.z:vbox.min.z).project(cam);const y=(1-vc.y)/2*H;yo=Math.min(yo,y);yu=Math.max(yu,y)}
 const o0=84,u0=H-(W>900?104:160);yo=Math.max(o0,yo-18);yu=Math.min(u0,yu+18);let ln='';const my=(yo+yu)/2;
 for(const q of l){const o=q[0],d=q[2]-my;if(!o.lg||d*o.lg<-24)o.lg=d<0?-1:1}
 for(const s of[-1,1]){const g=l.filter(q=>q[0].lg===s).sort((a,b)=>a[1]-b[1]),reihen=[];
  const z=g.map(([o,x,y])=>{const w=o.w||(o.w=o.b.lastChild.offsetWidth||o.t.n.length*7.4+18),cx=Math.min(W-w/2-6,Math.max(w/2+6,x));let k=0;while(reihen[k]!==undefined&&reihen[k]>cx-w/2-6)k++;reihen[k]=cx+w/2;return[o,x,y,w,cx,k]}),n=31*(reihen.length-1),basis=s<0?Math.max(yo,o0+n):Math.min(yu,u0-n);
  for(const[o,x,y,w,cx,k]of z){const cy=basis+s*31*k;o.b.classList.remove('nol');o.b.lastChild.style.transform=`translate(${(cx-x-w/2).toFixed(1)}px,${(cy-y-13).toFixed(1)}px)`;ln+=`M${x.toFixed(1)} ${y.toFixed(1)}L${Math.min(cx+w/2-9,Math.max(cx-w/2+9,x)).toFixed(1)} ${(cy-s*12).toFixed(1)}`}}
 lines.setAttribute('d',ln)}
const lsv=document.createElementNS('http://www.w3.org/2000/svg','svg'),lines=document.createElementNS('http://www.w3.org/2000/svg','path');lsv.id='wln';lsv.append(lines);$('#wpins').prepend(lsv);
const vc=new T.Vector3();
const main={s:S1,upd:updPins,fit(d){if(!van)return;const[p,c]=fitCam(vbox,W>H||view==='d'?DIR[view]:[DIR[view][0]*1.35,DIR[view][1]*1.15,DIR[view][2]],{x:.05,t:(W>900?70:66)/H,b:(W>900?96:150)/H});ctl.minDistance=1.5;ctl.maxDistance=p.distanceTo(c)*1.5;fly(p,c,d)}};
function setV(v,d){view=v;main.alt=null;if(!van)return;for(const n of['G_wall','G_wall_klar']){const o=van.getObjectByName(n);if(o)o.visible=v!=='i'}rw.visible=v!=='i';
 /* Ist gerade ein Bauteil offen, gehört ihm die Kamera: dann erst beim Zurückkehren ausrichten */
 if(cur===main)main.fit(d);else main.f=null}
/* Rückwand hinter dem Fahrerhaus, damit man von außen nicht durch den Spalt nach innen sieht */
const rw=new T.Mesh(new T.PlaneGeometry(2.24,2.2),new T.MeshBasicMaterial({color:0x0c0d0f,side:T.DoubleSide}));rw.rotation.y=Math.PI/2;rw.position.set(5.2,1.58,0);
$('#wgl').classList.add('neu');load('womo').then(async s=>{S1.add(s);await R.compileAsync(S1,cam).catch(()=>{});van=s;$('#wgl').classList.remove('neu');s.updateMatrixWorld(true);S1.add(rw);
 vbox=new T.Box3(new T.Vector3(0,0,-1.2),new T.Vector3(7.45,2.85,1.2));$('#wload').hidden=true;setV(view,0)
}).catch(()=>{$('#wload').innerHTML='Das Modell konnte nicht geladen werden.<br>Alle Anleitungen findest du unter „Alle Bauteile“.'});

/* ---------- Bauteil ---------- */
const S2=scene(envT);let det=null,seq=0;
const DD={dusche:[-1.1,.35,.75],heizung:[-.35,.45,1.2],markise:[-.55,.3,1.2],reifen:[.7,.3,1],solar:[.3,.9,1],hubbett:[.4,.4,1.2],toilette:[.75,.55,1.1],kuehlschrank:[-.25,.2,1.2]};
const merk=()=>{if(cur!==main||!van||!host)return;stand();main.alt={p:(tw?tw.p1:cam.position).clone(),q:(tw?tw.q1:ctl.target).clone(),x:ctl.maxDistance,w:W,h:H}};
function detail(t,el){merk();const n=++seq;mount($('#dcv',el));if(det)S2.remove(det);det=null;cur=null;R.clear();const ps=$('#dpts',el);
 $('#dcv',el).classList.add('neu');load(t.id).then(m=>{if(n!==seq)return;$('#dcv',el).classList.remove('neu');det=m;S2.add(m);m.updateMatrixWorld(true);$('.load',el).hidden=true;
  const box=new T.Box3();m.traverse(o=>{if(o.isMesh&&o.name!=='boden')box.expandByObject(o)});const dir=DD[t.id]||[.35,.42,1.2],pt=t.pkt.map((p,i)=>{const b=document.createElement('button');b.className='pt';b.innerHTML=`<i>${i+1}</i>`;b.setAttribute('aria-label',`Punkt ${i+1}: ${p[0]}`);b.onclick=()=>el.pick(i);ps.append(b);return{b,p:P(p.slice(1))}});
  const sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('class','pln');sv.innerHTML=pt.map(()=>'<path/><circle r="3.2"/>').join('');ps.prepend(sv);
  cur={s:S2,box,pt,dir,nah:null,upd(){rand(pt,sv)},
   fit(d){const[p,c]=fitCam(box,dir,{x:Math.max(.06,92/W),t:.05,b:.07});ctl.minDistance=p.distanceTo(c)*.18;ctl.maxDistance=p.distanceTo(c)*1.6;fly(p,c,d)}};
  cur.fit(0);cur.f={w:W,h:H};const e=cam.position.clone(),q=ctl.target.clone();if(!still){cam.position.sub(q).multiplyScalar(1.25).applyAxisAngle(new T.Vector3(0,1,0),-.5).add(q);fly(e,q,900)}
 }).catch(()=>{if(n===seq)$('.load',el).textContent='Das Modell konnte nicht geladen werden. Die Anleitung steht darunter.'})}
/* Zahlen stehen links und rechts neben dem Modell; Punkt und Linie zeigen die Stelle */
const ecke=new T.Vector3();
function rand(pt,sv){const l=[];let x0=1e9,x1=-1e9;for(let i=0;i<8;i++){ecke.set(i&1?cur.box.max.x:cur.box.min.x,i&2?cur.box.max.y:cur.box.min.y,i&4?cur.box.max.z:cur.box.min.z).project(cam);const x=(ecke.x+1)/2*W;x0=Math.min(x0,x);x1=Math.max(x1,x)}
 const nl=Math.max(24,x0-26),nr=Math.min(W-24,x1+26),oben=74,unten=H-(cur.nah?80:26);
 pt.forEach((o,i)=>{v3.copy(o.p).project(cam);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H;o.x=x;o.y=y;o.da=v3.z<1&&x>4&&x<W-4&&y>4&&y<H-4;o.b.style.visibility=o.da?'':'hidden';if(o.da)l.push(o)});
 const m=l.length?l.map(o=>o.x).sort((a,b)=>a-b)[l.length>>1]:0,mitte=(m+(x0+x1)/2)/2;
 /* Seite nur wechseln, wenn der Punkt deutlich hinüberwandert: sonst springen die Zahlen beim Drehen */
 for(const o of l)if(!o.s||(o.x-mitte)*o.s<-24)o.s=o.x<mitte?-1:1;
 for(const s of[-1,1]){const q=l.filter(o=>o.s===s).sort((a,b)=>a.y-b.y),n=q.length;if(!n)continue;const st=Math.min(46,(unten-oben)/Math.max(1,n-1));let y=-1e9;for(const o of q){o.ny=Math.max(o.y,y+st,oben);y=o.ny}
  let z=unten;for(let i=n-1;i>=0;i--){q[i].ny=Math.min(q[i].ny,z);z=q[i].ny-st}
  for(const o of q)o.nx=s<0?nl:nr}
 pt.forEach((o,i)=>{const p=sv.children[i*2],c=sv.children[i*2+1];p.style.display=c.style.display=o.da?'':'none';if(!o.da)return;
  o.b.style.transform=`translate(${o.nx.toFixed(1)}px,${o.ny.toFixed(1)}px)`;const dx=o.x-o.nx,dy=o.y-o.ny,e=Math.hypot(dx,dy)||1,on=o.b.classList.contains('on');
  p.setAttribute('d',e>16?`M${(o.nx+dx/e*12).toFixed(1)} ${(o.ny+dy/e*12).toFixed(1)}L${o.x.toFixed(1)} ${o.y.toFixed(1)}`:'');c.setAttribute('cx',o.x.toFixed(1));c.setAttribute('cy',o.y.toFixed(1));p.classList.toggle('on',on);c.classList.toggle('on',on)})}
function focus(k){if(!cur||!cur.pt)return;
 /* zurück aus der Nahansicht: genau die Ansicht von vorher */
 if(k===null){const n=cur.nah;cur.nah=null;if(n)fly(n[0],n[1],700);else inv();return}
 if(!cur.nah)cur.nah=tw?[tw.p1.clone(),tw.q1.clone()]:[cam.position.clone(),ctl.target.clone()];
 const[f,c]=fitCam(cur.box,cur.dir,{x:.06,t:.05,b:.07}),p=cur.pt[k].p,d=f.distanceTo(c)*.42,D=cur.dir,up=new T.Vector3(0,1,0);
 /* Blickrichtung suchen, aus der nichts vor dem Punkt steht */
 let v=null;for(const[h,w]of[[1,0],[.35,0],[2.2,0],[1,.6],[1,-.6],[.35,.7],[.35,-.7],[2.5,.9],[2.5,-.9]]){const q=new T.Vector3(D[0],D[1]*h,D[2]).applyAxisAngle(up,w).normalize();if(!v)v=q;ray.set(p.clone().addScaledVector(q,.02),q);ray.far=d;if(!ray.intersectObject(det,true).some(i=>i.object.name!=='boden'&&!i.object.material.transparent)){v=q;break}}
 fly(p.clone().addScaledVector(v,d),p.clone(),700)}
const ray=new T.Raycaster();
window.W3={view:v=>setV(v,900),size,detail,focus,
 end(an){seq++;if(an)stand();if(det)S2.remove(det);det=null;cur=null;host=null},
 main(on){if($('#det:not([data-zu])'))return;if(on){cur=main;mount($('#wgl'));}else{merk();cur=null;host=null}}};
/* Wer das Modell während einer Kamerafahrt anfasst, übernimmt sofort */
let gx=null;R.domElement.addEventListener('pointerdown',e=>gx=[e.clientX,e.clientY]);R.domElement.addEventListener('pointermove',e=>{if(tw&&gx&&e.buttons&&Math.hypot(e.clientX-gx[0],e.clientY-gx[1])>4)tw=null});R.domElement.addEventListener('wheel',()=>tw=null,{passive:true});
/* iPhones verwerfen das 3D-Bild manchmal im Hintergrund: danach Licht neu berechnen und zeichnen */
R.domElement.addEventListener('webglcontextrestored',()=>{S2.environment=studio(0);S1.environment=studio(1);inv()});
W3.main(tab==='Womo');if(W3q){W3q();W3q=null}
}
