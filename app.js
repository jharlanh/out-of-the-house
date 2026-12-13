// Out’n’about: event cards, filters and a shortlist shared through Supabase.
// No third-party scripts: Supabase is called directly over its REST and Auth APIs.
// One information model for every screen size: three views (Next 2 weeks, Further out, Saved).
// Phones get a bottom tab bar and compact cards; laptops keep poster cards and a Saved rail.
(() => {
'use strict';

const ICONS={
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  books:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  outdoors:'<path d="m3 20 6-11 4 7 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  food:'<path d="M3 11h18l-2 9H5z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  holiday:'<path d="M12 2 6 10h3l-4 6h4l-3 5h12l-3-5h4l-4-6h3z"/>',
  pets:'<ellipse cx="12" cy="16" rx="4.5" ry="3.8"/><circle cx="5.5" cy="10.5" r="1.8"/><circle cx="9" cy="6.5" r="1.8"/><circle cx="15" cy="6.5" r="1.8"/><circle cx="18.5" cy="10.5" r="1.8"/>',
  stage:'<circle cx="11" cy="11" r="8.5"/><circle cx="11" cy="11" r="1.3"/><circle cx="11" cy="6.3" r="2"/><circle cx="15.5" cy="9.6" r="2"/><circle cx="13.8" cy="14.9" r="2"/><circle cx="8.2" cy="14.9" r="2"/><circle cx="6.5" cy="9.6" r="2"/><path d="M11 19.5h11"/>',
  market:'<path d="M3 9 5 4h14l2 5"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M9 20v-6h6v6"/>',
  comedy:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4M8 22h8"/>',
  beach:'<path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><circle cx="17" cy="7" r="3"/><path d="M4 14 9 6l3 5"/>',
  museum:'<path d="M3 21h18"/><path d="M4 10h16"/><path d="m12 3 9 5H3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  sports:'<circle cx="12" cy="12" r="9"/><path d="M7 5c2 2.5 2 11.5 0 14M17 5c-2 2.5-2 11.5 0 14"/>',
  news:'<path d="M4 4h13v16H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2"/><path d="M8 8h5M8 12h5M8 16h3"/>',
  fitness:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  trip:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  film:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="m3 8 2.5-5h4L7 8M10.5 3h4L12 8M15.5 3h4L17 8"/>'
};
const POSTER={
  music:'linear-gradient(135deg,#2b1055 0%,#d53369 100%)',
  books:'linear-gradient(135deg,#0b3d3a 0%,#2f8f83 100%)',
  outdoors:'linear-gradient(135deg,#1f4d1a 0%,#c2a83e 100%)',
  food:'linear-gradient(135deg,#7a1f05 0%,#ff8a3d 100%)',
  holiday:'linear-gradient(135deg,#0d2b52 0%,#b33951 100%)',
  pets:'linear-gradient(135deg,#7a3e12 0%,#e0a050 100%)',
  stage:'linear-gradient(135deg,#1b1b2f 0%,#5d6bd8 100%)',
  market:'linear-gradient(135deg,#4a2a0c 0%,#d9a441 100%)',
  museum:'linear-gradient(135deg,#202a33 0%,#8aa1ad 100%)',
  comedy:'linear-gradient(135deg,#3b0a0a 0%,#e0453a 100%)',
  beach:'linear-gradient(135deg,#0a4a6b 0%,#3fc1c9 100%)',
  sports:'linear-gradient(135deg,#0b2a5b 0%,#2f6fd6 100%)',
  film:'linear-gradient(135deg,#2a0b10 0%,#b8323c 100%)',
  fitness:'linear-gradient(135deg,#0d3b2e 0%,#3fbf7f 100%)'
};
// The feed's categories, in Harlan's order (Dec 4, 2026; Beaches placed after Outdoors & active). This is the starting order;
// each person's own picks move to the front (catOrder). Markets & art merged into Art & museums: an older
// card filed as 'market' is read as 'museum' (normCat). Day trips is a tag on the card, not a category.
const CATS={music:'Live music',food:'Food & drink',comedy:'Comedy',outdoors:'Outdoors & active',/* Beaches folds into Outdoors & active in the filters */beach:'Beaches',film:'Movies',fitness:'Health & fitness',sports:'Sports',museum:'Art & museums',stage:'Stage',books:'Books & talks',pets:'Animals',holiday:'Holidays'};
const normCat=e=>{if(e&&e.cat==='market'){e.cat0='market';e.cat='museum'} return e};
const TEAMS={
  kings:{name:'LA Kings',short:'Kings',ab:'LAK',bg:'linear-gradient(135deg,#111 0%,#7d8590 100%)'},
  ducks:{name:'Anaheim Ducks',short:'Ducks',ab:'ANA',bg:'linear-gradient(135deg,#111 0%,#f47a38 100%)'},
  lakers:{name:'Lakers',short:'Lakers',ab:'LAL',bg:'linear-gradient(135deg,#552583 0%,#fdb927 100%)'},
  lafc:{name:'LAFC',short:'LAFC',ab:'LAFC',bg:'linear-gradient(135deg,#111 0%,#c39e6d 100%)'},
  galaxy:{name:'LA Galaxy',short:'Galaxy',ab:'LAG',bg:'linear-gradient(135deg,#00245d 0%,#3d7fd6 100%)'},
  dodgers:{name:'Dodgers',short:'Dodgers',ab:'LAD',bg:'linear-gradient(135deg,#005a9c 0%,#5aa0e0 100%)'}
};
const TEAM_ORDER=Object.keys(TEAMS);
const TEAMS_URL={kings:'https://www.nhl.com/kings/tickets',ducks:'https://www.nhl.com/ducks/schedule',lakers:'https://www.nba.com/lakers/schedule',lafc:'https://www.lafc.com/schedule/',galaxy:'https://www.lagalaxy.com/schedule',dodgers:'https://www.mlb.com/dodgers/schedule'};
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['SUN','MON','TUE','WED','THU','FRI','SAT'];
const DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MON3={JAN:0,FEB:1,MAR:2,APR:3,MAY:4,JUN:5,JUL:6,AUG:7,SEP:8,OCT:9,NOV:10,DEC:11};

const SVG=(p,w=16)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={
  pin:SVG('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',14),
  car:SVG('<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',14),
  ticket:SVG('<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 0 0-4V4H3z" transform="translate(0 2)"/>'),
  arrow:SVG('<path d="M7 17 17 7M9 7h8v8"/>',15),
  cal:SVG('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M12 12v6M9 15h6"/>'),
  map:SVG('<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>'),
  share:SVG('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  info:SVG('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>')
};
const heartSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5C19 15.5 12 20 12 20z"/></svg>';
const RD='<svg class="rd" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(u||'')?esc(u):'#';
const $=id=>document.getElementById(id);
const store={
  get(k){try{return localStorage.getItem(k)}catch(_){return null}},
  set(k,v){try{localStorage.setItem(k,v)}catch(_){}},
  del(k){try{localStorage.removeItem(k)}catch(_){}}
};
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPhone=()=>matchMedia('(max-width: 759px)').matches;

let DATA={events:[],weeks:[],curated:[],panels:[]};
let LOAD='loading'; // 'loading' | 'down' | 'ready': see renderWait()
let EVENTS=[], LATER=[], GAMES=[], IDS=new Set(), BYID=new Map(), CUR=new Map();
// Plans: my hearts, the other person's hearts (by first name), and what's booked.
// Hearted = either of you hearted it. Both in = you both did (automatic). Booked = one tap, no heart needed.
let mine=new Set(), others=new Map(), booked=new Set(), me='';
const LS='la-shortlist', LSB='la-booked';
const inPlans=id=>mine.has(id)||others.has(id)||booked.has(id);
// Not for me: per person. Stored as id -> title, and matched by title too, so an event that moves
// from Further out into the next 2 weeks (and gets a new id) stays hidden.
let hidden=new Map();
const LSH='la-hidden';
const tnorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,' ').trim();
// Cleared: ✕ on something you already hearted or booked. The feed is triage (♥ yes, ✕ no, nothing = maybe),
// so a hearted card you've dealt with leaves the feed and the top picks but stays in Saved with its heart. Stored in the same per-person table as hides, under
// "pick:<id>", so no new table is needed. It is not a hide and not a "not for me" signal.
const PK='pick:', isPickKey=k=>String(k).startsWith(PK);
let hiddenT=new Set(), clearedT=new Set();
const reindexHidden=()=>{
  const all=[...hidden];
  hiddenT=new Set(all.filter(([k])=>!isPickKey(k)).map(([,v])=>tnorm(v)).filter(Boolean));
  clearedT=new Set(all.filter(([k])=>isPickKey(k)).map(([,v])=>tnorm(v)).filter(Boolean));
};
// Only while it's still hearted or booked: once it isn't, it's back in the feed as a maybe, never orphaned.
const isCleared=e=>!!e&&e.kind!=='game'&&(mine.has(e.id)||booked.has(e.id))&&(hidden.has(PK+e.id)||clearedT.has(tnorm(e.title)));
// Out of the feed, counts and picks: hidden as not for you, or cleared after hearting. Search and Saved still find cleared ones.
const gone=e=>isHidden(e)||isCleared(e);
// Your own heart or a booking wins over a hide, so nothing you planned ever vanishes.
const isHidden=e=>!!e&&!mine.has(e.id)&&!booked.has(e.id)&&(hidden.has(e.id)||hiddenT.has(tnorm(e.title)));
const saveHidden=()=>store.set(LSH,JSON.stringify([...hidden]));
// Your own date and time for something saved or booked (the listing stays as it was). Shared between
// the two of you, like Booked: id -> {day:'2026-12-05', time:'18:45', note:'Row F'}.
let details=new Map();
const LSD='la-details';
const saveDetails=()=>store.set(LSD,JSON.stringify([...details]));
// Who booked what (first names), both your first names, and the bookings this device has already celebrated.
// The other person gets the pin drop once, the first time they open Saved after something is booked.
let bookedBy=new Map(), people=[];
const LSS='la-booked-seen';
let seen=new Set(); try{seen=new Set(JSON.parse(store.get(LSS)||'[]'))}catch(_){}
const saveSeen=()=>store.set(LSS,JSON.stringify([...seen].slice(-200)));
// ---------- Hearts from your household (Dec 11, 2026) ----------
// The point is getting from one person's heart to a plan you chose together (♥♥ Both in), not engagement.
// Written rules (also in the refresh instructions, "Labels, flags and lists"):
// 1. Waiting on you: someone else in your household hearted it, and you haven't hearted, booked or hidden it,
//    and it hasn't happened yet. These sit in their own group in Saved, "♥ Emily's in. You?" (below Booked
//    and Both in, capped at 3 on All: see the rules above whoBuckets),
//    with two answers: ♥ Me too (it becomes ♥♥ Both in) or Pass (the same as ✕ Not for me: private to you).
// 2. It leaves that group when you answer, it's booked, they take their heart back, or the date passes. No timer.
// 3. New: a waiting item whose latest heart from someone else came after the last time you opened Saved,
//    on any device. Only new items get the banner, the "2 new" count on the Saved tab and the NEW tag.
// 4. Opening Saved, or ✕ on the banner, marks everything seen: the banner and the count clear at once,
//    and the NEW tags stay until you leave Saved, so you can see which ones they were.
//    The very first time (nothing marked seen yet), only hearts from the last 3 days count as new.
// 5. Several at once: the banner gives the count and names who. One new item: "See it" jumps to that card.
//    Two or more: "See them" opens Saved on All and jumps to the group, most recently hearted first.
// 6. Always a number with a word ("2 new"), never a bare dot. Your own hearts never count.
//    A household of one never sees any of this. With three or more people it names them: "Ana and Leo".
const LSN='la-hearts-seen';
let seenAt=+store.get(LSN)||0, newShown=new Set(), seenSrv=false;
const tms=s=>{const t=Date.parse(s||'');return isNaN(t)?0:t};
// When someone else last hearted it (server time, from get_signals).
// Preview builds pass DEMO.othersAt {id: ISO time} instead of a database.
const famHearts=()=>(SIG&&SIG.hearts)||(DEMO&&DEMO.othersAt?Object.entries(DEMO.othersAt).map(([id,at])=>({id,mine:false,at})):[]);
function heartAt(id){let t=0;famHearts().forEach(h=>{if(h.id===id&&!h.mine){const x=tms(h.at);if(x>t)t=x}});return t}
function waitingItems(){
  if(!me) return [];
  return savedItems().filter(e=>others.has(e.id)&&!mine.has(e.id)&&!booked.has(e.id)&&!isHidden(e));
}
// Before you've ever opened Saved with this on, only hearts from the last 3 days count as new.
const newItems=()=>{const since=seenAt||Date.now()-3*864e5;return waitingItems().filter(e=>heartAt(e.id)>since)};
const whoOf=list=>[...new Set(list.flatMap(e=>[...(others.get(e.id)||[])]))].filter(n=>n&&n!=='?');
const joinNames=a=>!a.length?(partnerName()||'Your partner'):a.length===1?a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// Seen = the newest heart from someone else that you've now been shown (server time, so clocks never disagree).
async function markSeen(){
  let t=0;famHearts().forEach(h=>{if(!h.mine){const x=tms(h.at);if(x>t)t=x}});
  if(!t||t<=seenAt) return;
  seenAt=t; store.set(LSN,String(t)); syncNew();
  if(enabled&&session&&seenSrv!==false){try{await api('hearts_seen',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({seen_at:new Date(t).toISOString()})})}catch(_){/* seen.sql not run yet: this device remembers */}}
}
async function pullSeen(){
  try{const s=await api('hearts_seen?select=seen_at'); seenSrv=true; const t=tms(s&&s[0]&&s[0].seen_at);
    if(t>seenAt){seenAt=t;store.set(LSN,String(t))}}catch(_){seenSrv=false}
}
// "Emily hearted 2 new things": a one-line band at the top of Next 2 weeks and Further out.
function famBand(){
  if(tab==='saved'||query.trim()) return '';
  const list=newItems(); if(!list.length) return '';
  const who=whoOf(list), n=list.length;
  return `<div class="famband" role="status"><span class="fb-i" aria-hidden="true">♥</span><span class="fb-t"><b>${esc(joinNames(who))}</b> hearted ${n===1?'something new':n+' new things'}</span><button type="button" class="fb-go" data-fam="go">${n===1?'See it':'See them'} ›</button><button type="button" class="fb-x" data-fam="x" aria-label="Dismiss. Mark these as seen">✕</button></div>`;
}
function syncNew(){
  const n=newItems().length, who=joinNames(whoOf(newItems()));
  document.querySelectorAll('[data-newn]').forEach(c=>{c.textContent=n?n+' new':'';c.hidden=!n;c.title=n?`${n} new from ${who}`:''});
  const b=$('famband'); if(b){const h=famBand(); if(b.innerHTML!==h) b.innerHTML=h}
}
// Answers on a waiting card, plus who hearted it and when.
function askRow(e){
  const who=joinNames([...(others.get(e.id)||[])].filter(n=>n&&n!=='?')), t=heartAt(e.id);
  const ago=t?agoLabel(t):'';
  return `<div class="ask"><p class="askwho">${newShown.has(e.id)?'<b class="asknew">NEW</b> ':''}${esc(who)} hearted this${ago?' · '+ago:''}</p><div class="askbtns"><button type="button" class="pbtn askyes" data-metoo="${esc(e.id)}">♥ Me too</button><button type="button" class="pbtn ghost" data-pass="${esc(e.id)}">Pass</button></div></div>`;
}
function agoLabel(t){
  const m=Math.round((Date.now()-t)/60000);
  if(m<2) return 'just now'; if(m<60) return m+' min ago';
  const h=Math.round(m/60); if(h<24) return h+(h===1?' hour ago':' hours ago');
  const d=Math.round(h/24); return d===1?'yesterday':d+' days ago';
}
const partnerName=()=>people.find(n=>n&&n!==me)||[...new Set([...others.values()].flatMap(x=>[...x]))].find(n=>n&&n!==me)||(DEMO&&DEMO.partner)||'';
// ---------- Households (Dec 3, 2026) ----------
// A household is the group that shares hearts, bookings and a feed. Harlan and Emily are household
// 'home' (LA, the public events.json). Any other household (the Santa Barbara pilot first) gets its own
// private feed, data/h/<id>.json, encrypted with that household's key, and starts with a blank Taste
// Profile: none of Harlan's guesses, rules or must-knows. The two taste "slots" on a card stay `match`
// (h: the first person) and `ematch` (e: their partner, if any); only the names and initials change.
const LHH='oo-household';
let HH={id:'home',name:'Home',city:'la',key:'',admin:false,features:[]};
try{const c=JSON.parse(store.get(LHH)||'null');if(c&&typeof c.id==='string')HH=Object.assign(HH,{id:c.id,name:c.name||'',city:c.city||'la',features:Array.isArray(c.features)?c.features:[]})}catch(_){}
const GUEST=()=>HH.id!=='home';
const CITY={la:{name:'LA',full:'Los Angeles'},sb:{name:'Santa Barbara',full:'Santa Barbara'}};
const cityName=()=>(CITY[HH.city]||{name:HH.city}).name;
// Names for the two taste slots. Home: Harlan (H) and Emily (E). Elsewhere: you, then your partner.
const NM={get h(){return GUEST()?(me||'You'):'Harlan'},get e(){return GUEST()?partnerName():'Emily'}};
const IN={get h(){return GUEST()?ini(NM.h):'H'},get e(){return GUEST()?ini(NM.e):'E'}};
const solo=()=>GUEST()&&!NM.e;
const bothTag=()=>GUEST()?IN.e+IN.h+'!':'EH!';
const hm12=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');if(!m)return '';let h=+m[1];const ap=h>=12?'PM':'AM';h=h%12||12;return `${h}${m[2]!=='00'?':'+m[2]:''} ${ap}`};
// The event as you two will actually do it: your date and time win over the listing's.
function mineView(e){
  const x=e&&details.get(e.id); if(!x||(!x.day&&!x.time)) return e;
  const v=Object.assign({},e,{listed:e.when||'',iso:x.day||e.iso});
  if(x.time){v.time=hm12(x.time);v.start=''}
  if(x.day) v.date=x.day;
  return v;
}
const ini=n=>String(n||'?').trim().charAt(0).toUpperCase()||'?';

// The tab is remembered between visits. A filter is only remembered for 4 hours, so next week starts on "All".
let tab=['now','later','saved'].includes(store.get('latab'))?store.get('latab'):'now';
// Filters are multi-select toggles. Empty set = All. Categories add up; For you, Valley and Midweek narrow.
let sel=new Set(), teamF='', tasteF='';
const isAll=()=>!sel.size;
try{const f=JSON.parse(store.get('lafilter2')||'null'); if(f&&Date.now()-f.t<4*3600e3){sel=new Set([].concat(f.s||[]).filter(k=>k&&k!=='all'));teamF=f.team||'';tasteF=['both','h','e'].includes(f.taste)?f.taste:''}}catch(_){}
const saveFilter=()=>store.set('lafilter2',JSON.stringify({s:[...sel],team:teamF,taste:tasteF,t:Date.now()}));
let query='';

// ---------- Dates ----------
function todayISO(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function isoAdd(iso,days){const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+days);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const dt=iso=>new Date(iso+'T12:00:00');
// Next-2-weeks events carry day/month only; work out the year from today.
function evISO(e){
  if(e.date) return e.date;
  const m=MON3[String(e.mon).toUpperCase()]; if(m==null) return '';
  const now=new Date(); let y=now.getFullYear(); if(m<now.getMonth()-1) y++;
  return `${y}-${String(m+1).padStart(2,'0')}-${String(e.d).padStart(2,'0')}`;
}
function windowEnd(){
  if(DATA.windowEnd) return DATA.windowEnd;
  return isoAdd(todayISO(),14);
}
// Pull a start (and maybe end) time out of free text like "Sat Nov 28 · 9:30 PM" or "5–9 PM".
function parseTimes(s){
  s=String(s||'').replace(/noon/ig,'12 PM').replace(/midnight/ig,'12 AM');
  const to24=(h,m,ap)=>{h=+h;m=+(m||0);if(ap){ap=ap.toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0}return [h,m]};
  const r=s.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if(r){const ap1=r[3]||r[6];return {start:to24(r[1],r[2],ap1),end:to24(r[4],r[5],r[6])}}
  const m=s.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if(m) return {start:to24(m[1],m[2],m[3])};
  return null;
}
function timeLabel(e){
  if(e.time) return e.time;
  const parts=String(e.when||'').split(' · ');
  return parts.length>1?parts.slice(1).join(' · '):'';
}
function shortTime(e){
  const t=parseTimes(e.start?e.start.slice(11):timeLabel(e)); if(!t) return '';
  let [h,m]=t.start; const ap=h>=12?'PM':'AM'; h=h%12||12;
  return `${h}${m?':'+String(m).padStart(2,'0'):''} ${ap}`;
}
function updatedLine(){
  const u=DATA.updatedAt||DATA.updated; if(!u) return '';
  const d=new Date(/T/.test(u)?u:u+'T07:00:00');
  const exact=`${DOWL[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}`;
  // Say how fresh it is in days, so nobody has to do the math. The exact date stays in the tooltip.
  const days=Math.round((dt(todayISO())-dt(u.slice(0,10)))/864e5);
  const ago=days<=0?'today':days===1?'yesterday':`${days} days ago`;
  // A full refresh runs every morning (Harlan, Dec 3, 2026): about 6 AM for LA, about 5 AM for pilot households.
  const hr=GUEST()?5:6, n=new Date(); n.setHours(hr,0,0,0); if(n<=new Date()) n.setDate(n.getDate()+1);
  const stale=days>2, tmr=n.getDate()!==new Date().getDate();
  return `<span title="Last checked ${esc(exact)}">Checked ${ago}</span> · next check ${tmr?'tomorrow':'today'} ${hr} AM${stale?' · <b class="stale">may be out of date</b>':''}`;
}
// Has an event already finished today? Uses "until 9 PM" or a range's end when given, else the last time
// mentioned + 3 hours (so "4 PM, 21+ party 10 PM" runs late). No time, multi-day, or another day: never "over".
function overToday(e,today){
  const iso=e.iso||evISO(e); if(e.end||iso!==today) return false;
  const txt=String(e.start?e.start.slice(11):timeLabel(e)).replace(/noon/ig,'12 PM').replace(/midnight/ig,'12 AM');
  const t=parseTimes(txt); if(!t) return false;
  let end;
  const u=txt.match(/until\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if(u){const x=parseTimes(u[1]+(u[2]?':'+u[2]:'')+' '+u[3]).start; end=x[0]*60+x[1]}
  else if(t.end){end=t.end[0]*60+t.end[1]; if(end<=t.start[0]*60+t.start[1]) end+=1440} // runs past midnight
  else{const all=[...txt.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/ig)].map(m=>parseTimes(m[0]).start).map(x=>x[0]*60+x[1]);
    end=Math.max(...all)+180}
  const now=new Date();
  return now.getHours()*60+now.getMinutes()>=end;
}
const upcoming=(e,today)=>(e.end||e.iso)>=today&&!overToday(e,today);
// Curated tags are written on refresh day, so words like "tomorrow night" go stale. Strip them and
// say "tonight" or "tomorrow" from the event's own date and time instead.
function relTag(tag,e){
  let t=String(tag||'').replace(/,?\s*\b(tonight|today|this (?:evening|afternoon|morning)|tomorrow(?: night)?)\b/ig,'').replace(/^[\s,·-]+|[\s,·-]+$/g,'');
  const iso=e.iso||evISO(e), today=todayISO(); let rel='';
  const pt=parseTimes(e.start?e.start.slice(11):timeLabel(e)), eve=pt&&pt.start[0]>=17;
  if(iso===today) rel=eve?'tonight':'today';
  else if(iso===isoAdd(today,1)) rel=eve?'tomorrow night':'tomorrow';
  if(!rel) return t;
  return t?`${t}, ${rel}`:rel[0].toUpperCase()+rel.slice(1);
}

// ---------- Badges: two at most, one meaning per color ----------
function midweek(e){
  // A film plays across many days, so it is never "Midweek" (Harlan, Nov 29, 2026).
  if(!e||e.kind==='film') return false;
  // The date decides when there is one: Monday to Thursday, nothing else. A feed's week id or flag
  // only counts for a card with no readable date (a Friday parade filed under "w0" showed Midweek, Dec 4, 2026).
  const iso=evISO(e); if(iso){const d=dt(iso).getDay(); return d>=1&&d<=4}
  return e.midweek===true||e.wk==='w0';
}
// Midweek is a fact about the date, so it sits on the date line of every card instead of competing
// for one of the two badge slots, where it used to get cut (Harlan, Nov 29, 2026).
const mwTag=e=>midweek(e)?' <span class="badge mw mwd">Midweek</span>':'';
const COMPASS='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>';
// Just added: the refresh stamps `new` with the date a card first appeared, and the tag shows that day and
// the two after it (Harlan, Dec 1, 2026), so a short-notice find stands out without a separate list.
function justAdded(e){
  if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(String(e.new||''))) return false;
  const d=Math.round((dt(todayISO())-dt(e.new))/864e5); return d>=0&&d<=2;
}
function badges(e){
  const all=[];
  if(e.booknow||e.limited) all.push(['book',e.limited&&!e.booknow?'Going fast':'Book now']);
  const tb=tasteBadge(e); if(tb) all.push(tb);
  // One word for one state everywhere (Harlan, Nov 29, 2026). With Midweek on the date line there are
  // at most three badges, so none is ever cut.
  // Discovery: outside both of your profiles on purpose. A compass in the brand blue, so it reads as
  // "new territory" and can't be mistaken for a taste match (green H, purple E) or Midweek (yellow).
  if(e.discover&&!tb) all.push(['disc','Something new',COMPASS]);
  if(!e.ok) all.push(['un','Unconfirmed']);
  // The glance order (card audit, Dec 11, 2026): the ✦ badge leads the why line, status pills sit under the facts,
  // and where a card came from (Hidden find, Reddit tip, Just added) is one quiet line at the bottom.
  const pill=b=>`<span class="badge ${b[0]}">${b[2]||''}${esc(b[1])}</span>`;
  return {html:all.map(pill).join(''),taste:tb?pill(tb):'',status:all.filter(b=>b!==tb).map(pill).join(''),unconfirmedText:false};
}
// Two symbols, two meanings, never mixed (Harlan, Dec 2, 2026):
//   ✦ = a Taste Profile match: our guess from what the person typed or uploaded. H = Harlan (match),
//       E = Emily (ematch), EH! = both. The badge is only the sparkle and the letter.
//   ♥ = someone tapped the heart. Your heart is the button's fill; your partner's is their initial on it.
//       Only the milestones get a pill: ♥♥ Both in, then 🎟 Booked.
// How strong the match is (Favorite / Strong match / Close match) is said once, in the why box.
const SPARK='✦';
const likeLabel=(m,e)=>e&&e.cat==='film'&&e.seen?`Seen · you gave it ${e.seen}`:m.t==='fav'?'Favorite':m.t==='liked'?'Strong match':'Close match';
function tasteBadge(e){
  if(e.match&&e.ematch) return ['mt both',SPARK+' '+bothTag()];
  // A household of one: the match is simply "for you", no initial needed.
  if(e.match&&solo()) return ['mt',SPARK+' For you'];
  if(e.match) return ['mt'+(e.seen?' seen':''),SPARK+' '+IN.h+(e.seen?` · seen, ${e.seen}`:'')];
  if(e.ematch) return ['mt em',SPARK+' '+IN.e];
  return null;
}
function matchBox(e){
  const rows=[];
  if(e.match&&e.match.why) rows.push(`<span><b class="h">${SPARK} ${solo()?'':esc(NM.h)+' · '}${likeLabel(e.match,e)}</b> ${esc(e.match.why)}</span>${because(e.match)}`);
  if(e.ematch&&e.ematch.why) rows.push(`<span><b class="e">${SPARK} ${esc(NM.e)} · ${likeLabel(e.ematch,e)}</b> ${esc(e.ematch.why)}</span>${because(e.ematch)}`);
  const sp=spotifyLink(e);
  // A concert with no taste match still gets its song, but in a plain box: green is only for your matches.
  return rows.length||sp?`<div class="match${rows.length?'':' plain'}">${rows.join('')}${sp}</div>`:'';
}
// Movies: the people or themes behind a match, each with the rated films that prove it.
const TILE=['#2a0b10,#b8323c','#0d2b45,#2f6f9f','#1f2a12,#6b8e23','#3b1d4a,#8a4fbf','#4a2a0a,#c07a1c','#10302c,#2a8c7e'];
function tileBg(t){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;return TILE[h%TILE.length]}
// IMDb links go straight to the exact page, never a search. The id comes from the entry itself
// ("nm…" for a person, "tt…" as a film's third item) or from the movies.imdb lookup in events.json.
// A name with no verified id is shown as plain text instead of a link.
const imdbUrl=(name,id)=>{const x=/^(nm|tt)\d{6,9}$/.test(id||'')?id:((MOV.imdb||{})[name]||''); return /^(nm|tt)\d{6,9}$/.test(x)?`https://www.imdb.com/${x[0]==='n'?'name':'title'}/${x}/`:''};
const imdbA=(cls,url,label,inner,attrs='')=>url?`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}"${attrs}>${inner}</a>`:`<span class="${cls}"${attrs}>${inner}</span>`;
function because(m){
  const b=(m&&Array.isArray(m.because)?m.because:[]).filter(x=>x&&x.who&&Array.isArray(x.films)).slice(0,3);
  if(!b.length) return '';
  // A film already shown as a tile for an earlier person is listed by name instead, so the strip stays short.
  const seen=new Set();
  return `<div class="bec"><div class="bec-h">Because you rated</div>${b.map(x=>{const fs=x.films.slice(0,4), fresh=fs.filter(([t])=>!seen.has(t)); fs.forEach(([t])=>seen.add(t));
    // People link to their IMDb page. Themes ("Crime drama") and "You rated it" are not people, so they stay plain.
    const person=!/^(theme|seen)$/i.test(x.role||'');
    const head=`<div class="bec-who">${person?(u=>imdbA('bec-p',u,`${x.who} on IMDb`,`<b>${esc(x.who)}</b>${u?I.arrow:''}`))(imdbUrl(x.who,x.imdb)):`<b>${esc(x.who)}</b>`}${x.role?`<small>${esc(x.role)}</small>`:''}</div>`;
    const fa=(t,id)=>imdbA('bec-fl',imdbUrl(String(t),id),`${t} on IMDb`,esc(t));
    if(!fresh.length) return `<div class="bec-g">${head}<div class="bec-also">In ${fs.map(([t,,id])=>fa(t,id)).join(', ')}</div></div>`;
    return `<div class="bec-g">${head}<div class="bec-films">${fresh.map(([t,r,id])=>imdbA('bec-t',imdbUrl(String(t),id),`${t}${r?`, you gave it ${r}`:''}, on IMDb`,`<i>${esc(t)}</i>${r?`<em>${esc(r)}</em>`:''}`,` style="--tb:linear-gradient(150deg,${tileBg(String(t))})" title="${esc(t)}${r?` · you gave it ${esc(r)}`:''}"`)).join('')}</div></div>`}).join('')}</div>`;
}
// One song to sample the act: the track you've played most, else their most popular.
// The same link on every music card: full size on feed cards and the #1 pick, a compact chip on the small pick tiles.
function spotifyLink(e,compact){
  const s=e.spotify;
  if(!s||!/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]+$/.test(s.url||'')||!s.song) return '';
  if(compact) return `<a class="spot sm" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="Play ${esc(s.song)} by ${esc(s.artist||'')} on Spotify">
    <i class="spot-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 7.5v9l7.5-4.5z" fill="currentColor"/></svg></i>
    <span class="spot-txt"><b>${esc(s.song)}</b><small>${s.src==='played'?'Your most-played':'Their top song'} · Spotify</small></span></a>`;
  const sub=s.note?s.note:s.src==='played'?`Your most-played${s.plays?` · ${s.plays} plays`:''}`:'Their most popular song';
  return `<a class="spot" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="Play ${esc(s.song)} by ${esc(s.artist||'')} on Spotify">
    <i class="spot-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 7.5v9l7.5-4.5z" fill="currentColor"/></svg></i>
    <span class="spot-txt"><b>${esc(s.song)}</b>${s.artist?`<em>${esc(s.artist)}</em>`:''}<small>${esc(sub)} · Spotify</small></span>
    <svg class="spot-go" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>
  </a>`;
}
function redditLabel(e){const s=String(e.reddit||'').trim();return /^r\/[A-Za-z0-9_]+$/.test(s)?'Reddit tip · '+s:'Reddit tip'}

// ---------- Hearts ----------
function plan(id){
  const o=[...(others.get(id)||[])], n=(mine.has(id)?1:0)+o.length;
  return {mine:mine.has(id),others:o,any:n>0,both:n>=2,booked:booked.has(id)};
}
function planState(id){const p=plan(id);return p.booked?'booked':p.both?'both':p.any?'int':''}
// The small state pill, only for the two milestones: 🎟 Booked or ♥♥ Both in.
// A single heart gets no pill: the heart button already shows it (filled = yours, an initial = your partner's).
// The pill is status only. Changing your plan lives on the card's time line (see whenPen).
function planPill(id){
  const p=plan(id);
  if(p.booked) return `<span class="pl bk">🎟 Booked</span>`;
  if(p.both) return `<span class="pl both">♥♥ Both in</span>`;
  return '';
}
const planSlot=id=>`<span class="plan" data-plan="${esc(id)}">${planPill(id)}</span>`;
function heartLabel(id){
  const p=plan(id), name=(BYID.get(id)||{}).title||'this event';
  const o=p.others.length?` (${p.others.join(' and ')} hearted it)`:'';
  return `${p.mine?'Remove your heart from':'Heart'} ${name}${o}`;
}
function heartInner(id){
  const o=others.get(id);
  return heartSvg+(o&&o.size?`<i class="pi" aria-hidden="true">${esc([...o].map(ini).join(''))}</i>`:'');
}
// ✕ on something you hearted or booked clears it (it stays in Saved) instead of hiding it as not for you.
const nopeLabel=e=>mine.has(e.id)||booked.has(e.id)?['Clear (it stays in Saved)','Clear '+(e.title||'this')+' from your list (it stays in Saved)']:['Not for me','Not for me: hide '+(e.title||'this')];
function nope(e,pick){
  const [t,l]=nopeLabel(e);
  return `<button class="nope" type="button" data-nope="${esc(e.id)}"${pick?' data-pick="1"':''} aria-label="${esc(l)}" title="${esc(t)}">${SVG('<path d="M6 6l12 12M18 6 6 18"/>',16)}</button>`;
}
// The edit chip sits at the end of the card's time line, next to what it changes. It only shows once
// something is hearted or booked: "Set time" until you've picked one, "Edit" after (or once it's booked).
const PEN='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
function whenPen(id){
  const e=BYID.get(id), p=plan(id);
  if(!e||e.kind==='game'||!(p.any||p.booked)) return '';
  const set=details.has(id)||p.booked;
  return `<button type="button" class="wpen" data-edit="${esc(id)}" aria-label="${set?'Change':'Set'} the date and time for ${esc(e.title||'this')}" title="Change to the date and time you picked">${PEN}${set?'Edit':'Set time'}</button>`;
}
const whenSlot=id=>`<span class="wslot" data-wpen="${esc(id)}">${whenPen(id)}</span>`;
function heart(e,ctx){
  return `<button class="heart${others.has(e.id)?' theirs':''}" type="button" id="heart-${esc(e.id)}-${ctx}" data-id="${esc(e.id)}" aria-pressed="${mine.has(e.id)}" aria-label="${esc(heartLabel(e.id))}">${heartInner(e.id)}</button>`;
}
function syncHearts(){
  document.querySelectorAll('.heart[data-id]').forEach(b=>{
    const id=b.dataset.id;
    b.setAttribute('aria-pressed',String(mine.has(id))); b.setAttribute('aria-label',heartLabel(id));
    b.classList.toggle('theirs',others.has(id)); b.innerHTML=heartInner(id);
  });
  document.querySelectorAll('[data-plan]').forEach(s=>{s.innerHTML=planPill(s.dataset.plan)});
  document.querySelectorAll('[data-wpen]').forEach(s=>{s.innerHTML=whenPen(s.dataset.wpen)});
  document.querySelectorAll('[data-act="book"]').forEach(b=>{const on=booked.has(b.dataset.id);b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'Booked ✓':'Booked?'});
  document.querySelectorAll('[data-replay]').forEach(r=>{r.hidden=!booked.has(r.dataset.replay)});
  document.querySelectorAll('[data-nope]').forEach(b=>{const e=BYID.get(b.dataset.nope);if(!e)return;const [t,l]=nopeLabel(e);b.title=t;b.setAttribute('aria-label',l)});
  const n=savedItems().length;
  document.querySelectorAll('[data-count]').forEach(c=>c.textContent=n?String(n):'');
  syncNew(); renderRail();
}

// ---------- Cards ----------
// ---------- Date format rule (one rule for every card) ----------
// Every date a person sees names the weekday, the month and the day of the month: "Sat Dec 5".
// 1. Date tiles read top to bottom WEEKDAY / DAY / MONTH ("SAT / 5 / DEC"). The time never takes the month's place.
// 2. The time line under the category reads "Sat Dec 5 · 8 PM". If the listing's text (e.when) has no month,
//    the month and day are added after its weekday, so "Sat · 6:30 PM" shows as "Sat Dec 5 · 6:30 PM".
// 3. Big curated dates use capitals: "SAT DEC 5 · 8 PM".
const MON_RE=/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d/i;
const dayLabel=d=>`${DOWL[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}`;
function withMonth(when,d){
  const w=String(when||'').trim();
  if(!w) return dayLabel(d);
  if(MON_RE.test(w)) return w;
  // "Sat · 6:30 PM" or "Saturday · 6:30 PM" → "Sat Dec 5 · 6:30 PM"
  const m=w.match(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\.?(?=\s*(·|$))\s*/i);
  if(m) return dayLabel(d)+w.slice(m[0].length).replace(/^·?\s*/,s=>s?' · ':'');
  // "Fri 8 PM · Sat 4 PM" (no single weekday on its own) → "Fri Dec 4 · Fri 8 PM · Sat 4 PM"
  return `${dayLabel(d)} · ${w}`;
}
function dateBlock(e,cls){
  const iso=e.iso||evISO(e), d=dt(iso);
  return `<div class="${cls}" style="background:${POSTER[e.cat]||POSTER.stage}" aria-hidden="true"><small>${DOW[d.getDay()]}</small><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0,3).toUpperCase()}</small></div>`;
}
// A small icon in the category's own colors, so the type of outing reads at a glance on phones.
function catIcon(cat){
  const g=(POSTER[cat]||POSTER.stage).match(/#[0-9a-f]{6}/gi)||['#555','#999'];
  return `<svg class="ci" style="--c1:${g[0]};--c2:${g[1]}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[cat]||ICONS.stage}</svg>`;
}
// Hidden find, Reddit tip and Valley: the same tags on the picks as on the feed cards.
function pickTags(e){
  return [e.find?'Hidden find':'',e.reddit?`<span class="rdt">${RD}${esc(redditLabel(e))}</span>`:''].filter(Boolean).map(x=>' · '+x).join('');
}
const venueLine=e=>esc(e.venue)+(e.hood?', '+esc(e.hood):'');
const factLine=e=>[e.drive?esc(e.drive)+' drive':'',e.valley?'<span class="vl">Valley</span>':'',e.daytrip?'<span class="vl dtrip">Day trip</span>':'',e.price?esc(e.price==='TBC'?'Price TBC':e.price):''].filter(Boolean).join(' · ');
const provLine=e=>{const x=[e.find?'Hidden find':'',e.reddit?`<span class="rdt">${RD}${esc(redditLabel(e))}</span>`:'',justAdded(e)?'Just added':''].filter(Boolean);return x.length?`<div class="prov">${x.join(' · ')}</div>`:''};
const placeLine=(e,sep=', ')=>[esc(e.venue)+(e.hood?sep+esc(e.hood):''),e.drive?esc(e.drive)+' drive':'',e.valley?'<span class="vl">Valley</span>':'',e.daytrip?'<span class="vl dtrip">Day trip</span>':'',e.price?esc(e.price==='TBC'?'Price TBC':e.price):''].filter(Boolean).join(' · ');
function eyebrow(e){
  const bits=[];
  const c=CUR.get(e.id); if(c) bits.push(`<span class="tp">★ Top pick #${c.rank}</span>`);
  bits.push(`<span class="cat">${catIcon(e.cat)}${esc(CATS[e.cat]||e.cat)}</span>`);
  return `<div class="eyebrow">${bits.join(' · ')}</div>`;
}
// ---------- The card model: one place decides what every single-event card shows ----------
// The #1 pick, the pick tiles, feed cards, Further out, Saved and search all draw from cardModel(), so a rule
// changes once and every card follows (Harlan, Nov 29, 2026). Sizes only change layout and how much is truncated.
// Grouped things (a film with many showtimes, a team with many games) keep their own layout but reuse the
// same pieces: dates (dayLabel), Booked?, Calendar, Share and ✕ (rowActs, nope).
// CARD_PARTS lists what each size must show; checkCards() (tests/cards.mjs) fails if one is missing.
const CARD_PARTS={
  hero:['date','title','place','badges','why','heart','nope','go','cal','share','book'],
  tile:['date','title','place','badges','why','heart','nope','cal','share','book'],
  card:['date','title','place','badges','why','heart','nope','go','cal','share','book']
};
function cardModel(e0,why){
  const e=mineView(e0), own=e!==e0, x=details.get(e0.id), iso=e.iso||evISO(e), d=dt(iso), b=badges(e);
  const yours=own?(booked.has(e.id)?'Your tickets':'Your plan'):'';
  return {e0,e,own,iso,d,
    // The date line: your own date and time win over the listing's; Midweek always rides along.
    when:own?`${yours}: ${dayLabel(d)}${e.time?' · '+e.time:''}`:withMonth(e.when,d),
    big:`${own?`<span class="yours">${yours} ·</span> `:''}${bigDate(e)}`,
    mw:mwTag(e), pen:whenSlot(e0.id),
    listed:own&&e.listed?`<div class="listed">Venue listing: ${esc(withMonth(e.listed,dt(e0.iso||evISO(e0))))}</div>`:'',
    tags:pickTags(e), place:placeLine(e), badges:`${planSlot(e.id)}${b.status}`, taste:b.taste,
    venue:venueLine(e), facts:factLine(e), prov:provLine(e),
    why:why||e.why||'', match:matchBox(e), spot:spotifyLink(e,1), links:evLinks(e,'sm'),
    note:x&&x.note?noteLine(x):''};
}
function card(e0,ctx='c',ask=''){
  const m=cardModel(e0), e=m.e, d=m.d;
  const extra=[e.sub&&`<span class="price"><small>${esc(e.sub)}</small></span>`, e.onsale&&`<span>${esc(e.onsale)}</span>`].filter(Boolean).join('<span class="dot">·</span>');
  const why=m.why;
  return `<article class="card" id="ev-${esc(e.id)}-${ctx}" data-ev="${esc(e.id)}">
    <div class="poster" style="background:${POSTER[e.cat]||POSTER.stage}" aria-hidden="true">
      <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[e.cat]||ICONS.stage}</svg>
      <div class="date"><small>${DOW[d.getDay()]}</small><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0,3).toUpperCase()}</small>${shortTime(e)?`<em>${esc(shortTime(e))}</em>`:''}</div>
    </div>
    ${dateBlock(e,'tm')}
    <div class="body">
      ${scoresOn()?`<div class="eyrow">${eyebrow(e)}${scoreChip(e0,ctx)}</div>${scoreBox(e0,ctx)}`:eyebrow(e)}
      <div class="when${m.own?' own':''}">${esc(m.when)}${m.mw}${ctx!=='r'?' '+m.pen:''}</div>
      ${m.listed}
      <h3>${esc(e.title)}</h3>
      <div class="meta">${m.venue}</div>
      ${m.facts?`<div class="fx">${m.facts}</div>`:''}
      ${m.links}
      <div class="badges">${m.badges}${why?'':m.taste}</div>
      ${why?`<p class="why" id="why-${esc(e.id)}-${ctx}">${m.taste} ${esc(why)}</p><button type="button" class="more" aria-expanded="false" aria-controls="why-${esc(e.id)}-${ctx}">More</button>`:''}
      ${m.note}
      ${m.match}
      ${m.prov}
      ${extra?`<div class="foot">${extra}</div>`:''}
      ${actions(e)}
      ${ask}
    </div>
    ${ctx==='sv'?'':nope(e0)}${heart(e0,ctx)}
  </article>`;
}
// Book now = flagged on the event or listed in the Book now panel.
const isBookNow=e=>!!(e.booknow||(DATA.booknow||[]).some(b=>b.id===e.id));
// The #1 pick keeps its big filled button. Every other card gets a quiet outlined link with a yellow arrow,
// small icon buttons, and a text "Booked?" toggle. Filled orange is reserved for "Book now".
// Whose note it is: the last person who saved it. Your own reads "Your note to Emily"; theirs reads "Note from Harlan".
const noteMine=x=>!x.by||x.by==='me'||!!(session&&session.email&&x.by===session.email);
function noteLine(x){
  const mineN=noteMine(x), pn=partnerName();
  const who=mineN?(pn?`Your note to ${esc(pn)}`:'Your note'):`Note from ${esc(x.byName||pn||'your partner')}`;
  return `<div class="mynote${mineN?'':' theirs'}"><span class="nemo" aria-hidden="true">📝</span><div><b>${who}</b><p>${esc(x.note)}</p></div></div>`;
}
// Replay the pin drop on a booked card, any time.
const replayBtn=e=>`<button type="button" class="act replay" data-replay="${esc(e.id)}" aria-label="Replay the celebration" title="Replay the celebration"${booked.has(e.id)?'':' hidden'}><span aria-hidden="true">🎉</span></button>`;
const bookBtn=(e,icon)=>`<span class="bkgrp">${replayBtn(e)}<button type="button" class="act bk" data-act="book" data-id="${esc(e.id)}" aria-pressed="${booked.has(e.id)}" aria-label="Mark ${esc(e.title||'this')} as booked">${icon||''}<span>${booked.has(e.id)?'Booked ✓':'Booked?'}</span></button></span>`;
// One rule for the main button on every card: Book now when it's on the Book now list, else Tickets or Event page.
const goLabel=e=>isBookNow(e)?'Book now':(e.date||e.team||e.kind==='game'?'Tickets':'Event page');
function actions(e,hero){
  const id=esc(e.id);
  if(hero) return `<div class="acts">
    <a class="act go${isBookNow(e)?' bn':''}" href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer">${I.ticket}<span>${goLabel(e)}</span></a>
    <button type="button" class="act" data-act="cal" data-id="${id}">${I.cal}<span>Calendar</span></button>
    <button type="button" class="act" data-act="map" data-id="${id}">${I.map}<span>Directions</span></button>
    <button type="button" class="act" data-act="share" data-id="${id}">${I.share}<span>Share</span></button>
    ${bookBtn(e,I.ticket)}
  </div>`;
  const bn=isBookNow(e), lbl=goLabel(e);
  return `<div class="acts lite">
    <a class="act go${bn?' bn':''}" href="${safeUrl(e.url)}" target="_blank" rel="noopener noreferrer"><span>${lbl}</span>${I.arrow}</a>
    <button type="button" class="act ic" data-act="cal" data-id="${id}" aria-label="Add to calendar" title="Add to calendar">${I.cal}<span>Calendar</span></button>
    <button type="button" class="act ic" data-act="map" data-id="${id}" aria-label="Directions" title="Directions">${I.map}<span>Directions</span></button>
    <button type="button" class="act ic" data-act="share" data-id="${id}" aria-label="Share" title="Share">${I.share}<span>Share</span></button>
    ${bookBtn(e)}
  </div>`;
}

// ---------- Curated: #1 hero plus four tiles ----------
// Rule (Harlan, Dec 3, 2026): the pick tiles, and only they, get the blue top edge and a rank circle. That means the
// ranked picks #2-7 (filled circle) and the Something new card (outlined circle) in this section. The #1 keeps its
// hero look. A pick repeated in the day feed keeps its "★ Top pick #N" eyebrow and gets no edge.
// The refresh writes up to 7 picks plus a few ranked spares ("spare": true) that clear the same bar.
// A spare only shows when a pick is cleared, hidden or over, and the list never pads past what qualifies.
const PICKS_MAX=7;
function curatedAll(){
  const today=todayISO(), c=DATA.curated||[];
  return [...c.filter(x=>!x.spare),...c.filter(x=>x.spare)].map(c=>({c,e:EVENTS.find(x=>x.title===c.title)})).filter(x=>x.e&&upcoming(x.e,today));
}
// When you've cleared or hidden more picks than there are spares: say so, instead of showing weaker ones.
function nextRefresh(){
  const d=new Date(); d.setHours(0,0,0,0);
  for(let i=1;i<=7;i++){const x=new Date(d);x.setDate(d.getDate()+i);if([1,4].includes(x.getDay()))return `${DOWL[x.getDay()]} morning`}
  return 'soon';
}
function caughtUp(n){
  // With the pick score: cards that would have made it (must-knows, or a fit of 2+) but were cleared or hidden.
  const all=scored()?EVENTS.filter(e=>upcoming(e,todayISO())).map(e=>({e,s:scoreOf(e,null)})).filter(x=>x.s.must||Math.max(x.s.H,x.s.E)>=2):curatedAll(), out=all.filter(x=>gone(x.e));
  if(n>=(+DATA.picksMax||PICKS_MAX)||!out.length) return '';
  const cl=out.filter(x=>isCleared(x.e)).length;
  return `<div class="caughtup"><span class="cu-ico" aria-hidden="true">✓</span><div><p><b>You’re caught up on top picks.</b> No filler here: new picks arrive ${esc(nextRefresh())}.</p>${cl?`<button type="button" class="cu-btn" data-do="saved">${cl===1?'The one':'The '+cl} you cleared ${cl===1?'is':'are'} in Saved<span aria-hidden="true"> →</span></button>`:''}</div></div>`;
}
// ---------- Pick score ----------
// Every card in the next 2 weeks gets a score from both of your taste profiles, plus a few practical things.
// Each refresh, Claude fills the inputs on every event in events.json:
//   match / ematch {t:'fav'|'liked'|'like', n:1-3 for 'like', why, src}: Harlan's / Emily's taste.
//     fav   = must-know: something either of you named, a top-tier artist, a tracked comic or author. Always a top pick.
//     liked = strong: an artist you really play, a director from your 8+ ratings, one of your teams.
//     like  = related, with n for how close (3 very close, 1 loosely).
//     hot:true = that artist, or the favorite a related act is compared to, is on repeat lately (+6).
//   guess {h:0-3, e:0-3}: Claude's own read when that person has no taste data for the category. Counts less than data.
//   oneoff, find, waitlist, soldout: the practical flags.
//   discover:true (+ discoverWhy): outside both profiles but worth a look. The best one shows as an 8th card under the 7.
// The site adds it all up here, live, so a heart or a hide counts the moment it's tapped.
// DATA.scoring=1 turns this on; older data falls back to the hand-written list in DATA.curated.
const W={fit:10,hot:6,guess:7,both:8,oneoff:8,find:5,weekend:6,valley:4,near:2,ok:3,waitlist:-10,soldout:-30,partner:10,catHide:-3,catHideMax:-10,catHeart:2,catHeartMax:10,repeat:-6,min:20,picks:7,learnedMax:2};
const LVL={fav:3,liked:3,like:2}, LVLNAME={fav:'favorite',liked:'strong match',like:'related'};
const fitN=m=>m?Math.max(0,Math.min(3,m.t==='like'&&m.n!=null?+m.n:(LVL[m.t]??2))):0;
const isMust=e=>!!((e.match&&e.match.t==='fav')||(e.ematch&&e.ematch.t==='fav'));
const scored=()=>DATA.scoring>=1;
let SC=new Map(), RANK=[], DISC=null;
// ---------- What your hearts and bookings teach us ----------
// Each heart and booking saves a snapshot (title, kind, the artist/comic/author/director, genre, day) in
// Supabase, so it still counts after the event drops off the list. 🎟 Booked counts most, and for both of you
// (it's a shared outing); ♥♥ Both in next; a single ♥ least. They lift OTHER cards with the same people
// (and, for films, the same genre lately). They never lift the card itself, and something you've already
// been to never comes back as a pick. Older saves fade: full weight for 4 months, half to a year, then gone.
// Kept small on purpose (at most +9 per person and +12 per card) so it sharpens the picks instead of taking them over.
const SIGLV={1:'♥ Hearted',2:'♥♥ Both in',3:'🎟 Booked'};
const LW={name:3,nameMax:9,cardMax:12,genre:2,went:-40,fresh:120,fade:365};
let SIG=null; // {hearts:[{id,who,mine,title,cat,names,genre,day,at}], booked:[{id,by,title,…}]} from get_signals
const NAMECUT=/\s*(?::|\(| – | — )\s*/;
const isoOK=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
function namesOf(e){
  if(!e) return [];
  if(Array.isArray(e.names)) return e.names.map(n=>String(n||'').trim()).filter(Boolean).slice(0,6);
  if(e.kind==='film') return [...String(e.dir||'').split(/\s*(?:,|&| and )\s*/),...String(e.cast||'').split(/\s*,\s*/).slice(0,1)].map(s=>s.trim()).filter(Boolean).slice(0,4);
  if(['music','comedy','books'].includes(e.cat)){const n=String(e.title||'').split(NAMECUT)[0].trim(); return n?[n]:[]}
  return [];
}
// Pilot (households.sql): which source the pick came from, so the pilot dashboard can count hearts per
// source. Sent separately so a database without the column still saves the heart itself.
function tagSource(table,id){
  const e=BYID.get(id), src=e&&String(e.src||'').slice(0,60);
  if(!src||!GUEST()) return;
  // Hearts also say whether it was one of the top picks at the time, so the dashboard can check the ranking.
  const body=table==='hearts'?{src,top:CUR.has(id)}:{src};
  api(`${table}?event_id=eq.${encodeURIComponent(id)}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(body)}).catch(()=>{});
}
function snapOf(e){
  if(!e) return {};
  const d=e.iso||(e.kind==='film'?'':evISO(e));
  return {title:String(e.title||'').slice(0,200),cat:e.cat||null,names:namesOf(e),genre:e.genre?String(e.genre).slice(0,40):null,event_day:isoOK(d)?d:null};
}
// Every heart and booking we know about: the server's history plus what's on this device right now.
function signalList(){
  const m=new Map(), get=(id,s)=>{let x=m.get(id); if(!x){x={id,hearts:new Set(),booked:false,at:'',title:'',cat:'',names:[],genre:'',day:''};m.set(id,x)}
    if(s){if(s.title&&!x.title)x.title=s.title; if(s.cat&&!x.cat)x.cat=s.cat; if(Array.isArray(s.names)&&s.names.length&&!x.names.length)x.names=s.names;
      if(s.genre&&!x.genre)x.genre=s.genre; if(isoOK(s.day)&&!x.day)x.day=s.day; if(s.at&&(!x.at||s.at>x.at))x.at=s.at}
    return x};
  if(SIG){(SIG.hearts||[]).forEach(h=>get(h.id,h).hearts.add(h.mine?me:(h.who||'?'))); (SIG.booked||[]).forEach(b=>{get(b.id,b).booked=true})}
  mine.forEach(id=>get(id).hearts.add(me)); others.forEach((n,id)=>n.forEach(w=>get(id).hearts.add(w))); booked.forEach(id=>{get(id).booked=true});
  if(DEMO&&Array.isArray(DEMO.signals)) DEMO.signals.forEach(s=>{const x=get(s.id,s); (s.hearts||[]).forEach(w=>x.hearts.add(w==='me'?me:w)); if(s.booked) x.booked=true});
  // Fill the snapshot from the listing while the event is still on it.
  m.forEach(x=>{const e=BYID.get(x.id); if(!e) return; const s=snapOf(e);
    x.title=x.title||s.title; x.short=e.short||''; x.cat=x.cat||s.cat; if(!x.names.length) x.names=s.names; x.genre=x.genre||s.genre||''; x.day=x.day||s.event_day||''; x.kind=e.kind});
  return [...m.values()].filter(x=>x.title);
}
const ageDays=iso=>{const t=Date.parse(iso); return isNaN(t)?0:Math.max(0,(Date.now()-t)/864e5)};
const fadeOf=x=>{const a=ageDays(x.at||x.day); return a<=LW.fresh?1:a<=LW.fade?0.5:0};
// When you've been: your own date if you set one, else the listing's day.
// A film runs for weeks, so without your own date we wait 2 weeks after booking before calling it seen:
// tickets you just bought never knock it out of the picks before you've gone.
function wentDay(x){const d=details.get(x.id); if(d&&d.day) return d.day; if(x.kind==='film'||x.cat==='film') return isoOK((x.at||'').slice(0,10))?isoAdd(x.at.slice(0,10),14):''; return x.day}
// What one person's saves say, by name, genre and kind of outing.
function learnedFor(person,list){
  const L={names:new Map(),genres:new Map(),cats:new Map(),own:new Map(),seen:[],seenNames:new Map(),n:0};
  if(!person) return L;
  const today=todayISO(), all=people.length?people:[person];
  (list||signalList()).forEach(x=>{
    const mineH=x.hearts.has(person), lvl=x.booked&&all.includes(person)?3:mineH&&x.hearts.size>=2?2:mineH?1:0;
    if(x.booked){const w=wentDay(x); if(isoOK(w)&&w<today){L.seen.push({id:x.id,cat:x.cat,day:w,keys:[x.title,x.short].map(tnorm).filter(t=>t.length>3)});
      x.names.forEach(n=>{const k=n.toLowerCase(), o=L.seenNames.get(k); if(!o||w>o.day) L.seenNames.set(k,{n,day:w,cat:x.cat})})}}
    if(!lvl) return;
    const f=fadeOf(x); if(!f) return; const w=lvl*f; L.n++;
    if(x.cat){L.cats.set(x.cat,(L.cats.get(x.cat)||0)+w); L.own.set(x.id,w)}
    x.names.forEach(n=>{const k=n.toLowerCase(), o=L.names.get(k)||{n,w:0,lvl:0,ids:new Set(),from:[],cat:x.cat};
      o.ids.add(x.id); o.from.push({title:x.title,lvl,day:x.day||(x.at||'').slice(0,10),w});
      if(lvl>o.lvl) o.lvl=lvl;
      o.w=Math.min(3,Math.max(...o.from.map(y=>y.w))+0.5*(o.from.length-1)); L.names.set(k,o)});
    if(x.genre&&(x.cat==='film')){const k=x.genre.toLowerCase(), o=L.genres.get(k)||{n:x.genre,w:0,ids:new Set()}; o.ids.add(x.id); o.w+=w; L.genres.set(k,o)}
  });
  return L;
}
const personOf=re=>people.find(n=>re.test(n||''))||(re.test(me||'')?me:'');
// Both of you, worked out once per ranking. Your own ✕ on a learned name (Taste Profile) is honored.
let LEARN=null;
function learnAll(){
  const list=signalList(), h=personOf(/^harlan/i), e=personOf(/^emily/i);
  LEARN={h:h?learnedFor(h,list):null,e:e?learnedFor(e,list):null,me:learnedFor(me,list)};
  const skip=new Set(); TKINDS.forEach(([k])=>(tprof(k).topSkip||[]).forEach(n=>skip.add(String(n).toLowerCase())));
  const mineL=/^emily/i.test(me||'')?LEARN.e:LEARN.h;
  [mineL,LEARN.me].forEach(L=>L&&skip.forEach(k=>L.names.delete(k)));
  return LEARN;
}
// Been there: what repeats depends on the kind of outing (Harlan, Nov 30: "for movies it wouldn't make
// sense to repeat, but a favorite comedian back in two months, I'd still want to see").
// never: the same film, exhibition or stage production is never a pick again once you've been.
// cool: performers (music, comedy, author talks) come back, and having seen them lifts them. Only a date
// within a few weeks of the one you saw (books: 6 months, it's the same book tour) is held back as likely
// the same set. year: festivals, markets and holiday events are the same thing again until next year.
// always: games, adoption days, beach and bike days repeat freely.
const REPEAT={film:['never'],museum:['never'],stage:['never'],music:['cool',42],comedy:['cool',42],books:['cool',180],
  holiday:['year',300],market:['year',300],food:['year',300],outdoors:['year',300],sports:['always'],pets:['always'],beach:['always'],fitness:['always']};
const daysBetween=(a,b)=>Math.round((dt(a)-dt(b))/864e5);
const wkAgo=d=>{const w=Math.max(1,Math.round(d/7)); return d<10?`${d} day${d===1?'':'s'}`:`${w} week${w===1?'':'s'}`};
// Returns why this card is held back from the picks, or ''. It stays in the feed and in Saved either way.
function wentTo(e){
  if(!e||!LEARN||e.kind==='game') return '';
  const [rule,days]=REPEAT[e.cat0||e.cat]||['year',300]; if(rule==='always') return '';
  const L=LEARN.me, when=e.iso||evISO(e)||todayISO(), t=tnorm(e.title), ks=[t,tnorm(e.short)].filter(k=>k.length>3);
  const same=L.seen.filter(x=>x.id===e.id||x.keys.includes(t)||(e.cat==='film'&&x.cat==='film'&&x.keys.some(k=>ks.some(y=>y.includes(k)||k.includes(y)))))
    .sort((a,b)=>b.day.localeCompare(a.day))[0];
  if(same){
    if(rule==='never') return e.cat==='film'?'You’ve seen this one':'You’ve been';
    const d=daysBetween(when,same.day); if(d<days) return rule==='cool'?`You saw this ${wkAgo(d)} earlier, likely the same set`:'You went this year';
    return '';
  }
  if(rule==='cool') for(const n of namesOf(e)){const o=L.seenNames.get(n.toLowerCase()); if(o&&o.cat===e.cat){const d=daysBetween(when,o.day); if(d>=0&&d<days) return `You saw ${o.n} ${wkAgo(d)} earlier, likely the same set`}}
  return '';
}
function learnedParts(e,add){
  if(!LEARN||wentTo(e)) return;
  let room=LW.cardMax;
  [['h',NM.h],['e',NM.e]].forEach(([k,label])=>{
    if(room<=0) return;
    const L=LEARN[k]; if(!L) return;
    let best=null; namesOf(e).forEach(n=>{const o=L.names.get(n.toLowerCase()); if(o&&!o.ids.has(e.id)&&(!best||o.w>best.w)) best=o});
    if(best){const last=best.from.slice().sort((a,b)=>b.w-a.w)[0];
      const v=Math.min(LW.nameMax,room,Math.round(best.w*LW.name)); room-=v;
      add(`${label} ${best.lvl===3?'booked':best.lvl===2?'was both-in on':'hearted'} ${best.n} before`,v,`${SIGLV[last.lvl]} · ${last.title}`); return}
    if(e.kind==='film'&&e.genre){const g=L.genres.get(String(e.genre).toLowerCase()); if(g&&!g.ids.has(e.id)){const v=Math.min(LW.genre,room); room-=v; add(`${label} saved a ${g.n} film lately`,v)}}
  });
}
// Your own hides, and your saves (hearts and bookings, past ones too), by category: a pattern nudges the
// whole category a little. Saves count ♥ 1, ♥♥ 2, 🎟 3 points, fading with age like the names above.
function leanOf(){
  const h={},l={};
  hidden.forEach((t,id)=>{if(isPickKey(id)) return; const e=BYID.get(id); if(e&&e.cat) h[e.cat]=(h[e.cat]||0)+1});
  learnAll(); LEARN.me.cats.forEach((w,c)=>{l[c]=w});
  return {h,l};
}
function scoreOf(e,lean){
  const parts=[], add=(k,v,note)=>parts.push([k,v,note||'']);
  const g=e.guess||{}, nm=x=>x?LVLNAME[x.t]||'match':'';
  let H=e.match?fitN(e.match):Math.max(0,Math.min(3,+g.h||0)); const E=e.ematch?fitN(e.ematch):Math.max(0,Math.min(3,+g.e||0));
  // A new household's walkthrough answers count at once (Harlan, Dec 3, 2026: personal from the first screen):
  // a category they said they're into is read as a guess of 2 until the next run brings real matches.
  const said=!e.match&&H<2&&saidInto(e.cat);
  if(said) H=2;
  add(NM.h+' fit',H*(e.match?W.fit:W.guess),e.match?`${H}/3 · ${nm(e.match)}`:said?`2/3 · you picked ${(CATS[e.cat]||e.cat).toLowerCase()}`:H?`${H}/3 · guess`:'no match');
  add((NM.e||'Partner')+' fit',E*(e.ematch?W.fit:W.guess),e.ematch?`${E}/3 · ${nm(e.ematch)}`:E?`${E}/3 · guess`:'no match');
  if(H>=2&&E>=2) add('Match for both',W.both);
  // Recent listening: the artist (or the favorite a related act is like) is on repeat for one of you lately.
  if((e.match&&e.match.hot)||(e.ematch&&e.ematch.hot)) add('On repeat lately',W.hot);
  if(e.oneoff) add('One-off',W.oneoff);
  if(e.find) add('Hidden find',W.find);
  const iso=e.iso||evISO(e); if([0,5,6].includes(dt(iso).getDay())) add('Weekend',W.weekend);
  const mins=+((String(e.drive||'').match(/\d+/)||[99])[0]);
  if(e.valley) add('Valley',W.valley); else if(mins<=20) add('Close by',W.near);
  if(e.ok) add('Confirmed',W.ok);
  if(e.soldout) add('Sold out',W.soldout); else if(e.waitlist) add('Waitlist only',W.waitlist);
  const theirs=[...(others.get(e.id)||[])].filter(n=>n&&n!==me);
  if(theirs.length) add(`${theirs[0]} hearted it`,W.partner);
  // Points that come from what you've hearted or booked before, kept apart so the picks can cap them.
  let learned=0; const addL=(k,v,note)=>{if(v>0) learned+=v; add(k,v,note)};
  if(lean){
    const nh=lean.h[e.cat]||0, nl=Math.max(0,(lean.l[e.cat]||0)-((LEARN&&LEARN.me.own.get(e.id))||0)), lab=(CATS[e.cat]||e.cat).toLowerCase();
    if(nh>2) add(`You hid ${nh} ${lab}`,Math.max(W.catHideMax,(nh-2)*W.catHide));
    if(nl>=0.5) addL(`Saves in ${lab}`,Math.min(W.catHeartMax,Math.round(nl*W.catHeart)),`${Math.round(nl*10)/10} pts from other cards · ♥ 1, ♥♥ 2, 🎟 3`);
    learnedParts(e,addL);
  }
  const went=lean?wentTo(e):''; if(went) add(went,LW.went,'not a pick this time');
  return {total:parts.reduce((a,p)=>a+p[1],0),parts,must:isMust(e)&&!went,went,H,E,learned};
}
const S=e=>SC.get(e.id)||scoreOf(e,null);
// Walkthrough buckets (WZ_BUCKETS) to the feed's categories.
const BUCKET_CATS={music:['music'],food:['food'],comedy:['comedy'],movies:['film'],sports:['sports'],activities:['outdoors','beach'],stage:['stage'],beaches:['beach'],fitness:['fitness'],books:['books'],daytrips:[],dogs:['pets'],holidays:['holiday']};
function saidInto(cat){
  if(!GUEST()) return false;
  const picked=tprof('activities').interests;
  return Array.isArray(picked)&&picked.some(b=>(BUCKET_CATS[b]||[]).includes(cat));
}
// After the walkthrough, until a run has used the answers: say the personal picks are on the way.
// The pilot's hourly check (7 AM to 11 PM Pacific) rebuilds a feed once its Taste Profile changes.
function buildingBand(){
  if(!GUEST()||tab!=='now') return '';
  const done=tprof('activities').onboarded; if(!done) return '';
  const ts=(DATA.sourceRun||{}).ts; // a feed without ts predates this rule, so it hasn't used the answers
  if(ts&&new Date(ts)>=new Date(done)) return '';
  const h=+new Intl.DateTimeFormat('en-US',{hour:'numeric',hour12:false,timeZone:'America/Los_Angeles'}).format(new Date());
  const when=h>=7&&h<22?'within about an hour':'by morning';
  return `<div class="tripband pendband"><span class="pb-i" aria-hidden="true">${SPARK}</span><span><b>Your personal picks arrive ${when}.</b> We’re matching ${esc(cityName())} to what you told us. For now, the kinds of things you picked are at the top.</span></div>`;
}
// Ranks every card: must-knows first (by score), then the highest scores, each pick after the first in a
// category losing 6 so one kind of outing can't take all 7. Only cards at 20+ that fit one of you can be a
// top pick: on a thin week the list gets shorter instead of padded.
function computeRank(){
  SC=new Map(); RANK=[]; DISC=null;
  if(!scored()) return;
  const today=todayISO(), lean=leanOf();
  const pool=EVENTS.filter(e=>upcoming(e,today)&&!gone(e)).map(e=>{const s=scoreOf(e,lean);SC.set(e.id,s);return {e,s,adj:s.total,rep:0}});
  // The repeat penalty only counts cards that actually made the picks.
  // Learned-signal cap (Harlan, Nov 30, written as a rule Dec 1, 2026): at most 2 of the 7 picks may be there
  // mainly because of past hearts or bookings, meaning they'd fall under the 20-point bar without those points.
  // Must-knows never count toward it. A capped card stays in the feed and in the Ranking list.
  const cnt={}, ok=x=>!x.s.went&&(x.s.must||(x.adj>=W.min&&Math.max(x.s.H,x.s.E)>=2));
  const byLearn=x=>!x.s.must&&x.s.learned>0&&x.adj-x.s.learned<W.min;
  let n=0, nl=0; const take=x=>{RANK.push(x); x.pick=n<W.picks&&ok(x);
    if(x.pick&&byLearn(x)){if(nl>=W.learnedMax){x.pick=false;x.capped=true} else nl++}
    if(x.pick){n++;cnt[x.e.cat]=(cnt[x.e.cat]||0)+1}};
  pool.filter(x=>x.s.must).sort((a,b)=>b.s.total-a.s.total).forEach(take);
  const rest=pool.filter(x=>!x.s.must);
  while(rest.length){
    let bi=0,bv=-1e9; rest.forEach((x,i)=>{const v=x.s.total+W.repeat*(cnt[x.e.cat]||0); if(v>bv){bv=v;bi=i}});
    const [x]=rest.splice(bi,1); x.adj=bv; x.rep=bv-x.s.total; take(x);
  }
  // Discovery card: the 7 picks stay true taste matches. The best card from outside both taste profiles
  // (the refresh tags candidates `discover`, in any category) rides along as an 8th, narrower card under
  // them, so the picks don't narrow to what you already know. Never a sold-out card, never one already a pick.
  DISC=RANK.filter(x=>!x.pick&&x.e.discover&&!x.e.soldout&&!x.s.went).sort((a,b)=>b.s.total-a.s.total)[0]||null;
  if(DISC) DISC.disc=true;
  // Picks first, then everything else in score order, so the Ranking list's cutoff line is honest.
  RANK=[...RANK.filter(x=>x.pick),...RANK.filter(x=>!x.pick)];
}
function pickText(x){
  const old=(DATA.curated||[]).find(c=>c.title===x.e.title)||{};
  const name=x.s.must&&((x.e.match&&x.e.match.t==='fav')?x.e.match:x.e.ematch);
  return {tag:x.disc||x.e.discover?(CATS[x.e.cat]||'Pick'):x.e.tag||old.tag||(x.s.must?'Must-know':CATS[x.e.cat]||'Pick'),why:(x.e.discover&&x.e.discoverWhy)||x.e.pickWhy||old.why||x.e.why||(name&&name.why)||''};
}
function curatedList(){
  const today=todayISO();
  if(scored()) return RANK.filter(x=>x.pick).map(x=>({c:pickText(x),e:x.e}));
  return curatedAll().filter(x=>!gone(x.e)).slice(0,+DATA.picksMax||PICKS_MAX);
}
function refreshPicks(){computeRank(); CUR.clear(); curatedList().forEach((x,i)=>CUR.set(x.e.id,{rank:i+1,tag:x.c.tag}))}
// Score view, for testing: only Harlan's account (and the preview build), and only when switched on.
const LSC='la-scores';
const canScore=()=>scored()&&!GUEST()&&(/^harlan/i.test(me||'')||!!DEMO);
const scoresOn=()=>canScore()&&store.get(LSC)==='1';
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v);
function scoreParts(e){
  const s=S(e), x=RANK.find(r=>r.e.id===e.id), max=Math.max(30,...s.parts.map(p=>Math.abs(p[1])));
  const rows=s.parts.map(([k,v,n])=>`<div class="r"><span>${esc(k)}${n?` <small>${esc(n)}</small>`:''}</span><i class="${v<0?'neg':''}" style="width:${Math.max(3,Math.round(Math.abs(v)/max*100))}%"></i><b>${sgn(v)}</b></div>`);
  if(x&&x.rep) rows.push(`<div class="r"><span>Repeat ${esc((CATS[e.cat]||e.cat).toLowerCase())} in the picks</span><i class="neg" style="width:${Math.round(Math.abs(x.rep)/max*100)}%"></i><b>${sgn(x.rep)}</b></div>`);
  if(x&&x.capped) rows.push(`<div class="r"><span>Not a pick: 2 picks already come mainly from your saves <small>${x.s.learned} of its points are from past hearts and bookings</small></span><i class="neg" style="width:3%"></i><b>cap</b></div>`);
  const pos=x?RANK.indexOf(x)+1:0;
  return `${rows.join('')}<div class="sctot"><span>${s.must?'📌 Must-know, always a top pick':`Score${pos?` · #${pos} of ${RANK.length}`:''}`}</span><span>${x?x.adj:s.total}</span></div>`;
}
const scoreChip=(e,ctx)=>scoresOn()&&SC.has(e.id)?`<button type="button" class="scchip" data-scfor="sc-${esc(e.id)}-${ctx}" aria-expanded="false" aria-controls="sc-${esc(e.id)}-${ctx}" title="Pick score">${S(e).must?'📌 ':''}${(RANK.find(r=>r.e.id===e.id)||{adj:S(e).total}).adj}</button>`:'';
const scoreBox=(e,ctx)=>scoresOn()&&SC.has(e.id)?`<div class="scbd" id="sc-${esc(e.id)}-${ctx}" hidden>${scoreParts(e)}</div>`:'';
function rankingBox(){
  if(!scoresOn()||!RANK.length) return '';
  const key='ranking', open=OPEN.has(key); let cut=false;
  const rows=RANK.map((x,i)=>{
    const line=!x.pick&&!cut&&(cut=true)?'<li class="rcut" aria-hidden="true">Top picks end here</li>':'';
    const d=dt(x.e.iso||evISO(x.e));
    return `${line}<li class="rrow${x.pick?'':' out'}"><details><summary><b class="rn">${x.s.must?'📌':i+1}</b><span class="rt"><b>${esc(x.e.title)}</b><small>${esc(CATS[x.e.cat]||x.e.cat)} · ${DOWL[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}</small></span><b class="rs">${x.adj}</b></summary><div class="scbd">${scoreParts(x.e)}</div></details></li>`}).join('');
  return `<details class="ranking" data-key="${key}"${open?' open':''}><summary><span class="testing">Testing</span> Ranking: every card, by score <small>${RANK.length} cards · tap one for its points</small></summary><ol class="rlist">${rows}</ol></details>`;
}
function bigDate(e,mw){
  const d=dt(e.iso), t=shortTime(e);
  return `${DOW[d.getDay()]} ${MONTHS[d.getMonth()].slice(0,3).toUpperCase()} ${d.getDate()}${t?` <span>· ${esc(t)}</span>`:''}${mw?mwTag(e):''}`;
}
function renderCurated(){
  const list=curatedList();
  if(!isAll()){$('curated').hidden=true;return}
  if(!list.length){const cu=discCard(1)+caughtUp(0)+rankingBox();$('curated').hidden=!cu;$('curated').innerHTML=cu;return}
  $('curated').hidden=false;
  const [first,...rest]=list, t=first.e, m=cardModel(t,first.c.why);
  $('curated').innerHTML=`
    <article class="feature" data-ev="${esc(t.id)}">
      <div class="fposter" style="background:${POSTER[t.cat]||POSTER.stage}" aria-hidden="true">
        <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[t.cat]||ICONS.stage}</svg>
      </div>
      <div class="txt">
        <div class="eyebrow fe">#1 · If you only do one thing · ${esc(relTag(first.c.tag,t))}${tileScore(t)}</div>
        <div class="bigdate">${m.big}${m.mw} ${m.pen}</div>
        ${m.listed}
        <h2>${esc(t.title)}</h2>
        <p class="fmeta">${m.venue}</p>
        ${m.facts?`<p class="fx">${m.facts}</p>`:''}
        <div class="badges pbadges">${m.badges}</div>
        <p class="fwhy">${m.taste} ${esc(m.why)}</p>
        ${m.note}
        ${m.match}
        ${m.prov}
        ${evLinks(t)}
        ${actions(m.e,true)}
      </div>
      ${nope(t,1)}${heart(t,'f')}
    </article>
    ${rest.length?`<div class="tiles" style="--n:${rest.length>4?3:rest.length}">${rest.map((x,i)=>(m=>`
      <article class="tile" data-ev="${esc(x.e.id)}">
        <a class="tilelink" href="#ev-${esc(x.e.id)}-c" data-jump="${esc(x.e.id)}"><span class="vh">Open ${esc(x.e.title)}</span></a>
        <div class="rank"><span class="rn" aria-label="Pick ${i+2}">${i+2}</span><span class="rk">${esc(relTag(x.c.tag,x.e))}${tileScore(x.e)}</span></div>
        <div class="bigdate">${m.big}${m.mw} ${m.pen}</div>
        <h3>${esc(x.e.title)}</h3>
        <div class="tv">${m.venue}</div>
        ${m.facts?`<div class="fx">${m.facts}</div>`:''}
        <div class="badges pbadges">${m.badges}</div>
        <p class="tw">${m.taste} ${esc(m.why)}</p>
        ${m.prov}
        ${m.note}
        ${m.spot}
        ${evLinks(x.e,'sm tl')}
        ${rowActs(m.e)}
        ${nope(x.e,1)}${heart(x.e,'t')}
      </article>`)(cardModel(x.e,x.c.why))).join('')}</div>`:''}${discCard(list.length+1)}${caughtUp(list.length)}${rankingBox()}`;
}
// The 8th card: one thing from outside your usual, full width and narrower than a pick. It takes the next number
// in an outlined circle (the ranked picks have filled ones), since it is a pick but not a ranked one.
function discCard(n){
  if(!DISC||!scored()) return '';
  const e=DISC.e, m=cardModel(e,pickText(DISC).why);
  return `<article class="tile wide" data-ev="${esc(e.id)}">
      <a class="tilelink" href="#ev-${esc(e.id)}-c" data-jump="${esc(e.id)}"><span class="vh">Open ${esc(e.title)}</span></a>
      <div class="wl">
        <div class="rank"><span class="rn o" aria-label="Pick ${n||8}">${n||8}</span><span class="rk">Outside your usual · ${esc(CATS[e.cat]||'Pick')}${tileScore(e)}</span></div>
        <div class="bigdate">${m.big}${m.mw} ${m.pen}</div>
        <h3>${esc(e.title)}</h3>
        <div class="tv">${m.venue}</div>
        ${m.facts?`<div class="fx">${m.facts}</div>`:''}
        <div class="badges pbadges">${m.badges}</div>
      </div>
      <div class="wr">
        <p class="tw">${m.taste} ${esc(m.why)}</p>
        ${m.prov}
        ${m.note}
        ${m.spot}
        ${evLinks(e,'sm tl')}
        ${rowActs(m.e)}
      </div>
      ${nope(e,1)}${heart(e,'t')}
    </article>`;
}
// In the score view the hero and tiles show their score too; the full breakdown is in the Ranking list.
const tileScore=e=>scoresOn()&&SC.has(e.id)?` <span class="tscore">${S(e).must?'📌':(RANK.find(r=>r.e.id===e.id)||{adj:S(e).total}).adj}</span>`:'';

// ---------- Filters ----------
// Three kinds of control, each with its own look:
// 1. Show: All, For you and the categories. Categories add up (Comedy + Music shows both);
//    For you narrows whatever is shown to your taste matches. Solid fill when on.
// 2. Narrow: Valley (and Midweek, in More) stack on top. Checkbox look.
// 3. Refine: For you and Sports open a tray under the row (whose taste / which team).
let ROW=['all','taste','music','comedy','film','sports','beach'];
const MODS=['valley','midweek'];
const CHIPNAME={music:'Music',film:'Movies',taste:'For you'};
// The For you sparkle uses the logo pin's own yellow gradient (#FDE742 to #FFAD46).
const chipIcon=k=>k==='taste'?'<defs><linearGradient id="spark-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE742"/><stop offset="1" stop-color="#FFAD46"/></linearGradient></defs>'+ICONS.spark:ICONS[k];
const catKeys=()=>[...sel].filter(k=>!MODS.includes(k)&&k!=='taste');
const chipName=k=>CHIPNAME[k]||CATS[k];
function filters(){
  const used=new Set([...EVENTS,...LATER].map(e=>e.cat)); if(GAMES.length) used.add('sports'); if(FILMS.length) used.add('film');
  if(used.has('beach')) used.add('outdoors'); // Beaches sit under Outdoors & active in the filters (Harlan, Dec 4)
  const cats=catOrder().filter(k=>used.has(k)&&!FOLD[k]);
  // The row shows All, For you and the first five; the rest sit under More.
  ROW=['all','taste',...cats.slice(0,5)];
  return [['all','All'],['taste','For you'],...cats.map(k=>[k,chipName(k)])];
}
// A category that folds into another filter: its cards show under that filter but keep their own label.
const FOLD={beach:'outdoors'};
// Your categories first, ranked by how much you've filled in (names typed in that Taste Profile section,
// sports teams ticked), then by what you've saved; a walkthrough bucket you picked counts as 1.
// Everything you haven't touched follows in Harlan's order (Dec 4, 2026). Holidays only shows when something is on.
function catOrder(){
  const all=Object.keys(CATS), score={};
  const bump=(k,n)=>(BUCKET_CATS[k]||[]).forEach(c=>{c=FOLD[c]||c; score[c]=(score[c]||0)+n});
  const picked=tprof('activities').interests;
  if(Array.isArray(picked)) picked.forEach(b=>bump(b,1));
  PKINDS.forEach(k=>{if(!hasTyped(k)) return; const p=tprof(k), fr=p.from||{};
    const n=k==='sports'?(p.teams||[]).length:[...(p.likes||[]),...(k==='activities'?(p.tries||[]):[])].filter(x=>fr[String(x).toLowerCase()]!=='guess').length;
    bump(k,10*n)});
  try{signalList().forEach(x=>{let c=x.cat==='market'?'museum':x.cat; c=FOLD[c]||c; if(c&&x.hearts.has(me)) score[c]=(score[c]||0)+(x.booked?3:1)})}catch(_){}
  const mine=all.filter(k=>score[k]>0).sort((a,b)=>score[b]-score[a]||all.indexOf(a)-all.indexOf(b));
  return [...mine,...all.filter(k=>!(score[k]>0))];
}
function filterLabel(){
  const bits=[], cats=catKeys();
  if(sel.has('taste')) bits.push('For you'+(tasteF?' · '+({both:'Both of you',h:NM.h,e:NM.e})[tasteF]:''));
  if(cats.length) bits.push(cats.map(k=>chipName(k)+(k==='sports'&&teamF?' · '+TEAMS[teamF].short:'')).join(' + '));
  MODS.forEach(m=>{if(sel.has(m))bits.push(m==='valley'?'Valley':'Midweek')});
  return bits.length?bits.join(' · '):'All';
}
function modsOK(e){return !(sel.has('valley')&&!e.valley)&&!(sel.has('midweek')&&!midweek(e))}
function tasteFor(e,k){const h=!!e.match,m=!!e.ematch;return k==='both'?h&&m:k==='h'?h:k==='e'?m:h||m}
function renderChips(){
  const fs=filters(), on=k=>k==='all'?isAll():sel.has(k);
  // Movies only lives in the 2-week window, so its chip hides on Further out.
  const hideHere=k=>tab==='later'&&k==='film';
  const show=f=>`<button type="button" class="chip" data-f="${f[0]}" aria-pressed="${on(f[0])}">${f[0]==='all'?'':SVG(chipIcon(f[0]),16)}<span>${esc(f[1])}</span></button>`;
  const tog=(k,l)=>`<button type="button" class="chip tg" data-f="${k}" aria-pressed="${sel.has(k)}"><span class="ck" aria-hidden="true">${sel.has(k)?'✓':''}</span><span>${l}</span></button>`;
  const inRow=ROW.map(k=>fs.find(f=>f[0]===k)).filter(f=>f&&!hideHere(f[0])), more=fs.filter(f=>!ROW.includes(f[0])&&!hideHere(f[0]));
  // Categories picked from More take over the More chip, so they never show twice.
  const mo=catKeys().filter(k=>!ROW.includes(k));
  const moreBtn=`<button type="button" class="chip morebtn" id="morebtn" aria-haspopup="dialog" aria-pressed="${mo.length>0}">${mo.length?SVG(chipIcon(mo[0]),16)+`<span>${esc(chipName(mo[0]))}${mo.length>1?` +${mo.length-1}`:''}</span>`:'<span>More</span>'} ▾</button>`;
  $('chips').innerHTML=inRow.map(show).join('')+moreBtn+`<span class="sep" aria-hidden="true"></span>`+
    (GUEST()?'':tog('valley','Valley'))+(sel.has('midweek')?tog('midweek','Midweek'):''); // Valley is an LA idea
  $('mfgrid').innerHTML=`<h3 class="mfh">Show</h3><div class="mfrow">${more.map(show).join('')}</div><h3 class="mfh">Narrow</h3><div class="mfrow">${tog('midweek','Midweek')}</div><p class="muted small mfn">Midweek keeps Monday to Thursday, on top of whatever you’re showing.</p>`;
  renderTray();
}
// Trays hang under the row, each with a pointer to its chip: whose taste for For you, which team for Sports.
function renderTray(){
  const box=$('tray'), parts=[];
  if(sel.has('taste')&&!solo()){
    const today=todayISO(), pool=(tab==='later'?LATER.filter(e=>(e.end||e.date)>=today):EVENTS.filter(e=>upcoming(e,today))).filter(e=>!gone(e)&&modsOK(e));
    const n=k=>pool.filter(e=>tasteFor(e,k)).length;
        const seg=solo()?[]:[['','Either of you',''],['both',bothTag(),'eh'],['h',IN.h,'h'],['e',IN.e,'e']];
    parts.push(['taste',`<span class="trl">Matches for</span><div class="seg" role="group" aria-label="Whose taste">${seg.map(([k,l,c])=>{const c0=n(k);
      const lab=c?`<span class="pb ${c}">${l}</span><span class="full">${esc(({both:'Both',h:NM.h,e:NM.e})[k])}</span>`:esc(l);
      return `<button type="button" data-taste="${k}" aria-pressed="${tasteF===k}"${c0||tasteF===k||!k?'':' disabled'}>${lab}<span class="n">${c0}</span></button>`}).join('')}</div>`]);
  }
  if(sel.has('sports')){
    const teams=TEAM_ORDER.filter(k=>GAMES.some(g=>g.team===k));
    parts.push(['sports',`<span class="trl">Team</span><div class="seg" role="group" aria-label="Team">${[['','All teams'],...teams.map(k=>[k,TEAMS[k].short])].map(([k,l])=>`<button type="button" data-team="${k}" aria-pressed="${teamF===k}">${k?`<i class="tdot" style="background:${TEAMS[k].bg}"></i>`:''}${esc(l)}</button>`).join('')}</div>`]);
  }
  box.innerHTML=parts.map(([k,h])=>`<div class="tray" data-for="${k}">${h}</div>`).join('');
  box.hidden=!parts.length; placeCaret();
}
function placeCaret(){
  $('tray').querySelectorAll('.tray').forEach(tr=>{
    const c=$('chips').querySelector(`.chip[data-f="${tr.dataset.for}"]`); if(!c) return;
    const x=c.getBoundingClientRect(), t=tr.getBoundingClientRect();
    tr.style.setProperty('--caret',Math.max(14,Math.min(t.width-28,x.left-t.left+x.width/2-7))+'px');
  });
}
// Whose taste: one choice at a time, like any segmented control. EH! is its own option for "both of you",
// so H and E are never on together. Tapping the option that's already on does nothing.
function pickTaste(k){tasteF=['both','h','e'].includes(k)?k:''}
function matches(e){
  if(gone(e)) return false;
  if(isAll()) return true;
  if(sel.has('taste')&&!tasteFor(e,tasteF)) return false;
  if(!modsOK(e)) return false;
  const cats=catKeys();
  if(!cats.length) return true;
  return cats.some(k=>k==='sports'&&teamF?e.cat==='sports'&&new RegExp('\\b'+TEAMS[teamF].short+'\\b','i').test(e.title):e.cat===k||FOLD[e.cat]===k);
}
function gameMatches(g){
  if(gone(g)) return false;
  if(isAll()) return true;
  if(sel.has('taste')||sel.has('valley')) return false;
  if(sel.has('midweek')){const d=dt(g.date).getDay();if(d<1||d>4) return false}
  const cats=catKeys();
  if(!cats.length) return true;
  return cats.includes('sports')&&(!teamF||g.team===teamF);
}

// ---------- Search ----------
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function lev(a,b){
  if(a===b) return 0; const m=a.length,n=b.length; if(!m) return n; if(!n) return m;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}
  return prev[n];
}
function haystack(e){
  if(!e._hay){
    const team=e.team&&TEAMS[e.team];
    const title=e.title||(team?`${team.name} ${team.short} vs ${e.opp}`:'');
    const text=norm([title,e.venue,e.hood,CATS[e.cat],e.cat,team?'sports hockey basketball soccer baseball game':'',e.why,e.note,e.when,e.dir,e.cast,e.genre,e.kind==='film'?'movie film cinema showtimes':'',e.match&&e.match.why,e.ematch&&e.ematch.why,e.match&&'harlan',e.ematch&&'emily',e.reddit?'reddit '+e.reddit:'',e.mon,e.date&&MONTHS[+e.date.slice(5,7)-1]].join(' '));
    e._hay={text,words:[...new Set(text.split(' '))],title:norm(title+' '+(e.venue||''))};
  }
  return e._hay;
}
// Every word must match (exact, prefix, or a near-miss spelling).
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
  const now=hits(EVENTS.filter(e=>upcoming(e,today)&&!isHidden(e))), later=hits(LATER.filter(e=>(e.end||e.date)>=today&&!isHidden(e)));
  const games=hits(GAMES.filter(g=>g.date>=today&&!isHidden(g))).sort((a,b)=>a.date<b.date?-1:1);
  const films=hits(FILMS.filter(f=>!isHidden(f)&&showsOf(f).length)).filter(f=>{const k=(f.short||f.title).toLowerCase();return !now.some(e=>(e.title||'').toLowerCase().includes(k))});
  const n=now.length+later.length+games.length+films.length;
  setStatus(n?`${n} match${n===1?'':'es'} for “${esc(query)}” across all dates`:'','Clear search');
  $('view-search').innerHTML=n?`
    ${now.length?`<section class="sres"><h2>Next 2 weeks</h2><div class="grid">${now.map(e=>card(e,'s')).join('')}</div></section>`:''}
    ${films.length?`<section class="sres"><h2>At the movies</h2><div class="fpicks">${films.map(f=>filmPick(f,-1)).join('')}</div></section>`:''}
    ${later.length?`<section class="sres"><h2>Further out</h2><div class="grid">${later.map(e=>card(e,'s')).join('')}</div></section>`:''}
    ${games.length?`<section class="sres"><h2>Home games</h2><ul class="glist solo">${games.slice(0,60).map(g=>gameRow(g,'s')).join('')}</ul>${games.length>60?`<p class="note">Showing the first 60. Add a team or opponent to narrow it.</p>`:''}</section>`:''}`
    :`<div class="empty"><div class="eico">⌕</div><h3>Nothing matches “${esc(query)}”</h3><p>Try a team, artist, venue or neighborhood, like “Kings”, “Wiltern” or “comedy”.</p></div>`;
}
function setStatus(html,btn='Show all'){$('status').hidden=!html;$('status-text').innerHTML=html||'';$('status-clear').textContent=btn}

// ---------- Games ----------
// Rows (games, films at a theater) get the same plan actions as cards, in a compact line:
// Calendar, Share and Booked?. Any card can be booked, free or not: it means you intend to go (Harlan, Nov 29, 2026).
const rowActs=e=>`<div class="acts lite racts"><button type="button" class="act ic" data-act="cal" data-id="${esc(e.id)}" aria-label="Add to calendar" title="Add to calendar">${I.cal}<span>Calendar</span></button><button type="button" class="act ic" data-act="share" data-id="${esc(e.id)}" aria-label="Share" title="Share">${I.share}<span>Share</span></button>${bookBtn(e)}</div>`;
function gameRow(g,ctx){
  const d=dt(g.date), t=TEAMS[g.team]||{short:g.team}, we=[0,5,6].includes(d.getDay());
  return `<li class="grow${we?' we':''}${g.note?' star':''}" data-ev="${esc(g.id)}">
    <div class="gd"><b>${DOW[d.getDay()]} ${MONTHS[d.getMonth()].slice(0,3).toUpperCase()} ${d.getDate()}</b><span>${esc(g.time||'TBD')}</span></div>
    <div class="gm">
      <div class="go2">${ctx?`<span class="gt">${esc(t.short)}</span> `:''}${g.away?'at':'vs.'} ${esc(g.opp)}${g.note?' <span class="star-i" title="Top pick">★</span>':''}${g.booknow?' <span class="badge book">Book now</span>':''} ${planSlot(g.id)}</div>
      ${g.note?`<div class="gn">${esc(g.note)}</div>`:''}
      ${ctx&&g.venue?`<div class="gv">${esc(g.venue)}</div>`:''}
      <a class="gtix2" href="${safeUrl(g.url||TEAMS_URL[g.team])}" target="_blank" rel="noopener noreferrer">${g.booknow?'Book now':'Tickets'} →</a>
      ${rowActs(g)}
    </div>
    <a class="gtix" href="${safeUrl(g.url||TEAMS_URL[g.team])}" target="_blank" rel="noopener noreferrer" aria-label="Tickets: ${esc(t.short)} vs ${esc(g.opp)}">Tickets</a>
    <span class="gside">${heart(g,'g'+(ctx||''))}${nope(g)}</span>
  </li>`;
}
const OPEN=new Set();
document.addEventListener('toggle',ev=>{const d=ev.target;if(d.matches&&d.matches('details[data-key]')){d.open?OPEN.add(d.dataset.key):OPEN.delete(d.dataset.key)}},true);
function teamBlocks(games,label){
  const by={};
  games.forEach(g=>{(by[g.team]=by[g.team]||[]).push(g)});
  return TEAM_ORDER.filter(k=>by[k]).map(k=>{
    const list=by[k].sort((a,b)=>a.date<b.date?-1:1), t=TEAMS[k];
    const stars=list.filter(g=>g.note).length, liked=list.filter(g=>inPlans(g.id)).length;
    const wkd=list.filter(g=>[0,5,6].includes(dt(g.date).getDay())).length;
    const key=k+'|'+label;
    const open=OPEN.has(key)||(sel.has('sports')&&(teamF===k||list.length<=3));
    return `<details class="team" data-key="${esc(key)}"${open?' open':''}>
      <summary><span class="tlogo" style="background:${t.bg}" aria-hidden="true">${esc(t.ab)}</span><span class="tn"><b>${esc(t.name)}</b> · ${list.length} home game${list.length===1?'':'s'} ${esc(label)}<span class="tsub">${wkd?`${wkd} on weekends`:'All midweek'}${stars?` · ★ ${stars} top pick${stars===1?'':'s'}`:''}${liked?` · ♥ ${liked} saved`:''}</span><span class="tdates">${list.map(g=>{const d=dt(g.date),we=[0,5,6].includes(d.getDay());return `<i class="${we?'we':''}${g.note?' st':''}">${esc(dayLabel(d))}</i>`}).join('')}</span></span></summary>
      ${(DATA.teamNotes||{})[k]?`<p class="tnote">${esc(DATA.teamNotes[k])}</p>`:''}
      <ul class="glist">${list.map(g=>gameRow(g)).join('')}</ul>
    </details>`;
  }).join('');
}

// ---------- Movies: the picks for you two first, then everything by theater ----------
// Showtimes come from each theater's own page on refresh days (Mon and Thu). Chains and Laemmle
// load their times live, so those rows say what's playing and link out ("Times →") instead.
let MOV={theaters:[],films:[],shows:[]}, FILMS=[];
// Your theaters: each person picks up to 3 in the app. Saved on this device only (no account needed).
const LST='la-theaters', MAXTH=3;
let myTh=[], thSkip=store.get(LST+'-skip')==='1', thEdit=false, thDraft=null, thAll=false;
try{const v=JSON.parse(store.get(LST)||'[]');if(Array.isArray(v))myTh=v.filter(x=>typeof x==='string').slice(0,MAXTH)}catch(_){}
const THEATERS=new Map();
const FPOST=['linear-gradient(160deg,#2a0b10 0%,#b8323c 100%)','linear-gradient(160deg,#0d1b2a 0%,#3a6ea5 100%)','linear-gradient(160deg,#241c03 0%,#c9a227 100%)','linear-gradient(160deg,#0f241b 0%,#3f8f6b 100%)','linear-gradient(160deg,#21103a 0%,#8e5bd6 100%)'];
const hashN=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const tmdbImg=(p,w=342)=>/^\/[A-Za-z0-9_-]+\.(jpg|png)$/.test(p||'')?`https://image.tmdb.org/t/p/w${w}${p}`:'';
const wkend=iso=>[0,5,6].includes(dt(iso).getDay());
const sday=iso=>dayLabel(dt(iso));
// A poster: the real one from TMDB when the data has it, otherwise a typeset title card.
function filmPoster(f,cls){
  const img=tmdbImg(f.poster);
  return `<div class="${cls}" style="background:${FPOST[hashN(f.fid)%FPOST.length]}" aria-hidden="true">${img?`<img src="${img}" alt="" loading="lazy" decoding="async">`:`<svg class="pw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${ICONS.film}</svg><span class="pt">${esc(f.title)}</span>${f.year?`<span class="py">${esc(f.year)}</span>`:''}`}${f.fmt?`<span class="pf">${esc(f.fmt)}</span>`:''}</div>`;
}
const showsOf=f=>{const t=todayISO();return MOV.shows.filter(x=>x.film===f.fid&&THEATERS.has(x.th)&&(!x.date||x.date>=t))};
function groupByTheater(shows){
  const m=new Map(); shows.forEach(x=>{if(!m.has(x.th))m.set(x.th,[]);m.get(x.th).push(x)});
  return MOV.theaters.filter(t=>m.has(t.id)).map(t=>[t,m.get(t.id)]);
}
// Showtime chips, soonest first. Weekend days are dark like the game dates; sold-out ones are struck through.
function timeChips(items,t,max,avail){
  let chips=[];
  items.filter(x=>x.date).sort((a,b)=>a.date<b.date?-1:1).forEach(x=>(x.times&&x.times.length?x.times:['']).forEach(tm=>chips.push({x,tm,sold:(x.sold||[]).includes(tm)})));
  if(avail&&chips.some(c=>!c.sold)) chips=chips.filter(c=>!c.sold);
  const out=`<a class="tchip out" href="${safeUrl((items.find(x=>x.url)||{}).url||t.url)}" target="_blank" rel="noopener noreferrer">${chips.length?'All times':'Playing this week · Times'} →</a>`;
  if(!chips.length) return out;
  const shown=chips.slice(0,max), more=chips.length-shown.length;
  return shown.map(c=>`<a class="tchip${wkend(c.x.date)?' we':''}${c.sold?' sold':''}${c.x.tag?' sp':''}" href="${safeUrl(c.x.url||t.url)}" target="_blank" rel="noopener noreferrer"${c.x.note?` title="${esc(c.x.note)}"`:''}><b>${sday(c.x.date)}</b>${c.tm?' · '+esc(c.tm):''}${c.x.tag?` <i>${esc(c.x.tag)}</i>`:''}${c.sold?'<span class="vh"> (sold out)</span>':''}</a>`).join('')+(more?`<a class="tchip out" href="${safeUrl(t.url)}" target="_blank" rel="noopener noreferrer">+${more} more →</a>`:'');
}
function showNotes(items){
  const n=[...new Set(items.filter(x=>x.note).map(x=>x.note))];
  const sold=items.filter(x=>x.date&&(x.sold||[]).length).sort((a,b)=>a.date<b.date?-1:1).map(x=>sday(x.date)+((x.times||[]).length>1?' '+x.sold.join(', '):''));
  if(sold.length) n.push(`Sold out online: ${sold.join(' · ')}.`);
  return n;
}
function tasteOK(e){
  const h=!!e.match, m=!!e.ematch;
  return tasteF==='both'?h&&m:tasteF==='h'?h:tasteF==='e'?m:h||m;
}
// A film runs across many days, so its date line is the range it plays (a single date only for
// something special, like a premiere, which comes in as its own event card).
function filmWhen(f){
  const ds=showsOf(f).map(x=>x.date).filter(Boolean).sort(), a=ds[0], b=ds[ds.length-1]||MOV.through;
  if(!a) return MOV.through?`Playing through ${dayLabel(dt(MOV.through))}`:'Playing this week';
  return b&&b>a?`Playing ${dayLabel(dt(a))} – ${dayLabel(dt(b))}`:`Playing ${dayLabel(dt(a))}`;
}
function filmPick(f,i){
  const tb=tasteBadge(f), ths=groupByTheater(showsOf(f)).sort((a,b)=>(myTh.includes(b[0].id)?1:0)-(myTh.includes(a[0].id)?1:0));
  const rows=[];
  if(f.match&&f.match.why) rows.push(`<span><b class="h">🎬 ${solo()?'':IN.h+' · '+esc(NM.h)+' · '}${likeLabel(f.match,f)}</b>${f.why?'':' '+esc(f.match.why)}</span>${because(f.match)}`);
  if(f.ematch&&f.ematch.why) rows.push(`<span><b class="e">🎬 ${IN.e} · ${esc(NM.e)} · ${likeLabel(f.ematch,f)}</b>${f.why?'':' '+esc(f.ematch.why)}</span>${because(f.ematch)}`);
  return `<article class="fpick" data-ev="${esc(f.id)}" id="ev-${esc(f.id)}-m">
    ${filmPoster(f,'fpost')}
    <div class="fpb">
      <div class="eyebrow">${i<0?`<span class="cat">${catIcon('film')}Movies</span>`:`<span class="tp">★ Movie pick #${i+1}</span>`}${f.tag?` · ${esc(f.tag)}`:''}</div>
      <div class="when">${esc(filmWhen(f))} ${whenSlot(f.id)}</div>
      <h3>${esc(f.title)}</h3>
      <div class="meta">${[f.year,f.dir&&'Dir. '+f.dir,f.runtime,f.rating].filter(Boolean).map(esc).join(' · ')}</div>
      ${filmLinks(f)}
      <div class="badges">${planSlot(f.id)}${tb?`<span class="badge ${tb[0]}">${esc(tb[1])}</span>`:''}</div>
    </div>
    <div class="fwb">
      ${f.why?`<p class="fwhy">${esc(f.why)}</p>`:''}
      ${rows.length?`<div class="match fm">${rows.join('')}</div>`:''}
      ${rowActs(f)}
    </div>
    <ul class="where">${(()=>{
      // Theaters with times get their own row. The rest share one line of links, nearest first.
      const live=ths.filter(([,it])=>it.some(x=>x.date)), rest=ths.filter(([,it])=>!it.some(x=>x.date));
      return live.map(([t,items])=>`<li${myTh.includes(t.id)?' class="yours"':''}><div class="wt"><b>${esc(t.name)}</b>${myTh.includes(t.id)?'<em class="ytag">Your theater</em>':''}<span>${esc(t.hood||'')}${t.drive?` · ${esc(t.drive)} drive`:''}</span></div><div class="tchips">${timeChips(items,t,4,true)}</div>${showNotes(items).map(n=>`<p class="snote">${esc(n)}</p>`).join('')}</li>`).join('')+(rest.length?`<li><div class="wt"><b>${live.length?'Also playing this week':'Playing this week'}</b><span>times on each theater’s site</span></div><div class="tchips">${rest.map(([t])=>`<a class="tchip out${myTh.includes(t.id)?' yours':''}" href="${safeUrl(t.url)}" target="_blank" rel="noopener noreferrer">${esc(t.short||t.name)}${t.drive?` <small>${esc(t.drive)}</small>`:''} →</a>`).join('')}</div></li>`:'');
    })()}</ul>
    ${nope(f)}${heart(f,'m')}
  </article>`;
}
function theaterBlock(t,films){
  const key='th|'+t.id, n=films.length;
  const dated=films.some(([,it])=>it.some(x=>x.date));
  return `<details class="team theater" data-key="${esc(key)}"${OPEN.has(key)?' open':''}>
    <summary><span class="tlogo" style="background:${t.bg||POSTER.film}" aria-hidden="true">${esc(t.ab||'')}</span><span class="tn"><b>${esc(t.name)}</b>${t.valley?' <span class="vl">Valley</span>':''}<span class="tsub">${[t.hood,t.drive&&t.drive+' drive',`${n} film${n===1?'':'s'}`].filter(Boolean).map(esc).join(' · ')}</span>${t.note?`<span class="tsub thn">${esc(t.note)}</span>`:''}</span></summary>
    <ul class="flist">${films.map(([f,items])=>`<li class="frow${f.pick?' star':''}" data-ev="${esc(f.id)}">
      <div class="fr1"><b>${esc(f.title)}</b>${f.pick?' <span class="star-i" title="Movie pick">★</span>':''}${(f.match||f.ematch)&&tasteBadge(f)?` <span class="badge ${tasteBadge(f)[0]}">${esc(tasteBadge(f)[1])}</span>`:''} <span class="fm2">${[f.year,f.runtime,f.rating,[...new Set(items.map(x=>x.fmt).filter(Boolean))].join('/')].filter(Boolean).map(esc).join(' · ')}</span> ${planSlot(f.id)}</div>
      ${filmLinks(f,'sm')}
      ${items.some(x=>x.date)?`<div class="tchips">${timeChips(items,t,8,true)}</div>`:''}
      ${showNotes(items).map(x=>`<p class="snote">${esc(x)}</p>`).join('')}
      ${rowActs(f)}
      ${heart(f,'th-'+t.id)}${nope(f)}
    </li>`).join('')}</ul>
    <a class="thlink" href="${safeUrl(t.url)}" target="_blank" rel="noopener noreferrer">${dated?'Full schedule':'Showtimes'} on ${esc(t.site||t.name)} →</a>
  </details>`;
}
// Pick your theaters: up to 3. The picks stay (they're the best of the week), but your theaters
// come first in every "where" list, and the by-theater section shows only yours.
function theaterSetup(){
  const d=thDraft||(thDraft=new Set(myTh)), n=d.size;
  return `<section class="thsetup" aria-labelledby="thsetup-h">
    <h3 id="thsetup-h">Pick your theaters</h3>
    <p>Choose up to ${MAXTH} you’d actually go to. Showtimes focus on them, and your picks list them first. Saved on this device.</p>
    <div class="thgrid">${MOV.theaters.map(t=>{const on=d.has(t.id);return `<button type="button" class="thopt" data-thpick="${esc(t.id)}" aria-pressed="${on}">
      <span class="tlogo" style="background:${t.bg||POSTER.film}" aria-hidden="true">${esc(t.ab||'')}</span>
      <span class="tot"><b>${esc(t.name)}</b>${t.valley?' <span class="vl">Valley</span>':''}<small>${[t.hood,t.drive&&t.drive+' drive'].filter(Boolean).map(esc).join(' · ')}</small>${t.note?`<small class="tnn">${esc(t.note)}</small>`:''}</span>
      <i class="ck" aria-hidden="true">✓</i></button>`}).join('')}</div>
    <div class="ebtns"><button type="button" class="pbtn" data-thsave${n?'':' disabled'}>${n?`Save ${n} theater${n===1?'':'s'}`:'Pick at least one'}</button><button type="button" class="pbtn ghost" data-thskip>${myTh.length?'Cancel':'Skip, show all'}</button></div>
  </section>`;
}
function moviesRerender(focusSel){const y=scrollY;renderMovies();window.scrollTo({top:y});syncHearts();if(focusSel){const el=document.querySelector(focusSel);if(el)el.focus({preventScroll:true})}}
document.addEventListener('click',ev=>{
  const pk=ev.target.closest('[data-thpick]');
  if(pk){const id=pk.dataset.thpick, d=thDraft||(thDraft=new Set(myTh));
    if(d.has(id)) d.delete(id); else if(d.size>=MAXTH){toast(`Up to ${MAXTH}. Unpick one first.`);return} else d.add(id);
    moviesRerender(`[data-thpick="${CSS.escape(id)}"]`);return}
  if(ev.target.closest('[data-thsave]')){
    myTh=MOV.theaters.map(t=>t.id).filter(id=>thDraft&&thDraft.has(id)); store.set(LST,JSON.stringify(myTh));
    setProfile('movies',{theaters:myTh.map(id=>(THEATERS.get(id)||{}).name||id)});
    thEdit=false; thDraft=null; thAll=false; OPEN.add('movies'); moviesRerender();
    const h=document.querySelector('details.movies .hg'); if(h) scrollToEl(h);
    toast(`Saved. Showing your ${myTh.length} theater${myTh.length===1?'':'s'}.`); return}
  if(ev.target.closest('[data-thskip]')){
    if(!myTh.length){thSkip=true;store.set(LST+'-skip','1')}
    thEdit=false; thDraft=null; moviesRerender(); return}
  if(ev.target.closest('[data-thedit]')){thEdit=true;thDraft=new Set(myTh);OPEN.add('movies');moviesRerender('[data-thpick]');return}
  if(ev.target.closest('[data-thall]')){thAll=!thAll;moviesRerender('[data-thall]');return}
});
// The group sits under the curated picks. "All" shows everything; "Movies" opens it;
// "For you" shows just the films that match your taste. Other filters hide it.
function renderMovies(){
  const box=$('movies');
  const onlyTaste=sel.has('taste')&&!sel.has('valley')&&!sel.has('midweek')&&!catKeys().length;
  const live=FILMS.filter(f=>!gone(f)&&showsOf(f).length);
  let picks=live.filter(f=>f.pick&&!wentTo(f)).sort((a,b)=>a.pick-b.pick).slice(0,3);
  if(onlyTaste) picks=live.filter(f=>tasteOK(f)&&!wentTo(f)).sort((a,b)=>(a.pick||9)-(b.pick||9)).slice(0,3);
  if(!FILMS.length||!(sel.has('film')||onlyTaste)||(onlyTaste&&!picks.length)||!live.length){box.hidden=true;box.innerHTML='';return}
  myTh=myTh.filter(id=>THEATERS.has(id));
  const allThs=MOV.theaters.map(t=>[t,live.map(f=>[f,showsOf(f).filter(x=>x.th===t.id)]).filter(x=>x[1].length)]).filter(x=>x[1].length);
  const mineThs=myTh.map(id=>allThs.find(([t])=>t.id===id)).filter(Boolean);
  const ths=myTh.length&&!thAll?mineThs:allThs;
  const setup=thEdit||(!myTh.length&&!thSkip);
  const open=OPEN.has('movies')||sel.has('film')||onlyTaste||thEdit;
  const nMine=new Set(mineThs.flatMap(([,fs])=>fs.map(([f])=>f.id))).size;
  const thru=MOV.through?(d=>`${DOWL[d.getDay()]} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}`)(dt(MOV.through)):'';
  box.hidden=false;
  box.innerHTML=`<details class="movies" data-key="movies"${open?' open':''}>
    <summary>
      <span class="mlogo" aria-hidden="true">${SVG(ICONS.film,26)}</span>
      <span class="tn"><b>At the movies</b>
        <span class="tsub">${onlyTaste?'':myTh.length?`${nMine} films at your ${myTh.length} theater${myTh.length===1?'':'s'} · `:`${live.length} films at ${allThs.length} theaters · `}${picks.length} pick${picks.length===1?'':'s'} for you two${thru?`<span class="thru"> · showtimes through ${esc(thru)}</span>`:''}</span>
        <span class="mstrip">${picks.map(f=>`<i>★ ${esc(f.short||f.title)}</i>`).join('')}</span>
      </span>
    </summary>
    <div class="mbody">
      ${setup&&!onlyTaste?theaterSetup():''}
      ${!setup&&myTh.length&&!onlyTaste?`<div class="ymine"><span>Your theaters</span>${mineThs.map(([t])=>`<i>${esc(t.short||t.name)}</i>`).join('')}<button type="button" class="linkbtn" data-thedit>Change</button></div>`:''}
      ${!setup&&!myTh.length&&thSkip&&!onlyTaste?`<p class="ymine"><span>Showing every theater.</span><button type="button" class="linkbtn" data-thedit>Pick your theaters</button></p>`:''}
      ${onlyTaste?'':tasteRow()}
      <h3 class="hg">Picks for you two</h3>
      <div class="fpicks">${picks.map(filmPick).join('')}</div>
      ${onlyTaste?'':`<h3 class="hg">${myTh.length&&!thAll?'Playing at your theaters':'Everything playing, by theater'}</h3><div class="teams">${ths.map(([t,f])=>theaterBlock(t,f)).join('')}</div>
        ${myTh.length?`<button type="button" class="pbtn ghost wide thall" data-thall>${thAll?'Show only your theaters':`Show all ${allThs.length} theaters`}</button>`:''}`}
      ${MOV.note?`<p class="mnote">${esc(MOV.note)}</p>`:''}
    </div>
  </details>`;
}

// Main feed: one top movie, tucked into its best day just above that day's games. The full group lives under the Movies filter.
// Movie picks in the main feed. A pick with its own event card (a special screening) is already in the feed.
// The best pick with a dated, open showtime sits on that day. Picks whose theaters don't publish readable
// times (chains, Laemmle) go in "Anytime this week" (up to 2) instead of on a made-up day.
function topMovies(keys){
  const live=FILMS.filter(f=>!gone(f)&&showsOf(f).length);
  const today=todayISO(), inFeed=x=>{const k=(x.short||x.title).toLowerCase();return EVENTS.some(e=>upcoming(e,today)&&!gone(e)&&(e.title||'').toLowerCase().includes(k))};
  const picks=live.filter(x=>x.pick&&!inFeed(x)&&!wentTo(x)).sort((a,b)=>a.pick-b.pick);
  if(!picks.length||!keys.length) return {dated:null,anytime:[]};
  const built=picks.map((f,i)=>topMovie(keys,f,live.length,i===0));
  return {dated:built.find(m=>m.day)||null,anytime:built.filter(m=>!m.day).slice(0,2)};
}
// Label rule (Harlan, Dec 3, 2026): "pick" means the top 8 only. The best-ranked film shown in the feed is
// "Movie of the week"; any other film row there reads "Also worth seeing". The best-ranked one always shows
// (dated, or first in "Anytime this week").
function topMovie(keys,f,n,lead){
  const ks=new Set(keys), ok=[];
  showsOf(f).forEach(x=>{if(!x.date||!ks.has(x.date)) return; const t=THEATERS.get(x.th); if(!t) return;
    const open=(x.times&&x.times.length?x.times:['']).filter(tm=>!(x.sold||[]).includes(tm)); if(open.length) ok.push({x,t,tm:open[0]})});
  ok.sort((a,b)=>(wkend(a.x.date)?0:1)-(wkend(b.x.date)?0:1)||(myTh.includes(a.t.id)?0:1)-(myTh.includes(b.t.id)?0:1)||(a.x.date<b.x.date?-1:a.x.date>b.x.date?1:0));
  const best=ok[0];
  const day=best?best.x.date:null;
  const nth=groupByTheater(showsOf(f)).length;
  const when=best?`${(d=>`${DOW[d.getDay()]} ${MONTHS[d.getMonth()].slice(0,3).toUpperCase()} ${d.getDate()}`)(dt(best.x.date))}${best.tm?' · '+best.tm:''} · ${best.t.short||best.t.name}${best.x.fmt?' · '+best.x.fmt:''}${best.x.tag?' · '+best.x.tag:''}`:`Playing this week at ${nth} theater${nth===1?'':'s'}`;
  const key='mtop-'+f.id;
  return {day,html:`<details class="movies mtop" data-key="${esc(key)}"${OPEN.has(key)?' open':''}>
    <summary>
      <span class="mlogo" aria-hidden="true">${SVG(ICONS.film,24)}</span>
      <span class="tn"><span class="mey">🎬 ${lead?'Movie of the week':'Also worth seeing'}${tasteBadge(f)?` <span class="badge ${tasteBadge(f)[0]}">${esc(tasteBadge(f)[1])}</span>`:''}</span><b>${esc(f.title)}</b>
        <span class="tsub">${esc(when)}</span>
        ${f.why?`<span class="mwhy">${esc(f.why)}</span>`:''}
      </span>
    </summary>
    <div class="mbody">
      <div class="fpicks">${filmPick(f,0)}</div>
      <button type="button" class="pbtn ghost wide" data-allfilms>See all ${n} films and showtimes</button>
    </div>
  </details>`};
}

// Trailer and IMDb for a film. Trailer only appears when we have a confirmed YouTube id (studio or
// distributor channel), and it always plays in the in-app player. No id, no Trailer button: it never
// sends you off-site. IMDb uses exact title ids (tt…) only, never a search.
const okTT=f=>/^tt\d{7,9}$/.test(f.imdb||''), okYT=f=>/^[\w-]{11}$/.test(f.yt||'');
function filmLinks(f,cls){
  const tt=okTT(f), yt=okYT(f); if(!tt&&!yt) return '';
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  const tr=yt?`<button type="button" class="flk tr" data-trailer="${esc(f.yt)}" data-ttl="${esc(f.title)}">${play}Trailer</button>`:'';
  const im=tt?`<a class="flk im" href="https://www.imdb.com/title/${esc(f.imdb)}/" target="_blank" rel="noopener noreferrer" aria-label="${esc(f.title)} on IMDb"><b>IMDb</b></a>`:'';
  return `<span class="flinks${cls?' '+cls:''}">${tr}${im}</span>`;
}
// The film behind any movie card: the film itself, a film event that names it, or one whose title contains it.
function filmFor(e){
  if(!e) return null;
  if(e.kind==='film'||e.imdb||e.yt) return e;
  if(e.cat!=='film'||typeof FILMS==='undefined') return null;
  const t=(e.title||'').toLowerCase();
  return FILMS.find(f=>e.film&&(f.fid===e.film||f.id===e.film))||FILMS.find(f=>t.includes((f.short||f.title||'').toLowerCase()))||null;
}
const evLinks=(e,cls)=>{const f=filmFor(e);return f?filmLinks(f,cls):''};
function openTrailer(id,title){
  let d=$('trailersheet');
  if(!d){d=document.createElement('dialog');d.className='sheet trailersheet';d.id='trailersheet';d.setAttribute('aria-label','Trailer');
    d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-close]'))d.close()});
    d.addEventListener('close',()=>{const f=d.querySelector('iframe');if(f)f.src='about:blank'});document.body.appendChild(d)}
  d.innerHTML=`<button type="button" class="close" data-close aria-label="Close">✕</button><h2>${esc(title)}</h2>
    <div class="tvid" style="background-image:url(https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg)"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title="${esc(title)} trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
    <p class="tsrc"><a href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">Open in YouTube →</a></p>`;
  d.showModal();
}
// Score view: tap a card's score to open its breakdown.
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-scfor]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  const box=$(b.dataset.scfor); if(!box) return; box.hidden=!box.hidden; b.setAttribute('aria-expanded',String(!box.hidden))},true);
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-trailer]');if(b){ev.preventDefault();openTrailer(b.dataset.trailer,b.dataset.ttl||'Trailer')}});

// ---------- Views ----------
function viewHead(){
  const upd=updatedLine();
  if(query.trim()){ $('tripband').innerHTML=''; $('vtitle').textContent='Search'; $('vsub').innerHTML=upd; return }
  $('tripband').innerHTML=tripBand()||buildingBand();
  const at=activeTrip();
  if(tab==='now'&&at){
    $('vtitle').textContent=`${placeShort(at)} · ${tripRange(at)}`;
    const n=EVENTS.filter(e=>!gone(e)&&upcoming(e,todayISO())).length;
    const of=placeName(at)==='Near you'?'where you are':esc(placeName(at));
    $('vsub').innerHTML=tripWaiting()?`${radiusLine(at)} of ${of} · finding picks now`:`${radiusLine(at)} of ${of} · ${n} picks<span class="dot u">·</span><span class="upd">${upd}</span>`;
  }else if(tab==='now'){
    $('vtitle').textContent=DATA.headline||'Next 2 weeks';
    const today=todayISO(), end=windowEnd();
    const n=EVENTS.filter(e=>!gone(e)&&upcoming(e,today)).length, g=GAMES.filter(g=>g.date>=today&&g.date<=end).length;
    const fm=FILMS.filter(f=>!gone(f)&&showsOf(f).length).length;
    $('vsub').innerHTML=`${n} picks${g?` · ${g} home games`:''}${fm?` · ${fm} films`:''}${upd?`<span class="dot u">·</span><span class="upd">${upd}</span>`:''}`;
  }else if(tab==='later'){
    $('vtitle').textContent='Further out';
    const today=todayISO(), end=windowEnd();
    const L=LATER.filter(e=>!gone(e)&&(e.end||e.date)>=today), G=GAMES.filter(g=>g.date>end);
    const last=[...L.map(e=>e.date),...G.map(g=>g.date)].sort().pop();
    const range=last?`Through ${MONTHS[+last.slice(5,7)-1]}`:'';
    $('vsub').innerHTML=`${range}${range?' · ':''}${L.length} events${G.length?` · ${G.length} home games`:''} <button type="button" class="infobtn" id="legend" aria-expanded="false" aria-controls="legend-txt">${I.info}<span class="vh">What the labels mean</span></button><span class="legend" id="legend-txt" hidden>${esc(DATA.laterIntro||'“Book now” means it’s likely to sell out. “On the radar” means it’s listed somewhere but not yet confirmed on the official page.')}</span>`;
  }else{
    $('vtitle').textContent='Saved';
    if(hasPlaces()&&savedMode==='places'){$('vsub').innerHTML=GP.length?'':'Places you’ve been meaning to go'; return}
    const it=savedItems(), c={booked:0,both:0,int:0}; it.forEach(e=>c[planState(e.id)]++);
    $('vsub').innerHTML=it.length?[c.booked&&`🎟 ${c.booked} booked`,c.both&&`♥♥ ${c.both} both in`,c.int&&`♥ ${c.int} hearted`].filter(Boolean).join(' · ')+`${session?' · shared between you two':''}`:'Your “things we want to do” list';
  }
}
function render(){
  if(LOAD!=='ready'){renderWait();return}
  refreshPicks();
  {const t=$('sc-tog'); if(t){t.hidden=!canScore(); $('sc-on').checked=scoresOn()}}
  renderChips(); renderTabs(); viewHead();
  const searching=!!query.trim();
  document.body.dataset.tab=searching?'search':tab;
  setStatus('');
  ['view-now','view-later','view-saved','view-search','view-wait'].forEach(v=>$(v).hidden=true);
  $('days').hidden=searching||tab!=='now'||tripWaiting();
  $('chips').hidden=searching||tab==='saved'; if($('chips').hidden) $('tray').hidden=true;
  if(searching){$('view-search').hidden=false;renderSearch();measureBar();return}
  if(tab!=='saved'&&!isAll()){
    const today=todayISO(), end=windowEnd();
    const gn=GAMES.filter(g=>g.date>=today&&(tab==='later'?g.date>end:g.date<=end)&&gameMatches(g)).length;
    const fn=tab==='now'&&sel.has('film')?FILMS.filter(f=>!gone(f)&&showsOf(f).length).length:0;
    const n=fn+(tab==='later'?LATER.filter(e=>(e.end||e.date)>=today&&matches(e)).length:EVENTS.filter(e=>upcoming(e,today)&&matches(e)).length)+gn;
    setStatus(`<b>${esc(filterLabel())}</b> · ${n} ${n===1?'result':'results'}${tab==='later'?' further out':' in the next 2 weeks'}`);
  }
  // Opening Saved marks household hearts as seen; their NEW tags stay until you leave Saved.
  if(tab!=='saved'){newShown.clear();savedWho='';waitOpen=false}
  if(tab==='saved'){const fresh=newItems(); fresh.forEach(e=>newShown.add(e.id)); $('view-saved').hidden=false;renderSaved();setTimeout(replayForMe,0); if(fresh.length) markSeen()}
  else if(tab==='later'){$('view-later').hidden=false;renderLater()}
  else{$('view-now').hidden=false;renderNow()}
  renderRail(); syncHearts(); measureBar();
}
function renderTabs(){
  const searching=!!query.trim();
  document.querySelectorAll('.tab').forEach(b=>{const on=!searching&&b.dataset.tab===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=(b.dataset.tab===tab)?0:-1});
  document.querySelectorAll('#tabbar a').forEach(a=>{a.dataset.tab===tab&&!searching?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  const i=searching?-1:['now','later','saved'].indexOf(tab);
  $('tabbar').style.setProperty('--i',Math.max(i,0)); $('tabbar').dataset.i=i;
  placeTabLens();
}
// Laptop: slide the lens under the selected top tab.
function placeTabLens(){
  const box=$('toptabs'), lens=box.querySelector('.tlens'), cur=box.querySelector('.tab[aria-selected="true"]');
  if(!lens) return;
  if(!cur||!box.offsetWidth){lens.style.opacity=0;return}
  lens.style.opacity=1; lens.style.width=cur.offsetWidth+'px'; lens.style.transform=`translateX(${cur.offsetLeft}px)`;
  requestAnimationFrame(()=>box.classList.add('ready'));
}
addEventListener('resize',placeTabLens);
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(placeTabLens);

// Next 2 weeks: grouped by weekend, then by day, with home games under each day.
function renderNow(){
  if(tripWaiting()){renderTripWait();return}
  renderCurated(); renderMovies();
  const today=todayISO(), end=windowEnd();
  const evs=EVENTS.filter(e=>upcoming(e,today)&&matches(e));
  const games=GAMES.filter(g=>g.date>=today&&g.date<=end&&gameMatches(g));
  // Dog events are treated like everything else (Harlan, Nov 29, 2026): no folding, no special rules.
  const days=new Map(), dayOf=k=>{if(!days.has(k))days.set(k,{e:[],g:[]});return days.get(k)};
  evs.forEach(e=>dayOf(e.iso).e.push(e));
  games.forEach(g=>dayOf(g.date).g.push(g));
  const keys=[...days.keys()].sort();
  // Which weekend section a day belongs to: the week most of its events carry, else the previous day's.
  const weekOf={}; let prev=(DATA.weeks[0]||{}).id;
  keys.forEach(k=>{const c={};days.get(k).e.forEach(e=>c[e.wk]=(c[e.wk]||0)+1);const best=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];weekOf[k]=best||prev;prev=weekOf[k]});
  // Bookable count for the link to Further out.
  const bn=bookCount();
  $('booklink').hidden=!(bn&&isAll());
  $('booklink').innerHTML=`<span class="bl-ico" aria-hidden="true">!</span><span><b>${bn} thing${bn===1?'':'s'} to book</b> before they sell out</span><span aria-hidden="true">→</span>`;
  if(!keys.length){
    $('sections').innerHTML=emptyFilter('in the next 2 weeks');
    $('days').innerHTML=''; $('extras').innerHTML=''; return;
  }
  const weeks=(DATA.weeks||[]).filter(w=>keys.some(k=>weekOf[k]===w.id));
  const tms=isAll()?topMovies(keys):{dated:null,anytime:[]}, tm=tms.dated;
  // In "All", each day shows its 3 strongest cards, then starred games and the top movie, then "+N more".
  // Filters and search still show everything.
  const cap=isAll()&&!query.trim()?3:99;
  // Top picks lead their day; then the pick score (or, on older data, a simple taste-and-logistics count).
  const score=e=>{const c=CUR.get(e.id);let n=c?1000-c.rank*10:0;
    if(scored()) return n+S(e).total;
    [e.match,e.ematch].forEach(m=>{if(m)n+=m.t==='liked'?6:3});
    if(e.find)n+=2; if(isBookNow(e))n+=2; if(e.ok)n+=1; if(e.valley)n+=1; return n};
  const anytime=tms.anytime.length?`<div class="day anytime"><h3 class="dayhead"><span>Movies, anytime this week</span><small>${tms.anytime.length===1?'no set showtime':'no set showtimes'}</small></h3>${tms.anytime.map(m=>m.html).join('')}</div>`:'';
  $('sections').innerHTML=anytime+weeks.map(w=>{
    const wk=keys.filter(k=>weekOf[k]===w.id); const n=wk.reduce((a,k)=>a+days.get(k).e.length,0), gn=wk.reduce((a,k)=>a+days.get(k).g.length,0);
    return `<section class="wk" aria-labelledby="h-${esc(w.id)}">
      <div class="wkhead"><h2 id="h-${esc(w.id)}">${esc(w.name)}</h2><span>${esc(w.range)} · ${n} pick${n===1?'':'s'}${gn?` · ${gn} game${gn===1?'':'s'}`:''}</span></div>
      ${w.note?`<p class="note">${esc(w.note)}</p>`:''}
      ${wk.map(k=>{const d=dt(k), x=days.get(k);
        const evs=x.e.map((e,i)=>[e,i]).sort((a,b)=>score(b[0])-score(a[0])||a[1]-b[1]).map(a=>a[0]);
        const shown=evs.slice(0,cap), extra=evs.slice(cap), mk='more-'+k, open=OPEN.has(mk);
        const star=cap<99?x.g.filter(g=>g.note):x.g, plain=cap<99?x.g.filter(g=>!g.note):[];
        const dname=DOWL[d.getDay()];
        return `<div class="day" id="day-${k}" data-day="${k}">
          <h3 class="dayhead"><span>${dname}, ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}</span><small>${x.e.length?`${x.e.length} pick${x.e.length===1?'':'s'}`:''}${x.e.length&&x.g.length?' · ':''}${x.g.length?`${x.g.length} home game${x.g.length===1?'':'s'}`:''}</small></h3>
          ${shown.length?`<div class="grid">${shown.map(e=>card(e)).join('')}</div>`:''}
          ${star.length?`<ul class="glist solo daygames" aria-label="Home games">${star.map(g=>gameRow(g,'d')).join('')}</ul>`:''}
          ${tm&&tm.day===k?tm.html:''}
          ${extra.length?`<div class="grid moregrid" id="${mk}"${open?'':' hidden'}>${extra.map(e=>card(e)).join('')}</div>
          <button type="button" class="dmore" data-more="${mk}" aria-expanded="${open}" aria-controls="${mk}">${open?'Show fewer':`+ ${extra.length} more on ${dname}`}</button>`:''}
          ${plain.length?`<details class="alsog" data-key="g-${k}"${OPEN.has('g-'+k)?' open':''}><summary>Also: ${plain.map(g=>`${esc((TEAMS[g.team]||{short:g.team}).short)} ${g.away?'at':'vs.'} ${esc(g.opp)}${g.time?' · '+esc(g.time):''}`).join(', ')}</summary><ul class="glist solo daygames" aria-label="Home games">${plain.map(g=>gameRow(g,'d')).join('')}</ul></details>`:''}
        </div>`}).join('')}
    </section>`;
  }).join('');
  $('days').innerHTML=keys.map(k=>{const d=dt(k);return `<a class="daypill" href="#day-${k}" data-day="${k}"><small>${DOW[d.getDay()]}</small><b>${d.getDate()}</b></a>`}).join('');
  const gt=(DATA.panels||[]).find(p=>/good to know/i.test(p.title));
  $('extras').innerHTML=(gt&&isAll()?`<details class="panel"><summary><h2>${esc(gt.title)}</h2></summary>${sanitize(gt.html)}</details>`:'')+hiddenLink();
  spy();
}
function emptyFilter(where){
  const today=todayISO();
  const elsewhere=tab==='now'?LATER.filter(e=>(e.end||e.date)>=today&&matches(e)).length+GAMES.filter(g=>g.date>windowEnd()&&gameMatches(g)).length
    :EVENTS.filter(e=>upcoming(e,today)&&matches(e)).length;
  return `<div class="empty"><div class="eico">◌</div><h3>${isAll()?`Nothing ${where} yet`:`No ${esc(filterLabel().replace(/^♪ /,'').toLowerCase())} ${where}`}</h3>
    <p>${elsewhere?`There ${elsewhere===1?'is':'are'} ${elsewhere} in ${tab==='now'?'Further out':'the next 2 weeks'}.`:'Nothing in this filter anywhere yet.'}</p>
    <div class="ebtns"><button type="button" class="pbtn" data-do="clear">Show all</button>${elsewhere?`<button type="button" class="pbtn ghost" data-do="${tab==='now'?'later':'now'}">See ${tab==='now'?'Further out':'Next 2 weeks'}</button>`:''}</div></div>`;
}
// ---------- Book now: every item links to its card on the site and to its ticket page ----------
// Items come from DATA.booknow [{id, title, when, note, tix, tixLabel}]; id is the card's id.
// Items whose card is gone (past or removed) drop out. Older data with only a "Book now" panel still shows.
// A card's full date, from its own data: "Sat Dec 5 · 8 PM", or a range "Sun Jan 10 – Tue Jan 12".
// Extra typed text (like "3 nights") is kept after it when it adds something.
function fullWhen(e,extra){
  const iso=e.iso||evISO(e), d=dt(iso), endIso=(e.end||'').slice(0,10);
  const w=endIso&&endIso>iso?`${dayLabel(d)} – ${dayLabel(dt(endIso))}`:withMonth(e.when,d);
  const x=String(extra||'').split(' · ').filter(p=>p&&!/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\d\s*(AM|PM)|time TBC/i.test(p)&&!w.includes(p));
  return [w,...x].join(' · ');
}
function bookItems(){
  if(!Array.isArray(DATA.booknow)) return null;
  const today=todayISO();
  return DATA.booknow.map(b=>({b,e:BYID.get(b.id)})).filter(({e})=>e&&(e.end||e.iso||'')>=today);
}
const bookPanel=()=>(DATA.panels||[]).find(p=>/book now/i.test(p.title));
function bookCount(){const it=bookItems();if(it) return it.length;const bp=bookPanel();return bp?(bp.html.match(/<li/gi)||[]).length:0}
function renderBookNow(){
  const it=bookItems(), bp=bookPanel(), n=bookCount();
  $('booknow').hidden=!(n&&isAll());
  if(!n) return;
  const list=it?`<ol class="bnlist">${it.map(({b,e})=>{
    const tix=b.tix||e.url, mark=e.match||e.ematch?SPARK+' ':'';
    return `<li><div class="bn-head"><b>${esc(mark+(b.title||e.title))}</b><span class="bn-when">${esc(fullWhen(e,b.when))}</span></div>
      ${b.note?`<p class="bn-note">${esc(b.note)}</p>`:''}
      <div class="bn-acts"><button type="button" class="bn-btn" data-bookjump="${esc(e.id)}">See card<span aria-hidden="true"> ↓</span></button>${tix?`<a class="bn-btn tix" href="${safeUrl(tix)}" target="_blank" rel="noopener noreferrer">${I.ticket}<span>${esc(b.tixLabel||'Tickets')}</span><span aria-hidden="true">↗</span></a>`:''}</div></li>`}).join('')}</ol>`
    :sanitize(bp.html);
  $('booknow').innerHTML=`<h2 id="h-book"><span class="bl-ico" aria-hidden="true">!</span>Book now<small>These tend to sell out</small></h2>${list}${n>3?`<button type="button" class="pbtn ghost" id="bookmore" aria-expanded="false">Show all ${n}</button>`:''}`;
  $('booknow').classList.toggle('clamp',n>3);
}
function renderLater(){
  const today=todayISO(), end=windowEnd();
  renderBookNow();
  const list=LATER.filter(e=>(e.end||e.date)>=today&&matches(e)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
  const glist=GAMES.filter(g=>g.date>end&&g.date>=today&&gameMatches(g));
  if(!list.length&&!glist.length){$('later').innerHTML=emptyFilter('further out');return}
  const groups=new Map(), ggroups=new Map();
  list.forEach(e=>{const k=e.date.slice(0,7);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e)});
  glist.forEach(g=>{const k=g.date.slice(0,7);if(!ggroups.has(k))ggroups.set(k,[]);ggroups.get(k).push(g)});
  const keys=[...new Set([...groups.keys(),...ggroups.keys()])].sort();
  $('later').innerHTML=keys.map(k=>{
    const [y,m]=k.split('-'), evs=groups.get(k)||[], gs=ggroups.get(k)||[];
    return `<section class="month" aria-labelledby="m-${k}"><h2 id="m-${k}">${MONTHS[+m-1]} <span>${y}</span></h2>
      ${evs.length?`<h3 class="hg">Picks</h3><div class="grid">${evs.map(e=>card(e,'l')).join('')}</div>`:''}
      ${gs.length?`<h3 class="hg">Home games</h3><div class="teams">${teamBlocks(gs,'in '+MONTHS[+m-1])}</div>`:''}</section>`;
  }).join('')+hiddenLink();
}
function savedItems(){
  const today=todayISO();
  const k=e=>mineView(e).iso;
  return [...new Set([...mine,...others.keys(),...booked])].map(id=>BYID.get(id)).filter(e=>e&&(details.get(e.id)?.day||e.end||e.iso)>=today).sort((a,b)=>k(a)<k(b)?-1:k(a)>k(b)?1:0);
}
// Hidden items that are still upcoming. Past ones simply drop off.
function hiddenItems(){
  const today=todayISO();
  return [...EVENTS,...LATER,...FILMS].filter(e=>isHidden(e)&&(e.end||e.iso)>=today).sort((a,b)=>a.iso<b.iso?-1:a.iso>b.iso?1:0);
}
function hiddenLink(){
  const n=hiddenItems().length;
  return n&&isAll()?`<p class="hidlink"><button type="button" data-do="hidden">${n} hidden as not for you · See or restore</button></p>`:'';
}
function hiddenBox(){
  const list=hiddenItems(); if(!list.length) return '';
  return `<details class="hidbox" id="hidbox"><summary><h2>Hidden <span>${list.length}</span></h2><small>Only you see this list. Hiding something never changes anyone else’s view.</small></summary>
    <ul>${list.map(e=>{const d=dt(e.iso);return `<li><span class="hd">${DOW[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}</span><span class="ht">${esc(e.title)}</span><button type="button" class="pbtn ghost sm" data-unhide="${esc(e.id)}" aria-label="Restore ${esc(e.title)}">Restore</button></li>`}).join('')}</ul></details>`;
}
// Category chips inside Saved. They only appear once saved things span 2 or more categories, list only
// the categories that are there, and narrow the Booked / Both in / Hearted groups instead of replacing them.
let savedCats=new Set();
const svCat=e=>CATS[e.cat]?e.cat:'stage';
function savedChips(items,allTxt='All'){
  const n=new Map(); items.forEach(e=>n.set(svCat(e),(n.get(svCat(e))||0)+1));
  [...savedCats].forEach(k=>{if(!n.has(k))savedCats.delete(k)});
  if(n.size<2){savedCats.clear();return ''}
  // Same order as the main chips: Comedy, Live music, Movies first, then the rest.
  const order=[...new Set(['comedy','music','film',...Object.keys(CATS)])].filter(k=>n.has(k));
  const label=k=>({film:'Movies'})[k]||CATS[k];
  const chip=(k,txt,count,icon='')=>`<button type="button" class="chip" data-svc="${k}" aria-pressed="${k?savedCats.has(k):!savedCats.size}">${icon}${esc(txt)}<span class="n">${count}</span></button>`;
  return `<div class="chips svchips" role="group" aria-label="Filter saved by type">${chip('',allTxt,items.length)}${order.map(k=>chip(k,label(k),n.get(k),catIcon(k))).join('')}</div>`;
}
// Place chips above the type chips, once saves span two or more places (Harlan, Dec 2, 2026).
let savedPlace='';
function placeChips(items){
  const n=new Map(); items.forEach(e=>{const k=e.place||'la';n.set(k,(n.get(k)||0)+1)});
  if(n.size<2){savedPlace='';return ''}
  if(savedPlace&&!n.has(savedPlace)) savedPlace='';
  const lab=k=>k==='la'?'LA':placeShort(tripRow(k)||{place:'Trip'});
  const chip=(k,txt,count)=>`<button type="button" class="chip" data-svp="${esc(k)}" aria-pressed="${k===savedPlace}">${k?SVG(k==='la'?'<path d="M3 11 12 4l9 7v9H3z"/>':XHAIR,16):''}${esc(txt)}<span class="n">${count}</span></button>`;
  return `<div class="chips svchips svplaces" role="group" aria-label="Filter saved by place">${chip('','All places',items.length)}${[...n].map(([k,c])=>chip(k,lab(k),c)).join('')}</div>`;
}
// Whose hearts: All / Mine / Emily's / Both (Harlan, Dec 10, 2026 PT). Written rules, also in the refresh
// instructions, "Labels, flags and lists", item 24:
// 1. Saved always opens on All, and All shows everything, in this order: 🎟 Booked, ♥♥ Both in,
//    "♥ Emily's in. You?", then "♥ Just you so far" (your own hearts nobody else has matched yet).
// 2. Cap: on All, the "You?" group shows the 3 hearted most recently, then a "See all 12" line. Anything new
//    since you last opened Saved always shows, even past 3. "See all" opens the whole group until you leave Saved.
//    Your own hearts, Booked and Both in are never capped.
// 3. The chips narrow All and hide nothing for good: Mine = only you hearted it; Emily's = the whole "You?"
//    group, no cap; Both = Booked plus Both in. Each chip shows its count. Leaving Saved puts it back on All.
// 4. The chips only show for a household of two or more, and only when at least two of Mine / theirs / Both
//    have something in them. A household of one never sees them, and its last group stays "♥ Hearted".
// 5. Three or more people: still four chips. The third reads "Others’" and each card names who.
// 6. Something you passed on (Pass, or ✕ Not for me) is in Hidden, not in any of these groups.
// 7. Row order above the list: place chips, these chips, then type chips. Each row narrows the ones below it.
//    With these chips showing, the type row's first chip reads "All types", so there are never two plain "All"s.
const WAITCAP=3;
let savedWho='', waitOpen=false;
const household2=()=>!!me&&(people.filter(n=>n&&n!==me).length>0||!!partnerName()&&[...others.values()].some(x=>x.size));
function whoBuckets(items){
  const wait=new Set(waitingItems().map(e=>e.id));
  const theirs=items.filter(e=>wait.has(e.id)).sort((a,b)=>heartAt(b.id)-heartAt(a.id));
  const rest=items.filter(e=>!wait.has(e.id));
  return {theirs,booked:rest.filter(e=>planState(e.id)==='booked'),both:rest.filter(e=>planState(e.id)==='both'),
    // A lone heart that is yours. Someone else's lone heart you passed on stays out (it is in Hidden).
    mine:rest.filter(e=>planState(e.id)==='int'&&(mine.has(e.id)||!isHidden(e)))};
}
function whoChips(B){
  const names=whoOf(B.theirs), their=names.length===1?names[0]+'’s':names.length>1?'Others’':(partnerName()?partnerName()+'’s':'Theirs');
  const n={mine:B.mine.length,theirs:B.theirs.length,both:B.booked.length+B.both.length};
  if(savedWho&&!n[savedWho]) savedWho='';
  if(!household2()||Object.values(n).filter(Boolean).length<2){savedWho='';return ''}
  const chip=(k,txt,count)=>`<button type="button" class="chip" data-svw="${k}" aria-pressed="${k===savedWho}">${esc(txt)}<span class="n">${count}</span></button>`;
  return `<div class="chips svchips svwho" role="group" aria-label="Filter saved by who hearted it">${chip('','All',n.mine+n.theirs+n.both)}${n.mine?chip('mine','Mine',n.mine):''}${n.theirs?chip('theirs',their,n.theirs):''}${n.both?chip('both','♥♥ Both',n.both):''}</div>`;
}
function renderSaved(){
  // Places: the second list inside Saved, for households with the switch on (rules at "Places" below).
  if(!hasPlaces()) savedMode='events';
  if(savedMode==='places'){const v=$('view-saved'); v.innerHTML=gpHtml(); gpWatch(v); return}
  const allP=savedItems(), pchips=placeChips(allP), allPl=savedPlace?allP.filter(e=>(e.place||'la')===savedPlace):allP;
  const wchips=whoChips(whoBuckets(allPl)), B0=whoBuckets(allPl);
  const all=savedWho==='mine'?B0.mine:savedWho==='theirs'?B0.theirs:savedWho==='both'?[...B0.booked,...B0.both]:allPl;
  const chips=pchips+wchips+savedChips(all,wchips?'All types':'All');
  const items=savedCats.size?all.filter(e=>savedCats.has(svCat(e))):all;
  if(!items.length){
    $('view-saved').innerHTML=gpSeg()+`<div class="empty big"><div class="eico heart-e">♡</div><h3>Nothing saved yet</h3><p>Tap the heart on anything that looks good, in either tab. When you’ve both hearted something it shows ♥♥ Both in. ${session?'You both see the same list.':'Sign in and you both see the same list.'}</p><div class="ebtns"><button type="button" class="pbtn" data-do="now">Browse the next 2 weeks</button></div></div>${hiddenBox()}`;
    return;
  }
  // Grouped by where each plan stands (rules above): Booked, Both in, waiting on you, then your own.
  const B=whoBuckets(items), two=household2(), wl=B.theirs, ws=whoOf(wl), oth=people.filter(n=>n&&n!==me);
  // The cap only applies on All. New ones are the most recently hearted, so they always fit inside it.
  const capped=!savedWho&&!waitOpen, keep=Math.max(WAITCAP,wl.filter(e=>newShown.has(e.id)).length), shown=capped?wl.slice(0,keep):wl;
  const moreLine=shown.length<wl.length?`<button type="button" class="svmore" data-svmore aria-label="See all ${wl.length} that ${esc(joinNames(ws))} hearted">See all ${wl.length} ›</button>`:'';
  const waitBox=wl.length?`<section class="sres pgroup wait" id="pg-wait"><h2>♥ ${esc(joinNames(ws))}${ws.length>1?' are':'’s'} in. You? <span>${wl.length}</span></h2><p class="psub">${esc(joinNames(ws))} hearted ${wl.length===1?'this':'these'}. Your call: ♥ Me too or Pass.</p><div class="grid">${shown.map(e=>card(e,'sv',askRow(e))).join('')}</div>${moreLine}</section>`:'';
  const grp=(k,h,sub,list)=>list.length?`<section class="sres pgroup ${k}"><h2>${h} <span>${list.length}</span></h2><p class="psub">${sub}</p><div class="grid">${list.map(e=>card(e,'sv')).join('')}</div></section>`:'';
  const one=B.mine.length===1;
  $('view-saved').innerHTML=gpSeg()+chips+grp('booked','🎟 Booked','Tickets in hand.',B.booked)+grp('both','♥♥ Both in','You both hearted it. Next step: book it.',B.both)+waitBox+
    (two?grp('int','♥ Just you so far',`Only you hearted ${one?'this':'these'}. ${esc(oth.length>1?'Everyone else sees':(oth[0]||partnerName()||'Your partner')+' sees')} ${one?'it':'them'} under “You?”.`,B.mine)
        :grp('int','♥ Hearted','You hearted '+(one?'this.':'these.'),B.mine))+hiddenBox();
}
$('view-saved').addEventListener('click',ev=>{
  const pb=ev.target.closest('[data-svp]'); if(pb){savedPlace=pb.dataset.svp;savedCats.clear();rerender();return}
  const wb=ev.target.closest('[data-svw]'); if(wb){savedWho=wb.dataset.svw;savedCats.clear();render();window.scrollTo({top:0});return}
  if(ev.target.closest('[data-svmore]')){waitOpen=true;rerender();return}
  const b=ev.target.closest('[data-svc]'); if(!b) return;
  const k=b.dataset.svc;
  if(!k) savedCats.clear(); else if(savedCats.has(k)) savedCats.delete(k); else savedCats.add(k);
  rerender();
});
function renderRail(){
  const items=savedItems();
  $('rail').innerHTML=`<div class="railbox"><h2>♥ Saved <span>${items.length||''}</span></h2>
    ${items.length?`<ol>${items.slice(0,12).map(e=>{const d=dt(mineView(e).iso);return `<li><a href="#ev-${esc(e.id)}" data-open="${esc(e.id)}"><b>${DOW[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}${{booked:' · 🎟',both:' · ♥♥'}[planState(e.id)]||''}</b><span>${esc(e.title)}</span></a>${heart(e,'r')}</li>`}).join('')}</ol>
    ${items.length>12?`<p class="muted">+ ${items.length-12} more</p>`:''}<button type="button" class="pbtn ghost wide" data-do="saved">Open Saved</button>`
    :`<p class="muted">Heart anything and it lands here, so you can plan with your picks beside the list.</p>`}</div>`;
}
// The legend for any household other than Harlan and Emily's: same rules, no LA specifics, their own initials.
function howtoGuest(){
  const two=!solo();
  return `<p>Picks for ${two?'the two of you':'you'} in ${esc(cityName())}, from the sources we read every morning and your Taste Profile. Every label on a card follows a written rule:</p><ol class="legendlist"><li><b class="lk">★ Top pick</b><span class="lt">one of the seven that fit ${two?'you two':'you'} best this week, by score</span></li>`+
    (two?`<li><span class="badge mt">✦ ${esc(IN.h)}</span><span class="lt">✦ always means a Taste Profile match: fits ${esc(NM.h)}’s taste. The why box says how strong</span></li><li><span class="badge mt em">✦ ${esc(IN.e)}</span><span class="lt">the same, for ${esc(NM.e)}’s taste</span></li><li><span class="badge mt both">✦ ${esc(bothTag())}</span><span class="lt">fits you both</span></li>`
        :`<li><span class="badge mt">✦ For you</span><span class="lt">✦ always means a Taste Profile match: something you named, or close to it. Never a tap. The why box says how strong: Favorite, Strong match or Close match</span></li>`)+
    `<li><span class="badge disc">${COMPASS}Something new</span><span class="lt">outside your Taste Profile on purpose, but excellent</span></li><li><span class="badge book">Book now</span><span class="lt">on sale soon, another date already sold out, or a reservation that closes</span></li><li><span class="badge book">Going fast</span><span class="lt">the official page shows low tickets</span></li><li><b class="lk">Just added</b><span class="lt">new on the site in the last 3 days</span></li><li><span class="badge mw">Midweek</span><span class="lt">Monday to Thursday</span></li><li><span class="badge un">Unconfirmed</span><span class="lt">the date or time isn’t on the official page yet</span></li><li><b class="lk">♥ Heart</b><span class="lt">♥ always means someone tapped it${two?'. A small initial on the heart = your partner did':''}</span></li>${two?'<li><span class="pl both">♥♥ Both in</span><span class="lt">you both hearted it</span></li>':''}<li><span class="pl bk">🎟 Booked</span><span class="lt">tickets in hand</span></li></ol>`;
}
function renderStatic(){
  $('footer').textContent=DATA.footer||'';
  // "How this works" is fixed text, not refresh copy (Harlan, Dec 1, 2026: every label has a written rule,
  // and the intro only changes through a preview). Each line says the rule behind the label in plain words.
  if(GUEST()){$('howto').innerHTML=howtoGuest()} else $('howto').innerHTML=`<p>Picks for two, from Sherman Oaks: comedy, live music, books and author talks, beach days, museums, food and the distinctly LA. Every label on a card follows a written rule:</p><ol class="legendlist"><li><b class="lk">★ Top pick</b><span class="lt">one of the seven that fit you two best this week, by score</span></li><li><span class="badge mt">✦ H</span><span class="lt">✦ always means a Taste Profile match: fits Harlan’s taste, whether he typed the name or it came from an upload. Never a tap. The why box says how strong: Favorite (someone he named, always a top pick), Strong match (an artist he plays, a team he follows, a director he rates highly, an activity he loves or wants to try) or Close match (close to one of those)</span></li><li><span class="badge mt em">✦ E</span><span class="lt">the same, for Emily’s taste</span></li><li><span class="badge mt both">✦ EH!</span><span class="lt">fits you both</span></li><li><span class="badge disc">${COMPASS}Something new</span><span class="lt">outside both your profiles on purpose, but excellent</span></li><li><span class="badge book">Book now</span><span class="lt">on sale soon, another date already sold out, or a reservation that closes</span></li><li><span class="badge book">Going fast</span><span class="lt">the official page shows low tickets</span></li><li><b class="lk">Just added</b><span class="lt">new on the site in the last 3 days</span></li><li><b class="lk">Hidden find</b><span class="lt">none of the big roundups listed it</span></li><li><span class="vl">Valley</span><span class="lt">mostly Sherman Oaks, Studio City, Toluca Lake and Burbank, plus a little Glendale and Pasadena</span></li><li><span class="badge mw">Midweek</span><span class="lt">Monday to Thursday</span></li><li><span class="badge un">Unconfirmed</span><span class="lt">the date or time isn’t on the official page yet</span></li><li><b class="lk">♥ Heart</b><span class="lt">♥ always means someone tapped it. Filled = you hearted it. A small initial on the heart = your partner did. No label needed</span></li><li><span class="pl both">♥♥ Both in</span><span class="lt">you both hearted it</span></li><li><span class="pl bk">🎟 Booked</span><span class="lt">tickets in hand</span></li><li><b class="lk">~20 min drive</b><span class="lt">a typical evening drive from Sherman Oaks</span></li></ol>`;
  const src=(DATA.panels||[]).find(p=>/source/i.test(p.title));
  $('sources').innerHTML=src?sanitize(src.html):'';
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

// ---------- Sticky bar: hides while scrolling down, returns on scroll up ----------
const bar=$('bar');
let lastY=0, tucked=false;
function measureBar(){
  const full=bar.offsetHeight, keep=isPhone()?0:bar.querySelector('.row1').offsetHeight;
  document.documentElement.style.setProperty('--bar-full',full+'px');
  document.documentElement.style.setProperty('--bar-keep',keep+'px');
  setTuck(tucked);
}
function setTuck(on){
  tucked=on; bar.classList.toggle('tucked',on);
  $('tabbar').classList.toggle('mini',on&&isPhone()&&$('tabbar').dataset.i!=='-1');
  const full=bar.offsetHeight, keep=isPhone()?0:bar.querySelector('.row1').offsetHeight;
  // Phone: the whole bar slides away. Laptop: the brand, tabs and search row stays; days and filters slide under it.
  bar.style.transform=on&&isPhone()?`translateY(-${full}px)`:'';
  $('tuckable').style.transform=on&&!isPhone()?`translateY(-${full-keep}px)`:'';
  document.documentElement.style.setProperty('--bar-vis',(on?keep:full)+'px');
}
addEventListener('scroll',()=>{
  const y=scrollY;
  if(document.activeElement===$('q')||Date.now()-jumping<900){lastY=y;return}
  if(y>lastY+6&&y>bar.offsetHeight+40&&!tucked) setTuck(true);
  else if((y<lastY-6||y<40)&&tucked) setTuck(false);
  lastY=y;
},{passive:true});
addEventListener('resize',measureBar);
bar.addEventListener('focusin',()=>{if(tucked)setTuck(false)});

// Day pills follow the list as you scroll.
let io;
function spy(){
  if(io) io.disconnect();
  if(!('IntersectionObserver' in window)) return;
  io=new IntersectionObserver(ents=>{
    const vis=[...document.querySelectorAll('.day')].filter(d=>d.getBoundingClientRect().bottom>parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bar-vis'))+40);
    const cur=vis[0]&&vis[0].dataset.day; if(!cur) return;
    document.querySelectorAll('.daypill').forEach(p=>{const on=p.dataset.day===cur;p.classList.toggle('on',on);if(on){p.setAttribute('aria-current','true');const r=$('days');const l=p.offsetLeft-r.clientWidth/2+p.clientWidth/2;r.scrollTo({left:l,behavior:reduceMotion()?'auto':'smooth'})}else p.removeAttribute('aria-current')});
  },{rootMargin:'-120px 0px -60% 0px'});
  document.querySelectorAll('.day').forEach(d=>io.observe(d));
}
// Jumps either keep the bar open (after a filter tap) or tuck it (jumping to a day or a card).
let jumping=0;
function scrollToEl(el,tuck=false){
  if(!el) return;
  setTuck(tuck);
  const vis=tuck?(isPhone()?0:bar.querySelector('.row1').offsetHeight):bar.offsetHeight;
  const head=el.classList.contains('day')?0:12;
  const y=el.getBoundingClientRect().top+scrollY-vis-head-(tuck?0:0);
  jumping=Date.now();
  window.scrollTo({top:Math.max(0,y),behavior:reduceMotion()?'auto':'smooth'});
  setTimeout(()=>{lastY=scrollY},900);
}

// ---------- Calendar, directions, share ----------
function icsDate(iso,[h,m]){return iso.replace(/-/g,'')+'T'+String(h).padStart(2,'0')+String(m).padStart(2,'0')+'00'}
function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1')}
function addToCalendar(e){
  const iso=e.iso, t=e.start?{start:[+e.start.slice(11,13),+e.start.slice(14,16)],end:e.end&&e.end.length>10?[+e.end.slice(11,13),+e.end.slice(14,16)]:null}:parseTimes(timeLabel(e));
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Outnabout//EN','BEGIN:VEVENT',
    'UID:'+e.id+'@out-of-the-house','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'];
  if(t){
    let end=t.end; if(!end){end=[t.start[0]+(e.team?3:2),t.start[1]+30];if(end[1]>=60){end[0]++;end[1]-=60}}
    const endIso=end[0]>=24?isoAdd(iso,1):iso; if(end[0]>=24) end[0]-=24;
    lines.push('DTSTART;TZID=America/Los_Angeles:'+icsDate(iso,t.start),'DTEND;TZID=America/Los_Angeles:'+icsDate(endIso,end));
  }else{
    lines.push('DTSTART;VALUE=DATE:'+iso.replace(/-/g,''),'DTEND;VALUE=DATE:'+isoAdd(iso,1).replace(/-/g,''));
  }
  lines.push('SUMMARY:'+icsEsc(e.title),'LOCATION:'+icsEsc([e.address||e.venue,e.hood].filter(Boolean).join(', ')),
    'DESCRIPTION:'+icsEsc([e.why,e.when,e.url].filter(Boolean).join('\n')),/^https:/.test(e.url||'')?'URL:'+e.url:'','END:VEVENT','END:VCALENDAR');
  const blob=new Blob([lines.filter(Boolean).join('\r\n')],{type:'text/calendar'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download=(e.title||'event').replace(/[^\w]+/g,'-').slice(0,60)+'.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('Calendar file ready. Open it to add the event.');
}
function directions(e){
  const q=encodeURIComponent([e.address||e.venue,e.address?'':e.hood,'Los Angeles'].filter(Boolean).join(', '));
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  window.open(apple?`https://maps.apple.com/?q=${q}`:`https://www.google.com/maps/search/?api=1&query=${q}`,'_blank','noopener');
}
// One Share for every card, and it sends one thing: the link to that event's own page on Out'n'about
// (e/<id>, built on every refresh by tools/share-pages.mjs). iMessage turns that link into a single rich
// card with the title, date and venue in our colors. Tapping it opens the card in the app if you're signed in;
// anyone else sees a small public page with the date, venue and a Tickets button. No text, no ticket link:
// every extra link becomes another preview bubble. On phones it's the native share sheet; on a laptop it's copied.
const siteBase=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
const cardLink=id=>`${siteBase()}e/${encodeURIComponent(id)}${me?'#from='+encodeURIComponent(me):''}`;
// What the share page and its preview image say. Public facts only: never hearts, bookings or the why line.
function shareInfo(e){
  const d=dt(e.iso), t=e.kind==='game'?(e.when||''):shortTime(e);
  const day=`${DOWL[d.getDay()].slice(0,3)} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}`;
  const when=e.kind==='film'?(e.when||day):day+(t?' · '+t:'');
  return {id:e.id,title:e.title,cat:CATS[e.cat]||'',when,venue:e.venue||'',hood:e.hood||'',price:e.price||'',
    url:/^https:/.test(e.url||'')?e.url:''};
}
async function share(e){
  const url=cardLink(e.id);
  if(navigator.share){try{await navigator.share({url});return}catch(err){if(err&&err.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(url);toast('Card link copied, ready to paste.')}catch(_){toast('Couldn’t copy the link. Try again.')}
}

// ---------- Toast ----------
let tTimer;
function toast(msg,btn,fn){
  $('toast-text').textContent=msg; const b=$('toast-btn');
  b.hidden=!btn; if(btn){b.textContent=btn;b.onclick=()=>{hideToast();fn()}}
  $('toast').hidden=false; requestAnimationFrame(()=>$('toast').classList.add('in'));
  clearTimeout(tTimer); tTimer=setTimeout(hideToast,btn?7000:3500);
}
function hideToast(){$('toast').classList.remove('in');setTimeout(()=>$('toast').hidden=true,250)}

// ---------- Supabase (REST + Auth, no SDK) ----------
const CFG=window.OOTH_CONFIG||{};
const SB=(CFG.SUPABASE_URL||'').replace(/\/$/,''), KEY=CFG.SUPABASE_ANON_KEY||'';
// DEMO is only set in the preview build: hearts stay local and a pretend partner has hearted a few things.
const DEMO=CFG.DEMO||null;
const enabled=!!(SB&&KEY)&&!DEMO;
const SKEY='ooth-session';
let session=null;
try{session=JSON.parse(store.get(SKEY)||'null')}catch(_){}
const note=t=>{$('syncnote').textContent=t};
const saveSession=s=>{session=s;s?store.set(SKEY,JSON.stringify(s)):store.del(SKEY)};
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
    toast('Signed in. Your hearts are shared now.');
  } else if(h.get('error_description')){
    note('Sign-in link problem: '+h.get('error_description').replace(/\+/g,' ')+'. Try again.');
    openSheet();
  } else return;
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
const planSig=()=>JSON.stringify([[...mine].sort(),[...others].map(([k,v])=>[k,[...v].sort()]).sort(),[...booked].sort(),me]);
function saveLocal(){store.set(LS,JSON.stringify([...mine]));store.set(LSB,JSON.stringify([...booked]))}
// Every heart and booking with its snapshot, past ones included, for the taste we learn. Rows saved before
// the snapshot existed get filled in from the listing while the event is still on it (yours, or any booking).
let sigSeen='';
async function pullSignals(){
  try{
    const r=await api('rpc/get_signals',{method:'POST',body:'{}'});
    if(!r) return; SIG=r; snapCols=true;
    const fill=[...(r.hearts||[]).filter(h=>h.mine).map(h=>['hearts',h]),...(r.booked||[]).map(b=>['booked',b])].filter(([,x])=>!x.title&&BYID.has(x.id)).slice(0,40);
    for(const [t,x] of fill){const sn=snapOf(BYID.get(x.id)); if(!sn.title) continue;
      try{await api(`${t}?event_id=eq.${encodeURIComponent(x.id)}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(sn)}); Object.assign(x,sn,{day:sn.event_day})}catch(_){break}}
    const sig=JSON.stringify(r); if(sig===sigSeen) return; sigSeen=sig;
    if(!query.trim()){const y=scrollY;render();window.scrollTo({top:y})}
    if($('tastesheet').open&&!tsBusy) tsRerender();
  }catch(_){/* learn.sql not run yet: we learn from what's on the list right now */}
}
async function pull(){
  if(!enabled||!session) return;
  // Just signed in, or the household changed: load the right feed before anything else.
  if(!hhChecked){const was=HH.id; await loadHousehold();
    if(HH.id!==was||(GUEST()&&LADATA&&LADATA._la)){try{LADATA=await loadFeed();applyData();renderStatic();renderPlaceBtn();rerender()}catch(_){}}}
  logVisit();
  if(hasPlaces()&&gpLoaded&&tab==='saved'&&savedMode==='places') gpLoad();
  if(await loadTrips()){applyData();if(!query.trim())rerender()}
  else if(tripWaiting()&&tab==='now'&&!query.trim()) rerender();
  try{
    const r=await api('rpc/get_plans',{method:'POST',body:'{}'});
    if(!r) throw new Error('http-403');
    const before=planSig(), nm=new Set(), no=new Map();
    (r.hearts||[]).forEach(h=>{
      if(!IDS.has(h.id)) return;
      if(h.mine) nm.add(h.id); else {if(!no.has(h.id))no.set(h.id,new Set());no.get(h.id).add(h.who||'?')}
    });
    mine=nm; others=no; booked=new Set((r.booked||[]).filter(id=>IDS.has(id))); me=r.me||'';
    if(Array.isArray(r.people)) people=r.people.filter(Boolean);
    if(r.booked_by&&typeof r.booked_by==='object') bookedBy=new Map(Object.entries(r.booked_by));
    pullSeen().then(pullSignals);
    let hchanged=false;
    try{
      const hs=await api('hidden?select=event_id,title');
      const nh=new Map((hs||[]).map(h=>[h.event_id,h.title||'']));
      // Keep hides made on this device before signing in, and send them up.
      [...hidden].forEach(([id,t])=>{if(!nh.has(id)){nh.set(id,t);pushHidden(id,t,true)}});
      hchanged=JSON.stringify([...nh].sort())!==JSON.stringify([...hidden].sort());
      hidden=nh; reindexHidden(); saveHidden();
    }catch(_){/* hidden table not set up yet: hides stay on this device */}
    try{
      const ds=await api('plan_details?select=event_id,day,time,note,updated_by');
      const myEmail=(session.email||'').toLowerCase();
      const nd=new Map((ds||[]).filter(r=>IDS.has(r.event_id)).map(r=>{const by=(r.updated_by||'').toLowerCase();return [r.event_id,{day:r.day||'',time:(r.time||'').slice(0,5),note:r.note||'',by:!by||by===myEmail?'me':by,byName:!by||by===myEmail?'':partnerName()}]}));
      // Edits made on this device before the table existed (or before signing in) go up once.
      [...details].forEach(([id,x])=>{if(!nd.has(id)){nd.set(id,x);pushDetails(id,x)}});
      if(JSON.stringify([...nd].sort())!==JSON.stringify([...details].sort())){details=nd;saveDetails();hchanged=true}
    }catch(_){/* plan_details not set up yet: your edits stay on this device */}
    const changed=planSig()!==before; saveLocal();
    if(hchanged&&!query.trim()){const y=scrollY;render();window.scrollTo({top:y})}
    note('Hearts and bookings are shared between the two of you.');
    // Only redraw what a change affects, so focus and scroll stay put.
    if(changed){tab==='saved'&&!query.trim()?render():syncHearts()}
    deepLink(); replayForMe();
  }catch(e){
    if(e.message==='http-401'||e.message==='http-403') note('This email isn’t on the shortlist’s allowlist, so hearts stay in this browser.');
    else if(e.message!=='signed-out'){note('Couldn’t reach the shared shortlist. Hearts are saved in this browser for now.');toast('Hearts are napping. Yours are saved on this device and sync when they wake up.','Try again',pull)}
  }
}
// Pilot: one row per person per day they open the site, nothing else (households.sql, visits).
function logVisit(){
  const d=todayISO(); if(store.get('oo-visit')===d) return;
  api('visits',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:'{}'}).then(()=>store.set('oo-visit',d)).catch(()=>{});
}
async function pushHidden(id,title,on){
  if(!enabled||!session) return;
  try{
    if(on) await api('hidden',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({event_id:id,title:String(title||'').slice(0,200)})});
    else await api('hidden?event_id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }catch(e){note('That hide is saved in this browser only. The shared database couldn’t be updated.')}
}
async function pushDetails(id,x){
  if(!enabled||!session) return;
  try{
    if(x) await api('plan_details',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({event_id:id,day:x.day||null,time:x.time||null,note:(x.note||'').slice(0,140)||null})});
    else await api('plan_details?event_id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }catch(e){note('That change is saved in this browser only. The shared list couldn’t be updated.')}
}
// ---------- Edit your date and time ----------
// The listing stays true to the venue. This is the showing you two actually picked.
function openEdit(id){
  const e=BYID.get(id); if(!e) return;
  const x=details.get(id)||{}, v=mineView(e), t=parseTimes(timeLabel(v)||'');
  $('ed-id').value=id;
  $('ed-title').textContent=e.title;
  $('ed-listed').textContent=e.when?`Listed: ${e.when}`:'';
  $('ed-day').value=x.day||v.iso||'';
  $('ed-time').value=x.time||(t?`${String(t.start[0]).padStart(2,'0')}:${String(t.start[1]).padStart(2,'0')}`:'');
  $('ed-note').value=x.note||''; noteCount();
  const pn=partnerName(); $('ed-for').textContent=pn||'them';
  $('ed-foot').textContent=`${pn?`You and ${pn} both see`:'You both see'} this date and time. The venue listing stays as posted.`;
  $('ed-reset').hidden=!details.has(id);
  $('ed-h').textContent=booked.has(id)?'When are your tickets for?':'When are you going?';
  $('editsheet').showModal(); liftSheet();
}
// Keep the sheet above the keyboard, and the note box in view while you type.
const noteCount=()=>{const n=$('ed-note').value.length;$('ed-count').textContent=n>100?`${140-n} left`:''};
function liftSheet(){
  const d=$('editsheet'), vv=window.visualViewport; if(!vv||!d.open) return;
  const kb=Math.max(0,innerHeight-vv.height-vv.offsetTop);
  d.style.marginBottom=kb>40?kb+'px':''; d.style.maxHeight=kb>40?(vv.height-8)+'px':'';
  d.classList.toggle('kb',kb>40);
}
if(window.visualViewport){visualViewport.addEventListener('resize',liftSheet);visualViewport.addEventListener('scroll',liftSheet)}
$('ed-note').addEventListener('focus',()=>{const n=$('ed-note');setTimeout(()=>{liftSheet();n.scrollIntoView({block:'center',behavior:'smooth'})},320)});
$('ed-note').addEventListener('input',()=>{const n=$('ed-note');n.style.height='auto';n.style.height=Math.min(n.scrollHeight+2,140)+'px';noteCount()});
$('ed-note').addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();$('ed-note').blur()}});
$('editsheet').addEventListener('close',()=>{const d=$('editsheet');d.style.marginBottom='';d.style.maxHeight='';d.classList.remove('kb');$('ed-note').style.height=''});
function saveEdit(clear){
  const id=$('ed-id').value, e=BYID.get(id); if(!e) return;
  let x=null;
  if(!clear){
    x={day:$('ed-day').value||'',time:$('ed-time').value||'',note:$('ed-note').value.replace(/\s+/g,' ').trim().slice(0,140),by:'me'};
    // Same as the listing and no note: nothing to remember.
    const t=parseTimes(timeLabel(e)||''), lt=t?`${String(t.start[0]).padStart(2,'0')}:${String(t.start[1]).padStart(2,'0')}`:'';
    if((!x.day||x.day===e.iso)&&(!x.time||x.time===lt)&&!x.note) x=null;
  }
  x?details.set(id,x):details.delete(id); saveDetails();
  $('editsheet').close();
  const y=scrollY; render(); window.scrollTo({top:y});
  const pn=partnerName();
  toast(x?`✓ Saved. ${pn||'The other person'} sees it the next time the app opens.`:'Back to the listed date and time.');
  pushDetails(id,x);
}
$('edform').addEventListener('submit',ev=>{ev.preventDefault();saveEdit(false)});
$('ed-reset').addEventListener('click',()=>saveEdit(true));
// ---------- Booking, and un-booking with a confirmation ----------
function setBooked(bk,id,on){
  on?booked.add(id):booked.delete(id);
  if(on){bookedBy.set(id,me);seen.add(id);saveSeen()}
  saveLocal(); refreshPlans(); if(!on) dropClear(id);
  if(on){
    const b2=bk&&bk.isConnected?bk:[...document.querySelectorAll(`[data-act="book"][data-id="${CSS.escape(id)}"]`)].find(b=>b.offsetParent);
    if(b2&&window.ootCelebrate) window.ootCelebrate(b2.closest('[data-ev]'),b2,{me,partner:partnerName()});
    const pn=partnerName();
    toast('🎟 Booked! It’s at the top of Saved.',pn?`Text ${pn}`:'Send a text',()=>textPartner(id));
  }else toast('Unmarked as booked.','Undo',()=>setBooked(null,id,true));
  push('booked',id,on);
}
function confirmUnbook(id,yes){
  const e=BYID.get(id), pn=partnerName();
  let d=$('confirmsheet');
  if(!d){d=document.createElement('dialog');d.className='sheet confirmsheet';d.id='confirmsheet';d.setAttribute('aria-labelledby','cf-h');
    d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-close]'))d.close()});document.body.appendChild(d)}
  d.innerHTML=`<div class="grab" aria-hidden="true"></div>
    <h2 id="cf-h">Not going anymore?</h2>
    <p class="cf-sub"><b>${esc(e?e.title:'This plan')}</b>This takes Booked off the card for ${pn?`you and ${esc(pn)}`:'both of you'}. It doesn’t cancel your tickets, and your date, time and note stay saved.</p>
    <div class="cf-btns"><button type="button" class="primary" data-close>Keep it booked</button><button type="button" class="ghost" id="cf-yes">Yes, unmark it</button></div>`;
  d.querySelector('#cf-yes').addEventListener('click',()=>{d.close();yes()});
  d.showModal();
}
// ---------- After a booking ----------
// A text to the other person, with a link that opens the booked card. Uses your own date and time if you set one.
function textPartner(id){
  const e=BYID.get(id); if(!e) return;
  const v=mineView(e), d=dt(v.iso), t=v.time||shortTime(v);
  const when=`${DOWL[d.getDay()]} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}${t?' at '+t:''}`;
  const url=cardLink(id);
  const body=`${me||'I'} booked ${e.title} for ${when} 🎟 ${url}`;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  location.href=`sms:${ios?'&':'?'}body=${encodeURIComponent(body)}`;
}
// A link from that text (#ev-<id>) opens Saved and scrolls to the booked card. Held through sign-in.
function deepLink(){
  if(location.hash==='#taste'){try{sessionStorage.setItem('ooth-open','@taste')}catch(_){} history.replaceState(null,'',location.pathname+location.search)}
  // #ev-<id>&from=<name>: a shared card. "from" only shapes the hello toast.
  const m=/^#ev-([^&]+)(?:&from=([^&]*))?$/.exec(location.hash||''); let id=m?decodeURIComponent(m[1]):'', from='';
  if(id){from=m[2]?decodeURIComponent(m[2]).slice(0,30):'';try{sessionStorage.setItem('ooth-open',id);sessionStorage.setItem('ooth-from',from)}catch(_){} history.replaceState(null,'',location.pathname+location.search)}
  else{try{id=sessionStorage.getItem('ooth-open')||'';from=sessionStorage.getItem('ooth-from')||''}catch(_){}}
  // A "fill in your Taste Profile" text (#taste) opens the Taste Profile once you're signed in.
  if(id==='@taste'){if(enabled&&!session) return; try{sessionStorage.removeItem('ooth-open')}catch(_){} openTaste(); return}
  if(!id||(enabled&&!session)) return;
  try{sessionStorage.removeItem('ooth-open');sessionStorage.removeItem('ooth-from')}catch(_){}
  if(!BYID.has(id)){toast('That one has already happened or come off the list.');return}
  if(from&&from!==me) setTimeout(()=>toast(`💌 ${from} sent you this one.`),700);
  if(!inPlans(id)){openCard(id);return}
  if(tab!=='saved'||query) go('saved');
  const el=document.querySelector(`#view-saved .card[data-ev="${CSS.escape(id)}"]`);
  if(el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);scrollToEl(el,true)}
}
// The other person's pin drop: once per booking, the first time this device opens Saved after it.
function replayForMe(){
  if(tab!=='saved'||query.trim()||!me) return;
  const fresh=[...booked].filter(id=>!seen.has(id)&&bookedBy.has(id)&&bookedBy.get(id)!==me);
  if(!fresh.length) return;
  fresh.forEach(id=>seen.add(id)); saveSeen();
  const id=fresh.map(id=>BYID.get(id)).filter(Boolean).sort((a,b)=>mineView(a).iso<mineView(b).iso?-1:1)[0]?.id; if(!id) return;
  const el=document.querySelector(`#view-saved .card[data-ev="${CSS.escape(id)}"]`); if(!el) return;
  const who=bookedBy.get(id), e=BYID.get(id);
  setTimeout(()=>{
    const r=el.getBoundingClientRect(); if(r.top<0||r.top>innerHeight*.7) scrollToEl(el,true);
    setTimeout(()=>{window.ootCelebrate&&window.ootCelebrate(el,el.querySelector('[data-act="book"]'),{me:who,partner:me});
      toast(`🎟 ${who&&who!=='?'?who:'Your partner'} booked ${e.title}. You’re going!`+(fresh.length>1?` (+${fresh.length-1} more booked)`:''))},350);
  },300);
}
// table is 'hearts' (yours only: the database won't let you add or remove someone else's) or 'booked' (shared).
let snapCols=null; // learn.sql run? null = not known yet
async function push(table,id,on){
  if(!enabled||!session) return;
  try{
    if(on){
      // With a snapshot (title, kind, names, genre, day) so it keeps teaching your taste after the event is over.
      // Until the snapshot columns exist (learn.sql), the plain row still saves.
      const h={Prefer:'resolution=ignore-duplicates,return=minimal'}, sn=snapOf(BYID.get(id));
      if(snapCols!==false&&sn.title){try{await api(table,{method:'POST',headers:h,body:JSON.stringify(Object.assign({event_id:id},sn))}); snapCols=true; tagSource(table,id); return}catch(e){if(e.message!=='http-400') throw e; snapCols=false}}
      await api(table,{method:'POST',headers:h,body:JSON.stringify({event_id:id})});
      tagSource(table,id);
    }
    else await api(table+'?event_id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=minimal'}});
  }catch(e){note('That change is saved in this browser only. The shared list couldn’t be updated.')}
}
function updateAuthUI(){
  const inn=!!session;
  $('acct').classList.toggle('in',inn);
  $('acct-ini').innerHTML=inn?esc((session.email||'?')[0].toUpperCase()):'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  $('acct').setAttribute('aria-label',inn?`Signed in as ${session.email}. Account and how this works`:'Sign in, and how this works');
  $('sheet-h').textContent=inn?'Your profile':'Share your saved picks';
  $('acct-in').hidden=!inn; $('acct-foot').hidden=!inn; $('signin').hidden=inn||!enabled;
  $('who').textContent=inn?session.email:'';
  if(!enabled) note('Hearts are saved in this browser.');
  showSplash();
}
// ---------- Signed-out splash ("the poster") ----------
// Signed out, you see a front door instead of the feed: the brand, one promise, and three
// real ticket cards from this week's data (a big show, a small room, something around the
// corner). It's a front door, not a lock: events.json itself stays public.
const SP_BIG=/kia forum|rose bowl|hollywood bowl|intuit dome|crypto|sofi|greek theatre|dodger stadium|bmo|honda center|the ford/i;
// Smallest rooms first: a small comedy club beats a big theater show.
const SP_SMALL=[/flappers/i,/largo/i,/ucb/i,/starlight/i,/lab\b/i,/dynasty|elysian/i,/laugh factory/i,/improv/i,/comedy store/i];
const SP_FALLBACK=[
  {tag:'Big night',date:'SAT JAN 16',title:'Modest Mouse',where:'Kia Forum · Inglewood'},
  {tag:'Small room',date:'WED DEC 2 · 8:30 PM',title:'Ali Wong: Work in Progress',where:'The Improv Lab · Melrose'},
  {tag:'Around the corner',date:'SAT NOV 28 · 6:30 PM',title:'Miriam Posner: “Seeing Like a Supply Chain”',where:'Village Well Books · Culver City'},
];
function splashCards(){
  if(LOAD!=='ready') return SP_FALLBACK;
  const today=todayISO(), up=[...EVENTS,...LATER].filter(e=>(e.end||e.iso)>today).sort((a,b)=>a.iso<b.iso?-1:1);
  const fmt=e=>bigDate(e).replace(/<[^>]+>/g,'');
  const where=e=>[e.venue,e.hood].filter(Boolean).join(' · ');
  const liked=e=>e.match&&e.match.t==='liked';
  // Big night: an arena show by a band you actually play, else any arena show.
  const arena=up.filter(e=>e.cat==='music'&&SP_BIG.test(e.venue||''));
  const big=arena.find(liked)||arena.find(e=>e.match)||arena[0];
  const comedy=up.filter(e=>e.cat==='comedy'), rank=e=>{const i=SP_SMALL.findIndex(r=>r.test(e.venue||''));return i<0?99:i};
  const small=comedy.slice().sort((a,b)=>rank(a)-rank(b)||(a.iso<b.iso?-1:1))[0];
  const local=up.find(e=>e.cat==='books'&&/book|librar/i.test(e.venue||''))||up.find(e=>e.cat==='books');
  return [[big,'Big night'],[small,'Small room'],[local,local&&local.valley?'Around the corner':'Author talk']].map(([e,tag],i)=>e?{tag,date:fmt(e),title:e.title,where:where(e)}:SP_FALLBACK[i]);
}
function showSplash(){
  const on=enabled&&!session&&!/access_token=/.test(location.hash);
  $('splash').hidden=!on; document.documentElement.classList.toggle('splashed',on);
  if(!on) return;
  $('sheet-h').textContent='Welcome back';
  $('sp-stack').innerHTML=splashCards().map((c,i)=>`<div class="sp-tix t${i+1}"><div class="sp-date">${esc(c.date)}</div><h3>${esc(c.title)}</h3><div class="sp-where">${esc(c.where)}</div><span class="sp-tag k${i+1}">${esc(c.tag)}</span></div>`).join('');
}
document.querySelectorAll('[data-sp-signin]').forEach(b=>b.addEventListener('click',()=>{openSheet();setTimeout(()=>$('email').focus(),50)}));
document.querySelectorAll('[data-sp-link]').forEach(b=>b.addEventListener('click',()=>{openSheet();note('Enter your email, then tap “Email me a sign-in link”.');setTimeout(()=>$('email').focus(),50)}));
function openSheet(){const s=$('sheet');if(!s.open){s.showModal();}}
$('acct').addEventListener('click',openSheet);
$('sc-on').addEventListener('change',ev=>{store.set(LSC,ev.target.checked?'1':'0'); render(); toast(ev.target.checked?'Pick scores on. Tap a score to see its points.':'Pick scores off.')});
$('sheet-close').addEventListener('click',()=>$('sheet').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-close]'))d.close()}));
// Two ways in. A password works everywhere, including an iPhone home-screen app,
// which keeps its own storage apart from Safari (email links always open in Safari,
// so a link can't sign the app in). The emailed link still works in a browser.
// Every step shows its status right under its own button, so you can see what happened.
// A warning triangle for problems, so an amber status never relies on a bare "!".
const WARN='<svg class="fi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>';
// Green "done" messages are a moment's confirmation, not a lasting state: they fade after a
// few seconds and are gone the next time the sheet opens. Problems (amber) stay until fixed.
const OK_MS=6000;
function fadeOk(el,then){
  clearTimeout(el._fade); el.classList.remove('fading');
  el._fade=setTimeout(()=>{
    if(!el.classList.contains('ok')) return;
    el.classList.add('fading');
    el._fade=setTimeout(()=>{el.hidden=true;el.classList.remove('fading');if(then)then()},500);
  },OK_MS);
}
function stat(id,kind,text){
  const el=$(id); clearTimeout(el._fade); el.hidden=!text; el.className='fstat'+(kind?' '+kind:'');
  if(kind==='ok'&&text) fadeOk(el);
  if(kind==='err'&&text){el.innerHTML=WARN+'<span></span>';el.lastChild.textContent=text} else el.textContent=text||'';
}
function busy(btn,on,label){
  const b=$(btn); if(on){b.dataset.label=b.textContent;b.textContent=label;b.disabled=true}
  else {if(b.dataset.label)b.textContent=b.dataset.label;b.disabled=false}
}
const pwKey=()=>'ooth-pw-set-'+(session?.email||'');
function showPwState(){
  const done=!!(session&&store.get(pwKey()));
  $('setpw').hidden=done; $('pw-done').hidden=!done; $('pw-flash').hidden=true;
}
function clearStats(){['signin-stat','setpw-stat'].forEach(id=>stat(id,'',''))}
// Closing the sheet clears any green confirmation, so the next open starts calm.
$('sheet').addEventListener('close',()=>{['signin-stat','setpw-stat'].forEach(id=>{if($(id).classList.contains('ok'))stat(id,'','')});$('pw-flash').hidden=true});
$('acct').addEventListener('click',()=>{clearStats();showPwState()});
async function signInPassword(email,password){
  stat('signin-stat','busy','Signing in…'); busy('signin-btn',true,'Signing in…');
  try{
    const r=await fetch(`${SB}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
    if(!r.ok){
      stat('signin-stat','err',r.status===429?'Too many tries. Wait a few minutes, then try again.':'That email and password don’t match. No password yet? Tap “Email me a sign-in link” below, then set one.');
      return;
    }
    const j=await r.json();
    saveSession({...fromTokenResponse(j),email:(j.user&&j.user.email)||email});
    store.set(pwKey(),String(Date.now()));
    $('pw').value=''; clearStats(); updateAuthUI(); showPwState(); $('sheet').close();
    toast('✓ Signed in. Your hearts are shared now.');
    pull();
  }catch(_){stat('signin-stat','err','Couldn’t sign in. Check your connection and try again.')}
  finally{busy('signin-btn',false)}
}
async function sendLink(email){
  const last=+store.get('ooth-sent-'+email)||0;
  const wait=Math.ceil((last+60000-Date.now())/1000);
  if(wait>0){stat('signin-stat','',`A sign-in link already went to ${email}. Check your inbox and spam. You can ask for a new one in ${wait} seconds.`);return}
  stat('signin-stat','busy','Sending your sign-in link…');
  const redirect=location.origin+location.pathname;
  try{
    // The link also creates the account the first time (households pilot, Dec 3, 2026: a new person like
    // Harlan's sister signs in this way). Creating an account opens nothing: only emails on the approved
    // list (allowed_users) see a feed, hearts or a Taste Profile.
    const r=await fetch(`${SB}/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email,create_user:true})});
    if(r.ok){store.set('ooth-sent-'+email,String(Date.now()));stat('signin-stat','ok',`✓ Sent to ${email}. Open the link on this device (check spam too).`);return}
    stat('signin-stat','err',r.status===429?'A link was sent recently, so check your inbox and spam first. The free email service only sends a few an hour; if nothing arrived, try again in about an hour.':'Couldn’t send a link to that email. Check it for typos and try again.');
  }catch(_){stat('signin-stat','err','Couldn’t send the link. Check your connection.')}
}
const emailVal=()=>$('email').value.trim().toLowerCase();
$('signin').addEventListener('submit',ev=>{
  ev.preventDefault();
  const email=emailVal(); if(!email){stat('signin-stat','err','Enter your email first.');$('email').focus();return}
  const pw=$('pw').value;
  if(pw) signInPassword(email,pw);
  else {stat('signin-stat','err','Type your password, or tap “Email me a sign-in link”.');$('pw').focus()}
});
$('sendlink').addEventListener('click',()=>{
  const email=emailVal(); if(!email){stat('signin-stat','err','Enter your email first.');$('email').focus();return}
  sendLink(email);
});
$('setpw').addEventListener('submit',async ev=>{
  ev.preventDefault();
  const pw=$('newpw').value;
  if(pw.length<8){stat('setpw-stat','err',`Use at least 8 characters (that’s ${pw.length}).`);$('newpw').focus();return}
  stat('setpw-stat','busy','Saving your password…'); busy('setpw-btn',true,'Saving…');
  try{
    const t=await token(); if(!t){stat('setpw-stat','err','You’ve been signed out. Sign in again, then set your password.');return}
    const r=await fetch(`${SB}/auth/v1/user`,{method:'PUT',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({password:pw})});
    if(r.ok){
      $('newpw').value=''; stat('setpw-stat','',''); store.set(pwKey(),String(Date.now())); showPwState();
      $('pw-flash').hidden=false; fadeOk($('pw-flash'));
      toast('✓ Password saved');
      return;
    }
    const j=await r.json().catch(()=>({}));
    const why=String(j.msg||j.message||j.error_description||'').replace(/\.+$/,'');
    if(/same|different from the old/i.test(why)) stat('setpw-stat','ok','✓ That’s already your password, so it’s set. Use it on the home-screen app.');
    else stat('setpw-stat','err','Couldn’t save it'+(why?': '+why:'')+'. Try a different password.');
  }catch(_){stat('setpw-stat','err','Couldn’t save it. Check your connection and try again.')}
  finally{busy('setpw-btn',false)}
});
$('pw-change').addEventListener('click',()=>{$('pw-done').hidden=true;$('setpw').hidden=false;stat('setpw-stat','','');$('newpw').focus()});
$('signout').addEventListener('click',async()=>{
  const t=session?.access_token;
  saveSession(null); me=''; others=new Map(); updateAuthUI(); note('Signed out. Your hearts stay on this device.'); render();
  if(t) fetch(`${SB}/auth/v1/logout`,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t}}).catch(()=>{});
});

// ---------- Events ----------
function go(t){
  tab=t; store.set('latab',tab);
  if(query){$('q').value='';query='';$('qclear').hidden=true}
  render(); window.scrollTo({top:0}); setTuck(false);
}
$('toptabs').addEventListener('click',ev=>{const b=ev.target.closest('.tab');if(b)go(b.dataset.tab)});
$('toptabs').addEventListener('keydown',ev=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)) return;
  const order=['now','later','saved']; let i=order.indexOf(tab);
  i=ev.key==='Home'?0:ev.key==='End'?2:(i+(ev.key==='ArrowRight'?1:2))%3;
  go(order[i]); $('tab-'+order[i]).focus(); ev.preventDefault();
});
$('tabbar').addEventListener('click',ev=>{const a=ev.target.closest('a');if(!a)return;ev.preventDefault();
  // Shrunk pill: a tap opens the bar again instead of switching tabs.
  if($('tabbar').classList.contains('mini')){setTuck(false);return}
  go(a.dataset.tab)});
function clearAll(){sel.clear();teamF='';query='';$('q').value='';$('qclear').hidden=true;saveFilter()}
$('status-clear').addEventListener('click',()=>{clearAll();render();scrollToEl($('content'))});
$('home').addEventListener('click',ev=>{ev.preventDefault();clearAll();tab='now';store.set('latab','now');closeSearch();render();window.scrollTo({top:0});setTuck(false)});
let qTimer;
$('q').addEventListener('input',()=>{
  clearTimeout(qTimer);
  qTimer=setTimeout(()=>{query=$('q').value;$('qclear').hidden=!query;render();window.scrollTo({top:0})},100);
});
$('q').addEventListener('keydown',ev=>{if(ev.key==='Escape'){$('q').value='';query='';$('qclear').hidden=true;closeSearch();render()}});
$('qclear').addEventListener('click',()=>{$('q').value='';query='';$('qclear').hidden=true;render();$('q').focus()});
function closeSearch(){document.body.classList.remove('searching');$('qopen').setAttribute('aria-expanded','false');measureBar()}
$('qopen').addEventListener('click',()=>{
  const open=!document.body.classList.contains('searching');
  document.body.classList.toggle('searching',open); $('qopen').setAttribute('aria-expanded',String(open));
  if(open){$('q').focus()}else{if(query){$('q').value='';query='';$('qclear').hidden=true;render()}}
  measureBar();
});
function pickFilter(f){
  // Tap toggles a filter on or off; All clears everything. Turning the last one off falls back to All.
  if(!f||f==='all') sel.clear();
  else if(sel.has(f)) sel.delete(f);
  else sel.add(f);
  if(!sel.has('sports')) teamF='';
  if(!sel.has('taste')) tasteF='';
  saveFilter(); render(); scrollToEl($('content'));
}
$('chips').addEventListener('click',ev=>{
  const b=ev.target.closest('.chip'); if(!b) return;
  if(b.id==='morebtn'){$('morefilters').showModal();return}
  pickFilter(b.dataset.f);
});
$('tray').addEventListener('click',ev=>{
  const b=ev.target.closest('button'); if(!b||b.disabled) return;
  // Same as the chips: after the list changes, bring its top under the bar so the page never lands somewhere random.
  if(b.dataset.taste!=null){if(b.getAttribute('aria-pressed')==='true')return;pickTaste(b.dataset.taste);saveFilter();render();scrollToEl($('content'));return}
  if(b.dataset.team!=null){if(b.getAttribute('aria-pressed')==='true')return;teamF=b.dataset.team;saveFilter();render();scrollToEl($('content'));return}
});
$('chips').addEventListener('scroll',placeCaret,{passive:true});
window.addEventListener('resize',placeCaret);
$('mfgrid').addEventListener('click',ev=>{const b=ev.target.closest('.chip');if(!b)return;$('morefilters').close();pickFilter(b.dataset.f)});
document.addEventListener('click',ev=>{
  const h=ev.target.closest('.heart');
  if(h){
    const id=h.dataset.id, on=!mine.has(id);
    on?mine.add(id):mine.delete(id);
    saveLocal(); refreshPlans(); if(!on) dropClear(id);
    const o=[...(others.get(id)||[])];
    let nudged=false; try{nudged=!!sessionStorage.getItem('ooth-nudged')}catch(_){}
    if(on&&o.length) toast(`♥♥ Both in! ${o.join(' and ')} hearted this too.`);
    else if(on&&enabled&&!session&&!nudged){
      try{sessionStorage.setItem('ooth-nudged','1')}catch(_){}
      toast('Saved on this device.','Sign in to share it',openSheet);
    }else if(on) toast('Hearted. It’s in Saved.');
    push('hearts',id,on); return;
  }
  const fam=ev.target.closest('[data-fam]');
  if(fam){
    if(fam.dataset.fam==='x'){markSeen();return}
    const list=newItems(); savedWho='';waitOpen=false; go('saved');
    setTimeout(()=>{const el=list.length===1?document.querySelector(`#view-saved .card[data-ev="${CSS.escape(list[0].id)}"]`):$('pg-wait');
      if(el){scrollToEl(el,true); if(list.length===1){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)}}},60);
    return;
  }
  const yes=ev.target.closest('[data-metoo]');
  if(yes){const hb=yes.closest('.card')?.querySelector('.heart[data-id]'); if(hb&&!mine.has(yes.dataset.metoo)) hb.click(); return}
  const pass=ev.target.closest('[data-pass]');
  if(pass){const pid=pass.dataset.pass, w=joinNames([...(others.get(pid)||[])].filter(n=>n&&n!=='?'));
    hideEvent(pid,pass.closest('.card'),false,`Passed. It stays in ${w}’s hearts; only you see that you passed.`);return}
  const no=ev.target.closest('[data-nope]');
  if(no){hideEvent(no.dataset.nope,no.closest('.card,.tile,.feature,.grow,.fpick,.frow'),!!no.dataset.pick);return}
  const un=ev.target.closest('[data-unhide]');
  if(un){unhide(un.dataset.unhide);return}
  const rp=ev.target.closest('[data-replay]');
  if(rp){const c=rp.closest('[data-ev]'),b=c&&c.querySelector('[data-act="book"]');if(window.ootCelebrate)window.ootCelebrate(c,b,{me,partner:partnerName()});return}
  const bk=ev.target.closest('[data-act="book"]');
  if(bk){
    const id=bk.dataset.id;
    // Un-booking changes it for both people, so ask first.
    if(booked.has(id)) confirmUnbook(id,()=>setBooked(bk,id,false)); else setBooked(bk,id,true);
    return;
  }
  const more=ev.target.closest('.more');
  if(more){const c=more.closest('.card');const open=!c.classList.contains('open');c.classList.toggle('open',open);more.setAttribute('aria-expanded',String(open));more.textContent=open?'Less':'More';return}
  const act=ev.target.closest('[data-act]');
  if(act){const e=mineView(BYID.get(act.dataset.id));if(!e)return;({cal:addToCalendar,map:directions,share})[act.dataset.act](e);return}
  const pen=ev.target.closest('[data-edit]');
  if(pen){openEdit(pen.dataset.edit);return}
  const jump=ev.target.closest('[data-jump],[data-open]');
  if(jump){ev.preventDefault();const id=jump.dataset.jump||jump.dataset.open;openCard(id);return}
  const pill=ev.target.closest('.daypill');
  if(pill){ev.preventDefault();scrollToEl($('day-'+pill.dataset.day),true);return}
  const bl=ev.target.closest('#booklink');
  if(bl){ev.preventDefault();go('later');setTimeout(()=>scrollToEl($('booknow')),50);return}
  const bj=ev.target.closest('[data-bookjump]');
  if(bj){const e=BYID.get(bj.dataset.bookjump);if(isHidden(e)){toast('You hid this one. It’s at the bottom of Saved, under Hidden.');return}if(isCleared(e)){go('saved');return}openCard(bj.dataset.bookjump);return}
  // "+ N more": one tap shows the rest of the day. Only when a day has more than 8 extra does it open 6 at a time.
  const dm=ev.target.closest('[data-more]');
  if(dm){const g=$(dm.dataset.more), n=g.children.length, day=DOWL[dt(dm.dataset.more.slice(5)).getDay()];
    let sh=g.hidden?0:(+g.dataset.show||n);
    if(sh>=n){g.hidden=true;sh=0;delete g.dataset.show;OPEN.delete(dm.dataset.more)}
    else{sh=n-sh<=8?n:sh+6;g.hidden=false;sh<n?g.dataset.show=sh:delete g.dataset.show;sh<n?OPEN.delete(dm.dataset.more):OPEN.add(dm.dataset.more)}
    dm.setAttribute('aria-expanded',String(sh>0));
    dm.textContent=sh>=n?'Show fewer':`+ ${n-sh} more on ${day}`;
    if(!sh) dm.closest('.day').scrollIntoView({block:'nearest'});
    return}
  if(ev.target.closest('#bookmore')){const bn=$('booknow'),o=bn.classList.toggle('clamp');const btn=$('bookmore');btn.setAttribute('aria-expanded',String(!o));btn.textContent=o?btn.textContent.replace('Show fewer','Show all '+bn.querySelectorAll('li').length):'Show fewer';return}
  const leg=ev.target.closest('#legend');
  if(leg){const t=$('legend-txt');t.hidden=!t.hidden;leg.setAttribute('aria-expanded',String(!t.hidden));return}
  const d=ev.target.closest('[data-do]');
  if(ev.target.closest('[data-allfilms]')){if(!sel.has('film'))pickFilter('film');return}
  if(d){const v=d.dataset.do;if(v==='clear'){clearAll();render()}else if(v==='hidden'){go('saved');const b=$('hidbox');if(b){b.open=true;setTimeout(()=>scrollToEl(b),50)}}else go(v);return}
});
// Not for me: the card fades out, the list closes up, and Undo brings it straight back.
function rerender(){const y=scrollY;render();window.scrollTo({top:y})}
function hideEvent(id,el,pick,msg){
  const e=BYID.get(id); if(!e) return;
  // Something you already hearted or booked: you've dealt with it, so it leaves the feed and the picks
  // (the next pick moves up). Heart, booking and Saved stay as they are, and nothing counts against your taste.
  if(mine.has(id)||booked.has(id)){
    const k=PK+id; hidden.set(k,e.title||''); reindexHidden(); saveHidden(); pushHidden(k,e.title,true);
    const done=()=>{rerender();toast(pick?'Cleared from your top picks. It’s still in Saved.':'Cleared from your list. It’s still in Saved.','Undo',()=>unclear(id))};
    if(el&&!reduceMotion()){el.classList.add('going');setTimeout(done,220)}else done();
    return;
  }
  hidden.set(id,e.title||''); reindexHidden(); saveHidden(); pushHidden(id,e.title,true);
  const done=()=>{rerender();toast(msg||'Hidden. Find it at the bottom of Saved.','Undo',()=>unhide(id))};
  if(el&&!reduceMotion()){el.classList.add('going');setTimeout(done,220)}else done();
}
// Un-hearting (or un-booking) something you cleared puts it back in the feed and picks, and forgets the clear,
// so hearting it again later keeps it in the feed until you ✕ it again.
function dropClear(id){
  if(mine.has(id)||booked.has(id)) return;
  const e=BYID.get(id), t=tnorm(e&&e.title); let n=0;
  [...hidden].forEach(([k,v])=>{if(isPickKey(k)&&(k===PK+id||(t&&tnorm(v)===t))){hidden.delete(k);pushHidden(k,v,false);n++}});
  if(n){reindexHidden();saveHidden();if(tab!=='saved')rerender()}
}
function unclear(id){
  const e=BYID.get(id), t=tnorm(e&&e.title);
  [...hidden].forEach(([k,v])=>{if(isPickKey(k)&&(k===PK+id||(t&&tnorm(v)===t))){hidden.delete(k);pushHidden(k,v,false)}});
  reindexHidden(); saveHidden(); rerender();
  toast(`Back in your list${e?': '+e.title:''}.`);
}
function unhide(id){
  const e=BYID.get(id), t=tnorm(e&&e.title);
  // Clear the id and any other entry with the same title (the same event under an older id).
  [...hidden].forEach(([k,v])=>{if(!isPickKey(k)&&(k===id||(t&&tnorm(v)===t))){hidden.delete(k);pushHidden(k,v,false)}});
  reindexHidden(); saveHidden(); rerender();
  toast(`Back in your list${e?': '+e.title:''}.`);
}
// Saved regroups when a plan changes; elsewhere only the hearts, pills and counts update, so scroll stays put.
function refreshPlans(){if(tab==='saved'&&!query.trim()){const y=scrollY;render();window.scrollTo({top:y})}else syncHearts()}
// Open a card from a tile or the Saved rail: switch to its tab if needed, expand it, and scroll to it.
function openCard(id){
  const e=BYID.get(id); if(!e) return;
  const want=e.kind==='now'||e.kind==='film'?'now':'later';
  if(e.kind==='film'){
    if(tab!=='now'||!isAll()||query){clearAll();tab='now';store.set('latab',tab);render()}
    OPEN.add('movies'); renderMovies();
    const el=document.getElementById(`ev-${id}-m`)||document.querySelector(`.heart[data-id="${CSS.escape(id)}"]`)?.closest('li');
    if(el){const det=el.closest('details.theater');if(det)det.open=true;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);scrollToEl(el,true)}
    syncHearts(); return;
  }
  if(e.kind==='game'){go(e.iso<=windowEnd()?'now':'later');}
  else if(tab!==want||!isAll()||query){clearAll();tab=want;store.set('latab',tab);render()}
  const el=document.querySelector(`.card[data-ev="${CSS.escape(id)}"]:not(.feature)`)||document.querySelector(`.heart[data-id="${CSS.escape(id)}"]`)?.closest('li,details');
  if(el){const det=el.closest('details');if(det)det.open=true;if(el.classList.contains('card')){el.classList.add('open','flash');const m=el.querySelector('.more');if(m){m.setAttribute('aria-expanded','true');m.textContent='Less'}setTimeout(()=>el.classList.remove('flash'),1600)}scrollToEl(el,true)}
}
// ---------- Taste Profile: one calm page, a section per kind of outing ----------
// Each section opens with "here's what we think you like", prefilled from what we already know,
// so nothing is required. Venues sit with the taste they belong to: for movies they're a filter
// (your 3 theaters); everywhere else they're only a nudge (♥ favorite or ✕ skip), never a filter.
// Saved per person: on this device right away, and in Supabase `public.taste` (one row per kind)
// when signed in. The Monday and Thursday refresh reads it. Raw exports never leave the device.
const TKINDS=[
  ['music','Music','music'],['movies','Movies','film'],['sports','Sports','sports'],
  ['stage','Stage','stage'],['comedy','Comedy','comedy'],['books','Books & talks','books'],['food','Food & drink','food'],['activities','Activities','outdoors'],
  ['fitness','Health & fitness','fitness'],['beaches','Beaches','beach'],['daytrips','Day trips','trip'],['dogs','Animals','pets'],['holidays','Holidays','holiday'],['sources','Sources','news']
];
// What we already know, from the taste files and Harlan's answers. Emily's is a sketch until she adds hers.
const SEED={
  harlan:{
    music:['Pinback','Radiohead','The National','Bon Iver','Sufjan Stevens','Valley Maker','José González','Modest Mouse','Grace Ives','Sylvan Esso','Bomba Estéreo','Washed Out','Tycho','Bayonne','Snail Mail','DJ Koze','Silversun Pickups','Bloc Party'],
    movies:['35mm and repertory screenings','Tech and design documentaries','Music films','Smart dark comedies'],
    stage:['One-night-only shows','Live podcasts and storytelling'],
    comedy:['Bill Burr'],
    books:['Comedians with new books','Tech and design talks','Novelists on tour'],
    activities:['Hiking','Ice skating'], activitiesTry:['Archery']
  },
  emily:{
    music:['La Oreja de Van Gogh','Depeche Mode','Bomba Estéreo','K-Earth 101 oldies','Latin pop-rock (not reggaeton)'],
    movies:[], stage:[], comedy:[], books:[], dogs:[],
    activities:['Beach days','Bike rides'], activitiesTry:[]
  },
  // Any other household starts blank: no guesses, nothing of Harlan's (his call, Dec 3, 2026).
  guest:{music:[],movies:[],stage:[],comedy:[],books:[],dogs:[],activities:[],activitiesTry:[]}
};
const SPORTS=[['dodgers','Dodgers'],['kings','Kings'],['ducks','Ducks'],['lakers','Lakers'],['lafc','LAFC'],['galaxy','Galaxy'],['bananas','Savannah Bananas'],
  ['angels','Angels'],['clippers','Clippers'],['rams','Rams'],['chargers','Chargers'],['sparks','Sparks'],['angelcity','Angel City FC'],['ucla','UCLA'],['usc','USC']];
const SPORTS_SEED_LA=['dodgers','kings','ducks','lakers','lafc','galaxy','bananas'];
const sportsSeed=()=>GUEST()?[]:SPORTS_SEED_LA;
// Teams to tick, per city (Harlan, Dec 4, 2026: a Santa Barbara household was shown LA teams as "our guess").
// Santa Barbara: local teams first, then the LA pro teams people there still follow. Guests start with no guess.
const SPORTS_SB=[['sbsky','Santa Barbara Sky FC'],['gauchos','UCSB Gauchos'],['foresters','Santa Barbara Foresters'],['westmont','Westmont Warriors'],
  ['dodgers','Dodgers'],['lakers','Lakers'],['rams','Rams'],['chargers','Chargers'],['kings','Kings'],['lafc','LAFC'],['galaxy','Galaxy'],['clippers','Clippers'],['angels','Angels'],['ducks','Ducks'],['angelcity','Angel City FC']];
const sportsList=()=>GUEST()&&HH.city==='sb'?SPORTS_SB:SPORTS;
// Venues to tick, per city. A city without a list just doesn't show the venue row.
const VENUES_SB={
  music:['Santa Barbara Bowl','Arlington Theatre','Lobero Theatre','Granada Theatre','SOhO Music Club','Velvet Jones','Campbell Hall (UCSB)'],
  stage:['Granada Theatre','Lobero Theatre','Ensemble Theatre Company','Center Stage Theater','PCPA (Solvang)'],
  books:['Chaucer’s Books','Tecolote Book Shop','Godmother’s (Summerland)','UCSB Arts & Lectures','SB Public Library']
};
// Copy written for LA reads right in any city: "LA dates" becomes "Santa Barbara dates", and the
// refresh is every morning (Harlan's runs went daily Dec 3, 2026 too).
const cityText=t=>String(t||'').replace(/(each|every) Monday and Thursday/g,'every morning').replace(/\bLA\b/g,()=>cityName());
// Sections where you can name venues (Harlan, Dec 10, 2026: "for most categories"). Where we have no starter list
// (Food & drink, Health & fitness, a pilot city's Comedy) the block is just the type-in box.
const VEN_WORD={music:['Venues you like','venues','a venue'],stage:['Theaters you like','theaters','a theater'],comedy:['Clubs you like','clubs','a club'],
  books:['Bookstores and venues you like','bookstores','a bookstore or venue'],food:['Restaurants and places you like','restaurants','a restaurant or place'],fitness:['Studios and gyms you like','studios','a studio or gym']};
const venuesFor=k=>{const l=GUEST()?(HH.city==='sb'?VENUES_SB[k]:null):VENUES[k]; return l||(VEN_WORD[k]?[]:null)};
const VENUES={
  music:['Troubadour','The Wiltern','Hollywood Palladium','The Bellwether','The Roxy','Hollywood Bowl','Greek Theatre','Hollywood Forever','Lodge Room','The Fonda','El Rey','Teragram Ballroom'],
  stage:['Hollywood Pantages','Ahmanson','Mark Taper Forum','Geffen Playhouse','Pasadena Playhouse','The Wallis','El Portal (NoHo)','Kirk Douglas Theatre'],
  comedy:['The Comedy Store','Laugh Factory','Hollywood Improv','UCB','Flappers (Burbank)','The Starlight (Studio City)','Largo','Dynasty Typewriter'],
  books:['Chevalier’s Books','Book Soup','Skylight Books','Vroman’s','Diesel','The Last Bookstore','Iliad Bookshop (NoHo)','Library Foundation ALOUD','Live Talks LA']
};
// lede = the section description, the first line under the tabs (Harlan, Dec 10, 2026). Rule: one line, 50 characters
// or fewer, naming what kinds of events the section covers (not how we use it, no “our guess”), and matching the run
// rules (Food & drink, Health & fitness, Beaches, Day trips name dated things). Written in whats-on-instructions.md.
const TCOPY={
  music:{h:'Artists we think you like',add:'Add an artist',lede:'Concerts by artists you love, at venues you like.'},
  movies:{h:'What we think you like',add:'Add a film, director or actor',lede:'New films, revivals and special screenings.'},
  sports:{h:'Teams you follow',lede:'Home games for the teams you follow.'},
  stage:{h:'What we think you like',add:'Add a show or kind of show',lede:'Plays, musicals, live podcasts and storytelling.'},
  comedy:{h:'Comics you love',add:'Add a comic',lede:'Stand-up and live comedy shows.',track:true},
  books:{h:'Authors and topics you love',add:'Add an author',lede:'Author talks, book signings and lectures.',track:true},
  activities:{h:'Things you love doing',add:'Add an activity',lede:'Things you love doing, or want to try.'},
  dogs:{h:'Animals you’d love to meet',add:'Add an animal or breed',lede:'Adoption days, petting zoos and zoo events.',mine:'Typed by you. Adoption days and animal events with these move up.'},
  food:{h:'Food and drink you love',add:'Add a cuisine or kind of food event',lede:'Chef dinners, pop-ups and food festivals.',mine:'Typed by you. Dated food events that fit these get a ✦ and a why line.'},
  fitness:{h:'What keeps you moving',add:'Add a class or sport',lede:'Classes, run clubs, races and workshops.',mine:'Typed by you. Dated classes, runs and races that fit these get a ✦ and a why line.'},
  beaches:{h:'Beaches you love',add:'Add a beach',lede:'Beach days with something happening.',mine:'Typed by you. Something happening at one of these gets a ✦ and a why line.'},
  daytrips:{h:'Places worth the drive',add:'Add a place',lede:'Places worth the drive, when something’s on.',mine:'Typed by you. A one-off event in one of these places, within your range, gets a ✦.'},
  holidays:{h:'Holidays you celebrate',add:'Add a holiday',lede:'Holidays you celebrate, and events around them.',mine:'Typed by you. Events for these holidays move up in the weeks before.'},
  sources:{h:'Your sources',lede:'The sites and venues we read to find your picks.'}
};
const LTS='la-taste', LMT='la-movie-taste';
let TASTE={}, tsKind='music', tsParsed=null, tsTimer=null, tsBusy=false;
try{TASTE=JSON.parse(store.get(LTS)||'{}')||{}}catch(_){TASTE={}}
try{if(!TASTE.movies){const m=JSON.parse(store.get(LMT)||'null');if(m&&m.profile)TASTE.movies=m}}catch(_){}
const who=()=>GUEST()?'guest':/^emily/i.test(me||'')?'emily':'harlan';
const tprof=k=>(TASTE[k]&&TASTE[k].profile)||{};
const keepTaste=()=>store.set(LTS,JSON.stringify(TASTE));
// "Your list" is only what you chose. What we learn from an upload lives apart, in topOf(k),
// so the picks can tell "you said so" (counts most) from "your data suggests it".
function likesOf(k){
  const p=tprof(k);
  if(Array.isArray(p.likes)) return p.likes;
  const typed=k==='movies'?String((p.typed||{}).favorites||'').split(/[,\n]/).map(s=>s.trim()).filter(Boolean):[];
  if(typed.length) return typed.slice(0,16);
  // With an upload, the ranked list below replaces our guess: no prefill pretending to be yours.
  if(topOf(k)) return [];
  return (SEED[who()]||SEED.harlan)[k]||[];
}
// Where each name in "Your list" came from. No entry means you typed it (or kept it on purpose);
// 'guess' means it was our prefill and you left it in, so it counts as a like, not a must-know.
const fromOf=k=>Object.assign({},tprof(k).from||{});
function saveLikes(k,list,mine=[]){
  const from=fromOf(k);
  if(isGuess(k)) likesOf(k).forEach(n=>{from[n.toLowerCase()]='guess'});
  mine.forEach(n=>{delete from[String(n).toLowerCase()]});
  const keep=new Set(list.map(n=>n.toLowerCase())); Object.keys(from).forEach(x=>{if(!keep.has(x)) delete from[x]});
  setProfile(k,{likes:list,from});
}
// ----- What we use from your uploads: a ranked list per section -----
// Music: Spotify plays (the last 2 years count double). Movies: directors of the films you rated 8+.
// Books, comedy, stage, sports, dogs: profile.top, built when you upload a file in that section.
// ✕ on a row ("don't use this") is kept in profile.topSkip and the refresh honors it too.
const TOPN=15, ONREPEAT=4;
function topOf(k){
  const p=tprof(k); let t=null;
  if(k==='music'&&p.spotify&&((p.spotify.top||[]).length||(p.spotify.liked||[]).length||p.spotify.live)){
    const sp=p.spotify, v2=sp.v>=2, all=new Map(sp.top||[]), rec=new Map(sp.recent||[]), m3=new Map(sp.lately||[]), lk=new Map(sp.liked||[]);
    const lv=sp.live||null, rk=l=>new Map((l||[]).map((n,i)=>[n,i+1]));
    const S4=rk(lv&&lv.short), S6=rk(lv&&lv.medium), SL=rk(lv&&lv.long), FR=new Map((lv&&lv.fresh)||[]), FO=new Set((lv&&lv.followed)||[]);
    // "On repeat" = your last 90 days of plays, or with a live connection, Spotify's own last-4-weeks top 10.
    const hot=new Set(lv&&lv.short&&lv.short.length?lv.short.slice(0,10):(sp.lately||[]).slice(0,10).map(x=>x[0]));
    const names=[...new Set([...all.keys(),...rec.keys(),...m3.keys(),...lk.keys(),...S4.keys(),...S6.keys(),...SL.keys()])];
    const fmt=n=>n.toLocaleString();
    t={src:'Spotify',what:'artists',how:lv&&!all.size?'Ranked from Spotify’s own lists of your top artists (4 weeks, 6 months, a year), plus your liked songs and follows.':v2?'Ranked by plays, leaning on now: the last 12 months count triple, the last 90 days even more, and every liked song adds to it.':'Ranked by plays. Recent plays (the last 2 years) count double.',
      items:names.map(n=>{const a=all.get(n)||0, r=rec.get(n)||0, q=m3.get(n)||0, l=lk.get(n)||0;
        const pts=(m,top)=>m.has(n)?Math.round(top*(51-m.get(n))/50):0;
        // No play counts come over a live connection, so a rank earns points instead: #1 of the year is
        // worth about what 500 plays are, #1 of the last 4 weeks or 6 months about 300.
        const w=(v2?a+2*r+4*q+15*l:a+2*r)+pts(SL,a?150:500)+pts(S6,300)+pts(S4,300)+10*(FR.get(n)||0)+(FO.has(n)?40:0);
        const note=[S4.has(n)&&S4.get(n)<=20?`#${S4.get(n)} this month`:'',!a&&S6.has(n)?`#${S6.get(n)} in 6 months`:'',!a&&SL.has(n)?`#${SL.get(n)} this year`:'',a?`${fmt(a)} plays`:r?`${fmt(r)} plays this year`:'',r&&a?`${fmt(r)} ${v2?'this year':'recent'}`:'',q&&(hot.has(n)||!a)?`${fmt(q)} in the last 90 days`:'',l?`${l} liked song${l===1?'':'s'}`:''].filter(Boolean).join(' · ');
        return {n,w,note,hot:v2&&hot.has(n)}}).sort((x,y)=>y.w-x.w)};
    // Hold up to 4 of the top 15 for what you're playing now (your last 90 days), so a new obsession
    // shows up even before its play count catches up with your all-time favorites.
    if(v2){const res=(lv&&lv.short&&lv.short.length?lv.short:(sp.lately||[]).map(x=>x[0])).filter(n=>t.items.findIndex(x=>x.n===n)>=TOPN-ONREPEAT).slice(0,ONREPEAT);
      if(res.length){const pick=new Set(res), rest=t.items.filter(x=>!pick.has(x.n));
        t.items=[...rest.slice(0,TOPN-res.length),...t.items.filter(x=>pick.has(x.n)).map(x=>Object.assign(x,{hot:true,held:true})),...rest.slice(TOPN-res.length)]}
      t.how+=' Up to 4 spots are held for what you’ve had on repeat in the last 90 days.'}
  } else if(k==='movies'&&Array.isArray(p.directors)&&p.directors.length){
    t={src:(p.sources||[]).join(' and ')||'your ratings',what:'directors',how:'Ranked by how many of their films you rated 8 or more.',
      items:p.directors.map(([n,c])=>({n,w:c,note:`${c} film${c===1?'':'s'} you rated 8+`}))};
  } else if(p.top&&Array.isArray(p.top.items)&&p.top.items.length){
    t={src:p.top.src||'your file',what:p.top.what||'names',how:p.top.how||'',items:p.top.items.map(([n,note,w])=>({n,note,w}))};
  }
  if(!t) return null;
  const skip=new Set((p.topSkip||[]).map(x=>String(x).toLowerCase()));
  t.skipped=t.items.filter(x=>skip.has(x.n.toLowerCase())); t.items=t.items.filter(x=>!skip.has(x.n.toLowerCase()));
  return t;
}
const isGuess=k=>k==='sources'?!srcList().length:!Array.isArray(tprof(k).likes)&&!(k==='sports'&&Array.isArray(tprof(k).teams))&&!(k==='activities'&&Array.isArray(tprof(k).tries));
const teamsOf=()=>Array.isArray(tprof('sports').teams)?tprof('sports').teams:sportsSeed();

// ----- How filled in your profile is: two slots per section, typed and your data -----
// Typed: names you chose yourself (our kept guesses don't count), or teams you ticked.
// Your data: anything uploaded that we rank from (Spotify, IMDb or Letterboxd, Goodreads, Netflix, or any list).
// Sources is a different kind of section, so it isn't counted. 7 sections x 2 = 14 slots.
// Activities (Dec 3, 2026) is typed only: there's no export for it, so it's one slot, not two. 15 slots in all.
// New sections (Dec 4, 2026): Food & drink, Health & fitness, Beaches, Day trips, Holidays. Typed only, one slot each.
const PKINDS=['music','movies','sports','stage','comedy','books','food','activities','fitness','beaches','daytrips','dogs','holidays'], ONESLOT=new Set(['activities','food','fitness','beaches','daytrips','holidays']);
const slotsOf=k=>ONESLOT.has(k)?1:2;
function hasTyped(k){
  const p=tprof(k);
  if(k==='sports') return Array.isArray(p.teams)&&p.teams.length>0;
  const fr=p.from||{}, mine=l=>Array.isArray(l)&&l.some(n=>fr[String(n).toLowerCase()]!=='guess');
  if(mine(p.likes)||(k==='activities'&&mine(p.tries))) return true;
  return k==='movies'&&!!String((p.typed||{}).favorites||'').trim();
}
const hasData=k=>!ONESLOT.has(k)&&!!topOf(k);
// The order we suggest filling the gaps in: the slots that sharpen picks most come first.
const NEXTS=[['music','d','Upload your Spotify history so concert picks know what you play'],['books','d','Add Goodreads so we catch author talks'],
  ['comedy','t','Name the comics you love so we catch their LA dates'],['music','t','Type a few artists you love: they count most'],
  ['movies','d','Upload your IMDb or Letterboxd ratings'],['sports','t','Tick the teams you follow'],['books','t','Name authors you love so we catch their talks'],
  ['comedy','d','Upload your Netflix history to find comics you watch'],['movies','t','Name a few films, directors or actors you love'],
  ['stage','t','Name a few shows or kinds of show you love'],['activities','t','Name things you love doing or want to try'],['dogs','t','Pick animals you’d love to meet'],['food','t','Pick the food and drink you love'],['fitness','t','Pick the classes and sports you do'],['beaches','t','Pick your beaches'],['daytrips','t','Pick places worth the drive'],['holidays','t','Pick the holidays you celebrate'],['stage','d','Add a list of shows you’ve seen'],
  ['sports','d','Add a list of games you’ve been to'],['dogs','d','Add a list of breeds']];
function progressOf(){
  // One-slot sections (Food & drink, Activities, Health & fitness, Beaches, Day trips, Holidays): typing or an upload fills the slot (Harlan, Dec 10, 2026).
  const S={}; PKINDS.forEach(k=>{S[k]={t:hasTyped(k)||(ONESLOT.has(k)&&!!topOf(k)),d:hasData(k)}});
  const n=PKINDS.reduce((a,k)=>a+(S[k].t?1:0)+(S[k].d?1:0),0), miss=x=>!S[x[0]][x[1]];
  // One nudge at a time, in the meter: an empty section first, then the rest.
  const next=NEXTS.find(x=>miss(x)&&!S[x[0]].t&&!S[x[0]].d)||NEXTS.find(miss)||null;
  return {S,n,of:PKINDS.reduce((a,k)=>a+slotsOf(k),0),next};
}
const strengthName=(n,of=15)=>n>=of?'Complete':n>=of-2?'Almost there':n>=Math.round(of*.55)?'Strong':n>=Math.round(of*.28)?'Getting there':'Just started';
// A ring per section: empty, half (one of two) or full with a check. One symbol, one meaning: the suggested
// next step lives only in the meter (Harlan found a + in the nav confusing next to empty rings).
function ringSVG(v){
  const r=6.5, c=+(2*Math.PI*r).toFixed(2), f=v===2?c:v===1?c/2:0;
  return `<svg class="pring" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="${r}" class="pr-t"/>${f?`<circle cx="9" cy="9" r="${r}" class="pr-f" stroke-dasharray="${f} ${c}" transform="rotate(-90 9 9)"/>`:''}${v===2?'<path d="M6 9.2l2 2 4-4.2" class="pr-c"/>':''}</svg>`;
}
function ringFor(k,P){
  if(!P.S[k]) return '';
  const v=ONESLOT.has(k)?(P.S[k].t?2:0):(P.S[k].t?1:0)+(P.S[k].d?1:0);
  return `<span class="pwrap" aria-label="(${v===2?'complete':v===1?'half done':'empty'})">${ringSVG(v)}</span>`;
}
// The partner's progress comes from rpc/taste_progress: counts only, never their names or lists.
let PARTNER_P=null;
async function loadPartnerProgress(){
  if(!enabled||!session) return;
  try{const r=await api('rpc/taste_progress',{method:'POST',body:'{}'}); PARTNER_P=Array.isArray(r)&&r.length?r[0]:null}catch(_){PARTNER_P=null}
}
function partnerN(x){if(!x) return 0; const t=new Set(x.typed||[]), d=new Set(x.data||[]); return PKINDS.reduce((a,k)=>a+(ONESLOT.has(k)?(t.has(k)||d.has(k)?1:0):(t.has(k)?1:0)+(d.has(k)?1:0)),0)}
let meterOpen=null;
function meterBlock(){
  const P=progressOf(), pn=PARTNER_P&&(PARTNER_P.name||partnerName()), pN=partnerN(PARTNER_P);
  const done=P.n>=P.of;
  const em=pn?`<p class="pm-em"><b>${esc(pn)}</b> ${pN} of ${P.of}${pN<P.of?` · <button type="button" class="linkbtn" data-textp>Text ${esc(pn)}</button>`:' ✓'}</p>`:'';
  if(done) return `<section class="pmeter done" aria-label="Profile strength"><p class="pm-h"><span>${ringSVG(2)} Your profile is complete</span><small>${P.n} of ${P.of}</small></p>${em}</section>`;
  const nx=P.next;
  return `<section class="pmeter" aria-label="Profile strength">
    <p class="pm-h"><span>Your profile: ${strengthName(P.n,P.of)}</span><small>${P.n} of ${P.of}</small></p>
    <div class="pm-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${P.of}" aria-valuenow="${P.n}" aria-label="${P.n} of ${P.of} filled in"><i style="width:${Math.max(4,Math.round(P.n/P.of*100))}%"></i></div>
    ${nx?`<div class="pm-next"><span class="pplus" aria-hidden="true">+</span><span>Next: ${esc(cityText(nx[2]))}</span><button type="button" class="pm-go" data-pnext="${nx[0]}:${nx[1]}">Add</button></div>`:''}
    ${em}
  </section>`;
}
// Inside each section: what's in and what's missing, as two pills you can tap.
function slotStrip(k){
  const P=progressOf(); if(!P.S[k]) return '';
  const up=UPCOPY[k], src=k==='music'?'Spotify':k==='movies'?'IMDb or Letterboxd':k==='books'?'Goodreads':k==='comedy'?'Netflix':'a list';
  const t=hasTyped(k), d=!!topOf(k), tl=k==='sports'?'Teams ticked':'Typed', dl=d?(topOf(k)||{}).src||'Your data':'';
  const how=`<p class="ps-how">${esc(cityText(slotHow(k,!!up)))}</p>`;
  return `${how}<div class="pstrip">${t?`<span class="ps y">✓ ${tl}</span>`:`<button type="button" class="ps n" data-pnext="${k}:t">+ ${k==='sports'?'Tick your teams':'Type names'}</button>`}${d?`<span class="ps y">✓ ${esc(dl)}</span>`:up?`<button type="button" class="ps n" data-pnext="${k}:d">+ ${src==='a list'?'Add a list':'Upload '+src}</button>`:''}</div>`;
}
// The how line, under the description: how to fill a section in (Harlan's format, Dec 10, 2026):
// "Type or upload any <everything the section takes> you like." Every section takes an upload (Dec 10, 2026).
// Where the section also takes venues, a second sentence points to them. Rule in whats-on-instructions.md, item 18.
const SLOT_NOUN={music:'artists',movies:'films, directors or actors',sports:'teams',stage:'shows or kinds of show',comedy:'comics',books:'authors or topics',dogs:'animals or breeds',
  food:'cuisines or food events',activities:'activities',fitness:'classes or sports',beaches:'beaches',daytrips:'places',holidays:'holidays'};
function slotHow(k){
  const n=SLOT_NOUN[k]||'names', v=k==='movies'?((MOV.theaters||[]).length?' Pick your theaters further down.':''):(venuesFor(k)?` Add ${VEN_WORD[k][1]} further down.`:'');
  const tail=k==='holidays'?'you celebrate':k==='activities'?'you like or want to try':'you like';
  return `${k==='sports'?'Tick':'Type'} or upload any ${n} ${tail}.${v}`;
}
function textPartnerTaste(){
  const pn=PARTNER_P&&(PARTNER_P.name||partnerName())||'';
  const url=`${location.origin}${location.pathname}#taste`;
  const body=`${pn?pn+', can':'Can'} you fill in your Out’n’about Taste Profile? It makes our picks sharper for both of us: ${url}`;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  location.href=`sms:${ios?'&':'?'}body=${encodeURIComponent(body)}`;
}
// ----- Names: matching that ignores capitals, accents and punctuation, plus "Did you mean" for near-misses -----
const nkey=s=>norm(s);
function editDist(a,b){
  if(Math.abs(a.length-b.length)>2) return 9;
  let prev=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const cur=[i]; for(let j=1;j<=b.length;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1)); prev=cur}
  return prev[b.length];
}
// A typed name that's the same as a name in your data apart from accents or a slip of a letter or two
// gets a "Did you mean" with your data's spelling. Short names need an exact match, so "Oxis" never becomes "Onis".
function nearMisses(k){
  const t=topOf(k); if(!t) return [];
  const p=tprof(k), likes=Array.isArray(p.likes)?p.likes:[], data=t.items.map(x=>x.n), ok=new Set(data);
  const out=[];
  for(const n of likes){
    if(ok.has(n)) continue;
    const a=nkey(n); if(!a) continue;
    let best=null, bd=9;
    for(const m of data){const b=nkey(m); if(!b) continue; const d=a===b?0:a.length>=7?editDist(a,b):9; if(d<bd){bd=d;best=m}}
    if(best&&bd<=2&&!likes.includes(best)) out.push([n,best]);
    if(out.length>=3) break;
  }
  return out;
}
const venuesOf=k=>Object.assign({fav:[],avoid:[]},tprof(k).venues||{});
function setProfile(k,patch){
  const p=Object.assign({},tprof(k),patch,{by:me||'',v:2});
  TASTE[k]={profile:p,updated_at:new Date().toISOString(),dirty:true}; keepTaste();
  if(k==='movies') store.set(LMT,JSON.stringify({profile:p,updated_at:TASTE[k].updated_at}));
  queueSave();
}
// Saving is automatic, a moment after each change. No Save button to remember.
function tsSay(kind,html){const el=$('ts-msg'); clearTimeout(el._fade); el.hidden=!html; el.className='fstat ts-msg'+(kind?' '+kind:''); if(kind==='ok'&&html&&!/data-signin/.test(html)) fadeOk(el); el.innerHTML=html?(kind==='ok'?'<span aria-hidden="true">✓</span> ':kind==='err'?WARN:'')+`<span>${html}</span>`:''}
function queueSave(){
  clearTimeout(tsTimer); tsSay('busy','Saving…');
  tsTimer=setTimeout(pushTaste,700);
}
async function pushTaste(){
  const dirty=Object.keys(TASTE).filter(k=>TASTE[k]&&TASTE[k].dirty);
  if(!dirty.length){tsSay('','');return}
  if(!enabled){tsSay('ok','Saved on this device (preview).');return}
  if(!session){tsSay('ok','Saved on this device. <button type="button" class="linkbtn" data-signin>Sign in</button> so it reaches your picks.');return}
  try{
    await api('taste?on_conflict=email,kind',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(dirty.map(k=>({kind:k,profile:TASTE[k].profile,updated_at:TASTE[k].updated_at})))});
    dirty.forEach(k=>{delete TASTE[k].dirty}); keepTaste();
    tsSay('ok','Saved. Picks use it from the next refresh (Monday or Thursday morning).');
  }catch(e){tsSay('err','Saved on this device. The shared database couldn’t take it yet, so it’ll try again next time.')}
}
async function loadTaste(){
  if(!enabled||!session) return;
  try{
    const r=await api('taste?select=kind,profile,updated_at');
    if(GUEST()&&hhChecked&&!(r||[]).length) setTimeout(maybeWelcome,400);
    (r||[]).forEach(row=>{const cur=TASTE[row.kind];
      if(cur&&cur.dirty&&cur.updated_at>row.updated_at) return;
      TASTE[row.kind]={profile:row.profile||{},updated_at:row.updated_at}});
    keepTaste(); thFromAccount();
    if(Object.values(TASTE).some(t=>t&&t.dirty)) pushTaste();
  }catch(_){}
}
// Your theaters live on the account (movies profile, by name) as well as this device, so a pick made on
// the laptop shows on the phone. The account wins once it has a list; an empty list there means none picked.
function thFromAccount(){
  const names=tprof('movies').theaters; if(!Array.isArray(names)||!MOV.theaters.length) return;
  const want=new Set(names.map(x=>String(x).toLowerCase()));
  const ids=MOV.theaters.filter(t=>want.has(t.name.toLowerCase())||want.has(t.id)).map(t=>t.id).slice(0,MAXTH);
  if(ids.join()===myTh.join()) return;
  myTh=ids; store.set(LST,JSON.stringify(myTh)); if(ids.length) thSkip=false;
}
function parseCSV(text){
  const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){f+='"';i++} else q=false } else f+=c }
    else if(c==='"') q=true;
    else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); f=''; if(row.length>1||row[0]!=='') rows.push(row); row=[] }
    else f+=c;
  }
  if(f!==''||row.length){row.push(f);rows.push(row)}
  const h=(rows.shift()||[]).map(x=>x.replace(/^﻿/,'').trim());
  return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])));
}
// A tiny zip reader (for the Letterboxd and Spotify exports), using the browser's own inflate.
async function unzipFiles(buf,want=/\.csv$/i){
  const dv=new DataView(buf), u8=new Uint8Array(buf), out=[];
  let eocd=-1; for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-66000);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}}
  if(eocd<0) throw new Error('not-zip');
  const n=dv.getUint16(eocd+10,true); let p=dv.getUint32(eocd+16,true);
  for(let k=0;k<n&&dv.getUint32(p,true)===0x02014b50;k++){
    const method=dv.getUint16(p+10,true), csize=dv.getUint32(p+20,true), nlen=dv.getUint16(p+28,true), elen=dv.getUint16(p+30,true), clen=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nlen)); p+=46+nlen+elen+clen;
    if(!want.test(name)||/deleted|orphan|__MACOSX/i.test(name)) continue;
    const start=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true), data=u8.subarray(start,start+csize);
    let bytes;
    if(method===0) bytes=data;
    else if(method===8&&'DecompressionStream' in window) bytes=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else continue;
    out.push({name,text:new TextDecoder().decode(bytes)});
  }
  return out;
}
async function readUploads(files,want){
  const sources=[];
  for(const f of files){
    if(f.size>120e6) throw new Error('big');
    const buf=await f.arrayBuffer(), u=new Uint8Array(buf);
    if(u[0]===0x50&&u[1]===0x4b) sources.push(...await unzipFiles(buf,want)); else sources.push({name:f.name,text:new TextDecoder().decode(u)});
  }
  return sources;
}
function buildTaste(sources){
  const films=new Map(), src=new Set();
  const add=(t,y,k)=>{t=String(t||'').trim(); if(!t) return; const key=t.toLowerCase()+'|'+(y||'');
    const f=films.get(key)||{t,y:String(y||''),r:null,g:[],d:[],fav:false,wl:false};
    if(k.r!=null&&f.r==null) f.r=k.r; if(k.g&&k.g.length) f.g=k.g; if(k.d&&k.d.length) f.d=k.d; if(k.fav) f.fav=true; if(k.wl) f.wl=true; films.set(key,f)};
  const list=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean);
  for(const {name,text} of sources){
    const rows=parseCSV(text); if(!rows.length) continue; const h=Object.keys(rows[0]);
    if(h.includes('Const')){src.add('IMDb'); rows.forEach(r=>{const tt=r['Title Type']||''; if(tt&&!/movie|short|documentary/i.test(tt)) return; const rt=parseFloat(r['Your Rating']); add(r.Title,r.Year,{r:isNaN(rt)?null:rt,g:list(r.Genres),d:list(r.Directors),wl:isNaN(rt)})})}
    else if(h.includes('Letterboxd URI')){src.add('Letterboxd'); const wl=/watchlist/i.test(name); rows.forEach(r=>{const rt=parseFloat(r.Rating); add(r.Name,r.Year,{r:isNaN(rt)?null:rt*2,wl})})}
    else if(h.includes('Favorite Films')){src.add('Letterboxd'); rows.forEach(r=>list(r['Favorite Films']).forEach(t=>add(t,'',{fav:true})))}
  }
  const all=[...films.values()], rated=all.filter(f=>f.r!=null).sort((a,b)=>b.r-a.r||a.t.localeCompare(b.t));
  const tier=(lo,hi,n)=>rated.filter(f=>f.r>=lo&&f.r<=hi).slice(0,n).map(f=>[f.t,f.y,f.r]);
  const top=k=>{const c=new Map(); rated.filter(f=>f.r>=8).forEach(f=>f[k].forEach(x=>c.set(x,(c.get(x)||0)+1))); return [...c].sort((a,b)=>b[1]-a[1]).slice(0,15)};
  return {sources:[...src],rated:rated.length,loved:tier(9,10,80),liked:tier(7,8.5,80),disliked:tier(0,5,40),
    favs:all.filter(f=>f.fav).map(f=>f.t).slice(0,10),genres:top('g'),directors:top('d'),
    watchlist:all.filter(f=>f.wl&&f.r==null).slice(0,150).map(f=>[f.t,f.y])};
}
// Spotify: the "Extended streaming history" zip (every play since you joined) and/or the "Account data"
// zip (the last year of plays, plus YourLibrary.json: your liked songs). Upload either or both at once.
// Counts plays over 30 seconds per artist, all-time, in the last 12 months and in the last 90 days
// (measured back from your latest play in the file), plus liked songs per artist.
// Only these per-artist counts are kept, never the history itself.
function buildSpotify(sources){
  const all=new Map(), y1=new Map(), m3=new Map(), liked=new Map(), bump=(m,a,n=1)=>m.set(a,(m.get(a)||0)+n);
  const plays=[], short=[]; let last='';
  for(const {name,text} of sources){
    let rows; try{rows=JSON.parse(text)}catch(_){continue}
    if(rows&&Array.isArray(rows.tracks)){rows.tracks.forEach(t=>{if(t&&t.artist) bump(liked,t.artist)}); continue}
    if(!Array.isArray(rows)) continue;
    rows.forEach(r=>{
      const a=r.master_metadata_album_artist_name||r.artistName, ms=r.ms_played??r.msPlayed??0, ts=String(r.ts||(r.endTime?r.endTime.replace(' ','T')+':00Z':''));
      if(!a||ms<30e3) return; (r.master_metadata_album_artist_name?plays:short).push([a,ts]); if(ts>last) last=ts;
    });
  }
  // The account-data history repeats the last year of the extended one, so use it only on its own.
  const use=plays.length?plays:short, end=last?Date.parse(last):Date.now();
  const c1=new Date(end-365*864e5).toISOString(), c3=new Date(end-90*864e5).toISOString();
  use.forEach(([a,ts])=>{bump(all,a); if(ts>=c1) bump(y1,a); if(ts>=c3) bump(m3,a)});
  const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n);
  return {v:2,plays:use.length,through:last.slice(0,10),top:top(all,60),recent:top(y1,40),lately:top(m3,20),liked:top(liked,60),likedSongs:[...liked.values()].reduce((x,y)=>x+y,0)};
}
// ----- Connect Spotify (live): sign in once and we read your top artists and liked songs directly -----
// Uses Spotify's sign-in for browser apps (PKCE): no password or secret ever touches this site, and the
// pass Spotify hands back is used once, right here, then thrown away. To refresh, tap Connect again.
// What Spotify gives: your top 50 artists over ~4 weeks, ~6 months and ~1 year (ranked, no play counts),
// the artists you follow, and your liked songs. Kept: names and ranks only, in profile.spotify.live.
const SPID=CFG.SPOTIFY_CLIENT_ID||'', SPSCOPE='user-top-read user-library-read user-follow-read';
const spRedirect=()=>location.origin+location.pathname;
const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function spConnect(){
  const ver=b64u(crypto.getRandomValues(new Uint8Array(48))), st=b64u(crypto.getRandomValues(new Uint8Array(12)));
  const ch=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
  store.set('sp-pkce',JSON.stringify({ver,st,at:Date.now()}));
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:SPID,response_type:'code',redirect_uri:spRedirect(),code_challenge_method:'S256',code_challenge:ch,scope:SPSCOPE,state:st});
}
async function spGet(tok,url){
  const r=await fetch(url,{headers:{Authorization:'Bearer '+tok},signal:AbortSignal.timeout(20000)});
  if(!r.ok) throw new Error('sp-'+r.status); return r.json();
}
// Runs on load when Spotify sends you back with ?code=…
async function spReturn(){
  const q=new URLSearchParams(location.search), code=q.get('code'), err=q.get('error'); let pk=null;
  try{pk=JSON.parse(store.get('sp-pkce')||'null')}catch(_){}
  if(!pk||(!code&&!err)||q.get('state')!==pk.st) return;
  store.set('sp-pkce',''); history.replaceState(null,'',location.pathname+location.hash);
  tsKind='music'; await openTaste('music');
  if(err){tsUp={k:'music',kind:'err',text:'Spotify wasn’t connected: you cancelled, or Spotify said no. Nothing changed.'}; tsRerender(); return}
  tsBusy=true; tsUp={k:'music',kind:'busy',text:'Reading your Spotify…'}; tsRerender();
  try{
    const tr=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:spRedirect(),client_id:SPID,code_verifier:pk.ver})});
    if(!tr.ok) throw new Error('token-'+tr.status);
    const tok=(await tr.json()).access_token, API='https://api.spotify.com/v1/me';
    const tops={}; for(const r of ['short_term','medium_term','long_term']) tops[r]=((await spGet(tok,`${API}/top/artists?time_range=${r}&limit=50`)).items||[]).map(a=>a.name);
    let followed=[]; try{followed=(((await spGet(tok,`${API}/following?type=artist&limit=50`)).artists||{}).items||[]).map(a=>a.name)}catch(_){}
    // Liked songs, newest first: up to 1,000, counted per artist; the newest 200 also count as "lately".
    const liked=new Map(), fresh=new Map(); let url=`${API}/tracks?limit=50`, n=0;
    try{ while(url&&n<1000){const pg=await spGet(tok,url); (pg.items||[]).forEach(it=>{const a=it.track&&it.track.artists&&it.track.artists[0]&&it.track.artists[0].name; if(!a) return; n++;
        liked.set(a,(liked.get(a)||0)+1); if(n<=200) fresh.set(a,(fresh.get(a)||0)+1)}); url=pg.next} }catch(_){ if(!n) throw _ }
    const top=(m,k)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k);
    const at=new Date().toISOString(), prev=tprof('music').spotify||{}, log=Array.isArray(tprof('music').uploads)?tprof('music').uploads:[];
    const sp=Object.assign({},prev,{v:2,liked:top(liked,60),likedSongs:n,live:{at,short:tops.short_term,medium:tops.medium_term,long:tops.long_term,followed,fresh:top(fresh,30)}});
    setProfile('music',{spotify:sp,uploads:[...log,{at,what:`Spotify connected · ${tops.long_term.length} top artists and ${n.toLocaleString()} liked songs`}].slice(-8)});
    tsUp={k:'music',kind:'ok',at:Date.now(),text:`<b>Connected.</b> Read your top artists and ${n.toLocaleString()} liked songs. Tap Refresh from Spotify any time to update.`};
  }catch(e){ console.warn('spotify',e);
    tsUp={k:'music',kind:'err',text:/403/.test(e.message)?'Spotify said this account isn’t on the app’s allowed list yet. Add the email under User Management in the Spotify developer dashboard, then try again.':'Couldn’t read from Spotify just now. Nothing changed. Try Connect again in a minute.'};
  }finally{tsBusy=false; tsRerender()}
}
// Books: Goodreads ("Export Library"), StoryGraph ("Export StoryGraph Library") or Libby ("Timeline", CSV or JSON).
// One row per author: books read, average stars, recent reads, and what's on the to-read shelf.
function buildBooks(sources){
  const A=new Map(), src=new Set(), seen=new Set(), cut=new Date(Date.now()-730*864e5).toISOString().slice(0,10);
  const day=d=>{d=String(d||'').trim().replace(/\//g,'-'); const m=d.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:(isNaN(Date.parse(d))?'':new Date(d).toISOString().slice(0,10))};
  const add=(author,title,o)=>{
    author=String(author||'').replace(/\s+/g,' ').trim(); if(!author||/^unknown/i.test(author)) return;
    const key=author.toLowerCase()+'|'+String(title||'').toLowerCase(); if(seen.has(key)) return; seen.add(key);
    const a=A.get(author)||{n:author,read:0,want:0,stars:[],recent:0}; A.set(author,a);
    if(o.read){a.read++; if(o.stars) a.stars.push(o.stars); if(o.date&&o.date>=cut) a.recent++} else if(o.want) a.want++;
  };
  for(const {name,text} of sources){
    if(/\.json$/i.test(name)){let j; try{j=JSON.parse(text)}catch(_){continue}
      const tl=Array.isArray(j)?j:(j&&j.timeline)||[]; if(!tl.length) continue; src.add('Libby');
      tl.forEach(r=>add(r.author||(r.title&&r.title.author),(r.title&&r.title.text)||r.title,{read:true,date:day(r.timestamp?new Date(r.timestamp).toISOString():'')})); continue}
    const rows=parseCSV(text); if(!rows.length) continue; const h=Object.keys(rows[0]), lc=Object.fromEntries(h.map(x=>[x.toLowerCase(),x]));
    if(h.includes('Exclusive Shelf')){src.add('Goodreads');
      rows.forEach(r=>{const sh=r['Exclusive Shelf'], done=sh==='read'||(+r['Read Count']>0&&sh!=='to-read');
        add(r.Author,r.Title,{read:done||sh==='currently-reading',want:sh==='to-read',stars:+r['My Rating']||0,date:day(r['Date Read'])})})}
    else if(h.includes('Read Status')&&h.includes('Authors')){src.add('StoryGraph');
      rows.forEach(r=>{const st=r['Read Status']; String(r.Authors||'').split(',').forEach(au=>add(au,r.Title,{read:st==='read'||st==='currently-reading',want:st==='to-read',stars:+r['Star Rating']||0,date:day(r['Last Date Read']||String(r['Dates Read']||'').split('-').pop())}))})}
    else if(lc.author&&lc.activity){src.add('Libby');
      rows.forEach(r=>add(r[lc.author],r[lc.title],{read:/borrow|return|finish|listen|read/i.test(r[lc.activity]),date:day(r[lc.timestamp]||'')}))}
  }
  const items=[...A.values()].map(a=>{const avg=a.stars.length?a.stars.reduce((x,y)=>x+y,0)/a.stars.length:0;
    const w=a.read*2+a.stars.reduce((x,y)=>x+Math.max(0,y-3),0)+a.recent+a.want*.5;
    const note=[a.read?`${a.read} read`:'',avg?`avg ${avg.toFixed(1).replace(/\.0$/,'')}★`:'',a.recent?`${a.recent} recent`:'',a.want?`${a.want} to read`:''].filter(Boolean).join(' · ');
    return [a.n,note,Math.round(w*10)/10]}).filter(x=>x[2]>0).sort((x,y)=>y[2]-x[2]||x[0].localeCompare(y[0])).slice(0,60);
  return {src:[...src].join(' and ')||'your file',what:'authors',how:'Ranked by books read, how you rated them, and what you read lately.',items,count:seen.size};
}
// Comedy: Netflix viewing history (Account, then Profile, then Viewing activity, then Download all).
// A stand-up special shows up as "Comic Name: Special Title", with no season or episode, so we count those.
function buildNetflix(sources){
  const C=new Map(); let rows=0;
  for(const {text} of sources){
    const r=parseCSV(text); if(!r.length||!('Title' in r[0])||!('Date' in r[0])) continue;
    r.forEach(x=>{rows++; const m=String(x.Title||'').match(/^([^:]{4,40}): ([^:]{2,80})$/); if(!m) return;
      const who=m[1].trim(), what=m[2].trim();
      if(/season|episode|chapter|series|volume|vol\.|part \d|collection/i.test(what)) return;
      if(!/^[A-Z][\p{L}'.-]+( [A-Z][\p{L}'.-]+){1,3}$/u.test(who)||/^(The|A|An|My|Our|Inside|Live|Love|How|Why|What) /.test(who)) return;
      const c=C.get(who)||new Set(); c.add(what); C.set(who,c)});
  }
  if(!rows) return null;
  const items=[...C].map(([n,s])=>[n,`${s.size} special${s.size===1?'':'s'} · ${[...s].slice(0,2).join(', ')}`,s.size]).sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0])).slice(0,60);
  return {src:'Netflix',what:'comics',how:'Stand-up specials you watched, by comic. Tap ✕ on anything that isn’t a comic.',items,count:rows};
}
// Anything else: a plain list or a spreadsheet (one name per line, or a column called name, title,
// artist, author, comic, team, show or breed). Names that repeat rank higher.
function buildList(sources,k){
  const C=new Map(); let n=0;
  const bump=v=>{v=String(v||'').replace(/^\s*(?:[-*•]|\d+[.)])\s*/,'').replace(/\s+/g,' ').trim(); if(!v||v.length>80) return; n++;
    const key=v.toLowerCase(), c=C.get(key)||{n:v,c:0}; c.c++; C.set(key,c)};
  for(const {name,text} of sources){
    if(/\.csv$/i.test(name)||/,/.test(text.split(/\r?\n/)[0]||'')){const r=parseCSV(text); if(!r.length) continue;
      const h=Object.keys(r[0]), col=h.find(x=>/^(name|title|artist|author|comic|comedian|performer|team|show|breed)s?$/i.test(x.trim()))||h.find(x=>/name|title|artist|author|comic|team|show|breed/i.test(x))||h[0];
      r.forEach(x=>bump(x[col]))}
    else text.split(/\r?\n/).forEach(bump);
  }
  let items=[...C.values()];
  if(k==='sports'){ // Only names that match a team we know, so a tick can follow.
    items=items.map(x=>{const t=sportsList().find(([id,l])=>x.n.toLowerCase().includes(l.toLowerCase())||l.toLowerCase().includes(x.n.toLowerCase()));return t?{n:t[1],c:x.c}:null}).filter(Boolean);
    const m=new Map(); items.forEach(x=>m.set(x.n,(m.get(x.n)||0)+x.c)); items=[...m].map(([nm,c])=>({n:nm,c}));
  }
  return {src:'your list',what:{music:'artists',movies:'films',stage:'shows',comedy:'comics',books:'authors',sports:'teams',dogs:'dogs',food:'kinds of food',activities:'activities',fitness:'classes or sports',beaches:'beaches',daytrips:'places',holidays:'holidays'}[k]||'names',
    how:'Names that come up more often rank higher.',count:n,
    items:items.sort((a,b)=>b.c-a.c||a.n.localeCompare(b.n)).slice(0,60).map(x=>[x.n,x.c>1?`${x.c} times in your file`:'In your file',x.c])};
}

// ----- Drawing the page -----
function tsNav(){
  const P=progressOf();
  $('ts-nav').innerHTML=TKINDS.map(([k,l,ic])=>`<button type="button" class="ts-tab" data-tskind="${k}" aria-current="${k===tsKind}"><span class="ti" aria-hidden="true">${SVG(ICONS[ic],18)}</span><span>${esc(l)}</span>${ringFor(k,P)}</button>`).join('');
  $('ts-meter').innerHTML=meterBlock();
}
const MINE={music:'Your artists',movies:'Your films and directors',stage:'Your shows',comedy:'Your comics',books:'Your authors and topics',dogs:'Your animals',food:'Your food and drink',fitness:'Your classes and sports',beaches:'Your beaches',daytrips:'Your places',holidays:'Your holidays'};
function chipList(k){
  const c=TCOPY[k], likes=likesOf(k), guess=isGuess(k), from=fromOf(k), t=topOf(k);
  const bell=c.track?'<span class="bell" aria-hidden="true">🔔</span>':'';
  const g=n=>guess||from[n.toLowerCase()]==='guess';
  const kept=!guess&&likes.some(n=>from[n.toLowerCase()]==='guess');
  return `<div class="ts-blk mineblk">
    <div class="ts-h"><h3>${guess&&likes.length?esc(c.h):esc(MINE[k]||c.h)}</h3>${guess&&likes.length?'<span class="guess">Our guess</span>':'<span class="srcpill you">From you</span>'}</div>
    <p class="muted small mine-sub">${guess&&likes.length?'Our starting guess. Remove what’s off, or add your own: names you add count most.':c.mine?c.mine:`Typed by you. These count most${c.track?': we check every name for LA dates each Monday and Thursday':': a show by anyone here makes your top picks'}.`}</p>
    ${likes.length?`<ul class="tlikes" aria-label="${esc(MINE[k]||c.h)}">${likes.map((x,i)=>`<li class="tlike${c.track?' trk':''}${!guess&&g(x)?' kept':''}">${bell}${!guess&&g(x)?`<button type="button" class="tl-n" data-tsmine="${i}" title="Our guess: tap to make it yours">${esc(x)}</button>`:`<span>${esc(x)}</span>`}<button type="button" data-tsdel="${i}" aria-label="Remove ${esc(x)}">✕</button></li>`).join('')}</ul>`
      :`<p class="muted small ts-empty">${t?`Nothing yet. Tap <b>+</b> on any of the ${esc(t.what)} below to make it a must-know, or type one.`:k==='comedy'?'Nobody yet. Who would you drop everything to see?':k==='books'?'Nobody yet. Whose talk would you hate to miss?':k==='dogs'?'Nothing yet. Tap a few animals below, or add a breed.':IDEAS[k]?'Nothing yet. Tap a few ideas below, or add your own.':'Nothing yet. Add a few, or leave it: we learn from what you heart and book (below).'}</p>`}
    ${kept?'<p class="muted small kept-key">Dashed ones are our guesses you kept: they count as a like, not a must-know. Tap one to make it yours.</p>':''}
    ${nearMisses(k).map(([a,b])=>`<p class="fstat dym"><span>Did you mean <b>${esc(b)}</b>? That’s how your ${esc(t.src)} spells it.</span><button type="button" class="linkbtn" data-dym="${esc(a)}" data-dymto="${esc(b)}">Use ${esc(b)}</button></p>`).join('')}
    <form class="tadd" data-tsadd><label class="vh" for="ts-add">${esc(c.add)}</label><input id="ts-add" class="ts-in" type="text" maxlength="1200" placeholder="${esc(c.add)}, or paste a list…" autocomplete="off" enterkeyhint="done"><button type="submit" class="pbtn ghost">Add</button></form><p class="tadd-hint">Add several at once by separating them with commas.</p>
  </div>`;
}
// ----- Activities (Dec 3, 2026): things you love doing, and things you want to try -----
// Two short lists in one row (kind 'activities'): profile.likes = "Love doing", profile.tries = "Want to try".
// Typed only (no upload). An activity makes a card only when something dated is happening (a seasonal
// rink, a guided hike, an intro class you book): the written rule is in whats-on-instructions.md, "Activities".
const ACT_IDEAS=['Hiking','Beach days','Bike rides','Ice skating','Archery','Kayaking','Climbing','Pottery','Cooking class','Stargazing'];
function triesOf(){
  const p=tprof('activities');
  if(Array.isArray(p.tries)) return p.tries;
  if(Array.isArray(p.likes)) return [];
  return (SEED[who()]||SEED.harlan).activitiesTry||[];
}
function saveActs(love,tries,mine=[]){
  const from=fromOf('activities');
  if(isGuess('activities')) [...likesOf('activities'),...triesOf()].forEach(n=>{from[n.toLowerCase()]='guess'});
  mine.forEach(n=>{delete from[String(n).toLowerCase()]});
  const keep=new Set([...love,...tries].map(n=>n.toLowerCase())); Object.keys(from).forEach(x=>{if(!keep.has(x)) delete from[x]});
  setProfile('activities',{likes:love.slice(-40),tries:tries.slice(-40),from});
}
function activitiesBlock(){
  const guess=isGuess('activities'), from=fromOf('activities'), love=likesOf('activities'), tries=triesOf();
  const g=n=>guess||from[n.toLowerCase()]==='guess';
  const have=new Set([...love,...tries].map(nkey));
  const list=(which,l,label)=>l.length?`<ul class="tlikes" aria-label="${esc(label)}">${l.map((x,i)=>`<li class="tlike${!guess&&g(x)?' kept':''}">${!guess&&g(x)?`<button type="button" class="tl-n" data-actmine="${which}:${i}" title="Our guess: tap to make it yours">${esc(x)}</button>`:`<span>${esc(x)}</span>`}<button type="button" data-actmove="${which}:${i}" class="act-mv" aria-label="${which==='love'?`Move ${esc(x)} to Want to try`:`Move ${esc(x)} to Love doing`}" title="${which==='love'?'Move to Want to try':'Move to Love doing'}">${which==='love'?'↓':'↑'}</button><button type="button" data-actdel="${which}:${i}" aria-label="Remove ${esc(x)}">✕</button></li>`).join('')}</ul>`
    :`<p class="muted small ts-empty">${which==='love'?`Nothing yet. What do ${solo()?'you':'you two'} do on a good day off?`:'Nothing yet. What have you always meant to try?'}</p>`;
  const form=(which,ph)=>`<form class="tadd" data-actadd="${which}"><label class="vh" for="act-${which}">${esc(ph)}</label><input id="act-${which}" class="ts-in" type="text" maxlength="400" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="done"><button type="submit" class="pbtn ghost">Add</button></form><p class="tadd-hint">Add several at once by separating them with commas.</p>`;
  const ideas=ACT_IDEAS.filter(n=>!have.has(nkey(n)));
  const kept=!guess&&[...love,...tries].some(n=>from[n.toLowerCase()]==='guess');
  return `<div class="ts-blk mineblk actblk">
    <div class="ts-h"><h3>Love doing</h3>${guess?'<span class="guess">Our guess</span>':'<span class="srcpill you">From you</span>'}</div>
    <p class="muted small mine-sub">${guess?'Our starting guess. Remove what’s off, or add your own.':'Dated versions of these get a ✦ and a why line: a guided hike, a seasonal rink, a race or ride.'}</p>
    ${list('love',love,'Love doing')}
    ${form('love','Add something you love doing')}
    <div class="ts-h act-h2"><h3>Want to try</h3></div>
    <p class="muted small mine-sub">We look for dated intro classes you can book, with gear included where possible.</p>
    ${list('try',tries,'Want to try')}
    ${form('try','Add something you want to try')}
    ${kept?'<p class="muted small kept-key">Dashed ones are our guesses you kept. Tap one to make it yours.</p>':''}
    ${ideas.length?`<div class="act-ideas"><p class="muted small">Ideas. Tap to add to Love doing, or use ↓ to move one to Want to try:</p><div class="act-sug">${ideas.map(n=>`<button type="button" class="act-s" data-actsug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div></div>`:''}
  </div>`;
}
// ----- Ideas to tap (Dec 4, 2026): per section, and per city for beaches and day trips -----
const IDEAS={
  food:()=>['Tasting menus','Chef and winemaker dinners','Pop-ups and supper clubs','Food trucks','Food festivals','Farmers markets','Wine','Cocktails','Craft beer','Coffee','Mexican','Japanese','Italian','Vegetarian'],
  fitness:()=>['Yoga','Pilates','Running and run clubs','Calisthenics','HIIT','Barre','Spin','Boxing','Climbing','Dance','Swimming','Meditation and sound baths'],
  beaches:()=>GUEST()?(HH.city==='sb'?['East Beach','Butterfly Beach','Leadbetter Beach','Arroyo Burro (Hendry’s)','Carpinteria State Beach','Goleta Beach','El Capitán']:[])
    :['Santa Monica','Zuma','El Matador','Manhattan Beach','Hermosa Beach','Venice','Will Rogers','Leo Carrillo'],
  daytrips:()=>GUEST()?(HH.city==='sb'?['Ojai','Solvang','Los Olivos','Santa Ynez','Ventura','San Luis Obispo','Pismo Beach','Cambria']:[])
    :['Ojai','Santa Barbara','Palm Springs','Big Bear','Catalina','Temecula','Joshua Tree','Laguna Beach'],
  dogs:()=>['Dogs','Cats','Horses','Farm animals and petting zoos','Zoo events','Aquarium','Birds','Rabbits','Reptiles'],
  holidays:()=>['Halloween','Día de los Muertos','Thanksgiving','Christmas','Hanukkah','New Year’s Eve','Lunar New Year','Valentine’s Day','St. Patrick’s Day','Earth Day','Cinco de Mayo','Pride','Fourth of July','Diwali']
};
function ideasBlock(k){
  const f=IDEAS[k]; if(!f) return '';
  const have=new Set(likesOf(k).map(nkey)), l=f().filter(n=>!have.has(nkey(n)));
  if(!l.length) return '';
  const near=(k==='beaches'||k==='daytrips')?` near ${cityName()}`:'';
  return `<div class="ts-blk act-ideas"><p class="muted small">Ideas${esc(near)}. Tap to add:</p><div class="act-sug">${l.map(n=>`<button type="button" class="act-s" data-tsidea="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div></div>`;
}
// Day trips: how far is too far, one way. Saved as profile.range in minutes; 2 hours until you pick.
const RANGES=[[60,'Up to 1 hr'],[120,'Up to 2 hrs'],[180,'Up to 3 hrs']];
function rangeBlock(k){
  if(k!=='daytrips') return '';
  const r=+tprof('daytrips').range||120;
  return `<div class="ts-blk"><div class="ts-h"><h3>How far?</h3><span class="muted small">Each way</span></div><div class="seg trange" role="group" aria-label="How far for a day trip">${RANGES.map(([m,l])=>`<button type="button" data-tsrange="${m}" aria-pressed="${r===m}">${l}</button>`).join('')}</div></div>`;
}
function venueBlock(k){
  if(k==='movies'){
    const ths=(MOV.theaters||[]);
    if(!ths.length) return '';
    // The count says how many are picked, so nine choices under "up to 3" never reads as nine saved.
    // At the cap, the rest dim (still tappable: a tap says to unpick one first).
    const n=myTh.length, full=n>=MAXTH;
    return `<div class="ts-blk"><div class="ts-h"><h3>Your theaters</h3><span class="thcount${n?' on':''}">${n} of ${MAXTH} picked</span></div>
      <p class="muted small">${n?(full?'That’s your 3. Tap one to swap it out.':`Pick up to ${MAXTH} you’d actually go to.`):`Pick up to ${MAXTH} you’d actually go to. Until you do, showtimes cover all ${ths.length}.`} The one place venues act as a filter: showtimes focus on these.</p>
      <div class="vchips">${ths.map(t=>{const on=myTh.includes(t.id);return `<button type="button" class="vchip${on?' fav':full?' capped':''}" data-tsth="${esc(t.id)}" aria-pressed="${on}">${on?'✓ ':''}${esc(t.short||t.name)}${t.valley?' <small>Valley</small>':''}</button>`}).join('')}</div></div>`;
  }
  const base=venuesFor(k); if(!base) return '';
  const v=venuesOf(k), list=[...base,...v.fav.filter(n=>!base.includes(n)),...v.avoid.filter(n=>!base.includes(n))];
  const vw=VEN_WORD[k]||['Venues you like','venues','a venue'];
  return `<div class="ts-blk" id="ts-ven"><div class="ts-h"><h3>${vw[0]}</h3><span class="muted small">Optional</span></div>
    <p class="muted small">${list.length?'Type any you like, or tap one: once for a favorite, twice to skip it.':'Type any you like.'} Nothing gets hidden, it only nudges the picks.</p>
    <div class="vchips">${list.map(n=>{const st=v.fav.includes(n)?'fav':v.avoid.includes(n)?'avoid':'';return `<button type="button" class="vchip ${st}" data-tsven="${esc(n)}" aria-label="${esc(n)}${st==='fav'?', favorite':st==='avoid'?', skip':''}">${st==='fav'?'♥ ':st==='avoid'?'✕ ':''}${esc(n)}</button>`}).join('')}</div>
    <form class="tadd venadd" data-tsvenadd><label class="vh" for="ts-venadd">Add ${vw[2]}</label><input id="ts-venadd" class="ts-in" type="text" maxlength="400" placeholder="Add ${vw[2]}, or paste a list…" autocomplete="off" enterkeyhint="done"><button type="submit" class="pbtn ghost">Add</button></form><p class="tadd-hint">Add several at once by separating them with commas.</p></div>`;
}
// Uploads: a visible card at the top of Music and Movies, so it's clear you can add a file.
// It shows what you've uploaded before (the upload log) and its own status: busy, ✓ done, or a problem,
// in the same green / amber style as the password and sign-in steps.
const UPICON='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>';
let tsUp=null; // {k, kind:'busy'|'ok'|'err', text}
const UPCOPY={
  music:{t:'Upload your Spotify history',s:'The richest way in. We rank the artists you actually play and show you the list we use.',btn:'Choose Spotify file',src:'Spotify',
    accept:'.zip,.json,application/json,application/zip',
    how:'<li>On spotify.com, open <b>Account</b>, then <b>Privacy settings</b>.</li><li>Request <b>Extended streaming history</b> (every play, the best ranking) and <b>Account data</b> (adds your liked songs). Spotify emails each zip, usually within a few days.</li><li>Upload one or both zips as they are, together or one at a time.</li>'},
  movies:{t:'Upload your IMDb or Letterboxd ratings',s:'The richest way in. Your ratings tell us which films and directors you love, so picks can name them.',btn:'Choose file',src:'IMDb or Letterboxd',
    accept:'.csv,.zip,text/csv,application/zip,application/x-zip-compressed',
    how:'<li><b>IMDb</b> (on a computer): your name, then <b>Your ratings</b>, then <b>⋮</b> and <b>Export</b>. Download the CSV from imdb.com/exports.</li><li><b>Letterboxd</b>: Settings, then <b>Data</b>, then <b>Export your data</b>. Upload the zip as is.</li>'},
  books:{t:'Upload your Goodreads library',s:'We rank the authors you read and rate highest, and check each one for LA talks.',btn:'Choose Goodreads file',src:'Goodreads, StoryGraph or Libby',
    accept:'.csv,.json,.zip,text/csv,application/json,application/zip',
    how:'<li><b>Goodreads</b> (on a computer): <b>My Books</b>, then <b>Import and export</b> under Tools, then <b>Export Library</b>. Upload the CSV.</li><li><b>StoryGraph</b>: your profile, then <b>Manage account</b>, then <b>Export StoryGraph Library</b>.</li><li><b>Libby</b> (audiobooks too): <b>Shelf</b>, then <b>Timeline</b>, then <b>Actions</b> and <b>Export timeline</b> as a spreadsheet.</li>'},
  comedy:{t:'Upload your Netflix viewing history',s:'We find the stand-up specials you watched and rank the comics, then check each one for LA dates.',btn:'Choose Netflix file',src:'Netflix or a list',
    accept:'.csv,.txt,text/csv,text/plain',
    how:'<li>On netflix.com, open <b>Account</b>, then <b>Profiles</b>, your profile, and <b>Viewing activity</b>.</li><li>Scroll down and tap <b>Download all</b>. Upload that CSV.</li><li>Or upload any list of comics, one per line.</li>'},
  stage:{t:'Upload a list of shows',s:'Any list works: shows you’ve seen, a notes file, a spreadsheet. We rank what comes up most.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One show, company or kind of show per line, or a spreadsheet with a <b>Title</b> or <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  sports:{t:'Upload a list of games or teams',s:'A spreadsheet of games you’ve been to, or a plain list. We count the teams and you can tick them.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One team or game per line, or a spreadsheet with a <b>Team</b> column.</li><li>Ticket apps don’t offer an export, so a quick list from your order history works best.</li>'},
  dogs:{t:'Upload a list of dogs',s:'Breeds, sizes or ages, one per line. We rank what comes up most.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One breed, size or age per line, or a spreadsheet with a <b>Breed</b> column.</li>'},
  food:{t:'Upload a list of food you love',s:'Any list works: cuisines, kinds of food events, a notes file. We rank what comes up most.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One cuisine or kind of food event per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  activities:{t:'Upload a list of activities',s:'Any list works: hobbies, things you do, things you want to try. We rank what comes up most.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One activity per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  fitness:{t:'Upload a list of classes or sports',s:'Any list works: classes you take, sports you play, races you’ve run. We rank what comes up most.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One class or sport per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  beaches:{t:'Upload a list of beaches',s:'Any list of beaches you love, one per line.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One beach per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  daytrips:{t:'Upload a list of places',s:'Any list of towns and places worth the drive, one per line.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One place per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'},
  holidays:{t:'Upload a list of holidays',s:'Any list of the holidays you celebrate, one per line.',btn:'Choose file',src:'your list',
    accept:'.csv,.txt,text/csv,text/plain',how:'<li>One holiday per line, or a spreadsheet with a <b>Name</b> column.</li><li>Export a notes list as text, or a spreadsheet as CSV.</li>'}
};
function upDate(iso){const d=new Date(iso);return isNaN(d)?'':`${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}`}
function uploadLog(k){
  const p=tprof(k); let log=Array.isArray(p.uploads)?p.uploads.slice():[];
  // Uploads made before the log existed still count.
  if(!log.length&&k==='music'&&p.spotify&&p.spotify.plays) log=[{at:TASTE.music.updated_at,what:`Spotify · ${p.spotify.plays.toLocaleString()} plays`}];
  if(!log.length&&k==='movies'&&p.rated) log=[{at:TASTE.movies.updated_at,what:`${(p.sources||[]).join(' and ')||'Ratings'} · ${p.rated} rated films`}];
  return log.slice(-4).reverse();
}
const DATAICON='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 20V12M12 20V5M19 20v-9"/></svg>';
let topOpen=new Set(); // sections where "Show all" is open
// The ranked list from your upload: what the picks lean on, kept apart from what you typed.
function topList(k,t){
  const fr=fromOf(k), mine=new Set(likesOf(k).filter(x=>fr[x.toLowerCase()]!=='guess').map(nkey)), on=k==='sports'?new Set(teamsOf().map(id=>(sportsList().find(s=>s[0]===id)||[])[1])):null;
  const open=topOpen.has(k), rows=open?t.items:t.items.slice(0,TOPN);
  const row=(x,i)=>{const have=on?on.has(x.n):mine.has(nkey(x.n));
    return `<li><span class="tr-n" aria-hidden="true">${i+1}</span><span class="tr-b"><b>${esc(x.n)}${x.hot?' <i class="tr-hot">On repeat</i>':''}</b>${x.note?`<small>${esc(x.note)}</small>`:''}</span>
      <span class="tr-act">${have?`<span class="tr-in" title="${on?'Ticked':'In your list'}">✓ ${on?'Ticked':'Yours'}</span>`:`<button type="button" class="tr-add" data-topadd="${esc(x.n)}" aria-label="Add ${esc(x.n)} to your list">+</button>`}<button type="button" class="tr-x" data-topskip="${esc(x.n)}" aria-label="Don’t use ${esc(x.n)}">✕</button></span></li>`};
  return `<div class="topblk">
    <div class="ts-h"><h4>${open||t.items.length<=TOPN?`All ${t.items.length}`:`Top ${TOPN}`} ${esc(t.what)} we use</h4><span class="srcpill data">${DATAICON}From your data</span></div>
    ${t.how?`<p class="muted small tb-how">${esc(t.how)}</p>`:''}
    ${t.items.length?`<ol class="toplist">${rows.map(row).join('')}</ol>`:'<p class="muted small">Nothing we could use came out of this file yet.</p>'}
    ${t.items.length>TOPN?`<button type="button" class="linkbtn tb-more" data-topall="${k}" aria-expanded="${open}">${open?`Show top ${TOPN} only`:`Show all ${t.items.length}`}</button>`:''}
    ${t.skipped.length?`<p class="small muted tb-skip">Not using: ${t.skipped.map(x=>`<button type="button" class="linkbtn" data-topunskip="${esc(x.n)}" aria-label="Use ${esc(x.n)} again">${esc(x.n)} ↺</button>`).join(', ')}</p>`:''}
    <p class="small muted tb-key"><b>+</b> moves one into your list, so it counts most. <b>✕</b> tells us to stop using it.</p>
  </div>`;
}
function uploadCard(k){
  const c0=UPCOPY[k]; if(!c0) return ''; const c=Object.assign({},c0,{t:cityText(c0.t),s:cityText(c0.s)});
  const log=uploadLog(k), st=tsUp&&tsUp.k===k&&!(tsUp.kind==='ok'&&Date.now()-tsUp.at>OK_MS)?tsUp:null, t=topOf(k);
  const p=tprof(k), has=!!(log.length||t);
  const sum=k==='music'&&p.spotify&&(p.spotify.plays||p.spotify.likedSongs)?[p.spotify.plays?`${p.spotify.plays.toLocaleString()} plays`:'',p.spotify.likedSongs?`${p.spotify.likedSongs.toLocaleString()} liked songs`:''].filter(Boolean).join(' and '):k==='movies'&&p.rated?`${p.rated} rated films`:k==='music'&&p.spotify&&p.spotify.live?'Connected':p.top&&p.top.count?`${p.top.count.toLocaleString()} ${k==='books'?'books':p.top.src==='Netflix'?'titles watched':'lines'}`:'';
  const last=log[0];
  const loved=k==='movies'&&p.loved?p.loved.slice(0,4).map(x=>x[0]):[];
  return `<section class="upcard${has?' has':''}" data-tsdrop="${k}" aria-labelledby="up-h">
    <div class="up-top"><span class="up-i">${has?DATAICON.replace(/14/g,'20'):UPICON}</span>
      <div class="up-t"><h3 id="up-h">${has?`From your ${esc(t?t.src:c.src)}`:esc(c.t)}</h3><p>${has?`${sum?esc(sum):'Uploaded'}${last&&last.at?`, uploaded ${esc(upDate(last.at))}`:''}. Upload a newer file any time.`:esc(c.s)}</p></div></div>
    ${t?topList(k,t):''}
    ${loved.length?`<p class="small up-loved">Films you loved: ${loved.map(esc).join(', ')}</p>`:''}
    ${k==='music'&&SPID?`<div class="up-act sp-act"><button type="button" class="pbtn sp-btn" data-spconnect>${p.spotify&&p.spotify.live?'Refresh from Spotify':'Connect Spotify'}</button><span class="small muted">${p.spotify&&p.spotify.live?`Last read ${esc(upDate(p.spotify.live.at))}. `:''}Live and up to date: your top artists right now, plus liked songs. The file below adds full play counts.</span></div>`:''}
    <div class="up-act"><label class="filebtn up-btn"><input type="file" data-tsfile="${k}" accept="${c.accept}" multiple>${UPICON}<span>${has?'Upload a newer file':esc(c.btn)}</span></label><span class="up-drop">or drop it here</span></div>
    ${st?`<p class="fstat ${st.kind}" role="status" aria-live="polite">${st.kind==='ok'?'<span aria-hidden="true">✓</span> ':st.kind==='err'?WARN:''}<span>${st.text}</span></p>`:''}
    <details class="up-how"><summary>${log.length?'Upload log and how to get the file':'How to get the file'}</summary>
      ${log.length?`<div class="uplog"><ol>${log.map(u=>`<li><span class="ul-d">${esc(upDate(u.at))}</span><span>${esc(u.what)}${u.added?` · added ${u.added}`:''}</span></li>`).join('')}</ol></div>`:''}
      <ol class="ts-steps">${c.how}</ol>
      <p class="small">Your file is read right here on your device. Only the short ranked list is saved, never the file. Screenshots work too: send them to Claude in the project chat.</p></details>
    ${k==='movies'?`<label class="small up-l" for="ts-link">Or paste your Letterboxd or IMDb profile link</label><input type="url" id="ts-link" class="ts-in" placeholder="letterboxd.com/you or imdb.com/user/ur…" autocomplete="off" value="${esc(p.link||'')}">`:''}
  </section>`;
}
function sportsBlock(){
  const on=new Set(teamsOf());
  return `<div class="ts-blk"><div class="ts-h"><h3>${esc(TCOPY.sports.h)}</h3>${isGuess('sports')&&sportsSeed().length?'<span class="guess">Our guess</span>':''}</div>
    <div class="tteams">${sportsList().map(([id,l])=>`<button type="button" class="tteam" data-tsteam="${id}" aria-pressed="${on.has(id)}"><i class="ck" aria-hidden="true">✓</i>${esc(l)}</button>`).join('')}</div>
    <p class="muted small">Club seats and premium experiences get flagged first, whatever the team.</p></div>`;
}
// ----- Sources: what the refresh reads, plus any site you add -----
// The rule (Harlan, Dec 3, 2026): "What we already read" lists every site and venue a refresh reads,
// grouped like la-weekends/whats-on-instructions.md ("Sources to check", plus Movies and Sports).
// Add a source there, add it here in the same change. Movie theaters come straight from
// events.json (movies.theaters), so the list always matches "Your theaters" without a second copy.
// A browser can't open other websites for us (they block it), so adding a source asks a small
// Supabase function, check-source, to open it the way the refresh will and say plainly whether
// it worked. The next Monday or Thursday refresh then reads it for real and records what it found.
const BUILTIN=[
  ['Roundups',[['We Like LA','welikela.com'],['Secret Los Angeles','secretlosangeles.com'],['TimeOut LA','timeout.com'],['LAMag','lamag.com'],['Do LA','dolosangeles.com'],['Discover LA','discoverlosangeles.com'],['TTDILA','ttdila.com'],['OnesToWatch','onestowatch.com'],['Resident Advisor','ra.co']]],
  ['The Valley',[['SFV Local','sfvlocal.com'],['My Valley Pass','myvalleypass.com']]],
  ['Books & talks',[['LA Literature','losangelesliterature.com'],['Book Club Chat','bookclubchat.com'],['Vroman’s','vromansbookstore.com'],['Book Soup','booksoup.com'],['Skylight Books','skylightbooks.com'],['Chevalier’s','chevaliersbooks.com'],['Village Well','villagewell.com'],['Zibby’s Bookshop','zibbysbookshop.com'],['Now Serving','nowservingla.com'],['Beyond Baroque','beyondbaroque.org'],['Library Foundation ALOUD','lfla.org'],['Live Talks LA','livetalksla.org'],['The Last Bookstore','lastbookstorela.com']]],
  ['Music venues',[['Troubadour','troubadour.com'],['The Wiltern','wiltern.com'],['Hollywood Palladium','hollywoodpalladium.com'],['The Bellwether','thebellwetherla.com'],['The Roxy','theroxy.com'],['Hollywood Bowl (May–Oct)','hollywoodbowl.com'],['Greek Theatre (Apr–Oct)','lagreektheatre.com'],['Hollywood Forever','hollywoodforever.com'],['Cinespia (May–Oct)','cinespia.org'],['The Regent','theregentdtla.com'],['The Echo and Echoplex','theecho.com'],['The Fonda','fondatheatre.com'],['Teragram Ballroom','teragramballroom.com'],['Lodge Room','lodgeroomhlp.com'],['Moroccan Lounge','themoroccan.com'],['Kulak’s Woodshed','kulakswoodshed.com'],['The Soraya','thesoraya.org'],['Songkick LA','songkick.com']]],
  ['Comedy',[['The Comedy Store','thecomedystore.com'],['Laugh Factory','laughfactory.com'],['Hollywood Improv','improv.com'],['UCB','ucbcomedy.com'],['Flappers','flapperscomedy.com'],['The Starlight',''],['Largo','largo-la.com'],['Dynasty Typewriter','dynastytypewriter.com']]],
  ['Museums',[['LACMA','lacma.org'],['The Broad','thebroad.org'],['MOCA','moca.org'],['Hammer','hammer.ucla.edu'],['Getty','getty.edu'],['Academy Museum','academymuseum.org']]],
  ['Movies',[]], // filled from events.json: every theater in "Your theaters", plus the sites below
  ['Sports',[['Kings','nhl.com'],['Ducks','nhl.com'],['Lakers','nba.com'],['LAFC','lafc.com'],['Galaxy','lagalaxy.com'],['Dodgers','mlb.com'],['Any other team you tick','']]],
  ['Dogs & adoption',[['LA Animal Services','laanimalservices.com'],['LA County Animal Care','animalcare.lacounty.gov'],['Best Friends LA','bestfriends.org'],['Wags & Walks','wagsandwalks.org'],['Pasadena Humane','pasadenahumane.org'],['Burbank Animal Shelter','burbankca.gov'],['Volunteers of the Burbank Animal Shelter','thevbas.org'],['Amazing Dogs Rescue','amazingdogsrescue.org']]],
  ['Beach, bike & food',[['CicLAvia','ciclavia.org'],['South Bay and Santa Monica calendars',''],['Partiful LA food','partiful.com']]]
];
const MOVIESITES=[['American Cinematheque','americancinematheque.com'],['Laemmle','laemmle.com'],['Box Office Mojo (what opens wide)','boxofficemojo.com']];
// The groups as shown: Movies lists each theater by name (from the data), then the sites its times come from.
// Another household's sources come from its own feed: the city scout writes `sources` (same shape as
// BUILTIN) and `sourcesOther` (same shape as OTHERWAY), so each city's list lives with its data.
const builtinGroups=()=>GUEST()?(Array.isArray(DATA.sources)?DATA.sources:[]):BUILTIN.map(([g,l])=>g!=='Movies'?[g,l]:[g,[...(MOV.theaters||[]).map(t=>[t.name,hostOf(t.url)]),...MOVIESITES]]);
// Read another way, or not at all, and why. Shown so it's clear nothing is quietly skipped.
const otherWay=()=>GUEST()?(Array.isArray(DATA.sourcesOther)?DATA.sourcesOther:[]):OTHERWAY;
const OTHERWAY=[
  ['Reddit','reddit.com','From your screenshots: Reddit blocks automated readers, so drop screenshots of the weekly threads in the project chat.'],
  ['Thrillist','thrillist.com','Blocks automated readers.'],['Meetup','meetup.com','Blocks automated readers.'],
  ['BucketListers','bucketlisters.com','Its LA page errors.'],['MomsLA','momsla.com','Mostly kid-focused, so it’s skipped.']
];
// What the last refresh managed to read (Harlan, Dec 3, 2026): a ✓ line with how many read fine, and the
// ones that didn't fully work tucked in an expandable with the reason for each. Each refresh writes
// `sourceRun` {at, ok:[names], partly:[{name,why}], failed:[{name,why}]} in events.json. Older data
// without it falls back to the "Sources" panel the refresh writes (its Reached / Partly / Not reached lines).
function lastRun(){
  const r=DATA.sourceRun;
  if(r&&Array.isArray(r.ok)){
    const bad=[...(r.partly||[]).map(x=>[x,'Partly read']),...(r.failed||[]).map(x=>[x,'Not reached'])];
    return {at:r.at, okN:r.ok.length, okList:r.ok.map(esc).join(', '), badN:bad.length,
      badHtml:`<ul class="srcgroups">${bad.map(([x,k])=>`<li><b>${esc(x.name)}</b><span><em class="srckind">${k}.</em> ${esc(x.why||'')}</span></li>`).join('')}</ul>`};
  }
  const pnl=(DATA.panels||[]).find(p=>/source/i.test(p.title)); if(!pnl) return null;
  const tpl=document.createElement('template'); tpl.innerHTML=sanitize(pnl.html);
  const ps=[...tpl.content.querySelectorAll('p')], okP=ps.find(x=>/^\s*reached/i.test(x.textContent));
  const rest=ps.filter(x=>x!==okP); if(!okP&&!rest.length) return null;
  return {at:DATA.updated, okN:0, okList:okP?esc(okP.textContent.replace(/^\s*reached:?\s*/i,'')):'', badN:rest.length?-1:0, badHtml:rest.map(x=>x.outerHTML).join('')};
}
function runBlock(){
  const r=lastRun(); if(!r) return '';
  const when=r.at?`Last refresh, ${esc(dayLabel(dt(r.at)))}`:'Last refresh';
  return `<div class="srcrun">
    <details class="src-okd"><summary><span class="src-ok"><span aria-hidden="true">✓</span> <b>${when}:</b> ${r.okN?`${r.okN} read fine`:'what read fine'}</span></summary><p class="small muted">${r.okList}</p></details>
    ${r.badN?`<details class="src-bad"><summary><span aria-hidden="true">⚠</span> ${r.badN>0?`${r.badN} didn’t fully work`:'Some didn’t fully work'}</summary>${r.badHtml}</details>`:''}
  </div>`;
}
const srcList=()=>Array.isArray(tprof('sources').added)?tprof('sources').added:[];
// ----- Sources by place (Dec 2, 2026; Harlan chose option 1) -----
// Taste belongs to you and goes everywhere; sources belong to a place. Each source you add carries
// place: 'la' (also when missing, for older ones), 'all' (Everywhere: checked on every trip) or a trip
// place's key ("palo alto, ca"), so a source added for Palo Alto is there again on your next visit.
// Trip runs write what they read into the trip feed's `sources` [{name,url,what,ok,note}], shown here as
// "Found on your trip". The place chips appear once there's a trip; with none, Sources looks as before.
let srcPlace='la';
const placeKey=t=>String(placeName(t)).trim().toLowerCase();
const srcPlaceOf=x=>x.place||'la';
function srcPlaces(){
  const seen=new Map();
  for(const t of TRIPS){const k=placeKey(t); if(!seen.has(k)) seen.set(k,{key:k,label:placeShort(t),trips:[]}); seen.get(k).trips.push(t)}
  return [...seen.values()];
}
const tripSourcesFor=key=>{const out=[];for(const p of srcPlaces()) if(p.key===key) for(const t of p.trips){const d=TRIPDATA.get(t.id); if(d&&Array.isArray(d.sources)) out.push({t,list:d.sources})} return out};
const hostOf=u=>{try{return new URL(/^https?:\/\//i.test(u)?u:'https://'+u).hostname.replace(/^www\./,'').toLowerCase()}catch(_){return ''}};
const sameSite=(a,b)=>!!a&&!!b&&(a===b||a.endsWith('.'+b)||b.endsWith('.'+a));
let srcMsg=null, srcFade=null; // the latest add's result: {kind:'busy'|'ok'|'err', html}
function sayAdd(kind,html){
  srcMsg=kind?{kind,html}:null; clearTimeout(srcFade);
  // A green confirmation fades after a few seconds; a problem stays until you act on it.
  if(kind==='ok') srcFade=setTimeout(()=>{const el=$('tastesheet').querySelector('.src-msg'); if(el) el.classList.add('fading');
    srcFade=setTimeout(()=>{srcMsg=null; if(el) el.remove()},500)},6000);
}
function srcStatus(x){
  const ck=x.checked?` · checked ${esc(upDate(x.checked))}`:'';
  const run=x.run?`<p class="small src-run">${x.run.ok?'✓':'⚠'} Last refresh (${esc(upDate(x.run.at))}): ${esc(x.run.note||(x.run.ok?'read it':'couldn’t read it'))}</p>`:'';
  if(x.status==='ok') return `<p class="src-ok small"><span aria-hidden="true">✓</span> <b>Working.</b> ${esc(x.why||'We can read it.')}${ck}</p>${run}`;
  if(x.status==='pending') return `<p class="small muted">${esc(x.why||'Not checked yet. We’ll check it on the next refresh and show the result here.')}</p>${run}`;
  return `<div class="fstat err">${WARN}<span><b>${x.status==='warn'?'Added, with a catch.':'Not working yet.'}</b> ${esc(x.why||'')}${x.fix?`<br><b>Try:</b> ${esc(x.fix)}`:''}</span></div>${run}`;
}
function placeChipsSrc(){
  const ps=srcPlaces(); if(!ps.length) return '';
  if(srcPlace!=='la'&&srcPlace!=='all'&&!ps.some(p=>p.key===srcPlace)) srcPlace='la';
  const c=(k,l)=>`<button type="button" class="chip" data-srcpl="${esc(k)}" aria-pressed="${srcPlace===k}">${l}</button>`;
  return `<div class="chips srcplaces" role="group" aria-label="Sources for">${c('la','LA')}${ps.map(p=>c(p.key,'📍 '+esc(p.label))).join('')}${c('all','Everywhere')}</div>`;
}
function foundBlock(){
  if(srcPlace==='la'||srcPlace==='all') return '';
  const got=tripSourcesFor(srcPlace); if(!got.length) return `<div class="ts-blk"><div class="ts-h"><h3>Found on your trip</h3></div><p class="muted small ts-empty">Your trip search lists the sources it read here once its picks are ready.</p></div>`;
  return got.map(({t,list})=>`<div class="ts-blk"><div class="ts-h"><h3>Found on your trip</h3><span class="muted small">${esc(tripRange(t))}</span></div>
    <ul class="srcfound">${list.map(x=>`<li><span class="sf-n">${x.url?`<a href="${safeUrl(x.url)}" target="_blank" rel="noopener">${esc(x.name||hostOf(x.url))}</a>`:`<b>${esc(x.name||'')}</b>`}<small>${esc([x.what,x.note].filter(Boolean).join(' · '))}</small></span><span class="sf-st ${x.ok?'ok':'no'}">${x.ok?'✓ Worked':'⚠ Blocked'}</span></li>`).join('')}</ul></div>`).join('');
}
function sourcesBlock(){
  const all=srcList(), m=srcMsg, multi=srcPlaces().length>0;
  const here=multi?srcPlace:'la', mine=all.map((x,i)=>[x,i]).filter(([x])=>!multi||srcPlaceOf(x)===here);
  const pl=here==='la'?cityName():here==='all'?'every trip':((srcPlaces().find(p=>p.key===here)||{}).label||'this place');
  const groups=builtinGroups();
  const builtin=groups.map(([g,l])=>`<li><b>${esc(g)}</b><span>${l.map(x=>esc(x[0])).join(', ')}</span></li>`).join('');
  const n=groups.reduce((a,[,l])=>a+l.filter(x=>x[1]).length,0);
  return `${multi?placeChipsSrc():''}<div class="ts-blk">
    <div class="ts-h"><h3>Add a source${multi?` for ${esc(pl)}`:''}</h3></div>
    <form class="tadd" data-srcadd><label class="vh" for="src-add">A publication or site’s link</label><input id="src-add" class="ts-in" type="text" inputmode="url" maxlength="300" placeholder="${here==='la'||!multi?'Paste a link, like independent.co.uk':here==='all'?'A national site, like nytimes.com':`A local site for ${esc(pl)}`}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button type="submit" class="pbtn ghost"${m&&m.kind==='busy'?' disabled':''}>Add</button></form>
    <p class="muted small">${here==='all'?'Everywhere sources are checked on every trip and in LA. ':''}We open it once right away to check we can read it, and say so either way.</p>
    ${m?`<p class="fstat src-msg ${m.kind}" role="status" aria-live="polite">${m.kind==='ok'?'<span aria-hidden="true">✓</span> ':m.kind==='err'?WARN:''}<span>${m.html}</span></p>`:''}
  </div>
  <div class="ts-blk"><div class="ts-h"><h3>${esc(TCOPY.sources.h)}</h3>${mine.length?`<span class="muted small">${mine.length}</span>`:''}</div>
    ${mine.length?`<ul class="srclist">${mine.map(([x,i])=>`<li class="src">
      <div class="src-top"><span class="src-n"><b>${esc(x.name||x.host)}</b><a class="small" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name&&x.name!==x.host?x.host:'Open site')}</a></span>
        <span class="src-act">${x.status!=='ok'?`<button type="button" class="linkbtn small" data-srcre="${i}">Check again</button>`:''}<button type="button" class="src-x" data-srcdel="${i}" aria-label="Remove ${esc(x.name||x.host)}">✕</button></span></div>
      ${srcStatus(x)}</li>`).join('')}</ul>`
      :'<p class="muted small ts-empty">None yet. A favorite magazine, newsletter, venue or neighborhood blog all work.</p>'}
  </div>
  ${foundBlock()}${here!=='la'?'':`<div class="ts-blk"><div class="ts-h"><h3>What we already read</h3><span class="muted small">${n}+ sources</span></div>
    ${runBlock()}
    <details class="src-all"><summary>See the list</summary><ul class="srcgroups">${builtin}</ul>
      <h4>Read another way, or skipped</h4><ul class="srcgroups">${otherWay().map(([nm,,w])=>`<li><b>${esc(nm)}</b><span>${esc(w)}</span></li>`).join('')}</ul></details>
  </div>`}`;
}
async function checkSource(url){
  const t=await token(); if(!t) throw new Error('signed-out');
  const r=await fetch(`${SB}/functions/v1/check-source`,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(20000)});
  if(!r.ok) throw new Error('http-'+r.status);
  return r.json();
}
async function addSource(raw,idx){
  const list=[...srcList()];
  let v=String(raw||'').trim();
  if(idx==null){
    if(!v) return;
    const host=hostOf(v);
    if(!/\./.test(v)||/\s/.test(v)||!host){
      sayAdd('err',`<b>We need the site’s link to read it.</b> “${esc(v.slice(0,60))}” could be a few different sites. <br><b>Try:</b> open it in your browser and paste the address, like independent.co.uk.`); tsRerender('#src-add'); return}
    const place=srcPlaces().length?srcPlace:'la';
    if(place==='la'||place==='all') for(const [,l] of builtinGroups()) for(const [nm,d] of l) if(sameSite(host,d)){sayAdd('ok',`<b>Already covered.</b> We read ${esc(nm)} every run.`); tsRerender('#src-add'); return}
    for(const [nm,d,w] of otherWay()) if(sameSite(host,d)){sayAdd('err',`<b>${esc(nm)} can’t be read automatically.</b> ${esc(w)}`); tsRerender('#src-add'); return}
    if(list.some(x=>srcPlaceOf(x)===place&&sameSite(x.host,host)&&x.url.replace(/\/$/,'')===(/^https?:/i.test(v)?v:'https://'+v).replace(/\/$/,''))){sayAdd('ok',`<b>Already on your list.</b>`); tsRerender('#src-add'); return}
    if(list.length>=40){sayAdd('err','<b>That’s 40 sources, the most we keep.</b> <br><b>Try:</b> remove one you don’t use first.'); tsRerender('#src-add'); return}
    list.push(Object.assign({url:/^https?:\/\//i.test(v)?v:'https://'+v,host,name:host,at:new Date().toISOString(),status:'pending'},place==='la'?{}:{place,placeLabel:place==='all'?'Everywhere':((srcPlaces().find(p=>p.key===place)||{}).label||'')}));
    idx=list.length-1;
  }
  const x=Object.assign({},list[idx]);
  sayAdd('busy',`Checking whether we can read ${esc(x.host)}…`); setProfile('sources',{added:list}); tsRerender();
  try{
    if(!enabled) throw new Error('preview');
    const r=await checkSource(x.url);
    Object.assign(x,{status:r.status,why:r.why||'',fix:r.fix||'',feed:r.feed||'',checked:new Date().toISOString()});
    x.name=(r.site||(r.title||'').split(/\s[|–—-]\s/)[0]||x.host).slice(0,60);
    sayAdd(r.status==='ok'?'ok':'err', r.status==='ok'?`<b>Added ${esc(x.name)}.</b> ${esc(r.why)} It’s in your picks from the next refresh.`
      :`<b>${r.status==='warn'?`Added ${esc(x.name)}, with a catch.`:`Saved, but ${esc(x.host)} isn’t working yet.`}</b> ${esc(r.why)}${r.fix?`<br><b>Try:</b> ${esc(r.fix)}`:''}`);
  }catch(e){
    const signedOut=e.message==='signed-out'||!session;
    Object.assign(x,{status:'pending',why:e.message==='preview'?'Not checked: this is the preview.':signedOut?'Not checked yet: sign in and tap Check again.':'Not checked yet: the check couldn’t run just now. We’ll try it on the next refresh and show the result here.'});
    sayAdd('err',e.message==='preview'?'<b>Saved here, not checked.</b> This preview can’t run the check.'
      :signedOut?'<b>Saved on this device, not checked.</b> <br><b>Try:</b> <button type="button" class="linkbtn" data-signin>sign in</button>, then tap Check again.'
      :'<b>Saved, but we couldn’t run the check just now.</b> Your connection or our checker hiccuped. <br><b>Try:</b> tap Check again in a minute. If it still fails, the next refresh checks it anyway and shows the result here.');
  }
  const now=[...srcList()], j=now.findIndex(y=>y.url===list[idx].url&&srcPlaceOf(y)===srcPlaceOf(list[idx])); if(j>=0){now[j]=x; setProfile('sources',{added:now})}
  if($('tastesheet').open&&tsKind==='sources') tsRerender();
}
// ----- What your hearts and bookings taught us: a ranked list per section, under "From your data" -----
const K2CAT={music:['music'],movies:['film'],stage:['stage'],comedy:['comedy'],books:['books'],activities:['outdoors'],dogs:['pets'],food:['food'],fitness:['fitness'],beaches:['beach'],holidays:['holiday']};
const LVWORD={1:'Hearted',2:'Both in',3:'Booked'}, LVICON={1:'♥',2:'♥♥',3:'🎟'};
let learnOpen=new Set();
function learnedBlock(k){
  const cats=K2CAT[k]; if(!cats) return '';
  const L=learnedFor(me,signalList()), p=tprof(k), skip=new Set((p.topSkip||[]).map(x=>String(x).toLowerCase()));
  const mine=new Set(likesOf(k).map(nkey));
  const all=[...L.names.values()].filter(o=>cats.includes(o.cat)).sort((a,b)=>b.w-a.w||b.lvl-a.lvl||a.n.localeCompare(b.n));
  const items=all.filter(o=>!skip.has(o.n.toLowerCase())), skipped=all.filter(o=>skip.has(o.n.toLowerCase()));
  const what={music:'artists',movies:'directors and actors',stage:'shows',comedy:'comics',books:'authors',activities:'places and outings',dogs:'animals',food:'places and food events',fitness:'classes and races',beaches:'beaches',holidays:'holiday events'}[k];
  const open=learnOpen.has(k), rows=open?items:items.slice(0,TOPN);
  const row=(o,i)=>{const f=o.from.slice().sort((a,b)=>b.lvl-a.lvl||String(b.day).localeCompare(String(a.day))), top=f[0], more=f.length-1;
    const note=`${LVICON[top.lvl]} ${LVWORD[top.lvl]}${top.title.toLowerCase()!==o.n.toLowerCase()?`: ${top.title}`:''}${isoOK(top.day)?` · ${upDate(top.day)}`:''}${more?` · +${more} more`:''}`;
    const have=mine.has(o.n.toLowerCase());
    return `<li class="lv${top.lvl}"><span class="tr-n" aria-hidden="true">${i+1}</span><span class="tr-b"><b>${esc(o.n)}</b><small>${esc(note)}</small></span>
      <span class="tr-act">${have?'<span class="tr-in" title="In your list">✓ Yours</span>':`<button type="button" class="tr-add" data-topadd="${esc(o.n)}" aria-label="Add ${esc(o.n)} to your list">+</button>`}<button type="button" class="tr-x" data-topskip="${esc(o.n)}" aria-label="Don’t use ${esc(o.n)}">✕</button></span></li>`};
  const noun={music:'show',movies:'film',stage:'show',comedy:'comedy show',books:'author talk',activities:'hike, ride or class',dogs:'adoption day or zoo event',food:'dinner or food event',fitness:'class or race',beaches:'beach day',holidays:'holiday event'}[k];
  return `<section class="upcard learncard${items.length?' has':''}" aria-labelledby="lc-h-${k}">
    <div class="ts-h"><h4 id="lc-h-${k}">From what you saved and booked</h4><span class="srcpill data">${DATAICON}From your data</span></div>
    ${items.length?`<p class="muted small tb-how">🎟 Booked counts most, then ♥♥ Both in, then ♥. ${k==='movies'||k==='stage'?`It lifts other work by these ${esc(what)}; something you’ve already seen never comes back as a pick.`:k==='dogs'?'It lifts adoption days and animal events like these.':`Seeing them lifts their next date. Only a date a few weeks later (likely the same set) is held back.`} Older saves fade after 4 months.</p>
    <ol class="toplist">${rows.map(row).join('')}</ol>
    ${items.length>TOPN?`<button type="button" class="linkbtn tb-more" data-learnall="${k}" aria-expanded="${open}">${open?`Show top ${TOPN} only`:`Show all ${items.length}`}</button>`:''}`
    :`<p class="muted small">Nothing yet. Heart or book a ${esc(noun)} and the ${esc(what)} show up here, so their next date ranks higher.</p>`}
    ${skipped.length?`<p class="small muted tb-skip">Not using: ${skipped.map(o=>`<button type="button" class="linkbtn" data-topunskip="${esc(o.n)}" aria-label="Use ${esc(o.n)} again">${esc(o.n)} ↺</button>`).join(', ')}</p>`:''}
  </section>`;
}
function renderTaste(){
  if(WZ){renderWz(); return}
  $('tastesheet').classList.remove('wz');
  tsNav();
  const k=tsKind, c=TCOPY[k];
  $('tastesheet').classList.toggle('wz',!!WZ);
  $('ts-lede').textContent=WZ?'Everything is optional. Skip anything, and change it any time in your Taste Profile.':GUEST()?'What you like, in your words. Everything is optional, and the more you add, the better your picks get.':'Here’s what we think you like. Fix anything that’s off. Everything is optional: picks work fine if you never touch this.';
  $('ts-body').innerHTML=`<p class="ts-sl">${esc(cityText(c.lede))}</p>${slotStrip(k)}${k==='sources'?sourcesBlock():(k==='sports'?sportsBlock():k==='activities'?activitiesBlock():rangeBlock(k)+chipList(k)+ideasBlock(k))+uploadCard(k)+learnedBlock(k)+venueBlock(k)}`;
}
async function openTaste(kind){
  if(kind&&TCOPY[kind]) tsKind=kind;
  tsParsed=null; tsUp=null; srcMsg=null; tsSay('','');
  renderTaste(); $('tastesheet').showModal();
  const cur=$('ts-nav').querySelector('[aria-current="true"]'); if(cur) cur.scrollIntoView({block:'nearest',inline:'center'});
  await Promise.all([loadTaste(),loadPartnerProgress()]); if($('tastesheet').open&&!tsBusy) renderTaste();
}
// "Add" on the meter, or a + pill: open that section and bring its box or upload card into view.
function goSlot(k,slot){
  if(!TCOPY[k]) return;
  tsKind=k; renderTaste();
  const tab=$('ts-nav').querySelector(`[data-tskind="${k}"]`); if(tab) tab.scrollIntoView({block:'nearest',inline:'center'});
  const sh=$('tastesheet'), el=slot==='d'?sh.querySelector(`[data-tsdrop="${k}"]`):k==='sports'?sh.querySelector('.tteams'):sh.querySelector(k==='activities'?'#act-love':'#ts-add');
  if(el){el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    if(el.tagName==='INPUT') el.focus({preventScroll:true}); else{el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),1600)}}
}
function tsRerender(focusSel){
  // In the walkthrough the sheet doesn't scroll, its middle does (.wz-scroll): keep that place instead.
  const sc=()=>WZ?$('tastesheet').querySelector('.wz-scroll'):$('tastesheet'), el0=sc(), y=el0?el0.scrollTop:0; renderTaste(); const el1=sc(); if(el1) el1.scrollTop=y;
  if(focusSel){const el=$('tastesheet').querySelector(focusSel); if(el) el.focus({preventScroll:true})}
}
$('tastesheet').addEventListener('click',ev=>{
  const t=ev.target;
  const tab=t.closest('[data-tskind]'); if(tab){tsKind=tab.dataset.tskind; renderTaste(); $('ts-body').closest('dialog').scrollTop=0; tab.focus(); return}
  const pnx=t.closest('[data-pnext]'); if(pnx){const [k,slot]=pnx.dataset.pnext.split(':'); goSlot(k,slot); return}
  if(t.closest('[data-textp]')){textPartnerTaste(); return}
  const dy=t.closest('[data-dym]'); if(dy){const a=dy.dataset.dym, b=dy.dataset.dymto, l=likesOf(tsKind).map(x=>x===a?b:x);
    saveLikes(tsKind,[...new Set(l)],[b]); tsRerender(); toast(`Changed to ${b}`); return}
  const sp=t.closest('[data-srcpl]'); if(sp){srcPlace=sp.dataset.srcpl; sayAdd('',''); tsRerender(); return}
  const sd=t.closest('[data-srcdel]'); if(sd){const l=[...srcList()]; const [gone]=l.splice(+sd.dataset.srcdel,1); setProfile('sources',{added:l}); sayAdd('',''); tsRerender('#src-add'); if(gone) toast(`Removed ${gone.name||gone.host}`); return}
  const sr=t.closest('[data-srcre]'); if(sr){addSource('',+sr.dataset.srcre); return}
  const ad=t.closest('[data-actdel],[data-actmove],[data-actmine]'); if(ad){
    const [w,i]=(ad.dataset.actdel||ad.dataset.actmove||ad.dataset.actmine).split(':'), love=[...likesOf('activities')], tries=[...triesOf()], l=w==='love'?love:tries, n=l[+i];
    if(ad.dataset.actdel!=null){l.splice(+i,1); saveActs(love,tries)}
    else if(ad.dataset.actmove!=null){l.splice(+i,1); (w==='love'?tries:love).push(n); saveActs(love,tries); toast(w==='love'?`${n} moved to Want to try`:`${n} moved to Love doing`)}
    else {saveActs(love,tries,[n]); toast(`${n} is yours now`)}
    tsRerender(); return}
  const as=t.closest('[data-actsug]'); if(as){const n=as.dataset.actsug; saveActs([...likesOf('activities'),n].filter((x,i,a)=>a.findIndex(y=>nkey(y)===nkey(x))===i),[...triesOf()],[n]); tsRerender('#act-love'); toast(`Added ${n}`); return}
  const ti=t.closest('[data-tsidea]'); if(ti){const n=ti.dataset.tsidea; saveLikes(tsKind,[...likesOf(tsKind).filter(x=>nkey(x)!==nkey(n)),n].slice(-60),[n]); tsRerender(); toast(`Added ${n}`); return}
  const tr=t.closest('[data-tsrange]'); if(tr){setProfile('daytrips',{range:+tr.dataset.tsrange}); tsRerender(`[data-tsrange="${tr.dataset.tsrange}"]`); return}
  const del=t.closest('[data-tsdel]'); if(del){const l=[...likesOf(tsKind)]; l.splice(+del.dataset.tsdel,1); saveLikes(tsKind,l); tsRerender('#ts-add'); return}
  const mn=t.closest('[data-tsmine]'); if(mn){const l=likesOf(tsKind), n=l[+mn.dataset.tsmine]; saveLikes(tsKind,[...l],[n]); tsRerender(); toast(`${n} is yours now: it counts most`); return}
  const ta=t.closest('[data-topadd]'); if(ta){const n=ta.dataset.topadd;
    if(tsKind==='sports'){const id=(sportsList().find(x=>x[1]===n)||[])[0]; if(id){const s=new Set(teamsOf()); s.add(id); setProfile('sports',{teams:sportsList().map(x=>x[0]).filter(x=>s.has(x))})}}
    else saveLikes(tsKind,[...likesOf(tsKind).filter(x=>nkey(x)!==nkey(n)),n].slice(-60),[n]);
    tsRerender(); toast(`Added ${n} to your list`); return}
  const tk=t.closest('[data-topskip]'); if(tk){const n=tk.dataset.topskip, sk=tprof(tsKind).topSkip||[];
    setProfile(tsKind,{topSkip:[...sk.filter(x=>x.toLowerCase()!==n.toLowerCase()),n]}); tsRerender(); toast(`We’ll stop using ${n}`); return}
  const tu=t.closest('[data-topunskip]'); if(tu){const n=tu.dataset.topunskip.toLowerCase();
    setProfile(tsKind,{topSkip:(tprof(tsKind).topSkip||[]).filter(x=>x.toLowerCase()!==n)}); tsRerender(); return}
  const la=t.closest('[data-learnall]'); if(la){const k=la.dataset.learnall; learnOpen.has(k)?learnOpen.delete(k):learnOpen.add(k); tsRerender(`[data-learnall="${k}"]`); return}
  if(t.closest('[data-spconnect]')){spConnect(); return}
  const tl=t.closest('[data-topall]'); if(tl){const k=tl.dataset.topall; topOpen.has(k)?topOpen.delete(k):topOpen.add(k); tsRerender(`[data-topall="${k}"]`); return}
  const tm=t.closest('[data-tsteam]'); if(tm){const s=new Set(teamsOf()), id=tm.dataset.tsteam; s.has(id)?s.delete(id):s.add(id);
    setProfile('sports',{teams:sportsList().map(x=>x[0]).filter(x=>s.has(x))}); tsRerender(`[data-tsteam="${id}"]`); return}
  const vn=t.closest('[data-tsven]'); if(vn){const n=vn.dataset.tsven, v=venuesOf(tsKind);
    const st=v.fav.includes(n)?'fav':v.avoid.includes(n)?'avoid':'';
    v.fav=v.fav.filter(x=>x!==n); v.avoid=v.avoid.filter(x=>x!==n);
    if(st==='') v.fav.push(n); else if(st==='fav') v.avoid.push(n);
    setProfile(tsKind,{venues:v}); tsRerender(`[data-tsven="${CSS.escape(n)}"]`); return}
  const th=t.closest('[data-tsth]'); if(th){const id=th.dataset.tsth;
    if(myTh.includes(id)) myTh=myTh.filter(x=>x!==id); else if(myTh.length>=MAXTH){toast(`Up to ${MAXTH}. Unpick one first.`);return} else myTh=[...myTh,id];
    myTh=MOV.theaters.map(x=>x.id).filter(x=>myTh.includes(x)); store.set(LST,JSON.stringify(myTh)); thSkip=false;
    setProfile('movies',{theaters:myTh.map(id=>(THEATERS.get(id)||{}).name||id)});
    tsRerender(`[data-tsth="${CSS.escape(id)}"]`); renderMovies(); return}
});
$('tastesheet').addEventListener('submit',ev=>{
  const sf=ev.target.closest('[data-srcadd]'); if(sf){ev.preventDefault(); const i=sf.querySelector('input'); const v=i.value; i.value=''; addSource(v); return}
  const af=ev.target.closest('[data-actadd]'); if(af){ev.preventDefault(); const inp=af.querySelector('input');
    const vs=[...new Set(inp.value.split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ').slice(0,60)).filter(Boolean))]; if(!vs.length) return;
    const low=new Set(vs.map(nkey)), love=likesOf('activities').filter(x=>!low.has(nkey(x))), tries=triesOf().filter(x=>!low.has(nkey(x)));
    (af.dataset.actadd==='love'?love:tries).push(...vs); saveActs(love,tries,vs); tsRerender('#act-'+af.dataset.actadd); return}
  // Venues they add themselves count as favorites, the same as tapping one of ours.
  const vf=ev.target.closest('[data-tsvenadd]'); if(vf){ev.preventDefault();
    const vs=[...new Set(vf.querySelector('input').value.split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ').slice(0,60)).filter(Boolean))]; if(!vs.length) return;
    const v=venuesOf(tsKind), low=new Set(vs.map(nkey));
    v.avoid=v.avoid.filter(x=>!low.has(nkey(x))); v.fav=[...v.fav.filter(x=>!low.has(nkey(x))),...vs].slice(-30);
    setProfile(tsKind,{venues:v}); tsRerender('#ts-venadd'); toast(vs.length>1?`Added ${vs.length} venues`:`Added ${vs[0]}`); return}
  const f=ev.target.closest('[data-tsadd]'); if(!f) return; ev.preventDefault();
  // Paste a whole list at once: commas, semicolons or new lines split it into names.
  const vs=[...new Set(f.querySelector('input').value.split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ').slice(0,80)).filter(Boolean))]; if(!vs.length) return;
  const low=new Set(vs.map(nkey));
  // Adding your own names keeps our starting guess: the guesses stay (dashed, they count as a like)
  // and what you typed is added as yours. Only ✕ removes a name. (Dec 11, 2026: Emily added one
  // artist and lost the five Harlan had told us about, because adding used to replace the guess.)
  const l=[...likesOf(tsKind).filter(x=>!low.has(nkey(x))),...vs];
  saveLikes(tsKind,l.slice(-60),vs); tsRerender('#ts-add'); if(vs.length>1) toast(`Added ${vs.length} to your list`);
});
$('tastesheet').addEventListener('change',async ev=>{
  const t=ev.target;
  if(t.id==='ts-link'){
    let link=t.value.trim();
    if(link){if(!/^https?:\/\//i.test(link)) link='https://'+link;
      if(!/^https:\/\/(www\.|m\.)?(letterboxd\.com|imdb\.com)\//i.test(link)){tsSay('err','That link should be a Letterboxd or IMDb profile.');return}}
    setProfile('movies',{link}); return;
  }
  const kind=t.dataset.tsfile; if(!kind) return;
  const files=[...t.files]; t.value=''; handleUpload(kind,files);
});
// Shared by the file picker and drag-and-drop.
async function handleUpload(kind,files){
  if(!files.length) return;
  const at=new Date().toISOString(), log=Array.isArray(tprof(kind).uploads)?tprof(kind).uploads:[];
  tsBusy=true; tsUp={k:kind,kind:'busy',text:'Reading your file…'}; tsRerender();
  try{
    if(kind==='music'){
      const sp=buildSpotify(await readUploads(files,/\.json$/i));
      if(!sp.plays&&!sp.likedSongs) throw new Error('empty');
      // A liked-songs-only file keeps the plays you uploaded before, and the other way round.
      const prev=tprof('music').spotify||{};
      if(!sp.plays&&prev.plays) Object.assign(sp,{plays:prev.plays,through:prev.through,top:prev.top,recent:prev.recent,lately:prev.lately});
      if(!sp.likedSongs&&prev.likedSongs) Object.assign(sp,{liked:prev.liked,likedSongs:prev.likedSongs});
      const what=[sp.plays?`${sp.plays.toLocaleString()} plays`:'',sp.likedSongs?`${sp.likedSongs.toLocaleString()} liked songs`:''].filter(Boolean).join(' and ');
      // Your most-played artists go in the ranked list, not into "Your artists": that list stays yours.
      setProfile('music',{spotify:sp,uploads:[...log,{at,what:`Spotify · ${what}`}].slice(-8)});
      tsUp={k:kind,kind:'ok',at:Date.now(),text:`<b>Uploaded.</b> Read ${what}${sp.through?` (through ${esc(upDate(sp.through))})`:''}. Your top artists are below.`};
    } else if(kind==='movies'){
      const pr=buildTaste(await readUploads(files,/\.csv$/i));
      if(!pr.rated&&!pr.favs.length&&!pr.watchlist.length) throw new Error('empty');
      tsParsed=pr;
      setProfile('movies',Object.assign({},pr,{uploads:[...log,{at,what:`${pr.sources.join(' and ')||'Ratings'} · ${pr.rated} rated films`}].slice(-8)}));
      tsUp={k:kind,kind:'ok',at:Date.now(),text:`<b>Uploaded.</b> Read ${pr.rated} rated films${pr.watchlist.length?` and ${pr.watchlist.length} on your watchlist`:''}.`};
    } else {
      const src=await readUploads(files,/\.(csv|json|txt)$/i);
      let top=kind==='books'?buildBooks(src):null;
      if(kind==='comedy'){const nf=buildNetflix(src); if(nf&&nf.items.length) top=nf}
      if(!top||!top.items.length) top=buildList(src,kind);
      if(!top.items.length) throw new Error('empty');
      const {items,src:from,what,how,count}=top;
      setProfile(kind,{top:{src:from,what,how,count,at,items},uploads:[...log,{at,what:`${from[0].toUpperCase()+from.slice(1)} · ${items.length} ${what}`}].slice(-8)});
      tsUp={k:kind,kind:'ok',at:Date.now(),text:`<b>Uploaded.</b> Found ${items.length} ${what}. The top ones are below.`};
    }
  }catch(e){
    tsUp={k:kind,kind:'err',text:e.message==='big'?'That file is too big.':kind==='music'?'Couldn’t find plays in that file. Use the zip Spotify emails you.':kind==='movies'?'Couldn’t read that file. Try the CSV from IMDb’s Export, or the Letterboxd zip.'
      :kind==='books'?'Couldn’t find books in that file. Try the CSV from Goodreads’ Export Library.':'Couldn’t find any names in that file. Try a CSV, or a text file with one name per line.'};
  }finally{
    tsBusy=false; tsRerender();
    // Let the "Uploaded" confirmation fade; the upload log below keeps the lasting record.
    const done=tsUp; if(done&&done.kind==='ok'){const el=$('tastesheet').querySelector(`[data-tsdrop="${kind}"] .fstat.ok`); if(el) fadeOk(el,()=>{if(tsUp===done)tsUp=null})}
  }
}
// Drag a file onto the upload card (laptop).
$('tastesheet').addEventListener('dragover',ev=>{const z=ev.target.closest('[data-tsdrop]'); if(!z) return; ev.preventDefault(); z.classList.add('over')});
$('tastesheet').addEventListener('dragleave',ev=>{const z=ev.target.closest('[data-tsdrop]'); if(z&&!z.contains(ev.relatedTarget)) z.classList.remove('over')});
$('tastesheet').addEventListener('drop',ev=>{const z=ev.target.closest('[data-tsdrop]'); if(!z) return; ev.preventDefault(); z.classList.remove('over'); handleUpload(z.dataset.tsdrop,[...ev.dataTransfer.files])});
$('tastesheet').addEventListener('close',()=>{if(tsTimer){clearTimeout(tsTimer);pushTaste()} if(WZ){WZ=null;store.set('oo-wz-later','1')} renderMovies()});
document.addEventListener('click',ev=>{
  const o=ev.target.closest('[data-taste-open]');
  if(o){if($('sheet').open)$('sheet').close();openTaste(o.dataset.tasteOpen);return}
  if(ev.target.closest('[data-signin]')){$('tastesheet').close();openSheet();return}
});
function tasteRow(){
  const p=tprof('movies'), has=!isGuess('movies')||p.rated, n=p.rated;
  return `<button type="button" class="tasterow${has?' has':''}" data-taste-open="movies"><span class="tr-i" aria-hidden="true">🎬</span><span class="tr-t"><b>${has?'Your movie taste':'Tell us your movie taste'}</b><small>${n?`${n} rated films · tap to update`:has?'Tap to update':'A few favorites, or an IMDb or Letterboxd file'}</small></span><span aria-hidden="true">→</span></button>`;
}

document.addEventListener('visibilitychange',()=>{if(!document.hidden) pull()});
setInterval(()=>{if(!document.hidden) pull()},60000);

// Turn events.json into the lists the page draws from. Used on first load and on pull-to-refresh.
function ingest(data){
  DATA=data; BYID=new Map(); CUR=new Map(); THEATERS.clear();
  const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
  EVENTS=DATA.events||[]; LATER=(DATA.later||[]).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||''));
  EVENTS.forEach(e=>{if(!e.id)e.id=slug(e.wk+'-'+e.title);e.iso=evISO(e);e.kind='now';normCat(e)});
  LATER.forEach(e=>{if(!e.id)e.id=slug('later-'+e.date+'-'+e.title);e.iso=e.date;e.kind='later';normCat(e)});
  GAMES=(DATA.games||[]).filter(g=>/^\d{4}-\d{2}-\d{2}$/.test(g.date||'')&&g.team&&g.opp);
  GAMES.forEach(g=>{
    if(!g.id)g.id=slug('g-'+g.team+'-'+g.date);
    const t=TEAMS[g.team]||{name:g.team,short:g.team};
    Object.assign(g,{iso:g.date,kind:'game',cat:'sports',title:`${t.short} ${g.away?'at':'vs.'} ${g.opp}`,when:g.time,why:g.note||'',ok:true,url:g.url||TEAMS_URL[g.team],venue:g.venue||''});
  });
  // Movies: one entry per film, with its showings across theaters. A heart on a film is saved like any event.
  MOV=Object.assign({theaters:[],films:[],shows:[]},DATA.movies||{});
  MOV.theaters=(MOV.theaters||[]).filter(t=>t&&t.id&&t.name); MOV.theaters.forEach(t=>THEATERS.set(t.id,t)); thFromAccount();
  MOV.shows=(MOV.shows||[]).filter(x=>x&&x.film&&THEATERS.has(x.th)&&(!x.date||/^\d{4}-\d{2}-\d{2}$/.test(x.date)));
  {const today=todayISO();
  FILMS=(MOV.films||[]).filter(f=>f&&f.id&&f.title).map(f=>{
    const sh=MOV.shows.filter(x=>x.film===f.id), ths=MOV.theaters.filter(t=>sh.some(x=>x.th===t.id));
    const dates=sh.map(x=>x.date).filter(Boolean).sort(), iso=dates.find(d=>d>=today)||today;
    const thru=MOV.through?dt(MOV.through):null;
    return Object.assign({},f,{fid:f.id,id:'film-'+slug(f.id),kind:'film',cat:'film',iso,date:iso,end:MOV.through||dates[dates.length-1]||iso,
      venue:ths.map(t=>t.name).join(', '),hood:'',ok:true,url:f.url||(ths[0]||{}).url||'',why:f.why||f.blurb||'',
      when:f.when||(thru?`Playing through ${DOWL[thru.getDay()]} ${MONTHS[thru.getMonth()].slice(0,3)} ${thru.getDate()}`:'Playing this week')});
  });}
  [...EVENTS,...LATER,...GAMES,...FILMS].forEach(e=>BYID.set(e.id,e));
  IDS=new Set(BYID.keys());
  refreshPicks();
}
// Pull-to-refresh (ptr.js) calls this: fresh events and hearts, redrawn in place, so the page
// doesn't blank out and reload. Your tab, filters and search stay as they were.
window.ootRefresh=async()=>{
  if(LOAD!=='ready'){ if(!await boot(true)) throw new Error('down'); start(); return }
  LADATA=await fetchEvents(1); await loadTrips(true); applyData();
  [mine,booked].forEach(set=>[...set].forEach(id=>IDS.has(id)||set.delete(id)));
  {const ok=new Set(filters().map(f=>f[0]));sel=new Set([...sel].filter(k=>ok.has(k)))}
  renderStatic(); render();
  await pull();
};

// ---------- Trip mode (Dec 2, 2026) ----------
// Traveling? The ⌖ pill next to the logo sets a place and dates. The site saves the request in
// Supabase (trips, behind sign-in), a scheduled Claude run finds that area's sources, ranks what's on
// against the same Taste Profile, and publishes the feed as data/trips/<id>.json, encrypted, because
// the repo is public and a trip file would say when you're away from home. The key lives in Supabase
// (trip_key), readable only by the two of you, and is kept in memory, never on the device.
// Hearts, Both in and Booked work the same; every saved thing knows its place, so Saved can filter by it.
const XHAIR='<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>';
let tripReady='', LADATA=null, TRIPS=[], TRIPDATA=new Map(), TRIPKEY='', tripChecked=0;
let trip=store.get('ootrip')||'';
const tripRow=id=>TRIPS.find(t=>t.id===id);
const activeTrip=()=>trip&&(session||DEMO)?tripRow(trip)||null:null;
const tripWaiting=()=>{const t=activeTrip();return !!t&&!TRIPDATA.has(t.id)};
const placeName=t=>t?((TRIPDATA.get(t.id)||{}).place||t.place||'Trip'):'LA';
const placeShort=t=>t?(String(placeName(t)).split(',')[0].trim()||'Trip'):'LA';
// The list name: the city once the search has run; while it runs, what you typed, or “Near you”.
const tripName=t=>TRIPDATA.has(t.id)?placeShort(t):(t.place||'Near you');
function tripRange(t){
  const a=dt(t.start_day), b=dt(t.end_day), m=d=>MONTHS[d.getMonth()].slice(0,3);
  return t.start_day===t.end_day?`${m(a)} ${a.getDate()}`:a.getMonth()===b.getMonth()?`${m(a)} ${a.getDate()} to ${b.getDate()}`:`${m(a)} ${a.getDate()} to ${m(b)} ${b.getDate()}`;
}
const radiusLine=t=>t.walk?'Within a 15 min walk':`Within ${t.radius_min>=60?'an hour':t.radius_min+' min'} drive`;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function decryptTrip(obj,k){
  const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(obj.iv)},key,b64(obj.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
// Rows from Supabase, then any finished feeds. Feeds that aren't there yet are tried again on the next
// minute's check; finished ones every 10 minutes, since a run may refresh a trip.
async function loadTrips(force){
  if(DEMO){
    if(!TRIPS.length&&Array.isArray(DEMO.trips)){TRIPS=DEMO.trips.map(t=>Object.assign({},t));TRIPS.forEach(t=>{if(t.data)TRIPDATA.set(t.id,t.data)})}
    return false;
  }
  if(!enabled||!session) return false;
  const before=JSON.stringify([TRIPS.map(t=>t.id),[...TRIPDATA.keys()]]);
  try{
    TRIPS=(await api('trips?select=id,place,lat,lng,start_day,end_day,radius_min,walk,created_at&order=created_at.desc&limit=20'))||[];
    if(!TRIPKEY){const k=await api('trip_key?select=k');TRIPKEY=(k&&k[0]&&k[0].k)||''}
  }catch(_){return false /* trips.sql not run yet */}
  const old=isoAdd(todayISO(),-30), due=force||Date.now()-tripChecked>600000;
  if(due) tripChecked=Date.now();
  for(const t of TRIPS){
    if(t.end_day<old||!TRIPKEY||(TRIPDATA.has(t.id)&&!due)) continue;
    try{
      const r=await fetch(`data/trips/${encodeURIComponent(t.id)}.json?r=${Date.now()}`,{cache:'no-store'});
      if(!r.ok) continue;
      TRIPDATA.set(t.id,await decryptTrip(await r.json(),TRIPKEY));
    }catch(_){/* not published yet, or a bad file: stays "working on it" */}
  }
  const at=activeTrip(); if(at&&TRIPDATA.has(at.id)&&!JSON.parse(before)[1].includes(at.id)&&JSON.parse(before)[0].includes(at.id)) tripReady=at.id;
  return JSON.stringify([TRIPS.map(t=>t.id),[...TRIPDATA.keys()]])!==before;
}
// The feed on screen is LA or the active trip; everything else is still registered so hearts and
// Saved keep working across places. Each item carries its place for the Saved chips.
function applyData(){
  const at=activeTrip(), prim=(at&&TRIPDATA.get(at.id))||LADATA;
  const extra=new Map(), tag=(key)=>e=>{e.place=key};
  [[LADATA,'la'],...[...TRIPDATA].map(([id,d])=>[d,id])].forEach(([d,key])=>{
    if(!d||d===prim) return; ingest(d); BYID.forEach(tag(key)); BYID.forEach((e,id)=>extra.set(id,e));
  });
  ingest(prim||{events:[]}); BYID.forEach(tag(prim===LADATA?'la':at.id));
  extra.forEach((e,id)=>{if(!BYID.has(id))BYID.set(id,e)});
  IDS=new Set(BYID.keys());
  renderPlaceBtn();
}
function setTrip(id){
  trip=id||''; store.set('ootrip',trip); sel.clear(); saveFilter(); applyData(); renderStatic(); render(); window.scrollTo({top:0});
}
function renderPlaceBtn(){
  const t=activeTrip(), b=$('placebtn'); if(!b) return;
  // Trip mode stays with Harlan and Emily for the pilot: every search starts a run on Harlan's plan.
  b.hidden=GUEST(); if(GUEST()){$('place-l').textContent=cityName();document.body.classList.remove('trip');return}
  b.classList.toggle('on',!!t); $('place-l').textContent=placeShort(t);
  b.setAttribute('aria-label',t?`Trip mode: ${placeShort(t)}. Change place`:'Location: LA. Plan a trip');
  document.body.classList.toggle('trip',!!t);
}
function tripBand(){
  const t=activeTrip(); if(!t||tab==='saved'||query.trim()) return '';
  let ok='';
  if(tripReady===t.id){tripReady='';ok=`<p class="fstat ok tw-ok" role="status"><span class="fi" aria-hidden="true">✓</span><span><b>Your ${esc(placeShort(t))} picks are ready.</b></span></p>`;setTimeout(()=>{const x=document.querySelector('.tw-ok');if(x){x.classList.add('fading');setTimeout(()=>x.remove(),600)}},4000)}
  return ok+`<div class="tripband">${SVG(XHAIR,18)}<span><b>Trip mode.</b> Hearts and your taste work the same. Your LA picks are one tap away.${tripSrcLine(t)}</span><button type="button" class="pbtn ghost sm" data-trip="">Back to LA</button></div>`;
}
function tripSrcLine(t){
  const d=TRIPDATA.get(t.id); if(!d) return '';
  const k=placeKey(t), found=Array.isArray(d.sources)?d.sources.length:0, mine=srcList().filter(x=>srcPlaceOf(x)===k).length, n=found+mine;
  return ` <button type="button" class="linkbtn tb-src" data-tripsrc="${esc(k)}">${n?`${n} source${n===1?'':'s'} · See or add`:'Add a local source'}</button>`;
}
// Searches run at the hourly trip check: 17 minutes past each hour, 7:17 AM to 10:17 PM Pacific.
// A check skips trips saved in the last 45 minutes (left over from the instant start, which Anthropic
// still refuses with "project is paused" as of Dec 2, 2026), and a run takes about 25 minutes.
// The amber box names the clock time the picks should land.
const TRIP_SKIP=45, TRIP_RUN=25;
function tripCheckAt(asked){
  const earliest=asked.getTime()+TRIP_SKIP*60000, h0=Math.floor(earliest/3600000)*3600000;
  const ptHour=d=>+new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',hourCycle:'h23'}).format(d);
  for(let k=0;k<48;k++){const c=new Date(h0+k*3600000+17*60000); if(c.getTime()<earliest) continue; const h=ptHour(c); if(h>=7&&h<=22) return c}
  return new Date(earliest);
}
function tripEta(t){
  const asked=new Date(t.created_at||Date.now()), eta=new Date(tripCheckAt(asked).getTime()+TRIP_RUN*60000), left=Math.round((eta-Date.now())/60000);
  const sameDay=new Date().toDateString()===eta.toDateString();
  const clock=eta.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+(sameDay?'':' tomorrow');
  if(left>1) return `<b>Your search is queued.</b> Picks should be ready around ${esc(clock)}${left<60?`, about ${left} minutes from now`:left<300?`, in about ${Math.round(left/60)} hour${Math.round(left/60)===1?'':'s'}`:''}. Searches run once an hour, 7 AM to 10 PM. Check back then: this page fills in on its own.`;
  if(left>-20) return `<b>Almost there.</b> The search is running a few minutes past the usual time. Check back shortly: this page fills in on its own.`;
  return `<b>This one is taking much longer than usual.</b> Check back in a bit, or tell Claude “check my trip” and it will look into it.`;
}
function renderTripWait(){
  const t=activeTrip();
  ['curated','movies','extras'].forEach(id=>$(id).innerHTML=''); $('booklink').hidden=true; $('days').innerHTML='';
  $('sections').innerHTML=`<section class="tripwait">
    <p class="fstat err tw-box" role="status"><span class="fi" aria-hidden="true">⚠</span><span>${tripEta(t)}</span></p>
    <h2>What’s happening</h2>
    <p>Claude finds ${t.place==='Near you'?'the area’s':esc(placeShort(t))+'’s'} own sources, checks each pick on its official page, and ranks everything by your Taste Profile.</p>
    <ol class="tw-steps"><li>Find local calendars, venues, bookstores and clubs</li><li>Look for your teams and your artists in town</li><li>Add the classics worth it on a trip: standout food, hikes, museums</li><li>Rank by your taste, with a why line on every pick</li></ol>
    <p class="tw-fine">Asked ${esc(new Date(t.created_at||Date.now()).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}))}.</p>
  </section>`;
}
// The sheet: home and past trips first, then a new search.
let tsDraft={when:'weekend',far:30,lat:null,lng:null,from:'',to:'',mode:'here'};
function weekendRange(){
  const d=new Date(todayISO()+'T12:00:00'), w=d.getDay();
  // "Through Sunday": from today, since you're already there, to the coming Sunday.
  const start=todayISO(), end=isoAdd(todayISO(),w===0?0:7-w);
  return [start,end];
}
function tripDates(){
  if(tsDraft.when==='today') return [todayISO(),todayISO()];
  if(tsDraft.when==='pick') return [tsDraft.from,tsDraft.to||tsDraft.from];
  return weekendRange();
}
function renderTripSheet(){
  const at=activeTrip(), today=todayISO();
  const signed=!!(session||DEMO);
  const row=(id,icon,name,sub,on)=>`<li><button type="button" class="tp-row${on?' on':''}" data-trip="${esc(id)}"><span class="tp-i" aria-hidden="true">${icon}</span><span class="tp-n">${esc(name)}</span><small>${esc(sub)}</small>${on?'<span class="tp-ck" aria-hidden="true">✓</span>':''}</button></li>`;
  // A saved trip is named by its city (from the finished search) and keeps the spot it was first
  // searched from: picking it never looks up where you are now. Same city + same dates shows once.
  const seen=new Set(), trips=TRIPS.filter(t=>t.end_day>=isoAdd(today,-7)).filter(t=>{const k=tripName(t).toLowerCase()+'|'+t.start_day+'|'+t.end_day; if(seen.has(k)&&!(at&&at.id===t.id)) return false; seen.add(k); return true}).slice(0,5);
  const showForm=!trips.length||tsDraft.open;
  const [a,b]=tripDates();
  const seg=(k,v,label)=>`<button type="button" class="tp-seg" data-${k}="${v}" aria-pressed="${String(tsDraft[k==='tw'?'when':'far'])===String(v)}">${label}</button>`;
  $('tp-body').innerHTML=`
    <ul class="tp-list" aria-label="Your places">${row('','🏠','LA','Home · your weekly picks',!at)}${trips.map(t=>row(t.id,'📍',tripName(t),`${tripRange(t)} · ${TRIPDATA.has(t.id)?'Ready':'Working on it'}`,at&&at.id===t.id)).join('')}</ul>
    ${signed&&!showForm?`<button type="button" class="tp-new" data-tnew>${SVG(XHAIR,18)}<span>New search</span><small>Somewhere new, or new dates</small></button>`:''}
    ${signed&&showForm?`<form id="tp-form" novalidate>
      <h3>New search</h3>
      <div class="tp-segs tp-where" role="group" aria-label="Where">${`<button type="button" class="tp-seg" data-tm="here" aria-pressed="${tsDraft.mode!=='else'}">${SVG(XHAIR,14)} Where I am</button><button type="button" class="tp-seg" data-tm="else" aria-pressed="${tsDraft.mode==='else'}">Somewhere else</button>`}</div>
      ${tsDraft.mode==='else'?'':`<button type="button" class="tp-here" id="tp-here">${SVG(XHAIR,18)}<span>${tsDraft.lat!=null?'Using where you are now ✓':'Use where I am now'}</span>${tsDraft.lat!=null?`<small>${tsDraft.lat.toFixed(2)}, ${tsDraft.lng.toFixed(2)}</small>`:''}</button>`}
      <p class="fstat" id="tp-stat" role="status" aria-live="polite" hidden></p>
      <label class="vh" for="tp-place">${tsDraft.mode==='else'?'City or zip code':'Hotel or neighborhood'}</label>
      <input type="text" id="tp-place" placeholder="${tsDraft.mode==='else'?'City or zip code, like Santa Barbara or 93101':tsDraft.lat!=null?'Hotel or neighborhood (optional)':'Or type a city, hotel or address'}" autocomplete="off" ${tsDraft.mode==='else'?'autocapitalize="words" ':''}enterkeyhint="go" maxlength="120">
      <div class="tp-lab">When</div>
      <div class="tp-segs">${seg('tw','today','Today')}${seg('tw','weekend','Through Sunday')}${seg('tw','pick','Pick dates')}</div>
      <div class="tp-dates" ${tsDraft.when==='pick'?'':'hidden'}><label>From <input type="date" id="tp-from" min="${today}" value="${esc(tsDraft.from||today)}"></label><label>To <input type="date" id="tp-to" min="${today}" value="${esc(tsDraft.to||tsDraft.from||today)}"></label></div>
      <p class="tp-help">${tsDraft.when==='pick'?'Up to two weeks.':`${tripRange({start_day:a,end_day:b})}`}</p>
      <div class="tp-lab">How far</div>
      <div class="tp-segs">${seg('tf',15,'Walk · 15 min')}${seg('tf',30,'30 min drive')}${seg('tf',60,'1 hr drive')}</div>
      <p class="tp-help">From where you’re staying. Something you’d truly love can come from up to an hour away, marked “Worth the drive”.</p>
      <button type="submit" class="primary" id="tp-go">Find things to do</button>
    </form>`:''}${signed?'':`<p class="muted">Sign in first: trips stay private to the two of you.</p><button type="button" class="primary wide" id="tp-signin">Sign in</button>`}`;
  const p=$('tp-place'); if(p&&tsDraft.text) p.value=tsDraft.text;
}
function openTripSheet(){
  renderTripSheet(); $('tripsheet').showModal();
  if((session||DEMO)&&tsDraft.lat==null&&tsDraft.mode!=='else'&&!activeTrip()&&!TRIPS.length) locate();
}
function locate(){
  if(!navigator.geolocation){tripSay('err','⚠ This browser can’t share your location. Type the place instead.');return}
  tripSay('busy','Finding where you are…');
  // City level only: two decimals is about a kilometer.
  navigator.geolocation.getCurrentPosition(p=>{const x=$('tp-place');tsDraft.text=x?x.value:'';tsDraft.mode='here';tsDraft.lat=Math.round(p.coords.latitude*100)/100;tsDraft.lng=Math.round(p.coords.longitude*100)/100;renderTripSheet();tripSay('ok','✓ Got where you are. Add your hotel or neighborhood if you like, then tap Find.')},
    ()=>tripSay('err','⚠ Location is off for this site. Type the place instead, or allow location in your browser settings.'),{maximumAge:600000,timeout:10000});
}
function tripSay(kind,html){const s=$('tp-stat');if(!s)return;s.hidden=!html;s.className='fstat '+(kind||'');s.innerHTML=html||''}
async function submitTrip(ev){
  ev.preventDefault();
  const text=($('tp-place').value||'').trim().slice(0,120);
  if(tsDraft.mode==='else'&&!text){tripSay('err','Type a city or zip code.');$('tp-place').focus();return}
  if(!text&&tsDraft.lat==null){tripSay('err','Type a place, or tap “Use where I am now”.');$('tp-place').focus();return}
  if(tsDraft.when==='pick'){tsDraft.from=$('tp-from').value;tsDraft.to=$('tp-to').value}
  const [a,b]=tripDates();
  if(!a||!b||b<a){tripSay('err','The end date needs to be on or after the start date.');return}
  if(daysBetween(b,a)>14){tripSay('err','Keep it to two weeks or less.');return}
  const far=tsDraft.mode==='else';
  // Same place and same dates as a search you already have: open that one instead of searching again.
  const dup=TRIPS.find(t=>t.start_day===a&&t.end_day===b&&(far||text?(t.place||'').trim().toLowerCase()===text.toLowerCase()&&t.lat==null:t.lat!=null&&Math.abs(t.lat-tsDraft.lat)<=0.05&&Math.abs(t.lng-tsDraft.lng)<=0.05));
  if(dup){tsDraft={when:'weekend',far:30,lat:null,lng:null,from:'',to:'',mode:'here'};$('tripsheet').close();setTrip(dup.id);toast(`You already have ${tripName(dup)} for those dates`);return}
  const row={place:text||'Near you',lat:far?null:tsDraft.lat,lng:far?null:tsDraft.lng,start_day:a,end_day:b,radius_min:tsDraft.far===15?15:tsDraft.far,walk:tsDraft.far===15};
  $('tp-go').disabled=true; tripSay('busy','Saving your search…');
  try{
    let saved;
    if(DEMO) saved=Object.assign({id:'demo-'+Date.now(),created_at:new Date().toISOString()},row);
    else{const r=await api('trips',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(row)});saved=r&&r[0]}
    if(!saved) throw new Error('no-row');
    TRIPS=[saved,...TRIPS.filter(t=>t.id!==saved.id)]; tsDraft={when:'weekend',far:30,lat:null,lng:null,from:'',to:'',mode:'here'};
    $('tripsheet').close(); setTrip(saved.id);
  }catch(e){
    $('tp-go').disabled=false;
    tripSay('err',e.message==='signed-out'?'You’re signed out. Sign in, then try again.':'Couldn’t save the search just now. Check your connection and try again.');
  }
}
$('placebtn').addEventListener('click',openTripSheet);
$('tripsheet').addEventListener('click',ev=>{
  const r=ev.target.closest('[data-trip]'); if(r){$('tripsheet').close();setTrip(r.dataset.trip);return}
  if(ev.target.closest('[data-tnew]')){tsDraft.open=true;renderTripSheet();return}
  const w=ev.target.closest('[data-tw]'); if(w){tsDraft.text=$('tp-place').value;tsDraft.when=w.dataset.tw;renderTripSheet();return}
  const m=ev.target.closest('[data-tm]'); if(m){tsDraft.text=$('tp-place').value;tsDraft.mode=m.dataset.tm;if(tsDraft.mode==='else'){tsDraft.lat=tsDraft.lng=null;tsDraft.text='';renderTripSheet();tripSay('','');$('tp-place').focus()}else{renderTripSheet();if(tsDraft.lat==null)locate()}return}
  const f=ev.target.closest('[data-tf]'); if(f){tsDraft.text=$('tp-place').value;tsDraft.far=+f.dataset.tf;renderTripSheet();return}
  if(ev.target.closest('#tp-signin')){$('tripsheet').close();openSheet();return}
  if(ev.target.closest('#tp-here')) locate();
});
$('tripsheet').addEventListener('submit',ev=>{if(ev.target.id==='tp-form')submitTrip(ev)});
document.addEventListener('click',ev=>{const b=ev.target.closest('.tripband [data-trip]');if(b)setTrip('')});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-tripsrc]');if(b){srcPlace=b.dataset.tripsrc;Promise.resolve(openTaste('sources')).then(()=>setTimeout(()=>{const d=$('tastesheet'),c=d.querySelector('.srcplaces'),tabs=d.querySelector('[data-tskind]');if(c){const bar=tabs?tabs.parentElement.getBoundingClientRect().height:0;d.scrollTop+=c.getBoundingClientRect().top-d.getBoundingClientRect().top-bar-16}},60))}});


// ---------- First sign-in walkthrough (households other than home; Harlan's ask, Dec 3, 2026) ----------
// A new household starts with a blank Taste Profile, so the first sign-in walks them through it: a welcome
// screen (ideal day off, then what they're into), one short step per interest they picked (at most 5), and a
// "You're set" screen that plays back what we heard. Answers save into the Taste Profile as they go, so
// everything lands where they'll edit it later. Everything is skippable.
// Design and written rules (Harlan approved Dec 4, 2026; la-weekends/onboarding-redesign/): one header
// ("Step N of M", ✕, progress), one title with the category icon, a one-line description, at most three
// sections that lead with the richest answer, one chip style, one orange button in a footer that never
// scrolls away, and on laptop a step list on the left. It shows once: reaching "You're set" saves
// activities.onboarded on the account; closing it early only stops it coming back on this device.
const WZ_BUCKETS=[['music','Live music'],['food','Food & drink'],['comedy','Comedy'],['activities','Outdoors & activities'],['beaches','Beaches'],['movies','Movies'],['fitness','Health & fitness'],['sports','Sports'],['stage','Theater & stage'],['books','Books & talks'],['daytrips','Day trips'],['dogs','Animals'],['holidays','Holidays']];
const WZ_ICON={music:'music',food:'food',comedy:'comedy',activities:'outdoors',beaches:'beach',movies:'film',fitness:'fitness',sports:'sports',stage:'stage',books:'books',daytrips:'trip',dogs:'pets',holidays:'holiday'};
const WZ_TILE={activities:'Outdoors',stage:'Theater'}; // shorter names on the welcome tiles
// Per step: a description of 60 characters or fewer, then the main question (label, hint of 50 or fewer, placeholder).
const WZC={
  music:{d:'Who you’d go see. We flag their shows.',l:'Artists you love',h:'Separate several with commas.',p:'Add artists'},
  food:{d:'Dinners, pop-ups and tastings that happen once.',l:'What you’d go out for',h:'Type your own, or tap an idea below.',p:'Add a cuisine or kind of event'},
  comedy:{d:'Comics you’d drop everything to see.',l:'Comics you love',h:'We check each one for local dates.',p:'Add comics'},
  activities:{d:'Things you love doing, or want to try.',l:'Love doing',h:'Type your own, or tap an idea below.',p:'Add something you love doing'},
  beaches:{d:'Beach days with something happening.',l:'Beaches you love',h:'Type your own, or tap one below.',p:'Add a beach'},
  movies:{d:'Films you love. We name them in your picks.',l:'Films, directors and actors',h:'Separate several with commas.',p:'Add films, directors or actors'},
  fitness:{d:'Classes, runs and races you’d sign up for.',l:'What keeps you moving',h:'Type your own, or tap an idea below.',p:'Add a class or sport'},
  sports:{d:'Teams you follow. Home games show up in your feed.'},
  stage:{d:'Shows, companies and kinds of theater.',l:'What you’d go see',h:'Separate several with commas.',p:'Add shows or kinds of show'},
  books:{d:'Authors and topics. We find their talks.',l:'Authors and topics',h:'We check each one for talks nearby.',p:'Add authors or topics'},
  daytrips:{d:'Places worth the drive, when something’s on.',l:'Places you love',h:'Type your own, or tap one below.',p:'Add a place'},
  dogs:{d:'Adoption days, petting zoos and zoo events.',l:'Animals you’d love to meet',h:'Type your own, or tap one below.',p:'Add an animal or breed'},
  holidays:{d:'Holidays you celebrate get a lift.',l:'Your holidays',h:'Type your own, or tap one below.',p:'Add a holiday'}
};
let WZ=null; // {phase:'welcome'|'step'|'finish', steps:[kind…], picked:[kind…], day, rest, i}
const WZ_MAX=5;
const wzLabel=k=>(WZ_BUCKETS.find(b=>b[0]===k)||[k,k==='sources'?'Local sources':k])[1];
const wzIcon=(k,w=22)=>SVG(ICONS[WZ_ICON[k]]||ICONS.spark,w);
// Holidays is a seasonal bucket: one wide tile, shown only October to December or when a holiday event is coming up.
const holidaySeason=()=>{const m=new Date().getMonth(); return m>=9||[...EVENTS,...LATER].some(e=>e&&e.cat==='holiday')};
const wzPlan=picked=>(picked.length?picked:['music','food','activities']).slice(0,WZ_MAX);
// What they added in a step, as names (for the rail count and the "You're set" recap).
function wzAdded(k){
  if(k==='sports'){const l=sportsList(); return teamsOf().map(id=>(l.find(x=>x[0]===id)||[])[1]).filter(Boolean)}
  if(k==='activities') return [...likesOf('activities'),...triesOf()];
  const v=venuesFor(k)?venuesOf(k).fav:[];
  return [...likesOf(k),...v];
}
// "Already matching you": one real upcoming event from their own feed in this step's category. None, no card.
function wzPeek(k){
  const cats=BUCKET_CATS[k]||[]; if(!cats.length) return '';
  const today=todayISO();
  const l=EVENTS.filter(e=>cats.includes(e.cat)&&upcoming(e,today)&&!gone(e));
  if(!l.length) return '';
  const e=l.slice().sort((a,b)=>(!!b.match-!!a.match)||(S(b).total-S(a).total))[0];
  const d=dt(e.iso||evISO(e));
  return `<div class="wz-peek"><span class="wz-dt" aria-hidden="true">${DOW[d.getDay()]}<b>${d.getDate()}</b></span><div><small>${e.match?'Already matching you':'Coming up near you'}</small><span class="wz-pt">${esc(e.title)}</span><small>${esc(withMonth(e.when,d))}${e.drive?' · '+esc(String(e.drive).replace(/\s*drive$/,'')):''}</small></div></div>`;
}
const wzSec=(label,hint,body,opt)=>`<section class="wz-sec"><h3 class="wz-l">${esc(label)}${opt?' <span class="wz-opt">Optional</span>':''}</h3>${hint?`<p class="wz-h">${esc(hint)}</p>`:''}${body}</section>`;
const wzTags=(l,attr)=>l.length?`<ul class="wz-tags">${l.map((x,i)=>`<li><span>${esc(x)}</span><button type="button" ${attr}="${i}" aria-label="Remove ${esc(x)}">✕</button></li>`).join('')}</ul>`:'';
const wzField=(attrs,id,ph,max)=>`<form class="wz-field" ${attrs}><label class="vh" for="${id}">${esc(ph)}</label><input id="${id}" type="text" maxlength="${max||1200}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="done"><button type="submit">Add</button></form>`;
const wzChip=(attr,val,label,on)=>`<button type="button" class="wz-chip" ${attr}="${esc(val)}" aria-pressed="${!!on}">${on?'✓ ':''}${esc(label)}</button>`;
function wzIdeas(k){
  const f=IDEAS[k]; if(!f) return '';
  const have=new Set(likesOf(k).map(nkey)), l=f().filter(n=>!have.has(nkey(n)));
  return l.length?`<p class="wz-h wz-ih">Ideas</p><div class="wz-chips">${l.map(n=>`<button type="button" class="wz-chip" data-tsidea="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`:'';
}
function wzVenues(k,label){
  const base=venuesFor(k); if(!base||!base.length) return ''; // the walkthrough only shows venues where we have a starter list
  const fav=venuesOf(k).fav, list=[...base,...fav.filter(n=>!base.includes(n))];
  return wzSec(label||'Venues you like','Tap your favorites.',`<div class="wz-chips">${list.map(n=>wzChip('data-wzven',n,n,fav.includes(n))).join('')}</div>${wzField('data-tsvenadd','ts-venadd','Add a venue',400)}`);
}
// One step: lead with the richest answer (Harlan, Dec 4, 2026). Where typing and tapping feed the same list,
// they're one control: the text box on top, idea chips right under it.
function wzStep(k){
  const c=WZC[k]||{};
  if(k==='sports'){
    const on=new Set(teamsOf()), l=sportsList(), chips=g=>`<div class="wz-chips">${g.map(([id,n])=>wzChip('data-tsteam',id,n,on.has(id))).join('')}</div>`;
    if(GUEST()&&HH.city==='sb') return wzSec('Santa Barbara','Local teams.',chips(l.slice(0,4)))+wzSec('Los Angeles','Worth the drive for a big game.',chips(l.slice(4)));
    return wzSec('Your teams','Tap any you follow.',chips(l));
  }
  if(k==='activities'){
    const have=new Set([...likesOf('activities'),...triesOf()].map(nkey)), ideas=ACT_IDEAS.filter(n=>!have.has(nkey(n)));
    const tags=(w,l)=>l.length?`<ul class="wz-tags">${l.map((x,i)=>`<li><span>${esc(x)}</span><button type="button" data-actdel="${w}:${i}" aria-label="Remove ${esc(x)}">✕</button></li>`).join('')}</ul>`:'';
    return wzSec(c.l,c.h,wzField('data-actadd="love"','act-love',c.p,400)+tags('love',likesOf('activities'))+(ideas.length?`<p class="wz-h wz-ih">Ideas</p><div class="wz-chips">${ideas.map(n=>`<button type="button" class="wz-chip" data-actsug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`:''))
      +wzSec('Want to try','We look for intro classes you can book.',wzField('data-actadd="try"','act-try','Add something you want to try',400)+tags('try',triesOf()));
  }
  let out=wzSec(c.l,c.h,wzField('data-tsadd','ts-add',c.p)+wzTags(likesOf(k),'data-tsdel')+wzIdeas(k));
  if(k==='daytrips'){const r=+tprof('daytrips').range||120; out+=wzSec('How far?','Each way.',`<div class="wz-chips">${RANGES.map(([m,l])=>`<button type="button" class="wz-chip" data-tsrange="${m}" aria-pressed="${r===m}">${r===m?'✓ ':''}${l}</button>`).join('')}</div>`)}
  if(k==='movies'&&(MOV.theaters||[]).length) out+=wzSec('Theaters you’d go to',`Pick up to ${MAXTH}.`,`<div class="wz-chips">${MOV.theaters.map(t=>wzChip('data-tsth',t.id,t.short||t.name,myTh.includes(t.id))).join('')}</div>`);
  if(k==='books') out+=wzVenues(k,'Bookstores and venues');
  else if(k!=='music') out+=wzVenues(k);
  if(k==='music'){
    out+=wzVenues(k);
    const p=tprof('music'), plays=p.spotify&&p.spotify.plays, st=tsUp&&tsUp.k==='music'?tsUp:null;
    out+=wzSec('Spotify history','Sharpens your picks. The file takes days; add it later.',
      (plays?`<p class="wz-done">✓ Uploaded: ${plays.toLocaleString()} plays</p>`:`<label class="wz-up"><input type="file" data-tsfile="music" accept="${UPCOPY.music.accept}" multiple>${UPICON}<span>Upload file</span></label>`)
      +(st&&st.kind!=='ok'?`<p class="fstat ${st.kind}" role="status">${st.kind==='err'?WARN:''}<span>${st.text}</span></p>`:''),true);
  }
  return out;
}
function wzRail(){
  const steps=WZ.phase==='welcome'?wzPlan(WZ.picked):WZ.steps, idx=WZ.phase==='welcome'?-1:WZ.phase==='finish'?steps.length:WZ.i;
  const li=(cls,n,label,sub)=>`<li class="${cls}"><span class="wz-n">${n}</span><span>${esc(label)}${sub?`<small>${esc(sub)}</small>`:''}</span></li>`;
  const peek=WZ.phase==='step'?wzPeek(steps[idx]):WZ.phase==='finish'?wzPeek(steps[0]):'';
  return `<aside class="wz-rail" aria-label="Your setup"><p class="wz-k">SET UP YOUR PICKS</p><p class="wz-rt">About 2 minutes</p><ol>
    ${li(idx<0?'on':'done',idx<0?'•':'✓','Welcome')}
    ${steps.map((k,j)=>{const n=j<idx?wzAdded(k).length:0;return li(j<idx?'done':j===idx?'on':'',j<idx?'✓':j+1,wzLabel(k),n?`${n} added`:'')}).join('')}
    ${li(idx>=steps.length?'on':'',SPARK,'Your picks')}</ol>
    ${peek||'<p class="wz-note">Everything is optional. Change it any time in your Taste Profile.</p>'}</aside>`;
}
function wzHead(label,n,of){
  return `<header class="wz-head"><div class="wz-hrow"><p class="wz-step">${label}</p><button type="button" class="wz-x" data-wzclose aria-label="Close">✕</button></div>${of?`<div class="wz-prog" aria-hidden="true">${[...Array(of)].map((_,j)=>`<i class="${j<=n?'on':''}"></i>`).join('')}</div>`:''}</header>`;
}
function wzTitle(k,t,d){return `<div class="wz-ttl">${k?`<span class="wz-ic">${wzIcon(k)}</span>`:''}<h2 id="wz-t">${esc(t)}</h2></div><p class="wz-d">${esc(d)}</p>`}
function wzCount(){const n=WZ.picked.length; return n?`${n} picked · ${Math.min(n,WZ_MAX)} short step${Math.min(n,WZ_MAX)>1?'s':''}`:'Tap any you like'}
// The same wording as the feed's band (buildingBand), so the promise matches what they see next.
const picksWhen=()=>{const h=+new Intl.DateTimeFormat('en-US',{hour:'numeric',hour12:false,timeZone:'America/Los_Angeles'}).format(new Date()); return h>=7&&h<22?'within about an hour':'by morning'};
function renderWz(){
  const sh=$('tastesheet'); sh.classList.add('wz');
  const old=sh.querySelector('#wl-day'), had=old&&document.activeElement===old, caret=had?old.selectionStart:0;
  let head='',body='',foot='';
  if(WZ.phase==='welcome'){
    const tiles=WZ_BUCKETS.filter(([k])=>k!=='holidays').map(([k,l])=>{const on=WZ.picked.includes(k);return `<button type="button" class="wz-tile" data-wlk="${k}" aria-pressed="${on}">${wzIcon(k)}<span>${esc(WZ_TILE[k]||l)}</span></button>`}).join('')
      +(holidaySeason()?`<button type="button" class="wz-tile wide" data-wlk="holidays" aria-pressed="${WZ.picked.includes('holidays')}">${wzIcon('holidays')}<span>Holidays</span><em>In season now</em></button>`:'');
    head=wzHead('Welcome · about 2 minutes');
    body=wzTitle('',`Welcome${me&&me!=='You'?', '+me:''}`,'Two quick questions, then a few short steps.')
      +`<section class="wz-sec"><h3 class="wz-l"><label for="wl-day">Your ideal day off</label></h3><p class="wz-h">The most useful thing you can tell us.</p><textarea id="wl-day" rows="3" maxlength="600" placeholder="A farmers market, a hike with a view, live music somewhere small">${esc(WZ.day||'')}</textarea></section>`
      +wzSec('What are you into?','Tap any. We’ll set up the first 5 together.',`<div class="wz-tiles" id="wl-chips">${tiles}</div>`);
    foot=`<p class="wz-count" aria-live="polite">${wzCount()}</p><button type="button" class="wz-next" data-wlgo>Start</button>`;
  }else if(WZ.phase==='finish'){
    const rows=WZ.steps.map((k,j)=>{const a=wzAdded(k);return `<li><span class="wz-ic sm">${wzIcon(k,18)}</span><div><b>${esc(wzLabel(k))}</b><span>${a.length?esc(a.slice(0,4).join(', ')+(a.length>4?` +${a.length-4}`:'')):'Nothing yet'}</span></div><button type="button" class="wz-link" data-wzgo="${j}">${a.length?'Edit':'Add'}</button></li>`}).join('');
    const rest=WZ.picked.slice(WZ_MAX).map(wzLabel);
    head=wzHead('All set',WZ.steps.length,WZ.steps.length);
    body=`<span class="wz-hero" aria-hidden="true">${SVG(ICONS.spark,34)}</span>`+wzTitle('',`You’re set${me&&me!=='You'?', '+me:''}`,'Here’s what we heard. Your feed already leans this way.')
      +`<ul class="wz-recap">${rows}</ul><p class="wz-wait">Your personal picks arrive ${picksWhen()}.${rest.length?` ${esc(rest.join(' and ').replace(/ and (?=.* and )/g,', '))} ${rest.length>1?'are':'is'} waiting in your <button type="button" class="wz-link" data-wzprofile="${esc(WZ.picked[WZ_MAX])}">Taste Profile</button> whenever you like.`:''}</p>`;
    foot=`<button type="button" class="wz-back" data-wzback>Back</button><button type="button" class="wz-next" data-wzdone>See my picks</button>`;
  }else{
    const k=WZ.steps[WZ.i], last=WZ.i>=WZ.steps.length-1, peek=wzPeek(k);
    head=wzHead(`Step ${WZ.i+1} of ${WZ.steps.length}`,WZ.i,WZ.steps.length);
    body=wzTitle(k,wzLabel(k),(WZC[k]||{}).d||'')+(peek?`<div class="wz-peek-p">${peek}</div>`:'')+wzStep(k);
    foot=`<button type="button" class="wz-back" data-wzback>Back</button><button type="button" class="wz-next" data-wznext>${last?'Finish':'Next: '+esc(wzLabel(WZ.steps[WZ.i+1]))}</button>`;
  }
  $('ts-body').innerHTML=`<div class="wzx">${wzRail()}<div class="wz-main">${head}<div class="wz-scroll">${body}</div><footer class="wz-foot">${foot}</footer></div></div>`;
  const ta=sh.querySelector('#wl-day'); if(ta&&had){ta.focus({preventScroll:true}); try{ta.setSelectionRange(caret,caret)}catch(_){}}
}
function wzGo(i){
  if(!WZ) return;
  if(i<0){WZ.phase='welcome'; renderTaste(); return}
  if(i>=WZ.steps.length){
    // Reaching "You're set" counts as finished: the feed re-sorts underneath, and it won't show again.
    WZ.phase='finish'; WZ.i=WZ.steps.length;
    setProfile('activities',{onboarded:new Date().toISOString()}); store.set('oo-wz-later','1'); render();
    renderTaste(); const s=$('tastesheet').querySelector('.wz-scroll'); if(s) s.scrollTop=0; return;
  }
  // How far they got, for the pilot dashboard's "walkthrough" line (a number, nothing they typed).
  if(i+1>(+tprof('activities').wz_step||0)) setProfile('activities',{wz_step:i+1,wz_steps:WZ.steps.length});
  WZ.phase='step'; WZ.i=i; tsKind=WZ.steps[i]; tsParsed=null; tsUp=null; srcMsg=null; renderTaste();
  const s=$('tastesheet').querySelector('.wz-scroll'); if(s) s.scrollTop=0;
}
function wzStart(){
  const ta=$('tastesheet').querySelector('#wl-day'); if(ta) WZ.day=ta.value;
  const picked=WZ.picked.slice(), day=String(WZ.day||'').trim().slice(0,600);
  setProfile('activities',{dayoff:day,interests:picked});
  // At most 5 steps (Harlan, Dec 4, 2026): the first 5 tapped, in the tile order. Every bucket tapped still
  // re-sorts the feed at once; the rest wait in the Taste Profile.
  WZ.steps=wzPlan(picked); WZ.rest=Math.max(0,picked.length-WZ_MAX);
  setProfile('activities',{wz_step:1,wz_steps:WZ.steps.length});
  wzGo(0);
}
$('tastesheet').addEventListener('input',ev=>{if(WZ&&ev.target.id==='wl-day') WZ.day=ev.target.value});
$('tastesheet').addEventListener('click',ev=>{
  if(!WZ) return;
  const t=ev.target;
  const tile=t.closest('[data-wlk]'); if(tile){const k=tile.dataset.wlk, on=tile.getAttribute('aria-pressed')!=='true';
    WZ.picked=on?[...WZ.picked,k]:WZ.picked.filter(x=>x!==k);
    WZ.picked=WZ_BUCKETS.map(b=>b[0]).filter(x=>WZ.picked.includes(x)); // tile order
    tile.setAttribute('aria-pressed',on); const c=$('tastesheet').querySelector('.wz-count'); if(c) c.textContent=wzCount();
    const r=$('tastesheet').querySelector('.wz-rail'); if(r) r.outerHTML=wzRail(); return}
  if(t.closest('[data-wlgo]')){wzStart(); return}
  if(t.closest('[data-wznext]')){wzGo(WZ.i+1); return}
  if(t.closest('[data-wzback]')){wzGo(WZ.phase==='finish'?WZ.steps.length-1:WZ.i-1); return}
  const g=t.closest('[data-wzgo]'); if(g){wzGo(+g.dataset.wzgo); return}
  if(t.closest('[data-wzdone]')||t.closest('[data-wzclose]')){$('tastesheet').close(); return}
  const pf=t.closest('[data-wzprofile]'); if(pf){const k=pf.dataset.wzprofile; $('tastesheet').close(); setTimeout(()=>openTaste(k),50); return}
  // Venues in the walkthrough: a tap makes it a favorite, a second tap undoes it (no "skip" state here).
  const vn=t.closest('[data-wzven]'); if(vn){const n=vn.dataset.wzven, v=venuesOf(tsKind);
    v.avoid=v.avoid.filter(x=>x!==n); v.fav=v.fav.includes(n)?v.fav.filter(x=>x!==n):[...v.fav,n];
    setProfile(tsKind,{venues:v}); tsRerender(`[data-wzven="${CSS.escape(n)}"]`); return}
});
function maybeWelcome(){
  if(!GUEST()||(!session&&!DEMO)||WZ||store.get('oo-wz-later')==='1'||tprof('activities').onboarded) return;
  if(document.querySelector('dialog[open]')) return;
  const a=tprof('activities');
  WZ={phase:'welcome',steps:[],picked:Array.isArray(a.interests)?a.interests.filter(k=>WZ_BUCKETS.some(b=>b[0]===k)):[],day:a.dayoff||'',rest:0,i:-1};
  openTaste();
}

// ---------- Pilot dashboard (admins only; counts, never what anyone hearted) ----------
// pilot_usage() (households.sql) returns, per household and week: days opened, hearts, bookings, hides,
// Taste Profile sections and hearts per source. The run for each pilot household also writes
// data/pilot/<id>.json, encrypted with the admin's household key: how many picks each source supplied
// and whether it could be read. Together they answer "are the sources fresh and relevant?".
async function openPilot(){
  const d=$('pilotsheet'); if(!d) return;
  $('pl-body').innerHTML='<p class="muted">Loading…</p>'; d.showModal();
  let u=null; try{u=DEMO?DEMO.pilot:await api('rpc/pilot_usage',{method:'POST',body:'{}'})}catch(_){}
  if(!Array.isArray(u)){$('pl-body').innerHTML='<p class="fstat warn">'+WARN+'<span>The pilot numbers aren’t available. Run supabase/households.sql first, and sign in as the admin.</span></p>';return}
  const pilots=u.filter(h=>h.id!=='home');
  if(!pilots.length){$('pl-body').innerHTML='<p class="muted">No pilot households yet. Once your sister’s account is set up, her numbers show here.</p>';return}
  const out=[];
  for(const h of pilots){
    let st=null; const id=h.id||'';
    if(DEMO&&DEMO.pilotStats) st=DEMO.pilotStats[id]||null;
    try{if(!DEMO&&id&&HH.key){const r=await fetch(`data/pilot/${encodeURIComponent(id)}.json?r=${Date.now()}`,{cache:'no-store'});if(r.ok)st=await decryptTrip(await r.json(),HH.key)}}catch(_){}
    out.push(pilotBlock(h,st));
  }
  $('pl-body').innerHTML=out.join('');
}
function pilotBlock(h,st){
  const w=h.weeks||[], cur=w[0]||{}, prev=w[1]||{};
  const delta=(a,b)=>a>b?`<span class="pl-up">▲ from ${b}</span>`:a<b?`<span class="pl-dn">▼ from ${b}</span>`:`<span class="pl-eq">same as last week</span>`;
  const kpi=(n,l,d)=>`<div class="pl-kpi"><b>${n}</b><span>${l}</span>${d||''}</div>`;
  const hb=h.hearts_by_source||{}, srcs=(st&&Array.isArray(st.sources))?st.sources:[];
  const names=[...new Set([...srcs.map(x=>x.name),...Object.keys(hb).filter(k=>k!=='unknown')])];
  const rows=names.map(n=>{const x=srcs.find(s=>s.name===n)||{}, p=+x.picks||0, hh=+hb[n]||0, rate=p?Math.round(hh/p*100):null;
    const ok=x.status==='ok'||(!x.status&&p), lab=x.status==='ok'?'✓ read fine':x.status?'⚠ '+(x.note||x.status):'–';
    return `<tr><td>${x.added?'<i>Added by them:</i> ':''}${esc(n)}</td><td>${p}</td><td>${hh}</td><td>${rate==null?'–':`<span class="pl-bar" style="width:${Math.max(2,rate*1.2)}px"></span> ${rate}%`}</td><td><span class="pl-pill ${ok?'ok':'warn'}">${esc(lab)}</span></td></tr>`}).join('');
  const rhythm=w.slice(0,4).map((x,i)=>`<li><span>${i?`${i} week${i>1?'s':''} ago`:'This week'}</span><span class="pl-days">${[...Array(7)].map((_,j)=>`<i class="${j<(+x.days_opened||0)?'on':''}"></i>`).join('')}</span><b>${+x.days_opened||0}/7</b></li>`).join('');
  return `<section class="pl-hh"><h3>${esc(h.household)} · ${esc((CITY[h.city]||{name:h.city}).name)}</h3>
    <div class="pl-kpis">${kpi(`${+cur.days_opened||0} / 7`,'days opened this week',delta(+cur.days_opened||0,+prev.days_opened||0))}${kpi(+cur.hearts||0,'hearts this week',delta(+cur.hearts||0,+prev.hearts||0))}${kpi(+cur.booked||0,'booked this week',delta(+cur.booked||0,+prev.booked||0))}${kpi(`${+h.taste_sections||0} / ${PKINDS.length}`,'Taste Profile sections started','')}</div>
    <div class="pl-two"><div class="pl-panel"><h4>Are the sources fresh and relevant?</h4><p class="muted small">Per source: picks it supplied in the last 2 weeks, and how many of those were hearted. Counts only.</p>
      ${rows?`<table class="pl-t"><thead><tr><th>Source</th><th>Picks</th><th>Hearted</th><th>Hit rate</th><th>Health</th></tr></thead><tbody>${rows}</tbody></table>`:'<p class="muted small">Fills in after the first daily run.</p>'}
      ${hb.unknown?`<p class="muted small">${hb.unknown} heart${hb.unknown>1?'s':''} on picks with no source recorded.</p>`:''}</div>
    <div class="pl-panel"><h4>Weekly rhythm</h4><p class="muted small">Days the site was opened, by week.</p><ul class="pl-rh">${rhythm}</ul>
      <h4>Hides</h4><p class="muted small">${+cur.hides||0} “not for me” this week (${+prev.hides||0} last week).</p></div></div>
    ${pilotHealth(h,st)}</section>`;
}
// "Is it working?": five checks product teams use on a new app (Harlan asked for benchmarks, Dec 3, 2026),
// each one plain counts, plus the questions for his phone call, which cover what the data can't see.
const PL_CALL=[
  ['Did you go?','Which picks did you actually go to, even ones you never hearted or booked here?'],
  ['Discovery','Of what you hearted, what hadn’t you heard of before?'],
  ['Feels like you?','Did the picks feel like you, or like a generic list of what’s on in town?'],
  ['Fresh?','Where do you usually hear about things? Did anything here beat that?'],
  ['Missing','What did you wish was on there that wasn’t?']];
function pilotHealth(h,st){
  const sw=(st&&Array.isArray(st.weeks))?st.weeks:[], ws=h.weeks||[], pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
  const dd=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
  const row=(t,v,n)=>`<li><span class="pl-q">${t}</span><b>${v}</b>${n?`<span class="muted small">${n}</span>`:''}</li>`;
  const ob=h.onboard||{}, out=[];
  // 1. Walkthrough
  out.push(row('Walkthrough',ob.done?'Finished':ob.step?`Stopped at step ${ob.step} of ${ob.steps||'?'}`:'Not started',ob.done?'':'Where people stop shows which section felt like too much.'));
  // Did they write the ideal-day-off sentence? (Harlan, Dec 4, 2026: it leads the welcome screen; this shows whether that works.)
  if(ob.step||ob.done) out.push(row('Ideal day off',ob.dayoff?'Written':ob.dayoff===false?'Skipped':'Not counted yet',ob.dayoff===undefined?'Run supabase/onboarding.sql to count it.':ob.dayoff?'':'Leading with it didn’t land this time.'));
  // 2. Time to first heart
  const fv=h.first_visit, fh=h.first_heart;
  out.push(row('Time to first heart',fh&&fv?(dd(fv,fh)<=0?'Same day':`${dd(fv,fh)} day${dd(fv,fh)>1?'s':''}`):fv?'No heart yet':'Not opened yet','How long until something felt worth saving.'));
  // 3. Do the top picks win? Picks shown in the last 2 weeks come from the run's stats.
  const two=sw.slice(0,2), tp=two.reduce((a,x)=>a+(+x.top||0),0), ap=two.reduce((a,x)=>a+(+x.picks||0),0);
  const ht=+h.hearts_top_2w||0, ha=+h.hearts_2w||0, rt=tp?ht/tp:null, rr=ap>tp?(ha-ht)/(ap-tp):null;
  out.push(row('Top picks vs the rest',rt==null||rr==null?'Fills in after the first week':`${pct(ht,tp)} vs ${pct(ha-ht,ap-tp)}`,
    rt==null||rr==null?'Share of each that got hearted, last 2 weeks.':rt>=rr?'Top picks win: the ranking is working.':'The rest wins: the ranking needs a look.'));
  // 4. Fresh: picks this week she hadn't been shown before.
  const c=sw[0]||{};
  out.push(row('Fresh this week',c.picks?`${+c.fresh||0} of ${c.picks} new (${pct(+c.fresh||0,+c.picks)})`:'Fills in after the first run','Picks not shown in an earlier week.'));
  // 5. Does it learn? Hit rate by week next to how much of the Taste Profile was filled.
  const lr=sw.slice(0,4).map(x=>{const u=ws.find(w=>String(w.week).slice(0,10)===String(x.week).slice(0,10))||{};
    return `<span>${esc(dayLabel(new Date(String(x.week).slice(0,10)+'T12:00')))}: <b>${pct(+u.hearts||0,+x.picks)}</b> hit rate, ${+x.sections||0}/${PKINDS.length} sections</span>`}).reverse().join('');
  out.push(row('Does it learn?',lr?'':'Fills in after the first week',lr?`<span class="pl-learn">${lr}</span>`:'Hit rate should rise as the Taste Profile fills.'));
  const call=fv?(()=>{const d=new Date(fv+'T12:00');d.setDate(d.getDate()+14);return d.toISOString().slice(0,10)})():'';
  return `<div class="pl-two"><div class="pl-panel"><h4>Is it working?</h4><p class="muted small">Five standard checks for a new app. Compare her with herself week to week, since one household has no benchmark.</p><ul class="pl-hl">${out.join('')}</ul></div>
    <div class="pl-panel"><h4>Phone check-in</h4><p class="muted small">${call?`Your call with her: about ${esc(dayLabel(new Date(call+'T12:00')))}.`:'About two weeks after her first visit.'} These cover what the data can’t see.</p>
      <ol class="pl-call">${PL_CALL.map(([t,q])=>`<li><b>${t}${/[?]$/.test(t)?'':'.'}</b> ${q}</li>`).join('')}</ol></div></div>`;
}
if($('pl-open')) $('pl-open').addEventListener('click',()=>{$('sheet').close();openPilot()});

// ---------- Loading, and the "pin went for a walk" screen ----------
// Until events.json is in, the tabs show a loading state, never empty states: an empty list
// would say "nothing's on" when really the data just hasn't arrived (Nov 28: a slow load
// during a deploy made every tab look empty). A load that hangs gives up after 9 seconds,
// tries once more, then shows the maintenance screen with Try again.
// Which household is signed in (households.sql). Until it's run, or when signed out, everyone is 'home'.
let hhChecked=false;
async function loadHousehold(){
  if(DEMO){if(DEMO.household)HH=Object.assign({},HH,DEMO.household);hhChecked=true;if(hasPlaces()&&!gpLoaded)gpLoad();return}
  if(!enabled||!session) return;
  try{
    const r=await api('rpc/my_household_info',{method:'POST',body:'{}'}); hhChecked=true;
    if(r&&r.id){HH={id:r.id,name:r.name||'',city:r.city||'la',key:r.key||'',admin:!!r.admin,features:Array.isArray(r.features)?r.features:[]};store.set(LHH,JSON.stringify({id:HH.id,name:HH.name,city:HH.city,features:HH.features}));if(hasPlaces()&&!gpLoaded)gpLoad()}
    if($('pl-open')) $('pl-open').hidden=!HH.admin;
  }catch(_){/* households.sql not run yet, or offline: keep the household we had */}
}
// The feed for this household: LA's public events.json for 'home', else that household's private,
// encrypted file. Before a household's first run there's no file yet: an empty feed that says so.
const firstFeed=()=>({events:[],weeks:[],curated:[],panels:[],later:[],games:[],
  headline:'Your first picks are on the way',intro:`We’re finding the best sources for ${cityName()} and matching them to your Taste Profile. Your first picks arrive by tomorrow morning. The more you add to your Taste Profile, the better they get.`});
async function loadFeed(){
  await loadHousehold();
  if(!GUEST()){const d=await fetchEvents(); d._la=true; return d}
  if(DEMO) return DEMO.feed||firstFeed();
  if(!session) {const d=await fetchEvents(); d._la=true; return d} // signed out: the splash covers the page
  if(!HH.key) throw new Error('no-key');
  const r=await fetch(`data/h/${encodeURIComponent(HH.id)}.json?r=${Date.now()}`,{cache:'no-store'});
  // No feed of their own yet: the city's starter feed (generic local picks and the sources we read, nothing
  // personal, so it's public), then the "on the way" screen. Harlan, Dec 3: a new household starts there.
  if(r.status===404){
    try{const c=await fetch(`data/c/${encodeURIComponent(HH.city||'')}.json?r=${Date.now()}`,{cache:'no-store'}); if(c.ok){const d=await c.json(); if(d&&Array.isArray(d.events)) return d}}catch(_){}
    return firstFeed();
  }
  if(!r.ok) throw new Error('http-'+r.status);
  const d=await decryptTrip(await r.json(),HH.key);
  if(!d||!Array.isArray(d.events)) throw new Error('bad-data');
  return d;
}
async function fetchEvents(tries=2){
  for(let i=0;i<tries;i++){
    const ac=new AbortController(), t=setTimeout(()=>ac.abort(),9000);
    try{
      const r=await fetch('data/events.json'+(i?'?r='+Date.now():''),{cache:i?'no-store':'no-cache',signal:ac.signal});
      if(!r.ok) throw new Error('http-'+r.status);
      const d=await r.json();
      if(!d||!Array.isArray(d.events)) throw new Error('bad-data');
      return d;
    }catch(e){ if(i===tries-1) throw e; await new Promise(r=>setTimeout(r,1200)) }
    finally{clearTimeout(t)}
  }
}
// One line, on purpose: the pin riding in the bed of an electric truck, stuck on the 405.
const DOWN_LINES=[
  ['Stuck in traffic on the 405.','This week’s picks are taking the long way. Give it a second and try again.'],
];
let downLine=0;
function renderWait(){
  renderTabs();
  ['view-now','view-later','view-saved','view-search'].forEach(v=>$(v).hidden=true);
  $('days').hidden=true; $('chips').hidden=true; setStatus('');
  const w=$('view-wait'); w.hidden=false; document.body.dataset.tab='wait';
  if(LOAD==='loading'){
    $('vtitle').textContent='Loading…'; $('vsub').textContent='';
    w.innerHTML=`<div class="skel" aria-hidden="true">${'<div class="skel-card"><i></i><b></b><b class="s"></b></div>'.repeat(3)}</div><p class="vh" role="status">Loading this week’s picks</p>`;
    return;
  }
  const [h,p]=DOWN_LINES[downLine];
  $('vtitle').textContent=''; $('vsub').textContent='';
  w.innerHTML=`<div class="down" role="alert">
    <svg class="down-pin" viewBox="0 0 300 190" aria-hidden="true">
      <!-- The pin, top down, driving an R3-style convertible out of a jam. Cel shaded: flat fills, a hard shadow tone, dark outlines. -->
      <path d="M0 96 L120 40 H180 L300 96 V190 H0 Z" class="down-asphalt"/>
      <path d="M150 44 V60 M150 70 V88" class="down-lane"/>
      <g class="down-traffic"><g class="tr r0"><rect x="2" y="46" width="30" height="16" rx="5" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect x="6" y="40" width="22" height="8" rx="3" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="5" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="23" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="38" y="46" width="30" height="16" rx="5" fill="#c7a3a8" stroke="#1f2a22" stroke-width="1.5"/><rect x="42" y="40" width="22" height="8" rx="3" fill="#c7a3a8" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="41" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="59" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="78" y="46" width="30" height="16" rx="5" fill="#b7bfc6" stroke="#1f2a22" stroke-width="1.5"/><rect x="82" y="40" width="22" height="8" rx="3" fill="#b7bfc6" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="81" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="99" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="113" y="46" width="30" height="16" rx="5" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect x="117" y="40" width="22" height="8" rx="3" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="116" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="134" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="149" y="46" width="30" height="16" rx="5" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect x="153" y="40" width="22" height="8" rx="3" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="152" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="170" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="189" y="46" width="30" height="16" rx="5" fill="#a7c4a0" stroke="#1f2a22" stroke-width="1.5"/><rect x="193" y="40" width="22" height="8" rx="3" fill="#a7c4a0" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="192" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="210" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="225" y="46" width="30" height="16" rx="5" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect x="229" y="40" width="22" height="8" rx="3" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="228" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="246" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r0"><rect x="261" y="46" width="30" height="16" rx="5" fill="#a7c4a0" stroke="#1f2a22" stroke-width="1.5"/><rect x="265" y="40" width="22" height="8" rx="3" fill="#a7c4a0" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="264" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="282" y="50" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="1" y="62" width="38" height="20" rx="5" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect x="5" y="56" width="30" height="8" rx="3" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="4" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="30" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="43" y="62" width="38" height="20" rx="5" fill="#c9a98b" stroke="#1f2a22" stroke-width="1.5"/><rect x="47" y="56" width="30" height="8" rx="3" fill="#c9a98b" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="46" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="72" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="91" y="62" width="38" height="20" rx="5" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect x="95" y="56" width="30" height="8" rx="3" fill="#9fb3bf" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="94" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="120" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="131" y="62" width="38" height="20" rx="5" fill="#c9a98b" stroke="#1f2a22" stroke-width="1.5"/><rect x="135" y="56" width="30" height="8" rx="3" fill="#c9a98b" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="134" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="160" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="173" y="62" width="38" height="20" rx="5" fill="#c7a3a8" stroke="#1f2a22" stroke-width="1.5"/><rect x="177" y="56" width="30" height="8" rx="3" fill="#c7a3a8" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="176" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="202" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="223" y="62" width="38" height="20" rx="5" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect x="227" y="56" width="30" height="8" rx="3" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="226" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="252" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g><g class="tr r1"><rect x="267" y="62" width="38" height="20" rx="5" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect x="271" y="56" width="30" height="8" rx="3" fill="#8fa2c7" stroke="#1f2a22" stroke-width="1.5"/><rect class="brake" x="270" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/><rect class="brake" x="296" y="66" width="6" height="3.5" rx="1.5" fill="#ff4d3d"/></g></g>
      <ellipse cx="150" cy="176" rx="104" ry="9" fill="#000" opacity=".16"/>
      <g class="down-car">
        <g class="down-rider"><g transform="translate(113 34) scale(.62)">
          <path d="M33 62 A33 33 0 1 1 87 62 L60 100 Z" fill="#FFAD46" stroke="#1f2a22" stroke-width="5" stroke-linejoin="round"/>
          <path d="M60 22 A33 33 0 0 1 87 62 L60 100 Z" fill="#e8902c"/>
          <path d="M44 52 V40 A16 16 0 0 1 76 40 V52" fill="none" stroke="#333" stroke-width="9"/><path d="M51 54 A9 9 0 0 1 69 54 Z" fill="#fff"/></g></g>
        <path d="M86 118 L100 84 Q102 80 106 80 H194 Q198 80 200 84 L214 118 Z" fill="#80D8F5" fill-opacity=".38" stroke="#1f2a22" stroke-width="3" stroke-linejoin="round"/>
        <path d="M128 112 Q150 98 172 112" fill="none" stroke="#1f2a22" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="72" cy="114" rx="11" ry="7" fill="#4f7a55" stroke="#1f2a22" stroke-width="3"/><ellipse cx="228" cy="114" rx="11" ry="7" fill="#4f7a55" stroke="#1f2a22" stroke-width="3"/>
        <rect x="70" y="150" width="28" height="26" rx="7" fill="#2b2b2b" stroke="#1f2a22" stroke-width="3"/><rect x="202" y="150" width="28" height="26" rx="7" fill="#2b2b2b" stroke="#1f2a22" stroke-width="3"/>
        <path d="M64 136 Q64 118 84 116 H216 Q236 118 236 136 V156 Q236 166 224 166 H76 Q64 166 64 156 Z" fill="#5d8d63" stroke="#1f2a22" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M66 148 H234 V156 Q234 164 224 164 H76 Q66 164 66 156 Z" fill="#46704c"/>
        <path d="M84 118 H216 Q226 119 230 126 H70 Q74 119 84 118 Z" fill="#7fae84"/>
        <path d="M104 128 H196" stroke="#fff6c2" stroke-width="3" stroke-linecap="round" class="down-bar"/>
        <rect x="76" y="124" width="22" height="30" rx="11" fill="#fff6c2" stroke="#1f2a22" stroke-width="3" class="down-lamp"/>
        <rect x="202" y="124" width="22" height="30" rx="11" fill="#fff6c2" stroke="#1f2a22" stroke-width="3" class="down-lamp"/>
        <rect x="82" y="128" width="5" height="14" rx="2.5" fill="#fff"/><rect x="208" y="128" width="5" height="14" rx="2.5" fill="#fff"/>
        <rect x="122" y="150" width="56" height="8" rx="4" fill="#2f4634" stroke="#1f2a22" stroke-width="2"/>
      </g></svg>
    <h1>${esc(h)}</h1><p>${esc(p)}</p>
    <div class="ebtns"><button type="button" class="pbtn" id="retry">Try again</button></div>
    <p class="down-hint"><span class="ptr-only">Or pull down to refresh. </span>Still stuck? Check back in a few minutes; updates go live in about two.</p>
  </div>`;
  $('retry').onclick=async()=>{if(await boot(true))start()};
}
async function boot(again){
  if(again){LOAD='loading';const b=$('retry');if(b){b.disabled=true;b.textContent='Trying…'}}
  try{ LADATA=await loadFeed(); await loadTrips(true); applyData() }
  catch(_){ LOAD='down'; downLine=(downLine+(again?1:0))%DOWN_LINES.length; renderWait(); if(again)$('retry')?.focus(); return false }
  LOAD='ready'; $('view-wait').hidden=true; $('view-wait').innerHTML='';
  return true;
}

// Everything that needs the events in hand. Runs once, after the first good load
// (straight away, or after Try again / pull-to-refresh on the maintenance screen).
let started=false;
function start(){
  if(started){render();return} started=true;
  try{(JSON.parse(store.get(LS)||'[]')).forEach(id=>IDS.has(id)&&mine.add(id))}catch(_){}
  try{(JSON.parse(store.get(LSB)||'[]')).forEach(id=>IDS.has(id)&&booked.add(id))}catch(_){}
  try{const d=JSON.parse(store.get(LSD)||'[]');if(Array.isArray(d))details=new Map(d.filter(x=>Array.isArray(x)&&IDS.has(x[0])&&x[1]&&typeof x[1]==='object'))}catch(_){}
  try{const h=JSON.parse(store.get(LSH)||'[]');if(Array.isArray(h))hidden=new Map(h.filter(x=>Array.isArray(x)&&typeof x[0]==='string').slice(-300));reindexHidden()}catch(_){}
  if(DEMO){
    me=DEMO.me||'Harlan';
    Object.entries(DEMO.others||{}).forEach(([id,names])=>IDS.has(id)&&others.set(id,new Set(names)));
    people=[me,DEMO.partner].filter(Boolean);
    Object.entries(DEMO.details||{}).forEach(([id,x])=>IDS.has(id)&&details.set(id,Object.assign({},x,x.by==='partner'?{by:'partner',byName:DEMO.partner}:{})));
    (DEMO.partnerBooked||[]).forEach(id=>{if(IDS.has(id)){booked.add(id);bookedBy.set(id,DEMO.partner||'Emily')}});
    if(!store.get('ooth-demo-seeded')){(DEMO.mine||[]).forEach(id=>IDS.has(id)&&mine.add(id));(DEMO.booked||[]).forEach(id=>IDS.has(id)&&booked.add(id));saveLocal();store.set('ooth-demo-seeded','1')}
  }
  {const ok=new Set(filters().map(f=>f[0]));sel=new Set([...sel].filter(k=>ok.has(k)))}
  renderStatic(); updateAuthUI(); render();
  if(enabled) readHash();
  updateAuthUI();
  deepLink();
  pull();
  loadTaste().then(()=>{if(tab==='now'&&!query.trim())renderMovies()});
  if(SPID) spReturn();
}
// ---------- Places (Dec 13, 2026) ----------
// A second list inside Saved: places to go someday (restaurants, bars, bookstores…), with no dates.
// Events are "what's on"; Places is "where we've been meaning to go". It earns its spot by tying back
// to the feed: a saved place lights up when something is on there, or when a trip puts you near it.
// Written rules (Harlan's principle: every label and order has one):
//  1. Who sees it: only a household with the 'places' switch on (households.features; Harlan and Emily's
//     'home' for now). Without the switch there is no Events | Places control and nothing is loaded.
//  2. What we keep: Google lets us store only a place's ID. The name, photo, rating and description are
//     asked for fresh on each visit to the site and reused only until the tab or app is closed. Our own
//     data is stored: type, note, order, hearts, stars, and the day you went.
//  3. Cost: every Google request goes through the `places` server function, which counts them and stops
//     at 900 a month per kind (search, lookup, photo), under Google's 1,000 free. Over the cap, the list
//     still works from your own data and says details are back on the 1st. To spend less: search runs
//     when you press Search, not as you type; results show no photos; a photo loads when its card
//     scrolls into view.
//  4. Types: Restaurant, Bar, Museum, Bookstore, Outdoors, Other. Guessed from Google's type when you
//     save, and yours to change on the save sheet.
//  5. Hearts work like events: saving hearts it for you. The pill says ♥ You, ♥ Emily (tap = me too),
//     or ♥♥ Both. Chips All / Mine / theirs / Both follow the same buckets as Saved events.
//  6. Sort: My order (drag ⋮⋮, shared by the household, the only view with rank numbers and handles),
//     My rating (your stars, high to low; unrated last; ties keep My order), Google rating (high to low;
//     ties go to the place with more reviews; places with no rating last). My order is one list across
//     all types; the two rating sorts are grouped by type, sorted inside each group (Harlan, Dec 13).
//     Every card is tagged with its type, and the type chips narrow any of them.
//  7. Stars are yours, 1 to 5. Before you've been: how much you want to go. After: how it was.
//     Tapping your current star again clears it. Your partner's stars show beside yours.
//  8. Been there moves a place to the Been there list (newest visit first) with today's date. Go again
//     moves it back, keeping its stars. ✕ works like ✕ on an event card: one tap, the card fades, and the
//     toast offers Undo. It removes the place for the whole household once the Undo has gone.
//  9. A new place goes to the bottom of My order.
// 10. "Event here": an upcoming event on the site whose venue contains the place's name (or the other
//     way round; names under 5 letters never match). The soonest one shows, and opens its card.
//     "Near you now": a trip is on, it has a location, and the place is within 5 miles of it.
// 11. Edit: the ✎ Edit chip beside a place's type tag (the same chip events use for "Edit") opens the save
//     sheet to change its type or note. Its spot in My order, hearts and stars stay as they are.
// 12. The top stays short: Events | Places with a ＋ beside it (opens search; ✕ closes it), the type chips,
//     then one line with two menus: Show (Everyone's / Mine / theirs / Both, only when item 5's chips would
//     show) and Sort. The counts live on the Places tab and the Been there row, not under the title.
//     The tip line shows on the first 3 visits per device. With no places yet, search is already open.
const GP_KINDS=[['restaurant','Restaurant','Restaurants','🍝'],['bar','Bar','Bars','🍸'],['museum','Museum','Museums','🏛'],['bookstore','Bookstore','Bookstores','📚'],['outdoors','Outdoors','Outdoors','🌲'],['other','Other','Other','📍']];
const gpK=k=>GP_KINDS.find(x=>x[0]===k)||GP_KINDS[5];
const GP_HOME={lat:34.1508,lng:-118.449,name:'Sherman Oaks'};
const GP_CAP=900, GP_NEAR_MI=5;
const hasPlaces=()=>DEMO?!!DEMO.places:Array.isArray(HH.features)&&HH.features.includes('places');
let savedMode='events';
let GP=[], gpSig='', gpLoaded=false, gpErr='', gpFilling=false, gpUsage=null;
let gpSort='mine', gpKind='', gpWho='', gpBeen=false, gpQ='', gpRes=null, gpBusy=false, gpAdd=false;
// The one-line tip under the menus shows on the first 3 visits to Places on this device, then stays away (rule 12).
let gpHintN=null;
const gpHintOn=()=>{if(gpHintN===null){gpHintN=(+store.get('oo-gp-tip')||0)+1; if(gpHintN<=4) store.set('oo-gp-tip',String(gpHintN))} return gpHintN<=3};
const gpPaused={search:false,details:false,photo:false}, gpTried=new Set();
// This visit's copy of what Google told us (rule 2): gone when the tab or app closes.
const GPD=new Map(), GPPH=new Map();
try{JSON.parse(sessionStorage.getItem('oo-gp-d')||'[]').forEach(([k,v])=>GPD.set(k,v));JSON.parse(sessionStorage.getItem('oo-gp-ph')||'[]').forEach(([k,v])=>GPPH.set(k,v))}catch(_){}
const gpCache=()=>{try{sessionStorage.setItem('oo-gp-d',JSON.stringify([...GPD]));sessionStorage.setItem('oo-gp-ph',JSON.stringify([...GPPH]))}catch(_){}};
// Google's type -> one of our six (rule 4).
function gpGuess(d){
  const t=[d.ptype,...(d.types||[])].filter(Boolean).join(' ');
  if(/book_store|library/.test(t)) return 'bookstore';
  if(/museum|art_gallery/.test(t)) return 'museum';
  if(/\bbar\b|_bar\b|pub\b|night_club|brewery|winery|cocktail/.test(t)) return 'bar';
  if(/restaurant|cafe|bakery|coffee|meal_|food|diner|deli|ice_cream|steak|pizza|sandwich/.test(t)) return 'restaurant';
  if(/park|hiking|beach|garden|trail|campground|zoo|natural_feature|marina|golf/.test(t)) return 'outdoors';
  return 'other';
}
const gpCount=n=>n==null?'':n>=10000?Math.round(n/1000)+'k':n>=1000?(n/1000).toFixed(1).replace('.0','')+'k':String(n);
const gpDay=iso=>{const [y,m,d]=String(iso).split('-').map(Number);return `${MONTHS[m-1].slice(0,3)} ${d}${y!==new Date().getFullYear()?', '+y:''}`};
const gpNextMonth=()=>{const d=new Date();return MONTHS[(d.getMonth()+1)%12].slice(0,3)+' 1'};
const gpTheirs=p=>(p.who||[]).filter(n=>n&&n!=='?');
const gpTogo=()=>GP.filter(p=>!p.visited), gpWent=()=>GP.filter(p=>p.visited).sort((a,b)=>String(b.visited).localeCompare(String(a.visited)));
const gpName=p=>(GPD.get(p.id)||{}).name||'';
async function gpCall(body){
  if(DEMO){const P=DEMO.places;
    if(body.action==='search') return P.paused?{paused:true}:{places:(P.search||[]).filter(d=>tnorm(d.name).includes(tnorm(body.q).split(' ')[0]))};
    if(body.action==='details') return P.pausedDetails?{paused:true}:{places:body.ids.map(id=>(P.details||{})[id]||{id,gone:true})};
    return {uri:''}}
  const t=await token(); if(!t) throw new Error('signed-out');
  const r=await fetch(`${SB}/functions/v1/places`,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  if(!r.ok) throw new Error('http-'+r.status);
  return r.json();
}
const gpNorm=p=>({id:String(p.id),kind:gpK(p.kind)[0],note:p.note||'',rank:+p.rank||0,visited:p.visited||'',by:p.by||'',mine:!!p.mine,stars:p.stars||0,who:Array.isArray(p.who)?p.who:[],their:p.their&&typeof p.their==='object'?p.their:{}});
// Places removed with ✕ whose Undo is still showing: id -> {place, timer}. Deleted for real when the timer ends,
// or straight away if the page is put away first.
const gpGone=new Map();
function gpGoneFlush(id){
  const g=gpGone.get(id); if(!g) return; clearTimeout(g.t); gpGone.delete(id);
  if(!DEMO) api(`saved_places?place_id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:{Prefer:'return=minimal'},keepalive:true}).catch(gpFail);
}
addEventListener('pagehide',()=>[...gpGone.keys()].forEach(gpGoneFlush));
document.addEventListener('visibilitychange',()=>{if(document.hidden)[...gpGone.keys()].forEach(gpGoneFlush)});
async function gpLoad(){
  if(!hasPlaces()||(!DEMO&&(!enabled||!session))) return;
  try{
    const r=DEMO?DEMO.places.list:await api('rpc/get_places',{method:'POST',body:'{}'});
    if(r===null&&!DEMO) throw new Error('off');
    if(gpDrag) return; // mid-drag: the next refresh picks it up
    const l=(r||[]).map(gpNorm).filter(p=>!gpGone.has(p.id)).sort((a,b)=>a.rank-b.rank), sig=JSON.stringify(l);
    if(gpLoaded&&sig===gpSig&&!gpErr){gpFill(); return}
    GP=l; gpSig=sig; gpLoaded=true; gpErr='';
  }catch(_){gpErr=gpLoaded?'':'load'}
  if(DEMO) gpUsage=DEMO.places.usage||null;
  else api('rpc/places_usage_now',{method:'POST',body:'{}'}).then(u=>{gpUsage=u;gpPaint()}).catch(()=>{});
  gpPaint(); gpFill();
}
// Look up the places we haven't loaded this visit: one counted request per place (rule 3).
async function gpFill(){
  const need=GP.filter(p=>!GPD.has(p.id)&&!gpTried.has(p.id)).map(p=>p.id).slice(0,40);
  if(!need.length||gpFilling||gpPaused.details) return;
  gpFilling=true; need.forEach(id=>gpTried.add(id));
  try{
    const r=await gpCall({action:'details',ids:need});
    if(r.paused) gpPaused.details=true;
    else{(r.places||[]).forEach(d=>{if(!d.err)GPD.set(d.id,d)});gpCache()}
  }catch(_){gpErr=gpErr||'details'}
  gpFilling=false; gpPaint();
  if(!gpPaused.details&&GP.some(p=>!GPD.has(p.id)&&!gpTried.has(p.id))) gpFill();
}
// Repaint the Places view only when it's showing, keeping whatever is being typed in the search box.
function gpPaint(){
  if(tab!=='saved'||savedMode!=='places'||query.trim()||LOAD!=='ready'||gpDrag) return;
  const q=$('gp-q'), had=q&&document.activeElement===q, val=q?q.value:gpQ, pos=q?[q.selectionStart,q.selectionEnd]:null, y=scrollY;
  gpQ=val; viewHead(); renderSaved();
  const n=$('gp-q'); if(n&&had){n.focus();try{n.setSelectionRange(pos[0],pos[1])}catch(_){}}
  window.scrollTo({top:y});
}
const gpSeg=()=>hasPlaces()?`<div class="gpseg" role="group" aria-label="Saved events or places"><button type="button" data-gpmode="events" aria-pressed="${savedMode==='events'}">♥ Events <b>${savedItems().length||''}</b></button><button type="button" data-gpmode="places" aria-pressed="${savedMode==='places'}">📍 Places <b>${gpTogo().length||''}</b></button></div>`:'';
// Same buckets as Saved events (rules above whoBuckets): Mine = only you, theirs = only them, Both = both.
const gpBucket=p=>p.mine&&gpTheirs(p).length?'both':p.mine?'mine':gpTheirs(p).length?'theirs':'none';
function gpSorted(list){
  const l=[...list];
  if(gpSort==='stars') l.sort((a,b)=>(b.stars||0)-(a.stars||0)||a.rank-b.rank);
  else if(gpSort==='google') l.sort((a,b)=>{const x=GPD.get(a.id)||{},y=GPD.get(b.id)||{};return (y.rating??-1)-(x.rating??-1)||(y.count||0)-(x.count||0)||a.rank-b.rank});
  else l.sort((a,b)=>a.rank-b.rank);
  return l;
}
// Rule 10: the soonest upcoming event at this place.
function gpEvent(p){
  const n=tnorm(gpName(p).replace(/^the\s+/i,'')); if(n.length<5) return null;
  const today=todayISO();
  return [...EVENTS,...LATER].filter(e=>!gone(e)&&(e.end||e.date||'')>=today).filter(e=>{const v=tnorm(e.venue||''); return v.length>=5&&(v.includes(n)||n.includes(v))})
    .sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0]||null;
}
function gpMiles(d){
  const t=activeTrip(); if(!t||t.lat==null||t.lng==null||!d||d.lat==null) return null;
  const R=3958.8, r=x=>x*Math.PI/180, a=Math.sin(r(d.lat-t.lat)/2)**2+Math.cos(r(t.lat))*Math.cos(r(d.lat))*Math.sin(r(d.lng-t.lng)/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}
function gpStars(p){
  const mineS=p.stars||0;
  const th=Object.entries(p.their||{}).filter(([,s])=>s).map(([n,s])=>`<span class="gpts">${esc(n)} ${'★'.repeat(s)}</span>`).join('');
  return `<div class="gpstars${gpSort==='stars'?' hl':''}"><span class="gpsl">You</span><span class="gpst" role="group" aria-label="Your rating, 1 to 5 stars">${[1,2,3,4,5].map(i=>`<button type="button" data-gpstar="${i}" aria-pressed="${i<=mineS}" aria-label="${i} star${i>1?'s':''}${i===mineS?' (tap to clear)':''}">★</button>`).join('')}</span>${th}</div>`;
}
function gpPill(p){
  const th=gpTheirs(p), b=gpBucket(p);
  const txt=b==='both'?'♥♥ Both':b==='mine'?'♥ You':b==='theirs'?`♥ ${esc(joinNames(th))} · Me too?`:'♡ I’m in';
  return `<button type="button" class="gpw ${b}" data-gpheart aria-pressed="${p.mine}" aria-label="${p.mine?'Take back your heart':'Heart this place too'}">${txt}</button>`;
}
function gpTile(d,kind,rank){
  const bg=d&&d.bg?` style="background:${esc(d.bg)}"`:'';
  const uri=d&&d.photo&&GPPH.get(d.photo);
  return `<div class="gpph k-${kind}"${bg}${d&&d.photo&&!uri?` data-gpph="${esc(d.photo)}"`:''}><span aria-hidden="true">${gpK(kind)[3]}</span>${uri?`<img src="${safeUrl(uri)}" alt="" loading="lazy" data-gpimg="${esc(d.photo)}">`:''}${rank?`<em class="gprank">${rank}</em>`:''}</div>`;
}
function gpCard(p,i,drag){
  const d=GPD.get(p.id), K=gpK(p.kind), went=!!p.visited;
  const name=d&&d.name?d.name:(d&&d.gone?'No longer on Google Maps':gpPaused.details||(gpTried.has(p.id)&&!gpFilling)?'Saved place':'Loading…');
  const maps=d&&d.url?d.url:'https://www.google.com/maps/place/?q=place_id:'+encodeURIComponent(p.id);
  const ev=!went&&d?gpEvent(p):null, mi=!went?gpMiles(d):null;
  const hook=ev?`<a class="gphook ev" href="#ev-${esc(ev.id)}" data-open="${esc(ev.id)}">📅 On here: ${esc(ev.title)}${ev.when?' · '+esc(String(ev.when).split('·')[0].trim()):''}</a>`
    :mi!=null&&mi<=GP_NEAR_MI?`<p class="gphook near">⌖ Near you now · ${mi<1?'under a mile':Math.round(mi)+' mi'}</p>`:'';
  return `<article class="gpc${drag?' drag':''}${went?' went':''}" data-gp="${esc(p.id)}">
    ${gpTile(d,p.kind,drag?i+1:0)}
    <div class="gpb">
      <h3><a href="${safeUrl(maps)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a></h3>
      <p class="gpm"><span class="gptag"><span aria-hidden="true">${K[3]}</span> ${K[1]}</span><span class="gpad">${esc([d&&d.addr,went?'Went '+gpDay(p.visited):''].filter(Boolean).join(' · '))}</span><button type="button" class="wpen" data-gpedit aria-label="Edit the type and note for ${esc(name)}">${PEN}Edit</button></p>
      ${d&&d.sum?`<p class="gps">${esc(d.sum)}</p>`:''}${p.note?`<p class="gpn">“${esc(p.note)}”</p>`:''}
      ${d&&d.rating!=null?`<p class="gpr"><span class="gpg${gpSort==='google'?' hl':''}"><b aria-hidden="true">G</b><span class="vh">Google rating </span>${d.rating.toFixed(1)} ★ <i>(${gpCount(d.count)})</i></span>${d.price?`<span class="gpp">${esc(d.price)}</span>`:''}</p>`:''}
      ${gpStars(p)}${hook}
      <div class="gpa">${gpPill(p)}<button type="button" class="gpbeen" data-gpbeen>${went?'↺ Go again':'✓ Been there'}</button></div>
    </div>
    <button type="button" class="gpx" data-gpx aria-label="Remove ${esc(name)} from Places" title="Remove">${SVG('<path d="M6 6l12 12M18 6 6 18"/>',16)}</button>
    ${drag?`<button type="button" class="gpdrag" data-gpdrag aria-label="Reorder ${esc(name)}: drag, or use the up and down arrow keys"><svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor" aria-hidden="true"><circle cx="3" cy="3" r="1.8"/><circle cx="9" cy="3" r="1.8"/><circle cx="3" cy="10" r="1.8"/><circle cx="9" cy="10" r="1.8"/><circle cx="3" cy="17" r="1.8"/><circle cx="9" cy="17" r="1.8"/></svg></button>`:''}
  </article>`;
}
function gpSearchBox(){
  return `<form class="gpsearch" id="gp-form" role="search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="gp-q" type="search" enterkeyhint="search" autocomplete="off" maxlength="120" placeholder="Add a place: restaurant, bar, bookstore…" aria-label="Search for a place to add" value="${esc(gpQ)}">${gpRes!==null||gpQ?`<button type="button" class="gpclr" data-gpclear aria-label="Clear search">✕</button>`:''}<button type="submit" class="gpgo"${gpBusy?' disabled':''}>${gpBusy?'Searching…':'Search'}</button></form>`;
}
function gpResults(){
  const at=activeTrip(), near=at&&at.lat!=null?placeShort(at):GP_HOME.name;
  if(gpPaused.search) return `<div class="gpres"><p class="gpnote">Search is paused until ${gpNextMonth()}. This month’s free Google searches are used up, so nothing is charged. Your list still works.</p></div>`;
  if(gpErr==='search') return `<div class="gpres"><p class="gpnote">Couldn’t reach Google just now. Try again in a minute.</p></div>`;
  if(!gpRes.length) return `<div class="gpres"><p class="gpnote">Nothing found for “${esc(gpQ)}”. Try the name plus the neighborhood.</p></div>`;
  const saved=new Set(GP.map(p=>p.id));
  return `<div class="gpres"><p class="gprh">Results near ${esc(near)}</p>${gpRes.map(d=>`<div class="gprow"><button type="button" class="gprmain" data-gpopen="${esc(d.id)}">${gpTile(null,gpGuess(d),0)}<span class="gprb"><b>${esc(d.name)}</b><span>${esc([d.type,d.addr].filter(Boolean).join(' · '))}</span>${d.rating!=null?`<span class="gpg"><b aria-hidden="true">G</b>${d.rating.toFixed(1)} ★ <i>(${gpCount(d.count)})</i></span>`:''}</span></button><button type="button" class="gpadd${saved.has(d.id)?' done':''}" data-gpopen="${esc(d.id)}">${saved.has(d.id)?'✓ Saved':'＋ Save'}</button></div>`).join('')}<p class="gpattr">Results from <b>Google Maps</b></p></div>`;
}
function gpHtml(){
  // The top stays short (rule 12): search sits behind ＋ until asked for, or while the list is empty.
  const open=gpAdd||gpRes!==null||!!gpQ||(gpLoaded&&!GP.length);
  const head=`<div class="gptop">${gpSeg()}<button type="button" class="gpplus" data-gpadd aria-expanded="${open}" aria-label="${open?'Close search':'Add a place'}">${open&&GP.length?'✕':'＋'}</button></div>`+(open?gpSearchBox():'');
  if(gpRes!==null) return head+gpResults();
  if(!gpLoaded) return head+`<p class="gpnote">${gpErr==='load'?'Couldn’t load your places. Pull down to try again.':'Loading your places…'}</p>`;
  const went=gpWent(), togo=gpTogo();
  if(!GP.length) return head+`<div class="empty big"><div class="eico" aria-hidden="true">📍</div><h3>No places yet</h3><p>Search for a restaurant, bar, bookstore or anywhere you’ve been meaning to go. Saved places are shared between you two, and one lights up when something’s on there.</p></div>`;
  const base=gpBeen?went:togo, two=household2()||base.some(p=>gpTheirs(p).length);
  const bk={mine:0,theirs:0,both:0}; base.forEach(p=>{const b=gpBucket(p); if(bk[b]!=null) bk[b]++});
  const names=[...new Set(base.flatMap(gpTheirs))], theirLab=names.length===1?names[0]+'’s':(partnerName()?partnerName()+'’s':'Theirs');
  const wchip=(k,l,n)=>`<button type="button" class="chip" data-gpwho="${k}" aria-pressed="${gpWho===k}">${l} <span class="n">${n}</span></button>`;
  const wopt=(k,l,n)=>`<option value="${k}"${gpWho===k?' selected':''}>${l} (${n})</option>`;
  const wlab={'':'Everyone’s',mine:'Mine',theirs:theirLab,both:'♥♥ Both'}[gpWho]||'Everyone’s';
  // A menu reads "Sort My order ▾": the words are ours, and the phone's own picker lies invisibly on top (rule 12).
  const menu=(lab,cur,sel)=>`<label class="gpsel"><span>${lab}</span><b>${esc(cur)}</b><i aria-hidden="true">▾</i>${sel}</label>`;
  const who=two&&[bk.mine,bk.theirs,bk.both].filter(Boolean).length>=2?menu('Show',wlab,`<select data-gpwhosel aria-label="Show places by who saved them">${wopt('','Everyone’s',base.length)}${bk.mine?wopt('mine','Mine',bk.mine):''}${bk.theirs?wopt('theirs',esc(theirLab),bk.theirs):''}${bk.both?wopt('both','♥♥ Both',bk.both):''}</select>`):'';
  const byWho=gpWho?base.filter(p=>gpBucket(p)===gpWho):base;
  const kc=k=>byWho.filter(p=>p.kind===k).length;
  const types=`<div class="chips svchips" role="group" aria-label="Filter places by type"><button type="button" class="chip" data-gpkind="" aria-pressed="${!gpKind}">All types</button>${GP_KINDS.map(K=>`<button type="button" class="chip" data-gpkind="${K[0]}" aria-pressed="${gpKind===K[0]}"><span aria-hidden="true">${K[3]}</span> ${K[1]} <span class="n">${kc(K[0])||''}</span></button>`).join('')}</div>`;
  const hint={mine:'One list, every type. Drag ⋮⋮ to move a place up or down. This order is shared between you two.',stars:'Grouped by type. Your stars, high to low; ties keep your order.',google:'Grouped by type. Highest on Google first; ties go to the place with more reviews.'}[gpSort];
  const SORTS=[['mine','My order'],['stars','My rating'],['google','Google rating']];
  const sort=gpBeen?'':menu('Sort',(SORTS.find(x=>x[0]===gpSort)||SORTS[0])[1],`<select data-gpsortsel aria-label="Sort places">${SORTS.map(([k,l])=>`<option value="${k}"${gpSort===k?' selected':''}>${l}</option>`).join('')}</select>`);
  const bar=who||sort?`<div class="gpbar">${who||'<span></span>'}${sort}</div>`:'';
  const tip=!gpBeen&&gpHintOn()?`<p class="gphint">${hint}</p>`:'';
  const paused=gpPaused.details?`<p class="gpnote warn">Place details are paused until ${gpNextMonth()}. This month’s free Google lookups are used up, so nothing is charged. Your list, order and stars still work.</p>`:'';
  const drag=!gpBeen&&gpSort==='mine';
  let body='';
  if(gpBeen){
    const l=byWho.filter(p=>!gpKind||p.kind===gpKind);
    body=`<section class="sres pgroup gpg-s"><h2>✓ Been there <span>${l.length}</span></h2><p class="psub">Newest visit first. Your stars say how it was.</p><div class="grid gpgrid">${l.map((p,i)=>gpCard(p,i,false)).join('')}</div></section>`;
  }else{
    // My order is one list across every type; the two rating sorts are grouped by type (rule 6).
    const l=gpSorted(byWho.filter(p=>!gpKind||p.kind===gpKind));
    body=!l.length?`<p class="gpnote">${gpKind||gpWho?'Nothing here with those filters.':'Everything’s been visited. Search above to add somewhere new.'}</p>`
      :drag?`<div class="grid gpgrid gpflat" data-gpgrid>${l.map((p,i)=>gpCard(p,i,true)).join('')}</div>`
      :GP_KINDS.filter(K=>l.some(p=>p.kind===K[0])).map(K=>{const g=l.filter(p=>p.kind===K[0]);
        return `<section class="sres pgroup gpg-s"><h2><span aria-hidden="true">${K[3]}</span> ${K[2]} <span>${g.length}</span></h2><div class="grid gpgrid">${g.map((p,i)=>gpCard(p,i,false)).join('')}</div></section>`}).join('');
  }
  const beenRow=gpBeen?`<button type="button" class="gpbeenrow" data-gpview="togo">‹ Back to places to go <b>${togo.length}</b></button>`
    :went.length?`<button type="button" class="gpbeenrow" data-gpview="been">✓ Been there <b>${went.length}</b><span>Your ratings, newest first ›</span></button>`:'';
  const u=gpUsage, use=u?`<span class="gpuse">This month: ${u.details||0} of ${GP_CAP} lookups, ${u.photo||0} of ${GP_CAP} photos, ${u.search||0} of ${GP_CAP} searches. Free up to 1,000 each.</span>`:'';
  return head+paused+types+bar+tip+body+beenRow+`<p class="gpattr gpfoot">Place details and photos from <b>Google Maps</b>. ${use}</p>`;
}
// Photos load one at a time as their cards scroll into view: one counted request each (rule 3).
let gpIO=null, gpPhQ=[], gpPhBusy=false;
async function gpPhPump(){
  if(gpPhBusy) return; gpPhBusy=true;
  while(gpPhQ.length&&!gpPaused.photo){
    const name=gpPhQ.shift(); if(GPPH.has(name)) continue;
    try{const r=await gpCall({action:'photo',name,w:400}); if(r.paused){gpPaused.photo=true;break} if(r.uri){GPPH.set(name,r.uri);gpCache()}}catch(_){break}
    document.querySelectorAll('[data-gpph]').forEach(el=>{const uri=GPPH.get(el.dataset.gpph); if(!uri) return;
      const im=document.createElement('img'); im.alt=''; im.dataset.gpimg=el.dataset.gpph; im.src=uri; el.insertBefore(im,el.querySelector('.gprank')); el.removeAttribute('data-gpph')});
  }
  gpPhBusy=false;
}
function gpWatch(root){
  if(DEMO||!('IntersectionObserver' in window)) return;
  if(!gpIO) gpIO=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting) return; gpIO.unobserve(e.target); const n=e.target.dataset.gpph; if(n&&!GPPH.has(n)&&!gpPhQ.includes(n)) gpPhQ.push(n)}); gpPhPump()},{rootMargin:'200px'});
  root.querySelectorAll('[data-gpph]').forEach(el=>gpIO.observe(el));
}
// A picture address from Google stops working after a while: drop it, and the tile falls back to its icon.
document.addEventListener('error',ev=>{const im=ev.target; if(im&&im.dataset&&im.dataset.gpimg){GPPH.delete(im.dataset.gpimg);gpCache();im.remove()}},true);
async function gpSearch(){
  const q=($('gp-q')?$('gp-q').value:gpQ).trim(); gpQ=q;
  if(q.length<2||gpBusy) return;
  gpBusy=true; gpErr=''; gpPaint();
  try{
    const at=activeTrip(), c=at&&at.lat!=null?at:GP_HOME;
    const r=await gpCall({action:'search',q,lat:c.lat,lng:c.lng});
    if(r.paused){gpPaused.search=true;gpRes=[]} else gpRes=r.places||[];
  }catch(_){gpErr='search';gpRes=[]}
  gpBusy=false; gpPaint();
}
// The save sheet: what Google says about the place, the type (ours to change), and an optional note.
let gpDraft=null;
function gpOpenSheet(id){
  const d=(gpRes||[]).find(x=>x.id===id)||GPD.get(id); if(!d) return;
  gpDraft={d,kind:gpGuess(d),note:''}; $('gp-sheet-body').innerHTML=''; gpSheet(); $('gpsheet').showModal();
  if(d.photo&&!GPPH.has(d.photo)&&!DEMO&&!gpPaused.photo) gpCall({action:'photo',name:d.photo,w:800}).then(r=>{if(r.paused){gpPaused.photo=true;return} if(r.uri){GPPH.set(d.photo,r.uri);gpCache();if(gpDraft&&gpDraft.d===d)gpSheet()}}).catch(()=>{});
}
// The pencil on a saved place opens the same sheet to change its type or note (rule 11).
function gpOpenEdit(id){
  const p=GP.find(x=>x.id===id); if(!p) return;
  const d=GPD.get(id)||{id,name:'Saved place',url:'https://www.google.com/maps/place/?q=place_id:'+encodeURIComponent(id)};
  gpDraft={d,kind:p.kind,note:p.note||'',edit:p}; $('gp-sheet-body').innerHTML=''; gpSheet(); $('gpsheet').showModal();
}
function gpSheet(){
  const {d,kind,edit}=gpDraft, uri=d.photo&&GPPH.get(d.photo), K=gpK(kind), had=!edit&&GP.find(p=>p.id===d.id);
  const noteEl=$('gp-note'); if(noteEl) gpDraft.note=noteEl.value;
  const pn=partnerName();
  $('gp-sheet-body').innerHTML=`<div class="gpban k-${kind}"${d.bg?` style="background:${esc(d.bg)}"`:''}><span aria-hidden="true">${K[3]}</span>${uri?`<img src="${safeUrl(uri)}" alt="" data-gpimg="${esc(d.photo)}">`:''}${uri&&d.credit?`<small>Photo: ${esc(d.credit)} · Google Maps</small>`:''}</div>
    <h2 id="gp-sh">${esc(d.name)}</h2>
    <p class="gpm">${esc([d.type,d.addr].filter(Boolean).join(' · '))}</p>
    ${d.rating!=null?`<p class="gpr"><span class="gpg"><b aria-hidden="true">G</b>${d.rating.toFixed(1)} ★ <i>(${gpCount(d.count)} on Google)</i></span>${d.price?`<span class="gpp">${esc(d.price)}</span>`:''}</p>`:''}
    ${d.sum?`<p class="gps open">${esc(d.sum)}</p>`:''}
    ${had?`<p class="gpfine">Already on your list${had.visited?', under Been there':''}.</p><button type="button" class="pbtn wide" data-close>Done</button>`
    :`<p class="gplab" id="gp-tl">Type</p><div class="chips gpmini" role="group" aria-labelledby="gp-tl">${GP_KINDS.map(k=>`<button type="button" class="chip" data-gpdkind="${k[0]}" aria-pressed="${k[0]===kind}"><span aria-hidden="true">${k[3]}</span> ${k[1]}</button>`).join('')}</div>
    <label class="gplab" for="gp-note">Why go? <i>optional</i></label><input id="gp-note" class="gpnotein" maxlength="200" autocomplete="off" placeholder="e.g. the patio, then a walk after" value="${esc(gpDraft.note)}">
    <p class="gpfine">${edit?`Changes the type and note for ${pn?'both of you':'this place'}. Its spot in your order and your stars stay as they are.`:`Goes to the bottom of your list (drag to move it up).${pn?` ${esc(pn)} sees it as “${esc(me||'You')} · Me too?”.`:''}`}</p>
    <button type="button" class="pbtn wide gpsave" id="gp-save">${edit?'Save changes':'♥ Save to Places'}</button>`}
    <p class="gpattr"><a href="${safeUrl(d.url)}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a></p>`;
}
async function gpSave(){
  const {d,kind,edit}=gpDraft, note=($('gp-note').value||'').trim().slice(0,200);
  if(edit){
    const was={kind:edit.kind,note:edit.note}; if(was.kind===kind&&was.note===note){$('gpsheet').close();return}
    edit.kind=kind; edit.note=note; $('gpsheet').close(); gpPaint(); toast('Saved.');
    gpPatch(edit,{kind,note:note||null}).catch(gpFail); return}
  const rank=(GP.length?Math.max(...GP.map(p=>p.rank)):0)+1; // rule 9: bottom of My order
  const p=gpNorm({id:d.id,kind,note,rank,by:me,mine:true});
  GP.push(p); GPD.set(d.id,d); gpCache();
  $('gpsheet').close(); gpRes=null; gpQ=''; gpAdd=false; gpBeen=false; gpPaint();
  toast(`Saved to ${gpK(kind)[2]}.`);
  if(DEMO) return;
  try{
    await api('saved_places',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({place_id:d.id,kind,note:note||null,rank})});
    await gpMark(p);
  }catch(e){
    if(String(e.message)==='http-409'){try{await gpMark(p)}catch(_){}; gpLoad(); return}
    GP=GP.filter(x=>x!==p); gpPaint(); toast('Couldn’t save that place. Check your connection and try again.');
  }
}
// My own heart and stars for a place, in one row (rule 5, rule 7).
const gpMark=p=>DEMO?Promise.resolve():api('place_marks?on_conflict=household_id,place_id,email',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({place_id:p.id,hearted:!!p.mine,stars:p.stars||null,updated_at:new Date().toISOString()})});
const gpPatch=(p,body)=>DEMO?Promise.resolve():api(`saved_places?place_id=eq.${encodeURIComponent(p.id)}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(body)});
const gpFail=()=>{toast('Couldn’t save that change. Check your connection.');gpLoad()};
$('view-saved').addEventListener('submit',ev=>{if(ev.target.id==='gp-form'){ev.preventDefault();gpSearch()}});
$('view-saved').addEventListener('change',ev=>{const t=ev.target;
  if(t.matches&&t.matches('[data-gpsortsel]')){gpSort=t.value;gpEase()}
  else if(t.matches&&t.matches('[data-gpwhosel]')){gpWho=t.value;gpEase()}});
// After a new sort or filter the list eases in instead of snapping.
function gpEase(){gpPaint(); if(gpCalm()) return; $('view-saved').querySelectorAll('.gpgrid').forEach(g=>{g.classList.remove('gpin');void g.offsetWidth;g.classList.add('gpin')})}
$('view-saved').addEventListener('click',ev=>{
  const m=ev.target.closest('[data-gpmode]');
  if(m){savedMode=m.dataset.gpmode; if(savedMode==='places'&&!gpLoaded) gpLoad(); render(); return}
  if(savedMode!=='places') return;
  const t=ev.target, c=t.closest('.gpc'), p=c&&GP.find(x=>x.id===c.dataset.gp);
  if(t.closest('[data-gpclear]')){gpQ='';gpRes=null;gpErr='';if($('gp-q'))$('gp-q').value='';gpPaint();if($('gp-q'))$('gp-q').focus();return}
  if(t.closest('[data-gpadd]')){const was=gpAdd||gpRes!==null||!!gpQ; gpAdd=!was; gpQ='';gpRes=null;gpErr=''; if($('gp-q'))$('gp-q').value=''; gpPaint(); if(gpAdd&&$('gp-q'))$('gp-q').focus(); return}
  const o=t.closest('[data-gpopen]'); if(o){gpOpenSheet(o.dataset.gpopen);return}
  const s=t.closest('[data-gpsort]'); if(s){gpSort=s.dataset.gpsort;gpPaint();return}
  const k=t.closest('[data-gpkind]'); if(k){gpKind=k.dataset.gpkind;gpEase();return}
  const w=t.closest('[data-gpwho]'); if(w){gpWho=w.dataset.gpwho;gpPaint();return}
  const v=t.closest('[data-gpview]'); if(v){gpBeen=v.dataset.gpview==='been';gpWho='';gpKind='';gpPaint();window.scrollTo({top:0});return}
  if(!p) return;
  const st=t.closest('[data-gpstar]');
  if(st){const n=+st.dataset.gpstar; p.stars=p.stars===n?0:n; gpPaint(); gpMark(p).catch(gpFail); return}
  if(t.closest('[data-gpedit]')){gpOpenEdit(p.id);return}
  if(t.closest('[data-gpheart]')){p.mine=!p.mine; gpPaint(); gpMark(p).catch(gpFail); return}
  if(t.closest('[data-gpbeen]')){
    const was=p.visited; p.visited=was?'':todayISO(); gpPaint();
    toast(was?'Back on your places to go.':'Moved to Been there. Give it your stars.','Undo',()=>{p.visited=was;gpPaint();gpPatch(p,{visited_on:was||null}).catch(gpFail)});
    gpPatch(p,{visited_on:p.visited||null}).catch(gpFail); return}
  if(t.closest('[data-gpx]')){
    // Same as ✕ on an event card: one tap, the card fades, and Undo in the toast brings it back (rule 8).
    // The database row is only deleted once the Undo has gone, so your partner's stars survive an Undo.
    const go=()=>{GP=GP.filter(x=>x!==p); gpGone.set(p.id,{p,t:setTimeout(()=>gpGoneFlush(p.id),7600)}); gpPaint();
      toast('Removed from Places.','Undo',()=>{const g=gpGone.get(p.id); if(!g) return; clearTimeout(g.t); gpGone.delete(p.id); GP.push(p); GP.sort((a,b)=>a.rank-b.rank); gpPaint()})};
    if(c&&!gpCalm()){c.classList.add('going');setTimeout(go,220)}else go();
    return}
});
$('gpsheet').addEventListener('click',ev=>{
  const k=ev.target.closest('[data-gpdkind]'); if(k&&gpDraft){gpDraft.kind=k.dataset.gpdkind;gpSheet();return}
  if(ev.target.closest('#gp-save')) gpSave();
});
// Drag to rank (rule 6). The card moves between slots as you drag; letting go saves the new spot as a
// number halfway between its new neighbours, so only the moved place changes.
let gpDrag=null;
const gpCalm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const gpRenumber=grid=>[...grid.children].forEach((el,i)=>{const r=el.querySelector('.gprank'); if(r) r.textContent=i+1});
// Move things in the list, then slide every other card from where it was to where it now sits.
function gpFlip(grid,skip,change){
  const kids=[...grid.children].filter(el=>el!==skip), was=new Map(kids.map(el=>[el,el.getBoundingClientRect()]));
  change();
  if(gpCalm()) return;
  kids.forEach(el=>{const a=was.get(el), b=el.getBoundingClientRect(), dx=a.left-b.left, dy=a.top-b.top; if(!dx&&!dy) return;
    el.style.transition='none'; el.style.transform=`translate(${dx}px,${dy}px)`;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{el.style.transition='transform .2s cubic-bezier(.2,.7,.3,1)'; el.style.transform='';
      setTimeout(()=>{el.style.transition=''},220)}))});
}
function gpDrop(card){
  const grid=card.parentNode, p=GP.find(x=>x.id===card.dataset.gp); if(!p) return;
  const rk=el=>el&&(GP.find(x=>x.id===el.dataset.gp)||{}).rank, a=rk(card.previousElementSibling), b=rk(card.nextElementSibling);
  const nr=a!=null&&b!=null?(a+b)/2:a!=null?a+1:b!=null?b-1:p.rank;
  if(nr===p.rank) return;
  p.rank=nr; GP.sort((x,y)=>x.rank-y.rank); gpRenumber(grid); gpPatch(p,{rank:nr}).catch(gpFail);
}
const gpDragAt=()=>{const g=gpDrag; g.c.style.transform=`translate(${g.x-g.x0}px,${g.y-g.y0+(scrollY-g.sy)}px) scale(1.02)`};
$('view-saved').addEventListener('pointerdown',ev=>{
  const h=ev.target.closest('[data-gpdrag]'); if(!h||ev.button>0||gpDrag) return;
  const c=h.closest('.gpc'); ev.preventDefault();
  gpDrag={c,grid:c.parentNode,h,moved:false,x0:ev.clientX,y0:ev.clientY,x:ev.clientX,y:ev.clientY,sy:scrollY,lock:0};
  // A long press must not start selecting text under the finger (iPhone did, Dec 13).
  document.documentElement.classList.add('gp-dragging'); try{getSelection().removeAllRanges()}catch(_){}
  // Near the top or bottom edge the page keeps scrolling while the finger rests there.
  const roll=()=>{const g=gpDrag; if(!g) return; const d=g.y<110?-9:g.y>innerHeight-150?9:0; if(d){window.scrollBy(0,d);gpDragAt();gpDragOver()} requestAnimationFrame(roll)}; requestAnimationFrame(roll);
  c.style.transition='none'; c.classList.add('lift'); gpDragAt(); try{h.setPointerCapture(ev.pointerId)}catch(_){}
});
// The card follows your finger. When its middle crosses another card's middle, that card slides out of the way.
$('view-saved').addEventListener('pointermove',ev=>{
  const g=gpDrag; if(!g) return;
  g.x=ev.clientX; g.y=ev.clientY;
  gpDragAt(); gpDragOver();
});
function gpDragOver(){
  const g=gpDrag; if(!g||performance.now()<g.lock) return;
  const {c,grid}=g, kids=[...grid.children], a=kids.indexOf(c), m=c.getBoundingClientRect(), cx=m.left+m.width/2, cy=m.top+m.height/2;
  const over=kids.find(el=>{if(el===c) return false; const r=el.getBoundingClientRect(); return cx>r.left&&cx<r.right&&cy>r.top&&cy<r.bottom});
  if(!over) return;
  const b=kids.indexOf(over), l0=c.offsetLeft, t0=c.offsetTop;
  gpFlip(grid,c,()=>grid.insertBefore(c,a<b?over.nextSibling:over));
  // The card's own slot moved: shift the starting point by the same amount so it stays under the finger.
  g.x0+=c.offsetLeft-l0; g.y0+=c.offsetTop-t0; gpDragAt();
  g.moved=true; g.lock=performance.now()+(gpCalm()?0:160); gpRenumber(grid);
}
const gpDragEnd=()=>{
  if(!gpDrag) return; const {c,moved}=gpDrag; gpDrag=null; document.documentElement.classList.remove('gp-dragging');
  const done=()=>{c.classList.remove('lift'); c.style.transition=''; c.style.transform=''};
  if(gpCalm()) done(); else{c.style.transition='transform .18s cubic-bezier(.2,.7,.3,1)'; c.style.transform=''; setTimeout(done,190)}
  if(moved) gpDrop(c);
};
document.addEventListener('selectstart',ev=>{if(gpDrag) ev.preventDefault()});
$('view-saved').addEventListener('contextmenu',ev=>{if(gpDrag||(ev.target.closest&&ev.target.closest('[data-gpdrag]'))) ev.preventDefault()});
$('view-saved').addEventListener('pointerup',gpDragEnd);
$('view-saved').addEventListener('pointercancel',gpDragEnd);
$('view-saved').addEventListener('keydown',ev=>{
  const h=ev.target.closest&&ev.target.closest('[data-gpdrag]'); if(!h||!/^Arrow(Up|Down)$/.test(ev.key)) return;
  const c=h.closest('.gpc'), grid=c.parentNode, sib=ev.key==='ArrowUp'?c.previousElementSibling:c.nextElementSibling;
  ev.preventDefault(); if(!sib) return;
  gpFlip(grid,null,()=>grid.insertBefore(c,ev.key==='ArrowUp'?sib:sib.nextSibling)); gpRenumber(grid); gpDrop(c); c.querySelector('[data-gpdrag]').focus();
});
// Preview builds only: hands the card check (tests/cards.mjs) what it needs. Never set on the live site.
if(DEMO) window.OOTH_TEST={byId:id=>BYID.get(id),shareAll:()=>[...BYID.values()].map(shareInfo),cardLink:id=>cardLink(id),isPick:id=>CUR.has(id),CARD_PARTS,midweek,spotifyLink,
  showMovies(){OPEN.add('movies');sel.add('film');render()},furtherOut(){sel.clear();go('later')},
  showTripReady(id){tripReady=id;setTrip(id)},setTrip,openTripSheet,openTaste,
  openTaste:k=>openTaste(k),showWelcome(){store.del('oo-wz-later');maybeWelcome()},wizard(steps,i){WZ={phase:'step',steps,picked:steps.slice(),day:'',rest:0,i:0};openTaste(steps[0]).then(()=>wzGo(i||0))},openPilot,setPartnerProgress(x){PARTNER_P=x;renderTaste()},progress:()=>progressOf(),likes:k=>likesOf(k),nearMisses:k=>nearMisses(k)};
if(DEMO) Object.assign(window.OOTH_TEST,{places(mode){savedMode=mode||'places';go('saved')},gp:()=>({list:GP.map(p=>({id:p.id,kind:p.kind,rank:p.rank,stars:p.stars,mine:p.mine,visited:p.visited})),sort:gpSort,on:hasPlaces()}),gpSet(o){if(o.sort)gpSort=o.sort;if('kind' in o)gpKind=o.kind;if('been' in o)gpBeen=o.been;gpPaint()},gpOpen:id=>gpOpenSheet(id)});
(async()=>{
  renderWait(); showSplash();
  if(await boot()) start();
})();
})();
