// Pull to refresh, only for the home screen app.
// When the site is saved to the iPhone home screen it runs "standalone": no Safari
// toolbar, and no built-in pull-to-refresh. This adds the gesture back there only.
// In Safari or on a laptop it does nothing, so the browser's own behavior stays.
(()=>{
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(!standalone||!('ontouchstart' in window)) return;
  document.documentElement.classList.add('standalone');

  const TRIGGER=90;                    // px of pull needed to refresh; you can keep pulling past it
  const el=document.createElement('div');
  el.className='ptr'; el.setAttribute('aria-hidden','true');
  // The Out'n'about pin (no tile). Blue on the way down; after you let go it flips, fills yellow and launches.
  el.innerHTML='<span class="ptr-rot"><svg class="ptr-pin" viewBox="12 5 40 52" width="30" height="39"><defs><linearGradient id="ptr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80D8F5"/><stop offset="1" stop-color="#00ACD0"/></linearGradient><linearGradient id="ptr-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE742"/><stop offset="1" stop-color="#FFAD46"/></linearGradient><clipPath id="ptr-wipe"><rect class="ptr-wipe" x="0" y="-59" width="64" height="64"/></clipPath></defs><path class="ptr-blue" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#ptr-sky)" stroke="url(#ptr-sky)" stroke-width="3" stroke-linejoin="round"/><path class="ptr-yellow" clip-path="url(#ptr-wipe)" d="M17.78 35.21 A17.5 17.5 0 1 1 46.22 35.21 L32 55 Z" fill="url(#ptr-sun)" stroke="url(#ptr-sun)" stroke-width="3" stroke-linejoin="round"/><path d="M27.6 33.5 A4.4 4.4 0 0 1 36.4 33.5 Z" fill="#fff"/><path d="M24 33.5 V25 A8 8 0 0 1 40 25 V33.5" fill="none" stroke="#333" stroke-width="5.8"/></svg></span>';
  document.body.appendChild(el);

  // The top row (logo, title, search, profile) stays put. Everything under it slides down
  // with your finger, as far as you like, and the pin rides along at the bottom of the gap.
  const root=document.documentElement, r1=document.querySelector('.r1');
  const PIN=39;
  let y0=null, dist=0, busy=false, top=0;
  const blocked=t=>document.querySelector('dialog[open]')||t.closest('input,textarea,select,[contenteditable]');
  const pinY=d=>Math.max(-PIN-6,d-PIN-14);
  const show=d=>{
    root.style.setProperty('--ptr',d+'px');
    el.style.transform=`translate(-50%,${pinY(d)}px)`;
    el.style.opacity=Math.min(1,d/36);
    el.classList.toggle('ready',d>=TRIGGER);   // the little bounce plays once as you cross the line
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
    // Light resistance, and no fixed limit: it follows you down until near the bottom of the screen.
    dist=Math.min(innerHeight-top-80,dy*.75);
    show(dist);
  },{passive:false});

  const wipe=el.querySelector('.ptr-wipe');
  const fill=dur=>{ // yellow fills from the round end to the nose (which now points up)
    const t0=performance.now();
    const step=now=>{const k=Math.min(1,(now-t0)/dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      wipe.setAttribute('y',String(-59+52*e)); if(k<1) requestAnimationFrame(step)};
    requestAnimationFrame(step);
  };
  const end=()=>{
    if(y0===null) return; y0=null;
    if(dist<TRIGGER){reset();return}
    busy=true;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Fetch fresh events and hearts right away, while the pin does its thing. The page is redrawn
    // in place (no full reload), so nothing blanks out or jumps at the end.
    const fresh=(window.ootRefresh?window.ootRefresh():Promise.reject()).then(()=>true,()=>false);
    // 1. Half turn: the pin flips so its point faces up, like a rocket on the pad.
    el.classList.add('flip');
    // 2. Then it turns yellow.
    setTimeout(()=>fill(260),reduce?0:320);
    // 3. Lift-off: it accelerates up and off the screen while the page eases back into place.
    const launch=reduce?300:640, gone=launch+(reduce?300:560);
    setTimeout(()=>{
      el.classList.add('launch');
      el.style.transform=`translate(-50%,${-(top+PIN+60)}px)`;
      settle(true); root.style.setProperty('--ptr','0px');
    },launch);
    // 4. Once it's gone and the new data is in, tidy up quietly. Only if the refresh failed
    // (offline, say) do we fall back to a full reload.
    setTimeout(async()=>{
      if(!await fresh){location.reload();return}
      settle(false); el.className='ptr'; el.style.opacity=0; el.style.transform='';
      wipe.setAttribute('y','-59'); dist=0; busy=false;
    },gone);
  };
  addEventListener('touchend',end); addEventListener('touchcancel',end);
})();
