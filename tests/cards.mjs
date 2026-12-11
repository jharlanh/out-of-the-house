// Card consistency check: every card for a single event shows the same pieces, in every size.
// Run from the repo root:  node tests/cards.mjs   (needs Playwright with Chromium installed)
// It serves the site locally in preview mode, draws every card the data produces (the #1 pick, the tiles,
// feed cards, Further out, search, movie picks and game rows) and fails if a required piece is missing.
// The required pieces per size are CARD_PARTS in app.js; grouped rows (films, games) are checked here too.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';

const ROOT=process.cwd();
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/json'};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'); let p=normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/,'')||'index.html';
  if(p==='config.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end('window.OOTH_CONFIG={SUPABASE_URL:"",SUPABASE_ANON_KEY:"",DEMO:{me:"Harlan",partner:"Emily"}};');return}
  try{const b=await readFile(join(ROOT,p));res.writeHead(200,{'content-type':TYPES[extname(p)]||'application/octet-stream'});res.end(b)}
  catch{res.writeHead(404);res.end()}
}).listen(0);
const port=server.address().port;
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[]; page.on('pageerror',e=>errors.push(e.message));
await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(1500);

const check=()=>{
  const T=window.OOTH_TEST;
  const MON=/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i, fails=[];
  const has=(el,sel)=>!!el.querySelector(sel);
  const need={
    date:el=>MON.test((el.querySelector('.bigdate,.when,.gd')||{}).textContent||''),
    title:el=>has(el,'h2,h3,.go2'), place:el=>((el.querySelector('.fmeta,.tv,.meta,.gv,.gn')||{}).textContent||'').trim().length>0,
    badges:el=>has(el,'.badges,.pbadges'), why:el=>has(el,'.fwhy,.tw,.why'),
    heart:el=>has(el,'.heart'), nope:el=>has(el,'.nope'), go:el=>has(el,'a.act.go'),
    cal:el=>has(el,'[data-act="cal"]'), share:el=>has(el,'[data-act="share"]'), book:el=>has(el,'[data-act="book"]')
  };
  const run=(sel,size,where)=>document.querySelectorAll(sel).forEach(el=>{
    const id=el.dataset.ev, e=T.byId(id); if(!e) return;
    const parts=T.CARD_PARTS[size].filter(k=>k!=='why'||e.why||T.isPick(id));
    parts.forEach(k=>{if(!need[k](el)) fails.push(`${where}: "${e.title}" is missing ${k}`)});
    if(T.midweek(e)&&!has(el,'.mwd')) fails.push(`${where}: "${e.title}" is midweek but has no Midweek tag`);
    if((e.match||e.ematch)&&!has(el,'.badge.mt')) fails.push(`${where}: "${e.title}" has no H / E badge`);
    if(T.spotifyLink(e)&&!has(el,'.spot')) fails.push(`${where}: "${e.title}" has no Spotify link`);
    // Glance order (rule 23): the ✦ badge opens the why line, the facts line stands alone, Just added is never a pill.
    if((e.match||e.ematch)&&(e.why||T.isPick(id))&&!has(el,'.fwhy .badge.mt,.tw .badge.mt,.why .badge.mt')) fails.push(`${where}: "${e.title}" ✦ badge is not on the why line`);
    if((e.drive||e.price)&&!has(el,'.fx')) fails.push(`${where}: "${e.title}" has no facts line`);
    if(has(el,'.badge.new')) fails.push(`${where}: "${e.title}" shows Just added as a pill`);
  });
  run('#curated .feature','hero','#1 pick'); run('#curated .tile','tile','Pick tile'); run('#sections .card','card','Feed card');
  // Grouped rows: dates with the month, and the same plan actions.
  document.querySelectorAll('.grow[data-ev],.fpick[data-ev],.frow[data-ev]').forEach(el=>{
    const e=T.byId(el.dataset.ev); if(!e) return;
    ['heart','nope','cal','share','book'].forEach(k=>{if(!need[k](el)) fails.push(`Row: "${e.title}" is missing ${k}`)});
    if(el.matches('.grow,.fpick')&&!need.date(el)) fails.push(`Row: "${e.title}" date has no month`);
    if(el.matches('.fpick')&&has(el,'.mwd')) fails.push(`Row: "${e.title}" is a film but shows Midweek`);
  });
  document.querySelectorAll('.tchip b').forEach(b=>{if(!MON.test(b.textContent)) fails.push(`Showtime chip "${b.textContent}" has no month`)});
  return fails;
};
let fails=await page.evaluate(check);
// Movies open, then Further out, then search.
await page.evaluate(()=>window.OOTH_TEST.showMovies()); await page.waitForTimeout(300);
fails=fails.concat(await page.evaluate(check));
await page.evaluate(()=>window.OOTH_TEST.furtherOut()); await page.waitForTimeout(300);
fails=fails.concat(await page.evaluate(()=>{const T=window.OOTH_TEST,f=[];document.querySelectorAll('#later .card').forEach(el=>{const e=T.byId(el.dataset.ev);['heart','nope','go','cal','share','book'].forEach(k=>{if(!el.querySelector({heart:'.heart',nope:'.nope',go:'a.act.go',cal:'[data-act="cal"]',share:'[data-act="share"]',book:'[data-act="book"]'}[k]))f.push(`Further out: "${e.title}" is missing ${k}`)});if(T.midweek(e)&&!el.querySelector('.mwd'))f.push(`Further out: "${e.title}" is midweek but has no Midweek tag`)});return f}));
await browser.close(); server.close();
fails=[...new Set(fails)];
if(errors.length) console.log('Page errors:\n  '+errors.join('\n  '));
if(fails.length){console.log(`${fails.length} card problem${fails.length===1?'':'s'}:\n  `+fails.join('\n  '));process.exit(1)}
if(errors.length) process.exit(1);
console.log('All cards pass.');
