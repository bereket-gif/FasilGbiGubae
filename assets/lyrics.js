/* ---------- lyrics ---------- */
function lyricRow(l,i){
  return '<button class="lyric-item" data-lyric="'+esc(l.id)+'"><span class="num">'+(i+1)+'</span>'+
    '<span style="flex:1;min-width:0"><h3>'+esc(l.title)+'</h3>'+
    '<span class="mut small">'+esc(l.artist||"መዝሙር")+'</span></span>'+
    (l.synced?'<span class="chip">▶ synced</span>':"")+'<span class="mut">›</span></button>';
}
function viewLyrics(){
  var list=allLyrics();
  return '<div class="sec-head"><h2>🎵 የመዝሙር ግጥሞች</h2></div>'+
    '<p class="mut small" style="margin:2px 2px 0">'+list.length+' መዝሙሮች · '+
    list.filter(function(l){return l.synced}).length+' ከጊዜ ጋር (synced)</p>'+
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
var player={timer:null,lines:[],startAt:0,offset:0,playing:false,dur:0};
function parseLrc(synced){
  var out=[];
  String(synced||"").split("\n").forEach(function(line){
    var m=line.match(/\[(\d+):(\d+(?:\.\d+)?)\]\s?(.*)/);
    if(m) out.push({t:parseInt(m[1],10)*60+parseFloat(m[2]),text:m[3]});
  });
  return out.sort(function(a,b){return a.t-b.t});
}
function fmtTime(sec){var m=Math.floor(sec/60),s=Math.floor(sec%60);return m+":"+(s<10?"0":"")+s}
function openLyric(id){
  var l=allLyrics().filter(function(x){return String(x.id)===String(id)})[0]; if(!l)return;
  stopPlayer();
  player.lines=parseLrc(l.synced);
  player.dur=player.lines.length?player.lines[player.lines.length-1].t+8:0;
  player.offset=0;player.playing=false;
  var h=sheetHead(l.title)+'<p class="mut" style="margin:4px 0 0">🎤 '+esc(l.artist||"መዝሙር")+'</p>';
  if(player.lines.length){
    h+='<div class="player"><div class="player-row">'+
      '<button class="play-btn" id="play-btn" aria-label="አጫውት">▶</button>'+
      '<span class="small mut" id="time-now">0:00</span>'+
      '<div class="progress"><i id="prog"></i></div>'+
      '<span class="small mut">'+fmtTime(player.dur)+'</span></div>'+
      '<p class="mut small" style="margin:6px 0 0">መስመሩን በመጫን ወደዚያ ጊዜ መዝለል ይችላሉ።</p></div>'+
      '<div class="lyric-lines" id="lyric-lines">'+
      player.lines.map(function(ln,i){
        return '<div class="lyric-line" data-i="'+i+'">'+esc(ln.text||"♪")+'</div>';
      }).join("")+'</div>'+
      '<button class="btn ghost block" id="plain-toggle">ሙሉ ግጥሙን እንደ ጽሑፍ አሳይ</button>'+
      '<div class="plain-lyrics hidden" id="plain-box">'+esc(l.plain||"")+'</div>';
  }else{
    h+='<div class="plain-lyrics">'+esc(l.plain||"ግጥም የለም።")+'</div>';
  }
  openSheet(h);
  if(player.lines.length){
    $("#play-btn").onclick=togglePlay;
    document.querySelectorAll(".lyric-line").forEach(function(el){
      el.onclick=function(){seekTo(player.lines[parseInt(el.dataset.i,10)].t)};
    });
    $("#plain-toggle").onclick=function(){
      var box=$("#plain-box");box.classList.toggle("hidden");
      this.textContent=box.classList.contains("hidden")?"ሙሉ ግጥሙን እንደ ጽሑፍ አሳይ":"ጽሑፉን ደብቅ";
    };
    updatePlayerUI(0);
  }
}
function togglePlay(){
  if(player.playing){pausePlayer()}
  else{
    player.playing=true;player.startAt=performance.now()-player.offset*1000;
    var b=$("#play-btn");if(b)b.textContent="⏸";
    player.timer=setInterval(tickPlayer,200);
  }
}
function pausePlayer(){
  player.offset=(performance.now()-player.startAt)/1000;
  player.playing=false;clearInterval(player.timer);
  var b=$("#play-btn");if(b)b.textContent="▶";
}
function stopPlayer(){
  if(player.timer)clearInterval(player.timer);
  player.playing=false;player.offset=0;
}
function seekTo(t){
  player.offset=t;
  if(player.playing)player.startAt=performance.now()-t*1000;
  updatePlayerUI(t);
}
function tickPlayer(){
  var t=(performance.now()-player.startAt)/1000;
  if(t>=player.dur){pausePlayer();player.offset=0;updatePlayerUI(0);return}
  updatePlayerUI(t);
}
function updatePlayerUI(t){
  var now=$("#time-now"),prog=$("#prog");
  if(now)now.textContent=fmtTime(t);
  if(prog)prog.style.width=(player.dur?Math.min(100,t/player.dur*100):0)+"%";
  var idx=-1;
  for(var i=0;i<player.lines.length;i++){if(player.lines[i].t<=t)idx=i;else break}
  document.querySelectorAll(".lyric-line").forEach(function(el,i){
    var on=i===idx;
    if(on&&!el.classList.contains("active")){
      el.classList.add("active");
      el.scrollIntoView({block:"center",behavior:"smooth"});
    }else if(!on)el.classList.remove("active");
  });
}
