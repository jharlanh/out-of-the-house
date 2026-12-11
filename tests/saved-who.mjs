// Saved page check: the order, the cap of 3 on "X's in. You?" and the All / Mine / theirs / Both chips.
// Run from the repo root:  node tests/saved-who.mjs [outDir]   (needs Playwright with Chromium installed)
// Draws Saved in preview mode as each person of a pretend household (one hearted 12, the other 3, 2 shared,
// 1 booked) and as a household of one, and fails if a written rule (above whoBuckets in app.js) is broken.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';

const ROOT=process.cwd(), OUT=process.argv[2]||'';
if(OUT) await mkdir(OUT,{recursive:true});
const data=JSON.parse(await readFile(join(ROOT,'data/events.json'),'utf8'));
// Later-dated cards only, so nothing drops off as days pass between refreshes.
const ids=[...data.events].reverse().map(e=>e.id).filter(Boolean).slice(0,18);
const [bk,b1,b2,...rest]=ids, big=rest.slice(0,12), small=rest.slice(12,15);
const at=i=>new Date(Date.now()-(i+1)*3600e3).toISOString();
const side=(meName,partner,mineIds,theirIds)=>({me:meName,partner,mine:[...mineIds,b1,b2,bk],booked:[bk],
  others:Object.fromEntries([...theirIds,b1,b2].map(id=>[id,[partner]])),othersAt:Object.fromEntries(theirIds.map((id,i)=>[id,at(i)]))});
const DEMOS={her:side('Emily','Harlan',small,big), his:side('Harlan','Emily',big,small), solo:{me:'Sam',mine:small,booked:[bk]}};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/json'};
let mode='her';
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'); let p=normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/,'')||'index.html';
  if(p==='config.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end('window.OOTH_CONFIG='+JSON.stringify({SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEMO:DEMOS[mode]})+';');return}
  try{const b=await readFile(join(ROOT,p));res.writeHead(200,{'content-type':TYPES[extname(p)]||'application/octet-stream'});res.end(b)}
  catch{res.writeHead(404);res.end()}
}).listen(0);
const base=`http://localhost:${server.address().port}/index.html`;
const browser=await chromium.launch();
const errors=[], fails=[];
const ok=(c,msg)=>{if(!c) fails.push(msg)};
async function open(m,phone=true){
  mode=m;
  const ctx=await browser.newContext(phone?{viewport:{width:390,height:844},deviceScaleFactor:OUT?2:1,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:860},deviceScaleFactor:OUT?2:1});
  const page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto(base); await page.waitForTimeout(1200); return page;
}
const state=pg=>pg.evaluate(()=>({
  groups:[...document.querySelectorAll('#view-saved .pgroup')].map(s=>({h:s.querySelector('h2').textContent.trim(),n:s.querySelectorAll('.card').length})),
  chips:[...document.querySelectorAll('#view-saved .svwho .chip')].map(c=>c.textContent.trim()),
  more:(document.querySelector('[data-svmore]')||{}).textContent||'', news:document.querySelectorAll('#view-saved .asknew').length}));
const shot=async(pg,name,full=true)=>{if(OUT) await pg.screenshot({path:`${OUT}/${name}.png`,fullPage:full})};
const tap=async(pg,sel)=>{await pg.evaluate(s=>document.querySelector(s).click(),sel);await pg.waitForTimeout(250)};

// 1. Her side, by the banner: all new ones show even past the cap.
let pg=await open('her');
ok(await pg.evaluate(()=>!!document.querySelector('.famband')),'her side: no banner for new hearts');
await shot(pg,'her-1-banner',false);
await tap(pg,'[data-fam="go"]'); await pg.waitForTimeout(500);
let s=await state(pg);
ok(s.groups.length===4&&/Booked/.test(s.groups[0].h)&&/Both in/.test(s.groups[1].h)&&/Harlan’s in\. You\?/.test(s.groups[2].h)&&/Just you so far/.test(s.groups[3].h),'her side: wrong group order: '+s.groups.map(g=>g.h).join(' | '));
ok(s.groups[2].n===12&&s.news===12&&!s.more,`banner landing should show all 12 new, got ${s.groups[2].n} cards, ${s.news} NEW, more="${s.more}"`);
await shot(pg,'her-2-banner-landing',false);
// 2. Leave and come back: they're seen now, so the cap of 3 applies.
await tap(pg,'.tab[data-tab="now"]'); await tap(pg,'.tab[data-tab="saved"]');
s=await state(pg);
ok(s.groups[2].n===3&&/See all 12/.test(s.more),`cap: expected 3 cards and "See all 12", got ${s.groups[2].n} and "${s.more}"`);
ok(s.groups[3].n===3,'her own 3 hearts should follow the capped group');
ok(s.chips.join('|')==='All18|Mine3|Harlan’s12|♥♥ Both3','her chips: '+s.chips.join('|'));
await shot(pg,'her-3-all');
await tap(pg,'[data-svw="mine"]'); s=await state(pg);
ok(s.groups.length===1&&s.groups[0].n===3&&/Just you so far/.test(s.groups[0].h),'Mine chip should show only her 3');
await shot(pg,'her-4-mine',false);
await tap(pg,'[data-svw="theirs"]'); s=await state(pg);
ok(s.groups.length===1&&s.groups[0].n===12&&!s.more,'Harlan’s chip should show all 12 with no cap');
await shot(pg,'her-5-harlans',false);
await tap(pg,'[data-svw="both"]'); s=await state(pg);
ok(s.groups.length===2&&s.groups[0].n===1&&s.groups[1].n===2,'Both chip should show Booked 1 and Both in 2');
await shot(pg,'her-6-both');
// Leaving Saved puts it back on All; See all opens the group.
await tap(pg,'.tab[data-tab="now"]'); await tap(pg,'.tab[data-tab="saved"]');
ok(await pg.evaluate(()=>document.querySelector('.svwho .chip[aria-pressed="true"]').dataset.svw===''),'Saved should reopen on All');
await tap(pg,'[data-svmore]'); s=await state(pg);
ok(s.groups[2].n===12&&!s.more,'See all should open all 12');
// Me too moves a card to Both in and the next one up.
await tap(pg,'.tab[data-tab="now"]'); await tap(pg,'.tab[data-tab="saved"]');
await tap(pg,'#pg-wait [data-metoo]'); s=await state(pg);
ok(s.groups[1].n===3&&s.groups[2].n===3&&/See all 11/.test(s.more),'Me too: Both in should be 3, the cap refilled to 3 of 11');
await pg.context().close();
// 3. His side: her 3 fit under the cap, his 12 are never capped.
pg=await open('his'); await tap(pg,'.tab[data-tab="saved"]'); s=await state(pg);
ok(/Emily’s in\. You\?/.test(s.groups[2].h)&&s.groups[2].n===3&&!s.more&&s.groups[3].n===12,'his side: '+JSON.stringify(s.groups));
ok(s.chips.join('|')==='All18|Mine12|Emily’s3|♥♥ Both3','his chips: '+s.chips.join('|'));
await shot(pg,'his-1-all'); await pg.context().close();
// 4. Laptop, her side.
pg=await open('her',false); await tap(pg,'.tab[data-tab="saved"]'); await tap(pg,'.tab[data-tab="now"]'); await tap(pg,'.tab[data-tab="saved"]');
await shot(pg,'her-laptop-all'); await pg.context().close();
// 5. A household of one: no chips, no "You?" group, the last group stays "Hearted".
pg=await open('solo'); await tap(pg,'.tab[data-tab="saved"]'); s=await state(pg);
ok(!s.chips.length&&s.groups.length===2&&/Hearted/.test(s.groups[1].h),'household of one: '+JSON.stringify(s));
await shot(pg,'solo-all'); await pg.context().close();

await browser.close(); server.close();
if(errors.length||fails.length){console.error([...errors.map(e=>'page error: '+e),...fails].join('\n'));process.exit(1)}
console.log('saved-who: all checks passed');
