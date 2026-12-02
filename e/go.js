// Runs on every shared event page (e/<id>). If you're signed in to Out'n'about on this browser,
// jump straight to the card in the app; anyone else stays on this small public page.
(function(){
  var id=document.documentElement.getAttribute('data-id')||'';
  var m=/[#&]from=([^&]*)/.exec(location.hash||''), from=m?m[1]:'';
  var dest='../#ev-'+encodeURIComponent(id)+(from?'&from='+from:'');
  var a=document.getElementById('open'); if(a) a.href=dest;
  var signedIn=false; try{signedIn=!!localStorage.getItem('ooth-session')}catch(e){}
  if(signedIn) location.replace(dest);
})();
