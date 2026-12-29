/* Womo-App: Zustand und Oberfläche. Gespeichert wird auf dem Gerät, auf Wunsch abgeglichen (sync.js). */
'use strict';
const PFX='womo';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lsOk=true;
const LS={get(k,d){try{const v=localStorage.getItem(PFX+'.'+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem(PFX+'.'+k,JSON.stringify(v));lsOk=true}catch(e){lsOk=false}}};
const nf=new Intl.NumberFormat('de-DE'),df=new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'short',year:'numeric'});
const int=(v,a,b)=>{v=Math.round(+v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):a};
const str=(v,m)=>typeof v==='string'?v.slice(0,m):'';
const normS=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
const IC={b:'<path d="M19 12H5M11.500 5.500L5 12l6.500 6.500"/>',i:'<path d="M12 11v6M12 7.500h.01"/><circle cx="12" cy="12" r="9"/>',r:'<path d="M9 5l7 7-7 7"/>',l:'<path d="M15 5l-7 7 7 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',w:'<path d="M12 9v5M12 17.500h.01M10.300 4L2.800 17.500A2 2 0 0 0 4.500 20.500h15a2 2 0 0 0 1.700-3L13.700 4a2 2 0 0 0-3.400 0z"/>',c:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',p:'<path d="M12 5v14M5 12h14"/>',m:'<path d="M9 4L3 6.500v13.500L9 17.500l6 2.500 6-2.500V4l-6 2.500L9 4zM9 4v13.500M15 6.500V20"/>',s:'<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',t:'<path d="M7 3h10l1 18H6L7 3zM9 8h6M9 12h6"/>',h:'<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const teil=id=>TEILE.find(t=>t.id===id);

/* ---------- Zustand: nur bekannte Felder, begrenzt ---------- */
const ZUL=[['mit','Mitfahrer (ohne Fahrer)','kg'],['wasser','Frischwasser über 20 l','l'],['gas','Zweite Gasflasche','kg'],['rad','Fahrräder in der Garage','kg'],['gep','Kleidung und Ausrüstung','kg'],['vor','Lebensmittel und Getränke','kg'],['extra','Nachgerüstet: Markise, Solar, Batterie','kg']];
const FRIST=[['hu','Hauptuntersuchung (HU)','Über 3,5 t ab dem 7. Jahr jährlich'],['gasp','Gasprüfung G 607','Alle 2 Jahre Pflicht'],['schl','Gasschlauch und Regler tauschen','10 Jahre ab Herstelldatum'],['dicht','Dichtigkeitsprüfung Aufbau','Meist jährlich, Bedingung der Garantie'],['rei','Reifen tauschen','Spätestens nach 8 Jahren'],['serv','Ford-Service','Nach Serviceheft']];
const okId=k=>/^[a-z0-9_]{1,30}$/i.test(k)&&!/^__|^constructor$|^prototype$/.test(k);
function cleanPt(p){if(!Array.isArray(p))return null;const a=+p[1],o=+p[2];return Number.isFinite(a)&&Number.isFinite(o)&&a>=30&&a<=72&&o>=-12&&o<=32?[str(p[0],60),a,o]:null}
function cleanS(s){
 const o={v:1,cl:'abfahrt',hak:{},eig:{},aus:{},notiz:{},fav:{},pl:{},frist:{},zul:{},fz:{zgg:4100,leer:0},start:null,reise:{pts:[],l:[],km:{}}};
 if(!s||typeof s!=='object'||Array.isArray(s))s={};const ob=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 if(CHECK[s.cl])o.cl=s.cl;
 for(const l in CHECK){o.hak[l]={};for(const k of Object.keys(ob(ob(s.hak)[l])).slice(0,400))if(okId(k))o.hak[l][k]=1}
 for(const[k,x]of Object.entries(ob(s.eig)).slice(0,300))if(okId(k)&&x&&CHECK[x.l]&&str(x.t,120).trim())o.eig[k]={l:x.l,t:str(x.t,120)};
 for(const k of Object.keys(ob(s.aus)).slice(0,300))if(okId(k))o.aus[k]=1;
 for(const t of TEILE){const n=str(ob(s.notiz)[t.id],1000);if(n)o.notiz[t.id]=n}
 for(const[k,x]of Object.entries(ob(s.fav)).slice(0,500))if(/^[A-Z]{2}\|.{1,80}$/.test(k))o.fav[k]=str(x&&x.no,500)?{no:str(x.no,500)}:{};
 for(const[k,x]of Object.entries(ob(s.pl)).slice(0,1000))if(okId(k)&&x&&str(x.n,80).trim())o.pl[k]={n:str(x.n,80),l:LAND[x.l]?x.l:'DE',o:str(x.o,80),no:str(x.no,500),st:int(x.st,0,5)};
 for(const f of FRIST){const d=str(ob(s.frist)[f[0]],10);if(/^\d{4}-\d\d-\d\d$/.test(d))o.frist[f[0]]=d}
 for(const z of ZUL)o.zul[z[0]]=int(ob(s.zul)[z[0]],0,1500);
 o.fz.zgg=int(ob(s.fz).zgg||4100,2000,7500);o.fz.leer=int(ob(s.fz).leer,0,7500);
 o.start=cleanPt(s.start);const r=ob(s.reise);
 o.reise.pts=(Array.isArray(r.pts)?r.pts:[]).slice(0,15).map(cleanPt).filter(Boolean);
 o.reise.l=[...new Set((Array.isArray(r.l)?r.l:[]).filter(c=>LAND[c]))];
 for(const c in LAND){const k=int(ob(r.km)[c],0,9999);if(k)o.reise.km[c]=k}
 return o;
}
let S=cleanS(LS.get('state',{}));
function save(){LS.set('state',S);head();Sync.melde();if(lsOk)save.w=0;else if(!save.w){save.w=1;toast('Speichern klappt gerade nicht. Kopiere die Sicherung unter Optionen.')}}
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- Toast ---------- */
let tt;function toast(m){toastAct(m)}
function toastAct(m,b,fn){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${b?`<button>${esc(b)}</button>`:''}`;if(b)$('button',t).onclick=()=>{t.classList.remove('on');fn()};const zu=()=>{t.classList.remove('on');document.body.classList.remove('tst')};t.classList.add('on');document.body.classList.add('tst');t.onclick=zu;clearTimeout(tt);tt=setTimeout(zu,b?7000:3200)}
/* nimmt nur die eigene Änderung zurück: Was inzwischen von einem anderen Gerät kam, bleibt */
function undo(m,fn){const v=Sync.flach(S);fn();S=cleanS(S);const n=Sync.flach(S);save();draw();toastAct(m,'Rückgängig',()=>{const f=Sync.flach(S),cl=S.cl;for(const k of Object.keys({...v,...n}))if(v[k]!==n[k])v[k]===undefined?delete f[k]:f[k]=v[k];S=cleanS(Sync.tief(f));S.cl=cl;save();draw()})}
function hold(b,fn){let t;const up=()=>{clearTimeout(t);b.classList.remove('down')};
 b.addEventListener('pointerdown',()=>{b.classList.add('down');t=setTimeout(()=>{up();fn()},1000)});
 ['pointerup','pointerleave','pointercancel'].forEach(e=>b.addEventListener(e,up));
 b.addEventListener('click',e=>{if(e.detail===0)fn();else toast('Eine Sekunde gedrückt halten')})}

/* ---------- Bewegung: Feder ohne Nachschwingen, jederzeit greifbar ----------
   Die Kurve wird vorab berechnet und läuft im Browser selbst, damit sie auch beim Laden der Modelle nicht ruckelt. */
const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const setP=(el,a,p)=>{el.style.transform=p?`translate${a}(${p.toFixed(1)}px)`:''};
function halt(el){const f=el.fd;if(!f)return null;el.fd=null;const t=(f.a.currentTime||0)/1000,p=f.f(t),v=(f.f(t+.001)-p)*1000;f.a.cancel();setP(el,f.x,p);return{p,v}}
function feder(el,x,von,nach,v,fertig){halt(el);setP(el,x,nach);
 if(ruhig.matches){const a=el.animate(nach?[{opacity:1},{opacity:0}]:[{opacity:von?0:1},{opacity:1}],{duration:160});a.onfinish=()=>fertig&&fertig();if(nach)setP(el,x,von);return}
 const w=17,d=von-nach,f=t=>nach+(d+(v+w*d)*t)*Math.exp(-w*t),T=.46,k=[];for(let i=0;i<=30;i++)k.push({transform:`translate${x}(${(i<30?f(T*i/30):nach).toFixed(1)}px)`});
 const a=el.animate(k,{duration:T*1000});el.fd={a,f,x};a.onfinish=()=>{el.fd=null;fertig&&fertig()}}
const gummi=(p,m)=>p*m*.55/(m+.55*p),ziel=(p,v)=>p+v/1000*.998/.002;
/* Ziehen mit einem Finger. o: darf(e) → Daten oder null, richtung(dx,dy) → true/false/undefined, zieh(d), ende(d,v), vorab(dx,dy) sperrt das Scrollen sofort */
function zug(el,o){let g=null;
 const zieh=e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y,weg=Math.hypot(dx,dy);
  if(!g.an){if(weg>=4&&o.vorab&&o.vorab(dx,dy,g.dat)&&e.cancelable)e.preventDefault();if(weg<10)return;if(!e.cancelable||!o.richtung(dx,dy,g.dat)){g=null;return}g.an=1;g.x=t.clientX;g.y=t.clientY;o.los&&o.los(g.dat)}
  if(e.cancelable)e.preventDefault();g.d=o.quer?t.clientX-g.x:t.clientY-g.y;g.l.push([e.timeStamp,g.d]);while(g.l.length>2&&e.timeStamp-g.l[0][0]>90)g.l.shift();o.zieh(g.d,g.dat)};
 const aus=e=>{if(!g)return;const q=g;g=null;if(!q.an)return;const ab=e.type!=='touchend',a=q.l[0],b=q.l.at(-1),v=!ab&&a&&b[0]>a[0]&&e.timeStamp-b[0]<80?(b[1]-a[1])/(b[0]-a[0])*1000:0;o.ende(q.d,v,q.dat,ab)};
 /* Wird mitten im Ziehen neu gezeichnet, ist das berührte Element abgelöst und meldet nur noch selbst */
 const lose=fn=>e=>{if(!e.currentTarget.isConnected)fn(e)};
 el.addEventListener('touchstart',e=>{if(g){const q=g;g=null;q.an&&o.ende(q.d,0,q.dat,true)}if(e.touches.length>1)return;const t=e.touches[0],dat=o.darf(e,t);if(!dat)return;g={x:t.clientX,y:t.clientY,an:dat.greift,d:0,l:[],dat};
  const z=e.target,m=lose(zieh),a=lose(aus),w=()=>{z.removeEventListener('touchmove',m);for(const k of['touchend','touchcancel']){z.removeEventListener(k,a);z.removeEventListener(k,w)}};z.addEventListener('touchmove',m,{passive:false});for(const k of['touchend','touchcancel']){z.addEventListener(k,a);z.addEventListener(k,w)}},{passive:true});
 el.addEventListener('touchmove',zieh,{passive:false});el.addEventListener('touchend',aus);el.addEventListener('touchcancel',aus)}

/* ---------- Ebenen und Blätter ---------- */
const stage=$('#stage'),layers=[];let sheet=null;
/* Was unter einer Ebene liegt, nimmt keine Tipps an: sonst öffnet ein Doppeltipp alles zweimal */
function decken(){for(const k in V)V[k].inert=layers.length>0;layers.forEach((L,i)=>L.el.inert=i<layers.length-1)}
/* Ebenen kommen von rechts und gehen nach rechts; v = Tempo des Fingers */
function raus(el,v=0){el.inert=true;el.dataset.zu=1;const h=halt(el),p=h?h.p:el.zugP||0;feder(el,'X',p,stage.clientWidth+30,v||(h?h.v:0),()=>el.remove())}
function openLayer(title,sub,render){
 const el=document.createElement('section');el.className='layer';stage.append(el);
 const L={el,close:(an,v)=>an?raus(el,v):el.remove(),draw(){const y=el.scrollTop;el.innerHTML=`<div class="lh"><button class="ib sq" data-back aria-label="Zurück">${ic('b')}</button><h2>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h2></div><div class="in" style="max-width:760px;margin:0 auto"></div>`;render($('.in',el),L);el.scrollTop=y}};
 layers.push(L);decken();L.draw();feder(el,'X',stage.clientWidth,0,0);return L}
function openSheet(title,html,init){
 const vor=document.activeElement;closeSheet(true);$$('.sh').forEach(x=>x.remove());const el=document.createElement('div');el.className='sh';el.vor=vor;
 el.innerHTML=`<div class="pn" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="ib sq xb" data-x aria-label="Schließen">${ic('x')}</button></div>${html}</div>`;
 el.addEventListener('click',e=>{if(e.target.closest('[data-x]'))closeSheet();else if(e.target===el&&performance.now()-auf>300&&!offenes())closeSheet()});
 /* Blätter mit Speichern-Knopf: Getipptes geht nur über × verloren, nie durch eine Geste */
 const auf=performance.now(),roh=e=>{if($('#eK,#epO,#bO,#ghGo',el)&&(e.type==='input'||e.target.closest('#eS')))el.roh=1};el.addEventListener('input',roh);el.addEventListener('click',roh);
 document.body.append(el);sheet=el;const pn=$('.pn',el),w0=innerHeight-pn.getBoundingClientRect().top+8;el.weit=w0;feder(pn,'Y',w0,0,0);el.classList.add('on');GRUND.forEach(x=>x.inert=true);pn.focus({preventScroll:true});
 /* nach unten ziehen schließt; auch mitten in der Bewegung greifbar */
 const zeig=y=>{if(sheet!==el)return;el.zugP=y<0?-gummi(-y,300):y;setP(pn,'Y',el.zugP);el.classList.add('zieht');el.style.setProperty('--o',Math.max(0,1-Math.max(0,y)/pn.offsetHeight*.8))};
 zug(pn,{darf:e=>{if(e.target.closest('textarea'))return null;const kopf=!!e.target.closest('.hd'),lauf=!e.target.closest('button')&&halt(pn);el.zugP=lauf?lauf.p:0;return{kopf,greift:lauf?1:0,p0:lauf?lauf.p:0,oben:kopf||pn.scrollTop<=0}},
  vorab:(dx,dy,d)=>d.kopf||d.oben&&dy>0,richtung:(dx,dy,d)=>Math.abs(dy)>Math.abs(dx)&&(d.kopf||d.oben&&dy>0),zieh:(y,d)=>zeig(d.p0+y),
  ende:(y,v,d,ab)=>{if(sheet!==el)return;const p=el.zugP||0;if(!ab&&y>0&&ziel(p,v)>Math.min(240,pn.offsetHeight/2)&&v>-50&&!offenes()){closeSheet(false,v)}else{el.classList.remove('zieht');el.style.removeProperty('--o');el.zugP=0;feder(pn,'Y',p,0,v)}}});
 init&&init(el);return el}
const offenes=()=>{if(!sheet||!sheet.roh)return false;toast('Noch nicht gespeichert. Speichern oder mit × verwerfen.');return true};
const GRUND=[$('header.top'),stage,$('#nav')];
function closeSheet(now,v=0){const e=sheet;if(!e)return;sheet=null;e.inert=true;e.addEventListener('click',x=>x.stopImmediatePropagation(),true);GRUND.forEach(x=>x.inert=false);if(e.vor&&e.vor.isConnected)e.vor.focus({preventScroll:true});if(now){e.remove();return}
 const pn=$('.pn',e),h=halt(pn);e.classList.remove('zieht');e.offsetWidth;e.style.removeProperty('--o');e.classList.remove('on');feder(pn,'Y',h?h.p:e.zugP||0,e.weit,v||(h?h.v:0),()=>e.remove())}
function goBack(v){if(sheet){offenes()||closeSheet();return true}const N=layers.at(-1);if(N&&N.nah&&N.nah())return true;const L=layers.pop();if(L){decken();layers.length?layers.at(-1).draw&&layers.at(-1).draw():draw();L.close(1,v);return true}return false}
function closeAll(){closeSheet(true);while(layers.length)layers.pop().close();decken()}
document.addEventListener('click',e=>{if(e.target.closest('[data-back]'))goBack()});
addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
/* Vom linken Rand wischen: Die Ebene folgt dem Finger und gibt den Blick auf das Darunter frei */
const RAND=22;
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientX<RAND&&layers.length&&e.target.tagName==='CANVAS')e.stopPropagation()},true);
zug(document,{quer:1,darf:(e,t)=>{if(t.clientX>=RAND||!sheet&&!layers.length)return null;const L=layers.at(-1);if(sheet)return{};const h=halt(L.el);L.el.zugP=h?h.p:0;return{L,greift:h?1:0,p0:h?h.p:0,nah:L.istNah&&L.istNah()}},
 richtung:(dx,dy)=>dx>0&&dx>Math.abs(dy),
 zieh:(x,d)=>{if(!d.L||layers.at(-1)!==d.L)return;const p=d.p0+x;d.L.el.zugP=p<0?0:d.nah?gummi(p,120):p;setP(d.L.el,'X',d.L.el.zugP)},
 ende:(x,v,d,ab)=>{const W=stage.clientWidth,ja=!ab&&x>0&&v>-50&&ziel((d.p0||0)+x,v)>W/2;if(!d.L){if(ja)goBack();return}if(layers.at(-1)!==d.L)return;const el=d.L.el,p=el.zugP||0;if(ja){if(d.nah){goBack();feder(el,'X',p,0,0);el.zugP=0}else goBack(v)}else{el.zugP=0;feder(el,'X',p,0,v)}}});

/* ---------- Tabs ---------- */
let tab='Womo';const V={Abf:vAbf,Rou:vRou,Womo:vWomo,Pla:vPla,Opt:vOpt};
function glide(){const i=$('#tbi');i.style.opacity=tab==='Womo'?0:1;i.style.setProperty('--i',Object.keys(V).indexOf(tab))}
/* erneut auf den aktiven Tab: eine Stufe zurück, sonst nach oben */
function go(t){const same=t===tab;if(same&&(sheet||layers.length)){goBack();return}closeAll();tab=t;for(const k in V)V[k].hidden=k!==t;$$('.tb').forEach(b=>b.dataset.t===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(same)V[t].scrollTop=0;draw();glide();window.W3&&W3.main(t==='Womo')}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('.tb');if(b)go(b.dataset.t)});
const DR={Abf:()=>dAbf(),Rou:()=>dRou(),Womo:()=>dWomo(),Pla:()=>dPla(),Opt:()=>dOpt()};
function draw(){DR[tab]();head();layers.length&&layers.at(-1).draw&&layers.at(-1).draw()}

/* ---------- Kopf ---------- */
function items(l){const g=CHECK[l].g.map(x=>[x[0],x[1]]);
 if(l==='reise'&&S.reise.l.length){const e=[];for(const c of S.reise.l)LAND[c].ck.forEach((k,i)=>e.push([`l_${c}_${i}`,`${LAND[c].n}: ${k[0]}`,k[1],null,1]));if(e.length)g.unshift(['Für deine Länder',e])}
 const own=Object.entries(S.eig).filter(x=>x[1].l===l).map(([k,x])=>[k,x.t,'',null,0,1]);if(own.length)g.push(['Eigene Punkte',own]);
 return g.map(([n,a])=>[n,a.filter(i=>!S.aus[i[0]])]).filter(x=>x[1].length)}
function stand(l){const a=items(l).flatMap(x=>x[1]);return[a.filter(i=>S.hak[l][i[0]]).length,a.length]}
function rest(){if(!S.fz.leer)return null;return S.fz.zgg-S.fz.leer-Object.values(S.zul).reduce((a,b)=>a+b,0)}
function tage(d){const h=new Date();h.setHours(0,0,0,0);return Math.round((new Date(d+'T00:00')-h)/864e5)}
const inT=n=>n<0?`${-n} Tage drüber`:n===0?'heute':n===1?'morgen':n<60?`in ${n} Tagen`:`in ${Math.round(n/30.4)} Monaten`;
function maut(){let s=0;for(const c of S.reise.l)s+=(S.reise.km[c]||0)*LAND[c].r/100;return s}
function head(){
 const[a,b]=stand(S.cl);$('#pbN').textContent=CHECK[S.cl].n;$('#pbT').textContent=`${a} von ${b}`;$('#pbP').textContent=(b?Math.round(100*a/b):0)+' %';$('#pbI').style.setProperty('--p',(b?100*a/b:0)+'%');$('.pbx').classList.toggle('full',a===b&&b>0);
 const r=rest(),g=$('#tGewV');$('#tGew small').textContent=r===null?'Gesamtgewicht':r<0?'Überladen um':'Zuladung frei';g.textContent=nf.format(r===null?S.fz.zgg:Math.abs(r))+' kg';g.className='num '+(r===null?'':r<0?'bad':'good');
 const f=Object.entries(S.frist).map(([k,d])=>[FRIST.find(x=>x[0]===k),tage(d)]).sort((x,y)=>x[1]-y[1])[0];
 $('#tFriK').textContent=f?({hu:'HU',gasp:'Gasprüfung',schl:'Gasschlauch',dicht:'Dichtigkeit',rei:'Reifen',serv:'Service'})[f[0][0]]:'Nächste Frist';const e=$('#tFriV');e.textContent=f?inT(f[1]):'Eintragen';e.className=f&&f[1]<30?'bad':'';
 const L=S.reise.l,m=maut();$('#tReiK').textContent=L.length?`${L.length} ${L.length===1?'Land':'Länder'}${m?', Maut':''}`:'Reise';$('#tReiV').textContent=L.length?(m?`≈ ${nf.format(Math.round(m))} €`:L.join(' · ')):'Planen'}
$('#pbx').onclick=()=>go('Abf');$('#tGew').onclick=()=>shGew();$('#tFri').onclick=()=>shFrist();
$('#tRei').onclick=()=>{rTab='reise';go('Rou')};
const seg=(o,v)=>`<div class="seg" role="group">${o.map(([k,n])=>`<button data-s="${k}" aria-pressed="${k===v}">${n}</button>`).join('')}</div>`;
const onSeg=(r,fn)=>$$('.seg button',r).forEach(b=>b.onclick=()=>fn(b.dataset.s));
const warn=t=>`<div class="warn">${ic('w')}<div>${esc(t)}</div></div>`;
const ext=(u,t,c='ib')=>`<a class="${c}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;

/* ---------- Abfahrt ---------- */
function dAbf(){
 const l=S.cl,g=items(l),[a,b]=stand(l);
 vAbf.innerHTML=`<div class="in breit">${seg(Object.entries(CHECK).map(([k,c])=>[k,c.n]),l)}
 ${a===b&&b?`<div class="box pad done" style="margin-top:12px"><b>Alles erledigt.</b><div class="hint">${l==='abfahrt'?'Gute Fahrt. Nach 20 km kurz anhalten und Klappen und Reifen ansehen.':'Diese Liste ist fertig.'}</div></div>`:''}
 <div class="two">${g.map(([n,i])=>`<div><h3 class="g">${esc(n)}<span class="num">${i.filter(x=>S.hak[l][x[0]]).length} von ${i.length}</span></h3><div class="box">${i.map(x=>`<div class="ck${S.hak[l][x[0]]?' on':''}"><button class="m" data-h="${x[0]}" role="checkbox" aria-checked="${!!S.hak[l][x[0]]}"><span class="bx">${ic('c')}</span><span><b>${esc(x[1])}${x[4]&&!S.hak[l][x[0]]?'&nbsp;<span class="imp" aria-label="wichtig">!</span>':''}</b>${x[2]&&!S.hak[l][x[0]]?`<small>${esc(x[2])}</small>`:''}</span></button><button class="go" data-i="${x[0]}" aria-label="Mehr zu: ${esc(x[1])}">${ic(x[3]?'r':'i')}</button></div>`).join('')}</div></div>`).join('')}</div>
 <div class="btns"><button class="ib" id="abN">${ic('p')}Eigener Punkt</button><button class="ib" id="abR">Neu beginnen</button></div>
 ${Object.keys(S.aus).length?`<button class="ib w" id="abA" style="margin-top:8px">Ausgeblendete zeigen (${Object.keys(S.aus).length})</button>`:''}</div>`;
 onSeg(vAbf,s=>{S.cl=s;save();dAbf();vAbf.scrollTop=0});
 $$('[data-h]',vAbf).forEach(x=>x.onclick=()=>{const k=x.dataset.h;S.hak[l][k]?delete S.hak[l][k]:S.hak[l][k]=1;save();const y=vAbf.scrollTop;dAbf();vAbf.scrollTop=y;const n=$(`[data-h="${k}"]`,vAbf);n.focus({preventScroll:true});if(S.hak[l][k])n.parentNode.classList.add('neu')});
 $$('[data-i]',vAbf).forEach(x=>x.onclick=()=>{const it=g.flatMap(q=>q[1]).find(q=>q[0]===x.dataset.i);it[3]?openDet(it[3]):shPunkt(it)});
 $('#abR').onclick=()=>undo('Liste zurückgesetzt',()=>{S.hak[l]={}});
 $('#abN').onclick=()=>openSheet('Eigener Punkt',`<label class="f" for="epT">Was willst du prüfen?</label><input id="epT" maxlength="120" autocomplete="off" placeholder="z. B. Hundenapf ausgeleert"><p class="hint" style="margin-top:8px">Kommt auf die Liste „${CHECK[l].n}“.</p><button class="ib acc w" id="epO" style="margin-top:12px">Hinzufügen</button>`,r=>{const f=()=>{const t=$('#epT').value.trim();if(!t){$('#epT').focus();return}S.eig[uid()]={l,t};save();closeSheet();dAbf()};$('#epO').onclick=f;$('#epT').onkeydown=e=>{if(e.key==='Enter')f()};$('#epT').focus({preventScroll:true})});
 const A=$('#abA');if(A)A.onclick=()=>undo('Wieder sichtbar',()=>{S.aus={}})}
function shPunkt(it){openSheet(it[1],`${it[2]?`<p class="hint" style="font-size:15px;color:var(--ink)">${esc(it[2])}</p>`:''}<button class="ib red w hold" id="phX" style="margin-top:14px"><span>${it[5]?'Halten zum Löschen':'Halten zum Ausblenden'}</span></button>${it[5]?'':'<p class="hint" style="margin-top:8px">Ausblenden, wenn der Punkt bei deinem Fahrzeug nicht zutrifft.</p>'}`,()=>hold($('#phX'),()=>{closeSheet();undo(it[5]?'Punkt gelöscht':'Punkt ausgeblendet',()=>{it[5]?delete S.eig[it[0]]:S.aus[it[0]]=1})}))}

/* ---------- Karte (offline) ---------- */
let GEO=null,geoP=null;
function geo(){return geoP||(geoP=fetch('laender.json').then(r=>r.json()).then(j=>GEO=j).catch(()=>{geoP=null}))}
const my=a=>Math.log(Math.tan(Math.PI/4+a*Math.PI/360))*180/Math.PI;
function karte(pts,codes,asp=innerWidth>=900?.42:.72){
 if(!GEO)return'<div class="map" style="aspect-ratio:1.4"></div>';
 let X=pts.map(p=>p[2]),Y=pts.map(p=>my(p[1]));if(!X.length){X=[-9,24];Y=[my(38),my(61)]}
 let x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);const cx=(x0+x1)/2,cy=(y0+y1)/2;
 let w=Math.max(x1-x0,2.4)*1.35,h=Math.max(y1-y0,1.7)*1.4;if(h/w<asp)h=w*asp;else w=h/asp;x0=cx-w/2;y1=cy+h/2;
 const px=o=>(o-x0)/w*1000,py=a=>(y1-my(a))/h*1000*asp,H=1000*asp;
 let s='';for(const c in GEO)for(const r of GEO[c]){let d='',mn=1e9,mx=-1e9,ny=1e9,xy=-1e9;for(let i=0;i<r.length;i+=2){const a=px(r[i]),b=py(r[i+1]);if(a<mn)mn=a;if(a>mx)mx=a;if(b<ny)ny=b;if(b>xy)xy=b;d+=(i?'L':'M')+a.toFixed(1)+' '+b.toFixed(1)}if(mx<0||mn>1000||xy<0||ny>H)continue;s+=`<path class="l${codes.includes(c)?' on':''}" d="${d}Z"/>`}
 const P=pts.map(p=>[px(p[2]),py(p[1]),p[0]]),lb=[];
 for(const p of P){let up=true;for(const q of lb)if(Math.abs(q[0]-p[0])<190&&Math.abs(q[1]-p[1])<70)up=!q[2];lb.push([p[0],p[1],up])}
 /* Namen am Rand so weit einrücken, dass sie ganz lesbar bleiben */
 const br=Math.min(760,innerWidth-24),rand=p=>{const h=(p[2].length*3.7+10)/br*100;return Math.min(100-h,Math.max(h,p[0]/10))};
 return`<div class="map"><svg viewBox="0 0 1000 ${H}" role="img" aria-label="Karte der Strecke">${s}<polyline points="${P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/></svg>${P.map((p,i)=>`<i class="dot" style="left:${p[0]/10}%;top:${100*p[1]/H}%"></i><span class="lb" style="left:${rand(p)}%;top:${100*p[1]/H}%;${lb[i][2]?'':'transform:translate(-50%,45%)'}">${esc(p[2])}</span>`).join('')}</div>`}
function inPoly(o,a,r){let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>a)!==(r[j+1]>a)&&o<(r[j]-r[i])*(a-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c}
function landAn(a,o){for(const c in GEO)for(const r of GEO[c])if(inPoly(o,a,r))return c;return null}
function laender(pts){if(!GEO||!pts.length)return[];const n={},ord=[];const add=(a,o)=>{const c=landAn(a,o);if(c&&LAND[c]){if(!n[c]){n[c]=0;ord.push(c)}n[c]++}};
 pts.forEach((p,i)=>{add(p[1],p[2]);const c=landAn(p[1],p[2]);if(c&&LAND[c])n[c]+=5;const q=pts[i+1];if(q)for(let k=1;k<40;k++)add(p[1]+(q[1]-p[1])*k/40,p[2]+(q[2]-p[2])*k/40)});return ord.filter(c=>n[c]>1)}
/* neue Länderliste: Strecke neu bestimmen, von Hand an- und abgewählte Länder behalten */
function abgleichL(vor){const a=laender(vor),b=laender(S.reise.pts),l=S.reise.l;return[...b.filter(c=>l.includes(c)||!a.includes(c)),...l.filter(c=>!a.includes(c)&&!b.includes(c))]}
async function laenderNeu(vor){save();draw();await geo();if(!GEO){toast('Länder konnten nicht erkannt werden. Wähle sie von Hand.');return}S.reise.l=abgleichL(vor);save();draw()}
const lkwUrl=p=>'https://valhalla.openstreetmap.de/directions?profile=truck&wps='+p.map(x=>x[2]+','+x[1]).join(',');
const gUrl=(p,o)=>{const q=x=>encodeURIComponent(x[1]+','+x[2]);return`https://www.google.com/maps/dir/?api=1&travelmode=driving${o?'&origin='+q(p[0]):''}&destination=${q(p.at(-1))}`+(()=>{const m=p.slice(o?1:0,-1).slice(0,9);return m.length?'&waypoints='+m.map(q).join('%7C'):''})()};
const mitStart=p=>S.start?[S.start,...p]:p;
function lkwBox(p,o){return`<div class="btns">${ext(lkwUrl(p),ic('m')+'Lkw-Route','ib acc')}${ext(gUrl(p,o),'Google Maps')}</div>
 <details><summary>So nutzt du die Lkw-Route</summary><div><p class="hint">Der Knopf öffnet den freien Lkw-Router von OpenStreetMap mit allen Wegpunkten. Er kennt Gewichts-, Höhen- und Breitensperren. Trage dort unter „Advanced settings“ deine Werte ein:</p><div class="box" style="margin-top:8px">${[['Weight',(S.fz.zgg/1000).toLocaleString('de-DE')+' t'],['Height','2,85 m'],['Width','2,35 m'],['Length','7,45 m'],['Axle load','2,5 t'],['Top speed','90 km/h']].map(x=>`<div class="kv"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div><p class="hint" style="margin-top:10px">Ohne diese Werte rechnet er mit einem 21-Tonner. Google Maps kennt dein Gewicht gar nicht. Schilder vor Ort gelten immer.</p></div></details>`}

/* ---------- Routen ---------- */
let rTab='ideen';
function dRou(){
 if(!GEO)geo().then(()=>{if(tab==='Rou')draw()});
 vRou.innerHTML=`<div class="in">${seg([['ideen','Vorschläge'],['reise','Meine Reise'],['regeln','Regeln 4,1 t']],rTab)}<div id="rIn"></div></div>`;
 onSeg(vRou,s=>{rTab=s;dRou();vRou.scrollTop=0});const r=$('#rIn');
 if(rTab==='ideen'){
  r.innerHTML=`<p class="hint" style="margin:12px 2px">Strecken über Hauptachsen, die mit 4,1 t gut zu fahren sind. Die Linie auf der Karte verbindet nur die Wegpunkte.</p><div class="box">${ROUTE.map(x=>{const km=x.l.filter(c=>LAND[c].r||LAND[c].fix);return`<button class="li" data-r="${x.id}"><span class="t"><b>${esc(x.n)}</b><small>${esc(x.l.map(c=>LAND[c].n).join(', '))}${km.length?'':' · mautfrei'}</small></span>${ic('r')}</button>`}).join('')}</div>`;
  $$('[data-r]',r).forEach(b=>b.onclick=()=>openRoute(b.dataset.r))
 }else if(rTab==='reise')dReise(r);
 else{r.innerHTML=`<div class="box pad" style="margin-top:12px"><b style="font-weight:700">Was über 3,5 t anders ist</b><ul class="bul" style="margin-top:6px"><li>Führerschein C1 oder alte Klasse 3 für jeden Fahrer.</li><li>Fast überall Gerät statt Vignette: GO-Box, DarsGo, Via-App.</li><li>Lkw-Durchfahrtsverbot (roter Ring, Lkw-Symbol) gilt auch für dich.</li><li>Schild „3,5 t“ meint das zulässige Gewicht, nicht das gewogene.</li><li>Viele Parkplätze und Stellplätze enden bei 3,5 t.</li></ul></div><h3 class="g">Tempo, Maut und Regeln je Land</h3><div class="box">${Object.entries(LAND).map(([c,x])=>`<button class="li" data-l="${c}"><span class="t"><b>${esc(x.n)}</b><small>${esc(kurzM(c))}</small></span><span class="r num">${x.t[3]} km/h</span>${ic('r')}</button>`).join('')}</div><p class="hint" style="margin:8px 2px">Rechts steht das Tempolimit auf der Autobahn.</p>`;$$('[data-l]',r).forEach(b=>b.onclick=()=>openLand(b.dataset.l))}}
const kurzM=c=>LAND[c].fix?'Abgabe '+LAND[c].fix:LAND[c].r?`Maut rund ${nf.format(Math.round(LAND[c].r))} € je 100 km`:({DK:'Nur die Brücken kosten',SE:'Nur City-Maut',NO:'AutoPASS nötig'})[c]||'Keine Streckenmaut';
function openRoute(id){const x=ROUTE.find(q=>q.id===id);openLayer(x.n,x.w,r=>{
 const p=mitStart(x.p);r.innerHTML=`${karte(x.p,x.l)}${lkwBox(p,!!S.start)}
 <h3 class="g">Darauf achten</h3><div class="box pad"><ul class="bul">${x.f.map(f=>`<li>${esc(f)}</li>`).join('')}</ul></div>
 <h3 class="g">Maut und Regeln</h3><div class="box">${x.l.map(c=>`<button class="li" data-l="${c}"><span class="t"><b>${LAND[c].n}</b><small>${esc(kurzM(c))}</small></span>${ic('r')}</button>`).join('')}</div>
 <button class="ib w" id="rUe" style="margin-top:12px">Als meine Reise übernehmen</button>`;
 $$('[data-l]',r).forEach(b=>b.onclick=()=>openLand(b.dataset.l));
 $('#rUe').onclick=()=>{closeAll();rTab='reise';undo('Reise übernommen',()=>{S.reise={pts:p.map(q=>[...q]),l:[...x.l],km:{}}});vRou.scrollTop=0}})}
function dReise(r){
 const R=S.reise,m=maut();
 r.innerHTML=`${R.pts.length?`<div style="margin-top:12px">${karte(R.pts,R.l)}</div>`:''}
 <h3 class="g">Wegpunkte${R.pts.length?'<span>In dieser Reihenfolge</span>':''}</h3>
 <div class="box">${R.pts.map((p,i)=>`<div class="li"><span class="t"><b>${esc(p[0])}</b></span>${i?`<button class="ib sq" data-up="${i}" aria-label="${esc(p[0])} nach oben"><svg class="i" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>`:''}<button class="ib sq" data-rm="${i}" aria-label="${esc(p[0])} entfernen">${ic('x')}</button></div>`).join('')||'<div class="empty"><b>Noch keine Reise</b>Füge Start und Ziel hinzu. Die App zeigt dann Maut, Regeln und Pflichten für jedes Land.</div>'}</div>
 <button class="ib ${R.pts.length<2?'acc':''} w" id="rA" style="margin-top:8px">${ic('p')}Ort hinzufügen</button>
 ${R.pts.length>1?lkwBox(R.pts,1):''}
 <h3 class="g">Länder auf der Strecke</h3><p class="hint" style="margin:-2px 0 8px">Aus der Luftlinie geschätzt. Bitte anpassen, wenn du anders fährst.</p>
 <div class="chips">${Object.entries(LAND).map(([c,x])=>`<button class="chip" data-c="${c}" aria-pressed="${R.l.includes(c)}">${x.n}</button>`).join('')}</div>
 ${R.l.length?`<h3 class="g">Maut und Regeln</h3><div class="box">${R.l.map(c=>`<button class="li" data-l="${c}"><span class="t"><b>${LAND[c].n}</b><small>${esc(kurzM(c))}</small></span>${ic('r')}</button>`).join('')}</div>`:''}
 ${R.l.some(c=>LAND[c].r)?`<h3 class="g">Maut schätzen</h3><div class="box pad">${R.l.filter(c=>LAND[c].r).map(c=>`<label class="f" for="km${c}" style="margin-top:${c===R.l.filter(q=>LAND[q].r)[0]?0:12}px">${LAND[c].n}: Autobahn-km, hin und zurück</label><input id="km${c}" data-km="${c}" inputmode="numeric" maxlength="4" value="${R.km[c]||''}" placeholder="0">`).join('')}<div class="kv" style="padding:14px 0 4px;font-size:16px"><span>Ungefähr</span><b class="num" id="mS" style="font-weight:700">${nf.format(Math.round(m))} €</b></div><p class="hint">Ohne Tunnel, Pässe, Brücken und Schweizer Abgabe.</p></div>`:''}
 ${R.pts.length||R.l.length?'<button class="ib w" id="rX" style="margin-top:12px">Reise leeren</button>':''}`;
 $('#rA',r).onclick=()=>shOrt('Ort hinzufügen',p=>{const v=[...S.reise.pts];S.reise.pts.push(p);laenderNeu(v)});
 $$('[data-rm]',r).forEach(b=>b.onclick=()=>undo('Ort entfernt',()=>{const v=[...S.reise.pts];S.reise.pts.splice(+b.dataset.rm,1);if(GEO)S.reise.l=abgleichL(v)}));
 $$('[data-up]',r).forEach(b=>b.onclick=()=>{const i=+b.dataset.up;const v=[...R.pts];[R.pts[i-1],R.pts[i]]=[R.pts[i],R.pts[i-1]];laenderNeu(v)});
 $$('[data-c]',r).forEach(b=>b.onclick=()=>{const c=b.dataset.c;R.l=R.l.includes(c)?R.l.filter(x=>x!==c):[...R.l,c];save();const y=vRou.scrollTop;draw();vRou.scrollTop=y});
 $$('[data-l]',r).forEach(b=>b.onclick=()=>openLand(b.dataset.l));
 $$('[data-km]',r).forEach(b=>b.oninput=()=>{b.value=b.value.replace(/\D/g,'');S.reise.km[b.dataset.km]=int(b.value,0,9999);save();$('#mS').textContent=nf.format(Math.round(maut()))+' €'});
 const X=$('#rX',r);if(X)X.onclick=()=>undo('Reise geleert',()=>{S.reise={pts:[],l:[],km:{}}})}
function shOrt(t,fn){openSheet(t,`<label class="f" for="oQ">Stadt suchen oder Koordinaten eingeben</label><input id="oQ" autocomplete="off" maxlength="60" placeholder="z. B. Verona oder 45.44, 10.99"><div class="box" id="oL" style="margin-top:10px"></div>`,()=>{
 const l=()=>{const q=$('#oQ').value.trim(),k=q.match(/^(-?\d{1,2}[.,]\d+)\s*[;, ]\s*(-?\d{1,2}[.,]\d+)$/);let a;
  if(k){const p=cleanPt([q,+k[1].replace(',','.'),+k[2].replace(',','.')]);a=p?[p]:[]}else a=ORT.filter(o=>normS(o[0]).includes(normS(q))).sort((x,y)=>normS(y[0]).startsWith(normS(q))-normS(x[0]).startsWith(normS(q))).slice(0,q?8:0);
  $('#oL').hidden=!q;$('#oL').innerHTML=a.map((o,i)=>`<button class="li" data-o="${i}"><span class="t"><b>${esc(o[0])}</b></span>${ic('p')}</button>`).join('')||'<div class="empty"><b>Nicht in der Liste</b>Nimm die nächste größere Stadt oder gib Koordinaten ein, zum Beispiel 45.44, 10.99.</div>';
  $$('[data-o]',$('#oL')).forEach(b=>b.onclick=()=>{closeSheet();fn([...a[+b.dataset.o]])})};
 $('#oQ').oninput=l;l();$('#oQ').focus({preventScroll:true})})}

/* ---------- Land ---------- */
function openLand(c){const x=LAND[c];openLayer(x.n,'Regeln für dein Wohnmobil mit 4,1 t',r=>{
 r.innerHTML=`<div class="box pad"><div class="tempo">${['Ort','Landstraße','Schnellstr.','Autobahn'].map((n,i)=>`<div><b class="num">${x.t[i]}</b><small>${n}</small></div>`).join('')}</div></div>
 <h3 class="g">Maut</h3><div class="box pad" style="line-height:1.5">${esc(x.maut)}</div>
 <h3 class="g">Achtung</h3><div class="box pad"><ul class="bul">${x.acht.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>
 <h3 class="g">Frei stehen</h3><div class="box pad" style="line-height:1.5">${esc(x.frei)}</div>
 <h3 class="g">Stellplätze</h3>${plBox(c)}
 <h3 class="g">Weitere Plätze finden</h3><div class="box">${[...x.netz,['Auf der Karte suchen','https://www.google.com/maps/search/'+encodeURIComponent('Wohnmobilstellplatz '+x.n)]].map(n=>ext(n[1],`<span class="t"><b>${esc(n[0])}</b></span>${ic('r')}`,'li')).join('')}</div>
 <p class="hint" style="margin:12px 2px 0">Stand Dezember 2026. Preise und Regeln ändern sich, vor der Fahrt beim Betreiber prüfen.</p>`;plOn(r)})}

/* ---------- Stellplätze ---------- */
let pTab='land',pQ='';
const alle=()=>[...Object.entries(PLATZ).flatMap(([c,a])=>a.map(p=>({k:c+'|'+p[0],l:c,n:p[0],o:p[1],q:p[2]}))),...Object.entries(S.pl).map(([k,p])=>({k,l:p.l,n:p.n,o:p.o,no:p.no,st:p.st,own:1}))];
const sterne=n=>n?'★'.repeat(n)+'☆'.repeat(5-n):'';
const plRow=p=>`<button class="li" data-p="${esc(p.k)}"><span class="t"><b>${esc(p.n)}</b><small>${esc([p.o,p.own?sterne(p.st):p.q].filter(Boolean).join(' · '))}</small></span>${S.fav[p.k]||p.own?`<svg class="i" viewBox="0 0 24 24" style="color:var(--acc);fill:var(--acc)" aria-label="gemerkt">${IC.h}</svg>`:ic('r')}</button>`;
function plBox(c){const a=alle().filter(p=>p.l===c);return`<div class="box">${a.map(plRow).join('')||'<div class="empty"><b>Noch keiner eingetragen</b>Hier gab es 2026 keine Auszeichnung. Nutze die Suche darunter oder trage deine Funde ein.</div>'}</div><button class="ib w" data-neu="${c}" style="margin-top:8px">${ic('p')}Eigenen Platz eintragen</button>`}
function plOn(r){$$('[data-p]',r).forEach(b=>b.onclick=()=>shPlatz(alle().find(p=>p.k===b.dataset.p)));$$('[data-neu]',r).forEach(b=>b.onclick=()=>shPlEdit(null,b.dataset.neu))}
function dPla(){
 vPla.innerHTML=`<div class="in"><input id="pS" type="search" placeholder="Platz, Ort oder Land suchen" aria-label="Stellplatz suchen" autocomplete="off" value="${esc(pQ)}"><div style="margin-top:10px">${seg([['land','Nach Land'],['mein','Meine Plätze']],pTab)}</div><div id="pI"></div></div>`;
 onSeg(vPla,s=>{pTab=s;pQ='';dPla()});$('#pS').oninput=e=>{pQ=e.target.value;pIn()};pIn()}
function pIn(){const r=$('#pI'),q=normS(pQ.trim());
 if(q){const a=alle().filter(p=>normS([p.n,p.o,LAND[p.l].n,p.no||''].join(' ')).includes(q)),L=Object.entries(LAND).filter(x=>normS(x[1].n).includes(q));r.innerHTML=`<div class="box" style="margin-top:12px">${L.map(landRow).join('')}${a.map(plRow).join('')||(L.length?'':'<div class="empty"><b>Nichts gefunden</b>Prüfe die Schreibweise oder suche direkt auf der Karte.</div>')}</div>${ext('https://www.google.com/maps/search/'+encodeURIComponent('Wohnmobilstellplatz '+pQ.trim()),'Auf der Karte suchen','ib w" style="margin-top:8px')}`}
 else if(pTab==='land')r.innerHTML=GRUPPE.map(([n,c])=>`<h3 class="g">${n}</h3><div class="box">${c.map(k=>landRow([k,LAND[k]])).join('')}</div>`).join('')+`<p class="hint" style="margin:14px 2px 0">Die Plätze haben 2026 eine Auszeichnung bekommen. Viele Stellplätze enden bei 3,5 t: Vor der Anfahrt kurz anrufen.</p>`;
 else{const a=alle().filter(p=>p.own||S.fav[p.k]);r.innerHTML=`<div class="box" style="margin-top:12px">${a.map(plRow).join('')||'<div class="empty"><b>Noch nichts gemerkt</b>Merke dir Plätze aus den Ländern oder trage eigene Funde ein.</div>'}</div><button class="ib acc w" data-neu="" style="margin-top:8px">${ic('p')}Eigenen Platz eintragen</button>`}
 plOn(r);$$('[data-l]',r).forEach(b=>b.onclick=()=>openLand(b.dataset.l))}
const landRow=([c,x])=>{const n=alle().filter(p=>p.l===c).length;return`<button class="li" data-l="${c}"><span class="t"><b>${esc(x.n)}</b><small>${esc(x.frei.split('. ')[0].replace(/\.$/,''))}</small></span><span class="r num">${n||''}</span>${ic('r')}</button>`};
function shPlatz(p){const f=S.fav[p.k];openSheet(p.n,`<div class="box">${[['Land',LAND[p.l].n],p.o&&['Ort',p.o],p.q&&['Quelle',p.q],p.st&&['Bewertung',sterne(p.st)]].filter(Boolean).map(k=>`<div class="kv"><span>${k[0]}</span><b>${esc(k[1])}</b></div>`).join('')}</div>
 ${p.no?`<p class="hint sel" style="margin-top:10px;color:var(--ink);white-space:pre-wrap">${esc(p.no)}</p>`:''}
 ${f?`<label class="f" for="pN">Deine Notiz</label><textarea id="pN" maxlength="500" placeholder="Platznummer, Preis, Zufahrt">${esc(f.no||'')}</textarea>`:''}
 <p class="hint" style="margin-top:10px">Vor der Anfahrt klären: bis 4,1 t erlaubt, Länge 7,45&nbsp;m.</p>
 <div class="btns">${ext('https://www.google.com/maps/search/'+encodeURIComponent([p.n,p.o,LAND[p.l].n].filter(Boolean).join(' ')),ic('m')+'Karte','ib acc')}<button class="ib" id="pF">${p.own?'Bearbeiten':f?'Nicht mehr merken':ic('h')+'Merken'}</button></div>`,()=>{
 $('#pF').onclick=()=>{if(p.own)return shPlEdit(p.k);closeSheet();if(f)undo('Aus der Liste entfernt',()=>delete S.fav[p.k]);else{S.fav[p.k]={};save();draw();toast('Gemerkt unter „Meine Plätze“')}};
 const n=$('#pN');if(n)n.oninput=()=>{S.fav[p.k]={no:n.value.slice(0,500)};save()}})}
function shPlEdit(k,c){const p=k?S.pl[k]:{n:'',l:c||'DE',o:'',no:'',st:0};let st=p.st;
 openSheet(k?'Platz bearbeiten':'Eigener Platz',`<label class="f" for="eN">Name</label><input id="eN" maxlength="80" autocomplete="off" value="${esc(p.n)}"><label class="f" for="eO">Ort oder Adresse</label><input id="eO" maxlength="80" autocomplete="off" value="${esc(p.o)}"><label class="f" for="eL">Land</label><select id="eL">${Object.entries(LAND).map(([q,x])=>`<option value="${q}"${q===p.l?' selected':''}>${x.n}</option>`).join('')}</select><label class="f">Bewertung</label><div class="row" id="eS" style="display:flex;gap:2px"></div><label class="f" for="eT">Notiz</label><textarea id="eT" maxlength="500" placeholder="Preis, Strom, Zufahrt, Gewichtsgrenze">${esc(p.no)}</textarea><button class="ib acc w" id="eK" style="margin-top:12px">Speichern</button>${k?'<button class="ib red w hold" id="eX" style="margin-top:8px"><span>Halten zum Löschen</span></button>':''}`,()=>{
 const s=()=>{$('#eS').innerHTML=[1,2,3,4,5].map(i=>`<button class="ib sq" style="border:0;background:none;font-size:26px;color:${i<=st?'var(--acc)':'var(--mute)'}" data-i="${i}" aria-label="${i} von 5 Sternen">${i<=st?'★':'☆'}</button>`).join('');$$('[data-i]',$('#eS')).forEach(b=>b.onclick=()=>{st=st===+b.dataset.i?0:+b.dataset.i;s()})};s();
 $('#eK').onclick=()=>{const n=$('#eN').value.trim();if(!n){$('#eN').focus();toast('Der Name fehlt noch');return}S.pl[k||uid()]={n,o:$('#eO').value.trim(),l:$('#eL').value,no:$('#eT').value.trim(),st};save();closeSheet();draw();toast('Platz gespeichert')};
 if(k)hold($('#eX'),()=>{closeSheet();undo('Platz gelöscht',()=>delete S.pl[k])})})}

/* ---------- Womo ---------- */
let wv='r';
function dWomo(){const w=$('#wseg');w.innerHTML=[['r','Rechts'],['l','Links'],['i','Innen'],['d','Dach']].map(([k,n])=>`<button data-s="${k}" aria-pressed="${k===wv}">${n}</button>`).join('');
 $$('button',w).forEach(b=>b.onclick=()=>setView(b.dataset.s));$('#wside').innerHTML=teilListe();$$('[data-t]',$('#wside')).forEach(b=>b.onclick=()=>openDet(b.dataset.t))}
function setView(v){wv=v;dWomo();window.W3&&W3.view(v)}
function teilListe(){const g={};for(const t of TEILE)(g[t.sys]||(g[t.sys]=[])).push(t);return Object.entries(g).map(([n,a])=>`<h3 class="g">${n}</h3><div class="box">${a.map(t=>`<button class="li" data-t="${t.id}"><span class="t"><b>${esc(t.n)}</b><small>${esc(t.k)}</small></span>${ic('r')}</button>`).join('')}</div>`).join('')}
$('#wlist').onclick=()=>openSheet('Alle Bauteile',`<input id="tS" type="search" placeholder="Bauteil oder Problem suchen" aria-label="Bauteil suchen" autocomplete="off"><div id="tL">${teilListe()}</div>`,r=>{
 const on=()=>$$('[data-t]',r).forEach(b=>b.onclick=()=>{closeSheet();openDet(b.dataset.t,null,b.dataset.m)});on();
 $('#tS').oninput=e=>{const q=normS(e.target.value.trim());if(!q)$('#tL').innerHTML=teilListe();else{const h=[];for(const t of TEILE){if(normS(t.n+' '+t.k).includes(q))h.push([t,t.k,'bed']);t.bed.forEach(b=>{if(normS(b[0]+b[1].map(s=>s[0]).join()).includes(q))h.push([t,b[0],'bed'])});t.st.forEach(s=>{if(normS(s.join()).includes(q))h.push([t,s[0],'st'])})}$('#tL').innerHTML=`<div class="box" style="margin-top:10px">${h.slice(0,20).map(x=>`<button class="li" data-t="${x[0].id}" data-m="${x[2]}"><span class="t"><b>${esc(x[0].n)}</b><small>${esc(x[1])}</small></span>${ic('r')}</button>`).join('')||'<div class="empty"><b>Nichts gefunden</b>Versuche ein kürzeres Wort.</div>'}</div>`}on()}});

const kurz=t=>`<h2>${esc(t.n)}</h2><p class="hint" style="margin:2px 0 12px">${esc(t.k)}</p>${warn(t.warn)}`;
/* seite: beim Blättern [Richtung, Stelle, Tempo], der neue Text schließt an den Finger an */
function openDet(id,from,mode,seite){
 const old=layers.at(-1);let alt=null;if(old&&old.det){if(seite){alt=$('#dtx .in',old.el);alt.style.top=-$('#dtx',old.el).scrollTop+16+'px'}layers.pop().close()}
 const t=teil(id),i=TEILE.indexOf(t);let m=mode||'bed',cur=null,step=null;
 const el=document.createElement('section');el.className='layer';el.id='det';
 el.innerHTML=`<div id="dgl"><div class="load">Modell wird geladen …</div><div class="gl" id="dcv"></div><div id="dpts"></div><button class="ib sq" id="dbk" data-back aria-label="Zurück">${ic('b')}</button><div id="dnav"><button class="ib sq" data-n="-1" aria-label="Voriges Bauteil">${ic('l')}</button><button class="ib sq" data-n="1" aria-label="Nächstes Bauteil">${ic('r')}</button></div><div id="dcap"></div></div><div id="dtx"><div class="in"></div></div>`;
 stage.append(el);
 if(from&&!matchMedia('(prefers-reduced-motion:reduce)').matches)el.animate([{clipPath:`circle(20px at ${from[0]}px ${from[1]}px)`},{clipPath:`circle(150% at ${from[0]}px ${from[1]}px)`}],{duration:360,easing:'cubic-bezier(.2,.8,.2,1)'});
 else if(!(old&&old.det))feder(el,'X',stage.clientWidth,0,0);
 const cap=()=>{$('#dcap',el).innerHTML=cur===null?'':`<span>${cur+1} · ${esc(t.pkt[cur][0])}</span><button class="ib" id="dall">Ganze Ansicht</button>`;const A=$('#dall',el);if(A)A.onclick=()=>pick(null);$$('.pt',el).forEach((b,k)=>b.classList.toggle('on',k===cur))};
 const pick=(k,st)=>{if(!st&&k===cur)k=null;cur=k;if(k===null&&step&&!st){step=null;$$('.st',el).forEach(q=>q.classList.remove('on'))}cap();window.W3&&W3.focus(k)};
 const tx=()=>{const r=$('#dtx .in',el);r.innerHTML=`${kurz(t)}<div style="margin-top:12px">${seg([['bed','Bedienen'],['st','Störung'],['pf','Pflege']],m)}</div>
  ${m==='bed'?t.bed.map((b,g)=>`<h3 class="g">${esc(b[0])}</h3><div class="box">${b[1].map((s,k)=>`<button class="st${step===g+'_'+k?' on':''}" data-st="${g}_${k}"><i>${k+1}</i><span>${esc(s[0])}${s[1]!==null?`<br><em>Punkt ${s[1]+1}: ${esc(t.pkt[s[1]][0])}</em>`:''}</span></button>`).join('')}</div>`).join('')
   :m==='st'?t.st.map((s,k)=>`<details${k?'':' open'}><summary>${esc(s[0])}</summary><div style="line-height:1.5">${esc(s[1])}</div></details>`).join('')
   :`<div class="box pad" style="margin-top:12px"><ul class="bul">${t.pf.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`}
  <label class="f" for="dN" style="margin-top:20px">Notiz zu deinem Fahrzeug</label><textarea id="dN" maxlength="1000" placeholder="Typ, Seriennummer, was bei dir anders ist">${esc(S.notiz[id]||'')}</textarea>
  <p class="hint" style="margin-top:12px">Das Modell zeigt den üblichen Aufbau. Dein Gerät kann anders aussehen, im Zweifel gilt die Anleitung des Herstellers.</p>`;
  onSeg(r,s=>{m=s;tx()});$$('[data-st]',r).forEach(b=>b.onclick=()=>{const[g,k]=b.dataset.st.split('_').map(Number);step=b.dataset.st;$$('.st',r).forEach(q=>q.classList.toggle('on',q===b));const p=t.bed[g][1][k][1];if(p!==cur)pick(p,1)});
  $('#dN',r).oninput=e=>{const v=e.target.value;v?S.notiz[id]=v:delete S.notiz[id];save()}};
 const nb=n=>TEILE[(i+n+TEILE.length)%TEILE.length],dt=$('#dtx',el),ein=$('.in',dt),blatt=(n,p,v)=>openDet(nb(n).id,null,m,[n,p,v]);
 tx();$$('[data-n]',el).forEach(b=>b.onclick=()=>blatt(+b.dataset.n,0,0));
 if(seite){const[n,p,v]=seite,B=dt.clientWidth;feder(ein,'X',p+n*B,0,v);alt.className='peek';alt.inert=true;alt.style.marginTop=0;$$('[id]',alt).forEach(x=>x.removeAttribute('id'));dt.append(alt);feder(alt,'X',p,-n*B,v,()=>alt.remove())}
 /* Text seitlich wischen: voriges oder nächstes Bauteil */
 let pk=null,pn=0;const zeig=x=>{const n=x<0?1:-1;if(n!==pn){pk&&pk.remove();pn=n;pk=document.createElement('div');pk.className='peek';pk.inert=true;pk.style.top=dt.scrollTop+16+'px';pk.innerHTML=`<div>${kurz(nb(n))}</div>`;dt.append(pk)}setP(ein,'X',x);setP(pk,'X',x+n*dt.clientWidth)};
 zug(dt,{quer:1,darf:(e,t)=>t.clientX<RAND||e.target.closest('textarea')?null:{},richtung:(dx,dy)=>Math.abs(dx)>Math.abs(dy)*1.3,los:d=>{const h=halt(ein);d.p0=h?h.p:0;pn=0;$$('.peek',dt).forEach(q=>q.remove())},zieh:(x,d)=>zeig(d.p0+x),
  ende:(x,v,d,ab)=>{x+=d.p0;if(!x&&!pn){feder(ein,'X',0,0,0);return}const B=dt.clientWidth,z=ziel(x,v),n=x<0?1:-1;if(!ab&&z*x>0&&Math.abs(z)>B/2){blatt(n,x,v);return}const q=pk;pk=null;feder(ein,'X',x,0,v);if(q)feder(q,'X',x+n*B,n*B,v,()=>q.remove())}});
 layers.push({el,det:1,istNah:()=>cur!==null,nah(){if(cur===null)return false;pick(null);return true},close(an,v){
  if(an){window.W3&&W3.end(1);if(from&&!el.zugP&&!ruhig.matches){el.inert=true;el.dataset.zu=1;el.animate([{clipPath:`circle(120% at ${from[0]}px ${from[1]}px)`},{clipPath:`circle(0px at ${from[0]}px ${from[1]}px)`}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>el.remove()}else raus(el,v)}
  else{window.W3&&W3.end();el.remove()}window.W3&&W3.main(tab==='Womo')}});
 decken();el.pick=pick;window.W3?W3.detail(t,el):W3q=()=>W3.detail(t,el)}
let W3q=null;
/* Ersatz, wenn das Gerät kein 3D kann oder die Datei nicht lädt: Anleitungen bleiben nutzbar */
function kein3D(){const t='Das 3D-Modell läuft auf diesem Gerät gerade nicht.';$('#wload').hidden=false;$('#wload').innerHTML=t+'<br>Alle Anleitungen findest du unter „Alle Bauteile“.';const n=()=>{};
 window.W3={view:n,size:n,focus:n,end:n,main:n,detail(_,el){$('.load',el).textContent=t+' Die Anleitung steht darunter.'}};if(W3q){W3q();W3q=null}}

/* ---------- Gewicht, Fristen ---------- */
function shGew(){const c=()=>{const r=rest();return r===null?'<b>Leergewicht fehlt</b>':`<b class="num" style="font-size:26px;font-weight:800;color:${r<0?'var(--red)':'var(--ok)'}">${nf.format(Math.abs(r))} kg ${r<0?'zu viel':'frei'}</b>`};
 openSheet('Gewicht und Zuladung',`<div id="gR" class="box pad" style="text-align:center">${c()}</div><p class="hint" style="margin-top:10px">Trage zuerst die „Masse in fahrbereitem Zustand“ aus dem Fahrzeugschein ein (Feld G). Darin stecken Fahrer mit 75 kg, voller Dieseltank, eine Gasflasche und das Wasser der Fahrstellung.</p>
 <label class="f" for="gL">Fahrbereit laut Schein, kg</label><input id="gL" inputmode="numeric" maxlength="4" value="${S.fz.leer||''}" placeholder="z. B. 3150"><label class="f" for="gZ">Zulässiges Gesamtgewicht, kg</label><input id="gZ" inputmode="numeric" maxlength="4" value="${S.fz.zgg}">
 <h3 class="g">Was kommt dazu?</h3>${ZUL.map(z=>`<label class="f" for="z_${z[0]}">${z[1]}, ${z[2]}</label><input id="z_${z[0]}" data-z="${z[0]}" inputmode="numeric" maxlength="4" value="${S.zul[z[0]]||''}" placeholder="0">`).join('')}
 <p class="hint" style="margin-top:12px">Die Rechnung ersetzt keine Waage. Auch die Achslasten müssen passen, vor allem hinten mit voller Garage.</p>`,r=>{
 r.addEventListener('input',e=>{const i=e.target;i.value=i.value.replace(/\D/g,'');const v=+i.value||0;if(i.id==='gL')S.fz.leer=int(v,0,7500);else if(i.id==='gZ'){if(v>=2000)S.fz.zgg=int(v,2000,7500)}else S.zul[i.dataset.z]=int(v,0,1500);save();$('#gR').innerHTML=c()})})}
function shFrist(){openSheet('Fristen',`<p class="hint">Trage ein, wann etwas fällig ist. Die nächste Frist steht oben im Kopf.</p>${FRIST.map(f=>`<label class="f" for="f_${f[0]}" style="color:var(--ink);font-size:15px;margin-top:16px">${f[1]}</label><p class="hint" style="font-size:13px;margin-bottom:6px">${f[2]}</p><input type="date" id="f_${f[0]}" data-f="${f[0]}" value="${S.frist[f[0]]||''}">`).join('')}`,r=>$$('[data-f]',r).forEach(i=>i.onchange=()=>{i.value?S.frist[i.dataset.f]=i.value:delete S.frist[i.dataset.f];save()}))}

/* ---------- Optionen ---------- */
function dOpt(){const r=rest();vOpt.innerHTML=`<div class="in"><h3 class="g" style="margin-top:4px">Fahrzeug</h3><div class="box">
 <button class="li" id="o1"><span class="t"><b>Gewicht und Zuladung</b><small>${r===null?'Leergewicht eintragen':nf.format(Math.abs(r))+(r<0?' kg zu viel':' kg frei')}</small></span>${ic('r')}</button>
 <button class="li" id="o2"><span class="t"><b>Fristen</b><small>${Object.keys(S.frist).length} von ${FRIST.length} eingetragen</small></span>${ic('r')}</button>
 <button class="li" id="o3"><span class="t"><b>Startort für Routen</b><small>${S.start?esc(S.start[0]):'Noch keiner'}</small></span>${ic('r')}</button></div>
 <details><summary>Technische Daten</summary><div><div class="box">${[['Modell','Forster T 745 EF'],['Basis','Ford Transit Maxi, 165 PS, Automatik'],['Antrieb','Vorderrad, Diesel, 70-l-Tank'],['Länge','7,45 m'],['Breite','2,35 m, ohne Spiegel'],['Höhe','2,85 m'],['Stehhöhe innen','2,04 m'],['Zulässiges Gewicht',nf.format(S.fz.zgg)+' kg'],['Frischwasser','120 l'],['Abwasser','90 l, beheizt'],['Heizung','Truma Combi 6E, 10-l-Boiler'],['Kühlschrank','137 l, Gefrierfach 15 l'],['Markise','3,5 m']].map(k=>`<div class="kv"><span>${k[0]}</span><b>${esc(k[1])}</b></div>`).join('')}</div><p class="hint" style="margin-top:10px">Aus Inserat und Herstellerangaben. Verbindlich ist dein Fahrzeugschein.</p></div></details>
 <h3 class="g">Daten</h3><div class="box"><button class="li" id="o7"><span class="t"><b>Abgleich zwischen Geräten</b><small>${esc(Sync.stand().txt)}</small></span>${ic('r')}</button><button class="li" id="o4"><span class="t"><b>Sicherung kopieren</b><small>Haken, Notizen, Plätze und Fristen als Text</small></span>${ic('r')}</button><button class="li" id="o5"><span class="t"><b>Sicherung einfügen</b><small>Auf neuem Gerät wiederherstellen</small></span>${ic('r')}</button></div>
 <p class="hint" style="margin:8px 2px 0">${Sync.an()?'Deine Einträge liegen auf diesem Gerät und in deinem privaten Daten-Repository.':'Ohne Abgleich bleibt alles auf diesem Gerät. Löschst du die Browserdaten, sind auch die Einträge weg.'}</p>
 <details><summary>Quellen und Stand</summary><div><p class="hint">Regeln und Preise: Stand Dezember 2026, gerundet. Rechtlich gilt, was Schild und Behörde sagen.</p><div class="box" style="margin-top:8px">${QUELLE.map(q=>ext(q[1],`<span class="t"><b>${esc(q[0])}</b></span>${ic('r')}`,'li')).join('')}</div><p class="hint" style="margin-top:10px">Ländergrenzen: Natural Earth. Lkw-Routen: OpenStreetMap und Valhalla.</p></div></details>
 <button class="ib red w hold" id="o6" style="margin-top:22px"><span>Halten, um alle Einträge zu löschen</span></button></div>`;
 $('#o1').onclick=shGew;$('#o2').onclick=shFrist;$('#o7').onclick=shSync;
 $('#o3').onclick=()=>shOrt('Startort',p=>{S.start=p;save();draw();toast('Startort: '+p[0])});
 $('#o4').onclick=async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);toast('Sicherung kopiert. In Notizen einfügen und aufheben.')}catch(e){openSheet('Sicherung',`<p class="hint">Text markieren und kopieren.</p><textarea class="sel" id="bT" readonly style="min-height:180px;margin-top:8px">${esc(t)}</textarea>`,()=>$('#bT').select())}};
 $('#o5').onclick=()=>openSheet('Sicherung einfügen',`<label class="f" for="bI">Kopierten Text hier einfügen</label><textarea id="bI" style="min-height:140px"></textarea><p class="hint" style="margin-top:8px">Ersetzt alle Einträge auf diesem Gerät.</p><button class="ib acc w" id="bO" style="margin-top:12px">Wiederherstellen</button>`,()=>{$('#bO').onclick=()=>{let j;try{j=JSON.parse($('#bI').value)}catch(e){}if(!j||typeof j!=='object'||j.v!==1){toast('Das ist keine Sicherung dieser App');return}closeSheet();undo('Sicherung geladen',()=>{S=cleanS(j)})}});
 hold($('#o6'),()=>undo('Alle Einträge gelöscht',()=>{S=cleanS({})}))}

/* ---------- Abgleich ---------- */
function shSync(){const c=Sync.cfg();openSheet('Abgleich zwischen Geräten',`<p><span class="sync ${Sync.stand().cls}" id="oSync"><i></i><span>${esc(Sync.stand().txt)}</span></span></p>
 <p class="hint" style="margin-top:8px">Haken, Notizen, Plätze, Fristen und Reise landen in deinem privaten Repository. Den Schlüssel gibst du auf jedem Gerät einmal ein. Er bleibt dort.</p>
 <label class="f" for="ghUser">GitHub-Benutzer</label><input id="ghUser" maxlength="39" autocomplete="off" autocapitalize="off" value="${esc(c.user||'BenediktCohaupt')}">
 <label class="f" for="ghRepo">Daten-Repository</label><input id="ghRepo" maxlength="100" autocomplete="off" autocapitalize="off" value="${esc(c.repo||'womo-daten')}">
 <label class="f" for="ghTok">Zugangsschlüssel (beginnt mit github_pat_)</label><input id="ghTok" type="password" maxlength="255" autocomplete="off" placeholder="${Sync.an()?'Gespeichert':'github_pat_…'}">
 <div class="err" id="ghErr" role="alert"></div><button class="ib acc w" id="ghGo" style="margin-top:12px">${Sync.an()?'Neu verbinden':'Verbinden'}</button>
 ${Sync.an()?'<div class="btns"><button class="ib" id="ghNow">Jetzt abgleichen</button><button class="ib" id="ghOff">Trennen</button></div>':''}
 <details><summary>Schlüssel erstellen</summary><div>${ext('https://github.com/settings/personal-access-tokens/new','GitHub öffnen','ib w')}<ul class="bul" style="margin-top:8px"><li>Token name: womo-daten</li><li>Expiration: zum Beispiel ein Jahr</li><li>Repository access: Only select repositories, dann womo-daten</li><li>Permissions: Contents auf Read and write</li></ul></div></details>`,()=>{
 $('#ghGo').onclick=()=>{const e=Sync.verbinde($('#ghUser').value.trim(),$('#ghRepo').value.trim(),$('#ghTok').value.trim());$('#ghErr').textContent=e||'';if(!e){closeSheet();draw()}};
 if($('#ghNow'))$('#ghNow').onclick=()=>Sync.hole();
 if($('#ghOff'))$('#ghOff').onclick=()=>{Sync.trenne();closeSheet();draw();toast('Getrennt. Neue Einträge bleiben auf diesem Gerät.')}})}

/* ---------- Start ---------- */
function fixH(){document.documentElement.style.setProperty('--app-h',(document.documentElement.clientHeight||innerHeight)+'px');glide();window.W3&&W3.size()}
addEventListener('resize',fixH);addEventListener('orientationchange',()=>setTimeout(fixH,300));
/* nach einem Wechsel der Fassung auf dem zuletzt offenen Tab weitermachen */
{let t='';try{t=sessionStorage.getItem('womo.tab');sessionStorage.removeItem('womo.tab')}catch(e){}go(Object.hasOwn(V,t)?t:'Womo')}fixH();
requestAnimationFrame(()=>setTimeout(()=>{import('./drei.js').catch(kein3D);geo()},60));
Sync.start();
if('serviceWorker'in navigator){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
 /* Neue Fassung: gleich nach dem Öffnen oder im Hintergrund still übernehmen, sonst fragen. Nie mitten in einer Eingabe. */
 let berührt=false,neu=!navigator.serviceWorker.controller;addEventListener('pointerdown',()=>berührt=true,{once:true,capture:true});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(neu){neu=false;return}/* bei vollem Speicher liegt Neues nur im Arbeitsspeicher: dann nie neu laden */
  const frei=()=>lsOk&&!sheet&&!layers.length&&!Sync.wartet(),laden=()=>{try{sessionStorage.setItem('womo.tab',tab)}catch(e){}location.reload()};if(!berührt&&frei()){laden();return}
  toastAct('Neue Fassung der App ist da','Zeigen',()=>lsOk&&!(sheet&&sheet.roh)?laden():toast(lsOk?'Speichere zuerst deine Eingabe.':'Sichere zuerst deine Einträge unter Optionen.'));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&frei())laden()})});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})})}
