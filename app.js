{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON=['Jänner','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const WD=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const fmtD=s=>{const d=pd(s);return WD[d.getDay()]+', '+d.getDate()+'. '+MON[d.getMonth()]+' '+d.getFullYear()};
const short=s=>s.slice(8)+'.'+s.slice(5,7)+'.';
const dd=g=>g.nodate?g.date.slice(0,4)+', ohne Datum':short(g.date)+g.date.slice(2,4);
const APPVER='62';
const ICPC='<svg class="ipc" viewBox="0 0 16 16" aria-hidden="true"><path transform="rotate(-8 7 13)translate(-.7 0)" d="M7.4 13.4C3.4 10.8 1.6 8.5 1.6 6 1.6 4 3.1 2.4 5.1 2.4c1 0 1.9.4 2.5 1.1L6.6 6.2l1.9 1.7-1.1 5.5z"/><path transform="rotate(8 9 13)translate(.7 0)" d="M8.6 13.4c4-2.6 5.8-4.9 5.8-7.4 0-2-1.5-3.6-3.5-3.6-1 0-1.9.4-2.5 1.1L7.6 6.2l1.9 1.7z"/></svg>';
const ICZU='<svg class="ilk" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.2" y="7.2" width="9.6" height="7" rx="1.8"/><path d="M5.4 7.2V5.3a2.6 2.6 0 015.2 0v1.9"/></svg>';
let games=[],loaded=false,blocks=[],rev=0;
const API=String(window.JOLLY_API||''),MIN_API=3;const KEY='jolly-key';
let key='';try{key=localStorage.getItem(KEY)||''}catch(e){}
async function api(action,extra){
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API))throw new Error('config');
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({key,action,v:APPVER},extra||{})),redirect:'follow',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  const j=await r.json();
  if(!j||!j.ok){const e=new Error(j&&j.error||'fehler');e.code=j&&j.error;if(e.code==='auth')showLogin('Der Zugangscode stimmt nicht oder wurde geändert.');if(e.code==='version'){setStatus('Neue App-Version, wird geladen …');setTimeout(()=>location.reload(),800);}throw e;}
  return j;}
const ui={zu:{},hg:{},pech:{},sel:[],prefill:true,date:today(),target:1000,draft:{},neg:{},ace:{},jol:{},jmn:{},kor:{},confirm:null,open:null,done:null,year:null};
// Statistik startet mit dem laufenden Jahr, ohne Spiele darin mit dem letzten
const curY=ys=>{const y=today().slice(0,4);return ys.includes(y)?y:ys.slice().sort().pop()};
const views=['spiel','historie','statistik','spieler','jahr'];
const view=()=>views.includes(location.hash.slice(1))?location.hash.slice(1):'spiel';
function clean(id,d){
  const players=Array.isArray(d.players)?d.players.map(x=>String(x).trim()).slice(0,8):[];
  const rounds=Array.isArray(d.rounds)?d.rounds.filter(Array.isArray).map(r=>players.map((_,i)=>Math.round(Number(r[i])||0))):[];
  const aces=rounds.map((_,k)=>{const a=Array.isArray(d.aces)?d.aces[k]:null;return Array.isArray(a)?players.map((_,i)=>Math.max(0,Math.round(Number(a[i])||0))):null});
  const jolly=rounds.map((_,k)=>{const a=Array.isArray(d.jolly)?d.jolly[k]:null;return Array.isArray(a)?players.map((_,i)=>Math.max(-8,Math.min(8,Math.round(Number(a[i])||0)))):null});
  const jm=rounds.map((_,k)=>{const a=Array.isArray(d.jm)?d.jm[k]:null;return Array.isArray(a)?players.map((_,i)=>Math.max(0,Math.round(Number(a[i])||0))):null});
  const zu=rounds.map((_,k)=>{const v=Array.isArray(d.zu)?Number(d.zu[k]):-1;return Number.isInteger(v)&&v>=0&&v<players.length?v:-1});
  const hg=rounds.map((_,k)=>{const v=Array.isArray(d.hg)?Number(d.hg[k]):-1;return Number.isInteger(v)&&v>=0&&v<players.length?v:-1});
  const pech=rounds.map((_,k)=>{const a=Array.isArray(d.pech)?d.pech[k]:null;return Array.isArray(a)?players.map((_,i)=>a[i]?1:0):null});
  const ts=Array.isArray(d.ts)?d.ts.map(Number).filter(x=>x>0):[];
  const kor=Array.isArray(d.kor)?d.kor.map(Number).filter(Number.isInteger):[];
  const sammel=d.sammel&&Number.isInteger(d.sammel.k)&&Number(d.sammel.n)>1&&d.sammel.k<rounds.length?{k:d.sammel.k,n:Math.round(Number(d.sammel.n))}:null;
  const straf=Array.isArray(d.straf)?d.straf.map(Number).filter(x=>kor.includes(x)):[];
  const tbw=typeof d.tbw==='string'&&players.includes(d.tbw)?d.tbw:null,tbl=typeof d.tbl==='string'&&players.includes(d.tbl)?d.tbl:null;
  return {id,players,rounds,aces,jolly,jm,zu,hg,pech,ts,kor,straf,sammel,tbw,tbl,nodate:!!d.nodate,dealer:Number.isInteger(d.dealer)&&d.dealer>=0&&d.dealer<players.length?d.dealer:-1,target:Number(d.target)||1000,status:d.status==='done'?'done':'active',date:/^\d{4}-\d\d-\d\d$/.test(d.date)?d.date:today(),created:Number(d.created)||0,ended:Number(d.ended)||0};
}
// Jolly: gehoben = positive Werte in jolly; im Minus = jm plus alte negative Werte in jolly
const jPlus=(g,k,i)=>{const v=g.jolly[k]&&g.jolly[k][i];return v>0?v:0};
const jMinus=(g,k,i)=>{const v=g.jolly[k]&&g.jolly[k][i];return (g.jm[k]&&g.jm[k][i]||0)+(v<0?-v:0)};
const totals=g=>g.players.map((_,i)=>g.rounds.reduce((s,r)=>s+(r[i]||0),0));
// Platz: höchste Summe gewinnt; Gleichstand oben/unten entscheidet das Kartenziehen (tbw/tbl)
// gezogene Karte zählt nur, solange der Spieler noch ganz vorne bzw. hinten liegt
const tie=g=>{const t=totals(g),at=(p,v)=>p&&t[g.players.indexOf(p)]===v?p:null;return{w:at(g.tbw,Math.max(...t)),l:at(g.tbl,Math.min(...t))}};
const places=g=>{const t=totals(g),n=t.length,mx=Math.max(...t),mn=Math.min(...t),{w,l}=tie(g);return t.map((v,i)=>{let r=1+t.filter(x=>x>v).length;const p=g.players[i];
  if(w&&v===mx&&p!==w)r+=1;if(l&&v===mn&&mx!==mn){r=p===l?n:Math.min(r,n-1);}return r})};
const result=g=>{const t=totals(g),max=Math.max(...t),min=Math.min(...t);let win=g.players.filter((_,i)=>t[i]===max),lose=g.players.filter((_,i)=>t[i]===min);
  const{w,l}=tie(g);if(w)win=[w];if(l)lose=[l];return {t,win,lose}};
const byDate=(a,b)=>a.date.localeCompare(b.date)||a.created-b.created;
const nRounds=g=>g.rounds.length-g.kor.length+(g.sammel?g.sammel.n-1:0);
const isSam=(g,k)=>!!(g.sammel&&g.sammel.k===k);
// Spielerfarbe hängt am Spieler (Reihenfolge des ersten Auftretens), nie am Rang
let seen=null;
const FIXCOL={RA:'#e8a400',GE:'#d93a3a',EL:'#1f9d55',TH:'#2f6fe0'};
// Namen überall in derselben Reihenfolge
const NORD=['RA','GE','TH','EL'];const byName=(a,b)=>{const x=NORD.indexOf(a),y=NORD.indexOf(b);return (x<0?99:x)-(y<0?99:y)||a.localeCompare(b)};
const byN=(a,b)=>byName(a.n,b.n);
function colorOf(name){
  if(FIXCOL[name])return FIXCOL[name];
  if(!seen){seen=[];for(const g of games.slice().sort(byDate))for(const p of g.players)if(!seen.includes(p))seen.push(p);}
  const k=seen.indexOf(name);return k>=0&&k<8?`var(--s${k+1})`:'var(--mute)';
}
// Noch nicht gespeicherte Spiele bleiben am Gerät, bis der Server sie bestätigt hat
const PEND=(()=>{try{return JSON.parse(localStorage.getItem('jolly-pend'))||{}}catch(e){return {}}})();
const keepPend=()=>{try{localStorage.setItem('jolly-pend',JSON.stringify(PEND))}catch(e){setStatus('Speicher voll')}};
const chains={};let seit=null;
function send(id){
  chains[id]=(chains[id]||Promise.resolve()).then(async()=>{const p=PEND[id];if(!p)return;
    const r=await api(p.del?'delete':'save',p.del?{id}:{id,game:p.body});rev=r.rev;
    if(PEND[id]===p){delete PEND[id];keepPend();if(!Object.keys(PEND).length)setStatus('Synchronisiert für alle.');}
  }).catch(e=>{if(e.code!=='auth')setStatus('Nicht gespeichert, neuer Versuch läuft');});
}
function persist(g,del){
  games=games.filter(x=>x.id!==g.id);if(!del)games.push(g);
  render();
  const {id,...body}=g;
  PEND[id]={del:!!del,body};if(seit)seit[id]=PEND[id];keepPend();send(id);
}
const newId=()=>'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const setStatus=t=>{$('#status').textContent=t};
// Zeituhr: ein Stand je Spiel, getrennt vom Spiel gespeichert (Blatt "Uhr"); n = Fassung, Schreiben nur auf die aktuelle
const UHR_DEV=(()=>{try{let d=localStorage.getItem('jolly-dev');if(!d){d=newId();localStorage.setItem('jolly-dev',d)}return d}catch(e){return newId()}})();
const SANDUHR='<svg class="su" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h10M3 14.5h10M4.2 1.8c0 3.6 3.8 4.2 3.8 6.2s-3.8 2.6-3.8 6.2M11.8 1.8c0 3.6-3.8 4.2-3.8 6.2s3.8 2.6 3.8 6.2"/><path class="sand" d="M5.4 13.8c.3-1.6 1.6-2.4 2.6-3 1 .6 2.3 1.4 2.6 3z"/></svg>';
let UH=null,uhrId=null,uhrOff=0,uhrFlug=0,uhrKette=Promise.resolve(),uhrFehlt=false,uhrNimmt=false,wach=null;
let meister=(()=>{try{return sessionStorage.getItem('jolly-meister')}catch(e){return null}})();
const uhrNeu=()=>({n:0,on:0,pa:0,p:0,t0:0,acc:0,lim:30,row:0,log:{},due:[],pend:[],done:[]});
const uhrJetzt=()=>Date.now()+uhrOff;
const uhrMs=u=>u.on?u.acc+(u.pa?0:Math.max(0,uhrJetzt()-u.t0)):0;
const uhrOver=(u,p)=>Object.values(u.log).reduce((s,r)=>s+(r[p]?r[p][2]:0),0);
function uhrSpiel(){
  if(meister)return games.find(g=>g.id===meister&&g.status==='active')||null;
  if(!loaded||view()!=='spiel'||ui.open==='new')return null;
  const act=games.filter(g=>g.status==='active').sort((a,b)=>b.created-a.created);return act.find(x=>x.id===ui.open)||act[0]||null;
}
async function uhrApi(action,extra){
  const a=Date.now(),r=await api(action,extra);if(r.now)uhrOff=r.now-(a+Date.now())/2;return r;
}
// Änderung sofort anzeigen, dann der Reihe nach senden; Ergebnis true, wenn der Server sie angenommen hat
function uhrTun(fn){
  if(!UH||!uhrId)return Promise.resolve(false);
  const u=JSON.parse(JSON.stringify(UH));if(fn(u)===false)return Promise.resolve(false);
  const base=UH.n,id=uhrId;u.n=base+1;UH=u;uhrFlug++;uhrPaint();
  const job=uhrKette.then(async()=>{
    if(id!==uhrId)return false;
    for(let v=0;v<3;v++){
      try{const r=await uhrApi('uhrSet',{id,u,base});if(!r.set&&id===uhrId){UH=r.u||uhrNeu();uhrKette=Promise.resolve();}return !!r.set;}
      catch(e){await new Promise(f=>setTimeout(f,1200));}
    }
    setStatus('Uhr nicht gespeichert, Verbindung prüfen.');return false;
  }).finally(()=>{uhrFlug--;uhrPaint();});
  uhrKette=job.catch(()=>false);return job;
}
async function uhrPoll(){
  const g=uhrSpiel();
  if(!g){if(uhrId){uhrId=null;UH=null;uhrPaint()}return}
  if(g.id!==uhrId){uhrId=g.id;UH=null;uhrPaint()}
  if(uhrFlug||uhrFehlt||!key||document.hidden)return;
  try{const id=g.id,r=await uhrApi('uhr',{id});
    if(id!==uhrId||uhrFlug)return;
    const u=r.u||uhrNeu();if(!UH||u.n!==UH.n){UH=u;uhrPaint()}
    uhrPflege();
  }catch(e){if(e.code==='action')uhrFehlt=true;}
}
// Nur am Schreibgerät (nicht Meister): Uhr nach gespeicherter Runde anhalten, Strafzeile eintragen
function uhrPflege(){
  if(meister||!UH||uhrFlug||uhrNimmt)return;const g=uhrSpiel();if(!g||g.id!==uhrId)return;
  if(UH.on&&nRounds(g)>UH.row){uhrTun(u=>{u.on=0});return}
  const s=UH.pend[0];if(!s||busy()||ui.edit)return;
  uhrNimmt=true;
  uhrTun(u=>{u.pend.shift();u.done.push({...s,row:nRounds(g)})}).then(ok=>{
    const c=games.find(x=>x.id===g.id);if(!ok||!c)return;
    const k=c.rounds.length,leer=a=>{const x=(a||[]).slice(0,k);while(x.length<k)x.push(null);return x.concat(null)};
    persist({...c,rounds:[...c.rounds,c.players.map((_,i)=>i===s.p?-s.pts:0)],aces:leer(c.aces),jolly:leer(c.jolly),jm:leer(c.jm),pech:leer(c.pech),zu:[...c.zu,-1],hg:[...c.hg,-1],ts:[...c.ts,Date.now()],kor:[...c.kor,k],straf:[...(c.straf||[]),k]});
  }).finally(()=>{uhrNimmt=false});
}
function uhrZug(u){
  const ms=uhrMs(u),r=u.log[u.row]||(u.log[u.row]=[]),n=uhrSpiel().players.length;
  for(let i=0;i<n;i++)if(!r[i])r[i]=[0,0,0];
  const e=r[u.p];e[0]+=Math.round(ms/1000);e[1]++;
  if(ms>u.lim*1000){e[2]++;const c=uhrOver(u,u.p);if(c%4===0)u.due.push({p:u.p,c,dev:UHR_DEV});}
}
async function uhrStart(){
  if(meister){try{const r=await api('rev');if(r.rev!==rev)await load()}catch(e){}}
  const g=uhrSpiel();if(!g)return;
  uhrTun(u=>{const d=dealerAt(g,nRounds(g));u.on=1;u.pa=0;u.p=d<0?seq(g.players.length)[0]:d;u.t0=uhrJetzt();u.acc=0;u.row=nRounds(g)});
}
function uhrTaste(){
  if(!UH)return;if(!UH.on){uhrStart();return}
  uhrTun(u=>{if(u.pa){u.pa=0;u.t0=uhrJetzt()}else{u.acc=uhrMs(u);u.pa=1}});
}
function uhrWeiter(){
  const g=uhrSpiel();if(!g||!UH||!UH.on)return;if(UH.pa){uhrTaste();return}
  if(uhrMs(UH)<800)return; // Doppeltipp
  uhrTun(u=>{uhrZug(u);const q=seq(g.players.length);u.p=q[(q.indexOf(u.p)+1)%q.length];u.t0=uhrJetzt();u.acc=0});
}
const uhrStopp=()=>uhrTun(u=>{if(!u.on)return false;uhrZug(u);u.on=0});
function uhrStrafe(pts){
  uhrTun(u=>{const k=u.due.findIndex(d=>d.dev===UHR_DEV);if(k<0)return false;const d=u.due.splice(k,1)[0];
    if(pts)u.pend.push({sid:newId(),p:d.p,pts,c:d.c});if(u.on){u.t0=uhrJetzt();u.acc=0}}).then(uhrPflege);
}
let ausArm=0;
function uhrAus(){ // zweimal tippen
  const d=Date.now()-ausArm;if(d<300)return;
  if(d<3000){ausArm=0;uhrStopp();return}
  ausArm=Date.now();uhrPaint();setTimeout(uhrPaint,3100);
}
const uhrPunkte=(u,p)=>{const c=uhrOver(u,p),v=u.due.some(d=>d.p===p)?4:c%4;return [0,1,2,3].map(k=>`<i class="${k<v?'v':''}"></i>`).join('')};
function uhrPaint(){
  const g=uhrSpiel(),u=UH&&g&&g.id===uhrId?UH:null;
  uhrKopf(g,u);uhrMeister(g,u);uhrDialog(g,u);uhrSek();uhrWach(!!(meister&&u&&u.on));
}
function uhrKopf(g,u){
  const c=document.querySelector('.gcard');if(!c||!g||c.dataset.gid!==g.id)return;
  const ths=[...c.querySelectorAll('table.rt thead th')];if(!ths.length)return;
  const st=u&&u.on?(u.pa?'pa':'on'):'',arm=Date.now()-ausArm<3000;
  ths[0].innerHTML=`<button type="button" class="ub ${st}" data-uh="taste" aria-label="${st==='on'?'Pause':st==='pa'?'Weiter':'Sanduhr starten'}"${u?'':' disabled'}>${st==='on'?'<i class="ipz"></i>':st==='pa'?'<i class="ipl"></i>':SANDUHR}</button>${st?`<button type="button" class="ub stop${arm?' arm':''}" data-uh="aus" aria-label="Runde aus">${arm?'Aus?':'Aus'}</button>`:''}`;
  seq(g.players.length).forEach((p,k)=>{const th=ths[k+1];if(!th)return;
    let box=th.querySelector('.nz');
    if(!box){box=document.createElement('div');box.className='nz';while(th.firstChild)box.appendChild(th.firstChild);th.appendChild(box);th.insertAdjacentHTML('beforeend','<div class="pk"></div>')}
    const am=!!(u&&u.on&&u.p===p);th.classList.toggle('am',am);if(!am)th.classList.remove('rot','gelb');
    if(am){th.dataset.uh='weiter'}else delete th.dataset.uh;
    let s=box.querySelector('.sek');if(am&&!s){box.insertAdjacentHTML('beforeend',`<span class="sek">${SANDUHR}<b></b></span>`)}else if(!am&&s)s.remove();
    th.querySelector('.pk').innerHTML=u?uhrPunkte(u,p):'';
  });
  const z=c.querySelector('#zugzeit');if(z&&u&&document.activeElement!==z)z.value=u.lim;
}
function uhrMeister(g,u){
  let m=document.getElementById('meister');
  if(!meister){if(m)m.remove();return}
  if(!m){m=document.createElement('div');m.id='meister';m.innerHTML='<div class="mk"><b>Sanduhr Meister</b><button type="button" data-uh="zu" aria-label="Schließen">✕</button></div><button type="button" class="mf" data-uh="weiter"></button><div class="mu"><button type="button" data-uh="taste"></button><button type="button" data-uh="stopp">Runde aus</button></div>';document.body.appendChild(m)}
  const f=m.querySelector('.mf'),t=m.querySelector('[data-uh="taste"]');
  f.innerHTML=!g?(loaded?'<span class="mn">Kein Spiel</span>':''):u&&u.on?`<span class="mn">${esc(g.players[u.p])}</span><span class="sek"><b></b></span><span class="pk">${uhrPunkte(u,u.p)}</span>`:`<span class="mn">${SANDUHR}</span>`;
  t.textContent=u&&u.on?(u.pa?'Weiter':'Pause'):'Start';t.disabled=!u;m.querySelector('[data-uh="stopp"]').disabled=!(u&&u.on);
}
function uhrDialog(g,u){
  let o=document.getElementById('strafdlg');const d=u&&u.due.find(x=>x.dev===UHR_DEV);
  if(!d){if(o)o.remove();return}
  if(o&&o.dataset.k===d.p+'-'+d.c)return;if(o)o.remove();
  o=document.createElement('div');o.id='strafdlg';o.dataset.k=d.p+'-'+d.c;
  o.innerHTML=`<form><h3>Bestrafung</h3><b>${esc(g.players[d.p])}, ${d.c}× über ${u.lim} s</b><input inputmode="numeric" placeholder="Minuspunkte" aria-label="Minuspunkte"><div><button type="button" data-uh="keine">keine</button><button>Speichern</button></div></form>`;
  o.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const i=o.querySelector('input'),v=Math.abs(Number(i.value.trim()));if(!v||v%5||v>10000){i.classList.add('bad');return}i.blur();uhrStrafe(v)});
  document.body.appendChild(o);
}
let uhrVor=null;
function uhrSek(){
  if(!UH||!UH.on)return;const s=Math.floor(uhrMs(UH)/1000),rot=uhrMs(UH)>UH.lim*1000;
  document.querySelectorAll('.sek b').forEach(b=>{b.textContent=s+' s'});
  const gelb=!rot&&UH.lim>10&&uhrMs(UH)>=(UH.lim-10)*1000,zug=UH.row+'-'+UH.p+'-'+UH.t0;
  // Ton nur, wenn dieser Zug vorher noch im Limit war (nicht beim Neuladen)
  if(!rot)uhrVor=zug;else if(uhrVor===zug){uhrVor=null;if(!meister&&!UH.pa&&uhrSpiel())tune('zeit')}
  for(const e of[document.querySelector('.gcard th.am'),document.getElementById('meister')])if(e){e.classList.toggle('rot',rot);e.classList.toggle('gelb',gelb)}
}
async function uhrWach(an){
  try{if(an&&!wach&&navigator.wakeLock){wach=true;const w=await navigator.wakeLock.request('screen');wach=w;w.addEventListener('release',()=>{if(wach===w)wach=null})}
    else if(!an&&wach&&wach!==true){const w=wach;wach=null;await w.release()}}catch(e){wach=null}
}
function uhrModus(id){
  meister=id;try{id?sessionStorage.setItem('jolly-meister',id):sessionStorage.removeItem('jolly-meister')}catch(e){}
  if(!id){const m=document.getElementById('meister');if(m){m.remove()}render()}
  uhrPoll();uhrPaint();
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-uh],[data-meister]');if(!b)return;
  if(b.dataset.meister){uhrModus(b.dataset.meister);return}
  const a=b.dataset.uh;
  if(a==='taste')uhrTaste();else if(a==='weiter'){if(meister&&UH&&!UH.on)uhrStart();else uhrWeiter()}else if(a==='stopp')uhrStopp();else if(a==='aus')uhrAus();else if(a==='zu')uhrModus(null);else if(a==='keine')uhrStrafe(0);
});
document.addEventListener('change',e=>{if(e.target.id!=='zugzeit')return;const v=Math.round(Number(e.target.value));if(v>=5&&v<=600)uhrTun(u=>{u.lim=v});else uhrPaint();});
addEventListener('hashchange',uhrPoll);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){uhrPoll();uhrPaint()}});
// iOS spielt Töne erst, wenn der Ton nach einer Berührung freigegeben wurde
document.addEventListener('pointerdown',()=>{if(!UH||meister)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume()}catch(e){}});
setInterval(uhrSek,250);setInterval(uhrPoll,2500);
const knownPlayers=()=>{const c={};for(const g of games)for(const p of g.players)c[p]=(c[p]||0)+1;for(const p of [...(ui.extra||[]),...ui.sel])if(!(p in c))c[p]=0;return Object.keys(c).sort(byName)};
const parse=s=>{s=String(s||'').replace(/\s/g,'').replace(/[−–]/g,'-');if(!s)return 0;if(!/^[-+]?\d+([-+]\d+)*$/.test(s))return NaN;return s.match(/[-+]?\d+/g).reduce((a,b)=>a+Number(b),0)};
// Vorschlag Sitzordnung: letztes Spiel, Sieger und Verlierer tauschen die Plätze
function nextSeats(){
  const last=games.filter(g=>g.status==='done'&&g.rounds.length).sort(byDate).pop();
  if(!last)return null;
  const r=result(last),p=last.players.slice(),a=p.indexOf(r.win[0]),b=p.indexOf(r.lose[r.lose.length-1]);
  if(a>=0&&b>=0&&a!==b)[p[a],p[b]]=[p[b],p[a]];
  return {p,last,r};
}
function startGame(){
  if(ui.sel.length<2)return;
  const players=ui.sel.length===4?[ui.sel[0],ui.sel[1],ui.sel[3],ui.sel[2]]:ui.sel.slice();
  const g={id:newId(),players,rounds:[],aces:[],jolly:[],jm:[],zu:[],hg:[],pech:[],ts:[],kor:[],dealer:Math.max(-1,players.indexOf(ui.dealer)),target:1000,status:'active',date:(ui.dateSet&&ui.date)||today(),created:Date.now(),ended:0};
  ui.sel=[];ui.dealer=null;ui.prefill=true;ui.dateSet=false;ui.open=g.id;ui.done=null;persist(g);
}
function addRound(g){
  const d=ui.draft[g.id]||{},n=ui.neg[g.id]||{},a=ui.ace[g.id]||{},jo=ui.jol[g.id]||{},jn=ui.jmn[g.id]||{};
  const p=g.players.map((_,i)=>{const v=parse(d[i]);return isNaN(v)?NaN:(n[i]?-Math.abs(v):v)});
  if(p.some(isNaN)){ui.err='Bitte nur Zahlen eingeben, z. B. 85 oder 85+30.';render();return;}
  const isK=!!ui.kor[g.id];
  const leer=g.players.filter((_,i)=>!String(d[i]??'').trim());
  if(!isK&&leer.length){ui.err='Punkte fehlen: '+leer.join(', ');render();return;}
  const bad=g.players.filter((_,i)=>p[i]%5!==0);
  if(!isK&&bad.length){ui.err='Punkte gehen nur in 5er-Schritten. Bitte prüfen: '+bad.join(', ')+'.';render();return;}
  {const edK=ui.edit&&ui.edit.g===g.id?ui.edit.k:-1;if(!isK&&(edK<0||g.zu[edK]>=0)&&!(ui.zu[g.id]>=0)){ui.err='Bitte bei „Zu“ antippen, wer zugedreht hat.';render();return;}}
  ui.err='';
  const zr=isK?-1:(Number.isInteger(ui.zu[g.id])?ui.zu[g.id]:-1),hr=isK?-1:(Number.isInteger(ui.hg[g.id])?ui.hg[g.id]:-1);
  const pc=isK?null:(Object.values(ui.pech[g.id]||{}).some(Boolean)?g.players.map((_,i)=>(ui.pech[g.id]||{})[i]?1:0):null),ac=isK?null:g.players.map((_,i)=>a[i]||0),jl=isK?null:g.players.map((_,i)=>jo[i]||0),jmr=isK?null:g.players.map((_,i)=>jn[i]||0);
  ui.draft[g.id]={};ui.neg[g.id]={};ui.ace[g.id]={};ui.jol[g.id]={};ui.jmn[g.id]={};ui.zu[g.id]=-1;ui.hg[g.id]=-1;ui.pech[g.id]={};ui.kor[g.id]=false;
  const ed=ui.edit&&ui.edit.g===g.id?ui.edit.k:-1;ui.edit=null;
  if(ed>=0)zurueck(g.id);
  if(ed>=0){const rounds=g.rounds.slice(),aces=g.aces.slice(),jolly=g.jolly.slice(),jm=g.jm.slice(),zu=g.zu.slice(),hg=g.hg.slice(),pech=(g.pech||[]).slice();while(pech.length<g.rounds.length)pech.push(null);pech[ed]=pc;hg[ed]=hr;rounds[ed]=p;aces[ed]=ac;jolly[ed]=jl;jm[ed]=jmr;zu[ed]=zr;
    const kor=g.kor.filter(x=>x!==ed).concat(isK?[ed]:[]).sort((x,y)=>x-y);persist({...g,rounds,aces,jolly,jm,zu,hg,pech,kor});return;}
  const kor=isK?[...g.kor,g.rounds.length]:g.kor;
  const ng={...g,rounds:[...g.rounds,p],aces:[...g.aces,ac],jolly:[...g.jolly,jl],jm:[...g.jm,jmr],zu:[...g.zu,zr],hg:[...g.hg,hr],pech:[...(g.pech||[]),...Array(Math.max(0,g.rounds.length-(g.pech||[]).length)).fill(null),pc],ts:[...g.ts,Date.now()],kor};
  persist(ng);
  // Sobald jemand das Ziel erreicht: gleich feiern, beendet wird später mit „Spiel beenden“
  const hit=Math.max(...totals(g))<g.target&&Math.max(...totals(ng))>=g.target;
  const party=()=>{if(hit&&!g.ended){ui.party=ui.party||{};ui.party[g.id]=true;showEnd(ng,true);}};
  party();
}
// Spielende: Sieger feiern mit Konfetti, Verlierer bekommt Trost
// Spruch zufällig, aber nicht zweimal hintereinander derselbe
// Sprüche aus der Google-Tabelle (Blatt „Sprüche“)
let QW=null,QL=null;
function setQuotes(q){if(!Array.isArray(q)||!q.length){QW=QL=null;return}QW={};QL={};for(const x of q){if(!x||typeof x.p!=='string'||typeof x.t!=='string')continue;const m=x.k==='win'?QW:x.k==='lose'?QL:null;if(m)(m[x.p]||(m[x.p]=[])).push(x.t.slice(0,140));}}
// Spruch-Rad: jeder Spruch kommt einmal dran (gemischt), erst dann wird neu gemischt. Gemerkt pro Gerät.
function pickQ(map,p,kind){const a=map[p];if(!a||!a.length)return null;const key='jolly-rad-'+kind+'-'+p;let st=null;
  try{st=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}
  const sig=a.join('\u0001');if(!st||st.sig!==sig||!Array.isArray(st.left)||!st.left.length){const last=st&&st.last;const idx=a.map((_,i)=>i);
    for(let i=idx.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    if(idx.length>1&&a[idx[0]]===last)idx.push(idx.shift());st={sig,left:idx,last}}
  const i=st.left.shift();st.last=a[i];try{localStorage.setItem(key,JSON.stringify(st))}catch(e){}return a[i]}
function showEnd(g,pre){const old=document.getElementById('endp');if(old)old.remove();
  const r=result(g),t=totals(g),pl=places(g),n=g.players.length,pts=p=>t[g.players.indexOf(p)];
  const ord=g.players.map((p,i)=>({p,t:t[i],pl:pl[i]})).sort((a,b)=>a.pl-b.pl||b.t-a.t);
  const o=document.createElement('div');o.id='endp';o.setAttribute('role','alertdialog');o.tabIndex=-1;
  const cv=document.createElement('canvas');o.append(cv);
  const c=document.createElement('div');c.className='endc';
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const qs={};const q=(map,p,kind)=>{const t=qs[kind+p]||(qs[kind+p]=pickQ(map,p,kind));return t?el('p','quote','„'+t+'“'):null};
  const win=el('div','endw');win.append(el('div','crown','🏆'));
  r.win.forEach(p=>{const b=el('div','wname');const nb=el('b');[...p].forEach((ch,k)=>{const sp=el('span','lt',ch);sp.style.animationDelay=(0.35+k*0.09)+'s';nb.append(sp)});b.append(nb,el('span','wpts',pts(p)+' Punkte'));win.append(b);const qq=q(QW||{},p,'w');if(qq)win.append(qq);});
  win.append(el('div','wlab',r.win.length>1?'gewinnen!':'gewinnt!'));
  const mid=el('div','endm');ord.filter(x=>!r.win.includes(x.p)&&!r.lose.includes(x.p)).forEach(x=>mid.append(el('span',null,x.pl+'. '+x.p+' · '+x.t)));
  // Verlierer mit Regenwolke
  const los=el('div','endl');const cloud=el('div','cloud');cloud.append(el('span','cl','☁️'));for(let k=0;k<9;k++){const d=el('i','drop');d.style.left=(12+k*9)+'%';d.style.animationDelay=(k*0.17%1).toFixed(2)+'s';cloud.append(d);}
  los.append(cloud);const tears=el('div','tears');['😭','💔','🥀','😭','💧','💔'].forEach((e2,k)=>{const sp=el('span',null,e2);sp.style.left=(8+k*16)+'%';sp.style.animationDelay=(1.2+k*0.35)+'s';tears.append(sp)});los.append(tears);
  r.lose.forEach(p=>{const b=el('div','lname');b.append(el('b',null,'😢 '+p),el('span',null,pts(p)+' Punkte'));los.append(b);const qq=q(QL||{},p,'l');if(qq)los.append(qq);});
  c.append(win);if(mid.childNodes.length)c.append(mid);if(n>1)c.append(los);
  const tn=pre&&tieNeed(g);if(tn)c.append(el('p','endtie','Gleichstand '+(tn.kind==='win'?'an der Spitze':'am Ende')+': beim Beenden wird eine Karte gezogen.'));
  c.append(el('small',null,pre?'Tippen zum Schließen · danach „Spiel beenden“ drücken':'Tippen zum Schließen'));o.append(c);
  let raf=0;const close=()=>{cancelAnimationFrame(raf);o.remove();document.removeEventListener('keydown',esc)};const esc=e=>{if(e.key==='Escape')close()};const born=Date.now();
  o.addEventListener('click',()=>{if(Date.now()-born>600)close()});setTimeout(()=>document.addEventListener('keydown',esc),0);document.body.append(o);try{document.activeElement&&document.activeElement.blur()}catch(e){}
  if(navigator.vibrate)try{navigator.vibrate([60,40,60,40,180])}catch(e){}
  tune('win');if(n>1)setTimeout(()=>{if(o.isConnected)tune('lose')},2300);
  const fl=el('div','flash');o.append(fl);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  // Konfetti und Feuerwerk
  const dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;const x=cv.getContext('2d');x.scale(dpr,dpr);
  const col=['#1f8a5f','#3b7dd8','#e8a317','#d42433','#ffffff','#8e44ad','#ffd54a'];const rnd=(a,b)=>a+Math.random()*(b-a);
  const C=Array.from({length:Math.min(200,Math.round(W/4))},()=>({x:rnd(0,W),y:-20-rnd(0,H*.8),w:rnd(6,12),h:rnd(8,16),vx:rnd(-1.2,1.2),vy:rnd(2,5),r:rnd(0,6),vr:rnd(-.2,.2),c:col[Math.random()*col.length|0]}));
  const R=[],S=[];let nextR=0;const t0=performance.now();
  const KN=[];[[0,1],[W,-1]].forEach(([x0,dir])=>{for(let z=0;z<90;z++)KN.push({x:x0,y:H,vx:dir*rnd(3,11),vy:-rnd(9,19),r:rnd(0,6),vr:rnd(-.3,.3),w:rnd(6,11),h:rnd(9,15),c:col[Math.random()*col.length|0]});});
  const EM=['🎉','🥳','🍾','🏆','⭐','🎊'],ER=Array.from({length:Math.min(28,Math.round(W/22))},()=>({x:rnd(0,W),y:-rnd(30,H*1.2),vy:rnd(1.6,3.4),s:rnd(22,38),ch:EM[Math.random()*EM.length|0],r:rnd(-.4,.4)}));
  const step=now=>{const age=now-t0;x.clearRect(0,0,W,H);
    if(age<5200&&now>nextR){nextR=now+rnd(260,520);const side=W>700?(Math.random()<.5?rnd(W*.04,W*.26):rnd(W*.74,W*.96)):rnd(W*.1,W*.9);R.push({x:side,y:H+10,vx:rnd(-.6,.6),vy:-rnd(H/62,H/48),c:col[Math.random()*col.length|0],ty:W>700?rnd(H*.1,H*.45):rnd(H*.05,H*.2)});}
    for(let k=R.length-1;k>=0;k--){const q=R[k];q.x+=q.vx;q.y+=q.vy;q.vy+=0.12;
      x.fillStyle='rgba(255,236,160,1)';x.fillRect(q.x-2,q.y,4,12);for(let z=1;z<6;z++){x.fillStyle='rgba(255,180,80,'+(0.5-z*0.08)+')';x.fillRect(q.x-1+rnd(-1,1),q.y+10+z*5,2,4);}
      if(q.y<=q.ty||q.vy>=-1){R.splice(k,1);const m=60;for(let z=0;z<m;z++){const a=z/m*Math.PI*2,sp=rnd(2,6.5);S.push({x:q.x,y:q.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,c:Math.random()<.25?'#ffffff':q.c});}}}
    for(let k=S.length-1;k>=0;k--){const p=S[k];p.x+=p.vx;p.y+=p.vy;p.vx*=.97;p.vy=p.vy*.97+.06;p.life-=.012;if(p.life<=0){S.splice(k,1);continue}
      x.globalAlpha=p.life;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,3,0,Math.PI*2);x.fill();x.globalAlpha=1;}
    for(const k of KN){k.x+=k.vx;k.y+=k.vy;k.vy+=.28;k.vx*=.99;k.r+=k.vr;if(k.y<H+30){x.save();x.translate(k.x,k.y);x.rotate(k.r);x.fillStyle=k.c;x.fillRect(-k.w/2,-k.h/2,k.w,k.h*Math.abs(Math.cos(k.r*1.7)));x.restore();}}
    for(const e of ER){e.y+=e.vy;if(e.y>H+40){if(age<4200){e.y=-40;e.x=rnd(0,W)}else continue}x.save();x.translate(e.x,e.y);x.rotate(e.r+Math.sin(now/500+e.x)*.25);x.font=e.s+'px serif';x.textAlign='center';x.fillText(e.ch,0,0);x.restore();}
    let alive=R.length+S.length+KN.filter(k=>k.y<H+30).length+ER.filter(e=>e.y<H+40).length;
    for(const q of C){q.x+=q.vx+Math.sin(now/400+q.r)*.6;q.y+=q.vy;q.r+=q.vr;if(q.y>H+20){if(age<5000){q.y=-20;q.x=rnd(0,W)}else continue}alive++;
      x.save();x.translate(q.x,q.y);x.rotate(q.r);x.fillStyle=q.c;x.fillRect(-q.w/2,-q.h/2,q.w,q.h*Math.abs(Math.cos(q.r*1.7)));x.restore();}
    if(alive||age<5200)raf=requestAnimationFrame(step)};
  raf=requestAnimationFrame(step);}
// Kurze Klänge: Fanfare für den Sieger, trauriges Posaunen-„wah wah“ für den Verlierer
let AC=null;
function tune(kind){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t0=AC.currentTime+.05;
  const note=(f,t,d,type,vol,bend)=>{const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);if(bend)o.frequency.linearRampToValueAtTime(f*bend,t+d);
    fl.type='lowpass';fl.frequency.value=kind==='lose'?1200:3500;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.setValueAtTime(vol,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);
    o.connect(fl);fl.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.05);
    if(kind==='lose'&&d>.6){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=6;lg.gain.value=f*.03;l.connect(lg);lg.connect(o.frequency);l.start(t+.15);l.stop(t+d);}};
  if(kind==='win'){[[523,0,.14],[659,.15,.14],[784,.3,.14],[1047,.45,.5],[784,.98,.12],[1047,1.12,.7]].forEach(([f,t,d])=>{note(f,t0+t,d,'square',.07);note(f/2,t0+t,d,'triangle',.08);});}
  else if(kind==='zeit'){note(880,t0,.14,'square',.09);note(880,t0+.22,.22,'square',.09);}
  else{[[392,0,.42],[370,.45,.42],[349,.9,.42],[330,1.35,1.1]].forEach(([f,t,d],k)=>note(f,t0+t,d,'sawtooth',.09,k===3?.96:1));}
}catch(e){}}
function tieNeed(g){const{w,l}=tie(g),t=totals(g),mx=Math.max(...t),mn=Math.min(...t);if(mx===mn&&t.length>1&&!w)return {kind:'win',ps:g.players.slice()};
  const top=g.players.filter((_,i)=>t[i]===mx),bot=g.players.filter((_,i)=>t[i]===mn);
  if(top.length>1&&!w)return {kind:'win',ps:top};if(bot.length>1&&!l&&mx!==mn)return {kind:'lose',ps:bot};return null}
function finish(g){const need=tieNeed(g);if(need){ui.draw={g:g.id,...need,cards:null};render();return;}
  ui.done=g.id;ui.open='new';const fg={...g,status:'done',ended:g.ended||Date.now()};persist(fg);if(!g.ended&&!(ui.party&&ui.party[g.id]))showEnd(fg);}
// Karten ziehen bei Gleichstand: höchste Karte gewinnt, bei Verlierern verliert die niedrigste
const RK=['2','3','4','5','6','7','8','9','10','B','D','K','A'],SU=['♥','♦','♠','♣'];
function drawCards(){const d=ui.draw;let cards,ok=false;while(!ok){cards=d.ps.map(()=>({r:Math.floor(Math.random()*13),s:Math.floor(Math.random()*4)}));
  const best=d.kind==='win'?Math.max(...cards.map(c=>c.r)):Math.min(...cards.map(c=>c.r));ok=cards.filter(c=>c.r===best).length===1;}
  const best=d.kind==='win'?Math.max(...cards.map(c=>c.r)):Math.min(...cards.map(c=>c.r));d.cards=cards;d.res=d.ps[cards.findIndex(c=>c.r===best)];d.anim=true;render();requestAnimationFrame(()=>requestAnimationFrame(()=>{document.querySelectorAll('.pc').forEach(e=>e.classList.add('flip'));d.anim=false;}));}
function drawHtml(){const d=ui.draw;if(!d)return '';const g=games.find(x=>x.id===d.g);if(!g){ui.draw=null;return '';}
  return `<div class="ov" role="dialog" aria-modal="true"><div class="ovc"><h2>Gleichstand${d.kind==='win'?' um den Sieg':' am Ende'}!</h2>
  <p class="sub">${esc(d.ps.join(', '))} ${d.kind==='win'?'haben gleich viele Punkte ganz vorne':'sind gemeinsam Letzter'}. ${d.kind==='win'?'Die höchste Karte gewinnt.':'Die niedrigste Karte verliert.'}</p>
  <div class="cards">${d.ps.map((p,i)=>{const c=d.cards&&d.cards[i];return `<div class="pc${c&&!d.anim?' flip':''}${d.res===p?' hit':''}" style="--d:${i*.35}s"><div class="pci"><div class="back"></div><div class="face${c&&c.s<2?' red':''}">${c?`<b>${RK[c.r]}</b><span>${SU[c.s]}</span>`:''}</div></div><strong>${esc(p)}</strong></div>`}).join('')}</div>
  ${d.cards?`<p class="drawres">${esc(d.res)} ${d.kind==='win'?'gewinnt das Spiel!':'verliert das Spiel.'}</p><div class="row jc"><button class="pri" data-drawok>Übernehmen</button><button class="ghost" data-drawgo>Nochmal ziehen</button></div>`
   :`<div class="row jc"><button class="pri" data-drawgo>Karten ziehen</button><button class="ghost" data-drawx>Abbrechen</button></div>`}</div></div>`}
/* ---------- Diagramme ---------- */
// Sitz → Platznummer im Uhrzeigersinn (Wohnzimmer oben, Garten unten): links oben 1, rechts oben 2, rechts unten 3, links unten 4
const seatNo=k=>[1,2,4,3][k]||k+1;
const omap=(g,f)=>seq(g.players.length).map(i=>f(g.players[i],i));
// Spielerbilder liegen in der Google-Tabelle (nur mit Zugangscode), das Gerät merkt sie sich
const BILDER='jolly-bilder';let BILD={};
function setBilder(b){for(const [n,d] of Object.entries(b||{}))if(/^sitz[1-4]$/.test(n)&&/^[A-Za-z0-9+/]+=*$/.test(d))BILD[n]=URL.createObjectURL(new Blob([Uint8Array.from(atob(d),c=>c.charCodeAt(0))],{type:'image/webp'}));}
try{setBilder(JSON.parse(localStorage.getItem(BILDER)))}catch(e){}
function loadBilder(){if(Object.keys(BILD).length)return;api('bilder').then(r=>{setBilder(r.bilder);try{localStorage.setItem(BILDER,JSON.stringify(r.bilder))}catch(e){}if(Object.keys(BILD).length&&!busy())render();}).catch(()=>{});}
const seatImg=(k,sz)=>BILD['sitz'+(k+1)]?`<img class="seat" src="${BILD['sitz'+(k+1)]}" alt="Platz ${seatNo(k)}" width="${sz}" height="${sz}">`:'';
const charts=[];let obs=[];
function niceTicks(lo,hi,n){const span=hi-lo||1,raw=span/n,p=10**Math.floor(Math.log10(raw)),st=[1,2,5,10].map(m=>m*p).find(s=>s>=raw);const a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,t=[];for(let v=a;v<=b+1e-9;v+=st)t.push(Math.round(v));return t}
function tipAt(fig,html,x,y){const t=fig.querySelector('.tip');t.innerHTML=html;t.style.display='block';const W=fig.clientWidth,w=t.offsetWidth;t.style.left=Math.min(Math.max(0,x+12),W-w)+'px';t.style.top=Math.max(0,y-t.offsetHeight-8)+'px'}
const tipRows=(rows)=>rows.map(r=>`<div><span><i style="background:${r.c}"></i>${esc(r.n)}</span><b>${esc(r.v)}</b></div>`).join('');
// Glatte Linie: auf ca. 1 Punkt je 6 px ausdünnen, dann monotone Kurve (kein Überschwingen)
function smoothPath(v,X,Y,iw){const n=v.length;if(n<2)return n?`M${X(0)} ${Y(v[0])}`:'';
  const k=Math.max(1,Math.ceil(n/Math.max(8,iw/6)));const idx=[];for(let i=0;i<n;i+=k)idx.push(i);if(idx[idx.length-1]!==n-1)idx.push(n-1);
  const p=idx.map(i=>[X(i),Y(v[i])]),m=p.length,d=[],t=new Array(m).fill(0);
  for(let i=0;i<m-1;i++)d.push((p[i+1][1]-p[i][1])/((p[i+1][0]-p[i][0])||1));
  t[0]=d[0];t[m-1]=d[m-2];for(let i=1;i<m-1;i++)t[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<m-1;i++){if(d[i]===0){t[i]=0;t[i+1]=0;continue}const a1=t[i]/d[i],b1=t[i+1]/d[i],s=a1*a1+b1*b1;if(s>9){const tau=3/Math.sqrt(s);t[i]=tau*a1*d[i];t[i+1]=tau*b1*d[i];}}
  let s=`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for(let i=0;i<m-1;i++){const h=(p[i+1][0]-p[i][0])/3;s+=`C${(p[i][0]+h).toFixed(1)} ${(p[i][1]+t[i]*h).toFixed(1)} ${(p[i+1][0]-h).toFixed(1)} ${(p[i+1][1]-t[i+1]*h).toFixed(1)} ${p[i+1][0].toFixed(1)} ${p[i+1][1].toFixed(1)}`;}
  return s;}
let gradN=0;
const gradDef=(id,c,a,b)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${c};stop-opacity:${a}"/><stop offset="1" style="stop-color:${c};stop-opacity:${b}"/></linearGradient>`;
function lineChart(fig,o){
  const s=fig.querySelector('svg'),gid='g'+(++gradN),grad=(k,c,a,b)=>gradDef(gid+k,c,a,b);
  const draw=()=>{
    const W=fig.clientWidth,H=fig.clientHeight;if(!W)return;
    const n=o.x.length,small=W<520,L=40,R=46,T=10,B=24,iw=W-L-R,ih=H-T-B;
    const all=o.series.flatMap(q=>q.v).concat(o.target?[o.target]:[]);
    const ticks=o.nozero?niceTicks(Math.min(...all)-10,Math.max(...all)+10,small?3:4):niceTicks(Math.min(0,...all),Math.max(1,...all),small?3:4),lo=ticks[0],hi=ticks[ticks.length-1];
    const X=i=>L+(n<2?iw/2:i/(n-1)*iw),Y=v=>T+ih-(v-lo)/(hi-lo)*ih;
    let h=ticks.map(v=>`<line x1="${L}" x2="${L+iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('');
    if(lo<0)h+=`<line x1="${L}" x2="${L+iw}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mute)" stroke-opacity=".5"/>`;
    if(o.target)h+=`<line x1="${L}" x2="${L+iw}" y1="${Y(o.target)}" y2="${Y(o.target)}" stroke="var(--red)" stroke-dasharray="4 4"/><text x="${L+iw}" y="${Y(o.target)-5}" text-anchor="end">Ziel ${o.target}</text>`;
    const step=Math.max(1,Math.ceil(n/(small?4:7)));
    for(let i=0;i<n;i+=step)h+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${esc(o.x[i])}</text>`;
    const best=Math.max(...o.series.map(q=>q.v[n-1])),P=o.series.map(q=>smoothPath(q.v,X,Y,iw));
    if(n>1)o.series.forEach((q,j)=>h+=grad('l'+j,q.c,q.v[n-1]===best?.3:.08,0)+`<path d="${P[j]}L${X(n-1)} ${Y(Math.max(lo,0))}L${X(0)} ${Y(Math.max(lo,0))}Z" fill="url(#${gid}l${j})"/>`);
    o.series.forEach((q,j)=>h+=`<path d="${P[j]}" fill="none" stroke="${q.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`);
    // Direktbeschriftung am Linienende, gegen Überlappung verschoben
    const ends=o.series.map(q=>({q,y:Y(q.v[n-1])})).sort((a,b)=>a.y-b.y);
    for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<14)ends[i].y=ends[i-1].y+14;
    for(const e of ends)h+=`<text class="dl" x="${L+iw+6}" y="${e.y+4}">${esc(e.q.n)}</text>`;
    h+=`<g class="hov"></g><rect x="${L}" y="${T}" width="${iw}" height="${ih}" fill="transparent" class="hit"/>`;
    s.innerHTML=h;
    const hit=s.querySelector('.hit'),hov=s.querySelector('.hov');
    const move=ev=>{const r=s.getBoundingClientRect(),x=ev.clientX-r.left;const i=Math.max(0,Math.min(n-1,Math.round(n<2?0:(x-L)/iw*(n-1))));
      hov.innerHTML=`<line x1="${X(i)}" x2="${X(i)}" y1="${T}" y2="${T+ih}" stroke="var(--mute)" stroke-opacity=".6"/>`+o.series.map(q=>`<circle cx="${X(i)}" cy="${Y(q.v[i])}" r="4.5" fill="${q.c}" stroke="var(--card)" stroke-width="2"/>`).join('');
      tipAt(fig,`<b>${esc(o.tip(i))}</b>`+tipRows(o.series.map(q=>({n:q.n,c:q.c,v:q.v[i]})).sort((a,b)=>b.v-a.v)),X(i),ev.clientY-r.top)};
    hit.addEventListener('pointermove',move);hit.addEventListener('pointerdown',move);
    hit.addEventListener('pointerleave',()=>{hov.innerHTML='';fig.querySelector('.tip').style.display='none'});
  };
  const ro=new ResizeObserver(draw);ro.observe(fig);obs.push(ro);
}
function barChart(fig,o){ // gruppierte Säulen
  const s=fig.querySelector('svg'),gid='g'+(++gradN);
  const draw=()=>{
    const W=fig.clientWidth,H=fig.clientHeight;if(!W)return;
    const n=o.cats.length,m=o.series.length,small=W<520,L=30,R=6,T=o.labels?20:10,B=24,iw=W-L-R,ih=H-T-B;
    const mxv=o.stack?Math.max(1,...o.cats.map((_,i)=>o.series.reduce((a,q)=>a+(q.v[i]||0),0))):Math.max(1,...o.series.flatMap(q=>q.v));const ticks=niceTicks(0,mxv,small?3:4),hi=ticks[ticks.length-1];
    const gw=iw/n,bwm=n*m<=16?40:22,bw=Math.max(2,Math.min(bwm,(gw*.78-(m-1)*2)/m)),Y=v=>T+ih-v/hi*ih;
    let h=ticks.map(v=>`<line x1="${L}" x2="${L+iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')+o.series.map((q,j)=>gradDef(gid+'b'+j,q.c,.65,1)).join('');
    const step=Math.max(1,Math.ceil(n/Math.max(2,Math.floor(iw/(o.lw||58)))));
    o.cats.forEach((c,i)=>{if(o.stack){const sw=Math.max(3,Math.min(n<=8?48:26,gw*.62)),x=L+i*gw+(gw-sw)/2;let acc=0;const segs=o.series.map(q=>({q,v:q.v[i]||0})).filter(z=>z.v);
      segs.forEach((z,j)=>{const y0=Y(acc),y1=Y(acc+z.v);acc+=z.v;const top=j===segs.length-1,r=top?Math.min(10,sw/2,y0-y1):0,gap=j?1.5:0;
        h+=`<path d="M${x} ${y0-gap}V${y1+r}${r?`Q${x} ${y1} ${x+r} ${y1}H${x+sw-r}Q${x+sw} ${y1} ${x+sw} ${y1+r}`:`H${x+sw}`}V${y0-gap}Z" fill="url(#${gid}b${o.series.indexOf(z.q)})"/>`});
      if(o.labels&&acc)h+=`<text class="vl" x="${x+sw/2}" y="${Y(acc)-5}" text-anchor="middle">${acc}</text>`;}
    const x0=L+i*gw+(gw-(m*bw+(m-1)*2))/2;if(!o.stack)
      o.series.forEach((q,j)=>{const v=q.v[i];if(!v)return;const x=x0+j*(bw+2),y=Y(v),r=Math.min(10,bw/2,(T+ih-y)/2);
        h+=`<path d="M${x} ${T+ih-r}V${y+r}Q${x} ${y} ${x+r} ${y}H${x+bw-r}Q${x+bw} ${y} ${x+bw} ${y+r}V${T+ih-r}Q${x+bw} ${T+ih} ${x+bw-r} ${T+ih}H${x+r}Q${x} ${T+ih} ${x} ${T+ih-r}Z" fill="url(#${gid}b${j})"/>`;
        if(o.labels&&bw>=13)h+=`<text class="vl" x="${x+bw/2}" y="${y-5}" text-anchor="middle">${o.fmt?o.fmt(v):v}</text>`});
      if(i%step===0)h+=`<text x="${L+i*gw+gw/2}" y="${H-6}" text-anchor="middle">${esc(c)}</text>`;
      h+=`<rect x="${L+i*gw}" y="${T}" width="${gw}" height="${ih}" fill="transparent" data-i="${i}" class="hit"/>`;});
    h+=`<line x1="${L}" x2="${L+iw}" y1="${T+ih}" y2="${T+ih}" stroke="var(--mute)" stroke-opacity=".5"/>`;
    s.innerHTML=h;
    s.querySelectorAll('.hit').forEach(el=>{const i=+el.dataset.i;const show=ev=>{const r=s.getBoundingClientRect();el.setAttribute('fill','var(--grid)');el.setAttribute('fill-opacity','.5');
      tipAt(fig,`<b>${esc(o.tipT(i))}</b>`+tipRows(o.keep?o.series.map(q=>({n:q.n,c:q.c,v:q.v[i]})):o.series.map(q=>({n:q.n,c:q.c,v:q.v[i]})).sort((a,b)=>b.v-a.v)),L+i*gw+gw/2,ev.clientY-r.top)};
      el.addEventListener('pointermove',show);el.addEventListener('pointerdown',show);
      el.addEventListener('pointerleave',()=>{el.setAttribute('fill','transparent');fig.querySelector('.tip').style.display='none'})});
  };
  const ro=new ResizeObserver(draw);ro.observe(fig);obs.push(ro);
}
function fig(type,o){charts.push({type,o});return `<div class="fig" data-c="${charts.length-1}"><svg aria-hidden="true"></svg><div class="tip"></div></div>`}
const seg=(items,cur,attr)=>`<div class="seg">${items.map(([v,l])=>`<button class="chip${String(v)===String(cur)?' on':''}" data-${attr}="${v}">${l}</button>`).join('')}</div>`;
/* ---------- Ansichten ---------- */
function renderNew(){
  const known=knownPlayers(),ns=nextSeats();
  if(ui.prefill&&ns)ui.sel=ns.p.length===4?seq(4).map(i=>ns.p[i]):ns.p.slice();
  let done='';
  const dg=ui.done&&games.find(g=>g.id===ui.done);
  if(dg){const r=result(dg);done=`<section class="card"><h2>Spiel beendet</h2><div class="res"><div class="w"><span class="mute">Gewonnen</span><b>${esc(r.win.join(' & '))}</b><span class="mute">${Math.max(...r.t)} Punkte</span></div><div class="l"><span class="mute">Verloren</span><b>${esc(r.lose.join(' & '))}</b><span class="mute">${Math.min(...r.t)} Punkte</span></div></div></section>`;}
  return done+`<section class="card"><h2>Neues Spiel</h2>
  <p class="sub">${ns&&ui.prefill?`Sitzordnung automatisch vom ${esc(short(ns.last.date))} übernommen, ${esc(ns.r.win[0])} (Sieger) und ${esc(ns.r.lose[ns.r.lose.length-1])} (Verlierer) haben getauscht. Passt sie, einfach starten.`:'Spieler der Reihe nach antippen, der erste kommt auf Platz 1.'}</p>
  <div class="tisch"><div class="tl">Wohnzimmer</div><div class="seats tg">${[0,1,2,3].map(k=>{const j=seatNo(k)-1,n=ui.sel[j];return `<div class="${n?'':'free'}">${seatImg(k,64)}<span class="pn">Platz ${seatNo(k)}</span>${esc(n||'frei')}${n?`<span style="margin-top:4px">${formHtml(n,5)}</span>`:''}</div>`}).join('')}<span class="cw" title="im Uhrzeigersinn">↻</span></div><div class="tl">Garten</div></div>
  <div class="chips">${known.map(n=>{const k=ui.sel.indexOf(n);return `<button class="chip${k>=0?' on':''}" data-pick="${esc(n)}">${k>=0?`<b>${k+1}</b>`:''}${esc(n)}</button>`}).join('')}</div>
  <h3 style="margin:16px 0 4px">Wer teilt zuerst aus?</h3>
  <div class="chips">${ui.sel.length?ui.sel.map(n=>`<button class="chip${ui.dealer===n?' on':''}" data-dealer="${esc(n)}">${esc(n)}</button>`).join(''):'<span class="mute">Zuerst die Plätze besetzen.</span>'}</div>
  <p class="mute mb12">Danach wird im Uhrzeigersinn weitergegeben: Platz 1, 2, 3, 4.</p>
  <form class="row" id="addP"><input id="pname" placeholder="Neuer Spieler" maxlength="12" pattern="[0-9A-Za-zÄÖÜäöüß .\-]+" title="Buchstaben, Ziffern, Punkt, Bindestrich" autocomplete="off" style="flex:1 1 180px;width:auto"><button>Hinzufügen</button></form>
  <div class="row mt14"><label style="flex:0 1 220px">Datum<input id="gdate" type="date" value="${esc(ui.dateSet&&ui.date?ui.date:today())}"></label></div>
  <p class="mute">Gespielt wird bis 1.000 Punkte, die meisten Punkte gewinnen.</p>
  <div class="row"><button class="pri" id="start"${ui.sel.length<2?' disabled':''}>Spiel starten</button>${ui.sel.length?'<button class="ghost" id="clr">Neu zuordnen</button>':''}${ns&&!ui.prefill?'<button class="ghost" id="preset">Wie letztes Spiel</button>':''}</div></section>`;
}
// Spielrichtung am Tisch: im Uhrzeigersinn, Platz 1, 2, 3, 4 (Sitze 0, 1, 3, 2)
const seq=n=>n===4?[0,1,3,2]:[...Array(n).keys()];
const dealerAt=(g,m)=>{if(g.dealer<0)return -1;const q=seq(g.players.length);return q[(q.indexOf(g.dealer)+m)%q.length]};
const predOf=(n,i)=>{const q=seq(n);return q[(q.indexOf(i)-1+n)%n]};
// Summenfarbe: Erster grün, Letzter rot, dazwischen je nach Abstand zum Ersten
function sumCls(t,i){const mx=Math.max(...t),mn=Math.min(...t);if(mx===mn||t[i]===mx)return mx===mn?'':'s1';if(t[i]===mn)return 's4';return 1+t.filter(v=>v>t[i]).length===2?'s2':'s3'}
// Eingaben der laufenden Runde beiseitelegen, solange eine alte Runde bearbeitet wird
const FELDER=['draft','neg','jol','ace','jmn','zu','hg','pech','kor'];
function zurueck(gid){const m=ui.merk&&ui.merk[gid];if(!m)return;FELDER.forEach(f=>{ui[f][gid]=m[f]});delete ui.merk[gid];}
function startEdit(g,k){
  if(!(ui.edit&&ui.edit.g===g.id))(ui.merk||(ui.merk={}))[g.id]=Object.fromEntries(FELDER.map(f=>[f,ui[f][g.id]]));
  ui.arm=null;ui.edit={g:g.id,k};ui.err='';
  ui.draft[g.id]=Object.fromEntries(g.rounds[k].map((v,i)=>[i,String(v)]));ui.neg[g.id]={};
  ui.jol[g.id]=Object.fromEntries(g.players.map((_,i)=>[i,(g.jolly[k]||[])[i]||0]));
  ui.ace[g.id]=Object.fromEntries(g.players.map((_,i)=>[i,(g.aces[k]||[])[i]||0]));
  ui.jmn[g.id]=Object.fromEntries(g.players.map((_,i)=>[i,jMinus(g,k,i)]));
  ui.jol[g.id]=Object.fromEntries(g.players.map((_,i)=>[i,jPlus(g,k,i)]));
  ui.zu[g.id]=g.zu[k];ui.hg[g.id]=g.hg[k];ui.pech[g.id]=Object.fromEntries(g.players.map((_,i)=>[i,!!((g.pech||[])[k]||[])[i]]));
  ui.kor[g.id]=g.kor.includes(k);render();
}
const isPech=(g,k,i)=>!!((g.pech||[])[k]||[])[i];
const roundNo=(g,k)=>k+1-g.kor.filter(x=>x<k).length;
// Mittlere Plätze: Farbe je nach Abstand zu Platz 1 (grün) und letztem Platz (rot)
function roundTable(g,editable,entry){
  const run=g.players.map(()=>0),n=g.players.length,t=totals(g);
  return `<div class="rtw"><table class="rt"><thead><tr><th aria-label="Runde"></th>${omap(g,(p,i)=>`<th${editable?` style="--w:${Math.max(0,Math.min(100,t[i]/(g.target||1000)*100))}%;--c:${colorOf(p)}"`:''}>${editable||n!==4?'':seatImg(i,64)}${esc(p)}${(g.status!=='done'?dealerAt(g,nRounds(g))===i:g.dealer===i)?`<sup class="fd" title="${g.status!=='done'?'gibt jetzt':'hat als Erster gegeben'}">*</sup>`:''}</th>`).join('')}</tr></thead><tbody>${g.rounds.map((r,k)=>{const a=g.aces[k];const ed=editable&&ui.edit&&ui.edit.g===g.id&&ui.edit.k===k;const cyc=!g.kor.includes(k)&&(()=>{const m=k-g.kor.filter(x=>x<k).length,e=m+(isSam(g,k)?g.sammel.n:1);return Math.floor(e/n)>Math.floor(m/n)&&e%n===0})()&&k<g.rounds.length-1;return `<tr class="${g.kor.includes(k)?'kor':''}${cyc?' cyc':''}${editable?' editable':''}${ed?' editing':''}${editable&&ui.arm&&ui.arm.g===g.id&&ui.arm.k===k?' arm':''}"${editable?` data-edit="${k}" title="Antippen zum Bearbeiten"`:''}><td>${editable&&ui.arm&&ui.arm.g===g.id&&ui.arm.k===k?'<small>ändern?</small>':g.kor.includes(k)?((g.straf||[]).includes(k)?'<small>Strafe</small>':'Korr.'):(()=>{const m=k-g.kor.filter(x=>x<k).length,dl=dealerAt(g,m);return (isSam(g,k)?`${m+1}–${m+g.sammel.n}<small>zusammen­gefasst</small>`:(m+1))+(dl>=0?`<small>${esc(g.players[dl])}</small>`:'')})()}</td>${seq(n).map(i=>{const v=r[i];run[i]+=v;const hc=v<=-100?' n2':v<0?' n1':v>=200?' g2':v>=150?' g1':'';const hl=ui.hl&&ui.hl.g===g.id&&ui.hl.k===k&&(ui.hl.i==null||ui.hl.i===i);return `<td class="${hc}${hl?' hl':''}"><div class="z3"><span class="st${run[i]<0?' neg':''}">${run[i]}</span><small class="${v<=-100?'n2':v<0?'n1':v>=200?'p2':v>=150?'p1':''}"><span class="dv">${v>0?'+':v<0?'−':'±'}${Math.abs(v)}</span>${(()=>{const jp=jPlus(g,k,i),jn=jMinus(g,k,i),av=a&&a[i],z=g.zu[k]===i,hgl=g.hg[k]===i,pe=!!((g.pech||[])[k]||[])[i];return jp||jn||av||z||hgl||pe?`<span class="mk">${pe?`<em class="pe" title="keine Chance">${ICPC}</em>`:''}${hgl?'<em class="hgm" title="Handglatte">★</em>':z?`<em class="zu" title="hat zugedreht">${ICZU}</em>`:''}${jp?`<em class="jp">${jp} J</em>`:''}${jn?`<em class="jn">−${jn} J</em>`:''}${av?`<em class="ak">${av} A</em>`:''}</span>`:''})()}</small></div></td>`}).join('')}</tr>`}).join('')}</tbody><tfoot>${entry||''}<tr class="sum"><td>Σ</td>${seq(n).map(i=>{const v=t[i];return `<td class="${sumCls(t,i)}">${v}</td>`}).join('')}</tr>${editable?chanceRow(g):''}${(()=>{const wc=editable?winChance(g):null,mk=g.jolly.some(a=>a&&a.some(Boolean))||g.jm.some(a=>a&&a.some(Boolean))||g.aces.some(a=>a&&a.some(Boolean))||g.zu.some(x=>x>=0)||g.hg.some(x=>x>=0)||(g.pech||[]).some(a=>a&&a.some(Boolean));return mk||wc?`<tr class="prog xtr${mk?'':' nur'}"><td>Extra</td>${seq(n).map(i=>{const jp=g.rounds.reduce((x,_,k)=>x+jPlus(g,k,i),0),jn=g.rounds.reduce((x,_,k)=>x+jMinus(g,k,i),0),ac=g.aces.reduce((x,a)=>x+(a?a[i]:0),0),zc=g.zu.filter(x=>x===i).length,hc=g.hg.filter(x=>x===i).length,pc=(g.pech||[]).filter(a=>a&&a[i]).length;return `<td><span class="mk">${pc?`<em class="pe pen" title="${pc}× keine Chance">${ICPC}${pc}</em>`:''}${zc?`<em class="zu" title="${zc}× zugedreht">${ICZU}${zc}</em>`:''}${hc?`<em class="hgm" title="${hc}× Handglatte">★${hc}</em>`:''}${jp?`<em class="jp">${jp} J</em>`:''}${jn?`<em class="jn">−${jn} J</em>`:''}${ac?`<em class="ak">${ac} A</em>`:''}</span>${wc?`<span class="xc${wc[i]===Math.max(...wc)?' top':''}">${Math.round(wc[i]*100)}\u202f%</span>`:''}</td>`}).join('')}</tr>`:''})()}</tfoot></table></div>`;
}
function entryRow(g){
  const d=ui.draft[g.id]||{},ac=ui.ace[g.id]||{},jo=ui.jol[g.id]||{},ed=ui.edit&&ui.edit.g===g.id,n=g.players.length;
  const m=nRounds(g),dl=dealerAt(g,m);
  const lab=ed?`${g.kor.includes(ui.edit.k)?'Korr.':roundNo(g,ui.edit.k)}<small>ändern</small>`:`${m+1}${dl>=0?`<small>${esc(g.players[dl])}</small>`:''}`;
  return `<tr class="inrow"><td>${lab}</td>${omap(g,(p,i)=>`<td class="ent"><input id="p${i}" data-i="${i}" inputmode="numeric" enterkeyhint="${seq(n).indexOf(i)<n-1?'next':'done'}" autocomplete="off" placeholder="Pkt." aria-label="Punkte ${esc(p)}" value="${esc(d[i]??'')}"${ui.err&&!ui.kor[g.id]&&(isNaN(parse(d[i]))||parse(d[i])%5!==0)?' class="bad"':''}><div class="tg">${cntBtn(g,"jl",i,jo[i])}${cntBtn(g,"jn",i,(ui.jmn[g.id]||{})[i])}${cntBtn(g,"ac",i,ac[i])}<button type="button" class="zub${ui.zu[g.id]===i?' on':''}" data-zu="${i}" aria-pressed="${ui.zu[g.id]===i}"${ui.hg[g.id]>=0?' disabled':''} aria-label="${esc(p)} hat zugedreht">${ui.zu[g.id]===i?ICZU:ICZU.replace('class="ilk"','class="ilk off"')}</button><button type="button" class="zub hgb${ui.hg[g.id]===i?' on':''}" data-hgl="${i}" aria-pressed="${ui.hg[g.id]===i}" aria-label="${esc(p)} hatte eine Handglatte">${ui.hg[g.id]===i?'<svg viewBox="0 0 20 20" aria-hidden="true" class="st"><path d="M10 2.6l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true" class="st off"><path d="M10 2.6l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/></svg>'}</button><button type="button" class="zub pcb${(ui.pech[g.id]||{})[i]?' on':''}" data-pech="${i}" aria-pressed="${!!(ui.pech[g.id]||{})[i]}" aria-label="${esc(p)} hatte keine Chance">${(ui.pech[g.id]||{})[i]?ICPC:ICPC.replace('class="ipc"','class="ipc off"')}</button></div></td>`).join('')}</tr>`;
}
// Sitzordnung im laufenden Spiel: players[k] sitzt auf Tischfeld k
function seatLeg(g){if(g.players.length!==4)return '';const d=dealerAt(g,nRounds(g)),c=k=>`<div>${seatImg(k,20)}<span class="pn">${seatNo(k)}</span>${esc(g.players[k])}${d===k?'<sup class="fd" title="gibt jetzt">*</sup>':''}</div>`;
  return `<div class="sleg"><span class="tl">Wohnzimmer</span>${c(0)}${c(1)}${c(2)}${c(3)}<span class="tl">Garten</span></div>`}
function renderGame(g){
  const t=totals(g),n=g.players.length;
  const order=g.players.map((_,i)=>i).sort((a,b)=>t[b]-t[a]);
  const reached=t.some(v=>v>=g.target),ed=ui.edit&&ui.edit.g===g.id;
  return `${reached?`<div class="goal mb12"><span>${(()=>{const tn=tieNeed(g);return tn?`Gleichstand ${tn.kind==='win'?'an der Spitze':'am Ende'} (${esc(tn.ps.join(', '))}). Beim Beenden wird eine Karte gezogen.`:`${esc(g.players[order[0]])} hat 1.000 erreicht. Beim Beenden gewinnt ${esc(g.players[order[0]])}, ${esc(g.players[order[n-1]])} verliert.`})()}</span></div>`:''}
  <section class="card gcard" data-gid="${esc(g.id)}"><div class="ch"><h2>Runden</h2><label class="gdl">Datum <input type="date" class="gdi" data-gdate="${esc(g.id)}" value="${esc(g.date)}"></label></div>
  <form class="roundf inl" data-g="${esc(g.id)}">${roundTable(g,true,entryRow(g))}
  ${ui.kor[g.id]?`<p class="err" style="background:#fff4d6;color:#5a4100">Korrektur-Modus: Diese Zeile zählt nicht als Runde, Werte wie +1 sind erlaubt.</p>`:''}
  ${ui.err?`<p class="err" role="alert">${esc(ui.err)}</p>`:''}
  <div class="savebar">${ed?`<button class="pri">${g.kor.includes(ui.edit.k)?'Korrektur':'Runde '+roundNo(g,ui.edit.k)} speichern</button><button type="button" class="ghost" data-cancel>Abbrechen</button>`:reached?`<button type="button" class="pri" data-finish>Spiel speichern</button>`:`<button class="pri">Runde ${nRounds(g)+1} speichern</button>`}</div></form>
  <details class="more"><summary aria-label="Weitere Aktionen">Weitere Aktionen</summary><div class="mm"><div data-wp="${esc(g.id)}" class="mb12"></div><label class="zz">Zugzeit <input type="number" id="zugzeit" inputmode="numeric" min="5" max="600" value="30"> s</label><div class="row">${g.rounds.length&&!ed?`<button type="button" class="ghost sm" data-undo data-g2="${esc(g.id)}">Letzte Runde löschen</button>`:''}<button class="ghost sm" data-finish>Spiel beenden</button><button class="ghost sm danger" data-del="${esc(g.id)}">${ui.confirm===g.id?'Wirklich verwerfen?':'Verwerfen'}</button></div></div></details></section>`;
}
function renderSpiel(){
  const act=games.filter(g=>g.status==='active').sort((a,b)=>b.created-a.created);
  const g=ui.open==='new'?null:(act.find(x=>x.id===ui.open)||act[0]);
  const top=act.length?`<div class="gtop"><div class="chips">${act.map(x=>`<button class="chip fchip${g&&x.id===g.id?' on':''}" data-open="${esc(x.id)}">${esc(short(x.date)+' '+x.players.join(' '))}</button>`).join('')}<button class="chip fchip${g?'':' on'}" data-open="new">+ Neu</button>${g?`<button class="chip fchip" data-meister="${esc(g.id)}">${SANDUHR} Meister</button>`:''}</div>${g?seatLeg(g):''}</div>`:'';
  return top+(g?renderGame(g):renderNew());
}
const doneAll=()=>games.filter(g=>g.status==='done'&&g.rounds.length).sort(byDate);
// Siegchance: wie oft hat jemand mit so einem Stand in euren Spielen noch gewonnen? Dazu die Form, letzte Spiele zählen mehr
let WC=null;
function wcData(){const DL=doneAll(),ck=DL.length+':'+DL.reduce((x,g)=>x+g.ended+g.rounds.length,0)+':'+DL.reduce((x,g)=>x+g.rounds.reduce((s,r,k)=>s+(k+1)*r.reduce((a,v,i)=>a+(i+1)*v,0),0),0);if(WC&&WC.ck===ck)return WC;const OFF=1000,M=520,bin=v=>Math.max(0,Math.min(M-1,Math.round((v+OFF)/5)));const T={},PH={},IX={},CS={};
  DL.forEach((g,gi)=>{const r=result(g);IX[g.id]=gi;g.players.forEach(p=>(PH[p]||(PH[p]=[])).push([gi,r.win.includes(p)?1:0]));
    if(g.players.length<3||(g.target||1000)!==1000)return;const w=r.win,n=g.players.length,o=T[n]||(T[n]={c:new Int32Array(M*M),s:new Int32Array(M*M),N:0});let t=g.players.map(()=>0);
    g.rounds.forEach((rd,k)=>{if(g.kor.includes(k))return;t=t.map((v,i)=>v+rd[i]);g.players.forEach((p,i)=>{const bo=Math.max(...t.filter((_,j)=>j!==i)),id=bin(t[i])*M+bin(bo);o.c[id]++;if(w.includes(p))o.s[id]++;o.N++})});});
  for(const n in T){const o=T[n],M1=M+1,pc=new Int32Array(M1*M1),ps=new Int32Array(M1*M1);for(let a=0;a<M;a++)for(let b=0;b<M;b++){const i=(a+1)*M1+b+1,j=a*M+b;pc[i]=o.c[j]+pc[i-1]+pc[i-M1]-pc[i-M1-1];ps[i]=o.s[j]+ps[i-1]+ps[i-M1]-ps[i-M1-1]}o.pc=pc;o.ps=ps;delete o.c;delete o.s}
  WC={ck,T,PH,IX,CS,M,bin};return WC}
// Formfaktor aus den Spielen vor Position upto, Halbwertszeit 10 Spiele
function formPF(players,upto){const D=wcData(),n=players.length,q=Math.pow(.5,.1);return players.map(p=>{const h=D.PH[p]||[];let w=1,W=0,G=0;for(let j=h.length-1;j>=0;j--){if(h[j][0]>=upto)continue;W+=w*h[j][1];G+=w;w*=q}return (W+5/n)/(G+5)*n})}
function winChance(g){const t=totals(g);if(!nRounds(g)||t.some(v=>v>=g.target))return null;return chanceT(g.players,t,formPF(g.players,Infinity))}
function chanceT(players,t,pf){const n=players.length,D=wcData(),o=D.T[n];if(!o||o.N<200)return null;const M=D.M,M1=M+1,cl=x=>Math.max(0,Math.min(M,x));
  const rect=(P,a0,a1,b0,b1)=>P[a1*M1+b1]-P[a0*M1+b1]-P[a1*M1+b0]+P[a0*M1+b0];
  const raw=t.map((v,i)=>{const bo=Math.max(...t.filter((_,j)=>j!==i)),va=D.bin(v),vb=D.bin(bo);for(const w of [40,70,110,170]){const h=w/5,a0=cl(va-h),a1=cl(va+h+1),b0=cl(vb-h),b1=cl(vb+h+1),c=rect(o.pc,a0,a1,b0,b1);if(c>=25){const s=rect(o.ps,a0,a1,b0,b1);return (s+1)/(c+n)}}return 1/n});
  const adj=raw.map((v,i)=>v*pf[i]),sum=adj.reduce((x,y)=>x+y,0);return adj.map(v=>v/sum)}
// Siegchance je Runde: C[0]=Start, C[k]=nach k-ter gewerteter Runde, bei fertigen Spielen letzter Wert = Ergebnis
function chanceSeries(g){const D=wcData(),done=g.status==='done';if(done&&g.id in D.CS)return D.CS[g.id];const R=g.rounds.map((r,k)=>[r,k]).filter(([,k])=>!g.kor.includes(k));let out=null;
  if(R.length>=(done?3:2)){const n=g.players.length,pf=formPF(g.players,done&&g.id in D.IX?D.IX[g.id]:Infinity);let t=g.players.map(()=>0);const C=[g.players.map(()=>1/n)];let ok=true;
    for(let i=0;i<R.length-(done?1:0);i++){t=t.map((v,j)=>v+R[i][0][j]);const c=chanceT(g.players,t,pf);if(!c){ok=false;break}C.push(c)}
    if(ok){if(done){const win=result(g).win;C.push(g.players.map(p=>win.includes(p)?1:0))}let bk=1,bj=0,bd=0;for(let k=1;k<C.length-(done?1:0);k++)for(let j=0;j<n;j++){const d=C[k][j]-C[k-1][j];if(Math.abs(d)>Math.abs(bd)){bd=d;bk=k;bj=j}}out={C,R,bk,bj,bd}}}
  if(done)D.CS[g.id]=out;return out}
// Endstand-Verteilung: Punkte des Letzten und Abstand Sieger zu Platz 2
function endCard(list){const L=[],G=[];for(const g of list){if((g.target||1000)!==1000||g.players.length<3)continue;const t=totals(g).slice().sort((a,b)=>b-a);L.push(t[t.length-1]);G.push(t[0]-t[1])}
  if(L.length<10)return '';const av=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length/5)*5;
  const lb=['<0','0+','200+','400+','600+','800+'],lc=lb.map(()=>0);L.forEach(v=>lc[v<0?0:Math.min(5,1+Math.floor(v/200))]++);
  const gb=['≤25','≤50','≤100','≤200','>200'],gc=gb.map(()=>0);G.forEach(v=>gc[v<=25?0:v<=50?1:v<=100?2:v<=200?3:4]++);
  const pc=(c,i)=>Math.round(c[i]/L.length*100)+' % · '+c[i]+' Spiele';
  return `<section class="card"><h2>Endstand</h2>
  <div class="endg"><div><div class="kpi"><b>${av(L)}</b><span class="mute">Ø Letzter</span></div><p class="sub">Punkte des Letzten</p>${fig('bar',{labels:true,keep:true,cats:lb,series:[{n:'Spiele',c:'#d98a8f',v:lc}],lw:42,tipT:i=>pc(lc,i)})}</div>
  <div><div class="kpi"><b>${av(G)}</b><span class="mute">Ø Abstand 1.–2.</span></div><p class="sub">Abstand Sieger zu Platz 2</p>${fig('bar',{labels:true,keep:true,cats:gb,series:[{n:'Spiele',c:'#6fae8d',v:gc}],tipT:i=>pc(gc,i)})}</div></div></section>`}
// Wendepunkt: Verlauf der Siegchance, big = Vollbild
const wpLeg=g=>`<span class="wpl">${g.players.map(q=>`<span><span class="kzd2" style="background:${colorHex(q)}"></span>${esc(q)}</span>`).join('')}</span>`;
function turnFig(g,big){const S=chanceSeries(g);if(!S)return '';const {C,bk,bj,bd}=S,n=g.players.length,f=big?13:11,sw=big?1.6:1;
  const W=Math.round(big?Math.max(300,innerWidth-64):Math.max(300,Math.min(1100,innerWidth-70))),H=big?Math.max(200,innerHeight-170):96,L=big?44:36,Rr=8,T=8,B=big?22:16,x=k=>L+(W-L-Rr)*k/(C.length-1),y=v=>T+(H-T-B)*(1-v);
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Siegchance je Runde">`;
  [0,.5,1].forEach(v=>s+=`<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" stroke="#eef2f0"/><text x="${L-6}" y="${y(v)+4}" font-size="${f}" fill="#8a9690" text-anchor="end">${v*100}\u202f%</text>`);
  s+=`<rect x="${x(bk-1)}" y="${T}" width="${x(bk)-x(bk-1)}" height="${H-T-B}" fill="#f3f6f4"/>`;
  seq(n).forEach(j=>{const p=g.players[j];s+=`<path fill="none" stroke="${colorHex(p)}" stroke-width="${(j===bj?2.2:1.4)*sw}" stroke-linejoin="round" stroke-linecap="round" opacity="${j===bj?1:.5}" d="${smoothPath(C.map(c=>c[j]),x,y,4000)}"/>`});
  C.forEach((_,k)=>{if(k&&(k%(C.length>16?2:1)===0||k===C.length-1))s+=`<text x="${x(k)}" y="${H-(big?5:3)}" font-size="${f-1}" fill="#8a9690" text-anchor="middle">${k}</text>`});
  s+='</svg>';const p=g.players[bj];
  const hd=`<span class="wph"><span>Siegchance je Runde</span><span>Wendepunkt Rd. ${bk} · <b style="color:${colorHex(p)}">${esc(p)} ${bd>0?'+':'−'}${Math.round(Math.abs(bd)*100)}\u202f%</b></span></span>`;
  return big?`<div class="wpf wpb">${hd}${s}${wpLeg(g)}</div>`:`<button type="button" class="wpf" data-wpfull="${esc(g.id)}" aria-label="Siegchance im Vollbild">${hd}${s}${wpLeg(g)}</button>`}
function leadChanges(g){let last=-1,c=0;const t=g.players.map(()=>0);g.rounds.forEach((rd,k)=>{if(g.kor.includes(k))return;rd.forEach((v,i)=>t[i]+=v);const mx=Math.max(...t),w=t.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);if(w.length===1){if(last>=0&&w[0]!==last)c++;last=w[0]}});return c}
function rankFig(g){const R=g.rounds.filter((_,k)=>!g.kor.includes(k));if(R.length<2)return '';
  const n=g.players.length,m=R.length,K=[];let t=g.players.map(()=>0);R.forEach(rd=>{t=t.map((v,i)=>v+rd[i]);K.push(t.map(v=>1+t.filter(q=>q>v).length))});
  const W=Math.round(Math.max(300,Math.min(1100,innerWidth-70))),H=20*n+36,L=20,Rr=8,T=12,B=18,x=k=>L+(W-L-Rr)*k/(m-1),y=r=>T+(H-T-B)*(n<2?.5:(r-1)/(n-1)),st=m>16?2:1;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Platz je Runde">`;
  for(let r=1;r<=n;r++)s+=`<line x1="${L}" x2="${W-Rr}" y1="${y(r)}" y2="${y(r)}" stroke="#eef2f0"/><text x="${L-6}" y="${y(r)+4}" font-size="11" fill="#8a9690" text-anchor="end">${r}</text>`;
  g.players.forEach((p,j)=>{const c=colorHex(p),o=(j-(n-1)/2)*3,Y=r=>y(r)+o;let d=`M${x(0)} ${Y(K[0][j])}`;for(let k=1;k<m;k++){const h=(x(k-1)+x(k))/2;d+=`C${h} ${Y(K[k-1][j])} ${h} ${Y(K[k][j])} ${x(k)} ${Y(K[k][j])}`}
    s+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`});
  for(let k=0;k<m;k+=st)s+=`<text x="${x(k)}" y="${H-3}" font-size="10" fill="#8a9690" text-anchor="middle">${k+1}</text>`;
  return `<div class="wpf"><span class="wph"><span>Platz je Runde</span><span>Führungswechsel ${leadChanges(g)}</span></span>${s}</svg>${wpLeg(g)}</div>`}
function openWp(id){const g=games.find(x=>x.id===id);if(!g)return;const dl=document.createElement('dialog');dl.className='wpd';dl.innerHTML=`<button type="button" class="wpx" aria-label="Schließen">✕</button>${turnFig(g,true)}`;
  dl.addEventListener('close',()=>dl.remove());dl.addEventListener('click',e=>{if(e.target===dl||e.target.closest('.wpx'))dl.close()});document.body.append(dl);dl.showModal()}
const chanceRow=g=>{const c=winChance(g);if(!c)return '';const mx=Math.max(...c);return `<tr class="prog chr"><td>Chance</td>${seq(g.players.length).map(i=>`<td><span class="chp${c[i]===mx?' top':''}">${Math.round(c[i]*100)}\u202f%</span></td>`).join('')}</tr>`};
// Echte Spieldauer (nur Spiele, die in der App gestartet und beendet wurden)
// Endzeit weit nach der letzten Runde (nachträglich bearbeitet): letzte Runde zählt als Ende
const gameDur=g=>{const a=g.created,lt=Math.max(0,...g.ts),b=lt&&g.ended-lt>18e5?lt:g.ended;if(!(a>1e12&&b>1e12))return null;const m=(b-a)/60000;return m>=10&&m<=360?m:null};
const fmtDur=m=>{m=Math.round(m);return m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`};
// Erfolge
const ACH=[
 ['first','Erster Sieg','1 Sieg'],['w10','Zehner','10 Siege'],['w50','Fünfziger','50 Siege'],['w100','Hunderter','100 Siege'],
 ['hat','Hattrick','3 Siege in Folge'],['five','Serienkiller','5 Siege in Folge'],['comeback','Comeback','Sieg als Letzter zur Halbzeit'],
 ['wire','Start-Ziel','Sieg, immer vorne'],['close','Haarscharf','Sieg mit ≤ 10 Pkt.'],['fast','Blitzsieg','Sieg in ≤ 8 Runden'],
 ['clean','Weiße Weste','Sieg ohne Minusrunde'],['big','Monsterrunde','Runde ab +300'],['hg','Handglatte','erste Handglatte'],
 ['zu3','Zudreh-Profi','3× Zu in einem Spiel'],['jr','Jolly-Regen','3 Jolly in einer Runde'],['ace4','Asse-König','4 Asse in einer Runde'],
 ['dw10','Absturz-Sammler','10 Runden ab −100']];
function achievements(){const A={};const give=(p,k,g)=>{const o=(A[p]||(A[p]={}));if(!o[k])o[k]={n:0,g};o[k].n++;};const W={},S={},DW={};
  for(const g of doneAll()){const r=result(g),R=g.rounds.filter((_,k)=>!g.kor.includes(k)),h=Math.floor(R.length/2);
    const cumH=g.players.map((_,i)=>R.slice(0,h).reduce((s,x)=>s+x[i],0)),mnH=Math.min(...cumH);
    g.players.forEach((p,i)=>{const win=r.win.includes(p);if(win){W[p]=(W[p]||0)+1;S[p]=(S[p]||0)+1;}else S[p]=0;
      if(win){if(W[p]===1)give(p,'first',g);if(W[p]===10)give(p,'w10',g);if(W[p]===50)give(p,'w50',g);if(W[p]===100)give(p,'w100',g);if(S[p]===3)give(p,'hat',g);if(S[p]===5)give(p,'five',g);
        if(R.length>=4&&cumH[i]===mnH)give(p,'comeback',g);
        let t=g.players.map(()=>0),lead=true;R.forEach(x=>{t=t.map((v,j)=>v+x[j]);if(t[i]<Math.max(...t))lead=false});if(lead&&R.length>=4)give(p,'wire',g);
        const tt=r.t.slice().sort((a,b)=>b-a);if(tt[0]-tt[1]<=10)give(p,'close',g);if(R.length<=8)give(p,'fast',g);if(R.length&&R.every(x=>x[i]>=0))give(p,'clean',g);}
      R.forEach(x=>{if(x[i]>=300)give(p,'big',g);if(x[i]<=-100){DW[p]=(DW[p]||0)+1;if(DW[p]===10)give(p,'dw10',g);}});
      if(g.hg.includes(i)&&!(A[p]&&A[p].hg))give(p,'hg',g);
      if(g.zu.filter(v=>v===i).length>=3)give(p,'zu3',g);
      g.rounds.forEach((_,k)=>{if(jPlus(g,k,i)>=3)give(p,'jr',g);if(g.aces[k]&&g.aces[k][i]>=4)give(p,'ace4',g);});});}
  return A}
function achCard(P){const A=achievements()[P]||{},got=ACH.filter(a=>A[a[0]]);
  return `<section class="card"><div class="ch"><h2>Erfolge</h2><span class="mute">${got.length} von ${ACH.length}</span></div><div class="achg">${ACH.map(([k,l,d])=>{const o=A[k];return `<div class="ach${o?' on':''}"><b>${esc(l)}</b><span>${esc(d)}</span>${o?`<small>${o.n>1?o.n+'× · ':''}seit ${esc(o.g.nodate?o.g.date.slice(0,4):short(o.g.date))}</small>`:''}</div>`}).join('')}</div></section>`}
// Teilen: Spiel als Bild
function shareGame(g){const r=result(g),n=g.players.length,R=g.rounds,S=chanceSeries(g),W=1080,rh=46,top=250,H=top+(R.length+2)*rh+90+(S?330:0);const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#f2f4f3';x.fillRect(0,0,W,H);x.fillStyle='#1d7a52';x.fillRect(0,0,W,150);x.fillStyle='#fff';x.font='800 64px Inter,sans-serif';x.fillText('Jolly.',60,98);
  x.font='600 30px Inter,sans-serif';x.textAlign='right';x.fillText((g.nodate?g.date.slice(0,4):fmtD(g.date))+' · '+nRounds(g)+' Rd.'+(gameDur(g)?' · '+fmtDur(gameDur(g)):''),W-60,95);x.textAlign='left';
  x.fillStyle='#1b2a23';x.font='700 34px Inter,sans-serif';x.fillText('Sieger: '+r.win.join(' & ')+'   ·   Verlierer: '+r.lose.join(' & '),60,215);
  const cw=(W-180)/n,cx=i=>150+cw*i+cw/2,ord=seq(n);x.textAlign='center';x.font='800 32px Inter,sans-serif';
  ord.forEach((i,k)=>{x.fillStyle=colorHex(g.players[i]);x.fillText(g.players[i],cx(k),top+30)});x.fillStyle='#55615c';x.fillRect(60,top+46,W-120,3);
  let t=g.players.map(()=>0);R.forEach((rr,k)=>{t=t.map((v,i)=>v+rr[i]);const y=top+46+rh*(k+1);x.fillStyle=k%2?'#fff':'#f7f9f8';x.fillRect(60,y-rh+12,W-120,rh);
    x.fillStyle='#8a958f';x.font='500 24px Inter,sans-serif';x.textAlign='left';x.fillText(String(k+1),75,y);x.textAlign='center';
    ord.forEach((i,j)=>{x.fillStyle=rr[i]<0?'#c0392b':'#1b2a23';x.font='700 28px Inter,sans-serif';x.fillText(String(t[i]),cx(j)-30,y);x.fillStyle=rr[i]<0?'#c0392b':'#8a958f';x.font='500 20px Inter,sans-serif';x.fillText((rr[i]>0?'+':'')+rr[i],cx(j)+50,y)});});
  const y=top+46+rh*(R.length+1)+10;x.fillStyle='#1b2a23';x.fillRect(60,y-rh+10,W-120,rh+6);x.fillStyle='#fff';x.font='800 32px Inter,sans-serif';x.textAlign='left';x.fillText('Σ',75,y+4);x.textAlign='center';
  ord.forEach((i,j)=>x.fillText(String(r.t[i]),cx(j),y+4));
  if(S){const y0=y+70,gh=220,L=130,Rr=W-60,X=k=>L+(Rr-L)*k/(S.C.length-1),Y=v=>y0+40+gh*(1-v);x.textAlign='left';x.fillStyle='#1b2a23';x.font='700 26px Inter,sans-serif';x.fillText('Siegchance je Runde',60,y0);
    x.textAlign='right';x.font='500 20px Inter,sans-serif';x.lineWidth=2;[0,.5,1].forEach(v=>{x.strokeStyle='#dfe5e2';x.beginPath();x.moveTo(L,Y(v));x.lineTo(Rr,Y(v));x.stroke();x.fillStyle='#8a958f';x.fillText(v*100+' %',L-14,Y(v)+7)});
    x.lineJoin=x.lineCap='round';g.players.forEach((p,j)=>{x.strokeStyle=colorHex(p);x.lineWidth=j===S.bj?6:3.5;x.globalAlpha=j===S.bj?1:.6;x.stroke(new Path2D(smoothPath(S.C.map(c=>c[j]),X,Y,4000)))});x.globalAlpha=1;}
  return new Promise(res=>c.toBlob(b=>res({blob:b,url:c.toDataURL('image/png')}),'image/png'));}
async function doShare(g){try{const {blob}=await shareGame(g);const f=new File([blob],`Jolly ${g.date}.png`,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Jolly '+g.date});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;document.body.append(a);a.click();a.remove();}catch(e){if(e&&e.name!=='AbortError')setStatus('Teilen nicht möglich.');}}
function renderHist(){
  const done=games.filter(g=>g.status==='done').sort(byDate).reverse();
  if(!done.length)return `<section class="card empty"><h2>Noch keine Spiele</h2><p class="mute">Abgeschlossene Spiele landen hier.</p></section>`;
  let out='',cur='';
  for(const g of done){
    const m=g.nodate?g.date.slice(0,4)+', ohne Datum':MON[pd(g.date).getMonth()]+' '+g.date.slice(0,4);
    if(m!==cur){if(cur)out+='</section>';cur=m;out+=`<div class="mon">${esc(m)}</div><section class="card">`;}
    const r=result(g);
    out+=`<details class="hist"${ui.hl&&ui.hl.g===g.id?' open id="hlgame"':''}><summary><span><div class="wl">Sieger ${g.players.length===4?r.win.map(n=>seatImg(g.players.indexOf(n),24)).join(''):''}<span class="w">${esc(r.win.join(' & '))}</span> · Verlierer ${g.players.length===4?r.lose.map(n=>seatImg(g.players.indexOf(n),24)).join(''):''}<span class="l">${esc(r.lose.join(' & '))}</span></div><div class="tots">${g.players.map((p,i)=>`<span>${esc(p)} ${r.t[i]}</span>`).join('')}</div></span><span class="mute tar">${g.nodate?'ohne Datum':esc(fmtD(g.date).split(',')[0])+'<br>'+short(g.date)} · ${nRounds(g)} Rd.${gameDur(g)?' · '+fmtDur(gameDur(g)):''}</span></summary>
    <div class="mt10"><p class="sub" style="margin:0 0 4px">Groß der Stand nach der Runde, klein die Rundenpunkte.</p>${roundTable(g)}<div data-wp="${esc(g.id)}"></div></div>
    <div class="row" style="margin-top:8px;justify-content:flex-end;align-items:center"><label class="gdl">Datum <input type="date" class="gdi" data-gdate="${esc(g.id)}" value="${g.nodate?'':esc(g.date)}"></label><button class="sm ghost" data-share="${esc(g.id)}">Teilen</button><button class="sm ghost" data-reopen="${esc(g.id)}">Bearbeiten</button><button class="sm ghost danger" data-del="${esc(g.id)}">${ui.confirm===g.id?'Wirklich löschen?':'Löschen'}</button></div></details>`;
  }
  return out+`</section><section class="card"><details class="more" data-trash><summary>Papierkorb</summary><div data-trl></div></details></section>`;
}
function loadTrash(d){const L=d.querySelector('[data-trl]');L.innerHTML='<p class="mute">Lade …</p>';
  api('trash').then(r=>{const it=r.items||[];L.innerHTML=it.length?it.map(t=>`<div class="trr"><span>${esc(t.players.join(' · '))}<span class="mute"> · ${esc(short(t.date))} · ${t.n} Rd. · gelöscht ${esc(short(t.am.slice(0,10)))}</span></span><button type="button" class="ghost sm" data-restore="${esc(t.id)}">Wiederherstellen</button></div>`).join(''):'<p class="mute">Leer</p>'}).catch(()=>{L.innerHTML='<p class="mute">Nicht verfügbar</p>'})}
// Kleiner Tisch: B sitzt unten, A direkt davor (rechts von B, im Uhrzeigersinn vor B dran)
function tableFig(A,B){const c=n=>colorHex(n);
  return `<svg viewBox="0 0 150 120" width="150" height="120" role="img" aria-label="${esc(A)} spielt direkt vor ${esc(B)}">
  <rect x="38" y="28" width="74" height="54" rx="10" fill="#eef4f1" stroke="#c9d6cf"/>
  <path d="M100 74 A34 34 0 0 1 84 88" fill="none" stroke="#6f7c76" stroke-width="1.6" marker-end="url(#ah)"/>
  <defs><marker id="ah" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#6f7c76"/></marker></defs>
  <circle cx="75" cy="100" r="15" fill="${c(B)}"/><text x="75" y="104.5" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${esc(B)}</text>
  <circle cx="130" cy="55" r="15" fill="${c(A)}"/><text x="130" y="59.5" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${esc(A)}</text>
  <circle cx="20" cy="55" r="13" fill="none" stroke="#d3dcd7" stroke-dasharray="3 3"/><circle cx="75" cy="12" r="11" fill="none" stroke="#d3dcd7" stroke-dasharray="3 3"/>
  <text x="75" y="60" text-anchor="middle" font-size="10" fill="#6f7c76">↻</text></svg>`;
}
function nbCard(list,names){
  if(names.length<2)return '';
  // y spielt direkt vor x (sitzt rechts von x)
  const M={},T={};for(const g of list){if(g.players.length!==4)continue;const r=result(g),n=g.players.length;g.players.forEach((x,i)=>{const y=g.players[predOf(n,i)];
    const o=(M[y+'>'+x]||(M[y+'>'+x]={g:0,xw:0,xl:0,yw:0,yl:0}));o.g++;if(r.win.includes(x))o.xw++;if(r.lose.includes(x))o.xl++;if(r.win.includes(y))o.yw++;if(r.lose.includes(y))o.yl++;
    const t=(T[x]||(T[x]={g:0,w:0,l:0}));t.g++;if(r.win.includes(x))t.w++;if(r.lose.includes(x))t.l++;});}
  let A=names.includes(ui.nbA)?ui.nbA:names[0],B=names.includes(ui.nbB)?ui.nbB:names[1];if(A===B)B=names.find(n=>n!==A);
  const o=M[A+'>'+B];const pc=(c,n)=>n?Math.round(c/n*100):0;
  const tile=(p,w,l,n)=>{const t=T[p]||{g:0,w:0,l:0},d=pc(w,n)-pc(t.w,t.g);return `<div class="nbt"><b><span class="kzd2" style="background:${colorHex(p)}"></span>${esc(p)}</b>
    <div class="nbv"><span class="nbw">${pc(w,n)} %</span><small>Siege</small></div><div class="nbv"><span class="nbl">${pc(l,n)} %</span><small>Niederl.</small></div>
    <div class="nbd ${d>0?'up':d<0?'dn':''}">${d>0?'▲':d<0?'▼':''} Ø ${pc(t.w,t.g)}\u202f%</div></div>`};
  const chips=(cur,attr)=>names.map(n=>`<button class="chip${n===cur?' on':''}" data-${attr}="${esc(n)}">${esc(n)}</button>`).join('');
  return `<section class="card"><h2>Sitznachbarn</h2>
  <div class="nbsel"><span>vor</span><div class="seg">${chips(A,'nba')}</div><button class="ghost sm nbsw" data-nbsw aria-label="Tauschen">⇅</button><span>nach</span><div class="seg">${chips(B,'nbb')}</div></div>
  ${o?`<div class="nbfig">${tableFig(A,B)}<span class="mute">${o.g} Spiele</span></div><div class="nbg">${tile(B,o.xw,o.xl,o.g)}${tile(A,o.yw,o.yl,o.g)}</div>`:`<p class="mute mt10">Noch keine Spiele in dieser Sitzordnung.</p>`}</section>`;
}
function funFacts(list,extra){
  if(!list.length)return [];
  const F=[],D=g=>g.nodate?g.date.slice(0,4):dd(g);
  let hi={v:-1e9},lo={v:1e9},neg={v:0},close={v:1e9},big={v:-1},comeback={v:0},fast={v:1e9},slow={v:0};
  for(const g of list){const t=totals(g),srt=t.slice().sort((a,b)=>b-a),r=result(g),nr=nRounds(g);
    g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;rd.forEach((v,i)=>{if(v>hi.v)hi={v,p:g.players[i],g,k,i};if(v<lo.v)lo={v,p:g.players[i],g,k,i};});});
    g.players.forEach((p,i)=>{const c=g.rounds.filter((rd,k)=>!g.kor.includes(k)&&!isSam(g,k)&&rd[i]<0&&!isPech(g,k,i)).length;if(c>neg.v)neg={v:c,p,g};});
    if(srt.length>1&&srt[0]-srt[1]<close.v)close={v:srt[0]-srt[1],p:r.win.join(' & '),g};
    if(srt[0]>big.v)big={v:srt[0],p:r.win.join(' & '),g};
    const wi=g.players.indexOf(r.win[0]),korPts=g.kor.reduce((x,k)=>x+g.rounds[k][wi],0);if(nr<fast.v&&t[wi]-korPts>=1000)fast={v:nr,p:r.win.join(' & '),g};if(nr>slow.v)slow={v:nr,g};
    const w=g.players.indexOf(r.win[0]),run=g.players.map(()=>0);
    g.rounds.forEach((rd,k)=>{rd.forEach((v,i)=>run[i]+=v);const gap=Math.max(...run)-run[w];if(gap>comeback.v)comeback={v:gap,p:r.win[0],g,k,i:w};});}
  // Serien über die Spiele hinweg
  const ser=(fn)=>{let best={v:0},cur={};for(const g of list){const who=fn(g);for(const p of g.players){cur[p]=who.includes(p)?(cur[p]||0)+1:0;if(cur[p]>best.v)best={v:cur[p],p};}}return best};
  const ws=ser(g=>result(g).win),ls=ser(g=>result(g).lose);
  // Wer sitzt direkt nach wem (Sitzreihenfolge = Spielrichtung)
  const pr={};for(const g of list){if(g.players.length!==4)continue;const r=result(g),n=g.players.length;g.players.forEach((x,i)=>{const y=g.players[predOf(n,i)],key=x+'|'+y,o=pr[key]||(pr[key]={x,y,g:0,w:0,l:0});o.g++;if(r.win.includes(x))o.w++;if(r.lose.includes(x))o.l++;});}
  const prs=Object.values(pr).filter(o=>o.g>=5);
  const bw=prs.slice().sort((a,b)=>b.w/b.g-a.w/a.g||b.w-a.w)[0],bl=prs.slice().sort((a,b)=>b.l/b.g-a.l/a.g||b.l-a.l)[0];
  const ng=list.length+(extra||0),dm=list.map(gameDur).filter(v=>v!=null),hrs=(dm.reduce((s,v)=>s+v,0)+(ng-dm.length)*75)/60;
  F.push({l:'Zeit am Spieltisch',v:'≈ '+Math.round(hrs)+' Std.',d:''});
  F.push({l:'Beste Runde',v:'+'+hi.v,d:hi.p+' · '+D(hi.g),g:hi.g,k:hi.k,i:hi.i});
  F.push({l:'Schlimmste Runde',v:'−'+Math.abs(lo.v),d:lo.p+' · '+D(lo.g),g:lo.g,k:lo.k,i:lo.i});
  F.push({l:'Siegesserie',v:ws.v+' Siege',d:ws.p});
  F.push({l:'Pechsträhne',v:ls.v+' Spiele',d:ls.p});
  if(bw)F.push({l:'Gewinnt oft hinter',v:bw.x+' hinter '+bw.y,d:Math.round(bw.w/bw.g*100)+' % Siege'});
  if(bl)F.push({l:'Verliert oft hinter',v:bl.x+' hinter '+bl.y,d:Math.round(bl.l/bl.g*100)+' % Niederlagen'});
  {const jmc={};for(const g of list)g.rounds.forEach((_,k)=>g.players.forEach((p,i)=>{const v=jMinus(g,k,i);if(v)jmc[p]=(jmc[p]||0)+v;}));const top=Object.entries(jmc).sort((a,b)=>b[1]-a[1])[0];if(top)F.push({l:'Jolly im Minus',v:top[1]+'×',d:top[0]});}
  F.push({l:'Aufholjagd',v:comeback.v+' Pkt.',d:comeback.p+' · '+D(comeback.g),g:comeback.g,k:comeback.k,i:comeback.i});
  {let b=null;for(const g of list){const c=leadChanges(g);if(!b||c>b.v)b={v:c,g}}if(b&&b.v>0)F.push({l:'Führungswechsel',v:b.v+'×',d:D(b.g),g:b.g});}
  F.push({l:'Knappster Sieg',v:close.v+' Pkt.',d:close.p+' · '+D(close.g),g:close.g});
  F.push({l:'Schnellstes Spiel',v:fast.v+' Runden',d:fast.p+' · '+D(fast.g),g:fast.g});
  F.push({l:'Längstes Spiel',v:slow.v+' Runden',d:D(slow.g),g:slow.g});
  F.push({l:'Minusrunden',v:neg.v+'×',d:neg.p+' · '+D(neg.g),g:neg.g});
  {let tp=null,uw=null;for(const g of list){const S=chanceSeries(g);if(!S)continue;const {C,R,bk,bj,bd}=S;
      if(bd>0&&(!tp||bd>tp.v))tp={v:bd,p:g.players[bj],g,k:R[bk-1][1],i:bj};
      const w=result(g).win;if(w.length===1){const j=g.players.indexOf(w[0]);for(let k=1;k<C.length-1;k++)if(!uw||C[k][j]<uw.v)uw={v:C[k][j],p:w[0],g,k:R[k-1][1],i:j,r:k}}}
    if(tp)F.push({l:'Wendepunkt',v:'+'+Math.round(tp.v*100)+'\u202f%',d:tp.p+' · '+D(tp.g),g:tp.g,k:tp.k,i:tp.i});
    if(uw)F.push({l:'Außenseitersieg',v:Math.max(1,Math.round(uw.v*100))+'\u202f%',d:uw.p+' · '+D(uw.g),g:uw.g,k:uw.k,i:uw.i});}
  {const B=blownStats(list);
    if(B.lead&&B.lead.v>0)F.push({l:'Verspielt',v:'+'+B.lead.v+' Pkt.',d:B.lead.p+' · '+D(B.lead.g),g:B.lead.g});}
  {let b=null;for(const g of list){if(g.sammel)continue;const t=g.players.map(()=>0);let cur=-1,c=0;
      g.rounds.forEach((rd,k)=>{if(g.kor.includes(k))return;rd.forEach((v,i)=>t[i]+=v);const mx=Math.max(...t),w=t.indexOf(mx)===t.lastIndexOf(mx)?t.indexOf(mx):-1;c=w<0?0:w===cur?c+1:1;cur=w;if(c&&(!b||c>b.v))b={v:c,p:g.players[w],g,k,i:w}});}
    if(b)F.push({l:'Längste Führung',v:b.v+' Runden',d:b.p+' · '+D(b.g),g:b.g,k:b.k,i:b.i});}
  {const cnt=f=>{const o={};for(const g of list)f(g,o);const e=Object.entries(o).sort((a,b)=>b[1]-a[1]);return e[0]&&e[0][1]>0?{p:e.filter(x=>x[1]===e[0][1]).map(x=>x[0]).join(' & '),v:e[0][1]}:null};
    const zk=cnt((g,o)=>g.zu.forEach(v=>{if(v>=0)o[g.players[v]]=(o[g.players[v]]||0)+1}));if(zk)F.push({l:'Zudreh-König',v:zk.v+'×',d:zk.p});
    const hk=cnt((g,o)=>g.hg.forEach(v=>{if(v>=0)o[g.players[v]]=(o[g.players[v]]||0)+1}));if(hk)F.push({l:'Handglatten',v:hk.v+'×',d:hk.p});
    const jk=cnt((g,o)=>g.rounds.forEach((_,k)=>g.players.forEach((p,i)=>{const v=jPlus(g,k,i);if(v)o[p]=(o[p]||0)+v})));if(jk)F.push({l:'Jolly-Sammler',v:jk.v+'×',d:jk.p});
    const dk=cnt((g,o)=>g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;rd.forEach((v,i)=>{if(v<=-100&&!isPech(g,k,i))o[g.players[i]]=(o[g.players[i]]||0)+1})}));if(dk)F.push({l:'Absturz-König',v:dk.v+'×',d:dk.p});
    const hf=cnt((g,o)=>g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;rd.forEach((v,i)=>{if(v>=200)o[g.players[i]]=(o[g.players[i]]||0)+1})}));if(hf)F.push({l:'Höhenflug-König',v:hf.v+'×',d:hf.p});
    const pk=cnt((g,o)=>(g.pech||[]).forEach(a=>{if(a)a.forEach((v,i)=>{if(v)o[g.players[i]]=(o[g.players[i]]||0)+1})}));if(pk)F.push({l:'Pechvogel',v:pk.v+'×',d:pk.p+' · keine Chance'});}
  {let cl=null,low=null,tight=null,run=null;const nm={},seat={};
    for(const g of list){const t=totals(g),srt=t.slice().sort((x,y)=>y-x),r=result(g),mn=srt[srt.length-1];
      if(srt.length>1){const lead=srt[0]-srt[1],span=srt[0]-mn;if(!cl||lead>cl.v)cl={v:lead,p:r.win.join(' & '),g};if(!tight||span<tight.v)tight={v:span,g};}
      if(!low||mn<low.v)low={v:mn,p:r.lose.join(' & '),g};
      g.players.forEach((p,i)=>{const last=[],o=nm[p]||(nm[p]={cur:0});
        g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;last.push(rd[i]);if(last.length>3)last.shift();const s=last.reduce((x,y)=>x+y,0);
          if(last.length===3&&(!run||s>run.v))run={v:s,p,g,k,i};
          if(!isPech(g,k,i)){o.cur=rd[i]<0?0:o.cur+1;if(o.cur>(o.best||0))o.best=o.cur;}});
        if(g.players.length===4){const x=seat[p+'|'+i]||(seat[p+'|'+i]={p,i,g:0,w:0});x.g++;if(r.win.includes(p))x.w++;}});}
    if(cl)F.push({l:'Klarster Sieg',v:cl.v+' Pkt.',d:cl.p+' · '+D(cl.g),g:cl.g});
    if(run)F.push({l:'Starker Lauf',v:(run.v<0?'−':'+')+Math.abs(run.v),d:run.p+' · '+D(run.g),g:run.g,k:run.k,i:run.i});
    if(low)F.push({l:'Tiefster Endstand',v:String(low.v).replace('-','−'),d:low.p+' · '+D(low.g),g:low.g});
    if(tight)F.push({l:'Dichtestes Feld',v:tight.v+' Pkt.',d:D(tight.g),g:tight.g});
    const nl=ser(g=>{const l=result(g).lose;return g.players.filter(p=>!l.includes(p))}),nw=ser(g=>{const w=result(g).win;return g.players.filter(p=>!w.includes(p))});
    if(nl.v)F.push({l:'Ohne Niederlage',v:nl.v+' Spiele',d:nl.p});
    if(nw.v)F.push({l:'Ohne Sieg',v:nw.v+' Spiele',d:nw.p});
    const om=Object.entries(nm).filter(e=>e[1].best).sort((x,y)=>y[1].best-x[1].best)[0];if(om)F.push({l:'Ohne Minus',v:om[1].best+' Runden',d:om[0]});
    const bs=Object.values(seat).filter(x=>x.g>=5).sort((x,y)=>y.w/y.g-x.w/x.g||y.w-x.w)[0];if(bs)F.push({l:'Bester Sitzplatz',v:bs.p+' Platz '+seatNo(bs.i),d:Math.round(bs.w/bs.g*100)+' % Siege'});}
  return F;
}
const FG=[['Rekorde',['Beste Runde','Schlimmste Runde','Aufholjagd','Wendepunkt','Außenseitersieg','Klarster Sieg','Starker Lauf','Tiefster Endstand']],['Spiele',['Zeit am Spieltisch','Knappster Sieg','Schnellstes Spiel','Längstes Spiel','Führungswechsel','Verspielt','Längste Führung','Dichtestes Feld']],['Serien und Sitzplätze',['Siegesserie','Pechsträhne','Gewinnt oft hinter','Verliert oft hinter','Ohne Niederlage','Ohne Sieg','Ohne Minus','Bester Sitzplatz']],['Karten und Minus',[]]];
function factsHtml(FF,grp){if(!FF.length)return '';
  const one=f=>{const m=String(f.d).match(/^([^·]+?)( · |$)/),ns=m&&m[1].split(' & '),nm=ns&&ns.every(n=>FIXCOL[n])?ns.map(n=>`<span class="fn" style="color:${FIXCOL[n]}">${esc(n)}</span>`).join(' & ')+esc(String(f.d).slice(m[1].length)):esc(f.d);
    const who=ns&&ns.every(n=>FIXCOL[n])?ns:(String(f.v).match(/^(RA|GE|TH|EL)\b/)||[]).slice(0,1),bar=who.length?`<i class="fbar" style="background:linear-gradient(${who.map((n,i)=>`${FIXCOL[n]} ${i*100/who.length}% ${(i+1)*100/who.length}%`).join(',')})"></i>`:'';
    const inner=`${bar}<span class="mute">${esc(f.l)}</span><b>${esc(f.v)}</b><span class="mute">${nm}</span>`;return f.g?`<button class="fact" data-hg="${esc(f.g.id)}" data-hk="${f.k??''}" data-hi="${f.i??''}">${inner}<span class="go" aria-hidden="true">›</span></button>`:`<div>${inner}</div>`};
  if(!grp)return `<div class="facts">${FF.map(one).join('')}</div>`;
  const gi=f=>{const k=FG.findIndex(g=>g[1].includes(f.l));return k<0?FG.length-1:k};
  return `<div class="facts">${FG.map((g,k)=>{const a=FF.filter(f=>gi(f)===k);return a.length?`<div class="fgl">${g[0]}</div>`+a.map(one).join(''):''}).join('')}</div>`}
const catOf=(g,i)=>{const pl=places(g),n=g.players.length;return pl[i]===n&&n>1?3:Math.min(pl[i],3)-1};
const CN=['Gewonnen','Platz 2','Platz 3','Verloren'],PCX=['#1f8a5f','#3b7dd8','#e8a317','#d1242f'];
const hatKarten=g=>g.aces.some(a=>a)||g.jolly.some(a=>a)||g.jm.some(a=>a);
function formOf(name,k){return games.filter(g=>g.status==='done'&&g.rounds.length&&g.players.includes(name)).sort(byDate).slice(-k).map(g=>({g,c:catOf(g,g.players.indexOf(name))}))}
function formHtml(name,k,big){const f=formOf(name,k);return `<span class="form${big?' big':''}">${f.map(x=>`<i class="c${x.c+1}" title="${esc(dd(x.g)+' '+CN[x.c])}"></i>`).join('')}</span>`}
// Zeit pro Runde: gemessen, sobald genug Runden mit Zeitstempel da sind, sonst Schätzwert
function yearChips(all,key,withAll){const years=[...new Set(all.map(g=>g.date.slice(0,4)))].sort().reverse();
  if(!(withAll&&ui[key]==='alle')&&!years.includes(ui[key]))ui[key]=curY(years);
  return `<div class="chips">${(withAll?['alle',...years]:years).map(y=>`<button class="chip fchip${ui[key]===y?' on':''}" data-yk="${key}" data-yv="${y}">${y==='alle'?'Alle Jahre':y}</button>`).join('')}</div>`}
function streak(list,name,fn){let b=0,c=0;for(const g of list){if(!g.players.includes(name))continue;c=fn(g).includes(name)?c+1:0;b=Math.max(b,c);}return b}
function renderPlayer(){
  const all=games.filter(g=>g.status==='done'&&g.rounds.length);if(!all.length)return '<section class="card empty"><p class="mute">Noch keine Spiele.</p></section>';
  const yc=yearChips(all,'year',true);
  const list=all.filter(g=>ui.year==='alle'||g.date.startsWith(ui.year)).sort(byDate);
  const names=stats(list).map(x=>x.n);if(!names.includes(ui.player))ui.player=names[0];
  const P=ui.player,mine=list.filter(g=>g.players.includes(P)),S=addBlock(stats(mine),ui.year,P).find(x=>x.n===P);
  if(!S)return yc+'<section class="card"><p class="mute">Keine Spiele in diesem Zeitraum.</p></section>';
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  let hi={v:-1e9},lo={v:1e9},rn=0,rp=0,dw=0;const seat=[0,1,2,3].map(()=>({g:0,c:[0,0,0,0]}));
  for(const g of mine){const i=g.players.indexOf(P),pl=places(g)[i];if(g.players.length===4){seat[i].g++;const r=result(g);seat[i].c[r.win.includes(P)?0:r.lose.includes(P)?3:Math.min(2,pl-1)]++;}
    g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;const v=rd[i];rn++;rp+=v;if(v<=-100)dw++;if(v>hi.v)hi={v,g,k,i};if(v<lo.v)lo={v,g,k,i};});}
  const best=seat.map((x,k)=>({...x,k})).filter(x=>x.g>=3).sort((a,b)=>b.c[0]/b.g-a.c[0]/a.g)[0];
  const FF=[{l:'Beste Runde',v:'+'+hi.v,d:dd(hi.g),g:hi.g,k:hi.k,i:hi.i},{l:'Schlimmste Runde',v:'−'+Math.abs(lo.v),d:dd(lo.g),g:lo.g,k:lo.k,i:lo.i},
    {l:'Längste Siegesserie',v:streak(list,P,g=>result(g).win)+' Siege',d:'hintereinander'},{l:'Längste Pechsträhne',v:streak(list,P,g=>result(g).lose)+' Niederlagen',d:'hintereinander'},
    {l:'Ø pro Runde',v:(rp/Math.max(1,rn)).toFixed(1).replace('.',','),d:rn+' Runden'},{l:'Absturz',v:dw+'×',d:'Runden ab −100'}];
  const tiles=[['Asse',S.as,S.ar],['Jolly gehoben',S.js,S.jr],['Jolly im Minus',S.jm,S.jr],['Zugedreht',S.zc||0,1],['Handglatte',S.hc||0,1]].filter(x=>x[2]&&(x[1]||x[0]==='Zugedreht'||x[0]==='Handglatte'));
  const showT=tiles.some(x=>x[1]);
  const mk=[...new Set(mine.filter(g=>!g.nodate).map(g=>g.date.slice(0,7)))].sort();
  const mrows=mk.map(k=>({k,s:stats(mine.filter(g=>(!g.nodate&&g.date.startsWith(k)))).find(x=>x.n===P)}));
  const pcol=c=>fig('bar',{stack:true,labels:true,keep:true,cats:['Sieg','2.','3.','Letzter'],series:[0,1,2,3].map(k=>({n:CN[k],c:PCX[k],v:[0,1,2,3].map(q=>q===k?c[q]:0)})),tipT:i=>['Gewonnen','Platz 2','Platz 3','Verloren'][i]});
  const mcol=c=>{const mx=Math.max(1,...c);return `<svg class="mcol" viewBox="0 0 64 34" aria-hidden="true">${c.map((v,k)=>{const h=Math.max(v?2:0,v/mx*30);return `<rect x="${k*16+2}" y="${32-h}" width="12" height="${h}" rx="${Math.min(6,h/2)}" fill="${PCX[k]}"/>`}).join('')}<line x1="0" x2="64" y1="32.5" y2="32.5" stroke="currentColor" stroke-opacity=".25"/></svg>`};
  return `<div class="chips">${names.map(n=>`<button class="chip${n===P?' on':''}" data-player="${esc(n)}">${esc(n)}</button>`).join('')}</div>${yc}
  <section class="card"><h2 class="pname" style="color:${colorOf(P)}">${esc(P)}</h2>
  <div class="kpis kpis4"><div class="kpi"><b>${S.g}</b><span class="mute">Spiele</span></div><div class="kpi"><b style="color:var(--p1)">${pct(S.c[0],S.g)} %</b><span class="mute">Siege</span></div><div class="kpi"><b style="color:var(--red)">${pct(S.c[3],S.g)} %</b><span class="mute">Niederlagen</span></div><div class="kpi"><b>${avgPts(S)}</b><span class="mute">Ø Endstand</span></div></div>
  <div class="ch mt14"><h3 class="m0">Form</h3>${formHtml(P,10,true)}</div></section>
  <section class="card"><h2>Platzierungen</h2>${pcol(S.c)}${S.bg?`<p class="foot">inkl. ${S.bg} Spiele aus dem Block</p>`:''}</section>
  ${strengthCard(list,P)}
  ${showT?`<section class="card"><h2>Asse, Jolly & Co.</h2><div class="tiles">${tiles.map(([l,v,r])=>`<div><b>${v}</b><span>${l}</span>${r>1?`<small>${(v/r).toFixed(2).replace('.',',')} pro Runde</small>`:''}</div>`).join('')}</div></section>`:''}
  <section class="card"><h2>Sitzplätze</h2><div class="seatstat">${seq(4).map(k=>[seat[k],k]).map(([x,k])=>`<div${best&&best.k===k?' class="fav"':''}>${seatImg(k,52)}<span class="pn">Platz ${seatNo(k)}</span><b>${pct(x.c[0],x.g)} %</b><span class="mute">${x.g} Spiele</span>${mcol(x.c)}${best&&best.k===k?'<em class="favt">Lieblingsplatz</em>':''}</div>`).join('')}</div></section>
  ${achCard(P)}
  <section class="card"><h2>Rekorde</h2>${factsHtml(FF)}</section>
  <section class="card"><h2>Monatsbilanz</h2>${placeHeat(mrows)}</section>`;
}
function renderYear(){
  const all=games.filter(g=>g.status==='done'&&g.rounds.length);if(!all.length)return '<section class="card empty"><p class="mute">Noch keine Spiele.</p></section>';
  const yc=yearChips(all,'ry',false),Y=ui.ry,list=all.filter(g=>g.date.startsWith(Y)).sort(byDate),L=addBlock(stats(list),Y).sort((a,b)=>b.c[0]-a.c[0]||b.g-a.g);
  const rounds=list.reduce((x,g)=>x+nRounds(g),0),days=new Set(list.filter(g=>!g.nodate).map(g=>g.date)).size;
  const mw=Math.max(...L.map(x=>x.c[0])),ml=Math.max(...L.map(x=>x.c[3]));
  const kings=L.filter(x=>x.c[0]===mw).map(x=>x.n),lant=L.filter(x=>x.c[3]===ml).map(x=>x.n);
  const months=[...new Set(list.filter(g=>!g.nodate).map(g=>g.date.slice(0,7)))].sort();
  const bm=months.slice().sort((a,b)=>list.filter(g=>g.date.startsWith(b)).length-list.filter(g=>g.date.startsWith(a)).length)[0];
  const pct=(a,b)=>b?Math.round(a/b*100):0,names=L.map(x=>x.n);
  const wc={},gc={};for(const g of list){if(g.nodate)continue;const k=g.date.slice(0,7);gc[k]=(gc[k]||0)+1;for(const p of result(g).win)(wc[k]||(wc[k]={}))[p]=((wc[k]||{})[p]||0)+1;}
  return yc+`<section class="card yhero"><h2>Jolly-Jahr ${esc(Y)}</h2>
  <div class="kpis kpis4">${gamesKpi(list.length,Y)}<div class="kpi"><b>${rounds}</b><span class="mute">Runden</span></div><div class="kpi"><b>${days}</b><span class="mute">Spieltage</span></div><div class="kpi"><b>≈ ${Math.round((list.length+blockN(Y))*75/60)}</b><span class="mute">Stunden</span></div></div>
  <div class="yaw"><div class="w"><span>Spieler des Jahres</span><b>${esc(kings.join(' & '))}</b><span>${mw} Siege</span></div><div class="l"><span>Rote Laterne</span><b>${esc(lant.join(' & '))}</b><span>${ml} Niederlagen</span></div>${bm?`<div><span>Fleißigster Monat</span><b>${MON[+bm.slice(5)-1]}</b><span>${list.filter(g=>!g.nodate&&g.date.startsWith(bm)).length} Spiele</span></div>`:''}</div></section>
  <section class="card"><h2>Rangliste</h2>${legendX(PCX.map((c,k)=>[c,CN[k]]))}
  ${fig('bar',{labels:true,keep:true,cats:names,series:[0,1,2,3].map(k=>({n:CN[k],c:PCX[k],v:L.map(s=>s.c[k])})),tipT:i=>L[i].n+' · '+L[i].g+' Spiele'})}
  <div class="scroll"><table class="kt"><thead><tr><th></th>${L.map(x=>`<th><button class="plink" data-player="${esc(x.n)}">${esc(x.n)}</button></th>`).join('')}</tr></thead><tbody>
  <tr><td>Form</td>${L.map(x=>`<td>${formHtml(x.n,5)}</td>`).join('')}</tr>
  <tr><td>Siege</td>${L.map(x=>`<td><b>${pct(x.c[0],x.g)} %</b></td>`).join('')}</tr>
  <tr><td>Niederlagen</td>${L.map(x=>`<td>${pct(x.c[3],x.g)} %</td>`).join('')}</tr></tbody></table></div>
  ${blockN(Y)?`<p class="foot">inkl. ${blockN(Y)} Spiele aus dem Block (nur Platzierungen)</p>`:''}</section>
  ${months.length?`<section class="card"><h2>Siege Monat für Monat</h2>${heatTable(months,names.map(n=>({n,l:n,c:colorHex(n),dot:true})),(m,k)=>(wc[m]||{})[names[k]],{total:m=>gc[m]})}</section>`:''}
  <section class="card"><h2>Rekorde ${esc(Y)}</h2>${factsHtml(funFacts(list,blockN(Y)),1)}</section>`;
}
// Spiele aus dem Block (vor Excel): nur Platzierungen bekannt
function blockFor(year){return blocks.filter(b=>year==='alle'||String(b.year)===year)}
function addBlock(L,year,only){const bs=blockFor(year);if(!bs.length)return L;const M=Object.fromEntries(L.map(x=>[x.n,x]));
  for(const b of bs)for(const [n,arr] of Object.entries(b.players)){if(only&&n!==only)continue;if(!Array.isArray(arr))continue;const c=arr.slice(0,4).map(v=>Math.max(0,Math.round(Number(v)||0)));
    const x=M[n]||(M[n]={n,g:0,c:[0,0,0,0],pts:0,best:-Infinity,ar:0,as:0,amax:0,jr:0,js:0,jany:0,jmax:0,jm:0});const gp=b.gp&&Number(b.gp[n])>0?Math.round(Number(b.gp[n])):c.reduce((a,v)=>a+v,0);x.bg=(x.bg||0)+gp;x.g+=gp;c.forEach((v,k)=>x.c[k]+=v);}
  return Object.values(M).sort(byN)}
const blockN=year=>blockFor(year).reduce((a,b)=>a+(Number(b.games)||0),0);
const gamesKpi=(n,year)=>{const b=blockN(year);return `<div class="kpi"><b>${n+b}</b><span class="mute">Spiele${b?` (${n} + ${b} Block)`:''}</span></div>`};
const avgPts=x=>{const n=x.g-(x.bg||0);return n>0?Math.round(x.pts/n):'–'};
function stats(list){
  const S={};
  for(const g of list){const t=totals(g),pl=places(g),n=g.players.length;
    g.players.forEach((p,i)=>{const s=S[p]||(S[p]={n:p,g:0,c:[0,0,0,0],pts:0,best:-Infinity,ar:0,as:0,amax:0,jr:0,js:0,jany:0,jmax:0,jm:0});
      s.zc=(s.zc||0)+g.zu.filter(v=>v===i).length;s.hc=(s.hc||0)+g.hg.filter(v=>v===i).length;
      s.g++;s.pts+=t[i];s.best=Math.max(s.best,t[i]);
      const k=catOf(g,i);s.c[k]++;
      g.aces.forEach(a=>{if(a){s.ar++;s.as+=a[i];s.amax=Math.max(s.amax,a[i]);}});
      g.rounds.forEach((_,k)=>{if(!g.jolly[k]&&!g.jm[k])return;const jp=jPlus(g,k,i);s.jr++;if(jp){s.js+=jp;s.jany++;}s.jm+=jMinus(g,k,i);s.jmax=Math.max(s.jmax,jp);});});}
  return Object.values(S).sort(byN);
}
const LEG=`<div class="legend"><span><i class="c1"></i>Gewonnen</span><span><i class="c2"></i>Platz 2</span><span><i class="c3"></i>Platz 3</span><span><i class="c4"></i>Verloren</span></div>`;
// Heatmap: Monate untereinander (neueste oben), Spalten mit eigener Farbe, Farbe je nach Wert
const hexA=(c,a)=>{c=String(c);if(c[0]==='#'){const n=parseInt(c.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}const m=c.match(/[\d.]+/g)||[0,0,0];return `rgba(${m[0]},${m[1]},${m[2]},${a})`};
// tatsächliche Farbe einer CSS-Variablen (auch bei light-dark)
const colorHex=n=>{const d=document.createElement('i');d.style.color=colorOf(n);document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c};
function heatTable(months,cols,val,opt){opt=opt||{};const ms=months.slice().sort().reverse();if(!ms.length)return '<p class="mute">Keine Spiele mit Datum.</p>';
  const mx=Math.max(1,...ms.flatMap(m=>cols.map((_,k)=>val(m,k)||0)));let yr='',rows='';
  for(const m of ms){if(m.slice(0,4)!==yr){yr=m.slice(0,4);rows+=`<tr class="yr"><td colspan="${cols.length+1+(opt.total?1:0)}">${yr}</td></tr>`}
    rows+=`<tr><td class="m">${MON[+m.slice(5)-1].slice(0,3)}</td>${cols.map((c,k)=>{const v=val(m,k)||0,a=v?0.16+0.84*v/mx:0;return `<td class="h" style="${v?`background:${hexA(c.c,a.toFixed(2))};${a>.55?'color:#fff':''}`:''}" title="${esc(c.n)} · ${MON[+m.slice(5)-1]} ${m.slice(0,4)}: ${v}">${v||''}</td>`}).join('')}${opt.total?`<td class="t">${opt.total(m)||''}</td>`:''}</tr>`}
  return `<div class="heat"><table><thead><tr><th></th>${cols.map(c=>`<th>${c.dot?`<i style="background:${c.c}"></i>`:''}<span style="${c.tc?`color:${c.c}`:''}">${esc(c.l)}</span></th>`).join('')}${opt.total?'<th class="t">Sp.</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>`}
const PLC=[{n:'Gewonnen',l:'1.',c:'#1f8a5f',tc:1},{n:'Platz 2',l:'2.',c:'#3b7dd8',tc:1},{n:'Platz 3',l:'3.',c:'#e8a317',tc:1},{n:'Verloren',l:'4.',c:'#d1242f',tc:1}];
const placeHeat=rows=>{const M=Object.fromEntries(rows.filter(r=>r.s).map(r=>[r.k,r.s]));return heatTable(Object.keys(M),PLC,(m,k)=>M[m].c[k],{total:m=>M[m].g})};
const legendX=items=>`<div class="legend">${items.map(([c,l])=>`<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div>`;
// Verspielte Spiele: Laufstände nach jeder Runde
// Verspielt: schon fast am Ziel und in Führung (bzw. ganz knapp dran) und trotzdem nicht gewonnen
function blownStats(list){const lim=950,per={},items=[];let lead=null;
  for(const g of list){if(g.sammel)continue;const r=result(g),n=g.players.length,run=g.players.map(()=>0),hiU=g.players.map(()=>-Infinity),ld=g.players.map(()=>-Infinity),ledHi=g.players.map(()=>false);
    g.rounds.forEach(rd=>{rd.forEach((v,i)=>run[i]+=v);run.forEach((v,i)=>{if(v<g.target)hiU[i]=Math.max(hiU[i],v);const oth=Math.max(...run.filter((_,q)=>q!==i));ld[i]=Math.max(ld[i],v-oth);if(v>=Math.min(lim,g.target*.95)&&v>oth)ledHi[i]=true;});});
    g.players.forEach((p,i)=>{if(r.win.includes(p))return;const lost=r.lose.includes(p);
      if(ledHi[i]){const x=per[p]||(per[p]={mid:0,lost:0});lost?x.lost++:x.mid++;items.push({g,p,i,v:Math.max(hiU[i],...g.rounds.map((_,k)=>g.rounds.slice(0,k+1).reduce((t,rd)=>t+rd[i],0))),lost,end:totals(g)[i],pl:places(g)[i]});}
      if(n>1&&(!lead||ld[i]>lead.v))lead={v:ld[i],p,g,lost};});}
  items.sort((a,b)=>b.g.date.localeCompare(a.g.date)||b.g.created-a.g.created);
  return {lim,per,lead,items}}
// Siegquote im Verlauf: kleine Diagramme pro Person
function trendCard(list,names){
  const seqs={};names.forEach(n=>seqs[n]=[]);
  for(const g of list){const r=result(g);g.players.forEach(p=>{if(seqs[p])seqs[p].push(r.win.includes(p)?1:0)})}
  const minLen=Math.min(...names.map(n=>seqs[n].length));if(!names.length||minLen<8)return '';
  const opts=[5,10,20,40].filter(w=>w<=minLen-3),auto=Math.min(40,Math.max(8,Math.floor(minLen/2)));if(!opts.length)return '';
  const win=opts.includes(+ui.tw)?+ui.tw:opts.filter(w=>w<=auto).pop()||opts[0];
  const roll=a=>a.map((_,i)=>i<win-1?null:a.slice(i-win+1,i+1).reduce((x,y)=>x+y,0)/win).filter(v=>v!=null);
  const R={};names.forEach(n=>R[n]=roll(seqs[n]));
  const all=names.flatMap(n=>R[n]),fair=1/(list.some(g=>g.players.length===4)?4:3);
  const lo=Math.max(0,Math.min(fair,...all)-.03),hi=Math.max(fair,...all)+.03;
  const W=200,H=56,P=3,X=n=>i=>P+(W-2*P)*i/(n-1),Y=v=>P+(H-2*P)*(1-(v-lo)/(hi-lo)),yf=Y(fair);
  const cards=names.slice().sort(byName).map(n=>{const r=R[n],e=r[r.length-1],c=colorHex(n),d=Math.round((e-fair)*100),x=X(r.length),pth=smoothPath(r,x,Y,180);
    const id='sq'+esc(n);
    const s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Siegquote ${esc(n)}"><defs><clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${yf}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${yf}" width="${W}" height="${H}"/></clipPath>${gradDef(id+'g',c,.35,.05)}</defs>
      <path d="${pth}L${x(r.length-1).toFixed(1)} ${yf}L${P} ${yf}Z" fill="url(#${id}g)" clip-path="url(#${id}a)"/><path d="${pth}L${x(r.length-1).toFixed(1)} ${yf}L${P} ${yf}Z" fill="#9aa6a0" opacity=".12" clip-path="url(#${id}b)"/>
      <line x1="${P}" x2="${W-P}" y1="${yf}" y2="${yf}" stroke="#b9c3be" stroke-dasharray="2 3" stroke-width=".8"/>
      <path d="${pth}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    return `<div class="sqc"><div class="sqh"><span><span class="kzd2" style="background:${c}"></span>${esc(n)}</span><b>${Math.round(e*100)}\u202f%</b><em class="${d>0?'up':d<0?'dn':''}">${d>0?'+':''}${d}</em></div>${s}</div>`}).join('');
  return `<section class="card"><h2>Siegquote im Verlauf</h2><p class="mute sub2">Ø der letzten ${win} Spiele · Linie: ${Math.round(fair*100)} %</p>${seg(opts.map(w=>[w,w+' Spiele']),win,'tw')}<div class="sqg">${cards}</div></section>`;
}
// Führung zur Spielmitte und Aufholjagden
function leadCard(list,names){
  const o={};names.forEach(n=>o[n]={led:0,held:0,blown:0,wins:0,come:0,last:0});let n=0,lw=0;
  for(const g of list){const R=g.rounds.filter((_,k)=>!g.kor.includes(k));if(R.length<4||g.players.length<3)continue;
    const h=Math.floor(R.length/2),cum=g.players.map((_,i)=>R.slice(0,h).reduce((a,r)=>a+r[i],0)),mx=Math.max(...cum),mn=Math.min(...cum),w=result(g).win;n++;
    let leaderWon=false;g.players.forEach((p,i)=>{const x=o[p];if(!x)return;const L=cum[i]===mx,W=w.includes(p);
      if(L){x.led++;if(W){x.held++;leaderWon=true}else x.blown++}if(W){x.wins++;if(!L)x.come++;if(cum[i]===mn)x.last++}});if(leaderWon)lw++;}
  if(n<5)return '';
  const P=names.slice().sort(byName),mxW=Math.max(1,...P.map(p=>o[p].wins));
  const rows=P.map(p=>{const x=o[p];return `<div class="fr"><span class="nm"><span class="kzd2" style="background:${colorHex(p)}"></span>${esc(p)}</span>
    <div class="fbar" style="width:${x.wins/mxW*100}%">${x.held?`<i style="flex:${x.held}" class="fb1">${x.held}</i>`:''}${x.come?`<i style="flex:${x.come}" class="fb2">${x.come}</i>`:''}</div>
    <span class="fnum">${x.led?Math.round(x.held/x.led*100)+' %':'–'}<small>${x.held} von ${x.led}</small></span><span class="fnum fred">${x.blown}×</span></div>`}).join('');
  return `<section class="card"><h2>Führung und Aufholjagd</h2><p class="mute sub2">Stand zur Spielmitte · ${n} Spiele</p>
  <div class="fhero"><b>${Math.round(lw/n*100)} %</b><span>der Halbzeit-Führenden gewinnen</span></div>
  <div class="fr fh"><span></span><span>Siege</span><span>Führung gehalten</span><span>Führung verspielt</span></div>${rows}
  ${legendX([['#1f8a5c','Sieg aus Führung'],['#8cc9a6','Sieg durch Aufholjagd']])}
  <p class="mute kzn">Als Letzter zur Halbzeit gewonnen: ${P.map(p=>`${esc(p)} ${o[p].last}×`).join(', ')}.</p></section>`;
}
// Spielstil: Minusrunden gegen große Runden
function styleCard(allG,years,names){
  const SM=ui.sst||curY(years);const list=SM==='a'?allG:/^\d{4}$/.test(SM)?allG.filter(g=>g.date.startsWith(SM)):allG.slice(-Number(SM));
  const o={};names.forEach(n=>o[n]={r:0,neg:0,hi:0,sum:0});
  names.forEach(n=>Object.assign(o[n],{dw:0,big:0,cg:0,as:0,jp:0,zg:0,zu:0,pg:0,pc:0,wins:0,come:0,led:0,held:0,sq:0,late:0,lg:0}));
  for(const g of list){const hasC=hatKarten(g),hasZ=g.zu.some(v=>v>=0),hasP=(g.pech||[]).some(a=>a&&a.some(Boolean));
    const R=g.rounds.filter((_,k)=>!g.kor.includes(k)),h=Math.floor(R.length/2),cum=g.players.map((_,i)=>R.slice(0,h).reduce((s2,r)=>s2+r[i],0)),mx=Math.max(...cum),w=result(g).win;
    g.players.forEach((p,i)=>{const x=o[p];if(!x)return;g.rounds.forEach((r,k)=>{if(g.kor.includes(k)||isPech(g,k,i))return;const v=r[i];x.r++;x.sum+=v;x.sq+=v*v;if(v<0)x.neg++;if(v>=150)x.hi++;if(v<=-100)x.dw++;if(v>=200)x.big++;});
      if(hasP){x.pg++;x.pc+=g.rounds.filter((_,k)=>!g.kor.includes(k)&&isPech(g,k,i)).length;}
      if(hasC){x.cg++;g.aces.forEach(q=>{if(q)x.as+=q[i]||0});g.rounds.forEach((_,k)=>x.jp+=jPlus(g,k,i));}
      if(hasZ){x.zg++;x.zu+=g.zu.filter(v=>v===i).length;}
      if(R.length>=4){const L=cum[i]===mx,W=w.includes(p);if(L){x.led++;if(W)x.held++;}if(W){x.wins++;if(!L)x.come++;}
        const f=R.slice(0,h),s2=R.slice(h);x.late+=s2.reduce((q,r)=>q+r[i],0)/s2.length-f.reduce((q,r)=>q+r[i],0)/f.length;x.lg++;}});}
  const P=names.filter(p=>o[p].r>=10);const sel=seg([['a','Gesamt'],...years.slice().sort().map(y=>[y,y]),['5','Letzte 5 Spiele'],['10','Letzte 10 Spiele'],['20','Letzte 20 Spiele']],SM,'sst');
  if(P.length<2)return `<section class="card"><h2>Spielstil</h2>${sel}<p class="mute">Zu wenige Runden für diese Auswahl.</p></section>`;
  P.forEach(p=>{const x=o[p];x.nq=x.neg/x.r;x.hq=x.hi/x.r;x.avg=x.sum/x.r});
  const mH=P.reduce((a,p)=>a+o[p].hq,0)/P.length,mN=P.reduce((a,p)=>a+o[p].nq,0)/P.length,mx=Math.max(...P.flatMap(p=>[o[p].nq,o[p].hq]));
  const XL=[['Zudreher',x=>x.zg>=3?x.zu/x.zg:null,'meiste Zu pro Spiel'],['Jolly-Jäger',x=>x.cg>=3?x.jp/x.cg:null,'meiste Jolly pro Spiel'],['Ass-Magnet',x=>x.cg>=3?x.as/x.cg:null,'meiste Asse pro Spiel'],
    ['Aufholer',x=>x.wins>=3?x.come/x.wins:null,'meiste Siege von hinten'],['Frontläufer',x=>x.led>=3?x.held/x.led:null,'hält eine Führung am sichersten'],
    ['Big Player',x=>x.r?x.big/x.r:null,'meiste Runden ab +200'],['Bruchpilot',x=>x.r?x.dw/x.r:null,'meiste Runden ab −100'],['Pechvogel',x=>x.pg>=3?x.pc/x.pg:null,'meiste „keine Chance“ pro Spiel']];
  const xl={};P.forEach(p=>xl[p]=[]);XL.forEach(([lab,f,ex])=>{const vs=P.map(p=>[p,f(o[p])]).filter(v=>v[1]!=null);if(vs.length<2)return;const mxv=Math.max(...vs.map(v=>v[1]));if(vs.filter(v=>v[1]===mxv).length>1||mxv<=0)return;xl[vs.find(v=>v[1]===mxv)[0]].push([lab,ex]);});
  // Hauptkategorie: Profil, das am besten zu den Werten passt (verglichen mit den anderen am Tisch)
  P.forEach(p=>{const x=o[p];x.sd=Math.sqrt(Math.max(0,x.sq/x.r-x.avg*x.avg));x.lt=x.lg?x.late/x.lg:0;});
  const zs=k=>{const v=P.map(p=>o[p][k]),m=v.reduce((s,q)=>s+q,0)/v.length,sd=Math.sqrt(v.reduce((s,q)=>s+(q-m)*(q-m),0)/v.length)||1;P.forEach(p=>{o[p]['z_'+k]=(o[p][k]-m)/sd})};
  ['hq','nq','sd','lt','avg'].forEach(zs);
  const PROF=[['Punktemaschine','t-k','viel +150, wenig Minus',{hq:1,nq:-1}],
    ['Zocker','t-r','viel +150 und viel Minus',{hq:1,nq:1,sd:.6}],
    ['Konstant','t-k','gleichmäßige Runden',{sd:-1.2,nq:-.4}],
    ['Durststrecke','t-w','wenig +150, viel Minus',{hq:-1,nq:1}],
    ['Angreifer','t-k','viele Runden ab +150',{hq:1.3}],
    ['Sicherheitsspieler','t-k','wenig Minusrunden',{nq:-1.3}],
    ['Wackelkandidat','t-w','viele Minusrunden',{nq:1.3}],
    ['Sammler','t-n','wenig Runden ab +150',{hq:-1.3}],
    ['Endspurtler','t-k','stärker in der 2. Hälfte',{lt:1.4}],
    ['Blitzstarter','t-n','stärker in der 1. Hälfte',{lt:-1.4}],
    ['Achterbahn','t-r','stark schwankende Runden',{sd:1.4}]];
  const ALLR=['Allrounder','t-n','überall im Schnitt'];
  const tag=x=>{let best=null,bs=.75;PROF.forEach(pr=>{const w=pr[3],n=Math.sqrt(Object.values(w).reduce((s,q)=>s+q*q,0));const sc=Object.entries(w).reduce((s,[k,q])=>s+q*x['z_'+k],0)/n;if(sc>bs){bs=sc;best=pr}});return best||ALLR};
  const rows=P.sort(byName).map(p=>{const x=o[p],t=tag(x);return `<div class="sr"><span class="nm"><span><span class="kzd2" style="background:${colorHex(p)}"></span>${esc(p)}</span><span class="stag ${t[1]}">${t[0]}</span>${xl[p].map(([l,e])=>`<span class="stag t-x" title="${esc(e)}">${esc(l)}</span>`).join('')}</span>
    <div class="sl"><span>${Math.round(x.nq*100)} %</span><i style="width:${x.nq/mx*80}%"></i></div><div class="sh"><i style="width:${x.hq/mx*80}%"></i><span>${Math.round(x.hq*100)} %</span></div><span class="fnum">${Math.round(x.avg)}</span></div>`}).join('');
  return `<section class="card"><h2>Spielstil</h2><p class="mute sub2">Ø aller: ${Math.round(mN*100)}\u202f% Minus · ${Math.round(mH*100)}\u202f% ab +150</p>${sel}<p class="mute kzn" style="margin:8px 0 4px">${list.length} Spiele ausgewertet</p>
  <div class="sr fh"><span></span><span class="tar">Minusrunden</span><span>Runden ab +150</span><span class="tar">Ø Runde</span></div>${rows}
  ${(()=>{const ty=[...new Map(P.map(p=>{const t=tag(o[p]);return [t[0],t]})).values()];return `<div class="slg"><b>Spielstil</b>${ty.map(t=>`<span><span class="stag ${t[1]}">${t[0]}</span>${t[2]}</span>`).join('')}</div>`})()}${(()=>{const used=XL.filter(([l])=>P.some(p=>xl[p].some(q=>q[0]===l)));return used.length?`<div class="slg"><b>Extras <small>· Bestwert am Tisch</small></b>${used.map(([l,,e])=>`<span><span class="stag t-x">${esc(l)}</span>${esc(e)}</span>`).join('')}</div>`:''})()}</section>`;
}
function strengthCard(list,P){
  const S={};for(const g of list){const hasC=hatKarten(g),hasZ=g.zu.some(v=>v>=0),w=result(g).win;
    g.players.forEach((p,i)=>{const o=S[p]||(S[p]={g:0,w:0,r:0,sum:0,dw:0,big:0,cg:0,as:0,jp:0,zg:0,zu:0});o.g++;if(w.includes(p))o.w++;
      g.rounds.forEach((rd,k)=>{if(g.kor.includes(k)||isSam(g,k))return;const v=rd[i];o.r++;o.sum+=v;if(v>=200)o.big++;if(v<=-100&&!isPech(g,k,i))o.dw++;});
      if(hasC){o.cg++;g.aces.forEach(a=>{if(a)o.as+=a[i]||0});g.rounds.forEach((_,k)=>o.jp+=jPlus(g,k,i));}
      if(hasZ){o.zg++;o.zu+=g.zu.filter(v=>v===i).length;}});}
  const names=Object.keys(S);if(names.length<2||!S[P])return '';
  const num=v=>v.toFixed(1).replace('.',','),share=v=>num(v*100)+'\u202f%';
  const M=[['Siegquote',o=>o.g?o.w/o.g:null,1,share],['Ø Runde',o=>o.r?o.sum/o.r:null,1],['Höhenflug',o=>o.r?o.big/o.r:null,1,share],['Absturz',o=>o.r?o.dw/o.r:null,-1,share],['Asse',o=>o.cg?o.as/o.cg:null,1],['Jolly +',o=>o.cg?o.jp/o.cg:null,1],['Zugedreht',o=>o.zg?o.zu/o.zg:null,1]];
  const rows=M.map(([l,f,d,fm=num])=>{const vs=names.map(n=>f(S[n])).filter(v=>v!=null),v=f(S[P]);if(v==null||vs.length<2)return null;const m=vs.reduce((a,b)=>a+b,0)/vs.length;if(!m)return null;return {l,dev:(v-m)/Math.abs(m)*d,v:fm(v),m:fm(m)}}).filter(Boolean).sort((a,b)=>b.dev-a.dev);
  if(!rows.length)return '';
  return `<section class="card"><h2>Stärken und Schwächen</h2><p class="mute sub2">Grün = besser als der Tisch</p>${rows.map(r=>{const pos=r.dev>=0,w=Math.min(.5,Math.abs(r.dev))*100;return `<div class="sw"><span>${r.l}</span><div class="swb"><i style="${pos?'left':'right'}:50%;width:${w}%;background:${pos?'#1f8a5c':'#d64541'}"></i></div><span class="swv"><b class="${pos?'up':'dn'}">${r.v}</b> · Tisch ${r.m}</span></div>`}).join('')}</section>`}
function duelCard(list,names){
  const P=names.slice().sort(byName),R=[];
  for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++){let n=0,w=0;for(const g of list){const i=g.players.indexOf(P[a]),j=g.players.indexOf(P[b]);if(i<0||j<0)continue;const t=totals(g);if(t[i]===t[j])continue;n++;if(t[i]>t[j])w++}if(n>=5)R.push([P[a],P[b],w,n])}
  if(!R.length)return '';
  return `<section class="card"><h2>Direktduell</h2><p class="mute sub2">Wer landet im selben Spiel vorne</p>${R.map(([a,b,w,n])=>{const p=Math.round(w/n*100);return `<div class="dd"><span style="color:${colorOf(a)}">${esc(a)}</span><div class="ddb" title="${n} Spiele"><i style="flex:${w}">${w?p+' %':''}</i><i style="flex:${n-w}">${n-w?100-p+' %':''}</i></div><span style="color:${colorOf(b)}">${esc(b)}</span></div>`.replace('<i style="flex:'+w+'">','<i style="flex:'+w+';background:'+colorOf(a)+'">').replace('<i style="flex:'+(n-w)+'">','<i style="flex:'+(n-w)+';background:'+colorOf(b)+'">')}).join('')}</section>`}
function renderStats(){
  const all=games.filter(g=>g.status==='done'&&g.rounds.length);
  if(!all.length)return `<section class="card empty"><h2>Noch keine Statistik</h2><p class="mute">Sobald das erste Spiel beendet ist, siehst du hier die Auswertung.</p></section>`;
  const years=[...new Set(all.map(g=>g.date.slice(0,4)))].sort().reverse();
  if(ui.year!=='alle'&&!years.includes(ui.year))ui.year=curY(years);
  const list=all.filter(g=>ui.year==='alle'||g.date.startsWith(ui.year)).sort(byDate);
  const L0=stats(list),L=addBlock(L0,ui.year),names=L0.map(s=>s.n).sort(byName);
  const rounds=list.reduce((s,g)=>s+nRounds(g),0);
  const yc=`<div class="chips">${['alle',...years].map(y=>`<button class="chip fchip${ui.year===y?' on':''}" data-year="${y}">${y==='alle'?'Alle Jahre':y}</button>`).join('')}</div>`;
  // Siege kumuliert über die Spiele
  const M=ui.metric||0;
  const B0=Object.fromEntries(L.map(x=>[x.n,x])),bN=blockN(ui.year);
  const cum=Object.fromEntries(names.map(n=>[n,[bN&&B0[n]?addBlock([],ui.year,n).reduce((a,x)=>a+x.c[M],0):0]]));
  list.forEach(g=>{for(const n of names){const a=cum[n],i=g.players.indexOf(n);a.push(a[a.length-1]+(i>=0&&catOf(g,i)===M?1:0));}});
  const top=names.slice().sort((a,b)=>cum[b][cum[b].length-1]-cum[a][cum[a].length-1])[0],topV=cum[top][cum[top].length-1];
  const head=['führt mit '+topV+(topV===1?' Sieg':' Siegen'),'hat die meisten 2. Plätze ('+topV+')','hat die meisten 3. Plätze ('+topV+')','hat am öftesten verloren ('+topV+'×)'][M];
  const lc=fig('line',{x:[bN?'Block':'',...list.map(g=>g.nodate?g.date.slice(0,4):short(g.date))],series:names.map(n=>({n,c:colorOf(n),v:cum[n]})),tip:i=>i?'Spiel '+(i+bN)+' · '+dd(list[i-1]):(bN?'Stand nach '+bN+' Spielen im Block':'Start')});
  // Kennzahlen: Zeilen = Kennzahl, Spalten = Spieler
  const KZ={};for(const g of list){const hasC=hatKarten(g),hasZ=g.zu.some(v=>v>=0);
    g.players.forEach((p,i)=>{const o=KZ[p]||(KZ[p]={r:0,neg:0,dw:0,big:0,cg:0,zg:0,as:0,jp:0,jn:0,zu:0,hg:0,pg:0,pc:0,sn:0,sp:0});
      for(const k of g.straf||[]){const v=g.rounds[k]&&g.rounds[k][i];if(v<0){o.sn++;o.sp-=v;}}
      g.rounds.forEach((r,k)=>{if(g.kor.includes(k))return;const v=r[i],pe=isPech(g,k,i);o.r++;if(v<0&&!pe)o.neg++;if(v<=-100&&!pe)o.dw++;if(v>=200)o.big++;});
      if(hasC){o.cg++;g.aces.forEach(a=>{if(a)o.as+=a[i]||0});g.rounds.forEach((_,k)=>{o.jp+=jPlus(g,k,i);o.jn+=jMinus(g,k,i);});}
      if(hasZ){o.zg++;o.zu+=g.zu.filter(v=>v===i).length;o.hg+=g.hg.filter(v=>v===i).length;}
      if((g.pech||[]).some(a=>a&&a.some(Boolean))){o.pg++;o.pc+=g.rounds.filter((_,k)=>!g.kor.includes(k)&&isPech(g,k,i)).length;}});}
  const kzP=L.filter(s=>s.g>0).map(s=>s.n),mitStrafe=list.some(g=>g.straf&&g.straf.length);
  const kv=(p,k)=>{const s=B0[p]||{g:0,c:[0,0,0,0]},o=KZ[p]||{};const n=s.c.reduce((a,v)=>a+v,0);
    switch(k){case'win':return n?s.c[0]/n:null;case'lose':return n?s.c[3]/n:null;case'dw':return o.r?o.dw:null;case'big':return o.r?o.big:null;
      case'as':return o.cg?o.as/o.cg:null;case'jp':return o.cg?o.jp/o.cg:null;case'jn':return o.cg?o.jn/o.cg:null;case'zu':return o.zg?o.zu/o.zg:null;case'hg':return o.zg?o.hg:null;case'pc':return o.pg?o.pc/o.pg:null;case'sn':return mitStrafe&&o.r?o.sn:null;case'sp':return mitStrafe&&o.r?o.sp:null;}};
  const pc=v=>Math.round(v*100)+' %',d1=v=>v.toFixed(1).replace('.',','),i0=v=>String(v);
  const KG=[['Ergebnisse',[['Siegquote','win',1,pc],['Niederlagenquote','lose',-1,pc],['Absturz','dw',-1,i0],['Höhenflug','big',1,i0]]],
    ['Karten · Schnitt pro Spiel',[['Asse','as',1,d1],['Jolly +','jp',1,d1],['Jolly −','jn',-1,d1],['Zugedreht','zu',1,d1],['Handglatte','hg',1,i0],['Keine Chance','pc',-1,d1]]],
    ['Sanduhr · gesamt',[['Strafen','sn',-1,i0],['Strafpunkte','sp',-1,i0]]]];
  const kzRow=([lab,k,dir,fmt])=>{const vs=kzP.map(p=>kv(p,k));const ok=vs.filter(v=>v!=null);if(!ok.length)return '';const best=dir>0?Math.max(...ok):Math.min(...ok),same=ok.every(v=>v===ok[0]);
    return `<tr><td class="lb">${lab}</td>${vs.map(v=>`<td>${v==null?'<span class="mute">–</span>':(!same&&ok.length>1&&v===best?`<span class="bv">${fmt(v)}</span>`:fmt(v))}</td>`).join('')}</tr>`};
  const ajc=kzP.length?`<section class="card"><h2>Kennzahlen</h2><p class="mute" style="margin:-4px 0 8px">Grün = Bestwert</p><div class="kzw"><table class="kz"><thead><tr><th></th>${kzP.map(p=>`<th><span class="kzd" style="background:${colorHex(p)}"></span>${esc(p)}</th>`).join('')}</tr></thead><tbody>${KG.map(([g,rows])=>{const body=rows.map(kzRow).join('');return body?`<tr><td colspan="${kzP.length+1}" class="gh">${g}</td></tr>${body}`:''}).join('')}</tbody></table></div><p class="mute kzn">Absturz ≤ −100 · Höhenflug ≥ +200 · Handglatte gesamt</p></section>`:'';
  const SS=[0,1,2,3].map(()=>({g:0,c:[0,0,0,0],pts:0}));
  for(const g of list){const t=totals(g),pl=places(g),n=g.players.length;if(n!==4)continue;g.players.forEach((_,i)=>{const x=SS[i];x.g++;x.pts+=t[i];x.c[catOf(g,i)]++;});}
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  const VS=blownStats(list),vn=L.map(x=>x.n).filter(n=>VS.per[n]);
  const vsc=vn.length?`<section class="card"><h2>Verspielt</h2><p class="sub">Mit ${VS.lim}+ geführt, nicht gewonnen</p>${legendX([['#e8a317','nicht gewonnen'],['#d1242f','sogar verloren']])}${fig('bar',{stack:true,labels:true,keep:true,cats:vn,series:[{n:'nicht gewonnen',c:'#e8a317',v:vn.map(n=>VS.per[n].mid)},{n:'sogar verloren',c:'#d1242f',v:vn.map(n=>VS.per[n].lost)}],tipT:i=>vn[i]})}
  <details class="vsl"><summary>Alle ${VS.items.length} Spiele anzeigen</summary><div class="vsl-l">${VS.items.map(x=>`<button class="vsl-r" data-hg="${esc(x.g.id)}" data-hk="" data-hi="${x.i}"><span class="d">${esc(dd(x.g))}</span><b>${esc(x.p)}</b><span>hatte ${x.v}</span><span class="${x.lost?'rl':'rm'}">${x.lost?'Letzter':x.pl+'. Platz'} mit ${x.end}</span><i>›</i></button>`).join('')}</div></details></section>`:'';
  const html=`\u00010<section class="card">${(()=>{const dm=list.map(gameDur).filter(v=>v!=null);return `<div class="kpis${dm.length>=3?' kpis4':''}">${gamesKpi(list.length,ui.year)}<div class="kpi"><b>${rounds}</b><span class="mute">Runden</span></div><div class="kpi"><b>${(rounds/list.length).toFixed(1).replace('.',',')}</b><span class="mute">Ø Runden pro Spiel</span></div>${dm.length>=3?`<div class="kpi"><b>${fmtDur(dm.reduce((s,v)=>s+v,0)/dm.length)}</b><span class="mute">Ø Spieldauer</span></div>`:''}</div>`})()}</section>
  \u00011<section class="card"><div class="ch"><h2>${esc(top)} ${head}</h2>${seg([[0,'Siege'],[1,'Platz 2'],[2,'Platz 3'],[3,'Niederlagen']],M,'metric')}</div>${lc}</section>
  \u00010<section class="card"><h2>Platzierungen</h2>${LEG}
  ${fig('bar',{labels:true,keep:true,cats:L.map(s=>s.n),series:[0,1,2,3].map(k=>({n:CN[k],c:PCX[k],v:L.map(s=>s.c[k])})),tipT:i=>L[i].n+' · '+L[i].g+' Spiele'})}
  <div class="plinks">${L.map(s=>`<button class="plink" data-player="${esc(s.n)}">${esc(s.n)} ›</button>`).join('')}</div>
  <div class="scroll"><table class="kt"><thead><tr><th></th>${L.map(s=>`<th>${esc(s.n)}</th>`).join('')}</tr></thead><tbody>
  <tr><td>Form</td>${L.map(s=>`<td>${formHtml(s.n,5)}</td>`).join('')}</tr>
  <tr><td>Ø Endstand</td>${L.map(s=>`<td>${avgPts(s)}</td>`).join('')}</tr></tbody></table></div>
  ${blockN(ui.year)?`<p class="foot">inkl. ${blockN(ui.year)} Spiele aus dem Block (nur Platzierungen)</p>`:''}</section>
  \u00010${ajc}

  \u00011${trendCard(list,kzP)}
  \u00011${leadCard(list,kzP)}
  \u00011${endCard(list)}
  \u00011${styleCard(all.slice().sort(byDate),years,kzP)}
  \u00013<section class="card"><h2>Sitzplätze</h2><div class="seatstat">${seq(4).map(k=>[SS[k],k]).map(([x,k])=>`<div>${seatImg(k,52)}<span class="pn">Platz ${seatNo(k)}</span><span class="sq2"><span><b>${pct(x.c[0],x.g)} %</b><span class="mute">Siege</span></span><span><b>${pct(x.c[3],x.g)} %</b><span class="mute">Niederlagen</span></span></span></div>`).join('')}</div></section>
  \u00013${nbCard(list,L.map(x=>x.n))}
  \u00010${duelCard(list,L.map(x=>x.n))}
  \u00011${vsc}`;
  const T=String(ui.stab||0);
  return yc+`<div class="stabs">${seg([[0,'Übersicht'],[1,'Verlauf'],[3,'Sitzplätze']],T,'stab')}</div>`+html.split('\u0001').filter(x=>x[0]===T).map(x=>x.slice(1)).join('');
}
const COL=(()=>{try{return new Set(JSON.parse(localStorage.getItem('jolly-col')||'[]'))}catch(_){return new Set()}})();
const colKey=h=>h.closest('.ch')?'Verlauf':h.textContent.trim();
const applyCol=()=>document.querySelectorAll('#app.cz .card h2').forEach(h=>h.closest('.card').classList.toggle('col',COL.has(colKey(h))));
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('#app.cz .card h2');if(!h)return;const k=colKey(h);COL.has(k)?COL.delete(k):COL.add(k);h.closest('.card').classList.toggle('col',COL.has(k));try{localStorage.setItem('jolly-col',JSON.stringify([...COL]))}catch(_){}});
function render(){
  const v=view();
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));
  const fid=document.activeElement&&document.activeElement.id;
  const openD=[...document.querySelectorAll('details[open] [data-del]')].map(b=>b.dataset.del);
  obs.forEach(o=>o.disconnect());obs=[];charts.length=0;seen=null;
  const liste=()=>{const w=$('#app .gcard .rtw');return w?{w,k:w.closest('.gcard').dataset.gid+':'+w.querySelectorAll('tbody tr').length,y:w.scrollTop}:null},alt=liste();
  $('#app').innerHTML=!loaded?'<section class="card empty"><p class="mute">Lade Spiele …</p></section>':v==='historie'?renderHist():v==='statistik'?renderStats():v==='spieler'?renderPlayer():v==='jahr'?renderYear():renderSpiel();
  $('#app').classList.toggle('cz',loaded&&v==='statistik');applyCol();
  if(ui.draw)$('#app').insertAdjacentHTML('beforeend',drawHtml());
  if(ui.back&&ui.back.v===v)ui.back=null;
  if(ui.back){const lab={statistik:'Statistik',jahr:'Rückblick',spieler:'Spieler',spiel:'Spiel'}[ui.back.v]||'Zurück';$('#app').insertAdjacentHTML('beforeend',`<button class="backfab" data-back aria-label="Zurück zu ${lab}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>${lab}</button>`);}
  if(ui.backY!=null){const y=ui.backY;ui.backY=null;requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,y)));}
  for(const id of openD){const b=document.querySelector(`[data-del="${CSS.escape(id)}"]`);const dt=b&&b.closest('details');if(dt)dt.open=true;}
  document.querySelectorAll('.fig').forEach(f=>{const c=charts[+f.dataset.c];if(c)(c.type==='line'?lineChart:barChart)(f,c.o)});
  requestAnimationFrame(()=>document.querySelectorAll('.scend').forEach(e=>{e.scrollLeft=e.scrollWidth}));
  const f=fid&&document.getElementById(fid);if(f&&f.tagName==='INPUT')f.focus();
  uhrPaint();
  // neue Runde: ans Ende, sonst bleibt die Stelle
  const neu=liste();if(neu)neu.w.scrollTop=alt&&alt.k===neu.k?alt.y:neu.w.scrollHeight;
  if(ui.hlScroll&&v==='historie'){const h=document.getElementById('hlgame');if(h){ui.hlScroll=false;requestAnimationFrame(()=>h.scrollIntoView({block:'start'}));}}
}
const CNT={jl:{c:'cj',n:'Jolly gehoben',max:6,ph:'J'},jn:{c:'cjm',n:'Jolly im Minus',max:6,ph:'J−'},ac:{c:'ca',n:'Asse',max:8,ph:'A'}};
const cntPh=k=>`<span class="ph" aria-hidden="true">${CNT[k].ph}</span>`;
const cntBtn=(g,kind,i,v)=>{v=+v||0;return `<button type="button" class="cnt ${CNT[kind].c}${v?' on':''}" data-cnt="${kind}" data-ci="${i}" aria-label="${CNT[kind].n} ${esc(g.players[i])}: ${v}. Tippen plus eins, lange drücken minus eins">${v||cntPh(kind)}</button>`};
function cntStep(btn,d){const gid=btn.closest('[data-g]').dataset.g,kind=btn.dataset.cnt,k=btn.dataset.ci,box=kind==='jl'?ui.jol:kind==='jn'?ui.jmn:ui.ace;const o=box[gid]||(box[gid]={});o[k]=Math.max(0,Math.min(CNT[kind].max,(+o[k]||0)+d));
  const v=o[k];if(v)btn.textContent=v;else btn.innerHTML=cntPh(kind);btn.classList.toggle('on',!!v);btn.classList.remove('pop');void btn.offsetWidth;btn.classList.add('pop');if(d<0&&navigator.vibrate)try{navigator.vibrate(15)}catch(e){}}
// Zähler: Tippen = +1, lange drücken = −1
{let pt=null;
 const app=document.getElementById('app');
 app.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button[data-cnt]');if(!b)return;pt={b,long:false,x:e.clientX,y:e.clientY,t:setTimeout(()=>{if(pt&&pt.b===b){pt.long=true;cntStep(b,-1);}},450)};});
 app.addEventListener('pointermove',e=>{if(pt&&(Math.abs(e.clientX-pt.x)>10||Math.abs(e.clientY-pt.y)>10)){clearTimeout(pt.t);pt.cancel=true;}});
 const end=e=>{if(!pt)return;clearTimeout(pt.t);const p=pt;pt=null;if(e.type==='pointerup'&&!p.long&&!p.cancel)cntStep(p.b,1);};
 app.addEventListener('pointerup',end);app.addEventListener('pointercancel',end);
 app.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('button[data-cnt]'))e.preventDefault();});
 app.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-cnt]');if(b&&e.detail===0)cntStep(b,1);},true);}
// Pfeiltasten in „Runde eintragen“
function entCells(row){return [...row.querySelectorAll('input[data-i],button[data-cnt],button[data-zu],button[data-hgl],button[data-pech]')];}
function entFocus(el){if(!el)return;el.focus();if(el.select&&el.tagName==='INPUT')el.select();}
$('#app').addEventListener('keydown',e=>{const t=e.target;const f=t.closest&&t.closest('form.roundf');if(!f||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
  const rows=[...f.querySelectorAll('.ent:not(.hd)')],row=t.closest('.ent');if(!row)return;const r=rows.indexOf(row),cells=entCells(row),c=cells.indexOf(t);if(c<0)return;
  const isIn=t.tagName==='INPUT';let k=e.key;
  const go=(rr,cc)=>{const tr=rows[rr];if(!tr)return false;const cs=entCells(tr);let x=cs[Math.max(0,Math.min(cs.length-1,cc))];
    // gesperrte Felder überspringen
    let step=cc>=c?1:-1,guard=0;while(x&&x.disabled&&guard++<8){x=cs[cs.indexOf(x)+step]||cs[cs.indexOf(x)-step];}
    entFocus(x);return true;};
  if(f.classList.contains('inl')){// Spieler stehen nebeneinander: links/rechts wechselt die Person, hoch/runter das Feld
    if(k==='ArrowLeft'||k==='ArrowRight'){if(isIn&&!(t.selectionStart===t.selectionEnd&&(k==='ArrowRight'?t.selectionEnd===t.value.length:t.selectionStart===0)))return;e.preventDefault();go(r+(k==='ArrowRight'?1:-1),c);return;}
    if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();let x=c+(k==='ArrowDown'?1:-1);while(cells[x]&&cells[x].disabled)x+=(k==='ArrowDown'?1:-1);if(cells[x])entFocus(cells[x]);return;}}
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();go(r+(k==='ArrowDown'?1:-1),c);return;}
  if(k==='ArrowRight'){if(isIn&&!(t.selectionStart===t.selectionEnd&&t.selectionEnd===t.value.length))return;e.preventDefault();let n=c+1;while(cells[n]&&cells[n].disabled)n++;if(cells[n])entFocus(cells[n]);else go(r+1,0);return;}
  if(k==='ArrowLeft'){if(isIn&&!(t.selectionStart===t.selectionEnd&&t.selectionStart===0))return;e.preventDefault();let n=c-1;while(n>=0&&cells[n].disabled)n--;if(n>=0)entFocus(cells[n]);else if(r>0){const cs=entCells(rows[r-1]);entFocus(cs[cs.length-1]);}return;}
  if(isIn)return;
  if(k==='Enter'){e.preventDefault();const ins=[...f.querySelectorAll('input[data-i]')],nx=ins[r+1];if(nx)entFocus(nx);else f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));return;}
  if(t.dataset.cnt!=null){if(k===' '||k==='+'){e.preventDefault();cntStep(t,1);}else if(k==='-'||k==='−'||k==='Backspace'||k==='Delete'){e.preventDefault();cntStep(t,-1);}return;}
  if(k===' '||k==='+'){e.preventDefault();const sel=t.dataset.zu!=null?`[data-zu="${t.dataset.zu}"]`:t.dataset.pech!=null?`[data-pech="${t.dataset.pech}"]`:`[data-hgl="${t.dataset.hgl}"]`,gid=f.dataset.g;t.click();const nf=document.querySelector(`form.roundf[data-g="${CSS.escape(gid)}"] ${sel}`);if(nf)nf.focus();}
});
// Enter: weiter zum Punktefeld des nächsten Spielers, beim letzten speichern
$('#app').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const f=e.target.closest&&e.target.closest('form.roundf');if(!f||e.target.tagName!=='INPUT')return;
  const i=+(e.target.dataset.i??e.target.dataset.jl??e.target.dataset.jn??e.target.dataset.ac);const ins=[...f.querySelectorAll('input[data-i]')],pos=ins.findIndex(x=>+x.dataset.i===i),nx=ins[pos+1];e.preventDefault();
  if(nx){nx.focus();nx.select&&nx.select();}else f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));});
$('#app').addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='addP'){const n=$('#pname').value.trim();if(/^[0-9A-Za-zÄÖÜäöüß .-]{1,12}$/.test(n)&&!ui.sel.includes(n)){ui.sel.push(n);ui.extra=(ui.extra||[]).concat(n);render();}}
  if(e.target.classList.contains('roundf')){const g=games.find(x=>x.id===e.target.dataset.g);if(g)addRound(g);}
});
$('#app').addEventListener('input',e=>{const el=e.target;
  if(el.dataset.jl!=null||el.dataset.ac!=null||el.dataset.jn!=null){const gid=el.closest('[data-g]').dataset.g,box=el.dataset.jl!=null?ui.jol:el.dataset.jn!=null?ui.jmn:ui.ace,k=el.dataset.jl??el.dataset.jn??el.dataset.ac;(box[gid]||(box[gid]={}))[k]=Math.max(0,Math.min(8,parseInt(String(el.value).replace(/[−–]/g,'-'),10)||0));}
  if(el.dataset.i!=null){const gid=el.closest('[data-g]').dataset.g;(ui.draft[gid]||(ui.draft[gid]={}))[el.dataset.i]=el.value;}
  if(el.id==='target')ui.target=el.value;
  if(el.id==='gdate'){ui.date=el.value;ui.dateSet=true;}
  if(el.dataset.kor!=null)ui.kor[el.closest('[data-g]').dataset.g]=el.checked;
});
$('#app').addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.gdate!=null){const g=games.find(x=>x.id===el.dataset.gdate),v=el.value;if(g&&/^\d{4}-\d\d-\d\d$/.test(v)&&(v!==g.date||g.nodate)){persist({...g,date:v,nodate:false});setStatus('Datum geändert auf '+v.split('-').reverse().join('.')+'.');}}});
$('#app').addEventListener('click',e=>{
  const tr=e.target.closest('tr[data-edit]');if(tr&&!e.target.closest('button')){const g=games.find(x=>x.id===tr.closest('[data-gid]')?.dataset.gid);if(!g)return;const k=+tr.dataset.edit;
    if(ui.arm&&ui.arm.g===g.id&&ui.arm.k===k){startEdit(g,k);return}
    const a=ui.arm={g:g.id,k};render();setTimeout(()=>{if(ui.arm===a){ui.arm=null;if(!busy())render()}},3000);return;}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.wpfull){openWp(d.wpfull);return;}
  if(d.restore){b.disabled=true;api('restore',{id:d.restore}).then(load).catch(()=>{b.disabled=false;setStatus('Wiederherstellen nicht möglich.')});return;}
  if(d.cancel!=null){const gid=b.closest('[data-g]').dataset.g;ui.edit=null;ui.err='';ui.draft[gid]={};ui.zu[gid]=-1;ui.hg[gid]=-1;ui.pech[gid]={};ui.jol[gid]={};ui.ace[gid]={};ui.jmn[gid]={};ui.kor[gid]=false;zurueck(gid);render();return;}
  if(d.hg){ui.back={v:view(),y:scrollY};ui.hl={g:d.hg,k:d.hk===''?null:+d.hk,i:d.hi===''?null:+d.hi};ui.hlScroll=true;location.hash='historie';render();return;}
  if(d.share){const g=games.find(x=>x.id===d.share);if(g)doShare(g);return;}
  if(d.back!=null&&ui.back){const bk=ui.back;ui.back=null;ui.backY=bk.y;location.hash=bk.v;render();return;}
  const active=()=>{const act=games.filter(g=>g.status==='active').sort((a,b)=>b.created-a.created);return act.find(x=>x.id===ui.open)||act[0]};
  if(d.pick!=null){const k=ui.sel.indexOf(d.pick);k>=0?ui.sel.splice(k,1):ui.sel.push(d.pick);ui.prefill=false;render();}
  else if(b.id==='clr'){ui.sel=[];ui.prefill=false;render();}
  else if(d.dealer!=null){ui.dealer=ui.dealer===d.dealer?null:d.dealer;render();}
  else if(b.id==='preset'){ui.prefill=true;render();}
  else if(b.id==='start')startGame();
  else if(d.open){ui.open=d.open;if(d.open!=='new')ui.done=null;render();}
  else if((d.undo!=null||(d.finish!=null&&b.classList.contains('ghost')))&&!b.dataset.ok){const t=b.textContent;b.dataset.ok=1;b.textContent='Wirklich?';setTimeout(()=>{delete b.dataset.ok;b.textContent=t},4000);}
  else if(d.undo!=null){if(ui.edit){const gid=ui.edit.g;ui.edit=null;zurueck(gid)}const g=games.find(x=>x.id===(d.g2||b.closest('[data-g]').dataset.g));if(g){const k=g.rounds.length-1;persist({...g,rounds:g.rounds.slice(0,-1),aces:g.aces.slice(0,-1),jolly:g.jolly.slice(0,-1),jm:g.jm.slice(0,-1),zu:g.zu.slice(0,-1),hg:g.hg.slice(0,-1),pech:(g.pech||[]).slice(0,k),ts:g.ts.slice(0,-1),kor:g.kor.filter(x=>x!==k),straf:(g.straf||[]).filter(x=>x!==k)});}}
  else if(d.finish!=null){const g=active();if(g){g.rounds.length?finish(g):persist(g,true);}}
  else if(d.reopen){const g=games.find(x=>x.id===d.reopen);if(g){ui.open=g.id;ui.done=null;persist({...g,status:'active'});location.hash='spiel';}}
  else if(d.metric!=null){ui.metric=+d.metric;render();}
  else if(d.stab!=null){ui.stab=+d.stab;render();}
  else if(d.hgl!=null){const gid=b.closest('[data-g]').dataset.g,k=+d.hgl;ui.hg[gid]=ui.hg[gid]===k?-1:k;ui.zu[gid]=ui.hg[gid]===k?k:-1;render();}
  else if(d.pech!=null){const gid=b.closest('[data-g]').dataset.g,k=+d.pech,o=ui.pech[gid]||(ui.pech[gid]={});o[k]=!o[k];render();}
  else if(d.zu!=null){const gid=b.closest('[data-g]').dataset.g,k=+d.zu;if(ui.hg[gid]>=0)return;ui.zu[gid]=ui.zu[gid]===k?-1:k;render();}
  else if(d.sst){ui.sst=d.sst;render();}else if(d.tw){ui.tw=d.tw;render();}
  else if(d.nba!=null){ui.nbA=d.nba;if(ui.nbB===d.nba)ui.nbB=null;render();}
  else if(d.nbb!=null){ui.nbB=d.nbb;if(ui.nbA===d.nbb)ui.nbA=null;render();}
  else if(d.nbsw!=null){const x=document.querySelector('[data-nba].on'),y=document.querySelector('[data-nbb].on');if(x&&y){ui.nbA=y.dataset.nbb;ui.nbB=x.dataset.nba;}render();}
  else if(d.player!=null){ui.player=d.player;if(location.hash!=='#spieler')location.hash='spieler';else render();scrollTo(0,0);}
  else if(d.yk){ui[d.yk]=d.yv;render();}
  else if(d.drawgo!=null)drawCards();
  else if(d.drawx!=null){ui.draw=null;render();}
  else if(d.drawok!=null){const dr=ui.draw,g=games.find(x=>x.id===dr.g);ui.draw=null;if(g){const ng={...g,[dr.kind==='win'?'tbw':'tbl']:dr.res};persist(ng);finish(ng);}}
  else if(d.year){ui.year=d.year;render();}
  else if(d.del){if(ui.confirm===d.del){const g=games.find(x=>x.id===d.del);ui.confirm=null;if(g)persist(g,true);}else{ui.confirm=d.del;render();setTimeout(()=>{if(ui.confirm===d.del){ui.confirm=null;render();}},4000);}}
});
// Antippen im Menü setzt die Zeiträume wieder auf das laufende Jahr
document.querySelector('nav').addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.dataset.v!==view())ui.year=ui.ry=ui.sst=null});
addEventListener('hashchange',render);
render();
const isMeta=b=>b&&b.players&&typeof b.players==='object'&&/^\d{4}$/.test(String(b.year));
const busy=()=>{const a=document.activeElement;return a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)};
async function load(){const vor=seit={...PEND};const r=await api('all');rev=r.rev;games=(r.games||[]).map(x=>clean(x.id,x));
  for(const[id,p]of Object.entries({...vor,...PEND})){games=games.filter(x=>x.id!==id);if(!p.del)games.push(clean(id,p.body));}
  if(seit===vor)seit=null;blocks=(r.meta||[]).filter(isMeta);setQuotes(r.quotes);loaded=true;setStatus((r.api||0)<MIN_API?'Apps Script veraltet, bitte Code.gs neu bereitstellen.':'Synchronisiert für alle.');render();}
function showLogin(msg){$('#login').classList.add('on');$('#loginerr').textContent=msg||'';setTimeout(()=>$('#code').focus(),50);}
function start(){retry();load().then(loadBilder).catch(e=>{if(e.code!=='auth')setStatus(e.message==='config'?'Die App ist noch nicht fertig eingerichtet (Adresse fehlt in config.js).':'Spiele lassen sich gerade nicht laden. Internetverbindung prüfen.');});}
$('#loginf').addEventListener('submit',async ev=>{ev.preventDefault();const c=$('#code').value.trim().toUpperCase().replace(/\s+/g,'');if(!c)return;
  $('#loginb').disabled=true;$('#loginerr').textContent='Prüfe …';key=c;
  try{await api('ping');try{localStorage.setItem(KEY,c)}catch(e){}$('#login').classList.remove('on');$('#code').value='';start();}
  catch(e){if(e.code!=='auth')$('#loginerr').textContent=e.message==='config'?'Die App ist noch nicht fertig eingerichtet.':'Keine Verbindung. Bitte später nochmal versuchen.';}
  finally{$('#loginb').disabled=false;}});
{const lo=$('#logout');if(lo)lo.insertAdjacentText('afterend',' · Version '+APPVER);}
$('#logout').addEventListener('click',()=>{try{localStorage.removeItem(KEY);localStorage.removeItem(BILDER)}catch(e){}BILD={};key='';games=[];blocks=[];render();showLogin('');});
if(!key)showLogin('');else start();
function retry(){if(key)Object.keys(PEND).forEach(send)}
addEventListener('online',retry);
setInterval(()=>{if(!key||document.hidden)return;retry();if(busy())return;api('rev').then(r=>{if(r.rev!==rev)load();}).catch(()=>{});},20000);
const getippt=()=>Object.values(ui.draft).some(o=>Object.values(o).some(Boolean));
function verCheck(){if(busy()||getippt())return;fetch('version.json',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(j&&j.v&&String(j.v)!==APPVER&&!busy()&&!getippt()){setStatus('Neue App-Version, wird geladen …');(navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration().then(g=>g&&g.update()).catch(()=>{}):Promise.resolve()).then(()=>location.reload());}}).catch(()=>{});}
setInterval(()=>{if(!document.hidden)verCheck();},60000);
addEventListener('visibilitychange',()=>{if(!document.hidden)verCheck();});
addEventListener('visibilitychange',()=>{if(!document.hidden&&key)api('rev').then(r=>{if(r.rev!==rev)load();}).catch(()=>{});});
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
document.addEventListener('toggle',e=>{const d=e.target;if(!d.open||!d.querySelector)return;if(d.dataset.trash!=null){loadTrash(d);return;}const w=d.querySelector('[data-wp]');if(!w||w.dataset.done)return;const g=games.find(x=>x.id===w.dataset.wp);if(!g)return;w.dataset.done=1;try{w.innerHTML=turnFig(g)+rankFig(g)}catch(_){}},true);
}