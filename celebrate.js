// Out'n'about: the moment something gets booked. It's always the pin drop: the app's pin falls onto the
// card's date, bounces, fills yellow and ripples. Three finishes, one switch (OOTH_CONFIG.CELEBRATE):
//   going    - a yellow "We're going!" tag pops up beside the pin with both your names (default)
//   confetti - a small burst of yellow, orange and blue confetti from where the pin lands
//   plain    - just the pin
// The person who booked sees it on the tap. The other person sees it once, the first time they open
// Saved after the booking. About 1.6 s, never blocks a tap; with Reduce Motion it's a glow on the button.
(()=>{
const STYLE=(window.OOTH_CONFIG||{}).CELEBRATE||'going';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(_){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PIN='<svg viewBox="12 5 40 52" aria-hidden="true"><defs><linearGradient id="cb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80D8F5"/><stop offset="1" stop-color="#00ACD0"/></linearGradient><linearGradient id="cb-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE742"/><stop offset="1" stop-color="#FFAD46"/></linearGradient></defs><path class="cb-blue" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#cb-sky)" stroke="url(#cb-sky)" stroke-width="3" stroke-linejoin="round"/><path class="cb-gold" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#cb-sun)" stroke="url(#cb-sun)" stroke-width="3" stroke-linejoin="round"/><path d="M27.6 33.5 A4.4 4.4 0 0 1 36.4 33.5 Z" fill="#fff"/><path d="M24 33.5 V25 A8 8 0 0 1 40 25 V33.5" fill="none" stroke="#333" stroke-width="5.8"/></svg>';
const CONF=['#FDE742','#FFAD46','#00ACD0','#80D8F5','#ffffff'];
let ROOT=null; // a preview can scope the effect to one frame
function layer(){const host=ROOT||document.body;let l=host.querySelector(':scope > .cb-layer');if(!l){l=document.createElement('div');l.className='cb-layer';l.setAttribute('aria-hidden','true');host.appendChild(l)}return l}
const rect=el=>el.getBoundingClientRect();
const after=(el,ms)=>setTimeout(()=>el.remove(),ms);
const LAND=520; // ms until the pin touches down

function drop(card,btn){
  const target=[...card.querySelectorAll('.tm,.poster,.fposter')].find(el=>el.offsetWidth>0)||btn, r=rect(target), L=layer();
  const o=ROOT?rect(ROOT):{left:0,top:0}, x=r.left-o.left+r.width/2, y=r.top-o.top+r.height*0.55;
  // Rings first, so they spread out under the pin's point.
  [0,140].forEach(d=>{const ring=document.createElement('i');ring.className='cb-ring';ring.style.left=x+'px';ring.style.top=y+'px';ring.style.animationDelay=(LAND+d)+'ms';L.appendChild(ring);after(ring,1500+d)});
  const p=document.createElement('div'); p.className='cb-pin'; p.innerHTML=PIN;
  p.style.left=x+'px'; p.style.top=y+'px'; L.appendChild(p);
  setTimeout(()=>buzz(12),LAND);
  target.classList.add('cb-pinned'); setTimeout(()=>target.classList.remove('cb-pinned'),1700);
  after(p,1700);
  return {L,x,y,o,card:rect(card)};
}
function going(at,names){
  const t=document.createElement('div'); t.className='cb-going';
  t.innerHTML=`<b>We’re going!</b>${names.pair?`<small>${names.pair}</small>`:''}`;
  // Beside the pin, toward the middle of the card, and never off the edge of the screen.
  t.style.left=Math.max(8,at.x+34)+'px'; t.style.top=(at.y-58)+'px';
  at.L.appendChild(t); after(t,2300);
}
function confetti(at){
  const n=26;
  for(let i=0;i<n;i++){
    const c=document.createElement('i'); c.className='cb-bit';
    const a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.3, v=60+Math.random()*90;
    c.style.left=at.x+'px'; c.style.top=(at.y-8)+'px'; c.style.background=CONF[i%CONF.length];
    c.style.setProperty('--dx',Math.cos(a)*v+'px'); c.style.setProperty('--dy',Math.sin(a)*v+'px');
    c.style.setProperty('--r',(Math.random()*720-360)+'deg'); c.style.animationDelay=(LAND+Math.random()*60)+'ms';
    if(i%3===0) c.style.borderRadius='50%';
    at.L.appendChild(c); after(c,1900);
  }
}
function calm(btn){btn.classList.add('cb-calm');setTimeout(()=>btn.classList.remove('cb-calm'),1400)}

// card: the card element; btn: its Booked button (glows); info: {me, partner, root}; style: going|confetti|plain
window.ootCelebrate=(card,btn,info={},style=STYLE)=>{
  ROOT=info.root||null;
  const me=info.me||'', partner=info.partner||'';
  const names={pair:me&&partner?`${esc(me)} + ${esc(partner)}`:''};
  if(btn) calm(btn);
  if(reduced()||!card) return;
  const at=drop(card,btn);
  if(style==='going') setTimeout(()=>going(at,names),LAND+80);
  else if(style==='confetti') confetti(at);
};
})();
