// Out'n'about: the moment you tap "Booked". Three styles, one switch (STYLE below).
//   pin    - the Out'n'about pin drops onto the card's date, lands with a ripple and turns yellow.
//   stamp  - a "WE'RE GOING" ink stamp thunks onto the ticket.
//   banner - an LA beach plane tows a banner with both your names across the top of the screen.
// Short (about 1.5 s), never blocks a tap, and with Reduce Motion on it's a calm glow on the button instead.
(()=>{
const STYLE=(window.OOTH_CONFIG||{}).CELEBRATE||'pin';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(_){}};
const PIN='<svg viewBox="12 5 40 52" aria-hidden="true"><defs><linearGradient id="cb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80D8F5"/><stop offset="1" stop-color="#00ACD0"/></linearGradient><linearGradient id="cb-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE742"/><stop offset="1" stop-color="#FFAD46"/></linearGradient></defs><path class="cb-blue" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#cb-sky)" stroke="url(#cb-sky)" stroke-width="3" stroke-linejoin="round"/><path class="cb-gold" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#cb-sun)" stroke="url(#cb-sun)" stroke-width="3" stroke-linejoin="round"/><path d="M27.6 33.5 A4.4 4.4 0 0 1 36.4 33.5 Z" fill="#fff"/><path d="M24 33.5 V25 A8 8 0 0 1 40 25 V33.5" fill="none" stroke="#333" stroke-width="5.8"/></svg>';
const PLANE='<svg viewBox="0 0 64 28" aria-hidden="true"><path d="M6 15 L46 13 C54 13 60 14 62 16 C60 18 54 19 46 19 L6 17 Z" fill="#f3f4f5" stroke="#333" stroke-width="1.6"/><path d="M26 14 L34 2 L39 2 L35 14 Z M26 18 L34 26 L39 26 L35 18 Z" fill="#00ACD0" stroke="#333" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 15 L2 8 L8 8 L12 15 Z" fill="#FFAD46" stroke="#333" stroke-width="1.4" stroke-linejoin="round"/><circle cx="52" cy="15.5" r="1.6" fill="#333"/><path d="M62 10 V22" stroke="#333" stroke-width="1.6" class="cb-prop"/></svg>';
let ROOT=null; // a preview can scope the effect to one frame
function layer(){const host=ROOT||document.body;let l=host.querySelector(':scope > .cb-layer');if(!l){l=document.createElement('div');l.className='cb-layer';l.setAttribute('aria-hidden','true');host.appendChild(l)}l.style.setProperty('--lw',(ROOT?ROOT.clientWidth:innerWidth)+'px');return l}
const rect=el=>el.getBoundingClientRect();
const after=(el,ms)=>setTimeout(()=>el.remove(),ms);

function pin(card,btn){
  const target=[...card.querySelectorAll('.tm,.poster,.fposter')].find(el=>el.offsetWidth>0)||btn, r=rect(target), L=layer();
  const o=ROOT?rect(ROOT):{left:0,top:0}, x=r.left-o.left+r.width/2, y=r.top-o.top+r.height*0.55;
  const p=document.createElement('div'); p.className='cb-pin'; p.innerHTML=PIN;
  p.style.left=x+'px'; p.style.top=y+'px';
  // Rings first, so they spread out under the pin's point.
  [0,140].forEach(d=>{const ring=document.createElement('i');ring.className='cb-ring';ring.style.left=x+'px';ring.style.top=y+'px';ring.style.animationDelay=(520+d)+'ms';L.appendChild(ring);after(ring,1500+d)});
  L.appendChild(p);
  setTimeout(()=>buzz(12),520);
  target.classList.add('cb-pinned'); setTimeout(()=>target.classList.remove('cb-pinned'),1700);
  after(p,1700);
}
function stamp(card,btn,names){
  const s=document.createElement('div'); s.className='cb-stamp';
  s.innerHTML=`<b>${names.both?'WE’RE GOING':'BOOKED'}</b><small>${names.line}</small>`;
  card.classList.add('cb-host'); card.appendChild(s);
  setTimeout(()=>{buzz(18);card.classList.add('cb-thunk')},230);
  setTimeout(()=>card.classList.remove('cb-thunk','cb-host'),1900);
  after(s,1900);
}
function banner(card,btn,names,e){
  const L=layer(), b=document.createElement('div'); b.className='cb-banner';
  const what=(e&&e.title||'').replace(/\s*[:(].*$/,'').slice(0,34);
  b.innerHTML=`<span class="cb-plane">${PLANE}</span><span class="cb-rope"></span><span class="cb-flag">${names.both?names.pair+' ':''}→ ${esc(what)}${names.when?' · '+names.when:''} 🎟</span>`;
  L.appendChild(b); buzz(10); after(b,3000);
}
function calm(btn){btn.classList.add('cb-calm');setTimeout(()=>btn.classList.remove('cb-calm'),1400)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// card: the card element; btn: the Booked button; info: {title, when, me, partner}
window.ootCelebrate=(card,btn,info={},style=STYLE)=>{
  if(!btn) return;
  ROOT=info.root||null;
  const me=info.me||'', partner=info.partner||'';
  const names={both:!!(me&&partner),pair:me&&partner?`${esc(me)} & ${esc(partner)}`:'',line:esc(me&&partner?`${me} + ${partner}`:(info.when||'See you there')),when:esc(info.when||'')};
  if(reduced()||!card){calm(btn);return}
  ({pin,stamp,banner}[style]||pin)(card,btn,names,info);
  calm(btn);
};
})();
