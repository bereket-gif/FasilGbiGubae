/* ---------- full-screen detail pages ----------
   Every detail a button opens — a file, a ማስታወቂያ, a መዝሙር, an
   admin panel — opens as a full-screen page covering the whole
   screen, never a mini pop-up or bottom sheet. It has its own
   top bar with a back button, its own scroll, and the phone's
   back button / Escape close it like a page. */
var fullPageOpen=false, fullPagePushed=false, fullBlobUrls=[];
function openFullPage(html,opts){
  opts=opts||{};
  stopPlayer();
  var title=opts.title||"";
  $("#modal-root").innerHTML=
    '<div class="full-page" role="dialog" aria-modal="true" aria-label="'+esc(title||"ዝርዝር")+'">'+
      '<div class="full-bar">'+
        '<button class="full-back" id="full-back" aria-label="ተመለስ">‹ ተመለስ</button>'+
        (title?'<div class="full-title">'+esc(title)+'</div>':"")+
      '</div><div class="pattern"></div>'+
      '<div class="full-scroll" id="full-scroll"><div class="full-inner'+(opts.flush?" flush":"")+'">'+html+'</div></div>'+
    '</div>';
  document.body.style.overflow="hidden";
  $("#full-back").onclick=function(){closeFullPage()};
  if(!fullPageOpen){
    fullPageOpen=true;
    /* One history entry per full-screen page, so the phone/browser
       back button returns to the list instead of leaving the site. */
    try{history.pushState({fasilFull:1},"");fullPagePushed=true}catch(e){fullPagePushed=false}
  }
  var sc=$("#full-scroll"); if(sc)sc.scrollTop=0;
}
function closeFullPage(fromPop){
  if(!fullPageOpen)return;
  fullPageOpen=false;
  stopPlayer();
  fullBlobUrls.forEach(function(u){try{URL.revokeObjectURL(u)}catch(e){}});
  fullBlobUrls=[];
  $("#modal-root").innerHTML="";
  document.body.style.overflow="";
  /* New content arrived while this page was open (e.g. a file the
     admin just published): refresh the list underneath now. */
  if(state.contentDirty){state.contentDirty=false;if(state.session)render()}
  if(!fromPop&&fullPagePushed){
    fullPagePushed=false;
    try{history.back()}catch(e){}
  }else{
    fullPagePushed=false;
  }
}
window.addEventListener("popstate",function(){
  if(fullPageOpen)closeFullPage(true);
});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&fullPageOpen)closeFullPage();
});
/* Kept names: existing callers (news, lyrics) open full-screen now. */
function openSheet(html){openFullPage(html)}
function closeSheet(){closeFullPage()}
function sheetHead(title){
  return '<div class="sheet-head"><h2>'+esc(title)+'</h2></div>';
}
