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
    loadContent().then(function(){if(state.admin)saveContent().then(function(){safeRender()})}).catch(function(){});
  }).catch(function(){});
}else{
  renderAuth();
}
setInterval(function(){if(state.session&&!document.hidden)loadContent(true).then(function(){if(state.view==="news"||state.view==="home"||state.view==="files")safeRender()}).catch(function(){})},45000);
document.addEventListener("visibilitychange",function(){if(!document.hidden&&state.session)loadContent(true).catch(function(){})});
window.addEventListener("online",function(){
  if(state.session)loadContent(true).then(function(){if(state.view==="news"||state.view==="home"||state.view==="files")safeRender()}).catch(function(){});
});
