// Pull to refresh, only for the home screen app.
// When the site is saved to the iPhone home screen it runs "standalone": no Safari
// toolbar, and no built-in pull-to-refresh. This adds the gesture back there only.
// In Safari or on a laptop it does nothing, so the browser's own behavior stays.
(()=>{
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(!standalone||!('ontouchstart' in window)) return;
  document.documentElement.classList.add('standalone');

  const TRIGGER=72, MAX=120;            // px of (damped) pull needed, and the most it moves
  const el=document.createElement('div');
  el.className='ptr'; el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="ptr-arrow" d="M12 5v12M6.5 11.5 12 17l5.5-5.5"/><circle class="ptr-spin" cx="12" cy="12" r="8" stroke-dasharray="36 60"/></svg>';
  document.body.appendChild(el);

  let y0=null, dist=0, busy=false;
  const blocked=t=>document.querySelector('dialog[open]')||t.closest('input,textarea,select,[contenteditable]');
  const show=d=>{
    el.style.transform=`translate(-50%,${d}px)`;
    el.style.opacity=Math.min(1,d/40);
    el.classList.toggle('ready',d>=TRIGGER);
  };
  const reset=()=>{el.classList.add('back');show(0);setTimeout(()=>el.classList.remove('back','ready'),250)};

  addEventListener('touchstart',e=>{
    if(busy||e.touches.length>1||scrollY>0||blocked(e.target)){y0=null;return}
    y0=e.touches[0].clientY; dist=0;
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
    busy=true; el.classList.add('back','loading'); show(TRIGGER*.8);
    // A full reload fetches fresh events.json (no-cache) and re-syncs hearts from the shared shortlist.
    setTimeout(()=>location.reload(),450);
  };
  addEventListener('touchend',end); addEventListener('touchcancel',end);
})();
