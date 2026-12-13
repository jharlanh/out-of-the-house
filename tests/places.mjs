// Places check: the Events | Places control in Saved, the household switch, sort, stars, hearts, Been there,
// remove, search and the save sheet. Rules are written above GP_KINDS in app.js.
// Run from the repo root:  node tests/places.mjs [outDir]   (needs Playwright with Chromium installed)
// Preview mode never calls Google: place details come from the pretend list below, and photo tiles show
// the type's colour and icon instead of a real photo.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';

const ROOT=process.cwd(), OUT=process.argv[2]||'';
if(OUT) await mkdir(OUT,{recursive:true});
const data=JSON.parse(await readFile(join(ROOT,'data/events.json'),'utf8'));
const today=new Date().toISOString().slice(0,10);
// A place named after a venue with an upcoming event, so the "On here" hook (rule 10) has something to find.
const up=data.events.filter(e=>(e.end||e.date||'')>today&&(e.venue||'').length>=5&&!/,/.test(e.venue));
const hookEv=up.find(e=>e.venue==='Descanso Gardens')||up[0];
const D=(id,name,addr,type,ptype,rating,count,price,sum,lat,lng)=>({id,name,addr,type,ptype,types:[ptype],rating,count,price,sum,url:'https://maps.google.com/?cid='+id,lat,lng,photo:'',credit:''});
const details=Object.fromEntries([
  D('r1','Anajak Thai','Sherman Oaks','Thai restaurant','thai_restaurant',4.6,1840,'$$$','Family-run Thai spot known for its Thai Taco Tuesday and omakase nights.',34.151,-118.449),
  D('r2','Bavel','Arts District','Middle Eastern restaurant','middle_eastern_restaurant',4.7,3920,'$$$','Wood-fired Middle Eastern plates in a plant-filled warehouse.',34.041,-118.233),
  D('r3','Pine & Crane','Silver Lake','Taiwanese restaurant','taiwanese_restaurant',4.6,2210,'$$','Counter-service Taiwanese small plates, noodles and tea.',34.093,-118.28),
  D('b1','Tiki-Ti','Los Feliz','Cocktail bar','cocktail_bar',4.7,1105,'$$','Tiny family-owned tiki bar pouring since 1961.',34.098,-118.287),
  D('b2','Idle Hour','North Hollywood','Bar','bar',4.5,1630,'$$','Drinks inside a giant 1941 whiskey barrel, with a patio.',34.166,-118.369),
  D('m1','The Museum of Jurassic Technology','Culver City','Museum','museum',4.6,2870,'','Dimly lit cabinet of curiosities with a rooftop tea room.',34.026,-118.395),
  D('k1','The Last Bookstore','Downtown','Book store','book_store',4.7,21400,'$','Sprawling used and new bookstore with a book tunnel upstairs.',34.048,-118.249),
  D('k2','Skylight Books','Los Feliz','Book store','book_store',4.8,1310,'$$','Neighborhood indie with a tree growing through the middle.',34.104,-118.288),
  D('o1',hookEv.venue,hookEv.hood||'Los Angeles','Garden','garden',4.8,9800,'','Gardens, trails and seasonal events.',34.201,-118.21),
  D('v1','Vroman’s Bookstore','Pasadena','Book store','book_store',4.8,3050,'$$','Southern California’s oldest indie bookstore.',34.146,-118.132),
  D('v2','Petit Trois','Sherman Oaks','French restaurant','french_restaurant',4.5,890,'$$$','Ludo Lefebvre’s bistro: omelette, steak frites.',34.149,-118.44),
].map(d=>[d.id,d]));
const search=[
  D('s1','Chevalier’s Books','Larchmont','Book store','book_store',4.8,610,'$$','LA’s oldest independent bookstore, open since 1940.',34.073,-118.323),
  D('s2','Chevalier Wine Bar','Hollywood','Wine bar','wine_bar',4.4,212,'$$','',34.1,-118.33),
  details.k2,
];
const P=(id,kind,rank,mine,who,stars,their,note,visited)=>({id,kind,rank,mine,who,stars,their:their||{},note:note||'',visited:visited||'',by:mine?'Harlan':'Emily'});
const list=[
  P('r1','restaurant',1,true,['Emily'],5,{Emily:4},'Thai Taco Tuesday'),
  P('r2','restaurant',2,true,[],3),
  P('r3','restaurant',3,false,['Emily'],0,{Emily:5}),
  P('b1','bar',4,true,['Emily'],4),
  P('b2','bar',5,true,[],0,null,'the barrel patio'),
  P('m1','museum',6,false,['Emily'],2),
  P('k1','bookstore',7,true,[],4),
  P('k2','bookstore',8,true,['Emily'],5),
  P('o1','outdoors',9,true,[],0),
  P('v1','bookstore',10,true,['Emily'],5,{Emily:5},'',today.slice(0,8)+'01'),
  P('v2','restaurant',11,true,[],3,null,'','2026-11-14'),
];
const places={list,details,search,usage:{details:212,photo:148,search:37}};
const DEMOS={
  on:{me:'Harlan',partner:'Emily',places},
  off:{me:'Gillian'},
  empty:{me:'Harlan',partner:'Emily',places:{list:[],details:{},search,usage:{details:0,photo:0,search:0}}},
  paused:{me:'Harlan',partner:'Emily',places:{list,details,search,usage:{details:900,photo:148,search:900},paused:true,pausedDetails:true}},
};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/json'};
let mode='on';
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
async function open(m,phone=true,dark=false){
  mode=m;
  const ctx=await browser.newContext(Object.assign({colorScheme:dark?'dark':'light'},phone?{viewport:{width:390,height:844},deviceScaleFactor:OUT?2:1,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:860},deviceScaleFactor:OUT?2:1}));
  const page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.goto(base); await page.waitForTimeout(1200); return page;
}
const shot=async(pg,name,full=true)=>{if(OUT){await pg.evaluate(()=>window.scrollTo(0,0));await pg.screenshot({path:`${OUT}/${name}.png`,fullPage:full})}};
const tap=async(pg,sel)=>{await pg.evaluate(s=>document.querySelector(s).click(),sel);await pg.waitForTimeout(250)};
const toPlaces=async pg=>{await pg.evaluate(()=>window.OOTH_TEST.places('places'));await pg.waitForTimeout(400)};
const cards=pg=>pg.evaluate(()=>[...document.querySelectorAll('#view-saved .gpc')].map(c=>({id:c.dataset.gp,name:c.querySelector('h3').textContent.trim(),rank:(c.querySelector('.gprank')||{}).textContent||'',drag:!!c.querySelector('.gpdrag'),tag:(c.querySelector('.gptag')||{textContent:''}).textContent.trim()})));
const ids=l=>l.map(c=>c.id).join(',');
const pick=async(pg,sel,val)=>{await pg.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[sel,val]);await pg.waitForTimeout(250)};
const find=async(pg,q)=>{if(!(await pg.$('#gp-q'))) await tap(pg,'[data-gpadd]'); await pg.fill('#gp-q',q)};

// 1. Switch off (rule 1): no control, no Places, nothing odd in Saved.
let pg=await open('off');
await pg.evaluate(()=>window.OOTH_TEST.places('places')); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>!document.querySelector('.gpseg')&&!document.querySelector('#gp-form')),'switch off: the Places control or search still shows');
ok(await pg.evaluate(()=>!window.OOTH_TEST.gp().on),'switch off: hasPlaces() is true');
await pg.context().close();

// 2. Switch on: Saved opens on Events with the control; Places is one list across all types in My order.
pg=await open('on');
await tap(pg,'.tab[data-tab="saved"]');
ok(await pg.evaluate(()=>document.querySelector('.gpseg [data-gpmode="events"]').getAttribute('aria-pressed')==='true'),'Saved should open on Events');
await tap(pg,'[data-gpmode="places"]'); await pg.waitForTimeout(300);
let c=await cards(pg);
ok(ids(c)==='r1,r2,r3,b1,b2,m1,k1,k2,o1','My order: wrong cards or order: '+ids(c));
ok(c.every(x=>x.drag)&&c.map(x=>x.rank).join('')==='123456789','My order: one list ranked 1 to 9 with handles, got '+c.map(x=>x.rank).join(''));
ok(/Restaurant/.test(c[0].tag)&&/Bar/.test(c[3].tag)&&/Museum/.test(c[5].tag)&&/Bookstore/.test(c[6].tag)&&/Outdoors/.test(c[8].tag),'each card should carry its type tag');
ok(await pg.evaluate(()=>!document.querySelector('#view-saved .gpg-s')&&document.querySelectorAll('#view-saved [data-gpgrid]').length===1),'My order should be one list, not a section per type');
ok(await pg.evaluate(()=>document.querySelectorAll('#view-saved .gpc [data-gpedit]').length===9),'every place needs its Edit pencil');
ok(await pg.evaluate(()=>!document.querySelector('#gp-form')&&!!document.querySelector('[data-gpadd]')&&!document.querySelector('.svwho')&&!document.querySelector('[data-gpsort]')),'calm top: search sits behind ＋, and Sort and Show are menus (rule 12)');
ok(await pg.evaluate(()=>/Places\s*9/.test(document.querySelector('[data-gpmode="places"]').textContent)&&/Been there\s*2/.test(document.querySelector('.gpbeenrow').textContent)),'counts: 9 on the Places tab, 2 on the Been there row');
ok(await pg.evaluate(()=>!!document.querySelector('[data-gp="o1"] .gphook.ev')),'no "On here" hook on the place with an event');
ok(await pg.evaluate(()=>document.querySelectorAll('.gphook.ev').length===1),'"On here" hook on a place with no event');
ok(await pg.evaluate(()=>/Google Maps/.test(document.querySelector('.gpattr.gpfoot').textContent)&&/212 of 900 lookups/.test(document.querySelector('.gpuse').textContent)),'footer needs Google Maps credit and the month’s usage');
{const w=await pg.evaluate(()=>[...document.querySelectorAll('[data-gpwhosel] option')].map(x=>x.textContent.trim()).join('|')); ok(w==='Everyone’s (9)|Mine (4)|Emily’s (2)|♥♥ Both (3)','Show menu: '+w);}
await shot(pg,'phone-1-places');
// Sort by my rating: stars high to low, unrated last, ties keep My order; no ranks or handles.
await pick(pg,'[data-gpsortsel]','stars'); c=await cards(pg);
ok(ids(c)==='r1,r2,r3,b1,b2,m1,k2,k1,o1','My rating order (grouped by type): '+ids(c));
ok(await pg.evaluate(()=>document.querySelectorAll('#view-saved .gpg-s').length===5),'My rating should be grouped by type');
ok(c.every(x=>!x.drag&&!x.rank),'My rating: no ranks or handles');
await shot(pg,'phone-2-my-rating',false);
await pick(pg,'[data-gpsortsel]','google'); c=await cards(pg);
ok(ids(c)==='r2,r3,r1,b1,b2,m1,k2,k1,o1','Google rating order (ties to more reviews): '+ids(c));
await shot(pg,'phone-3-google-rating',false);
await pick(pg,'[data-gpsortsel]','mine');
// Type and who chips narrow.
await tap(pg,'[data-gpkind="bookstore"]'); c=await cards(pg);
ok(ids(c)==='k1,k2'&&c.map(x=>x.rank).join('')==='12','Bookstore chip: '+ids(c));
await shot(pg,'phone-4-bookstores',false);
await tap(pg,'[data-gpkind=""]'); await pick(pg,'[data-gpwhosel]','theirs'); c=await cards(pg);
ok(ids(c)==='r3,m1','Emily’s chip: '+ids(c));
await pick(pg,'[data-gpwhosel]','');
// Stars: tap sets, tap the same star again clears (rule 7).
await tap(pg,'[data-gp="r2"] [data-gpstar="5"]');
ok(await pg.evaluate(()=>window.OOTH_TEST.gp().list.find(p=>p.id==='r2').stars===5),'tapping star 5 should set 5');
await tap(pg,'[data-gp="r2"] [data-gpstar="5"]');
ok(await pg.evaluate(()=>window.OOTH_TEST.gp().list.find(p=>p.id==='r2').stars===0),'tapping the same star should clear it');
// Me too on Emily's place: becomes Both.
await tap(pg,'[data-gp="r3"] [data-gpheart]');
ok(await pg.evaluate(()=>/Both/.test(document.querySelector('[data-gp="r3"] .gpw').textContent)),'Me too should make it Both');
// Reorder with the keyboard: r2 up one, so r2 is 1 and r1 is 2; only r2's number changes.
await pg.evaluate(()=>{const h=document.querySelector('[data-gp="r2"] [data-gpdrag]');h.focus();h.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))}); await pg.waitForTimeout(250);
c=await cards(pg);
ok(ids(c).startsWith('r2,r1,r3')&&c[0].rank==='1','arrow up should move Bavel to 1: '+ids(c));
ok(await pg.evaluate(()=>{const l=window.OOTH_TEST.gp().list;return l.find(p=>p.id==='r1').rank===1&&l.find(p=>p.id==='r2').rank<1}),'reorder should change only the moved place’s number');
// Drag with a pointer: b2 above b1.
{await pg.evaluate(()=>document.querySelector('[data-gp="b1"]').scrollIntoView({block:'center'})); await pg.waitForTimeout(200);
 const a=await (await pg.$('[data-gp="b2"] [data-gpdrag]')).boundingBox(), t=await (await pg.$('[data-gp="b1"]')).boundingBox();
 await pg.mouse.move(a.x+a.width/2,a.y+a.height/2); await pg.mouse.down(); await pg.mouse.move(a.x+a.width/2,a.y+a.height/2-30,{steps:3});
 if(OUT) await pg.screenshot({path:`${OUT}/phone-5-dragging.png`});
 await pg.mouse.move(t.x+t.width/2,t.y+t.height/2,{steps:8}); await pg.waitForTimeout(250); await pg.mouse.move(t.x+t.width/2,t.y+t.height/2-3); await pg.waitForTimeout(250); await pg.mouse.up();
 await pg.waitForTimeout(350); c=await cards(pg);
 ok(ids(c).includes('b2,b1'),'drag should put Idle Hour above Tiki-Ti: '+ids(c));}
// Been there moves it to the Been there list, newest first; Go again brings it back.
await tap(pg,'[data-gp="b1"] [data-gpbeen]'); c=await cards(pg);
ok(!c.some(x=>x.id==='b1'),'Been there should take it off the to-go list');
await tap(pg,'[data-gpview="been"]'); c=await cards(pg);
ok(c[0].id==='b1'&&c.length===3&&c.every(x=>!x.drag),'Been there list: newest first, no handles: '+ids(c));
await shot(pg,'phone-6-been-there');
await tap(pg,'[data-gp="b1"] [data-gpbeen]'); await tap(pg,'[data-gpview="togo"]'); c=await cards(pg);
ok(c.some(x=>x.id==='b1'),'Go again should bring it back');
// ✕ works like ✕ on an event card: one tap removes, and Undo in the toast brings it back (rule 8).
await tap(pg,'[data-gp="m1"] [data-gpx]'); await pg.waitForTimeout(350); c=await cards(pg);
ok(!c.some(x=>x.id==='m1')&&await pg.evaluate(()=>!document.getElementById('toast').hidden&&/Undo/.test(document.getElementById('toast-btn').textContent)),'✕ should remove in one tap and offer Undo');
if(OUT) await pg.screenshot({path:`${OUT}/phone-12-removed-undo.png`});
await tap(pg,'#toast-btn'); c=await cards(pg);
ok(c.some(x=>x.id==='m1'),'Undo should bring the place back');
await tap(pg,'[data-gp="m1"] [data-gpx]'); await pg.waitForTimeout(350); c=await cards(pg);
ok(!c.some(x=>x.id==='m1'),'✕ should remove');
ok(await pg.evaluate(()=>getComputedStyle(document.querySelector('.gpdrag')).userSelect==='none'||getComputedStyle(document.querySelector('.gpdrag')).webkitUserSelect==='none'),'the drag handle must not allow text selection');
ok(await pg.evaluate(()=>/Sort\s*My order/.test(document.querySelector('.gpbar').textContent.replace(/\(.*?\)/g,''))||/My order/.test(document.querySelector('.gpsel b:last-of-type').textContent)),'Sort menu should read "Sort My order"');
// Search runs on Search, shows results with Google credit, and marks what's already saved.
await find(pg,'chevalier'); await pg.waitForTimeout(200);
ok(await pg.evaluate(()=>!document.querySelector('.gpres')),'typing alone must not search (rule 3)');
await pg.evaluate(()=>document.getElementById('gp-form').requestSubmit()); await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>document.querySelectorAll('.gprow').length===2&&/Google Maps/.test(document.querySelector('.gpres .gpattr').textContent)),'search should list 2 results with the Google Maps credit');
await shot(pg,'phone-7-search',false);
await tap(pg,'.gprow .gpadd'); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>document.getElementById('gpsheet').open&&document.querySelector('[data-gpdkind="bookstore"]').getAttribute('aria-pressed')==='true'),'save sheet should open with Bookstore guessed');
if(OUT) await pg.screenshot({path:`${OUT}/phone-8-save-sheet.png`});
await pg.fill('#gp-note','signed first editions');
await tap(pg,'#gp-save'); await pg.waitForTimeout(300); c=await cards(pg);
ok(c[c.length-1].id==='s1'&&/Bookstore/.test(c[c.length-1].tag),'a new place goes to the bottom of the list (rule 9): '+ids(c));
ok(await pg.evaluate(()=>/signed first editions/.test(document.querySelector('[data-gp="s1"]').textContent)&&/You/.test(document.querySelector('[data-gp="s1"] .gpw').textContent)),'saved place should show the note and my heart');
// The next save sheet starts with an empty note (bug Harlan found Dec 13: the last note carried over).
await find(pg,'chevalier'); await pg.evaluate(()=>document.getElementById('gp-form').requestSubmit()); await pg.waitForTimeout(400);
await pg.evaluate(()=>document.querySelectorAll('.gprow .gpadd')[1].click()); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>document.getElementById('gp-note').value===''),'a new save sheet must not carry the last place’s note');
await pg.evaluate(()=>document.getElementById('gpsheet').close()); await tap(pg,'[data-gpadd]');
ok(await pg.evaluate(()=>!document.querySelector('#gp-form')),'✕ beside the tabs should close search');
// The pencil changes a place's type and note, and keeps its spot (rule 11).
const spot=(await cards(pg)).findIndex(x=>x.id==='b2');
await tap(pg,'[data-gp="b2"] [data-gpedit]'); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>document.getElementById('gpsheet').open&&document.querySelector('[data-gpdkind="bar"]').getAttribute('aria-pressed')==='true'&&document.getElementById('gp-note').value==='the barrel patio'&&/Save changes/.test(document.getElementById('gp-save').textContent)),'pencil should open the sheet with the current type and note');
if(OUT) await pg.screenshot({path:`${OUT}/phone-11-edit-sheet.png`});
await tap(pg,'[data-gpdkind="restaurant"]'); await pg.fill('#gp-note','go for the burger'); await tap(pg,'#gp-save'); await pg.waitForTimeout(300); c=await cards(pg);
ok(/Restaurant/.test(c.find(x=>x.id==='b2').tag)&&c.findIndex(x=>x.id==='b2')===spot&&await pg.evaluate(()=>/go for the burger/.test(document.querySelector('[data-gp="b2"]').textContent)&&window.OOTH_TEST.gp().list.find(p=>p.id==='b2').kind==='restaurant'),'edit should change the type and note and keep the spot');
// Events side still works and the control stays.
await tap(pg,'[data-gpmode="events"]');
ok(await pg.evaluate(()=>!!document.querySelector('.gpseg')&&!document.querySelector('.gpc')),'Events side should keep the control and hide places');
await pg.context().close();

// 3. Empty list and the monthly cap.
pg=await open('empty'); await toPlaces(pg);
ok(await pg.evaluate(()=>/No places yet/.test(document.getElementById('view-saved').innerText)),'empty state missing');
await shot(pg,'phone-9-empty',false);
await pg.context().close();
pg=await open('paused'); await toPlaces(pg);
ok(await pg.evaluate(()=>/paused until/.test((document.querySelector('.gpnote.warn')||{}).textContent||'')&&document.querySelectorAll('.gpc').length===9),'over the cap: list should still show, with the paused note');
await find(pg,'chevalier'); await pg.evaluate(()=>document.getElementById('gp-form').requestSubmit()); await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>/Search is paused/.test(document.querySelector('.gpres').textContent)),'over the cap: search should say paused');
await shot(pg,'phone-10-paused',false);
await pg.context().close();

// 4. Pictures for review: dark phone, laptop light and dark.
if(OUT){
  pg=await open('on',true,true); await toPlaces(pg); await shot(pg,'phone-dark-1-places');
  await pg.evaluate(()=>window.OOTH_TEST.gpSet({sort:'google'})); await pg.waitForTimeout(200); await shot(pg,'phone-dark-2-google-rating',false);
  await pg.context().close();
  for(const dark of [false,true]){
    pg=await open('on',false,dark); await toPlaces(pg); await shot(pg,`laptop-${dark?'dark':'light'}-1-places`);
    await find(pg,'chevalier'); await pg.evaluate(()=>document.getElementById('gp-form').requestSubmit()); await pg.waitForTimeout(400);
    await tap(pg,'.gprow .gpadd'); await pg.waitForTimeout(300); await pg.screenshot({path:`${OUT}/laptop-${dark?'dark':'light'}-2-save-sheet.png`});
    await pg.context().close();
  }
}
// No sideways scroll on a phone.
pg=await open('on'); await toPlaces(pg);
ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Places page scrolls sideways on a phone');
await pg.context().close();

await browser.close(); server.close();
if(errors.length) fails.push('page errors: '+errors.join(' || '));
if(fails.length){console.error('FAIL\n- '+fails.join('\n- '));process.exit(1)}
console.log('PASS: places rules'+(OUT?` (pictures in ${OUT})`:''));
