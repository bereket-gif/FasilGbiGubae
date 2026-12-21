/* ---------- boot ---------- */
try{state.content=normalizeContent(state.content)}catch(e){}
function safeRender(){try{render()}catch(e){
  try{state.content=JSON.parse(JSON.stringify(SEED));render()}catch(e2){}
}}
if(state.session){
  safeRender();
  refreshSession().then(function(ok){
    if(!ok&&state.session&&state.session.expiresAt<Date.now()){signOut();return}
    registerUser();
    /* Load only — never save on boot. Saving the local cache back
       here could overwrite newer published content (e.g. a file
       just added) with this device's older copy. */
    loadContent().catch(function(){});
  }).catch(function(){});
}else{
  renderAuth();
}
/* Live sync: poll every 15s; loadContent re-renders by itself when
   new content actually arrives, so a file the admin publishes
   appears on members' Files page/home without a manual refresh. */
setInterval(function(){if(state.session&&!document.hidden)loadContent(true).catch(function(){})},15000);
document.addEventListener("visibilitychange",function(){if(!document.hidden&&state.session)loadContent(true).catch(function(){})});
window.addEventListener("online",function(){
  if(state.session)loadContent(true).catch(function(){});
});
