// Pull to refresh, only for the home screen app.
// When the site is saved to the iPhone home screen it runs "standalone": no Safari
// toolbar, and no built-in pull-to-refresh. This adds the gesture back there only.
// In Safari or on a laptop it does nothing, so the browser's own behavior stays.
(()=>{
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(!standalone||!('ontouchstart' in window)) return;
  document.documentElement.classList.add('standalone');

  const TRIGGER=80, MAX=130;            // px of (damped) pull needed, and the most it moves
  const el=document.createElement('div');
  el.className='ptr'; el.setAttribute('aria-hidden','true');
  // The Out'n'about pin (no tile): blue while you pull, yellow as it rises after you let go.
  el.innerHTML='<svg class="ptr-pin" viewBox="12 5 40 52" width="30" height="39"><defs><linearGradient id="ptr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80D8F5"/><stop offset="1" stop-color="#00ACD0"/></linearGradient><linearGradient id="ptr-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE742"/><stop offset="1" stop-color="#FFAD46"/></linearGradient><clipPath id="ptr-wipe"><rect class="ptr-wipe" x="0" y="60" width="64" height="64"/></clipPath></defs><path class="ptr-blue" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#ptr-sky)" stroke="url(#ptr-sky)" stroke-width="3" stroke-linejoin="round"/><path class="ptr-yellow" clip-path="url(#ptr-wipe)" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#ptr-sun)" stroke="url(#ptr-sun)" stroke-width="3" stroke-linejoin="round"/><path d="M27.6 33.5 A4.4 4.4 0 0 1 36.4 33.5 Z" fill="#fff"/><path d="M24 33.5 V25 A8 8 0 0 1 40 25 V33.5" fill="none" stroke="#333" stroke-width="5.8"/></svg>';
  document.body.appendChild(el);

  // The top row (logo, title, search, profile) stays put. Everything under it slides down
  // with your finger, and the pin appears in the gap that opens up.
  const root=document.documentElement, r1=document.querySelector('.r1');
  const HOLD=64, PIN=39;               // gap kept open while it refreshes; pin height
  let y0=null, dist=0, busy=false, top=0;
  const blocked=t=>document.querySelector('dialog[open]')||t.closest('input,textarea,select,[contenteditable]');
  const pinY=d=>Math.min(d-PIN-6,(d-PIN)/2+ (d>HOLD?(d-HOLD)*.35:0)); // sits in the gap, trailing your finger
  const show=d=>{
    root.style.setProperty('--ptr',d+'px');
    el.style.transform=`translate(-50%,${Math.max(-PIN-6,pinY(d))}px)`;
    el.style.opacity=Math.min(1,d/36);
    el.classList.toggle('ready',d>=TRIGGER);
  };
  const settle=on=>{root.classList.toggle('ptr-back',on);el.classList.toggle('back',on)};
  const reset=()=>{settle(true);show(0);setTimeout(()=>{settle(false);el.classList.remove('ready')},380)};

  addEventListener('touchstart',e=>{
    if(busy||e.touches.length>1||scrollY>0||blocked(e.target)){y0=null;return}
    y0=e.touches[0].clientY; dist=0; settle(false);
    top=r1?r1.getBoundingClientRect().bottom:0; el.style.top=top+'px';
  },{passive:true});
  addEventListener('touchmove',e=>{
    if(y0===null) return;
    const dy=e.touches[0].clientY-y0;
    if(dy<=0||scrollY>0){if(dist){dist=0;show(0)}return}
    e.preventDefault();                     // we're handling this drag, so the page stays still
    dist=Math.min(MAX,dy*.5);               // damped, so it feels like resistance
    show(dist);
  },{passive:false});
  const end=()=>{
    if(y0===null) return; y0=null;
    if(dist<TRIGGER){reset();return}
    // Let go: the gap eases closed to HOLD and the pin rises with it, turning yellow on the way up.
    busy=true; settle(true); el.classList.add('loading'); show(HOLD);
    // Yellow fills the pin from the tip up as it rises (a wipe, so the colors never blend into green).
    const wipe=el.querySelector('.ptr-wipe'), t0=performance.now(), dur=380;
    const step=now=>{const k=Math.min(1,(now-t0)/dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      wipe.setAttribute('y',String(57-52*e)); if(k<1) requestAnimationFrame(step)};
    requestAnimationFrame(step);
    // A full reload fetches fresh events.json (no-cache) and re-syncs hearts from the shared shortlist.
    setTimeout(()=>location.reload(),1000);
  };
  addEventListener('touchend',end); addEventListener('touchcancel',end);
})();
