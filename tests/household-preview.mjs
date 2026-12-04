// Household preview: draws the site as a pilot household (Santa Barbara, one person) from SAMPLE data,
// plus Harlan's pilot dashboard, and saves screenshots. Run from the repo root:
//   node tests/household-preview.mjs [outDir]
// Fails if the page throws, or if anything of Harlan and Emily's shows up in the guest view.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';

const ROOT=process.cwd(), OUT=process.argv[2]||'preview-shots';
await mkdir(OUT,{recursive:true});
const feed=JSON.parse(await readFile(join(ROOT,'tests/fixtures/sb-demo.json'),'utf8'));
const WKS=['2026-11-30','2026-11-23','2026-11-16','2026-11-09']; let wi=0;
const wk=(o,d,h,b,x)=>({week:WKS[wi++],days_opened:o,hearts:h,booked:b,hides:x});
const pilot=[{id:'home',household:'Home',city:'la',people:2,weeks:[],taste_sections:4,hearts_by_source:{}},
  {id:'sb',household:'Sample household',city:'sb',people:1,taste_sections:6,
   weeks:[wk(5,0,9,1,4),wk(3,0,4,0,2),wk(2,0,2,0,1),wk(0,0,0,0,0)],
   onboard:{done:false,step:4,steps:6,dayoff:true},first_visit:'2026-11-09',first_heart:'2026-11-10',hearts_2w:13,hearts_top_2w:6,
   hearts_by_source:{'SB Independent':6,"Chaucer's Books":3,'SOhO Music Club':2,'UCSB Arts & Lectures':1,unknown:1}}];
const pilotStats={sb:{at:'2026-12-04',sources:[{name:'SB Independent',picks:18,status:'ok'},{name:"Chaucer's Books",picks:5,status:'ok'},{name:'SOhO Music Club',picks:7,status:'ok'},
  {name:'UCSB Arts & Lectures',picks:6,status:'ok'},{name:'Edhat',picks:9,status:'repeats',note:'mostly repeats'},{name:'Visit Santa Barbara',picks:0,status:'failed',note:'couldn’t read'}],
  weeks:[{week:'2026-11-30',picks:38,top:14,fresh:31,sections:6},{week:'2026-11-23',picks:35,top:14,fresh:27,sections:5},{week:'2026-11-16',picks:30,top:14,fresh:30,sections:3},{week:'2026-11-09',picks:22,top:14,fresh:22,sections:1}]}};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/json'};
let mode='guest';
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'); let p=normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/,'')||'index.html';
  if(p==='config.js'){
    const demo=mode==='guest'?{me:'You',household:{id:'sb',name:'Sample household',city:'sb'},feed}:{me:'Harlan',partner:'Emily',household:{id:'home',admin:true},pilot,pilotStats};
    res.writeHead(200,{'content-type':'text/javascript'});res.end('window.OOTH_CONFIG='+JSON.stringify({SUPABASE_URL:'',SUPABASE_ANON_KEY:'',DEMO:demo})+';');return}
  try{const b=await readFile(join(ROOT,p));res.writeHead(200,{'content-type':TYPES[extname(p)]||'application/octet-stream'});res.end(b)}
  catch{res.writeHead(404);res.end()}
}).listen(0);
const port=server.address().port, base=`http://localhost:${port}/index.html`;
const browser=await chromium.launch();
const errors=[], fails=[];
async function open(vp){
  const ctx=await browser.newContext(Object.assign(vp.isMobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:860},deviceScaleFactor:2},vp.dark?{colorScheme:'dark'}:{}));
  const page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto(base); await page.waitForTimeout(1200); return page;
}
// 1. Guest household, phone: the feed, the welcome screen, a walkthrough step.
mode='guest';
let pg=await open({isMobile:true,dark:true});
await pg.screenshot({path:`${OUT}/guest-phone-feed.png`});
const txt=await pg.evaluate(()=>document.body.innerText);
for(const bad of ['Harlan','Emily','Bill Burr','Sherman Oaks','EH!']) if(txt.includes(bad)) fails.push(`guest feed shows "${bad}"`);
await pg.evaluate(()=>window.OOTH_TEST.showWelcome()); await pg.waitForTimeout(300);
await pg.evaluate(()=>{document.querySelectorAll('[data-wlk="music"],[data-wlk="books"],[data-wlk="activities"],[data-wlk="comedy"],[data-wlk="dogs"]').forEach(b=>b.click());document.getElementById('wl-day').value='A farmers market, then a hike with a view, then live music somewhere small'});
await pg.screenshot({path:`${OUT}/guest-phone-welcome.png`});
await pg.evaluate(()=>document.querySelector('[data-wlgo]').click()); await pg.waitForTimeout(500);
const tsTxt=await pg.evaluate(()=>document.getElementById('tastesheet').innerText);
for(const bad of ['Pinback','Radiohead','Bill Burr','Troubadour','Hiking']) if(tsTxt.includes(bad)) fails.push(`guest Taste Profile shows "${bad}"`);
await pg.screenshot({path:`${OUT}/guest-phone-step-music.png`});
await pg.evaluate(()=>{const d=document.getElementById('tastesheet');d.scrollTop=d.scrollHeight}); await pg.waitForTimeout(200);
await pg.screenshot({path:`${OUT}/guest-phone-step-music-bottom.png`});
// Walk to the Books step (steps follow the popular order, so Activities may come first).
for(let i=0;i<4&&!(await pg.evaluate(()=>/Books/.test((document.getElementById('wz-t')||{}).textContent||'')));i++){await pg.evaluate(()=>document.querySelector('[data-wznext]').click()); await pg.waitForTimeout(300)}
// Books: add a venue of your own (Harlan's dry run, Dec 3).
await pg.evaluate(()=>{const i=document.getElementById('ts-venadd');i.value='Granada Theatre';i.form.requestSubmit()}); await pg.waitForTimeout(300);
await pg.evaluate(()=>{const f=document.querySelector('[data-tsvenadd]');f.scrollIntoView({block:'center'})}); await pg.waitForTimeout(200);
await pg.screenshot({path:`${OUT}/guest-phone-step-books-venues.png`});
if(!(await pg.evaluate(()=>!!document.querySelector('[data-wzven="Granada Theatre"][aria-pressed="true"]')))) fails.push('added venue not shown');
// At most 5 steps, no Sources step (Harlan, Dec 4, 2026). 5 buckets tapped: Books & talks is step 4 of 5 (tile order).
const stepTxt=await pg.evaluate(()=>document.querySelector('.wz-step').textContent);
if(!/4 of 5$/.test(stepTxt)) fails.push(`walkthrough should be 5 steps, shows "${stepTxt}"`);
for(let i=0;i<3&&!(await pg.evaluate(()=>/Finish/.test(document.querySelector('[data-wznext]').textContent)));i++){await pg.evaluate(()=>document.querySelector('[data-wznext]').click()); await pg.waitForTimeout(300)}
if(!(await pg.evaluate(()=>/5 of 5$/.test(document.querySelector('.wz-step').textContent)))) fails.push('last step should be 5 of 5');
// Finish: a "You're set" screen plays back what they added (Harlan, Dec 4, 2026), then the feed.
await pg.evaluate(()=>document.querySelector('[data-wznext]').click()); await pg.waitForTimeout(600);
await pg.screenshot({path:`${OUT}/guest-phone-finish.png`});
const fin=await pg.evaluate(()=>document.getElementById('tastesheet').innerText);
if(!/You’re set/.test(fin)) fails.push('no "You’re set" screen after the last step');
if(!/Granada Theatre/.test(fin)) fails.push('"You’re set" recap misses the venue added in Books');
if(!/personal picks arrive/.test(fin)) fails.push('"You’re set" screen doesn’t say when picks arrive');
await pg.evaluate(()=>document.querySelector('[data-wzdone]').click()); await pg.waitForTimeout(600);
await pg.evaluate(()=>window.scrollTo(0,0)); await pg.waitForTimeout(200);
await pg.screenshot({path:`${OUT}/guest-phone-after-walkthrough.png`});
const band=await pg.evaluate(()=>document.getElementById('tripband').innerText);
if(!/personal picks arrive/.test(band)) fails.push('no "personal picks arrive" band after the walkthrough');
// New sections (Dec 4, 2026): Day trips (range + Santa Barbara ideas), Animals, Food & drink, Health & fitness, Holidays, Beaches.
await pg.evaluate(()=>window.OOTH_TEST.openTaste('daytrips')); await pg.waitForTimeout(400);
await pg.evaluate(()=>{document.querySelector('[data-tsrange="60"]').click()}); await pg.waitForTimeout(200);
await pg.evaluate(()=>{document.querySelector('[data-tsidea="Ojai"]').click()}); await pg.waitForTimeout(200);
await pg.screenshot({path:`${OUT}/guest-phone-daytrips.png`});
const dtx=await pg.evaluate(()=>document.getElementById('tastesheet').innerText);
if(!/Solvang/.test(dtx)) fails.push('no Santa Barbara day trip ideas');
if(/Palm Springs/.test(dtx)) fails.push('guest sees LA day trip ideas');
if(!(await pg.evaluate(()=>document.querySelector('[data-tsrange="60"]').getAttribute('aria-pressed')==='true'))) fails.push('range not saved');
for(const k of ['dogs','food','fitness','holidays','beaches']){
  await pg.evaluate(k=>{document.querySelector(`[data-tskind="${k}"]`).click()},k); await pg.waitForTimeout(250);
  const first=await pg.evaluate(()=>{const b=document.querySelector('[data-tsidea]'); if(!b) return ''; const n=b.dataset.tsidea; b.click(); return n}); await pg.waitForTimeout(200);
  if(!first) fails.push(`no ideas in ${k}`);
  else if(!(await pg.evaluate(n=>[...document.querySelectorAll('.tlikes li')].some(li=>li.textContent.includes(n)),first))) fails.push(`idea not added in ${k}`);
  await pg.screenshot({path:`${OUT}/guest-phone-${k}.png`});
}
await pg.evaluate(()=>document.getElementById('tastesheet').close());
await pg.context().close();
// 2. Guest household, laptop feed.
pg=await open({}); await pg.screenshot({path:`${OUT}/guest-laptop-feed.png`}); await pg.context().close();
// 3. Harlan (admin): LA feed unchanged, and the pilot dashboard.
mode='home';
pg=await open({}); await pg.screenshot({path:`${OUT}/home-laptop-feed.png`});
const hTxt=await pg.evaluate(()=>document.body.innerText);
if(!/H\b|EH!/.test(hTxt)) fails.push('home feed lost its H/E badges');
await pg.evaluate(()=>window.OOTH_TEST.openPilot()); await pg.waitForTimeout(500);
await pg.screenshot({path:`${OUT}/home-laptop-pilot.png`}); await pg.evaluate(()=>{const d=document.getElementById('pilotsheet');d.scrollTop=d.scrollHeight}); await pg.waitForTimeout(200); await pg.screenshot({path:`${OUT}/home-laptop-pilot-health.png`});
await pg.context().close();
pg=await open({isMobile:true}); await pg.evaluate(()=>window.OOTH_TEST.openPilot()); await pg.waitForTimeout(500);
await pg.screenshot({path:`${OUT}/home-phone-pilot.png`}); await pg.evaluate(()=>{const d=document.getElementById('pilotsheet');d.scrollTop=d.scrollHeight}); await pg.waitForTimeout(200); await pg.screenshot({path:`${OUT}/home-phone-pilot-health.png`}); await pg.context().close();
await browser.close(); server.close();
if(errors.length) fails.push(...errors.map(e=>'page error: '+e));
if(fails.length){console.log(fails.join('\n'));process.exit(1)}
console.log('Household preview passes. Screenshots in '+OUT);
