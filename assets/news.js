/* ---------- ማስታወቂያዎች (posted announcements; data key stays "news") ---------- */
function sortedNews(){
  return (state.content.news||[]).slice().sort(function(a,b){return (b.date||0)-(a.date||0)});
}
function newsExcerpt(body,max){
  var t=String(body||"").replace(/\s+/g," ").trim();
  return t.length>max?t.slice(0,max).trim()+"…":t;
}
/* detailed card for the home page bottom (featured = latest, large) */
function newsDetailCard(n,featured){
  var img=n.image||(featured?"assets/hero.jpg":"");
  return '<article class="news-detail'+(featured?" featured":"")+'">'+
    (img?'<img src="'+esc(img)+'" alt="">':'<div class="news-detail-thumb">📣</div>')+
    '<div class="news-detail-body">'+
      '<div class="news-detail-meta">'+(featured?'<span class="chip latest">⭐ የቅርብ ማስታወቂያ</span>':"")+
      '<span class="chip">📣 '+fmtDate(n.date)+'</span></div>'+
      '<h3>'+esc(n.title)+'</h3>'+
      '<p>'+esc(newsExcerpt(n.body,featured?340:200))+'</p>'+
      '<button class="btn '+(featured?"gold":"ghost")+' sm" data-news="'+esc(n.id)+'">ሙሉውን አንብብ ›</button>'+
    '</div></article>';
}
function newsCard(n){
  return '<button class="news-item" data-news="'+esc(n.id)+'">'+
    (n.image?'<img src="'+esc(n.image)+'" alt="">':'<span class="news-thumb">📣</span>')+
    '<span style="flex:1;min-width:0"><h3>'+esc(n.title)+'</h3><p>'+esc(n.body)+'</p>'+
    '<span class="chip" style="margin-top:6px">'+fmtDate(n.date)+'</span></span><span class="mut">›</span></button>';
}

function viewNews(){
  var c=state.content;
  var h='<div class="sec-head"><h2>📣 ማስታወቂያዎች</h2></div>'+
    '<p class="mut small" style="margin:2px 2px 6px">የፋሲል ግቢ ጉባኤ ማስታወቂያዎችና መረጃዎች</p>';
  var news=sortedNews();
  var anns=(c.announcements||[]);
  if(!news.length&&!anns.length)
    h+='<div class="card empty"><span class="big">📣</span>እስካሁን ማስታወቂያ የለም።<br>አስተዳዳሪው ሲጨምር እዚህ ይታያል።</div>';
  h+=news.map(newsCard).join("");
  if(anns.length){
    h+=anns.map(function(a){
      return '<button class="ann-card" data-ann-detail="'+esc(a.id)+'"><span class="chip">'+fmtDate(a.date)+'</span><h3 style="margin-top:8px">'+esc(a.title)+'</h3>'+
        '<div class="body-text">'+esc(newsExcerpt(a.body,220))+'</div>'+
        '<span class="ann-open">ሙሉውን አንብብ ›</span></button>';
    }).join("");
  }
  return h;
}

function openNews(id){
  var n=(state.content.news||[]).filter(function(x){return x.id===id})[0]; if(!n)return;
  openSheet(sheetHead(n.title)+'<span class="chip" style="margin-top:8px">📣 '+fmtDate(n.date)+'</span>'+
    (n.image?'<img class="detail-img" src="'+esc(n.image)+'" alt="">':"")+
    '<div class="body-text">'+esc(n.body)+'</div>');
}
