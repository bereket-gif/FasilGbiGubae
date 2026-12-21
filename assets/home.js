/* ---------- home: ማስታወቂያዎች at the very top, then about/Telegram/tiles ---------- */
function viewHome(){
  var c=state.content;
  var name=state.admin?"":(state.session.name||"");
  var news=sortedNews();
  var now=Date.now();
  var anns=(c.announcements||[]).filter(function(a){return !a.expires||a.expires>now});

  /* 1) ማስታወቂያዎች — very top of home, before any other info:
     sent announcements first, then the posted ones, detailed cards */
  var h='<div class="sec-head" style="margin-top:16px"><h2>📣 ማስታወቂያዎች</h2>'+
    '<button class="more" data-go="news">ሁሉንም ›</button></div>';
  if(anns.length){
    var ann=anns[0];
    h+='<button class="ann-banner" data-ann-detail="'+esc(ann.id)+'">'+attHtml(ann,false)+'<span class="chip">📣 የቅርብ ማስታወቂያ · '+fmtDate(ann.date)+'</span>'+
      '<h3 style="margin-top:8px">'+esc(ann.title)+'</h3>'+
      '<div class="body-text" style="margin-top:6px">'+esc(newsExcerpt(ann.body,220))+'</div>'+
      '<span class="ann-open">ሙሉውን አንብብ ›</span></button>';
    h+=anns.slice(1,3).map(function(a){
      return '<button class="ann-card" data-ann-detail="'+esc(a.id)+'">'+attHtml(a,false)+'<span class="chip">'+fmtDate(a.date)+'</span>'+
        '<h3 style="margin-top:8px">'+esc(a.title)+'</h3>'+
        '<div class="body-text">'+esc(newsExcerpt(a.body,220))+'</div>'+
        '<span class="ann-open">ሙሉውን አንብብ ›</span></button>';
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

  /* 2) greeting */
  h+='<p class="mut small" style="margin:22px 2px 4px">እንኳን ደህና መጡ'+(name?"፣ "+esc(name):"")+' 🙏</p>';

  /* 3) ABOUT — hero, full detail, Telegram (Lyrics and Files live on
     their own pages/tabs only, not in the home scroll) */
  h+='<div class="sec-head" style="margin-top:8px"><h2>⛪ ስለ እኛ</h2><button class="more" data-go="about">ክፈት ›</button></div>'+
    '<section class="hero about-hero" style="margin-top:8px"><img src="assets/hero.jpg" alt="የኢትዮጵያ ኦርቶዶክስ ቤተ ክርስቲያን">'+
    '<div class="hero-cap"><h2>'+esc(c.about.title)+'</h2></div></section>'+logoSticker()+
    (c.about.body&&c.about.body.trim()?'<div class="card"><div class="body-text" style="margin-top:0">'+esc(c.about.body)+'</div></div>':'')+
    telegramAboutCard();

  /* quick access tiles */
  h+='<div class="tiles">'+
    '<button class="tile" data-go="lyrics"><span class="ic">🎵</span>መዝሙር</button>'+
    '<button class="tile" data-go="files"><span class="ic">📁</span>ፋይሎች</button>'+
    '<button class="tile" data-go="about"><span class="ic">⛪</span>ስለ እኛ</button></div>';

  /* newest files, so a file the admin just published is visible on
     home at once (full list stays on the Files page) */
  var files=(c.files||[]).slice(0,3);
  if(files.length){
    h+='<div class="sec-head"><h2>📁 አዲስ ፋይሎች</h2>'+
      '<button class="more" data-go="files">ሁሉንም ›</button></div>'+
      files.map(fileItem).join("");
  }

  return h;
}
