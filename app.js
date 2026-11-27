// Out of the House: event cards, filters and a shortlist shared through Supabase.
// No third-party scripts: Supabase is called directly over its REST and Auth APIs.
(() => {
'use strict';

const ICONS={
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  books:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  outdoors:'<path d="m3 20 6-11 4 7 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  food:'<path d="M3 11h18l-2 9H5z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  holiday:'<path d="M12 2 6 10h3l-4 6h4l-3 5h12l-3-5h4l-4-6h3z"/>',
  stage:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 5v14M17 5v14M2 12h20"/>',
  market:'<path d="M3 9 5 4h14l2 5"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M9 20v-6h6v6"/>',
  comedy:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4M8 22h8"/>',
  beach:'<path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><circle cx="17" cy="7" r="3"/><path d="M4 14 9 6l3 5"/>',
  museum:'<path d="M3 21h18"/><path d="M4 10h16"/><path d="m12 3 9 5H3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  sports:'<circle cx="12" cy="12" r="9"/><path d="M7 5c2 2.5 2 11.5 0 14M17 5c-2 2.5-2 11.5 0 14"/>'
};
const POSTER={
  music:'linear-gradient(135deg,#2b1055 0%,#d53369 100%)',
  books:'linear-gradient(135deg,#0b3d3a 0%,#2f8f83 100%)',
  outdoors:'linear-gradient(135deg,#1f4d1a 0%,#c2a83e 100%)',
  food:'linear-gradient(135deg,#7a1f05 0%,#ff8a3d 100%)',
  holiday:'linear-gradient(135deg,#0d2b52 0%,#b33951 100%)',
  stage:'linear-gradient(135deg,#1b1b2f 0%,#5d6bd8 100%)',
  market:'linear-gradient(135deg,#4a2a0c 0%,#d9a441 100%)',
  museum:'linear-gradient(135deg,#202a33 0%,#8aa1ad 100%)',
  comedy:'linear-gradient(135deg,#3b0a0a 0%,#e0453a 100%)',
  beach:'linear-gradient(135deg,#0a4a6b 0%,#3fc1c9 100%)',
  sports:'linear-gradient(135deg,#0b2a5b 0%,#2f6fd6 100%)'
};
const CATS={music:'Live music',comedy:'Comedy',beach:'Beach & bike',sports:'Sports',museum:'Museums',books:'Books & talks',outdoors:'Outdoors',food:'Food',holiday:'Holiday',stage:'Stage & film',market:'Markets & art'};

const pin='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const clock='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const car='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/></svg>';
const heartSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.5-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.5 12 20 12 20z"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(u||'')?esc(u):'#';
const $=id=>document.getElementById(id);

let DATA={events:[],weeks:[],curated:[],panels:[]};
let EVENTS=[], LATER=[], IDS=new Set();
let tab='now';
try{tab=localStorage.getItem('latab')==='later'?'later':'now'}catch(_){}
let saved=new Set();
const LS='la-shortlist';
let state='all';
try{state=localStorage.getItem('lafilter')||'all'}catch(_){}

function midweek(e){return e.midweek===true||e.wk==='w0'}
function poster(e,big){
  const tags=[];
  if(e.valley) tags.push('<span class="tag">Valley</span>');
  if(midweek(e)) tags.push('<span class="tag mw">Midweek</span>');
  if(e.find) tags.push('<span class="tag">Hidden find</span>');
  if(e.match) tags.push(`<span class="tag mt">♪ ${e.match.t==='liked'?'Liked':'Your sound'}</span>`);
  const on=saved.has(e.id);
  return `<div class="poster" style="background:${POSTER[e.cat]||POSTER.stage}">
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[e.cat]||ICONS.stage}</svg>
    <div class="date"><small>${esc(e.day)}</small><b>${esc(e.d)}</b><small>${esc(e.mon)}</small></div>
    <div class="tags">${tags.join('')}</div>
    ${big?'':`<div class="ptitle">${esc(e.venue)}</div>`}
    <button class="heart" id="heart-${esc(e.id)}${big?'-f':''}" data-id="${esc(e.id)}" aria-pressed="${on}" aria-label="${on?'Remove from':'Add to'} shortlist: ${esc(e.title)}">${heartSvg}</button>
  </div>`;
}
function card(e){
  const status=e.limited?'<span class="pill">Limited availability</span>':(e.ok?'<span class="pill ok">Confirmed on venue page</span>':'<span class="pill">Unconfirmed</span>');
  const price=e.price==='TBC'?'Price TBC':esc(e.price);
  return `<article class="card">
    ${poster(e)}
    <div class="body">
      <div class="cat">${esc(CATS[e.cat]||e.cat)}</div>
      <h3>${esc(e.title)}</h3>
      <div class="meta">
        <div>${clock}<span>${esc(e.when)}</span></div>
        <div>${pin}<span>${esc(e.venue)} · ${esc(e.hood)}</span></div>
        <div>${car}<span>${esc(e.drive)} from Sherman Oaks</span></div>
      </div>
      <p class="why">${esc(e.why)}</p>
      ${e.match?`<div class="match"><b>♪ ${e.match.t==='liked'?'Liked':'You might like'}</b>${esc(e.match.why)}</div>`:''}
      <div class="foot">
        <span class="price">${price}${e.sub?` <small>${esc(e.sub)}</small>`:''}</span>
        ${status}
      </div>
      <a class="go" href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">Event page →</a>
    </div>
  </article>`;
}

function filters(){
  const used=new Set([...EVENTS,...LATER].map(e=>e.cat));
  return [['saved','♥ Shortlist'],['taste','♪ Music match'],['all','All'],['valley','Valley only'],['midweek','Midweek'],['sep'],
    ...Object.entries(CATS).filter(([k])=>used.has(k))];
}
function renderChips(){
  $('chips').innerHTML=filters().map(f=>f[0]==='sep'?'<span class="sep" aria-hidden="true"></span>':
    `<button class="chip" data-f="${f[0]}" aria-pressed="${state===f[0]}">${esc(f[1])}${f[0]==='saved'?`<span class="n">${saved.size}</span>`:''}</button>`).join('');
}
function matches(e){
  return state==='all'||(state==='saved'?saved.has(e.id):state==='taste'?!!e.match:state==='valley'?!!e.valley:state==='midweek'?midweek(e):e.cat===state);
}
let query='';
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function lev(a,b){
  if(a===b) return 0; const m=a.length,n=b.length; if(!m) return n; if(!n) return m;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}
  return prev[n];
}
function haystack(e){
  if(!e._hay){
    const text=norm([e.title,e.venue,e.hood,CATS[e.cat],e.cat,e.why,e.when,e.match&&e.match.why,e.mon,e.date&&MONTHS[+e.date.slice(5,7)-1]].join(' '));
    e._hay={text,words:[...new Set(text.split(' '))],title:norm(e.title+' '+e.venue)};
  }
  return e._hay;
}
// Score an event against the query: every word must match (exact, prefix, or a near-miss spelling).
function score(e,toks){
  const h=haystack(e); let total=0;
  for(const t of toks){
    if(h.title.includes(t)){total+=5;continue}
    if(h.text.includes(t)){total+=3;continue}
    const tol=t.length<4?0:t.length<6?1:2; let best=99;
    for(const w of h.words){
      if(Math.abs(w.length-t.length)>tol+2&&w.length<t.length) continue;
      best=Math.min(best,lev(t,w),lev(t,w.slice(0,t.length)));
      if(!best) break;
    }
    if(best>tol) return 0;
    total+=2-best*0.5;
  }
  return total;
}
function renderSearch(){
  const toks=norm(query).split(' ').filter(Boolean);
  const hits=list=>list.map(e=>[e,score(e,toks)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const today=todayISO();
  const now=hits(EVENTS), later=hits(LATER.filter(e=>(e.end||e.date)>=today));
  const n=now.length+later.length;
  setStatus(`${n} match${n===1?'':'es'} for “${esc(query)}” in both tabs`);
  $('view-search').innerHTML=n?`
    ${now.length?`<section class="sres"><h2>Next 2 weeks</h2><div class="grid">${now.map(card).join('')}</div></section>`:''}
    ${later.length?`<section class="sres"><h2>Further out</h2><div class="lgrid">${later.map(lcard).join('')}</div></section>`:''}`
    :`<div class="empty" style="margin-top:24px">Nothing matches “${esc(query)}”. Try a team, artist, venue or neighborhood, like “Kings”, “Wiltern” or “comedy”.</div>`;
}
function setStatus(html){
  $('status').hidden=!html; $('status-text').innerHTML=html||'';
}
function filterLabel(){const f=filters().find(x=>x[0]===state);return f?f[1]:'All'}
function render(){
  renderChips();
  renderTabs();
  const searching=!!query.trim();
  setStatus('');
  // Curated picks only show on the unfiltered home view.
  document.querySelector('.curated').hidden=state!=='all';
  if(!searching&&state!=='all'){
    const today=todayISO();
    const n=tab==='later'?LATER.filter(e=>(e.end||e.date)>=today&&matches(e)).length:EVENTS.filter(matches).length;
    setStatus(`<b>${esc(filterLabel())}</b> · ${n} event${n===1?'':'s'}${tab==='later'?' further out':' in the next 2 weeks'}`);
  }
  $('view-search').hidden=!searching;
  $('chips').hidden=searching;
  if(searching){$('view-now').hidden=true;$('view-later').hidden=true;renderSearch();return}
  if(tab==='later'){renderLater();return}
  $('sections').innerHTML=DATA.weeks.map(w=>{
    const list=EVENTS.filter(e=>e.wk===w.id&&matches(e));
    return `<section class="wk" aria-labelledby="h-${esc(w.id)}">
      <div class="wkhead"><h2 id="h-${esc(w.id)}">${esc(w.name)}</h2><span>${esc(w.range)} · ${list.length} pick${list.length===1?'':'s'}</span></div>
      ${w.note?`<p class="note">${esc(w.note)}</p>`:''}
      ${list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<div class="empty">${state==='saved'?'Nothing shortlisted this week yet. Tap the heart on a card to add it.':'Nothing in this filter this week. Try All.'}</div>`}
    </section>`;
  }).join('');
  renderFeature();
}
// "SAT DEC 5 · 8 PM": weekday and date first, then the time if the "when" text has one.
function bigDate(e){
  const parts=String(e.when||'').split(' · ');
  const time=parts.length>1?parts.slice(1).join(' · '):'';
  return `${esc(e.day)} ${esc(e.mon)} ${esc(e.d)}${time?` <span>· ${esc(time)}</span>`:''}`;
}
function renderFeature(){
  const first=DATA.curated[0], t=first&&EVENTS.find(e=>e.title===first.title);
  if(!t){$('feature').hidden=true}else{
    $('feature').hidden=false;
    $('feature').innerHTML=`${poster(t,true)}
    <div class="txt">
      <div class="eyebrow">#1 · If you only do one thing</div>
      <div class="bigdate">${bigDate(t)}</div>
      <h2>${esc(t.title)}</h2>
      <p>${esc(t.venue)}, ${esc(t.hood)} · ${esc(t.price)}</p>
      <p>${esc(first.why)}</p>
      <a class="cta" href="${safeUrl(t.url)}" target="_blank" rel="noopener noreferrer">Event page →</a>
    </div>`;
  }
  $('curated').innerHTML=DATA.curated.slice(1).map((c,i)=>{
    const e=EVENTS.find(x=>x.title===c.title); if(!e) return '';
    const on=saved.has(e.id);
    return `<article class="ccard">
      <div class="band" style="background:${POSTER[e.cat]||POSTER.stage}"></div>
      <button class="heart" id="heart-${esc(e.id)}-c" data-id="${esc(e.id)}" aria-pressed="${on}" aria-label="${on?'Remove from':'Add to'} shortlist: ${esc(e.title)}">${heartSvg}</button>
      <div class="in">
        <div class="rank">#${i+2} · ${esc(c.tag)}</div>
        <div class="bigdate">${bigDate(e)}</div>
        <h3>${esc(e.title)}</h3>
        <div class="w">${esc(e.venue)}${e.hood?', '+esc(e.hood):''}</div>
        <p>${esc(c.why)}</p>
        <a class="go" href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">Event page →</a>
      </div>
    </article>`;
  }).join('');
}
function renderTabs(){
  document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  $('view-now').hidden=tab!=='now'; $('view-later').hidden=tab!=='later';
}
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['SUN','MON','TUE','WED','THU','FRI','SAT'];
function todayISO(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function lcard(e){
  const dt=new Date(e.date+'T12:00:00'), on=saved.has(e.id);
  const pills=[];
  if(e.booknow) pills.push('<span class="pill book">Book now</span>');
  if(e.onsale) pills.push(`<span class="pill sale">${esc(e.onsale)}</span>`);
  if(e.match) pills.push(`<span class="pill mt">♪ ${e.match.t==='liked'?'Liked':'You might like'}</span>`);
  if(midweek(e)) pills.push('<span class="pill" style="background:#ffd23f;color:#16171d">Midweek</span>');
  if(e.valley) pills.push('<span class="pill sale">Valley</span>');
  pills.push(e.ok?'<span class="pill ok">Confirmed</span>':'<span class="pill radar">On the radar</span>');
  return `<article class="lcard">
    <div class="ld" style="background:${POSTER[e.cat]||POSTER.stage}"><small>${DOW[dt.getDay()]}</small><b>${dt.getDate()}</b><small>${MONTHS[dt.getMonth()].slice(0,3)}</small></div>
    <div class="lb">
      <div class="cat">${esc(CATS[e.cat]||e.cat)}</div>
      <h3>${esc(e.title)}</h3>
      <div class="lm">${esc(e.when||'')}${e.when?' · ':''}${esc(e.venue)}${e.hood?', '+esc(e.hood):''}${e.price?' · '+esc(e.price==='TBC'?'Price TBC':e.price):''}${e.drive?' · '+esc(e.drive)+' drive':''}</div>
      <p>${esc(e.why)}</p>
      ${e.match&&e.match.why?`<p class="lm">♪ ${esc(e.match.why)}</p>`:''}
      <div class="lf">${pills.join('')}<a href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">Tickets →</a></div>
    </div>
    <button class="heart" id="heart-${esc(e.id)}-l" data-id="${esc(e.id)}" aria-pressed="${on}" aria-label="${on?'Remove from':'Add to'} shortlist: ${esc(e.title)}">${heartSvg}</button>
  </article>`;
}
function renderLater(){
  $('later-intro').textContent=DATA.laterIntro||'The longer view: things worth planning around, grouped by month. Anything marked Book now tends to sell out.';
  const today=todayISO();
  const list=LATER.filter(e=>(e.end||e.date)>=today&&matches(e)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  if(!list.length){$('later').innerHTML=`<div class="empty" style="margin-top:24px">${state==='saved'?'Nothing further out on your shortlist yet.':'Nothing further out in this filter. Try All.'}</div>`;return}
  const groups=new Map();
  list.forEach(e=>{const k=e.date.slice(0,7);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e)});
  $('later').innerHTML=[...groups].map(([k,evs])=>{
    const [y,m]=k.split('-');
    return `<section class="month" aria-labelledby="m-${k}"><h2 id="m-${k}">${MONTHS[+m-1]} ${y}</h2><div class="lgrid">${evs.map(lcard).join('')}</div></section>`;
  }).join('');
}
function renderStatic(){
  $('headline').textContent=DATA.headline||'Out of the House';
  $('intro').textContent=DATA.intro||'';
  $('footer').textContent=DATA.footer||'';
  // Panels hold a little authored HTML (bold text and ticket links) from this repo's data file.
  $('panels').innerHTML=(DATA.panels||[]).map(p=>`<div class="panel"><h2>${esc(p.title)}</h2>${sanitize(p.html)}</div>`).join('');
}
// Keep only simple formatting tags and https links in panel HTML.
function sanitize(html){
  const tpl=document.createElement('template'); tpl.innerHTML=html||'';
  const ok=new Set(['B','STRONG','I','EM','A','OL','UL','LI','P','BR','SMALL']);
  tpl.content.querySelectorAll('*').forEach(el=>{
    if(!ok.has(el.tagName)){el.replaceWith(...el.childNodes);return}
    [...el.attributes].forEach(a=>{if(!(el.tagName==='A'&&a.name==='href'))el.removeAttribute(a.name)});
    if(el.tagName==='A'){
      if(!/^https:\/\//i.test(el.getAttribute('href')||''))el.removeAttribute('href');
      el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');
    }
  });
  return tpl.innerHTML;
}

// ---------- Supabase (REST + Auth, no SDK) ----------
const CFG=window.OOTH_CONFIG||{};
const SB=(CFG.SUPABASE_URL||'').replace(/\/$/,''), KEY=CFG.SUPABASE_ANON_KEY||'';
const enabled=!!(SB&&KEY);
const SKEY='ooth-session';
let session=null;
try{session=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(_){}
const note=t=>{$('syncnote').textContent=t};
const saveSession=s=>{session=s;try{s?localStorage.setItem(SKEY,JSON.stringify(s)):localStorage.removeItem(SKEY)}catch(_){}};
function fromTokenResponse(r){
  return {access_token:r.access_token,refresh_token:r.refresh_token,expires_at:Math.floor(Date.now()/1000)+(+r.expires_in||3600),email:(r.user&&r.user.email)||session?.email||''};
}
function jwtEmail(tok){try{return JSON.parse(atob(tok.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).email||''}catch(_){return ''}}

// Magic-link return: tokens arrive in the URL hash. Read them, then clean the URL.
function readHash(){
  if(!location.hash||location.hash.length<2) return;
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.get('access_token')&&h.get('refresh_token')){
    saveSession({access_token:h.get('access_token'),refresh_token:h.get('refresh_token'),
      expires_at:+h.get('expires_at')||Math.floor(Date.now()/1000)+(+h.get('expires_in')||3600),
      email:jwtEmail(h.get('access_token'))});
  } else if(h.get('error_description')){
    note('Sign-in link problem: '+h.get('error_description').replace(/\+/g,' ')+'. Try again.');
  }
  history.replaceState(null,'',location.pathname+location.search);
}
async function token(){
  if(!session) return null;
  if(session.expires_at-60>Date.now()/1000) return session.access_token;
  const r=await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
  if(!r.ok){saveSession(null);updateAuthUI();return null}
  saveSession(fromTokenResponse(await r.json()));
  return session.access_token;
}
async function api(path,opts={}){
  const t=await token(); if(!t) throw new Error('signed-out');
  const r=await fetch(`${SB}/rest/v1/${path}`,{...opts,headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',...(opts.headers||{})}});
  if(!r.ok) throw new Error('http-'+r.status);
  return r.status===204?null:r.json().catch(()=>null);
}
async function pull(){
  if(!enabled||!session) return;
  try{
    const rows=await api('shortlist?select=event_id');
    saved=new Set(rows.map(r=>r.event_id).filter(id=>IDS.has(id)));
    try{localStorage.setItem(LS,JSON.stringify([...saved]))}catch(_){}
    note('Hearts are shared between the two of you.');
    render();
  }catch(e){
    if(e.message==='http-401'||e.message==='http-403') note('This email isn’t on the shortlist’s allowlist, so hearts stay in this browser.');
    else if(e.message!=='signed-out') note('Couldn’t reach the shared shortlist. Hearts are saved in this browser for now.');
  }
}
async function push(id,on){
  if(!enabled||!session) return;
  try{
    if(on) await api('shortlist',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({event_id:id})});
    else await api('shortlist?event_id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }catch(e){note('That heart is saved in this browser only. The shared shortlist couldn’t be updated.')}
}
function updateAuthUI(){
  if(!enabled){$('auth').hidden=false;$('signin').hidden=true;note('Hearts are saved in this browser.');return}
  $('auth').hidden=false;
  const inn=!!session;
  $('signin').hidden=inn; $('signout').hidden=!inn; $('who').hidden=!inn;
  $('who').textContent=inn?`Signed in as ${session.email}`:'';
  if(!inn) note('Anyone can browse. Sign in to share hearts with each other.');
}
$('signin').addEventListener('submit',async ev=>{
  ev.preventDefault();
  const email=$('email').value.trim().toLowerCase(); if(!email) return;
  note('Sending…');
  const redirect=location.origin+location.pathname;
  try{
    // create_user:false means the link only goes to accounts that already exist.
    const r=await fetch(`${SB}/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email,create_user:false})});
    note(r.ok?'Check your email for a sign-in link, and open it on this device.':(r.status===429?'Too many tries. Wait a minute and try again.':'That email can’t sign in here.'));
  }catch(_){note('Couldn’t send the link. Check your connection.')}
});
$('signout').addEventListener('click',async()=>{
  const t=session?.access_token;
  saveSession(null); updateAuthUI();
  if(t) fetch(`${SB}/auth/v1/logout`,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t}}).catch(()=>{});
});

// ---------- Events ----------
document.querySelector('.tabs').addEventListener('click',ev=>{
  const b=ev.target.closest('.tab'); if(!b) return;
  tab=b.dataset.tab; try{localStorage.setItem('latab',tab)}catch(_){}
  if(query){$('q').value='';query='';$('qclear').hidden=true}
  render(); window.scrollTo({top:0});
});
document.querySelector('.tabs').addEventListener('keydown',ev=>{
  if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight') return;
  tab=tab==='now'?'later':'now'; try{localStorage.setItem('latab',tab)}catch(_){}
  render(); $('tab-'+tab).focus();
});
// Bring the top of the results just under the sticky bar, so a change is visible right away.
function toResults(){
  const bar=document.querySelector('.bar'), main=document.querySelector('main');
  const y=main.getBoundingClientRect().top+window.scrollY-bar.offsetHeight+8;
  if(Math.abs(window.scrollY-y)>4) window.scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function resetAll(){
  state='all'; query=''; tab='now'; $('q').value=''; $('qclear').hidden=true;
  try{localStorage.setItem('lafilter','all');localStorage.setItem('latab','now')}catch(_){}
  render();
}
$('status-clear').addEventListener('click',()=>{
  state='all'; query=''; $('q').value=''; $('qclear').hidden=true;
  try{localStorage.setItem('lafilter','all')}catch(_){}
  render(); toResults();
});
$('home').addEventListener('click',ev=>{ev.preventDefault();resetAll();window.scrollTo({top:0})});
let qTimer;
$('q').addEventListener('input',()=>{
  clearTimeout(qTimer);
  qTimer=setTimeout(()=>{const was=!!query.trim();query=$('q').value;$('qclear').hidden=!query;render();if(!was&&query.trim())toResults()},80);
});
$('q').addEventListener('keydown',ev=>{if(ev.key==='Escape'){$('q').value='';query='';$('qclear').hidden=true;render()}});
$('qclear').addEventListener('click',()=>{$('q').value='';query='';$('qclear').hidden=true;render();$('q').focus()});
$('chips').addEventListener('click',ev=>{
  const b=ev.target.closest('.chip'); if(!b) return;
  state=b.dataset.f; try{localStorage.setItem('lafilter',state)}catch(_){}
  render(); toResults();
});
document.addEventListener('click',ev=>{
  const h=ev.target.closest('.heart'); if(!h) return;
  const id=h.dataset.id, on=!saved.has(id);
  on?saved.add(id):saved.delete(id);
  try{localStorage.setItem(LS,JSON.stringify([...saved]))}catch(_){}
  render();
  const again=document.getElementById(h.id); if(again) again.focus();
  push(id,on);
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden) pull()});
setInterval(()=>{if(!document.hidden) pull()},60000);

(async()=>{
  try{
    const r=await fetch('data/events.json',{cache:'no-cache'});
    DATA=await r.json();
  }catch(_){ $('headline').textContent='Couldn’t load events. Try refreshing.'; return }
  const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
  EVENTS=DATA.events||[]; LATER=(DATA.later||[]).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||''));
  EVENTS.forEach(e=>{if(!e.id)e.id=slug(e.wk+'-'+e.title)});
  LATER.forEach(e=>{if(!e.id)e.id=slug('later-'+e.date+'-'+e.title)});
  IDS=new Set([...EVENTS,...LATER].map(e=>e.id));
  try{(JSON.parse(localStorage.getItem(LS)||'[]')).forEach(id=>IDS.has(id)&&saved.add(id))}catch(_){}
  if(!filters().some(f=>f[0]===state)) state='all';
  renderStatic(); render();
  if(enabled) readHash();
  updateAuthUI();
  pull();
})();
})();
