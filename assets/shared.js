/* ---------- shared bits ---------- */
var CROSS='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2v20M6 7h12M8 12h8M9.5 17h5"/><circle cx="12" cy="7" r="2.4"/></svg>';
function renderSync(){
  var d=$("#sync-dot"); if(!d) return;
  d.className="sync-dot"+(state.sync==="on"?" on":state.sync==="err"?" err":"");
  d.title=state.sync==="on"?"ኦንላይን ተገናኝቷል":state.sync==="err"?"ግንኙነት የለም":"";
}
function allLyrics(){return BUNDLED_LYRICS.concat(state.content.lyricsExtra||[])}
/* Official Telegram channel info — shown in About (and the home About
   block) for everyone, even when the admin-edited about text comes
   from saved/online content that predates it. */
function telegramAboutCard(){
  return '<div class="card tg-card">'+
    '<span class="chip">የቴሌግራም ቻናል · Telegram</span>'+
    '<div class="body-text">ይህ በማኅበረ ቅዱሳን ጎንደር ማዕከል የፋሲል ግቢ ጉባኤ ሕጋዊ የቴሌግራም ቻናል ነው።</div>'+
    '<p class="tg-lead">በዚህ ቻናል</p>'+
    '<ul class="tg-list">'+
      '<li>👉&nbsp; ስለ ቅድስት ቤተ ክርስቲያን ወቅታዊ መረጃዎች</li>'+
      '<li>👉&nbsp; መዝሙሮች</li>'+
      '<li>👉&nbsp; ትምህርታዊ ጽሑፎች እንዲሁም ስለ ግቢ ጉባኤያችን መረጃዎች እና ማስታወቂያዎች ይደርሷችኋል።</li>'+
    '</ul>'+
    '<div class="body-text">ያላችሁን ሐሳብ እና ጥያቄ በግቢ ጉባኤው ቦት መጻፍ ትችላላችኹ። '+
      '<a class="tg-handle" href="https://t.me/FasilGbiBot" target="_blank" rel="noopener noreferrer">@FasilGbiBot</a></div>'+
    '<div class="tg-actions">'+
      '<a class="btn gold" href="https://t.me/fasil_gibi_gubae_official" target="_blank" rel="noopener noreferrer">ቻናሉን ክፈት · t.me/fasil_gibi_gubae_official</a>'+
      '<a class="btn ghost" href="https://t.me/FasilGbiBot" target="_blank" rel="noopener noreferrer">ቦቱን ክፈት · @FasilGbiBot</a>'+
    '</div></div>';
}
function latestAnn(){
  var now=Date.now();
  var list=(state.content.announcements||[]).filter(function(a){return !a.expires||a.expires>now});
  return list.length?list[0]:null;
}
