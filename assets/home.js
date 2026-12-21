/* ---------- home: about/Telegram first, ማስታወቂያዎች at the very bottom ---------- */
function viewHome(){
  var c=state.content;
  var name=state.admin?"":(state.session.name||"");
  var news=sortedNews();
  var now=Date.now();
  var anns=(c.announcements||[]).filter(function(a){return !a.expires||a.expires>now});

  /* 1) greeting */
  var h='<p class="mut small" style="margin:16px 2px 4px">እንኳን ደህና መጡ'+(name?"፣ "+esc(name):"")+' 🙏</p>';

  /* 2) ABOUT — hero, full detail, Telegram (Lyrics and Files live on
     their own pages/tabs only, not in the home scroll) */
  h+='<div class="sec-head" style="margin-top:8px"><h2>⛪ ስለ እኛ</h2><button class="more" data-go="about">ክፈት ›</button></div>'+
    '<section class="hero" style="margin-top:8px"><img src="assets/hero.jpg" alt="የኢትዮጵያ ኦርቶዶክስ ቤተ ክርስቲያን">'+
    '<div class="hero-cap"><h2>'+esc(c.about.title)+'</h2></div></section>'+
    (c.about.body&&c.about.body.trim()?'<div class="card"><div class="body-text" style="margin-top:0">'+esc(c.about.body)+'</div></div>':'')+
    telegramAboutCard();

  /* quick access tiles */
  h+='<div class="tiles">'+
    '<button class="tile" data-go="lyrics"><span class="ic">🎵</span>መዝሙር</button>'+
    '<button class="tile" data-go="files"><span class="ic">📁</span>ፋይሎች</button>'+
    '<button class="tile" data-go="about"><span class="ic">⛪</span>ስለ እኛ</button></div>';

  /* 3) ማስታወቂያዎች — only here, at the bottom of home: sent
     announcements first, then the posted ones, detailed cards */
  h+='<div class="sec-head"><h2>📣 ማስታወቂያዎች</h2>'+
    '<button class="more" data-go="news">ሁሉንም ›</button></div>';
  if(anns.length){
    var ann=anns[0];
    h+='<section class="ann-banner"><span class="chip">📣 የቅርብ ማስታወቂያ · '+fmtDate(ann.date)+'</span>'+
      '<h3 style="margin-top:8px">'+esc(ann.title)+'</h3>'+
      '<div class="body-text" style="margin-top:6px">'+esc(ann.body)+'</div></section>';
    h+=anns.slice(1,3).map(function(a){
      return '<div class="card"><span class="chip">'+fmtDate(a.date)+'</span>'+
        '<h3 style="margin-top:8px">'+esc(a.title)+'</h3>'+
        '<div class="body-text">'+esc(a.body)+'</div></div>';
    }).join("");
  }
  if(news.length){
    h+=newsDetailCard(news[0],!anns.length);
    if(news.length>1){
      h+='<div class="news-grid">'+news.slice(1,5).map(function(n){return newsDetailCard(n,false)}).join("")+'</div>';
    }
    if(news.length>5) h+='<button class="btn ghost block" data-go="news" style="margin-top:14px">ሁሉንም '+(news.length+anns.length)+' ማስታወቂያዎች እይ ›</button>';
  }
  if(!news.length&&!anns.length){
    h+='<div class="card empty"><span class="big">📣</span>እስካሁን ማስታወቂያ የለም።<br>አስተዳዳሪው ሲጨምር እዚህ ይታያል።</div>';
  }
  return h;
}
