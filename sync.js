/* Abgleich über ein privates GitHub-Repository: Zweig "sync", Datei state.json.
   Zusammengeführt wird je Eintrag: "basis" ist der zuletzt abgeglichene Stand, alles, was lokal davon
   abweicht, gilt als eigene Änderung und gewinnt; der Rest kommt vom Server. */
'use strict';
const RL={'api.github.com':{max:5,per:1000}};
const Sync=(()=>{
 const BR='sync',MAPS=['eig','aus','notiz','fav','pl','frist','zul'],TEILE1=['fz','start','reise'];
 const okUser=u=>/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(u||''),okRepo=r=>/^[\w.-]{1,100}$/.test(r||''),okTok=t=>/^(github_pat_|ghp_)[A-Za-z0-9_]{20,250}$/.test(t||'');
 let C={},basis=null,sha=null,zust={cls:'',txt:'Nur auf diesem Gerät'},timer=0,spaet=false,kette=Promise.resolve();
 const an=()=>okUser(C.user)&&okRepo(C.repo)&&okTok(C.tok);
 const ui=(cls,txt)=>{zust={cls,txt};const e=$('#oSync');if(e){e.className='sync '+cls;e.lastElementChild.textContent=txt}const o=$('#o7 small');if(o)o.textContent=txt};

 /* Zustand <-> flache Einträge */
 const ord=x=>Array.isArray(x)?x.map(ord):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ord(x[k])])):x;
 function flach(s){const f={};for(const l in s.hak)for(const k in s.hak[l])f['hak/'+l+'/'+k]='1';for(const m of MAPS)for(const k in s[m])f[m+'/'+k]=JSON.stringify(ord(s[m][k]));for(const k of TEILE1)f[k]=JSON.stringify(ord(s[k]));return f}
 function tief(f){const s={v:1,hak:Object.create(null)};for(const[p,v]of Object.entries(f)){const i=p.indexOf('/');if(i<0){s[p]=JSON.parse(v);continue}const m=p.slice(0,i),k=p.slice(i+1);if(m==='hak'){const j=k.indexOf('/');(s.hak[k.slice(0,j)]||(s.hak[k.slice(0,j)]={}))[k.slice(j+1)]=1}else(s[m]||(s[m]={}))[k]=JSON.parse(v)}return s}
 const leer=()=>flach(cleanS({}));
 const offen=()=>{const a=flach(S);return Object.keys({...a,...basis}).filter(k=>a[k]!==basis[k])};
 function misch(remote){const r=flach(cleanS(remote)),a=flach(S),n={...r};for(const k of offen())a[k]===undefined?delete n[k]:n[k]=a[k];
  const cl=S.cl,neu=cleanS(tief(n)),b=flach(neu),gleich=Object.keys({...a,...b}).every(k=>a[k]===b[k]);setzBasis(r);if(gleich)return;S=neu;S.cl=cl;LS.set('state',S);
  /* offene Eingaben nicht unter den Fingern neu zeichnen */
  const e=document.activeElement;if(!sheet&&!(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName)))draw();else{head();spaet=true}}
 const setzBasis=b=>{basis=b;LS.set('basis',b)};

 /* Anfragen: höchstens 5 je Sekunde, bei Überlast höchstens 3 Wiederholungen */
 const q=[];
 async function warte(){const r=RL['api.github.com'];for(;;){const n=Date.now();while(q.length&&n-q[0]>=r.per)q.shift();if(q.length<r.max){q.push(n);return}await new Promise(z=>setTimeout(z,r.per-(n-q[0])+5))}}
 const text=s=>s===401?'Schlüssel ungültig oder abgelaufen':s===403?'Keine Berechtigung (Contents: Read and write?)':s===404?'Repository nicht gefunden oder nicht freigegeben':'GitHub-Fehler '+s;
 const fehler=s=>Object.assign(new Error(text(s)),{status:s});
 async function gh(p,o={}){for(let a=0;;a++){await warte();const ab=new AbortController(),t=setTimeout(()=>ab.abort(),45000);let r;
   try{r=await fetch(`https://api.github.com/repos/${C.user}/${C.repo}${p}`,{cache:'no-store',signal:ab.signal,...o,headers:{Authorization:'Bearer '+C.tok,Accept:'application/vnd.github+json'}})}catch(e){throw new Error('keine Verbindung zu GitHub')}finally{clearTimeout(t)}
   if((r.status===429||r.status===503)&&a<3){const w=(+r.headers.get('retry-after')||0)*1000||800*2**a;if(w<=20000){await new Promise(z=>setTimeout(z,w));continue}}
   let j=null;try{j=await r.json()}catch(e){}return{ok:r.ok,status:r.status,j}}}
 const b64e=s=>{let o='';for(const b of new TextEncoder().encode(s))o+=String.fromCharCode(b);return btoa(o)},b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
 async function lies(){const r=await gh(`/contents/state.json?ref=${BR}`);if(r.status===404)return null;if(!r.ok)throw fehler(r.status);sha=r.j.sha;let d;try{d=JSON.parse(b64d(r.j.content))}catch(e){}
  if(!d||d.v!==1)throw new Error('state.json im Daten-Repository ist beschädigt');return d}
 async function zweig(){const b=await gh('/branches/'+BR);if(b.ok)return;if(b.status!==404)throw fehler(b.status);
  const r=await gh('');if(!r.ok)throw fehler(r.status);let h=await gh('/git/ref/heads/'+encodeURIComponent(r.j.default_branch));
  if(!h.ok){ /* ganz leeres Repository: erste Datei anlegen */const f=await gh('/contents/README.md',{method:'PUT',body:JSON.stringify({message:'Daten der Womo-App',content:b64e('# womo-daten\n\nPrivate Einträge der Womo-App (Zweig `sync`, `state.json`).\n')})});if(!f.ok)throw fehler(f.status);h=await gh('/git/ref/heads/'+encodeURIComponent(r.j.default_branch));if(!h.ok)throw fehler(h.status)}
  const n=await gh('/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/'+BR,sha:h.j.object.sha})});if(!n.ok&&n.status!==422)throw fehler(n.status)}
 async function schreib(){for(let t=0;t<4;t++){if(!offen().length&&sha)return;const f=flach(S);
   const r=await gh('/contents/state.json',{method:'PUT',body:JSON.stringify({message:'Womo-Daten aktualisiert',branch:BR,content:b64e(JSON.stringify({...tief(f),at:new Date().toISOString()})),...(sha?{sha}:{})})});
   if(r.ok){sha=r.j.content.sha;setzBasis(f);if(offen().length)continue;return}
   if(r.status!==409&&r.status!==422)throw fehler(r.status);
   sha=null;const d=await lies();if(d)misch(d)}
  if(offen().length)throw new Error('zu viele gleichzeitige Änderungen')}
 const nach=fn=>kette=kette.then(async()=>{if(!an())return;try{await fn();ui('ok','Abgeglichen')}catch(e){ui('err','Nicht abgeglichen: '+e.message)}});
 return{
  an,flach,tief,wartet:()=>an()&&(zust.cls==='busy'||offen().length>0),stand:()=>zust,cfg:()=>({user:C.user,repo:C.repo}),
  melde(){if(!an()||!offen().length)return;ui('busy','Wird gleich abgeglichen');clearTimeout(timer);timer=setTimeout(()=>nach(()=>sha?schreib():lies().then(d=>{if(d)misch(d);return schreib()})),1500)},
  hole(neu){if(!an())return;ui('busy','Wird abgeglichen');return nach(async()=>{if(neu)await zweig();sha=null;const d=await lies();if(d)misch(d);await schreib()})},
  verbinde(user,repo,tok){tok=tok||C.tok;if(!okUser(user))return'Prüfe den Benutzernamen.';if(!okRepo(repo))return'Prüfe den Namen des Repositorys.';if(!okTok(tok))return'Der Schlüssel beginnt mit github_pat_.';
   if(user!==C.user||repo!==C.repo)setzBasis(leer());C={user,repo,tok};LS.set('cfg',C);sha=null;this.hole(true);return''},
  trenne(){C={};clearTimeout(timer);LS.set('cfg',{});setzBasis(leer());sha=null;ui('','Nur auf diesem Gerät')},
  start(){const c=LS.get('cfg',{})||{};C={user:c.user,repo:c.repo,tok:c.tok};const b=LS.get('basis',null);basis=b&&typeof b==='object'?b:leer();if(an())this.hole();
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')this.hole()});addEventListener('focusout',()=>setTimeout(()=>{const e=document.activeElement;if(spaet&&!sheet&&!(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName))){spaet=false;draw()}},150));addEventListener('online',()=>this.hole())}}
})();
