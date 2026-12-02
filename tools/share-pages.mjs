// Builds one small page and one preview image per event, so a shared link shows up in iMessage
// (and anywhere else that reads link previews) as a single rich card: title, date and venue.
//   e/<id>.html   the page behind the link: preview tags for iMessage, plus a public mini-card
//                 (date, venue, Tickets) for anyone who isn't signed in. Signed-in people jump to the app.
//   e/<id>.jpg    the 1200×630 preview image, in the app's colors.
// Run from the repo root after events.json changes:  node tools/share-pages.mjs   (needs Playwright + Chromium)
// The GitHub Action "Build share previews" runs it on every push that changes data/events.json.
// It reads events through the app itself (same ids and date wording as the cards), only re-draws images whose
// details changed, and removes pages for events that are gone (old links then fall through to 404.html,
// which opens the app and says the event has come off the list).
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';
import {readFile, writeFile, readdir, unlink, access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extname, join, normalize} from 'node:path';

const ROOT=process.cwd(), OUT=join(ROOT,'e');
const VERSION='3'; // bump to re-draw every image after a design change
let cname=''; try{cname=(await readFile(join(ROOT,'CNAME'),'utf8')).trim()}catch{}
const BASE=process.env.SITE_BASE||(cname?`https://${cname}/`:'https://jharlanh.github.io/out-of-the-house/');

const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/json'};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'); const p=normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/,'')||'index.html';
  if(p==='config.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end('window.OOTH_CONFIG={SUPABASE_URL:"",SUPABASE_ANON_KEY:"",DEMO:{me:"",partner:""}};');return}
  try{const b=await readFile(join(ROOT,p));res.writeHead(200,{'content-type':TYPES[extname(p)]||'application/octet-stream'});res.end(b)}
  catch{res.writeHead(404);res.end()}
}).listen(0);
const port=server.address().port;
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1200,height:630}});
await page.goto(`http://localhost:${port}/index.html`);
await page.waitForFunction(()=>window.OOTH_TEST&&window.OOTH_TEST.shareAll().length>0,null,{timeout:15000});
const items=await page.evaluate(()=>window.OOTH_TEST.shareAll());

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=id=>/^[a-z0-9][a-z0-9-]{0,120}$/.test(id);
const icon='data:image/png;base64,'+(await readFile(join(ROOT,'icons/icon-512.png'))).toString('base64');
const host=(u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}});
const kicker=e=>[e.cat,e.hood].filter(Boolean).join(' · ');
const place=e=>[e.venue,e.hood&&!String(e.venue).includes(e.hood)?e.hood:''].filter(Boolean).join(' · ');

function imageHtml(e){
  const n=e.title.length, size=n<=28?100:n<=48?86:n<=70?72:60;
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Inter:wght@600;700&display=block">
<style>*{box-sizing:border-box}html,body{margin:0}
.c{width:1200px;height:630px;position:relative;overflow:hidden;color:#fff;padding:64px 72px;font-family:Inter,sans-serif;
background:radial-gradient(900px 500px at 100% 0%,rgba(128,216,245,.35),transparent 60%),linear-gradient(150deg,#00ACD0 0%,#00708c 100%)}
.pin{position:absolute;right:64px;top:56px;width:112px;height:112px;border-radius:26px;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.k{font-weight:700;font-size:26px;letter-spacing:.09em;text-transform:uppercase;color:#FFAD46;max-width:880px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:${size}px;line-height:1.05;margin-top:18px;max-width:900px;
display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}
.b{position:absolute;left:72px;right:72px;bottom:60px;display:flex;align-items:flex-end;justify-content:space-between;gap:24px}
.d{display:inline-block;background:#FFAD46;color:#333;font-weight:700;font-size:34px;padding:8px 18px;border-radius:12px;text-transform:uppercase;letter-spacing:.02em}
.v{font-weight:600;font-size:30px;margin-top:16px;opacity:.95;max-width:820px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.w{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:30px;opacity:.9;white-space:nowrap}
</style></head><body><div class="c"><img class="pin" src="${icon}">
<div class="k">${esc(kicker(e))}</div><div class="t">${esc(e.title)}</div>
<div class="b"><div><span class="d">${esc(e.when)}</span><div class="v">${esc(place(e))}</div></div><div class="w">Out’n’about</div></div>
</div></body></html>`;
}

function pageHtml(e,hash){
  const url=`${BASE}e/${e.id}`, img=`${BASE}e/${e.id}.jpg`, desc=[e.when,place(e)].filter(Boolean).join(' · ');
  return `<!doctype html>
<html lang="en" data-id="${esc(e.id)}"><head><meta charset="utf-8">
<!-- built by tools/share-pages.mjs · ${hash} -->
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<meta name="robots" content="noindex">
<title>${esc(e.title)} · Out’n’about</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:site_name" content="Out’n’about">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(e.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(e.title+' · '+desc)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icons/icon-32.png">
<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Inter:wght@400;600;700&display=swap">
<link rel="stylesheet" href="share.css?v=1">
<script src="go.js?v=1" defer></script>
</head><body><main>
<a class="brand" href="../"><img src="../icons/icon-192.png" alt="">Out’n’about</a>
<article class="card"><div class="in">
${kicker(e)?`<div class="cat">${esc(kicker(e))}</div>`:''}
<h1>${esc(e.title)}</h1>
<div class="when">${esc(e.when)}</div>
<div class="where">${esc([e.venue,e.price].filter(Boolean).join(' · '))}</div>
${e.url?`<a class="btn tix" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Tickets${host(e.url)?' on '+esc(host(e.url)):''} ↗</a>`:''}
<a class="btn open" id="open" href="../#ev-${esc(encodeURIComponent(e.id))}">Open in Out’n’about</a>
</div></article>
<p class="foot">Found on Out’n’about, plans worth leaving the house for.</p>
</main></body></html>
`;
}

const exists=p=>access(p).then(()=>true,()=>false);
const keep=new Set(['go.js','share.css']);
let drawn=0, same=0, skipped=0;
for(const e of items){
  if(!e||!safeId(e.id||'')||!e.title){skipped++;continue}
  const hash=createHash('sha1').update(VERSION+JSON.stringify(e)+BASE).digest('hex').slice(0,12);
  const hp=join(OUT,e.id+'.html'), ip=join(OUT,e.id+'.jpg');
  keep.add(e.id+'.html'); keep.add(e.id+'.jpg');
  let old=''; try{old=await readFile(hp,'utf8')}catch{}
  if(old.includes(hash)&&await exists(ip)){same++;continue}
  await page.setContent(imageHtml(e),{waitUntil:'load'});
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:ip,clip:{x:0,y:0,width:1200,height:630},type:'jpeg',quality:82});
  await writeFile(hp,pageHtml(e,hash)); drawn++;
}
let removed=0;
for(const f of await readdir(OUT)) if(!keep.has(f)){await unlink(join(OUT,f)); removed++}
await browser.close(); server.close();
console.log(`Share previews: ${drawn} drawn, ${same} unchanged, ${removed} removed${skipped?`, ${skipped} skipped (no usable id)`:''}.`);
