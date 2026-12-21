/* ---------- home: news first, then everything else detailed below ---------- */
function viewHome(){
  var c=state.content;
  var name=state.admin?"አስተዳዳሪ":(state.session.name||"");
  var news=sortedNews();

  /* 1) NEWS — first thing on open, latest first, detailed cards */
  var h='<div class="sec-head home-news-head"><h2>📰 ዜናዎች</h2>'+
    '<button class="more" data-go="news">ሁሉንም ›</button></div>'+
    '<p class="mut small" style="margin:2px 2px 4px">እንኳን ደህና መጡ'+(name?"፣ "+esc(name):"")+' 🙏 · የፋሲል ግቢ ጉባኤ የቅርብ ዜናዎች</p>';
  if(news.length){
    h+=newsDetailCard(news[0],true);
    if(news.length>1){
      h+='<div class="news-grid">'+news.slice(1,5).map(function(n){return newsDetailCard(n,false)}).join("")+'</div>';
    }
    if(news.length>5) h+='<button class="btn ghost block" data-go="news" style="margin-top:14px">ሁሉንም '+news.length+' ዜናዎች እይ ›</button>';
  }else{
    h+='<div class="card empty"><span class="big">📰</span>እስካሁን ዜና የለም።<br>አስተዳዳሪው ሲጨምር እዚህ ይታያል።</div>';
  }

  /* quick access tiles */
  h+='<div class="tiles">'+
    '<button class="tile" data-go="lyrics"><span class="ic">🎵</span>መዝሙር</button>'+
    '<button class="tile" data-go="news"><span class="ic">📰</span>ዜና</button>'+
    '<button class="tile" data-go="files"><span class="ic">📁</span>ፋይሎች</button>'+
    '<button class="tile" data-go="about"><span class="ic">⛪</span>ስለ እኛ</button></div>';

  /* 2) ANNOUNCEMENTS — detailed, full text */
  var now=Date.now();
  var anns=(c.announcements||[]).filter(function(a){return !a.expires||a.expires>now});
  h+='<div class="sec-head"><h2>📣 ማስታወቂያዎች</h2><button class="more" data-go="news">ሁሉንም ›</button></div>';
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
  }else{
    h+='<div class="card empty"><span class="big">📣</span>እስካሁን ማስታወቂያ የለም።</div>';
  }

  /* 3) LYRICS — detailed list */
  var lyrics=allLyrics();
  h+='<div class="sec-head"><h2>🎵 መዝሙሮች</h2><button class="more" data-go="lyrics">ሁሉንም ›</button></div>'+
    '<p class="mut small" style="margin:2px 2px 0">'+lyrics.length+' መዝሙሮች · '+
    lyrics.filter(function(l){return l.synced}).length+' ከጊዜ ጋር (synced)</p>';
  h+=lyrics.slice(0,6).map(function(l,i){return lyricRow(l,i)}).join("");
  h+='<button class="btn ghost block" data-go="lyrics" style="margin-top:14px">ሁሉንም መዝሙሮች እይ ›</button>';

  /* 4) FILES — detailed */
  var files=c.files||[];
  h+='<div class="sec-head"><h2>📁 ፋይሎች</h2><button class="more" data-go="files">ሁሉንም ›</button></div>'+
    '<p class="mut small" style="margin:2px 2px 0">አስተዳዳሪው የጨመራቸው ሰነዶችና ፋይሎች</p>';
  h+=files.length?files.slice(0,4).map(fileItem).join(""):
    '<div class="card empty"><span class="big">📁</span>እስካሁን ፋይል የለም።</div>';
  if(files.length>4) h+='<button class="btn ghost block" data-go="files" style="margin-top:14px">ሁሉንም ፋይሎች እይ ›</button>';

  /* 5) ABOUT — full detail */
  h+='<div class="sec-head"><h2>⛪ ስለ እኛ</h2><button class="more" data-go="about">ክፈት ›</button></div>'+
    '<section class="hero" style="margin-top:8px"><img src="assets/hero.jpg" alt="የኢትዮጵያ ኦርቶዶክስ ቤተ ክርስቲያን">'+
    '<div class="hero-cap"><h2>'+esc(c.about.title)+'</h2></div></section>'+
    '<div class="card"><div class="body-text" style="margin-top:0">'+esc(c.about.body)+'</div></div>'+
    telegramAboutCard();
  return h;
}
