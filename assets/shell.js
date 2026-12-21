/* ---------- app shell ---------- */
var NAV=[["home","🏠","መነሻ"],["news","📣","ማስታወቂያዎች"],["lyrics","🎵","መዝሙር"],["files","📁","ፋይሎች"],["more","☰","ተጨማሪ"]];
function render(){
  if(!state.session){renderAuth();return}
  var v=state.view;
  var body="";
  if(v==="home")body=viewHome();
  else if(v==="news")body=viewNews();
  else if(v==="lyrics")body=viewLyrics();
  else if(v==="files")body=viewFiles();
  else if(v==="about")body=viewAbout();
  else if(v==="admin")body=viewAdmin();
  else body=viewMore();
  $("#root").innerHTML=
  '<header class="topbar"><div class="topbar-in">'+
    '<img class="brand-logo" src="'+LOGO_SRC+'" alt="" width="512" height="512">'+
    '<div><h1>ፋሲል ግቢ ጉባኤ</h1><div class="sub">እግዚአብሔር ይመስገን</div></div>'+
    '<div class="top-actions"><span class="sync-dot" id="sync-dot"></span>'+
    '<button class="icon-btn" id="refresh-btn" aria-label="አድስ">↻</button></div>'+
  '</div><div class="pattern"></div></header>'+
  '<main class="wrap">'+body+'</main>'+
  '<nav class="bottomnav"><div class="bottomnav-in">'+
    NAV.map(function(n){
      var active=(v===n[0])||(n[0]==="more"&&(v==="about"||v==="admin"));
      return '<button class="nav-btn'+(active?" active":"")+'" data-view="'+n[0]+'"><span class="ic">'+n[1]+'</span>'+n[2]+'</button>';
    }).join("")+
  '</div></nav>';
  renderSync();
  document.querySelectorAll(".nav-btn").forEach(function(b){b.onclick=function(){go(b.dataset.view)}});
  $("#refresh-btn").onclick=function(){toast("በማደስ ላይ…");loadContent().then(function(ok){if(ok)toast("ታድሷል ✓")})};
  bindView();
}
function go(v){
  state.view=v;window.scrollTo(0,0);render();
  /* Opening Home/Files/ማስታወቂያዎች pulls the latest published
     content right away; loadContent re-renders if it changed. */
  if(state.session&&(v==="home"||v==="files"||v==="news"))
    loadContent(true).catch(function(){});
}

function bindView(){
  document.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){go(b.dataset.go)}});
  document.querySelectorAll("[data-news]").forEach(function(b){b.onclick=function(){openNews(b.dataset.news)}});
  var ann=$("[data-ann]"); if(ann) ann.onclick=function(){var a=latestAnn();if(a)showAnnouncement(a)};
  document.querySelectorAll("[data-ann-detail]").forEach(function(b){b.onclick=function(){openAnnouncementDetail(b.dataset.annDetail)}});
  var so=$("#signout-btn"); if(so) so.onclick=signOut;
  document.querySelectorAll("[data-lyric]").forEach(function(b){b.onclick=function(){openLyric(b.dataset.lyric)}});
  bindFiles();
  hydrateAttImages(document);
  if(state.view==="lyrics") bindLyrics();
  if(state.view==="admin") bindAdmin();
}
