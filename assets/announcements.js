/* ---------- announcements ---------- */
function checkAnnouncement(){
  if(!state.session||state.admin) return;
  var a=latestAnn(); if(!a) return;
  var reg=lsGet("fasil-registry")||{};
  if(reg.seenAnn===a.id) return;
  showAnnouncement(a);
}
function showAnnouncement(a){
  var el=document.createElement("div");el.className="ann-full";el.id="ann-full";
  el.innerHTML='<div class="box"><div style="font-size:2.4rem">📣</div>'+
    '<div class="chip">ማስታወቂያ · Announcement</div><h2>'+esc(a.title)+'</h2>'+
    '<div class="body-text">'+esc(a.body)+'</div>'+
    '<p class="small" style="opacity:.8">'+fmtDate(a.date)+'</p>'+
    '<button class="btn gold block" id="ann-ok" style="margin-top:14px">አየሁት ✓</button></div>';
  document.body.appendChild(el);
  $("#ann-ok").onclick=function(){
    el.remove();
    var reg=lsGet("fasil-registry")||{}; reg.seenAnn=a.id; lsSet("fasil-registry",reg);
    registerUser();
  };
}
