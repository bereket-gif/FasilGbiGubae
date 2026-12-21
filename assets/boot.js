/* ---------- boot ---------- */
try{state.content=normalizeContent(state.content)}catch(e){}
function safeRender(){try{render()}catch(e){
  try{state.content=JSON.parse(JSON.stringify(SEED));render()}catch(e2){}
}}
if(state.session){
  safeRender();
  refreshSession().then(function(ok){
    if(!ok&&state.session&&state.session.expiresAt<Date.now()){signOut();return}
    /* Load only — never save on boot. Saving the local cache back
       here could overwrite newer published content (e.g. a file
       just added) with this device's older copy. Register after
       the load, so a banned/deleted member is signed out by the
       block check instead of re-registering. */
    loadContent().then(function(){
      if(state.session)registerUser();
    }).catch(function(){});
  }).catch(function(){});
}else{
  renderAuth();
}
/* Live sync: the backend refreshes itself every 10 seconds,
   silently in the background — no page reload, no flicker.
   loadContent(true) only re-renders when new content actually
   arrives (and holds it while the member is typing, watching or
   on a full-screen page), so a file/ማስታወቂያ the admin publishes
   appears on members' screens by itself within 10 seconds.
   A slow connection never stacks polls: if one refresh is still
   running when the next 10-second tick fires, that tick is skipped
   and the following one refreshes as usual. */
var BACKEND_REFRESH_MS=10000;
var backendRefreshRunning=false;
function backendRefresh(){
  if(!state.session||backendRefreshRunning)return;
  backendRefreshRunning=true;
  loadContent(true).catch(function(){}).then(function(){
    backendRefreshRunning=false;
  });
}
setInterval(backendRefresh,BACKEND_REFRESH_MS);
/* Coming back to the app / back online refreshes at once instead
   of waiting for the next 10-second tick (browsers also throttle
   timers in hidden tabs, so this catches up immediately). */
document.addEventListener("visibilitychange",function(){if(!document.hidden)backendRefresh()});
window.addEventListener("online",backendRefresh);
