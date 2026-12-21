/* ---------- lyrics ---------- */
function lyricRow(l,i){
  return '<button class="lyric-item" data-lyric="'+esc(l.id)+'"><span class="num">'+(i+1)+'</span>'+
    '<span style="flex:1;min-width:0"><h3>'+esc(l.title)+'</h3>'+
    '<span class="mut small">'+esc(l.artist||"መዝሙር")+'</span></span>'+
    '<span class="mut">›</span></button>';
}
function viewLyrics(){
  var list=allLyrics();
  return '<div class="sec-head"><h2>🎵 የመዝሙር ግጥሞች</h2></div>'+
    '<p class="mut small" style="margin:2px 2px 0">'+list.length+' መዝሙሮች</p>'+
    '<input class="search" id="lyric-search" type="search" placeholder="🔍 መዝሙር ፈልግ… (ስም / ዘማሪ / ግጥም)">'+
    '<div id="lyric-list">'+list.map(lyricRow).join("")+'</div>';
}
function bindLyrics(){
  var input=$("#lyric-search");
  function bindRows(){
    document.querySelectorAll("[data-lyric]").forEach(function(b){
      b.onclick=function(){openLyric(b.dataset.lyric)};
    });
  }
  bindRows();
  /* home also has lyric rows */
  if(input) input.addEventListener("input",function(){
    var q=input.value.trim().toLowerCase();
    var list=allLyrics().filter(function(l){
      return !q||(l.title+" "+(l.artist||"")+" "+(l.plain||"")).toLowerCase().indexOf(q)>-1;
    });
    $("#lyric-list").innerHTML=list.length?list.map(lyricRow).join(""):
      '<div class="card empty"><span class="big">🔍</span>«'+esc(input.value)+'» አልተገኘም።</div>';
    bindRows();
  });
}
function openLyric(id){
  var l=allLyrics().filter(function(x){return String(x.id)===String(id)})[0]; if(!l)return;
  var h=sheetHead(l.title)+'<p class="mut" style="margin:4px 0 0">🎤 '+esc(l.artist||"መዝሙር")+'</p>'+
    '<div class="plain-lyrics">'+esc(l.plain||"ግጥም የለም።")+'</div>';
  openSheet(h);
}
